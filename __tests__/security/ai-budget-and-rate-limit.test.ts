import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RedisClientAdapter } from "../../src/lib/security/redis";

const headersMock = vi.fn<() => Promise<Headers>>();
const generateContentMock = vi.fn();
let currentRedisClient: RedisClientAdapter | null = null;

vi.mock("next/headers", () => ({
  headers: () => headersMock(),
}));

vi.mock("../../src/lib/security/redis", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../src/lib/security/redis")>();
  return {
    ...actual,
    getRedisClient: () => currentRedisClient,
    isRedisAvailable: async () => currentRedisClient !== null,
  };
});

vi.mock("@google/genai", () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
    };
  },
}));

/**
 * Single-threaded atomic in-memory Redis Lua simulator matching
 * the exact EVAL contracts in ai-budget.ts and rate-limit.ts.
 */
function createAtomicInMemoryRedis() {
  const stringStore = new Map<string, string>();
  const hashStore = new Map<string, Map<string, string>>();
  const rateCounts = new Map<string, number>();

  const adapter: RedisClientAdapter = {
    async ping() {
      return "PONG";
    },
    async get(key: string) {
      return stringStore.get(key) ?? null;
    },
    async set(key: string, value: string | number) {
      stringStore.set(key, String(value));
      return "OK";
    },
    async del(key: string) {
      const deleted =
        (stringStore.delete(key) ? 1 : 0) +
        (hashStore.delete(key) ? 1 : 0) +
        (rateCounts.delete(key) ? 1 : 0);
      return deleted;
    },
    async incr(key: string) {
      const next = (rateCounts.get(key) ?? 0) + 1;
      rateCounts.set(key, next);
      return next;
    },
    async pexpire() {
      return 1;
    },
    async pttl() {
      return 60000;
    },
    async hgetall(key: string) {
      const map = hashStore.get(key);
      if (!map) return {};
      return Object.fromEntries(map.entries());
    },
    async eval(script: string, _numkeys: number, ...args: Array<string | number>) {
      if (script.includes("INCR") && script.includes("PTTL")) {
        const key = String(args[0]);
        const windowMs = Number(args[1]);
        const next = (rateCounts.get(key) ?? 0) + 1;
        rateCounts.set(key, next);
        return [next, windowMs];
      }

      if (script.includes("budget_limit_micros")) {
        const budgetKey = String(args[0]);
        const reservationKey = String(args[1]);
        const reservationId = String(args[2]);
        const maxCostMicros = Number(args[3]);
        const budgetLimitMicros = Number(args[4]);

        const currentSpent = Number(stringStore.get(budgetKey) ?? 0);
        const resMap = hashStore.get(reservationKey) ?? new Map<string, string>();
        const currentReserved = Number(resMap.get("reserved") ?? 0);

        const newReserved = currentReserved + maxCostMicros;
        const totalCommitted = currentSpent + newReserved;

        if (totalCommitted > budgetLimitMicros) {
          const remaining = Math.max(
            0,
            budgetLimitMicros - currentSpent - currentReserved
          );
          return [0, "budget_exceeded", remaining];
        }

        resMap.set(reservationId, String(maxCostMicros));
        resMap.set("reserved", String(newReserved));
        hashStore.set(reservationKey, resMap);

        return [1, "ok", budgetLimitMicros - totalCommitted];
      }

      if (script.includes("HDEL") && script.includes("actual_cost_micros")) {
        const budgetKey = String(args[0]);
        const reservationKey = String(args[1]);
        const reservationId = String(args[2]);
        const actualCostMicros = Number(args[3]);

        const resMap = hashStore.get(reservationKey);
        const reservedRaw = resMap?.get(reservationId);
        if (!resMap || !reservedRaw) {
          return 0;
        }

        const reservedCost = Number(reservedRaw) || 0;
        resMap.delete(reservationId);

        const currentSpent = Number(stringStore.get(budgetKey) ?? 0);
        const currentReserved = Number(resMap.get("reserved") ?? 0);

        const newSpent = currentSpent + actualCostMicros;
        const newReserved = Math.max(0, currentReserved - reservedCost);

        stringStore.set(budgetKey, String(newSpent));
        resMap.set("reserved", String(newReserved));
        return 1;
      }

      throw new Error("Unsupported Lua script in mock Redis");
    },
    multi() {
      throw new Error("multi() should not be used by atomic rate limit");
    },
    async quit() {
      return "OK";
    },
  };

  return adapter;
}

function makeValidGeminiResponse(promptTokens = 1000, candidatesTokenCount = 250) {
  return {
    candidates: [{ finishReason: "STOP" }],
    text: JSON.stringify({
      workloads: [
        {
          provider: "openai",
          providerStatus: { status: "provided" },
          model: "gpt-4o-mini",
          modelStatus: { status: "provided" },
          monthlyRequests: 250000,
          monthlyRequestsStatus: { status: "provided" },
          averageInputTokens: 1500,
          averageInputTokensStatus: { status: "provided" },
          averageOutputTokens: 400,
          averageOutputTokensStatus: { status: "provided" },
          taskType: "chat",
          taskTypeStatus: { status: "provided" },
          qualityRequirement: "good-enough",
          qualityRequirementStatus: { status: "provided" },
          repeatedInputPrefix: 40,
          repeatedInputPrefixStatus: { status: "provided" },
          batchEligibleRequests: 30,
          batchEligibleRequestsStatus: { status: "provided" },
        },
      ],
    }),
    usageMetadata: {
      promptTokenCount: promptTokens,
      candidatesTokenCount,
      totalTokenCount: promptTokens + candidatesTokenCount,
    },
  };
}

describe("Phase 3 Security Hardening: Budget, Retries, Rollover & Rate Limiting", () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    generateContentMock.mockReset();
    headersMock.mockReset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T12:00:00.000Z"));
    currentRedisClient = createAtomicInMemoryRedis();
    headersMock.mockResolvedValue(new Headers());
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "gemini-3.5-flash-lite";
    process.env.AI_DAILY_BUDGET_USD = "5";
    delete process.env.TRUST_PROXY_HEADERS;
    delete process.env.VERCEL;
    delete process.env.AI_REQUEST_TIMEOUT_MS;
  });

  afterEach(() => {
    vi.useRealTimers();
    process.env = { ...savedEnv };
    currentRedisClient = null;
  });

  it("enforces daily budget atomically across concurrent reservations and blocks on exhaustion", async () => {
    const { checkAndReserveBudget, getBudgetUsage } = await import(
      "../../src/lib/security/ai-budget"
    );

    // Daily budget = $5.00, 12 concurrent reservations of $1.50 => at most 3 allowed ($4.50 <= $5.00)
    const results = await Promise.all(
      Array.from({ length: 12 }, () => checkAndReserveBudget(1.5))
    );

    const allowed = results.filter((r) => r.allowed);
    const blocked = results.filter((r) => !r.allowed);

    expect(allowed).toHaveLength(3);
    expect(blocked).toHaveLength(9);
    expect(blocked[0].message).toContain("Daily AI budget exhausted");

    const usage = await getBudgetUsage();
    expect(usage.reservedMicros).toBe(4_500_000);
    expect(usage.spentMicros).toBe(0);
    expect(usage.totalCommittedMicros).toBeLessThanOrEqual(usage.dailyLimitMicros);
  });

  it("reconciles idempotently on duplicate calls without double-charging or corrupting reserved balance", async () => {
    const { checkAndReserveBudget, reconcileBudget, getBudgetUsage } =
      await import("../../src/lib/security/ai-budget");

    const reservation = await checkAndReserveBudget(0.1);
    expect(reservation.allowed).toBe(true);
    expect(reservation.reservedId).toBeTruthy();

    const first = await reconcileBudget(reservation.reservedId!, 1000, 500);
    const afterFirst = await getBudgetUsage();
    const second = await reconcileBudget(reservation.reservedId!, 1000, 500);
    const afterSecond = await getBudgetUsage();

    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(afterFirst.spentMicros).toBeGreaterThan(0);
    expect(afterFirst.reservedMicros).toBe(0);
    expect(afterSecond).toEqual(afterFirst);
  });

  it("settles across UTC day rollover using the reservation day while resetting the new UTC day budget", async () => {
    const { checkAndReserveBudget, reconcileBudget, getBudgetUsage } =
      await import("../../src/lib/security/ai-budget");

    vi.setSystemTime(new Date("2026-12-16T23:59:59.000Z"));
    const reservation = await checkAndReserveBudget(1.0);
    expect(reservation.allowed).toBe(true);
    expect(reservation.reservedId).toContain("res:2026-12-16:");

    // Roll over UTC midnight before Gemini finishes
    vi.setSystemTime(new Date("2026-12-17T00:00:02.000Z"));
    const settled = await reconcileBudget(reservation.reservedId!, 1000, 500);
    expect(settled).toBe(true);

    const dec16Usage = await getBudgetUsage("2026-12-16");
    const dec17Usage = await getBudgetUsage("2026-12-17");

    expect(dec16Usage.reservedMicros).toBe(0);
    expect(dec16Usage.spentMicros).toBeGreaterThan(0);
    expect(dec17Usage.spentMicros).toBe(0);
    expect(dec17Usage.reservedMicros).toBe(0);
  });

  it("accounts for every Gemini retry separately and stops if daily budget cannot cover retry", async () => {
    const { extractWorkloadsAPI } = await import(
      "../../src/lib/ai/extract-workloads"
    );
    const { getBudgetUsage } = await import("../../src/lib/security/ai-budget");

    // Attempt 1 truncates with MAX_TOKENS and usage metadata -> reconciled to actual tokens;
    // Attempt 2 succeeds -> reconciled to actual tokens.
    generateContentMock
      .mockResolvedValueOnce({
        candidates: [{ finishReason: "MAX_TOKENS" }],
        text: '{"workloads":[',
        usageMetadata: {
          promptTokenCount: 1000,
          candidatesTokenCount: 2048,
          totalTokenCount: 3048,
        },
      })
      .mockResolvedValueOnce(makeValidGeminiResponse(1000, 300));

    const result = await extractWorkloadsAPI("OpenAI GPT-4o Mini for chat", {
      skipRateLimit: true,
      maxRetries: 1,
      retryDelayMs: 0,
    });

    expect(result.success).toBe(true);
    expect(generateContentMock).toHaveBeenCalledTimes(2);

    const usage = await getBudgetUsage();
    expect(usage.reservedMicros).toBe(0);
    // Both attempts billed: total prompt=2000, completion=2348
    // gemini-3.5-flash-lite ($0.30/1M in, $2.50/1M out): 600 + 5870 = 6470 micros
    expect(usage.spentMicros).toBe(6470);

    // Now test retry exhaustion: Attempt 1 times out (leaving reservation locked),
    // and remaining daily budget cannot cover Attempt 2 => retry blocked with budget_exceeded
    const { resetBudgetForTesting } = await import(
      "../../src/lib/security/ai-budget"
    );
    await resetBudgetForTesting();
    generateContentMock.mockClear();

    process.env.AI_DAILY_BUDGET_USD = "0.010";
    process.env.AI_REQUEST_TIMEOUT_MS = "30";
    vi.useRealTimers();

    generateContentMock.mockImplementation(
      () =>
        new Promise(() => {
          // Hang past timeout to leave first attempt's reservation committed
        })
    );

    const budgetHaltedRetry = await extractWorkloadsAPI(
      "OpenAI GPT-4o Mini for chat",
      {
        skipRateLimit: true,
        maxRetries: 1,
        retryDelayMs: 0,
      }
    );

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(budgetHaltedRetry.success).toBe(false);
    if (!budgetHaltedRetry.success) {
      expect(budgetHaltedRetry.error.code).toBe("budget_exceeded");
    }
  });

  it("never releases reservation when timeout leaves upstream billing uncertain", async () => {
    process.env.AI_REQUEST_TIMEOUT_MS = "50";
    vi.useRealTimers();

    const { extractWorkloadsAPI } = await import(
      "../../src/lib/ai/extract-workloads"
    );
    const { getBudgetUsage } = await import("../../src/lib/security/ai-budget");

    // Never resolve within timeout window
    generateContentMock.mockImplementation(
      () =>
        new Promise(() => {
          // Intentionally hung upstream call
        })
    );

    const result = await extractWorkloadsAPI("OpenAI GPT-4o Mini for chat", {
      skipRateLimit: true,
      maxRetries: 0,
      retryDelayMs: 0,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("timeout");
    }

    const usage = await getBudgetUsage();
    expect(usage.reservedMicros).toBeGreaterThan(0);
    expect(usage.spentMicros).toBe(0);
  });

  it("fails closed across rate limiting and budget reservation when Redis is unavailable or failing", async () => {
    const { checkRateLimit } = await import("../../src/lib/security/rate-limit");
    const { checkAndReserveBudget } = await import(
      "../../src/lib/security/ai-budget"
    );
    const { extractWorkloadsAPI } = await import(
      "../../src/lib/ai/extract-workloads"
    );

    // 1. Missing Redis client
    currentRedisClient = null;
    const rlMissing = await checkRateLimit("client-1");
    const budgetMissing = await checkAndReserveBudget();
    const apiMissing = await extractWorkloadsAPI("OpenAI GPT-4o Mini for chat");

    expect(rlMissing.allowed).toBe(false);
    expect(rlMissing.unavailable).toBe(true);
    expect(budgetMissing.allowed).toBe(false);
    expect(budgetMissing.unavailable).toBe(true);
    expect(apiMissing.success).toBe(false);
    if (!apiMissing.success) {
      expect(apiMissing.error.code).toBe("redis_unavailable");
    }

    // 2. Throwing Redis eval error
    currentRedisClient = {
      ...createAtomicInMemoryRedis(),
      async eval() {
        throw new Error("ECONNRESET Redis failure");
      },
    };

    const rlError = await checkRateLimit("client-1");
    const budgetError = await checkAndReserveBudget();
    expect(rlError.allowed).toBe(false);
    expect(rlError.unavailable).toBe(true);
    expect(budgetError.allowed).toBe(false);
    expect(budgetError.unavailable).toBe(true);
    expect(generateContentMock).not.toHaveBeenCalled();
  });

  it("enforces atomic rate limits and resists spoofed proxy IP headers by default", async () => {
    const { checkRateLimit } = await import("../../src/lib/security/rate-limit");
    const { getClientIP } = await import("../../src/lib/security/client-ip");

    // Spoofed headers from untrusted client must resolve to the same bucket
    headersMock
      .mockResolvedValueOnce(
        new Headers({
          "x-forwarded-for": "198.51.100.1",
          "cf-connecting-ip": "198.51.100.2",
        })
      )
      .mockResolvedValueOnce(
        new Headers({
          "x-forwarded-for": "203.0.113.99",
          "x-real-ip": "203.0.113.88",
        })
      );

    const ip1 = await getClientIP();
    const ip2 = await getClientIP();
    expect(ip1.ipHash).toBe(ip2.ipHash);

    const results = [];
    for (let i = 0; i < 6; i++) {
      results.push(
        await checkRateLimit(ip1.ipHash, { maxRequests: 5, windowSeconds: 60 })
      );
    }

    expect(results.slice(0, 5).every((r) => r.allowed)).toBe(true);
    expect(results[5].allowed).toBe(false);
    expect(results[5].unavailable).toBeUndefined();
    expect(results[5].retryAfter).toBe(60);
  });
});
