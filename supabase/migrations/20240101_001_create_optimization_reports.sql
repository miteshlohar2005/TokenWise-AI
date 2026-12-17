-- Migration: 20240101_001_create_optimization_reports
-- Table: public.optimization_reports
-- Purpose: Stores immutable cost optimization report snapshots with financial
--          reconciliation constraints and strict server-only RLS isolation.
-- Execution order: 1 of 4

CREATE TABLE IF NOT EXISTS public.optimization_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  workloads JSONB NOT NULL DEFAULT '[]'::jsonb,
  optimization_result JSONB NOT NULL DEFAULT '{}'::jsonb,
  pricing_snapshot_version VARCHAR(30) NOT NULL,
  pricing_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  current_monthly_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  optimized_monthly_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  monthly_savings NUMERIC(12, 2) NOT NULL DEFAULT 0,
  annual_savings NUMERIC(12, 2) NOT NULL DEFAULT 0,
  savings_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_optimization_reports_public_id
  ON public.optimization_reports(public_id);

CREATE INDEX IF NOT EXISTS idx_optimization_reports_created_at
  ON public.optimization_reports(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_optimization_reports_currency
  ON public.optimization_reports(currency);

-- Monetary, currency, and financial reconciliation CHECK constraints (idempotent)
ALTER TABLE public.optimization_reports
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_savings_pct,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_costs_nonnegative,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_optimized_nonnegative,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_savings_nonnegative,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_annual_savings_nonnegative,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_optimized_lte_current,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_monthly_reconciliation,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_annual_reconciliation,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_currency_iso;

ALTER TABLE public.optimization_reports
  ADD CONSTRAINT chk_optimization_reports_savings_pct
    CHECK (savings_percentage >= 0 AND savings_percentage <= 100),
  ADD CONSTRAINT chk_optimization_reports_costs_nonnegative
    CHECK (current_monthly_cost >= 0),
  ADD CONSTRAINT chk_optimization_reports_optimized_nonnegative
    CHECK (optimized_monthly_cost >= 0),
  ADD CONSTRAINT chk_optimization_reports_savings_nonnegative
    CHECK (monthly_savings >= 0),
  ADD CONSTRAINT chk_optimization_reports_annual_savings_nonnegative
    CHECK (annual_savings >= 0),
  ADD CONSTRAINT chk_optimization_reports_optimized_lte_current
    CHECK (optimized_monthly_cost <= current_monthly_cost),
  ADD CONSTRAINT chk_optimization_reports_monthly_reconciliation
    CHECK (monthly_savings = current_monthly_cost - optimized_monthly_cost),
  ADD CONSTRAINT chk_optimization_reports_annual_reconciliation
    CHECK (abs(annual_savings - (monthly_savings * 12)) <= 0.12),
  ADD CONSTRAINT chk_optimization_reports_currency_iso
    CHECK (currency ~ '^[A-Z]{3}$');

-- Strict RLS & role isolation (zero anon/authenticated direct table access)
ALTER TABLE public.optimization_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read access to optimization_reports"
  ON public.optimization_reports;
DROP POLICY IF EXISTS "Allow public read access to optimization_reports"
  ON public.optimization_reports;
DROP POLICY IF EXISTS "Allow service role full access to optimization_reports"
  ON public.optimization_reports;

REVOKE ALL ON TABLE public.optimization_reports FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.optimization_reports TO service_role;

CREATE POLICY "Allow service role full access to optimization_reports"
  ON public.optimization_reports
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Prevent silent overwriting of immutable report snapshots
CREATE OR REPLACE FUNCTION public.prevent_optimization_report_snapshot_overwrite()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
    OR NEW.public_id IS DISTINCT FROM OLD.public_id
    OR NEW.workloads IS DISTINCT FROM OLD.workloads
    OR NEW.optimization_result IS DISTINCT FROM OLD.optimization_result
    OR NEW.pricing_snapshot_version IS DISTINCT FROM OLD.pricing_snapshot_version
    OR NEW.pricing_snapshot IS DISTINCT FROM OLD.pricing_snapshot
    OR NEW.current_monthly_cost IS DISTINCT FROM OLD.current_monthly_cost
    OR NEW.optimized_monthly_cost IS DISTINCT FROM OLD.optimized_monthly_cost
    OR NEW.monthly_savings IS DISTINCT FROM OLD.monthly_savings
    OR NEW.annual_savings IS DISTINCT FROM OLD.annual_savings
    OR NEW.savings_percentage IS DISTINCT FROM OLD.savings_percentage
    OR NEW.currency IS DISTINCT FROM OLD.currency
    OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'optimization_reports snapshots are immutable and cannot be overwritten';
  END IF;
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_optimization_reports_updated_at ON public.optimization_reports;
DROP TRIGGER IF EXISTS trigger_optimization_reports_immutable ON public.optimization_reports;

CREATE TRIGGER trigger_optimization_reports_immutable
  BEFORE UPDATE ON public.optimization_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_optimization_report_snapshot_overwrite();

COMMENT ON TABLE public.optimization_reports IS 'Stores immutable cost optimization report snapshots with versioned pricing metadata and reconciled monetary metrics.';
COMMENT ON COLUMN public.optimization_reports.public_id IS 'Random UUID lookup key served through allowlisted server-side API projections (never direct anon/authenticated table access).';
