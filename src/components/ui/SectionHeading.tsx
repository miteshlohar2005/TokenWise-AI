import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  className?: string;
  badge?: ReactNode;
  id?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  className,
  badge,
  id,
}: SectionHeadingProps) {
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "space-y-3",
        isCentered ? "mx-auto max-w-2xl text-center" : "max-w-2xl text-left",
        className
      )}
    >
      {(eyebrow || badge) && (
        <div
          className={cn(
            "flex items-center gap-2.5",
            isCentered ? "justify-center" : "justify-start"
          )}
        >
          {eyebrow && (
            <span className="inline-flex items-center rounded-full border border-primary-border bg-primary-light px-3 py-1 text-xs font-semibold tracking-wide text-primary uppercase">
              {eyebrow}
            </span>
          )}
          {badge}
        </div>
      )}
      <h2
        id={id}
        className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground"
      >
        {title}
      </h2>
      {description && (
        <p className="text-base text-muted leading-relaxed">{description}</p>
      )}
    </div>
  );
}
