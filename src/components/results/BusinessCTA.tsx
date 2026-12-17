"use client";

import { useState } from "react";
import { ArrowUpRight, CheckCircle2, Info, TrendingDown } from "lucide-react";
import { PriceAlertForm } from "../alerts/PriceAlertForm";

function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export interface BusinessCTAProps {
  monthlySavings: number;
  monthlySavingsBeforeMeterline: number;
  reportPublicId?: string | null;
  defaultProviders?: string[];
  defaultModels?: string[];
  onRequestConsultation?: () => void;
}

export function BusinessCTA({
  monthlySavings,
  monthlySavingsBeforeMeterline,
  reportPublicId = null,
  defaultProviders = [],
  defaultModels = [],
  onRequestConsultation,
}: BusinessCTAProps) {
  const [consultationRequested, setConsultationRequested] = useState(false);

  // Strict boundaries: > $1,000 => Meterline consultation; < $50 => Low-savings + price alert;
  // $50 to $1,000 inclusive => Standard optimization action recommendations.
  const isHighSavings = monthlySavings > 1000;
  const isLowSavings = monthlySavings < 50;
  const bookingUrl = process.env.NEXT_PUBLIC_METERLINE_BOOKING_URL?.trim() || null;

  let heading: string;
  let description: string;
  let badge: string;

  if (isHighSavings) {
    badge = "High-impact savings";
    heading = "Schedule a Meterline architecture review";
    description = `Your estimated savings reach ${formatUsd(
      monthlySavings
    )}/month (${formatUsd(
      monthlySavingsBeforeMeterline
    )}/mo before Meterline committed capacity). Dedicated routing, caching tuning, and committed terms can compound these gains.`;
  } else if (isLowSavings) {
    badge = "Modest optimization headroom";
    heading = "Current spend is already close to floor rates";
    description = `Estimated savings are ${formatUsd(
      monthlySavings
    )}/month. At this volume, model swaps yield limited immediate dollar upside—track provider rate drops instead so you catch the next price cut automatically.`;
  } else {
    badge = "Actionable savings";
    heading = "Apply recommended model & caching updates";
    description = `You can save approximately ${formatUsd(
      monthlySavings
    )}/month (${formatUsd(
      monthlySavingsBeforeMeterline
    )}/mo before Meterline) by rolling out the recommended model tier and prefix/batch changes.`;
  }

  const handleInterestAction = () => {
    setConsultationRequested(true);
    onRequestConsultation?.();
  };

  return (
    <section
      aria-label="Optimization next steps"
      className={
        isHighSavings
          ? "rounded-2xl border border-primary-border bg-primary-light/60 p-5 sm:p-6 space-y-3"
          : isLowSavings
          ? "rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4"
          : "rounded-2xl border border-savings-border bg-savings-bg/50 p-5 sm:p-6 space-y-3"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
          {isLowSavings ? (
            <Info className="h-4 w-4 text-muted" aria-hidden="true" />
          ) : (
            <TrendingDown className="h-4 w-4 text-savings" aria-hidden="true" />
          )}
          {badge}
        </span>
        {isHighSavings && (
          <ArrowUpRight className="h-4 w-4 text-primary" aria-hidden="true" />
        )}
      </div>

      <h3 className="text-base font-bold text-foreground">{heading}</h3>
      <p className="text-xs text-muted leading-relaxed">{description}</p>

      {isHighSavings && (
        <div className="pt-1">
          {bookingUrl ? (
            <a
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover transition-colors"
            >
              Book Meterline Consultation
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : consultationRequested ? (
            <div
              role="status"
              className="rounded-lg border border-primary-border bg-surface p-3 text-xs text-foreground flex items-start gap-2"
            >
              <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Interest noted. Save and share your report reference or submit your email below
                so an engineer can follow up on high-volume committed pricing.
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleInterestAction}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover transition-colors cursor-pointer"
            >
              Request Meterline Consultation
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {isLowSavings && (
        <PriceAlertForm
          compact
          reportPublicId={reportPublicId}
          defaultProviders={defaultProviders}
          defaultModels={defaultModels}
        />
      )}
    </section>
  );
}
