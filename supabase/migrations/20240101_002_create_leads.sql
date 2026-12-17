-- Migration: 20240101_002_create_leads
-- Table: public.leads
-- Purpose: Stores private report-scoped lead submissions with normalized email uniqueness
--          and strict server-only RLS isolation.
-- Execution order: 2 of 4 (depends on optimization_reports)

CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.optimization_reports(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  company_name VARCHAR(255),
  role VARCHAR(100),
  monthly_spend_band VARCHAR(50),
  marketing_consent BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes & DB-level concurrent duplicate prevention (scoped by report + normalized email)
CREATE INDEX IF NOT EXISTS idx_leads_report_id ON public.leads(report_id);
CREATE INDEX IF NOT EXISTS idx_leads_email_lower ON public.leads(lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS uq_leads_report_email_lower
  ON public.leads(report_id, lower(email));

-- Constraints (idempotent)
ALTER TABLE public.leads
  DROP CONSTRAINT IF EXISTS chk_leads_monthly_spend_band,
  DROP CONSTRAINT IF EXISTS chk_leads_marketing_consent_boolean,
  DROP CONSTRAINT IF EXISTS chk_leads_email_normalized;

ALTER TABLE public.leads
  ADD CONSTRAINT chk_leads_monthly_spend_band
    CHECK (
      monthly_spend_band IS NULL OR
      monthly_spend_band IN ('0-100', '100-500', '500-1000', '1000-5000', '5000+')
    ),
  ADD CONSTRAINT chk_leads_marketing_consent_boolean
    CHECK (marketing_consent IN (true, false)),
  ADD CONSTRAINT chk_leads_email_normalized
    CHECK (
      email = lower(btrim(email))
      AND char_length(btrim(email)) >= 3
      AND position('@' IN email) > 1
    );

-- Strict RLS & role isolation (zero anon/authenticated access to private lead PII)
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access to leads" ON public.leads;
DROP POLICY IF EXISTS "Allow public read access to leads" ON public.leads;
DROP POLICY IF EXISTS "Allow service role full access to leads" ON public.leads;

REVOKE ALL ON TABLE public.leads FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.leads TO service_role;

CREATE POLICY "Allow service role full access to leads"
  ON public.leads
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Email normalization + updated_at triggers
CREATE OR REPLACE FUNCTION public.normalize_leads_fields()
RETURNS TRIGGER AS $$
BEGIN
  NEW.email = lower(btrim(NEW.email));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.handle_leads_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_leads_normalize ON public.leads;
CREATE TRIGGER trigger_leads_normalize
  BEFORE INSERT OR UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_leads_fields();

DROP TRIGGER IF EXISTS trigger_leads_updated_at ON public.leads;
CREATE TRIGGER trigger_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_leads_updated_at();

COMMENT ON TABLE public.leads IS 'Stores private report-scoped lead submissions (no direct public or authenticated client access).';
