import {
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  HardDrive,
  KeyRound,
  Layers,
  Lock,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";
import { FAQAccordion, type FAQItem } from "../components/landing/FAQAccordion";
import { FeatureCard, type FeatureCardProps } from "../components/landing/FeatureCard";
import { HeroPreview } from "../components/landing/HeroPreview";
import { ProviderList } from "../components/landing/ProviderList";
import { ButtonLink } from "../components/ui/Button";
import { SectionHeading } from "../components/ui/SectionHeading";

const FEATURES: FeatureCardProps[] = [
  {
    icon: Layers,
    title: "Multi-Workload Input Modeling",
    description:
      "Capture separate AI workloads across chat, classification, summarisation, code generation, RAG, and agentic flows in one structured workspace.",
    status: "implemented",
    statusLabel: "Available now",
  },
  {
    icon: SlidersHorizontal,
    title: "Strict Provider & Model Validation",
    description:
      "Built-in validation checks token counts, percentage boundaries, safe integer limits, and valid provider-to-model pairings in real time.",
    status: "implemented",
    statusLabel: "Available now",
  },
  {
    icon: HardDrive,
    title: "Local-First Draft Persistence",
    description:
      "Your workload drafts and portfolio stay saved automatically in your browser with safe recovery and one-click reset.",
    status: "implemented",
    statusLabel: "Available now",
  },
  {
    icon: Calculator,
    title: "Transparent Cost Engine",
    description:
      "Compute baseline monthly spend and quality-constrained model alternatives using verified provider pricing tables with clear assumptions.",
    status: "upcoming",
    statusLabel: "Coming soon",
  },
  {
    icon: BarChart3,
    title: "Prefix Cache & Batch Attribution",
    description:
      "Measure incremental savings across reusable prompt prefixes and 24-hour batch eligibility without double-counting provider discounts.",
    status: "upcoming",
    statusLabel: "Coming soon",
  },
  {
    icon: Share2,
    title: "Shareable Financial Reports",
    description:
      "Generate sanitized, shareable cost breakdown URLs and visual charts for engineering and finance reviews without exposing company names.",
    status: "upcoming",
    statusLabel: "Coming soon",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Inventory your AI workloads",
    description:
      "Select your current provider and model, then enter monthly request volume, average input/output tokens, task type, and quality floor.",
    badge: "Available in Optimizer",
  },
  {
    step: "02",
    title: "Quantify caching & batch windows",
    description:
      "Specify what share of input tokens are reusable system prefixes and which requests can tolerate asynchronous 24-hour batch turnaround.",
    badge: "Available in Optimizer",
  },
  {
    step: "03",
    title: "Compare deterministic savings",
    description:
      "Upcoming pricing analysis applies verified provider rate tables, quality constraints, and non-overlapping optimization levers to rank lower-cost alternatives.",
    badge: "Coming soon",
  },
];

const PRIVACY_PILLARS = [
  {
    icon: KeyRound,
    title: "No API keys or credentials",
    description:
      "TokenWise AI never asks for OpenAI, Anthropic, or cloud provider API keys. Analyze spend structures without granting account access.",
  },
  {
    icon: Lock,
    title: "Browser-only draft storage",
    description:
      "Your workload inputs stay locally in your browser with live draft status visibility and instant reset.",
  },
  {
    icon: FileSpreadsheet,
    title: "Zero fabricated benchmarks",
    description:
      "Every preview number on this page is clearly labeled illustrative. Upcoming cost calculations will cite official provider pricing only.",
  },
  {
    icon: Database,
    title: "No login required to start",
    description:
      "Open the optimizer directly, structure multiple workloads, and iterate immediately without signup friction or email gates.",
  },
];

const FAQ_ITEMS: FAQItem[] = [
  {
    id: "what-is-live",
    question: "What works today versus what is coming soon?",
    answer:
      "Today, you can configure, validate, duplicate, remove, and save multi-workload setups across 7 supported AI providers in /optimizer. Automated dollar cost calculations, ranked model alternatives, and shareable reports are coming soon.",
  },
  {
    id: "api-keys",
    question: "Do I need to connect my LLM provider API keys or billing account?",
    answer:
      "No. TokenWise AI is designed so you never expose API keys, secrets, or prompt payloads. You enter structural workload parameters—requests per month, token averages, task type, and prefix/batch percentages.",
  },
  {
    id: "providers",
    question: "Which AI providers and models are supported in the optimizer?",
    answer:
      "The optimizer currently validates models across 7 provider groups: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq, and Together AI. Changing a provider automatically updates valid model choices.",
  },
  {
    id: "repeated-prefix",
    question: "Does repeated input prefix % equal a guaranteed prompt cache hit rate?",
    answer:
      "No. Repeated input prefix percentage captures the share of input tokens belonging to reusable system prompts or shared context. Actual cache hit rates depend on request concurrency, provider TTL windows, and minimum token thresholds.",
  },
  {
    id: "storage",
    question: "Where is my workload data stored and how do I clear it?",
    answer:
      "Your active draft and saved workload cards stay locally in your browser storage. The optimizer workspace displays live draft status and includes a confirmed Reset option to clear saved drafts anytime.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <main className="flex-1">
        {/* 1 & 2. Two-column Hero Section + 3. Primary CTA + 4. Product Dashboard Preview */}
        <section className="relative overflow-hidden border-b border-border bg-surface py-14 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-5 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary-border bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Developer-First LLM Financial Workspace
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-foreground leading-[1.12]">
                  Stop overpaying for AI workloads.
                </h1>

                <p className="text-base sm:text-lg text-muted leading-relaxed">
                  Structure your production LLM workloads, quantify prompt caching and batch
                  eligibility, and prepare transparent, evidence-backed cost optimizations—without
                  sharing API keys.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <ButtonLink href="/optimizer" size="lg">
                    Analyze my AI costs
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </ButtonLink>
                  <ButtonLink href="#how-it-works" variant="outline" size="lg">
                    How it works
                  </ButtonLink>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-xs font-medium text-muted">
                  <li className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-savings shrink-0" aria-hidden="true" />
                    No API keys needed
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-savings shrink-0" aria-hidden="true" />
                    7 AI providers ready
                  </li>
                  <li className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-savings shrink-0" aria-hidden="true" />
                    Local draft storage
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-7">
                <HeroPreview />
              </div>
            </div>
          </div>
        </section>

        {/* 5. Supported AI Providers */}
        <section id="providers" className="py-16 sm:py-20 border-b border-border bg-background">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <SectionHeading
              eyebrow="Provider Registry"
              title="Strict model coverage across 7 AI providers"
              description="Every workload in the optimizer is validated against our provider-and-model registry, preventing mismatched or unsupported model configurations."
            />
            <ProviderList />
          </div>
        </section>

        {/* 6. Six Feature Cards (Implemented vs Upcoming clearly distinguished) */}
        <section id="features" className="py-16 sm:py-20 border-b border-border bg-surface">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            <SectionHeading
              eyebrow="Platform Capabilities"
              title="Built for clear, auditable AI cost planning"
              description="Structure multi-workload traffic and optimization inputs today. Automated cost calculations and shareable reports are coming soon."
            />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <FeatureCard key={feature.title} {...feature} />
              ))}
            </div>
          </div>
        </section>

        {/* 7. Three-step How It Works */}
        <section id="how-it-works" className="py-16 sm:py-20 border-b border-border bg-background">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            <SectionHeading
              eyebrow="Workflow"
              title="Three structured steps from raw traffic to clear unit economics"
              description="Separate workloads by task type and latency tolerance so optimization levers never degrade critical user paths."
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="relative flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-card"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-primary-border bg-primary-light font-mono text-sm font-bold text-primary">
                        {item.step}
                      </span>
                      <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted">
                        {item.badge}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-muted leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Privacy and Transparency Section */}
        <section id="privacy" className="py-16 sm:py-20 border-b border-border bg-surface">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5 space-y-4">
                <SectionHeading
                  align="left"
                  eyebrow="Privacy & Transparency"
                  title="Zero secrets, zero black-box math"
                  description="Finance and engineering teams need numbers they can audit. TokenWise AI separates workload configuration from sensitive credentials and clearly labels upcoming features."
                />
                <div className="inline-flex items-center gap-2 rounded-xl border border-savings-border bg-savings-bg px-3.5 py-2.5 text-xs font-medium text-savings">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Browser-local drafts — your configurations never leave your device.
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {PRIVACY_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="rounded-2xl border border-border bg-background p-5"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-primary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <h3 className="mt-3.5 text-sm font-semibold text-foreground">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-muted leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 9. Five Accessible FAQ Accordions */}
        <section id="faq" className="py-16 sm:py-20 border-b border-border bg-background">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-10">
            <SectionHeading
              eyebrow="FAQ"
              title="Common questions about TokenWise AI"
              description="Clear answers on what works today, how your drafts are stored, and upcoming cost analysis features."
            />
            <FAQAccordion items={FAQ_ITEMS} />
          </div>
        </section>

        {/* 10. Final CTA Section */}
        <section className="py-16 sm:py-20 bg-surface">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-border bg-slate-900 px-6 py-12 text-center text-white shadow-elevated sm:px-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-300">
                Ready in seconds
              </p>
              <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
                Map your AI workloads before your next model bill spikes.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
                Start organizing your production models, token volumes, and caching/batch
                opportunities in the local-first optimizer workspace.
              </p>
              <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                <ButtonLink
                  href="/optimizer"
                  size="lg"
                  className="bg-blue-600 border-blue-600 hover:bg-blue-500 hover:border-blue-500 text-white w-full sm:w-auto"
                >
                  Open Optimizer Workspace
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 11. Professional Footer */}
      <Footer />
    </div>
  );
}
