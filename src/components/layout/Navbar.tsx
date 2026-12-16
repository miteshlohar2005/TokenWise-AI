"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "../../lib/utils";
import { ButtonLink } from "../ui/Button";

const NAV_LINKS = [
  { href: "/#providers", label: "Providers" },
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#privacy", label: "Privacy" },
  { href: "/#faq", label: "FAQ" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isOptimizer = pathname === "/optimizer" || pathname?.startsWith("/costs");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-foreground focus-visible:rounded-lg"
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white shadow-xs"
                aria-hidden="true"
              >
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight text-foreground">
                TokenWise <span className="text-primary">AI</span>
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/optimizer"
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isOptimizer
                    ? "bg-primary-light text-primary font-semibold"
                    : "text-muted hover:bg-surface-muted hover:text-foreground"
                )}
              >
                Optimizer
              </Link>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-savings" aria-hidden="true" />
              No login required
            </span>
            {!isOptimizer && (
              <ButtonLink href="/optimizer" size="sm">
                Analyze my AI costs
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </ButtonLink>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-muted transition-colors"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-panel"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-nav-panel"
          className="md:hidden border-t border-border bg-surface px-4 py-4 shadow-elevated"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-11 items-center rounded-lg px-3 text-sm font-medium text-muted hover:bg-surface-muted hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/optimizer"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex h-11 items-center rounded-lg px-3 text-sm font-medium",
                isOptimizer
                  ? "bg-primary-light text-primary font-semibold"
                  : "text-muted hover:bg-surface-muted hover:text-foreground"
              )}
            >
              Optimizer Workspace
            </Link>
            <div className="pt-3 mt-2 border-t border-border">
              <ButtonLink
                href="/optimizer"
                size="md"
                className="w-full"
                onClick={() => setMobileMenuOpen(false)}
              >
                Analyze my AI costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
