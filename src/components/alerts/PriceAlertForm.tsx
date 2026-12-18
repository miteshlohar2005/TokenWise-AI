"use client";

import { useState, type FormEvent } from "react";
import { BellRing, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "../ui/Button";
import { FormField } from "../ui/FormField";

const PROVIDER_PREFERENCE_OPTIONS = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "google", label: "Google Gemini" },
  { id: "mistral", label: "Mistral" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "groq", label: "Groq" },
  { id: "together", label: "Together AI" },
] as const;

export interface PriceAlertFormProps {
  reportPublicId?: string | null;
  defaultProviders?: string[];
  defaultModels?: string[];
  compact?: boolean;
}

export function PriceAlertForm({
  reportPublicId = null,
  defaultProviders = [],
  defaultModels = [],
  compact = false,
}: PriceAlertFormProps) {
  const [email, setEmail] = useState("");
  const [providers, setProviders] = useState<string[]>(defaultProviders);
  const [consent, setConsent] = useState(false);

  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [consentError, setConsentError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState<{
    status: string;
    message: string;
  } | null>(null);

  const toggleProvider = (providerId: string) => {
    setProviders((prev) =>
      prev.includes(providerId)
        ? prev.filter((item) => item !== providerId)
        : [...prev, providerId]
    );
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError("Please enter a valid email address.");
      return;
    }
    setEmailError(undefined);

    if (!consent) {
      setConsentError("Please check the consent box to activate price alert signup.");
      return;
    }
    setConsentError(undefined);

    setSubmitting(true);
    try {
      const response = await fetch("/api/price-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed.toLowerCase(),
          consent: true,
          providerPreferences: providers,
          modelPreferences: defaultModels,
          ...(reportPublicId ? { reportPublicId } : {}),
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        message?: string;
      };

      if (response.status === 409 || payload.code === "duplicate_subscription") {
        setSubscribed({
          status: "already_subscribed",
          message: "You are already subscribed to pricing snapshot alerts for this scope.",
        });
        return;
      }

      if (!response.ok) {
        setSubmitError(payload.error || "Unable to save price alert subscription.");
        return;
      }

      setSubscribed({
        status: "active",
        message:
          payload.message ||
          "Your price alert preferences have been saved.",
      });
    } catch {
      setSubmitError("Network error while saving your alert preference. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (subscribed) {
    return (
      <div
        role="status"
        className="rounded-xl border border-savings-border bg-savings-bg p-4 flex items-start gap-3"
      >
        <CheckCircle2 className="h-5 w-5 text-savings shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-foreground">Price alert preference saved</p>
          <p className="text-muted leading-relaxed">{subscribed.message}</p>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={
        compact
          ? "space-y-3 rounded-xl border border-border bg-surface p-4"
          : "space-y-4 rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-card"
      }
    >
      <div className="flex items-center gap-2">
        <BellRing className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
        <h4 className="text-sm font-bold text-foreground">
          Get notified when provider rates drop
        </h4>
      </div>
      <p className="text-xs text-muted leading-relaxed">
        Store preferences for verified official token rate updates on the models in your stack.
        Subscriptions are saved securely (with one-click unsubscribe support); automated scheduled
        monitoring is not yet active until background jobs are enabled.
      </p>

      <FormField id={`alert-email-${compact ? "compact" : "full"}`} label="Email address" required error={emailError}>
        <input
          id={`alert-email-${compact ? "compact" : "full"}`}
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError(undefined);
          }}
          placeholder="alerts@company.com"
          disabled={submitting}
          className="w-full h-10 rounded-lg border border-border-strong bg-background px-3 text-sm text-foreground placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
      </FormField>

      <fieldset className="space-y-1.5">
        <legend className="text-xs font-medium text-foreground">
          Providers to track (optional)
        </legend>
        <div className="flex flex-wrap gap-2">
          {PROVIDER_PREFERENCE_OPTIONS.map((opt) => {
            const selected = providers.includes(opt.id);
            return (
              <label
                key={opt.id}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs cursor-pointer transition-colors ${
                  selected
                    ? "border-primary-border bg-primary-light text-primary font-semibold"
                    : "border-border bg-background text-muted hover:text-foreground"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => toggleProvider(opt.id)}
                  className="sr-only"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-1">
        <label className="flex items-start gap-2 text-xs text-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked);
              if (consentError) setConsentError(undefined);
            }}
            disabled={submitting}
            className="mt-0.5 h-4 w-4 rounded border-border-strong text-primary focus:ring-primary"
          />
          <span>
            I agree to receive LLM pricing change notifications at this address and understand I
            can unsubscribe anytime.
          </span>
        </label>
        {consentError && (
          <p role="alert" className="text-xs font-medium text-error pl-6">
            {consentError}
          </p>
        )}
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 flex items-center gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" variant="outline" size="sm" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : (
            <>
              <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
              Notify me of rate drops
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
