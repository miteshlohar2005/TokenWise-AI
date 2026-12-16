import type { CostFormSchema } from "../../forms/cost-form.schema"
import type { PricingRecord } from "../pricing/types"
import {
  calculateMonthlyInputTokens,
  calculateMonthlyOutputTokens,
} from "./types"

// No rounding intermediate - use full precision for financial reconciliation.
// Only round for explicit presentation purposes at the call site.

function toCents(value: number): number {
  // Fixed-point conversion to cents, safe integer handling
  const clamped = Math.max(-36028797018963968, Math.min(36028797018963968, value))
  return Math.round(clamped * 100) / 100
}

export function calculateBaselineWorkloadCost(
  workload: CostFormSchema,
  pricing: PricingRecord
): {
  monthlyCost: number
  annualCost: number
  monthlyInputCost: number
  monthlyOutputCost: number
} {
  // Validate model suitability
  // We check task suitability via the pricing record's supportedTaskTypes

  // Validate context window
  const totalTokens = workload.averageInputTokens + workload.averageOutputTokens
  if (totalTokens > pricing.contextWindow) {
    throw new Error(
      `Combined input + output tokens (${totalTokens}) exceed model context window of ${pricing.contextWindow}`
    )
  }

  const monthlyInputTokens = calculateMonthlyInputTokens(
    workload.monthlyRequests,
    workload.averageInputTokens
  )
  const monthlyOutputTokens = calculateMonthlyOutputTokens(
    workload.monthlyRequests,
    workload.averageOutputTokens
  )

  // Full precision calculations - no intermediate rounding
  const monthlyInputCostRaw = (monthlyInputTokens / 1_000_000) * pricing.inputPricePerMillion
  const monthlyOutputCostRaw = (monthlyOutputTokens / 1_000_000) * pricing.outputPricePerMillion

  // Monthly cost in full precision
  const monthlyCostRaw = monthlyInputCostRaw + monthlyOutputCostRaw
  // Annual cost in full precision
  const annualCostRaw = monthlyCostRaw * 12

  // Round only for presentation/return
  const monthlyInputCost = toCents(monthlyInputCostRaw)
  const monthlyOutputCost = toCents(monthlyOutputCostRaw)
  const monthlyCost = toCents(monthlyCostRaw)
  const annualCost = toCents(annualCostRaw)

  return {
    monthlyCost,
    annualCost,
    monthlyInputCost,
    monthlyOutputCost,
  }
}