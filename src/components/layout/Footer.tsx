import Link from "next/link";
import { ShieldCheck, Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 text-foreground">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white"
                aria-hidden="true"
              >
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight">
                TokenWise <span className="text-primary">AI</span>
              </span>
            </Link>
            <p className="max-w-md text-sm text-muted leading-relaxed">
              Developer-first LLM cost optimization workspace. Capture workloads locally,
              quantify prompt prefix and batch eligibility, and prepare for deterministic
              pricing analysis without exposing API keys.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg border border-savings-border bg-savings-bg px-3 py-1.5 text-xs font-medium text-savings">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              Zero API keys required — private browser-based drafts
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Product
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/optimizer" className="text-muted hover:text-primary transition-colors">
                  Optimizer Workspace
                </Link>
              </li>
              <li>
                <Link href="/#providers" className="text-muted hover:text-primary transition-colors">
                  Supported Providers
                </Link>
              </li>
              <li>
                <Link href="/#features" className="text-muted hover:text-primary transition-colors">
                  Implemented &amp; Upcoming
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="text-muted hover:text-primary transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Trust &amp; Source
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#privacy" className="text-muted hover:text-primary transition-colors">
                  Privacy &amp; Transparency
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="text-muted hover:text-primary transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/miteshlohar2005/TokenWise-AI"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted hover:text-primary transition-colors"
                >
                  GitHub Repository
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-xs text-subtle sm:flex-row sm:items-center">
          <p>© 2026 TokenWise AI. Built for transparent LLM unit economics.</p>
          <p>Multi-workload modeling · Instant browser drafts</p>
        </div>
      </div>
    </footer>
  );
}
