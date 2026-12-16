# FOLDER_STRUCTURE.md — Project Folder Structure

## 1. Root Directory

```
TokenWise-AI/
├── .github/                    # GitHub Actions and automation
│   └── workflows/
│       └── ci.yml              # CI/CD pipeline configuration
├── .gitignore                  # Git-ignored paths
├── .env.example                # Environment variable templates (no values)
├── README.md                   # Project overview and setup guide
├── PHASES.md                   # Phase roadmap and progress tracking
├── PRD.md                      # Product requirements document
├── ARCHITECTURE.md             # System architecture document
├── RULES.md                    # Development rules and policies
├── DESIGN.md                   # UI/UX design guide
└── FOLDER_STRUCTURE.md         # This file
```

## 2. Source Code Directory (`src/`)

```
src/
├── app/                        # Next.js 14 App Router
│   ├── layout.tsx              # Root layout with metadata
│   ├── page.tsx                # Landing page (homepage)
│   ├── costs/                  # Cost tracking section
│   │   ├── page.tsx            # Cost results view
│   │   └── form/
│   │       └── page.tsx        # Multi-workload input form
│   └── api/                    # API routes (if needed post-MVP)
│       └── costs/              # Cost calculation endpoint
├── components/                 # React components
│   ├── ui/                     # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── label.tsx
│   │   ├── checkbox.tsx
│   │   ├── toast.tsx
│   │   └── ...
│   └── layout/                 # Layout-specific components
│       ├── header.tsx
│       ├── footer.tsx
│       └── sidebar.tsx
├── forms/                      # Form-related schemas and types
│   └── cost-form.schema.ts     # Zod validation schema (single source of truth)
├── lib/                        # Utility libraries
│   ├── calculations.ts         # Deterministic cost calculation engine
│   └── storage.ts              # localStorage persistence layer
├── types/                      # TypeScript type definitions
│   └── pricing.ts              # Typed model pricing registry
├── styles/                     # Global styles
│   └── globals.css             # Tailwind CSS base + custom styles
├── __tests__/                  # Test files
│   ├── forms/
│   │   └── cost-form.test.ts   # Form validation tests
│   └── calculations/
│       └── cost-calc.test.ts   # Cost calculation tests
├── next.config.mjs             # Next.js configuration
├── tailwind.config.mjs         # Tailwind CSS configuration
├── tsconfig.json               # TypeScript strict mode configuration
├── package.json                # Dependencies and scripts
├── vitest.config.mjs           # Vitest testing framework configuration
```

## 3. Key Conventions

### 3.1 Component Placement
- **shadcn/ui components**: Always in `src/components/ui/`
- **Layout components**: In `src/components/layout/` or `src/app/(dashboard)/`
- **Page components**: In `src/app/` matching the App Router structure
- **Form schemas**: In `src/forms/` (single source of truth)
- **Utility functions**: In `src/lib/` (calculations, storage, etc.)
- **Type definitions**: In `src/types/` where they add value beyond Zod inference

### 3.2 File Naming Conventions
- **Component files**: PascalCase, e.g., `CostForm.tsx`, `SubmitButton.tsx`
- **Utility files**: camelCase, e.g., `cost-calculations.ts`, `local-storage.ts`
- **Test files**: `*.test.ts` or `*.spec.ts` alongside the source
- **Configuration files**: As named by respective tools (next.config, tailwind.config, etc.)

### 3.3 Directory Hygiene
- No arbitrary nested project directories (per assignment)
- All project files directly inside workspace root or `src/`
- Never commit `.env` or secret files (enforced by `.gitignore`)
- Keep `coverage/` and `.next/` gitignored
- Artifacts and build outputs stay out of version control

### 3.4 Configuration Files Location
- `next.config.mjs` — root level
- `tailwind.config.mjs` — root level
- `tsconfig.json` — root level
- `package.json` — root level
- `vitest.config.mjs` — root level

## 4. Data Flow Structure

```
src/
├── forms/
│   └── cost-form.schema.ts    # Zod schema → types + validation
├── lib/
│   ├── calculations.ts        # Pure function: form data → cost results
│   └── storage.ts             # localStorage read/write helpers
└── types/
    └── pricing.ts             # Typed pricing registry (Zod-anchored)
```

## 5. Environment Configuration

```
.env.example                    # Root level — documents required vars
# Never committed (in .gitignore)
# Actual values: .env (local development only)
```

## 6. Git Workflow

```
.git/                           # Git repository (already initialized)
main                            # Primary development branch
.github/workflows/ci.yml        # CI pipeline (lint, type-check, tests)
```

All work occurs on `main` branch with conventional commit messages.
Pull requests reviewed before merge. No force pushes.