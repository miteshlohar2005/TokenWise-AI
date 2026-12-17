"use client";

import { useState, type FormEvent } from "react";
import { Mail, CheckCircle2, AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "../ui/Button";
import { FormField } from "../ui/FormField";

const SPEND_BAND_OPTIONS = [
  { value: "", label: "Select spend range (optional)" },
  { value: "0-100", label: "Under $100 / month" },
  { value: "100-500", label: "$100 – $500 / month" },
  { value: "500-1000", label: "$500 – $1,000 / month" },
  { value: "1000-5000", label: "$1,000 – $5,000 / month" },
  { value: "5000+", label: "$5,000+ / month" },
] as const;

export interface LeadCaptureFormProps {
  reportPublicId: string | null;
  onEnsureSavedReport?: () => Promise<string | null>;
}

const INPUT_CLASS =
  "w-full h-11 rounded-lg border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors";

export function LeadCaptureForm({
  reportPublicId,
  onEnsureSavedReport,
}: LeadCaptureFormProps) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);

  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedState, setSubmittedState] = useState<{
    email: string;
    emailStatus: string;
    providerAccepted: boolean;
  } | null>(null);

  const validateEmailField = (value: string): string | undefined => {
    const trimmed = value.trim();
    if (!trimmed) {
      return "Email address is required to send your optimization summary.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return "Please enter a valid work or personal email address.";
    }
    return undefined;
  };

  const submitLead = async () => {
    const validationError = validateEmailField(email);
    setEmailError(validationError);
    if (validationError) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      let targetReportId = reportPublicId;
      if (!targetReportId && onEnsureSavedReport) {
        targetReportId = await onEnsureSavedReport();
      }

      if (!targetReportId) {
        setSubmitError(
          "Could not persist the report before sending. Please try saving your report first."
        );
        return;
      }

      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportPublicId: targetReportId,
          email: email.trim().toLowerCase(),
          ...(companyName.trim() ? { companyName: companyName.trim() } : {}),
          ...(role.trim() ? { role: role.trim() } : {}),
          ...(monthlySpendBand ? { monthlySpendBand } : {}),
          marketingConsent,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        emailStatus?: string;
        providerAccepted?: boolean;
      };

      if (response.status === 409 || payload.code === "duplicate_lead") {
        setSubmittedState({
          email: email.trim().toLowerCase(),
          emailStatus: "already_sent",
          providerAccepted: true,
        });
        return;
      }

      if (!response.ok) {
        setSubmitError(
          payload.error || "Unable to email the optimization summary right now."
        );
        return;
      }

      setSubmittedState({
        email: email.trim().toLowerCase(),
        emailStatus: payload.emailStatus ?? "skipped",
        providerAccepted: Boolean(payload.providerAccepted),
      });
    } catch {
      setSubmitError(
        "Network error while submitting your email request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await submitLead();
  };

  return (
    <section
      aria-labelledby="lead-capture-heading"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card space-y-4"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
            <h3 id="lead-capture-heading" className="text-base font-bold text-foreground">
              Email This Optimization Summary
            </h3>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            Optional: receive a formatted copy of your savings breakdown, model recommendations,
            and pricing assumptions by email. All results remain accessible without signing up.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-muted shrink-0">
          <ShieldCheck className="h-3.5 w-3.5 text-savings" aria-hidden="true" />
          No login required
        </span>
      </div>

      {submittedState ? (
        <div
          role="status"
          className="rounded-xl border border-savings-border bg-savings-bg p-4 flex items-start gap-3"
        >
          <CheckCircle2 className="h-5 w-5 text-savings shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-foreground">
              {submittedState.providerAccepted
                ? "Report email request accepted"
                : "Your report preference was saved"}
            </p>
            <p className="text-xs text-muted">
              {submittedState.emailStatus === "already_sent"
                ? `A summary was already queued for ${submittedState.email} on this report.`
                : submittedState.providerAccepted
                  ? `Our email provider accepted the report summary for ${submittedState.email}.`
                  : `Saved for ${submittedState.email}. Transactional email delivery is currently unavailable in this environment, but your report remains available on screen and via PDF download.`}
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="lead-email"
              label="Work or Personal Email"
              required
              error={emailError}
              helperText="Used only to deliver your requested optimization summary."
            >
              <input
                id="lead-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(undefined);
                }}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "lead-email-error" : "lead-email-helper"}
                placeholder="you@company.com"
                className={INPUT_CLASS}
                disabled={submitting}
              />
            </FormField>

            <FormField
              id="lead-company"
              label="Company"
              helperText="Optional — never included in public reports."
            >
              <input
                id="lead-company"
                type="text"
                autoComplete="organization"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Labs"
                maxLength={255}
                className={INPUT_CLASS}
                disabled={submitting}
              />
            </FormField>

            <FormField id="lead-role" label="Job Role">
              <input
                id="lead-role"
                type="text"
                autoComplete="organization-title"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="VP Engineering / ML Lead"
                maxLength={100}
                className={INPUT_CLASS}
                disabled={submitting}
              />
            </FormField>

            <FormField id="lead-spend-band" label="Monthly AI Spend Band">
              <select
                id="lead-spend-band"
                value={monthlySpendBand}
                onChange={(e) => setMonthlySpendBand(e.target.value)}
                className={INPUT_CLASS}
                disabled={submitting}
              >
                {SPEND_BAND_OPTIONS.map((opt) => (
                  <option key={opt.value || "empty"} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="rounded-lg border border-border bg-surface-muted/60 p-3 space-y-2">
            <label
              htmlFor="lead-marketing-consent"
              className="flex items-start gap-2.5 text-xs text-foreground cursor-pointer"
            >
              <input
                id="lead-marketing-consent"
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => setMarketingConsent(e.target.checked)}
                disabled={submitting}
                className="mt-0.5 h-4 w-4 rounded border-border-strong text-primary focus:ring-primary"
              />
              <span>
                Send occasional TokenWise AI product updates and benchmark notes (optional).
              </span>
            </label>
            <p className="text-[11px] text-subtle pl-6">
              Privacy notice: your email and optional profile fields are stored privately and
              never shared on public report links.
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 flex items-center justify-between gap-3"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {submitError}
              </span>
              <button
                type="button"
                onClick={submitLead}
                disabled={submitting}
                className="font-semibold underline hover:no-underline shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <div className="flex items-center justify-end">
            <Button type="submit" disabled={submitting} size="md">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending summary…
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Email Report Summary
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
