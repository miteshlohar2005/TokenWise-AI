import type { LucideIcon } from "lucide-react";
import { cn } from "../../lib/utils";

export interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  status: "implemented" | "upcoming";
  statusLabel: string;
}

export function FeatureCard({
  icon: Icon,
  title,
  description,
  status,
  statusLabel,
}: FeatureCardProps) {
  const isImplemented = status === "implemented";

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-card transition-all duration-150 hover:border-border-strong hover:shadow-elevated">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-xl border",
              isImplemented
                ? "border-primary-border bg-primary-light text-primary"
                : "border-border bg-surface-muted text-muted"
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
              isImplemented
                ? "border-savings-border bg-savings-bg text-savings"
                : "border-border bg-surface-muted text-muted"
            )}
          >
            {statusLabel}
          </span>
        </div>

        <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
          {title}
        </h3>
        <p className="mt-2 text-sm text-muted leading-relaxed">{description}</p>
      </div>
    </article>
  );
}
