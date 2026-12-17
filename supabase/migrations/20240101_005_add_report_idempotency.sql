-- Migration: 20240101_005_add_report_idempotency
-- Table: public.optimization_reports
-- Purpose: Add session-scoped idempotency, canonical workload & pricing snapshot
--          fingerprints, explicit publication state, and full audit-field immutability.
-- Execution order: 5 of 6 (verified unapplied; depends on 001_create_optimization_reports)

ALTER TABLE public.optimization_reports
  ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(255),
  ADD COLUMN IF NOT EXISTS session_id_hash VARCHAR(64),
  ADD COLUMN IF NOT EXISTS canonical_workload_fingerprint VARCHAR(64),
  ADD COLUMN IF NOT EXISTS pricing_snapshot_fingerprint VARCHAR(64),
  ADD COLUMN IF NOT EXISTS calculation_engine_version VARCHAR(30) NOT NULL DEFAULT '1.0.0',
  ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

-- Drop any legacy global index name if created previously and replace with session-scoped index
DROP INDEX IF EXISTS public.idx_optimization_reports_idempotency_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_optimization_reports_session_idempotency
  ON public.optimization_reports(session_id_hash, idempotency_key)
  WHERE idempotency_key IS NOT NULL AND session_id_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_optimization_reports_session_hash
  ON public.optimization_reports(session_id_hash)
  WHERE session_id_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_optimization_reports_published_public_id
  ON public.optimization_reports(public_id)
  WHERE is_published = true;

-- Audit & publication constraints (idempotent)
ALTER TABLE public.optimization_reports
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_idempotency_nonempty,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_session_hash_hex,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_fingerprint_nonempty,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_pricing_fingerprint_nonempty,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_engine_version_nonempty,
  DROP CONSTRAINT IF EXISTS chk_optimization_reports_published_consistency;

ALTER TABLE public.optimization_reports
  ADD CONSTRAINT chk_optimization_reports_idempotency_nonempty
    CHECK (idempotency_key IS NULL OR btrim(idempotency_key) <> ''),
  ADD CONSTRAINT chk_optimization_reports_session_hash_hex
    CHECK (session_id_hash IS NULL OR session_id_hash ~ '^[A-Fa-f0-9]{64}$'),
  ADD CONSTRAINT chk_optimization_reports_fingerprint_nonempty
    CHECK (canonical_workload_fingerprint IS NULL OR canonical_workload_fingerprint ~ '^[A-Fa-f0-9]{64}$'),
  ADD CONSTRAINT chk_optimization_reports_pricing_fingerprint_nonempty
    CHECK (pricing_snapshot_fingerprint IS NULL OR pricing_snapshot_fingerprint ~ '^[A-Fa-f0-9]{64}$'),
  ADD CONSTRAINT chk_optimization_reports_engine_version_nonempty
    CHECK (calculation_engine_version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  ADD CONSTRAINT chk_optimization_reports_published_consistency
    CHECK (is_published = false OR published_at IS NOT NULL);

-- Protect BOTH snapshot financial columns AND audit/ownership columns while allowing
-- explicit one-way publication updates (`is_published` + `published_at`) without mutating snapshots.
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
    OR NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key
    OR NEW.session_id_hash IS DISTINCT FROM OLD.session_id_hash
    OR NEW.canonical_workload_fingerprint IS DISTINCT FROM OLD.canonical_workload_fingerprint
    OR NEW.pricing_snapshot_fingerprint IS DISTINCT FROM OLD.pricing_snapshot_fingerprint
    OR NEW.calculation_engine_version IS DISTINCT FROM OLD.calculation_engine_version
  THEN
    RAISE EXCEPTION 'optimization_reports snapshots and audit fields are immutable and cannot be overwritten';
  END IF;

  IF OLD.is_published = true AND NEW.is_published = false THEN
    RAISE EXCEPTION 'Published report snapshots cannot be silently unpublished';
  END IF;

  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_optimization_reports_immutable ON public.optimization_reports;
CREATE TRIGGER trigger_optimization_reports_immutable
  BEFORE UPDATE ON public.optimization_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_optimization_report_snapshot_overwrite();

COMMENT ON COLUMN public.optimization_reports.session_id_hash IS 'SHA-256 hash of server-signed HttpOnly anonymous session identifier owning this private report.';
COMMENT ON COLUMN public.optimization_reports.idempotency_key IS 'Session-scoped operation UUID v4 used to deduplicate save retries safely.';
COMMENT ON COLUMN public.optimization_reports.is_published IS 'Explicit user-consented publication flag; unpublished reports return 404 on public endpoints.';
