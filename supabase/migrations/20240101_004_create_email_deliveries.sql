-- Migration: 20240101_004_create_email_deliveries
-- Table: public.email_deliveries
-- Purpose: Stores idempotent email delivery logs with strict server-only RLS isolation.
-- Execution order: 4 of 4 (depends on leads and optimization_reports)

CREATE TABLE IF NOT EXISTS public.email_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  report_id UUID REFERENCES public.optimization_reports(id) ON DELETE SET NULL,
  provider_message_id VARCHAR(255),
  delivery_status VARCHAR(50) NOT NULL DEFAULT 'pending',
  idempotency_key VARCHAR(255) NOT NULL UNIQUE,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  sanitized_error_code VARCHAR(50),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_email_deliveries_lead_id
  ON public.email_deliveries(lead_id);

CREATE INDEX IF NOT EXISTS idx_email_deliveries_report_id
  ON public.email_deliveries(report_id);

CREATE INDEX IF NOT EXISTS idx_email_deliveries_status
  ON public.email_deliveries(delivery_status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_email_deliveries_idempotency_key
  ON public.email_deliveries(idempotency_key);

-- Constraints (idempotent)
ALTER TABLE public.email_deliveries
  DROP CONSTRAINT IF EXISTS chk_email_deliveries_status,
  DROP CONSTRAINT IF EXISTS chk_email_deliveries_attempt_count_nonnegative,
  DROP CONSTRAINT IF EXISTS chk_email_deliveries_idempotency_nonempty;

ALTER TABLE public.email_deliveries
  ADD CONSTRAINT chk_email_deliveries_status
    CHECK (delivery_status IN ('pending', 'sent', 'delivered', 'failed', 'bounced', 'spam')),
  ADD CONSTRAINT chk_email_deliveries_attempt_count_nonnegative
    CHECK (attempt_count >= 0),
  ADD CONSTRAINT chk_email_deliveries_idempotency_nonempty
    CHECK (btrim(idempotency_key) <> '');

-- Strict RLS & role isolation (never expose email delivery metadata to public/authenticated clients)
ALTER TABLE public.email_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access to email_deliveries"
  ON public.email_deliveries;
DROP POLICY IF EXISTS "Allow public read access to email_deliveries"
  ON public.email_deliveries;
DROP POLICY IF EXISTS "Allow service role full access to email_deliveries"
  ON public.email_deliveries;

REVOKE ALL ON TABLE public.email_deliveries FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.email_deliveries TO service_role;

CREATE POLICY "Allow service role full access to email_deliveries"
  ON public.email_deliveries
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

COMMENT ON TABLE public.email_deliveries IS 'Stores private transactional email delivery logs with idempotency guarantees (service_role only).';
