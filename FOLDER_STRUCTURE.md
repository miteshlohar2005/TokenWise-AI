# FOLDER_STRUCTURE.md — Project Folder Structure

## 1. Root Directory

```text
TokenWise AI/
├── .env.example              # Environment variable template (no real credentials)
├── .gitignore                # Excludes .env, .env.*, node_modules/, .next/, coverage/, *.tsbuildinfo
├── eslint.config.cjs         # ESLint flat config (--max-warnings 0)
├── next.config.js            # Next.js 16.5 configuration
├── package.json              # Scripts & dependencies (includes server-only, @supabase/supabase-js)
├── tsconfig.json             # TypeScript strict configuration
├── vitest.config.mjs         # Vitest configuration
├── ARCHITECTURE.md           # System architecture & security documentation
├── BUILD_LOG.md              # Engineering changelog across phases
├── DESIGN.md                 # UI/UX design tokens & guidelines
├── FOLDER_STRUCTURE.md       # Repository layout (this file)
├── PRICING_SOURCES.md        # Verified pricing registry evidence & audit items
├── PROMPTS.md                # AI extraction prompt contract & guardrails
├── README.md                 # Project overview & setup instructions
└── TESTS.md                  # Automated test suite inventory
```

## 2. Application & Database Directory (`src/`, `supabase/`, `__tests__/`)

```text
├── src/
│   ├── app/
│   │   ├── layout.tsx                              # Root layout
│   │   ├── page.tsx                                # Landing page
│   │   ├── optimizer/page.tsx                      # Canonical AI & manual optimizer workspace
│   │   ├── reports/[publicId]/page.tsx             # Immutable public report view & metadata
│   │   ├── reports/[publicId]/opengraph-image.tsx  # Dynamic 1200x630 OG PNG image
│   │   ├── unsubscribe/page.tsx                    # Safe POST-confirm price alert unsubscribe
│   │   ├── costs/form/page.tsx                     # Redirects to /optimizer
│   │   ├── api/
│   │   │   ├── ai/extract-workloads/route.ts       # Server-side Gemini extraction endpoint
│   │   │   ├── leads/route.ts                      # Authenticated session lead capture & Resend delivery
│   │   │   ├── price-alerts/route.ts               # Price alert signup endpoint
│   │   │   ├── price-alerts/unsubscribe/route.ts   # Non-mutating GET + idempotent POST unsubscribe
│   │   │   ├── reports/route.ts                    # Session-scoped idempotent report persistence
│   │   │   └── reports/[publicId]/
│   │   │       ├── route.ts                        # Allowlisted public report JSON GET
│   │   │       ├── publish/route.ts                # Owner-only explicit report publish POST
│   │   │       └── pdf/route.ts                    # Real pdf-lib multi-page binary PDF GET
│   ├── components/
│   │   ├── ui/                                     # Button, FormField, SectionHeading
│   │   ├── layout/                                 # Navbar, Footer
│   │   ├── landing/                                # HeroPreview, FeatureCard, ProviderList, FAQAccordion
│   │   ├── optimizer/                              # OptimizerWorkspace, AIWorkloadIntake, WorkloadCard, CalculateSavingsPanel
│   │   ├── alerts/                                 # PriceAlertForm, UnsubscribeClient
│   │   ├── reports/                                # PublicReportView, ShareReportActions
│   │   └── results/                                # ResultsDashboard, CostSummary, SavingsBreakdown, SavingsChart, WorkloadResults, ModelRecommendations, AssumptionsPanel, BusinessCTA, LeadCaptureForm
│   ├── forms/
│   │   └── cost-form.schema.ts                     # Zod schema synchronized with pricingRegistry
│   ├── lib/
│   │   ├── ai/                                     # prompts.ts, extraction-schema.ts, gemini.ts, extract-workloads.ts, types.ts
│   │   ├── alerts/                                 # price-alert-service.ts (SHA-256 unsubscribe tokens & snapshot diffs)
│   │   ├── cost-engine/                            # optimizer.ts (incl. 80/20 routing), baseline.ts, types.ts, index.ts
│   │   ├── pricing/                                # registry.ts, types.ts
│   │   ├── reports/                                # report-generation.ts, public-report-service.ts, pdf-generator.ts
│   │   ├── repositories/                           # Server-only repositories (reports, leads, price-alert-subscriptions, email-deliveries)
│   │   ├── security/                               # redis.ts, rate-limit.ts, ai-budget.ts, client-ip.ts, session.ts, canonical-serializer.ts, operation-ids.ts, types.ts
│   │   ├── email-service.ts                        # Server-only Resend transactional email service & HTML escaping
│   │   ├── supabase-client.ts                      # Server-only Supabase SDK client (`SUPABASE_SECRET_KEY`) & connectivity checks
│   │   ├── supabase-types.ts                       # Database types, Zod schemas, error classes, email normalization
│   │   ├── storage.ts                              # Versioned localStorage draft persistence
│   │   └── utils.ts                                # Formatting helpers
│   └── styles/
│       └── globals.css                             # Tailwind CSS v4 @theme tokens & globals
├── supabase/
│   └── migrations/
│       ├── 20240101_001_create_optimization_reports.sql
│       ├── 20240101_002_create_leads.sql
│       ├── 20240101_003_create_price_alert_subscriptions.sql
│       ├── 20240101_004_create_email_deliveries.sql
│       ├── 20240101_005_add_report_idempotency.sql
│       └── 20240101_006_subscription_delete_safety.sql
└── __tests__/
    ├── ai/
    ├── alerts/                                   # Business CTA threshold & price-alert/unsubscribe tests
    ├── api/                                      # API route handler tests (reports & leads)
    ├── components/
    ├── cost-engine/
    ├── forms/
    ├── lib/
    │   └── reports/                              # Report generation & email service tests
    ├── pricing/
    ├── reports/                                  # Public reports, PDF, metadata & Open Graph tests
    ├── security/                                 # AI budget, rate limit & session ownership tests
    └── supabase/
```

## 3. Repository Hygiene Rules

- Server-only database modules (`src/lib/supabase-client.ts` and `src/lib/repositories/*.ts`) import `"server-only"` and must never be imported from `src/components/` or `"use client"` files.
- Secret credentials (`.env.local`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_TOKEN`), build outputs (`.next/`), and coverage reports (`coverage/`) remain excluded by `.gitignore`.
- No temporary diagnostic scripts are left in the repository.
