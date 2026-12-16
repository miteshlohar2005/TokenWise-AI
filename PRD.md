# PRD.md — Product Requirements Document

## Product: TokenWise AI — LLM Cost Optimizer

### 1. Vision
Empower developers and organizations to optimize their LLM spending by providing clear visibility into cost drivers, enabling manual workload tracking, and delivering deterministic cost calculations and recommendations.

### 2. Target Audience
- Software engineers and DevOps teams
- CTOs and engineering managers
- Startups and enterprises using LLM APIs (OpenAI, Anthropic, Google Gemini, etc.)

### 3. Core Problems Solved
- **Cost opacity**: No visibility into which workloads drive LLM costs
- **Manual tracking overhead**: Tedious manual spreadsheets to track prompts/tokens
- **No optimization guidance**: No actionable insights to reduce costs
- **Budget surprise**: Unexpected cost spikes from uncontrolled usage

### 4. MVP Feature Set

#### 4.1 Landing Page
- Hero section with value proposition
- Key features overview
- CTA to start tracking costs
- responsive design (mobile-first)

#### 4.2 Multi-Workload Input Form
Users can manually input LLM workload data across these categories:
- **Compute**: Model name, number of tokens (prompt, completion, cached), cost per 1M tokens
- **Storage**: Vector database storage GB, storage cost per GB/month
- **Data Transfer**: GB of data transferred out, cost per GB
- **Cache Hits**: Number of cached tokens, cache hit rate, cost per 1M cached tokens

All fields are required. Form includes real-time validation.

#### 4.3 Cost Calculation Engine
Deterministic cost calculation based on submitted data:
```
Total Cost = (prompt_tokens * cost_prompt + completion_tokens * cost_completion + cached_tokens * cost_cached) / 1_000_000
           + (storage_gb * cost_storage_per_gb_month)
           + (data_transfer_gb * cost_per_gb_transfer)
```

#### 4.4 Cost Breakdown Visualization
- Pie chart showing cost distribution by category (compute, storage, data transfer)
- Bar chart showing costs by model over time (basic line data)
- Key cost drivers highlighted

#### 4.5 Recommendations
- Basic deterministic recommendations based on input:
  - "Consider using cached tokens for repeated prompts"
  - "Evaluate model selection for cost/performance tradeoff"
  - "Review data transfer patterns"

#### 4.6 User Persistence
- Form data persists to localStorage across page reloads
- State restores when user returns to the application

#### 4.7 User Accounts (Future)
- Email onboarding (Resend integration, post-MVP)
- Saved histories and comparisons (post-MVP)

### 5. Non-Functional Requirements

#### 5.1 Performance
- Page load < 2 seconds on 3G
- Form validation < 100ms
- Cost calculation instant

#### 5.2 Security
- Never expose API keys or secrets in client code
- Environment variables server-side only
- No sensitive data in localStorage (only non-sensitive form state)

#### 5.3 Accessibility
- WCAG AA compliant color contrast
- Keyboard navigable forms
- Screen reader friendly labels

#### 5.4 Maintainability
- TypeScript strict mode
- 80%+ test coverage for business logic
- Clear component boundaries
- Zod schema-driven validation

### 6. Success Metrics
- Users can complete the form without errors
- Cost calculations are deterministic and accurate
- Form data persists across sessions (localStorage)
- Zero API key exposure in client bundles
- CI passes: lint, type-check, and tests

### 7. Out of Scope (Post-MVP)
- Real-time token counting API integration
- User authentication and accounts
- Multi-user collaboration
- Historical cost trending
- Advanced ML-based recommendations
- Integration with Supabase/Upstash/Resend