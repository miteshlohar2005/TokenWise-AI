# METRICS.md — Engineering Quality & Product Metrics

This document separates verified engineering and performance metrics (measured locally as of `2026-12-18`) from product funnel and revenue metrics (uncollected pending live production launch; zero analytics fabricated).

## Verified Engineering & Quality Metrics (Measured 2026-12-18)

- **Automated Test Suite**: **244 passing tests** across **31 test files** (`vitest run`, exit code `0`, zero warnings).
- **Measured V8 Code Coverage (`src/`)**: **70.76%** Statements, **59.36%** Branches, **71.84%** Functions, and **72.14%** Lines (`95.78%` Statements / `100%` Functions on `src/lib/cost-engine`, `96.49%` Statements on `src/lib/pricing/registry.ts`).
- **Static Quality Gates**: **0** ESLint errors or warnings (`--max-warnings 0`), **0** TypeScript strict errors (`tsc --noEmit`), and clean Next.js 16.5 Turbopack production build across all 14 routes.
- **Active Verified Registry Coverage**: **19** unique active verified models across **7** provider groups plus **17** archived historical models (`0` active duplicates).
- **Mobile Lighthouse Scores (`next start --port 3005`)**:
  - Landing page (`/`): Performance **90** (`FCP 0.9 s`, `LCP 0.9 s`, `TBT 400 ms`, `CLS 0`), Accessibility **96**, Best Practices **96**, SEO **100**.
  - Optimizer workspace (`/optimizer`): Performance **97** (`FCP 0.8 s`, `LCP 0.8 s`, `TBT 190 ms`, `CLS 0`), Accessibility **100**, Best Practices **96**, SEO **100**.
  - Public report (`/reports/[publicId]`): Not yet audited (live audit pending remote DB verification & published report on `https://tokenwise-ai-phi.vercel.app/`).

## Product, Growth & Revenue Metrics (Pending Live Launch)

No production user tracking is live yet; all business metrics below remain **TBD** for post-launch instrumentation:

- **Acquisition**: Organic/direct landing page sessions, `/optimizer` start rate (`calculator_started`), and free-tier vs. lead-capture starts (`email_submitted`). Target baseline: zero fabricated traffic or waitlist numbers.
- **Activation**: Share of visitors configuring `>= 1` valid workload via manual entry or `Describe with AI`, triggering `Calculate Savings`, and saving/publishing a report or exporting PDF.
- **Retention**: Repeat optimizer visits via `localStorage` draft continuity, public report referral click-throughs (`ShareReportActions`), and confirmed price-alert opt-ins minus unsubscribes (`price_alert_subscriptions`).
- **Revenue & Unit Economics (Targets Only)**: Free tier (`$0/mo`), Pro tier target (`$29/mo`), Meterline enterprise consultation CTAs triggered strictly above `$1,000/month` modeled savings, `MRR`, `CAC`, `LTV`, and churn — all `$0` / `TBD` until real paying customers exist.
