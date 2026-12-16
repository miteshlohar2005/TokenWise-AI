export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  retryAfter: number;
  unavailable?: boolean;
}

export interface BudgetReservation {
  id: string;
  reservedAt: number;
  maxCostUsd: number;
  claimed: boolean;
  actualCostUsd?: number;
  reconciledAt?: number;
}

export interface BudgetUsage {
  date: string;
  spentUsdCent: number;
  reservedUsdCent: number;
}