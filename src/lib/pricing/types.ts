export interface PricingRecord {
  modelId: string
  displayName: string
  provider: string
  tier: "flagship" | "mid-tier" | "economical"
  inputPricePerMillion: number
  outputPricePerMillion: number
  cachedInputPricePerMillion?: number
  cachedWritePricePerMillion?: number
  batchInputPricePerMillion?: number
  batchOutputPricePerMillion?: number
  contextWindow: number
  maxOutputTokens?: number
  supportedTaskTypes: string[]
  pricingConditions?: string[]
  sourceUrl: string
  verificationDate: string
  verificationStatus: "verified" | "estimated" | "unverified"
  currency: "USD"
  pricingVersion: string
}

export interface ProviderGroup {
  provider: string
  name: string
  flagship: PricingRecord
  midTier: PricingRecord
  economical: PricingRecord
}

export interface PricingRegistry {
  groups: ProviderGroup[]
  getGroup: (provider: string) => ProviderGroup | undefined
  getModel: (modelId: string) => PricingRecord | undefined
  getAllModels: () => PricingRecord[]
}