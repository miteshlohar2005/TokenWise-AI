export type AvailabilityStatus = "active" | "deprecated" | "retired" | "preview";

export interface PricingRecord {
  modelId: string;
  displayName: string;
  provider: string;
  tier: "flagship" | "mid-tier" | "economical";
  inputPricePerMillion: number;
  outputPricePerMillion: number;
  cachedInputPricePerMillion?: number;
  cachedWritePricePerMillion?: number;
  cacheStoragePricePerMillionPerHour?: number;
  minCacheablePrefixTokens?: number;
  batchInputPricePerMillion?: number;
  batchOutputPricePerMillion?: number;
  batchAndCachingCombinable?: boolean;
  longContextThresholdTokens?: number;
  longContextInputPricePerMillion?: number;
  longContextOutputPricePerMillion?: number;
  longContextCachedInputPricePerMillion?: number;
  contextWindow: number;
  maxOutputTokens?: number;
  supportedTaskTypes: string[];
  pricingConditions?: string[];
  sourceUrl: string;
  availabilitySourceUrl: string;
  verificationDate: string;
  verificationStatus: "verified" | "estimated" | "unverified";
  availabilityStatus: AvailabilityStatus;
  currency: "USD";
  pricingVersion: string;
}

export interface ProviderGroup {
  provider: string;
  name: string;
  flagship?: PricingRecord;
  midTier?: PricingRecord;
  economical?: PricingRecord;
  models: PricingRecord[];
  tierLimitationNote?: string;
}

export interface PricingRegistry {
  groups: ProviderGroup[];
  historicalModels: PricingRecord[];
  getGroup: (provider: string) => ProviderGroup | undefined;
  getModel: (modelId: string, provider?: string) => PricingRecord | undefined;
  getActiveModels: () => PricingRecord[];
  getHistoricalModel: (modelId: string, provider?: string) => PricingRecord | undefined;
  getHistoricalModels: () => PricingRecord[];
  getAllModels: () => PricingRecord[];
}
