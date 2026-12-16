# PHASES.md

## Overview
This document outlines the phased roadmap for the TokenWise AI project, a comprehensive LLM Cost Optimizer SaaS platform.

## Phase 0 — Project Planning ✅
- Create comprehensive documentation: PRD.md, ARCHITECTURE.md, RULES.md, PHASES.md, DESIGN.md, FOLDER_STRUCTURE.md, README.md
- Set up repository structure, GitHub remote, and development environment
- Establish governance, attribution, and compliance foundations

## Phase 1 — Project Foundation (Current)
### 1.1 Core Stack Setup
- Next.js App Router with TypeScript strict mode
- Tailwind CSS configuration
- shadcn/ui component library with Lucide React icons
- React Hook Form with Zod validation
- Vitest for testing
- GitHub Actions CI for lint, type-check, and tests
- Environment variable configuration and security foundation

### 1.2 Core Features
1. Professional responsive SaaS landing page
2. Original UI design without prebuilt dashboard templates
3. Multi-workload manual input form with every field required by the assignment
4. Form validation and localStorage persistence
5. Typed model pricing registry foundation
6. Initial automated tests
7. GitHub Actions CI for lint, type-check, and tests
8. Environment variable configuration and security foundation
9. Required assignment documentation skeletons with exact filenames

### 1.3 MVP Requirements (Mandatory)
- [ ] Landing page with hero section, features, and CTA
- [ ] Multi-workload form (compute, storage, networking, data transfer)
- [ ] Form validation using Zod with schema definitions
- [ ] localStorage persistence of form data
- [ ] Typed pricing models registry
- [ ] GitHub Actions CI workflow
- [ ] Environment variable setup (.env.example)
- [ ] All documentation files (PRD.md, ARCHITECTURE.md, RULES.md, PHASES.md, DESIGN.md, FOLDER_STRUCTURE.md, README.md)

### 1.4 Future Phases (Post-MVP)
- Gemini API integration
- Supabase backend integration
- Upstash Redis caching
- Resend email notifications
- Recharts cost visualization
- Vercel deployment configuration
- Advanced analytics and recommendations

## Phase 2 — API Integrations
- Gemini API for cost optimization recommendations
- Supabase for user authentication and data persistence
- Upstash Redis for caching and rate limiting
- Resend for email deliverability notifications

## Phase 3 — Advanced Features
- Recharts-based cost visualization dashboards
- Automated cost optimization recommendations
- Multi-user collaboration features
- Export and reporting functionality

## Phase 4 — Production Polish
- Performance optimization
- Accessibility improvements
- Comprehensive test coverage
- CI/CD pipeline finalization
- Monitoring and observability setup