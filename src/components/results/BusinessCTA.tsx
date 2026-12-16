"use client";

import { ArrowUpRight, Info, TrendingDown } from "lucide-react";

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
}

export function BusinessCTA({
  monthlySavings,
  monthlySavingsBeforeMeterline,
}: BusinessCTAProps) {
  const isHighSavings = monthlySavings >= 1000;
  const isLowSavings = monthlySavings < 50;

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
    )}/mo before Meterline committed capacity). Larger AI spends often unlock additional routing and reserved throughput terms.`;
  } else if (isLowSavings) {
    badge = "Modest optimization headroom";
    heading = "Current spend is already close to floor rates";
    description = `Estimated savings are ${formatUsd(
      monthlySavings
    )}/month. At this spend level, switching models or refactoring caching yields limited dollar upside until request volume grows.`;
  } else {
    badge = "Actionable savings";
    heading = "Apply recommended model & caching updates";
    description = `You can save approximately ${formatUsd(
      monthlySavings
    )}/month (${formatUsd(
      monthlySavingsBeforeMeterline
    )}/mo before Meterline) by rolling out the recommended model tier and prefix/batch changes.`;
  }

  return (
    <section
      aria-label="Optimization next steps"
      className={
        isHighSavings
          ? "rounded-2xl border border-primary-border bg-primary-light/60 p-5 sm:p-6 space-y-2.5"
          : isLowSavings
          ? "rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-2.5"
          : "rounded-2xl border border-savings-border bg-savings-bg/50 p-5 sm:p-6 space-y-2.5"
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
    </section>
  );
}
