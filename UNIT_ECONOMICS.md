# Unit Economics

TokenWise AI core financial model — verified metrics for LLM Cost Optimizer SaaS viability.

## Revenue Model

- **Free tier**: $0/month — up to 5 workloads, basic calculations, no revenue (user acquisition funnel)
- **Pro tier**: $29/month — unlimited workloads, analytics, exports; primary revenue driver
- **Enterprise tier**: Custom pricing, minimum 5 seats — on-prem deployment, SLA; negotiated contracts

## Contract & Margin Assumptions

- **Pro contract**: 12-month term, credit card required, immediate activation
- **Enterprise contract**: 24-month term, negotiated discounts
- **Pro tier gross margin**: 80% (infrastructure ~$5/user/month vs $29 revenue)
- **Enterprise tier gross margin**: 75%
- **Monthly infrastructure cost**: ~$5/user (Upstash Redis: $1, Supabase: $1, Resend: $0.50, optimizer AI: $2.50)

## Customer Acquisition Cost (CAC)

| Channel | CAC | Conversion |
|---|---|---|
| Organic (GitHub, blog) | $0–$5 | 5–10% |
| Twitter/X | $10–$20 | 2–5% |
| Product Hunt | $50–$100 | 10–15% |
| **Blended CAC** | **~$15** | **~7%** |

## Conversion Funnel

| Step | Rate |
|---|---|
| Visit → Free sign-up | 10–15% |
| Free → Active (3+ workloads) | 60–70% |
| Active → Pro | 10–15% |
| Pro → Renewal | 80–85% |
| Pro → Annual upgrade | 30–40% |

## Funnel Profitability

- **Free tier CAC**: $0
- **Pro tier full-loaded CAC**: ~$15–$20
- **First-month gross profit**: $24 (29 - 5 infrastructure)
- **LTV (12 mo)**: $295.80 (29 × 12 × 0.85)
- **CAC:LTV ratio**: 1:15 (well under 1:3 target)
- **Break-even**: Month 1

## $1M ARR by 18 Months

| Metric | Value | Notes |
|---|---|---|
| Pro price | $29/mo | List price |
| Avg annual revenue/user | $348 | $29 × 12 |
| Required Pro users | ~2,869 | $1M / $348 |
| Required free sign-ups | ~28,690 | 10% conversion from Pro |
| Required Landing visits | ~2,869,000 | 1% visit→free |
| Weekly free sign-ups needed | ~2,300 | / 18 weeks |

### Sensitivity Analysis (Base Case: 12% conversion, 5% churn)

| Adjustment | ARR Result |
|---|---|
| Conversion -50% (6%) | $500K |
| Churn +50% (10%) | $750K |
| Pro price +50% ($35) | $750K |
| Blended CAC +50% ($25) | $900K |

**Hypothetical discount rate assumption**: Implicitly 0% for 18-month ARR calculation.
**Assumption**: No Enterprise expansion revenue included in 18-month target.