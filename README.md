# TokenWise AI — LLM Cost Optimizer

## Overview
TokenWise AI is a comprehensive LLM Cost Optimizer SaaS platform that helps developers and organizations track, calculate, and optimize their LLM spending. The application provides deterministic cost calculations, multi-workload input tracking, and cost breakdown visualizations — all without exposing API keys or secrets.

## 🏗️ Architecture

This is a **full-stack Next.js 14 App Router** application with:

- **TypeScript strict mode** for end-to-end type safety
- **Tailwind CSS** with brand-neutral color palette (swap for your brand)
- **shadcn/ui** component library with **Lucide React** icons
- **React Hook Form** + **Zod** for form validation (single source of truth)
- **Vitest** for unit/integration testing
- **localStorage** for client-side form persistence
- **Deterministic cost calculations** — no external API calls in Phase 1

## 📦 Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui + Lucide React |
| Forms | React Hook Form + Zod |
| Testing | Vitest |
| CI/CD | GitHub Actions |
| Persistence | localStorage |

## 🚀 Quick Start

### Prerequisites
- Node.js >= 18.17
- pnpm or npm

### Installation

```bash
# 1. Install dependencies
npm install
# or
pnpm install

# 2. Copy environment example
cp .env.example .env

# 3. Edit .env with your values (none required for Phase 1)

# 4. Run development server
npm run dev
```

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server (`localhost:3000`) |
| `npm run build` | Produce production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript strict check |
| `npm test` | Run Vitest test suite |
| `npm run test:watch` | Run tests in watch mode |

## 📁 Project Structure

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
├── tsconfig.json               # TypeScript strict config
├── package.json                # Dependencies and scripts
├── vitest.config.mjs           # Vitest config
├── README.md                   # This file
├── PHASES.md                   # Phase roadmap
├── PRD.md                      # Product requirements
├── ARCHITECTURE.md             # System architecture
├── RULES.md                    # Development rules
├── DESIGN.md                   # UI/UX design guide
└── FOLDER_STRUCTURE.md         # Folder structure doc
```

## 🌟 Features (Phase 1 MVP)

### ✅ Completed
1. **Professional responsive SaaS landing page** — hero section, features, CTA
2. **Multi-workload manual input form** — every field required by assignment
   - Model selection (dropdown)
   - Prompt tokens (number, required)
   - Completion tokens (number, required)
   - Cached tokens (number, required)
   - Storage GB (number, required)
   - Data Transfer GB (number, required)
   - Cost per 1M tokens ($, required)
   - Cost per GB/month ($, required)
   - Cost per GB transfer ($, required)
3. **Form validation and localStorage persistence** — Zod schema, errors shown inline, data persists across reloads
4. **Typed model pricing registry foundation** — Zod-anchored types, inference from single schema
5. **Initial automated tests** — form validation + cost calculation tests
6. **GitHub Actions CI** — lint, type-check, and tests pipeline
7. **Environment variable configuration and security** — `.env.example`, no secrets in client code
8. **Required documentation skeletons** — PRD.md, ARCHITECTURE.md, RULES.md, PHASES.md, DESIGN.md, FOLDER_STRUCTURE.md, README.md

### 📋 Form Fields (All Required)

| Field | Type | Validation |
|-------|------|------------|
| Model | select | Required |
| Prompt tokens | number | min: 0, required |
| Completion tokens | number | min: 0, required |
| Cached tokens | number | min: 0, required |
| Storage GB | number | min: 0, required |
| Data Transfer GB | number | min: 0, required |
| Cost per 1M tokens ($) | number | min: 0, required |
| Cost per GB/month ($) | number | min: 0, required |
| Cost per GB transfer ($) | number | min: 0, required |

### 🧮 Cost Calculation (Deterministic)

```
Total Cost = (prompt_tokens × cost_per_1M_prompt + completion_tokens × cost_per_1M_completion + cached_tokens × cost_per_1M_cached) / 1_000_000
           + (storage_gb × cost_per_gb_month)
           + (data_transfer_gb × cost_per_gb_transfer)
```

All cost inputs default to the same `cost_per_1M` value unless overridden per category.

### 🎨 Design Highlights

- **Mobile-first responsive**: 375px → 1280px+
- **shadcn/ui components** with accessible defaults
- **Lucide React** icons throughout
- **Tailwind color palette**: `gray-50` to `gray-800` (brand-neutral, swap later)
- **WCAG AA** color contrast minimum
- **Dark mode** support via `dark:` Tailwind variants
- **Keyboard-navigable** forms with focus-visible outlines

## 🔐 Security

### Critical Rules (Never Break)

| Rule | Enforcement |
|------|-------------|
| **Never expose API keys or secrets** | `.env` in `.gitignore`, never in client code |
| **All env vars via `.env.example` only** | Documents required vars, no values committed |
| **Form data non-sensitive** | Only workload metadata, no credentials |
| **localStorage no secrets** | Form state only, no API keys |

### Environment Variables

`.env.example` documents required variables (no values):

```env
# TokenWise AI — Environment Variables
# =================================
# None required for Phase 1 — all calculations are deterministic
# based on submitted form data. Real API integrations (Gemini, etc.)
# will require vars in Phase 2+.
```

## 🧪 Testing

### Test Suites

| Suite | Files | Description |
|-------|-------|-------------|
| Form validation | `__tests__/forms/cost-form.test.ts` | Zod schema validation, error messages |
| Cost calculations | `__tests__/calculations/cost-calc.test.ts` | Deterministic cost engine, edge cases |

### Running Tests

```bash
# Run all tests
npm test

# Run in watch mode
npm run test:watch

# Run with coverage
npm test -- --coverage
```

### Coverage Goal

- **Minimum 80%** business logic coverage
- Form validation + cost calculation core paths
- Edge cases: zero values, large numbers, invalid inputs

## 📡 GitHub Actions CI

### `.github/workflows/ci.yml`

Automated pipeline on every push to `main`:

1. **Lint** — ESLint + Prettier check
2. **Type-check** — TypeScript strict mode
3. **Test** — Vitest test suite with coverage

### CI Status

- All checks must pass before merging
- No auto-deploy without manual review
- Artifacts and build outputs excluded from git (`.gitignore`)

## 🛠️ Development

### Code Conventions

| Convention | Standard |
|------------|----------|
| TypeScript | `strict: true`, no `any` where alternatives exist |
| Components | shadcn/ui + Lucide React, accessible by default |
| Validation | Zod schema-driven, types inferred |
| Form handling | React Hook Form with `mode="onBlur"` |
| Naming | PascalCase components, camelCase utilities |
| Exports | All components exported from `src/components/ui/index.tsx` |
| Commits | Conventional Commits: `type(scope): description` |

### Branch & Git Workflow

- All work on `main` branch
- Conventional commit messages
- `Co-Authored-By: Claude Opus 4.5 <noreply@anthropic.com>` appended
- No force pushes, no history rewriting
- Pull requests reviewed before merge

### Daily Progress

- One meaningful change per day minimum
- Track in `PHASES.md`
- Commits reflect actual development time
- Never backdate or fabricate entries

## 🚦 Phase Roadmap

| Phase | Focus |
|-------|-------|
| **Phase 0** | Project planning — documentation complete ✅ |
| **Phase 1** | Project foundation — all MVP features ✅ (current) |
| **Phase 2** | API integrations — Gemini, Supabase, Upstash, Resend |
| **Phase 3** | Advanced features — Recharts visualizations, auto recommendations |
| **Phase 4** | Production polish — performance, accessibility, CI/CD finalization |

## 📄 License

This project is open source under the MIT License.

## 👨‍💻 Author

**Mitesh Lohar** — Software Engineer & AI Enthusiast

- GitHub: [@miteshlohar2005](https://github.com/miteshlohar2005)
- Project: [TokenWise-AI](https://github.com/miteshlohar2005/TokenWise-AI)