import { ArrowDownRight, Layers, ShieldCheck, Sparkles } from "lucide-react";

const SAMPLE_WORKLOADS = [
  {
    name: "Customer Support Triage",
    current: "OpenAI · gpt-6.3-astra",
    lever: "Quality-constrained routing",
    monthlyRequests: "450,000 req/mo",
    baseline: "$1,420",
    projected: "$310",
    savings: "-$1,110",
  },
  {
    name: "Document Summarisation",
    current: "Anthropic · claude-sonnet-5-5",
    lever: "65% prefix + 40% batch",
    monthlyRequests: "180,000 req/mo",
    baseline: "$980",
    projected: "$490",
    savings: "-$490",
  },
  {
    name: "RAG Knowledge Assistant",
    current: "Google · gemini-4-hydrogen",
    lever: "Reusable system prompt cache",
    monthlyRequests: "320,000 req/mo",
    baseline: "$840",
    projected: "$525",
    savings: "-$315",
  },
];

export function HeroPreview() {
  return (
    <div
      className="rounded-2xl border border-border bg-surface shadow-elevated overflow-hidden"
      aria-label="Illustrative TokenWise AI cost optimization dashboard preview"
    >
      {/* Window chrome / status header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-muted/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
          <span className="ml-1.5 text-xs font-medium text-muted font-mono">
            tokenwise.local/analysis-preview
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Illustrative preview
        </span>
      </div>

      {/* Financial summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border border-b border-border">
        <div className="p-4">
          <p className="text-xs font-medium text-muted">Illustrative Current Spend</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
            $3,240<span className="text-xs font-normal text-subtle">/mo</span>
          </p>
          <p className="mt-1 text-[11px] text-subtle">Across 3 sample workloads</p>
        </div>
        <div className="p-4">
          <p className="text-xs font-medium text-muted">Illustrative Optimized</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-primary tabular-nums">
            $1,325<span className="text-xs font-normal text-subtle">/mo</span>
          </p>
          <p className="mt-1 text-[11px] text-subtle">Routing + prefix + batch</p>
        </div>
        <div className="p-4 bg-savings-bg/60">
          <p className="text-xs font-semibold text-savings">Projected Monthly Savings</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="text-2xl font-bold tracking-tight text-savings tabular-nums">
              $1,915
            </p>
            <span className="inline-flex items-center gap-0.5 rounded-full border border-savings-border bg-white px-2 py-0.5 text-[11px] font-semibold text-savings tabular-nums">
              <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
              59%
            </span>
          </div>
          <p className="mt-1 text-[11px] text-savings/90 tabular-nums">
            ~$22,980 illustrative annual impact
          </p>
        </div>
      </div>

      {/* Workload breakdown rows */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-medium text-subtle px-1">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Sample Workload Breakdown
          </span>
          <span>Est. Delta</span>
        </div>

        <div className="divide-y divide-border rounded-xl border border-border bg-background/50">
          {SAMPLE_WORKLOADS.map((item) => (
            <div
              key={item.name}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">{item.name}</p>
                  <span className="rounded-md border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-muted">
                    {item.current}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-subtle">
                  {item.monthlyRequests} · {item.lever}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                <span className="text-xs text-subtle line-through">{item.baseline}</span>
                <span className="text-sm font-semibold text-foreground">{item.projected}</span>
                <span className="rounded-md border border-savings-border bg-savings-bg px-2 py-0.5 text-xs font-semibold text-savings">
                  {item.savings}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Disclosure */}
      <div className="flex items-center justify-between gap-3 border-t border-border bg-surface-muted/50 px-4 py-2.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
          Illustrative sample only. Capture and validate your workloads today; live cost calculations are coming soon.
        </span>
      </div>
    </div>
  );
}
