# DESIGN.md — UI/UX Design Guide

## 1. Design Principles

### 1.1 Mobile-First Responsive Design
- All layouts start at `375px` (mobile) and scale across `sm` (`640px`), `md` (`768px`), `lg` (`1024px`), and `xl` (`1280px`)
- Fluid container grids (`max-w-7xl`) with responsive padding (`px-4 sm:px-6 lg:px-8`) and zero fixed-width overflow

### 1.2 Color Palette & Tailwind CSS v4 Tokens
Registered in `src/styles/globals.css` using Tailwind CSS v4 `@theme`:
- **Primary Accent (Blue)**: `--color-primary: #1d4ed8`, `--color-primary-hover: #1e40af`, `--color-primary-light: #eff6ff`, `--color-primary-border: #bfdbfe`
- **Financial Savings (Green)**: `--color-savings: #15803d`, `--color-savings-bg: #f0fdf4`, `--color-savings-border: #bbf7d0`
- **Surfaces & Neutrals**: `--color-background: #f8fafc`, `--color-surface: #ffffff`, `--color-surface-muted: #f1f5f9`
- **Typography & Borders**: `--color-foreground: #0f172a`, `--color-muted: #475569`, `--color-subtle: #64748b`, `--color-border: #e2e8f0`, `--color-border-strong: #cbd5e1`
- **Status**: `--color-success: #166534`, `--color-error: #dc2626`, `--color-warning: #b45309`
- Contrast targets WCAG AA (4.5:1 normal text, 3:1 large text)

### 1.3 Typography
- Sans stack (`--font-sans`): `"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`
- Mono stack (`--font-mono`): `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
- Tabular numerals (`tabular-nums`) for request volumes, token counts, percentages, and illustrative financial previews

### 1.4 Iconography
- `lucide-react` icons across navigation, feature cards, form groups, status indicators, and card actions
- Decorative icons marked `aria-hidden="true"`

### 1.5 Component Architecture
Reusable components live under `src/components/`:
- `ui/Button.tsx` (`Button`, `ButtonLink`)
- `ui/SectionHeading.tsx` (`SectionHeading`)
- `ui/FormField.tsx` (`FormField`)
- `layout/Navbar.tsx` (`Navbar`)
- `layout/Footer.tsx` (`Footer`)
- `landing/HeroPreview.tsx` (`HeroPreview`)
- `landing/FeatureCard.tsx` (`FeatureCard`)
- `landing/ProviderList.tsx` (`ProviderList`)
- `landing/FAQAccordion.tsx` (`FAQAccordion`)
- `optimizer/CalculateSavingsPanel.tsx` (`CalculateSavingsPanel`)
- `optimizer/AIWorkloadIntake.tsx` (`AIWorkloadIntake` — loaded dynamically via `next/dynamic`)
- `optimizer/WorkloadCard.tsx` (`WorkloadCard`)
- `optimizer/OptimizerWorkspace.tsx` (`OptimizerWorkspace`)
- `results/ResultsDashboard.tsx` (`ResultsDashboard`)
- `results/CostSummary.tsx` (`CostSummary`)
- `results/SavingsBreakdown.tsx` (`SavingsBreakdown`)
- `results/SavingsChart.tsx` (`SavingsChart`)
- `results/WorkloadResults.tsx` (`WorkloadResults`)
- `results/ModelRecommendations.tsx` (`ModelRecommendations`)
- `results/AssumptionsPanel.tsx` (`AssumptionsPanel`)
- `results/BusinessCTA.tsx` (`BusinessCTA`)
- `results/LeadCaptureForm.tsx` (`LeadCaptureForm`)
- `reports/PublicReportView.tsx` (`PublicReportView`)
- `reports/ShareReportActions.tsx` (`ShareReportActions`)
- `alerts/PriceAlertForm.tsx` (`PriceAlertForm`)
- `alerts/UnsubscribeClient.tsx` (`UnsubscribeClient`)

---

## 2. Page Designs

### 2.1 Landing Page (`src/app/page.tsx`)
Structured as an original Linear/Vercel/Stripe-inspired B2B SaaS page distinguishing core self-serve optimizer features from optional AI/email integrations:
1. **Navigation (`Navbar`)**: Sticky header with TokenWise AI wordmark, section anchors, Optimizer link, `"No login required"` status pill, mobile drawer, and primary CTA
2. **Two-Column Hero + Primary CTA**: Left column value proposition, primary CTA to `/optimizer`, secondary anchor to `#how-it-works`, trust badges; right column `HeroPreview`
3. **Product Dashboard Preview (`HeroPreview`)**: Illustrative multi-workload optimization summary clearly labeled **"Illustrative preview"**
4. **Supported AI Providers (`ProviderList`)**: Cards for all 7 Zod-validated providers (`openai`, `anthropic`, `google-gemini`, `mistral`, `deepseek`, `groq`, `together`)
5. **Six Feature Cards (`FeatureCard`)**: Three **Available now** cards and three **Coming soon** cards
6. **Three-Step How It Works**: Step-by-step workflow from workload inventory to prefix/batch quantification to upcoming pricing comparison
7. **Privacy & Transparency**: No API keys, browser-only draft storage, zero fabricated benchmarks, no signup gate
8. **Five Accessible FAQ Accordions (`FAQAccordion`)**: Keyboard-accessible disclosure panels
9. **Final CTA Section**: High-contrast dark slate conversion block linking to `/optimizer`
10. **Footer (`Footer`)**: Product navigation, privacy summary, GitHub repository link, and copyright

### 2.2 Optimizer Workspace (`src/app/optimizer/page.tsx`)
Canonical multi-workload financial analysis workspace (`src/app/costs/form/page.tsx` redirects to `/optimizer`):
- **Workspace Header**: `"AI Cost Intelligence"` badge, heading, description, live workload count pill, live browser draft persistence indicator (`"Draft saved"`, `"Draft restored"`, `"Draft cleared"`), and **Reset workspace** trigger
- **Grouped 9-Field Form**:
  1. **Model Configuration**: `provider`, `model` (filtered dynamically via `providerModels` and controlled with React Hook Form `Controller` so dependent `<option>` values stay synchronized)
  2. **Usage Metrics**: `monthlyRequests`, `averageInputTokens`, `averageOutputTokens`
  3. **Workload Requirements**: `taskType`, `qualityRequirement`
  4. **Optimization Opportunities**: `repeatedInputPrefix`, `batchEligibleRequests`
- **Portfolio Panel**: `"Usage overview"` volume summary with compact token formatting (`1K`, `1M`, `2.5B` via `formatCompactTokenCount` and full-value `title` tooltips), empty state, and responsive `WorkloadCard` list with **Duplicate** and **Remove** actions
- **Calculate Savings & Results (`CalculateSavingsPanel` + `ResultsDashboard`)**: Full-width primary **Calculate Savings** action directly below Configured Workloads; executes `optimizePortfolio()` from `src/lib/cost-engine/optimizer.ts`, scrolls smoothly to results, invalidates stale results when workloads change or reset, and displays monthly/annual current & optimized costs, Meterline 20% discount breakdown, horizontal cost comparison chart, up to 3 suitable alternative models, verified pricing sources, calculation assumptions, skipped optimization reasons, and conditional business CTA
- **Reset Confirmation Modal**: Accessible `role="dialog"` with `Escape` support to wipe configured workloads and clear saved browser drafts

---

## 3. Form Field Specifications & Validation

Single source of truth in `src/forms/cost-form.schema.ts` using `costFormSchemaWithValidation`:

| Field | Group | Type | Validation |
|-------|-------|------|------------|
| `provider` | Model Configuration | select | 7 supported provider enum values |
| `model` | Model Configuration | select | Non-empty trimmed string valid for `provider` |
| `monthlyRequests` | Usage Metrics | number | Positive integer (`>= 1`, `<= Number.MAX_SAFE_INTEGER`) |
| `averageInputTokens` | Usage Metrics | number | Non-negative integer (`>= 0`, `<= Number.MAX_SAFE_INTEGER`) |
| `averageOutputTokens` | Usage Metrics | number | Non-negative integer (`>= 0`, `<= Number.MAX_SAFE_INTEGER`) |
| `taskType` | Workload Requirements | select | `chat`, `classification`, `summarisation`, `code-generation`, `rag`, `agentic` |
| `qualityRequirement` | Workload Requirements | select | `frontier`, `good-enough`, `cheapest` |
| `repeatedInputPrefix` | Optimization Opportunities | number | Integer `0`–`100` (default `0`) |
| `batchEligibleRequests` | Optimization Opportunities | number | Integer `0`–`100` (default `0`) |

---

## 4. Interaction Patterns & Persistence

- **Validation**: React Hook Form (`mode: "onBlur"`, `reValidateMode: "onChange"`) with `@hookform/resolvers/zod`
- **Persistence (`src/lib/storage.ts`)**: Versioned key `tokenwise-ai:workload-draft:v1` (`WORKSPACE_SCHEMA_VERSION = 1`) storing `draft` and `workloads`
- **Resilience**: Corrupted JSON, invalid objects, outdated schema versions, and unavailable `localStorage` fall back cleanly to defaults and display an explicit status/warning banner
- **Accessibility**: Native `<label htmlFor>`, `aria-describedby` helper text, `role="alert"` inline errors, `focus-visible` outlines, 44px touch targets on primary controls, Escape-dismissible dialogs/menus, `@media (prefers-reduced-motion: reduce)` support in `src/styles/globals.css`, and `data-scroll-behavior="smooth"` on `<html>` for clean Next.js route transitions.

### 2.3 Public Reports (`/reports/[publicId]`) & Unsubscribe (`/unsubscribe`)
- Immutable published reports render via `PublicReportView` and `ShareReportActions` (Copy link with fallback, LinkedIn, X, Native Web Share API, Download PDF) alongside dynamic `1200x630` PNG Open Graph cards; private/unpublished IDs render a safe `404`.
- `/unsubscribe` uses a non-mutating token check followed by an explicit POST confirmation button (`UnsubscribeClient`).
