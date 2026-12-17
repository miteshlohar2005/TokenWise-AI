import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  priceAlertSubscriptionsRepository,
  type PriceAlertSubscriptionsRepository,
} from "../../src/lib/repositories/price-alert-subscriptions-repository";
import {
  DatabaseOperationError,
  DuplicateRecordError,
  type PriceAlertSubscriptionRow,
} from "../../src/lib/supabase-types";

vi.mock("server-only", () => ({}));

const subRows: PriceAlertSubscriptionRow[] = [];

function createStatefulSubscriptionsFrom() {
  return vi.fn(() => ({
    select: (_cols: string, opts?: { count?: string; head?: boolean }) => {
      const filters: Array<
        { col: keyof PriceAlertSubscriptionRow; type: "eq" | "is"; val: unknown }
      > = [];
      const matches = (row: PriceAlertSubscriptionRow) =>
        filters.every((f) =>
          f.type === "is" ? row[f.col] === f.val : row[f.col] === f.val
        );

      const builder = {
        eq(col: keyof PriceAlertSubscriptionRow, val: unknown) {
          filters.push({ col, type: "eq", val });
          return builder;
        },
        is(col: keyof PriceAlertSubscriptionRow, val: unknown) {
          filters.push({ col, type: "is", val });
          return builder;
        },
        order() {
          return Promise.resolve({
            data: subRows.filter(matches),
            error: null,
          });
        },
        async maybeSingle() {
          return {
            data: subRows.find(matches) ?? null,
            error: null,
          };
        },
        then(
          resolve: (value: { data: null; error: null; count: number }) => unknown
        ) {
          if (opts?.count === "exact" && opts?.head) {
            return Promise.resolve(
              resolve({ data: null, error: null, count: subRows.filter(matches).length })
            );
          }
          return Promise.resolve(resolve({ data: null, error: null, count: 0 }));
        },
      };
      return builder;
    },
    insert: (payload: {
      report_id: string | null;
      email: string;
      provider_preferences: string[];
      model_preferences: string[];
      status: PriceAlertSubscriptionRow["status"];
      consent_at: string;
      unsubscribe_token_hash: string;
    }) => ({
      select: () => ({
        async single() {
          const normalized = payload.email.trim().toLowerCase();
          // Mirrors PostgreSQL partial unique indexes for nullable report_id
          const duplicate = subRows.some((r) => {
            if (r.email.toLowerCase() !== normalized) return false;
            if (payload.report_id === null) return r.report_id === null;
            return r.report_id === payload.report_id;
          });

          if (duplicate) {
            return {
              data: null,
              error: {
                code: "23505",
                message: "duplicate key value violates partial unique index",
              },
            };
          }

          const created: PriceAlertSubscriptionRow = {
            id: `00000000-0000-4000-9000-${String(subRows.length + 1).padStart(12, "0")}`,
            report_id: payload.report_id,
            email: normalized,
            provider_preferences: payload.provider_preferences,
            model_preferences: payload.model_preferences,
            status: payload.status,
            consent_at: payload.consent_at,
            unsubscribe_token_hash: payload.unsubscribe_token_hash,
            created_at: "2026-12-17T00:00:00.000Z",
            updated_at: "2026-12-17T00:00:00.000Z",
          };
          subRows.push(created);
          return { data: created, error: null };
        },
      }),
    }),
  }));
}

const { mockFrom } = vi.hoisted(() => ({
  mockFrom: vi.fn(),
}));

vi.mock("../../src/lib/supabase-client", () => ({
  supabase: {
    from: mockFrom,
  },
}));

describe("Phase 4.1: Price Alert Subscriptions Repository", () => {
  const report1 = "11111111-1111-4111-8111-111111111111";
  const tokenHash =
    "a".repeat(64);

  beforeEach(() => {
    vi.clearAllMocks();
    subRows.length = 0;
    mockFrom.mockImplementation(createStatefulSubscriptionsFrom());
  });

  it("exposes typed PriceAlertSubscriptionsRepository methods", () => {
    const repo: PriceAlertSubscriptionsRepository =
      priceAlertSubscriptionsRepository;
    expect(typeof repo.getByReportId).toBe("function");
    expect(typeof repo.getById).toBe("function");
    expect(typeof repo.create).toBe("function");
    expect(typeof repo.update).toBe("function");
    expect(typeof repo.delete).toBe("function");
    expect(typeof repo.getByEmail).toBe("function");
    expect(typeof repo.existsByEmail).toBe("function");
    expect(typeof repo.getCountByReportId).toBe("function");
    expect(typeof repo.updateStatus).toBe("function");
  });

  it("enforces uniqueness across nullable report_id scopes while allowing global + report-specific subscriptions", async () => {
    // 1. Concurrent global subscriptions (reportId: null/undefined) must only allow one
    const globalAttempts = await Promise.allSettled([
      priceAlertSubscriptionsRepository.create({
        reportId: null,
        email: "Alerts@Example.com",
        providerPreferences: ["openai"],
        modelPreferences: ["gpt-4o-mini"],
        status: "active",
        consentAt: "2026-12-17T00:00:00.000Z",
        unsubscribeTokenHash: tokenHash,
      }),
      priceAlertSubscriptionsRepository.create({
        reportId: undefined,
        email: "  alerts@example.com ",
        providerPreferences: ["openai"],
        modelPreferences: ["gpt-4o-mini"],
        status: "active",
        consentAt: "2026-12-17T00:00:00.000Z",
        unsubscribeTokenHash: tokenHash,
      }),
    ]);

    expect(globalAttempts.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rejectedGlobal = globalAttempts.find((r) => r.status === "rejected");
    expect(rejectedGlobal?.reason).toBeInstanceOf(DuplicateRecordError);

    // 2. Same normalized email CAN additionally subscribe scoped to report1
    const scoped = await priceAlertSubscriptionsRepository.create({
      reportId: report1,
      email: "alerts@example.com",
      providerPreferences: ["anthropic"],
      modelPreferences: ["claude-3-haiku-20240307"],
      status: "active",
      consentAt: "2026-12-17T00:00:00.000Z",
      unsubscribeTokenHash: tokenHash,
    });
    expect(scoped.reportId).toBe(report1);

    // 3. Duplicate subscription for same report1 is blocked
    await expect(
      priceAlertSubscriptionsRepository.create({
        reportId: report1,
        email: "ALERTS@example.com",
        providerPreferences: ["anthropic"],
        modelPreferences: ["claude-3-haiku-20240307"],
        status: "active",
        consentAt: "2026-12-17T00:00:00.000Z",
        unsubscribeTokenHash: tokenHash,
      })
    ).rejects.toThrow(DuplicateRecordError);

    expect(await priceAlertSubscriptionsRepository.getByReportId(null)).toHaveLength(1);
    expect(await priceAlertSubscriptionsRepository.getByReportId(report1)).toHaveLength(1);
    expect(
      (await priceAlertSubscriptionsRepository.getByEmail("alerts@example.com", null))
        ?.reportId
    ).toBeNull();
    expect(
      (await priceAlertSubscriptionsRepository.getByEmail("alerts@example.com", report1))
        ?.reportId
    ).toBe(report1);
  });

  it("validates 64-char SHA-256 unsubscribeTokenHash and throws DatabaseOperationError on DB failure", async () => {
    await expect(
      priceAlertSubscriptionsRepository.create({
        reportId: null,
        email: "user@example.com",
        providerPreferences: ["openai"],
        modelPreferences: [],
        status: "active",
        consentAt: "2026-12-17T00:00:00.000Z",
        unsubscribeTokenHash: "raw-plaintext-token",
      })
    ).rejects.toThrow();

    mockFrom.mockReturnValueOnce({
      select: () => ({
        is: () => ({
          order: async () => ({
            data: null,
            error: { code: "08001", message: "connection failure" },
          }),
        }),
      }),
    });

    await expect(priceAlertSubscriptionsRepository.getByReportId()).rejects.toThrow(
      DatabaseOperationError
    );
  });
});
