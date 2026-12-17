"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, MailX } from "lucide-react";
import { Button } from "../ui/Button";

export interface UnsubscribeClientProps {
  token: string | null;
}

export function UnsubscribeClient({ token }: UnsubscribeClientProps) {
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "unsubscribed" | "already_unsubscribed" | "not_found" | "error"
  >("idle");
  const [message, setMessage] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!token) {
      setStatus("not_found");
      setMessage("Missing or invalid unsubscribe token.");
      return;
    }

    setSubmitting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/price-alerts/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        status?: "unsubscribed" | "already_unsubscribed";
        message?: string;
        error?: string;
      };

      if (response.status === 404 || response.status === 400) {
        setStatus("not_found");
        setMessage(payload.error || "This unsubscribe link is invalid or expired.");
        return;
      }

      if (!response.ok) {
        setStatus("error");
        setMessage(payload.error || "Could not process your request right now.");
        return;
      }

      setStatus(payload.status === "already_unsubscribed" ? "already_unsubscribed" : "unsubscribed");
      setMessage(payload.message || "You have been unsubscribed from price alerts.");
    } catch {
      setStatus("error");
      setMessage("Network error while processing your request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!token) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-card space-y-4">
        <div className="flex items-center gap-2 text-foreground">
          <AlertCircle className="h-5 w-5 text-amber-600" aria-hidden="true" />
          <h1 className="text-xl font-bold">Invalid Unsubscribe Link</h1>
        </div>
        <p className="text-sm text-muted leading-relaxed">
          No unsubscribe token was found in this link. Please open the complete unsubscribe URL
          from your confirmation notice.
        </p>
        <Link href="/" className="text-sm font-medium text-primary hover:underline inline-block">
          Return to TokenWise AI
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-card space-y-5">
      <div className="flex items-center gap-2.5">
        <MailX className="h-6 w-6 text-primary" aria-hidden="true" />
        <h1 className="text-xl font-bold text-foreground">
          Unsubscribe from Price Alerts
        </h1>
      </div>

      {status === "unsubscribed" || status === "already_unsubscribed" ? (
        <div
          role="status"
          className="rounded-xl border border-savings-border bg-savings-bg p-4 flex items-start gap-3"
        >
          <CheckCircle2 className="h-5 w-5 text-savings shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-foreground">
              {status === "already_unsubscribed"
                ? "Already unsubscribed"
                : "Unsubscribe confirmed"}
            </p>
            <p className="text-xs text-muted">{message}</p>
          </div>
        </div>
      ) : status === "not_found" || status === "error" ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3"
        >
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-red-800">Unable to unsubscribe</p>
            <p className="text-xs text-red-700">{message}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-muted leading-relaxed">
            Click the button below to opt out of future provider pricing change notifications. No
            changes are made automatically when visiting this page.
          </p>
          <Button type="button" onClick={handleConfirm} disabled={submitting} size="md">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Updating preferences…
              </>
            ) : (
              "Confirm Unsubscribe"
            )}
          </Button>
        </div>
      )}

      <div className="pt-2 border-t border-border">
        <Link href="/optimizer" className="text-xs font-medium text-primary hover:underline">
          Open TokenWise AI Optimizer
        </Link>
      </div>
    </div>
  );
}
