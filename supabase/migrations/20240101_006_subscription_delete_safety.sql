-- Migration: 20240101_006_subscription_delete_safety
-- Purpose: Prevent ON DELETE SET NULL conflicts on price_alert_subscriptions when
--          deleting a report whose subscriber also holds a global (report_id IS NULL) alert,
--          and re-assert strict default-deny RLS across all tables.
-- Execution order: 6 of 6 (depends on 001..005)

CREATE OR REPLACE FUNCTION public.cleanup_conflicting_subscriptions_before_report_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Remove report-scoped rows that would collide with an existing global row (report_id IS NULL)
  -- when ON DELETE SET NULL executes.
  DELETE FROM public.price_alert_subscriptions AS scoped
  WHERE scoped.report_id = OLD.id
    AND EXISTS (
      SELECT 1
      FROM public.price_alert_subscriptions AS global_sub
      WHERE global_sub.report_id IS NULL
        AND lower(global_sub.email) = lower(scoped.email)
    );

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_cleanup_subscriptions_on_report_delete
  ON public.optimization_reports;

CREATE TRIGGER trigger_cleanup_subscriptions_on_report_delete
  BEFORE DELETE ON public.optimization_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.cleanup_conflicting_subscriptions_before_report_delete();

-- Ensure strict default-deny RLS remains enforced across all 4 tables
ALTER TABLE public.optimization_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_alert_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_deliveries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.optimization_reports FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.leads FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.price_alert_subscriptions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.email_deliveries FROM PUBLIC, anon, authenticated;

GRANT ALL ON TABLE public.optimization_reports TO service_role;
GRANT ALL ON TABLE public.leads TO service_role;
GRANT ALL ON TABLE public.price_alert_subscriptions TO service_role;
GRANT ALL ON TABLE public.email_deliveries TO service_role;
