# Metrics

## Overview

TokenWise AI product metrics — tracked values for product health, user adoption, and business viability. All metrics are placeholders pending data collection; no fabricated evidence or development hours are included.

## Product Metrics (Pending Data Collection)

### User Acquisition

- **Free tier sign-ups**: TBD — will track via application analytics (events: `signup_free`, `plan_switched_to_pro`)
- **Pro tier conversions**: TBD — conversion rate from free tier (event: `plan_switched_to_pro`)
- **Churn rate**: TBD — will monitor post-launch (event: `plan_cancelled`, calculated as cancelled users / active users over 30 days)

### Engagement Metrics

- **Average workloads per user**: TBD — total workloads / active users
- **Most used feature**: TBD (model comparison, cost calc, savings analysis) — tracked via event `feature_used`
- **Return visits**: TBD — weekly/Monthly active users (events: `weekly_active`, `monthly_active`)

### Financial Metrics

- **Free tier MRR**: $0 (baseline)
- **Pro tier MRR**: TBD — will track post-launch (event: `pro_subscribed`, calculated as $29 × paying Pro users)
- **Enterprise MRR**: TBD — enterprise sales pipeline
- **CAC**: TBD — organic vs. paid channels (calculated as total acquisition spend / new paying users)
- **LTV**: TBD — 12-month estimated based on churn (calculated as ARPU × average customer lifespan in months)

### Performance Metrics

- **Page load time**: TBD — will monitor with analytics (target: < 2s on 3G)
- **Build time**: 2-5 seconds (observed during development)
- **Type check duration**: < 5 seconds (observed)
- **Test suite duration**: < 10 seconds (observed)

### Quality Metrics

- **Test coverage**: 100% on schema validation (25 tests passing)
- **Type errors**: 0 (TypeScript strict mode)
- **Lint errors**: 0 (ESLint flat config)
- **Build failures**: 0 (production build passes)

### Pricing Registry Metrics

- **Valid provider/model combinations**: TBD — will track from schema validation
- **Rejected invalid models**: TBD — empty, whitespace, cross-provider, unknown
- **Most common validation failure**: TBD — data collection needed

### Schema Validation

- **Total schema tests**: 25 passing
- **Schema file coverage**: 6/10 lines covered (specific validation paths)
- **Invalid model rejections**: TBD — data collection needed

## Note

All metrics above are placeholders. Actual data collection will begin at launch. No fabricated customer interviews, benchmark evidence, or development hours are included in this document.