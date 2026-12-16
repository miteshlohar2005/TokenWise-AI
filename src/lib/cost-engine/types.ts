import type { PricingRecord } from "../pricing/types"

// Cost calculation units
export type TokenCount = number
export type MonthlyRequests = number

// Calculate monthly input tokens
export function calculateMonthlyInputTokens(
  monthlyRequests: MonthlyRequests,
  averageInputTokens: TokenCount
): TokenCount {
  return monthlyRequests * averageInputTokens
}

// Calculate monthly output tokens
export function calculateMonthlyOutputTokens(
  monthlyRequests: MonthlyRequests,
  averageOutputTokens: TokenCount
): TokenCount {
  return monthlyRequests * averageOutputTokens
}

// Calculate cost per million tokens
export function calculateCostPerMillion(
  tokens: TokenCount,
  pricePerMillion: number
): number {
  return (tokens / 1_000_000) * pricePerMillion
}

// Calculate monthly cost
export function calculateMonthlyCost({
  monthlyInputTokens,
  monthlyOutputTokens,
  inputPricePerMillion,
  outputPricePerMillion,
}: {
  monthlyInputTokens: TokenCount
  monthlyOutputTokens: TokenCount
  inputPricePerMillion: number
  outputPricePerMillion: number
}): number {
  const inputCost = calculateCostPerMillion(monthlyInputTokens, inputPricePerMillion)
  const outputCost = calculateCostPerMillion(monthlyOutputTokens, outputPricePerMillion)
  return inputCost + outputCost
}

// Calculate annual cost (monthly × 12)
export function calculateAnnualCost(monthlyCost: number): number {
  return monthlyCost * 12
}

// Keep full precision for intermediate calculations.
// Round only for final presentation/settlement.
// Safe integer handling: Math.round with safe integer limit.
export function roundToCents(value: number): number {
  // Clamp to safe integer range and round to 2 decimal places
  const clamped = Math.max(-36028797018963968, Math.min(36028797018963968, value))
  return Math.round(clamped * 100) / 100
}

// Validate model suitability for task type
export function isModelSuitableForTask(
  pricing: PricingRecord,
  taskType: string
): boolean {
  return pricing.supportedTaskTypes.includes(taskType)
}

// Check if combined input + output tokens exceed context window
export function willContextWindowBeExceeded(
  averageInputTokens: TokenCount,
  averageOutputTokens: TokenCount,
  contextWindow: number
): boolean {
  return (averageInputTokens + averageOutputTokens) > contextWindow
}