import { randomUUID } from "node:crypto";
import { getRedisClient } from "./redis";

const MICRODOLLARS_PER_DOLLAR = 1_000_000;
const MICRODOLLARS_PER_CENT = 10_000;
const PROMPT_TEMPLATE_TOKEN_BUFFER = 1500;
const BUDGET_KEY_TTL_SECONDS = 172800; // 48h to allow clean UTC midnight reconciliation

interface ModelRatePerMillion {
  inputUsdPerMillion: number;
  outputUsdPerMillion: number;
}

// Verified Gemini Flash / Flash-Lite rates (ai.google.dev, USD per 1M tokens)
const GEMINI_BUDGET_RATES: Record<string, ModelRatePerMillion> = {
  "gemini-3.5-flash-lite": { inputUsdPerMillion: 0.3, outputUsdPerMillion: 2.5 },
  "gemini-3.1-flash-lite": { inputUsdPerMillion: 0.25, outputUsdPerMillion: 1.5 },
  "gemini-3.1-flash-lite-preview": { inputUsdPerMillion: 0.25, outputUsdPerMillion: 1.5 },
  "gemini-3.5-flash": { inputUsdPerMillion: 0.75, outputUsdPerMillion: 3.75 },
  "gemini-3.6-flash": { inputUsdPerMillion: 0.75, outputUsdPerMillion: 3.75 },
  "gemini-3.7-flash": { inputUsdPerMillion: 0.75, outputUsdPerMillion: 3.75 },
  "gemini-3.8-flash": { inputUsdPerMillion: 0.75, outputUsdPerMillion: 3.75 },
  "gemini-2.5-flash": { inputUsdPerMillion: 0.3, outputUsdPerMillion: 2.5 },
  "gemini-2.5-flash-lite": { inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.4 },
};

const CONSERVATIVE_FALLBACK_RATE: ModelRatePerMillion = {
  inputUsdPerMillion: 1.5,
  outputUsdPerMillion: 7.5,
};

function sanitizeEnvModel(value?: string): string {
  return (value || "gemini-3.5-flash-lite").trim().replace(/^['"]|['"]$/g, "");
}

export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().split("T")[0];
}

function getDateKeyFromReservationId(reservationId: string): string {
  const match = reservationId.match(/^res:(\d{4}-\d{2}-\d{2}):/);
  return match ? match[1] : getUtcDateKey();
}

export function getGeminiBudgetRate(
  model = sanitizeEnvModel(process.env.GEMINI_MODEL)
): ModelRatePerMillion {
  return GEMINI_BUDGET_RATES[sanitizeEnvModel(model)] ?? CONSERVATIVE_FALLBACK_RATE;
}

export function getDailyBudgetUsd(): number {
  const primary = Number(process.env.AI_DAILY_BUDGET_USD);
  if (Number.isFinite(primary) && primary > 0) {
    return primary;
  }
  const secondary = Number(process.env.LLM_DAILY_SPEND_CAP_USD);
  if (Number.isFinite(secondary) && secondary > 0) {
    return secondary;
  }
  return 5;
}

export function getMaxReservedCostUsd(
  model = sanitizeEnvModel(process.env.GEMINI_MODEL)
): number {
  const configuredChars = Number(process.env.AI_MAX_INPUT_CHARS);
  const maxUserTokens =
    Number.isFinite(configuredChars) && configuredChars > 0 ? configuredChars : 4000;
  const maxInputTokens = maxUserTokens + PROMPT_TEMPLATE_TOKEN_BUFFER;

  const configuredOutput = Number(process.env.AI_MAX_OUTPUT_TOKENS);
  const maxOutputTokens =
    Number.isFinite(configuredOutput) && configuredOutput > 0 ? configuredOutput : 2048;

  const rate = getGeminiBudgetRate(model);
  return (
    (maxInputTokens / 1_000_000) * rate.inputUsdPerMillion +
    (maxOutputTokens / 1_000_000) * rate.outputUsdPerMillion +
    0.0005
  );
}

export interface BudgetResult {
  allowed: boolean;
  message?: string;
  remainingUsd?: number;
  reservedId?: string;
  unavailable?: boolean;
}

export interface BudgetUsage {
  date: string;
  spentMicros: number;
  reservedMicros: number;
  totalCommittedMicros: number;
  dailyLimitMicros: number;
  spentUsdCent: number;
  reservedUsdCent: number;
}

const RESERVE_BUDGET_LUA = `
  local budget_key = KEYS[1]
  local reservation_key = KEYS[2]
  local reservation_id = ARGV[1]
  local max_cost_micros = tonumber(ARGV[2])
  local budget_limit_micros = tonumber(ARGV[3])
  local ttl_seconds = tonumber(ARGV[4])

  local current_spent = tonumber(redis.call('GET', budget_key)) or 0
  local current_reserved = tonumber(redis.call('HGET', reservation_key, 'reserved')) or 0

  local new_reserved = current_reserved + max_cost_micros
  local total_committed = current_spent + new_reserved

  if total_committed > budget_limit_micros then
    local remaining = budget_limit_micros - current_spent - current_reserved
    if remaining < 0 then remaining = 0 end
    return {0, "budget_exceeded", remaining}
  end

  redis.call('HSET', reservation_key, reservation_id, max_cost_micros)
  redis.call('HSET', reservation_key, 'reserved', new_reserved)
  redis.call('EXPIRE', reservation_key, ttl_seconds)
  redis.call('EXPIRE', budget_key, ttl_seconds)

  return {1, "ok", budget_limit_micros - total_committed}
`;

const RECONCILE_BUDGET_LUA = `
  local budget_key = KEYS[1]
  local reservation_key = KEYS[2]
  local reservation_id = ARGV[1]
  local actual_cost_micros = tonumber(ARGV[2])
  local ttl_seconds = tonumber(ARGV[3])

  local reserved_raw = redis.call('HGET', reservation_key, reservation_id)
  if not reserved_raw then
    return 0
  end

  local reserved_cost = tonumber(reserved_raw) or 0
  redis.call('HDEL', reservation_key, reservation_id)

  local current_spent = tonumber(redis.call('GET', budget_key)) or 0
  local current_reserved = tonumber(redis.call('HGET', reservation_key, 'reserved')) or 0

  local new_spent = current_spent + actual_cost_micros
  local new_reserved = current_reserved - reserved_cost
  if new_reserved < 0 then new_reserved = 0 end

  redis.call('SET', budget_key, new_spent)
  redis.call('EXPIRE', budget_key, ttl_seconds)
  redis.call('HSET', reservation_key, 'reserved', new_reserved)
  redis.call('EXPIRE', reservation_key, ttl_seconds)

  return 1
`;

export async function checkAndReserveBudget(
  estimatedCostUsd = getMaxReservedCostUsd()
): Promise<BudgetResult> {
  const redis = getRedisClient();

  if (!redis) {
    return {
      allowed: false,
      unavailable: true,
      message: "Budget service unavailable. Please try again later.",
    };
  }

  const today = getUtcDateKey();
  const budgetKey = `budget:${today}`;
  const reservationKey = `budget:reservation:${today}`;
  const reservationId = `res:${today}:${Date.now()}:${randomUUID().slice(0, 8)}`;

  const maxCostMicros = Math.max(
    1,
    Math.ceil(estimatedCostUsd * MICRODOLLARS_PER_DOLLAR)
  );
  const budgetLimitMicros = Math.max(
    0,
    Math.ceil(getDailyBudgetUsd() * MICRODOLLARS_PER_DOLLAR)
  );

  try {
    const rawResult = await redis.eval(
      RESERVE_BUDGET_LUA,
      2,
      budgetKey,
      reservationKey,
      reservationId,
      maxCostMicros,
      budgetLimitMicros,
      BUDGET_KEY_TTL_SECONDS
    );

    if (!Array.isArray(rawResult) || rawResult.length < 3) {
      return {
        allowed: false,
        unavailable: true,
        message: "Budget service unavailable. Please try again later.",
      };
    }

    const allowed = Number(rawResult[0]);
    const remainingMicros = Number(rawResult[2]);

    if (allowed !== 1 && allowed !== 0) {
      return {
        allowed: false,
        unavailable: true,
        message: "Budget service unavailable. Please try again later.",
      };
    }

    const safeRemaining = Number.isFinite(remainingMicros) ? Math.max(0, remainingMicros) : 0;

    if (allowed === 0) {
      return {
        allowed: false,
        message: `Daily AI budget exhausted. Remaining budget: $${(safeRemaining / MICRODOLLARS_PER_DOLLAR).toFixed(4)}`,
        remainingUsd: safeRemaining / MICRODOLLARS_PER_DOLLAR,
      };
    }

    return {
      allowed: true,
      reservedId: reservationId,
      remainingUsd: safeRemaining / MICRODOLLARS_PER_DOLLAR,
    };
  } catch {
    return {
      allowed: false,
      unavailable: true,
      message: "Budget service unavailable. Please try again later.",
    };
  }
}

export async function reconcileBudget(
  reservationId: string,
  actualInputTokens: number,
  actualOutputTokens: number,
  model = sanitizeEnvModel(process.env.GEMINI_MODEL)
): Promise<boolean> {
  const redis = getRedisClient();

  if (!redis || !reservationId) {
    return false;
  }

  const budgetDate = getDateKeyFromReservationId(reservationId);
  const budgetKey = `budget:${budgetDate}`;
  const reservationKey = `budget:reservation:${budgetDate}`;

  const safeInputTokens = Math.max(0, Number(actualInputTokens) || 0);
  const safeOutputTokens = Math.max(0, Number(actualOutputTokens) || 0);

  const rate = getGeminiBudgetRate(model);
  const inputCost = (safeInputTokens / 1_000_000) * rate.inputUsdPerMillion;
  const outputCost = (safeOutputTokens / 1_000_000) * rate.outputUsdPerMillion;
  const actualCostUsd = inputCost + outputCost;

  const actualCostMicros = Math.max(
    0,
    Math.ceil(actualCostUsd * MICRODOLLARS_PER_DOLLAR)
  );

  try {
    const settled = await redis.eval(
      RECONCILE_BUDGET_LUA,
      2,
      budgetKey,
      reservationKey,
      reservationId,
      actualCostMicros,
      BUDGET_KEY_TTL_SECONDS
    );
    return Number(settled) === 1;
  } catch {
    // Never downgrade atomic reconciliation to a non-atomic GET+SET fallback
    return false;
  }
}

export async function getBudgetUsage(dateKey = getUtcDateKey()): Promise<BudgetUsage> {
  const redis = getRedisClient();
  const dailyLimitMicros = Math.ceil(getDailyBudgetUsd() * MICRODOLLARS_PER_DOLLAR);

  if (!redis) {
    return {
      date: dateKey,
      spentMicros: 0,
      reservedMicros: 0,
      totalCommittedMicros: 0,
      dailyLimitMicros,
      spentUsdCent: 0,
      reservedUsdCent: 0,
    };
  }

  const budgetKey = `budget:${dateKey}`;
  const reservationKey = `budget:reservation:${dateKey}`;

  try {
    const [spentRaw, reservations] = await Promise.all([
      redis.get(budgetKey),
      redis.hgetall(reservationKey),
    ]);

    const spentMicros = Math.max(0, Number(spentRaw) || 0);
    const reservedMicros = Math.max(0, Number(reservations.reserved) || 0);

    return {
      date: dateKey,
      spentMicros,
      reservedMicros,
      totalCommittedMicros: spentMicros + reservedMicros,
      dailyLimitMicros,
      spentUsdCent: Math.round(spentMicros / MICRODOLLARS_PER_CENT),
      reservedUsdCent: Math.round(reservedMicros / MICRODOLLARS_PER_CENT),
    };
  } catch {
    return {
      date: dateKey,
      spentMicros: 0,
      reservedMicros: 0,
      totalCommittedMicros: 0,
      dailyLimitMicros,
      spentUsdCent: 0,
      reservedUsdCent: 0,
    };
  }
}

export async function resetBudgetForTesting(dateKey = getUtcDateKey()): Promise<void> {
  const redis = getRedisClient();

  if (!redis) {
    return;
  }

  const budgetKey = `budget:${dateKey}`;
  const reservationKey = `budget:reservation:${dateKey}`;

  try {
    await redis.del(budgetKey);
    await redis.del(reservationKey);
  } catch {
    // Ignore errors
  }
}
