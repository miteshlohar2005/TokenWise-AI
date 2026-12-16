# ARCHITECTURE.md — System Architecture

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    TokenWise AI                            │
│  A full-stack LLM Cost Optimizer SaaS                       │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js)                       │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │  landing page   │  │  cost-form      │  │  cost-view   │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
│         │                   │                   │          │
│         └───────►           │                   │          │
│                   ◄───────  │                   │          │
│                   rendering │                   │          │
└─────────────────────────────┷─────────────────────┷────────┘

┌─────────────────────────────────────────────────────────────┐
│                    SHARED LOGIC                             │
│  ┌─────────────────┐  ┌─────────────────┐                    │
│  │  types/         │  │  utils/         │                    │
│  │  zod-schemas    │  │  localStorage   │                    │
│  └─────────────────┘  └─────────────────┘                    │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    BACKEND (Next.js API Routes)             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │  validate       │  │  calculate      │  │  recommendations│ │
│  │  middleware     │  │  engine         │  │  (deterministic) │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## 2. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | Next.js 16.5 (App Router + Turbopack) | Full-stack React framework |
| **Language** | TypeScript (strict mode) | Type safety, 80%+ test coverage |
| **Styling** | Tailwind CSS v4 (`@theme`) | Utility-first CSS & design tokens |
| **Components** | Custom UI primitives + Lucide React | Accessible UI components + icons |
| **Forms** | React Hook Form + Zod | Form state + registry-synced validation |
| **Testing** | Vitest | Unit/integration tests |
| **CI/CD** | GitHub Actions | Lint, type-check, test pipeline |
| **Persistence** | localStorage | Client-side form state |
| **Env** | .env (server-side) | Environment variable configuration |

## 3. Directory Structure (Final)

```
TokenWise-AI/
├── .github/
│   └── workflows/
│       └── ci.yml              # GitHub Actions CI
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout
│   │   ├── page.tsx            # Landing page
│   │   ├── optimizer/
│   │   │   └── page.tsx        # Canonical optimizer workspace
│   │   └── costs/
│   │       └── form/
│   │           └── page.tsx    # Redirects to /optimizer
│   ├── components/
│   │   ├── ui/                 # Reusable UI primitives (Button, FormField, SectionHeading)
│   │   ├── layout/             # Navbar and Footer
│   │   ├── landing/            # HeroPreview, FeatureCard, ProviderList, FAQAccordion
│   │   ├── optimizer/          # OptimizerWorkspace, WorkloadCard, CalculateSavingsPanel
│   │   └── results/            # ResultsDashboard, CostSummary, SavingsBreakdown, SavingsChart, WorkloadResults, ModelRecommendations, AssumptionsPanel, BusinessCTA
│   ├── forms/
│   │   └── cost-form.schema.ts # Zod validation schema synced with pricingRegistry
│   ├── lib/
│   │   ├── cost-engine/        # Deterministic baseline & portfolio optimization engine
│   │   ├── pricing/            # Canonical verified pricing registry & types
│   │   ├── storage.ts          # Versioned localStorage persistence
│   │   └── utils.ts            # Shared formatting & label helpers
│   └── styles/
│       └── globals.css         # Tailwind CSS v4 @theme globals
├── __tests__/
│   ├── components/             # Optimizer workspace & integration tests
│   ├── cost-engine/            # Cost engine & caching regression tests
│   ├── forms/                  # Form validation tests
│   ├── lib/                    # Storage persistence tests
│   └── pricing/                # Registry & schema consistency tests
├── .env.example                # Environment variable templates
├── next.config.mjs             # Next.js config
├── tailwind.config.mjs         # Tailwind config
├── tsconfig.json               # TypeScript config
├── package.json                # Dependencies
├── vitest.config.mjs           # Vitest config
├── README.md                   # Project readme
├── PHASES.md                   # Phase roadmap
├── PRD.md                      # Product requirements
├── ARCHITECTURE.md             # System architecture
├── RULES.md                    # Development rules
├── DESIGN.md                   # UI/UX design guide
└── FOLDER_STRUCTURE.md         # Folder structure doc
```

## 4. Key Design Decisions

### 4.1 Full-Stack Next.js App Router
- `src/app/` uses Next.js 14 App Router
- Server components for static content
- Client components for interactive forms
- API routes under `src/app/api/` for backend logic

### 4.2 Registry-Synchronized Zod Validation
- `src/forms/cost-form.schema.ts` derives selectable `providerModels` directly from `pricingRegistry` in `src/lib/pricing/registry.ts`
- `costFormSchemaWithValidation` enforces provider-to-model compatibility via `isModelSupportedForProvider`
- Legacy/unsupported models in `localStorage` drafts or saved workloads are preserved without silent substitution, surfaced with clear validation alerts, and block cost calculation until the user selects a supported model

### 4.3 Deterministic Cost Calculation
- Pure deterministic cost engine in `src/lib/cost-engine/optimizer.ts` (`optimizePortfolio`, `optimizeWorkload`, `calculatePromptCachingCost`, `calculateBatchCost`, `findAlternativeModels`)
- Preserves full floating-point precision during intermediate calculations and prevents double-counting between model substitution, batch processing, and prompt caching

### 4.4 localStorage Persistence
- Form state and workload portfolio serialized and persisted client-side
- No sensitive data stored (no API keys, secrets)
- Key: `tokenwise-ai:workload-draft:v1` (`WORKSPACE_SCHEMA_VERSION = 1`)

### 4.5 shadcn/ui Component Library
- Accessible components out of the box
- Consistent design language
- Customizable via Tailwind

### 4.6 Environment Variable Strategy
- `.env.example` documents required vars
- Actual secrets never committed
- Server-side only access via Next.js `process.env`

## 5. Data Flow

```
User submits form
    │
    ▼
Zod validation (client-side, types inferred)
    │
    ▼
Cost calculation engine (deterministic)
    │
    ▼
Render cost breakdown UI
    │
    ▼
Persist to localStorage
    │
    ▼
User can review/edit later
```

## 6. Security Model

| Data Type | Storage | Access |
|-----------|---------|--------|
| Form inputs | localStorage | Client read-only |
| Cost results | Server-rendered | Client view-only |
| API keys | Never stored | N/A |
| Session data | None (stateless) | N/A |

**Never expose API keys or secrets** — this is a firm rule. All form data is non-sensitive workload metadata.