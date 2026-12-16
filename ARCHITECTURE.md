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
| **Framework** | Next.js 14 (App Router) | Full-stack React framework |
| **Language** | TypeScript (strict mode) | Type safety, 80%+ test coverage |
| **Styling** | Tailwind CSS | Utility-first CSS |
| **Components** | shadcn/ui + Lucide React | Accessible UI components + icons |
| **Forms** | React Hook Form + Zod | Form state + validation |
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
│   │   └── costs/
│   │       ├── page.tsx        # Cost results view
│   │       └── form/
│   │           └── page.tsx    # Multi-workload form
│   ├── components/
│   │   ├── ui/                 # shadcn/ui components
│   │   └── layout/             # Layout components
│   ├── forms/
│   │   └── cost-form.schema.ts # Zod validation schema
│   ├── lib/
│   │   ├── calculations.ts     # Cost calculation engine
│   │   └── storage.ts          # localStorage persistence
│   ├── types/
│   │   └── pricing.ts        # Typed model pricing registry
│   └── styles/
│       └── globals.css         # Tailwind globals
├── __tests__/
│   ├── forms/
│   │   └── cost-form.test.ts   # Form validation tests
│   └── calculations/
│       └── cost-calc.test.ts   # Cost calculation tests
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

### 4.2 Zod-Driven Validation
- Single source of truth for form schemas
- Types inferred automatically from Zod schemas
- Runtime validation + TypeScript types

### 4.3 Deterministic Cost Calculation
- No randomness or external API calls in Phase 1
- All calculations based on submitted form data
- Easy to plug in real API integrations later

### 4.4 localStorage Persistence
- Form state serialized and persisted client-side
- No sensitive data stored (no API keys, secrets)
- Key: `tokenwise_form_state_v1`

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