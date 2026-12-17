-- Migration: 20240101_003_create_price_alert_subscriptions
-- Table: public.price_alert_subscriptions
-- Purpose: Stores price alert subscriptions (report-specific or global nullable report_id)
--          with concurrent-safe uniqueness on nullable report_id and strict RLS isolation.
-- Execution order: 3 of 4 (depends on optimization_reports)

CREATE TABLE IF NOT EXISTS public.price_alert_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES public.optimization_reports(id) ON DELETE SET NULL,
  email VARCHAR(255) NOT NULL,
  provider_preferences JSONB NOT NULL DEFAULT '[]'::jsonb,
  model_preferences JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  consent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unsubscribe_token_hash VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes & partial unique indexes for nullable report_id scopes
CREATE INDEX IF NOT EXISTS idx_price_alert_subscriptions_report_id
  ON public.price_alert_subscriptions(report_id);

CREATE INDEX IF NOT EXISTS idx_price_alert_subscriptions_email_lower
  ON public.price_alert_subscriptions(lower(email));

-- Enforce uniqueness for global subscriptions (report_id IS NULL)
CREATE UNIQUE INDEX IF NOT EXISTS uq_price_alert_subscriptions_global_email_lower
  ON public.price_alert_subscriptions(lower(email))
  WHERE report_id IS NULL;

-- Enforce uniqueness for report-scoped subscriptions (report_id IS NOT NULL)
CREATE UNIQUE INDEX IF NOT EXISTS uq_price_alert_subscriptions_report_email_lower
  ON public.price_alert_subscriptions(report_id, lower(email))
  WHERE report_id IS NOT NULL;

-- Constraints (idempotent)
ALTER TABLE public.price_alert_subscriptions
  DROP CONSTRAINT IF EXISTS chk_price_alert_subscriptions_status,
  DROP CONSTRAINT IF EXISTS chk_price_alert_subscriptions_unsubscribe_token_hash_length,
  DROP CONSTRAINT IF EXISTS chk_price_alert_subscriptions_unsubscribe_token_hash_hex,
  DROP CONSTRAINT IF EXISTS chk_price_alert_subscriptions_email_normalized;

ALTER TABLE public.price_alert_subscriptions
  ADD CONSTRAINT chk_price_alert_subscriptions_status
    CHECK (status IN ('active', 'paused', 'unsubscribed')),
  ADD CONSTRAINT chk_price_alert_subscriptions_unsubscribe_token_hash_length
    CHECK (char_length(unsubscribe_token_hash) = 64),
  ADD CONSTRAINT chk_price_alert_subscriptions_unsubscribe_token_hash_hex
    CHECK (unsubscribe_token_hash ~ '^[A-Fa-f0-9]{64}$'),
  ADD CONSTRAINT chk_price_alert_subscriptions_email_normalized
    CHECK (
      email = lower(btrim(email))
      AND char_length(btrim(email)) >= 3
      AND position('@' IN email) > 1
    );

-- Strict RLS & role isolation (never expose subscriber emails or unsubscribe token hashes)
ALTER TABLE public.price_alert_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access to price_alert_subscriptions"
  ON public.price_alert_subscriptions;
DROP POLICY IF EXISTS "Allow public read access to price_alert_subscriptions"
  ON public.price_alert_subscriptions;
DROP POLICY IF EXISTS "Allow service role full access to price_alert_subscriptions"
  ON public.price_alert_subscriptions;

REVOKE ALL ON TABLE public.price_alert_subscriptions FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.price_alert_subscriptions TO service_role;

CREATE POLICY "Allow service role full access to price_alert_subscriptions"
  ON public.price_alert_subscriptions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Email normalization + updated_at triggers
CREATE OR REPLACE FUNCTION public.normalize_price_alert_subscriptions_fields()
RETURNS TRIGGER AS $$
BEGIN
  NEW.email = lower(btrim(NEW.email));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.handle_price_alert_subscriptions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_price_alert_subscriptions_normalize ON public.price_alert_subscriptions;
CREATE TRIGGER trigger_price_alert_subscriptions_normalize
  BEFORE INSERT OR UPDATE ON public.price_alert_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_price_alert_subscriptions_fields();

DROP TRIGGER IF EXISTS trigger_price_alert_subscriptions_updated_at ON public.price_alert_subscriptions;
CREATE TRIGGER trigger_price_alert_subscriptions_updated_at
  BEFORE UPDATE ON public.price_alert_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_price_alert_subscriptions_updated_at();

COMMENT ON TABLE public.price_alert_subscriptions IS 'Stores private price alert subscriptions with hashed unsubscribe tokens (service_role only).';
