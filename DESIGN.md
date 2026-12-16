# DESIGN.md — UI/UX Design Guide

## 1. Design Principles

### 1.1 Mobile-First Responsive Design
- All layouts start at 375px (mobile) and scale up
- Breakpoints: `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px)
- Nothing fixed-width; everything uses Tailwind's responsive system

### 1.2 Brand-Neutral Color Palette
- Tailwind default slate/gray palette
- Custom colors swapped in later per `ARCHITECTURE.md` §4.5
- Current usage: `gray-50`, `gray-100`, `gray-200`, `gray-600`, `gray-800`
- Contrast: minimum 4.5:1 for AA, 3:1 for large text (WCAG AA)

### 1.3 Typography
- Base font: `Inter` or system font stack
- Headings scale: `text-xs` → `text-lg` → `text-xl` → `text-2xl` → `text-4xl`
- Line height: proportional to font size
- Maximum line length: 76 characters for body text

### 1.4 Iconography
- Lucide React for all icons
- Consistent 20px-24px stroke width where applicable
- No custom icon sets in Phase 1
- Icons have `aria-hidden="true"` when purely decorative

### 1.5 Spacing & Layout
- Base unit: 4px (Tailwind's default)
- Spacing scale: `0` (0px) → `1` (4px) → `2` (8px) → `3` (12px) → `4` (16px) → `6` (24px) → `8` (32px) → `10` (40px) → `12` (48px) → `16` (64px)
- Padding/margin use same scale
- Card components: `max-w-2xl` on wide screens, full-width on mobile

### 1.6 Component Design
- shadcn/ui primitives as building blocks
- All components exported from `src/components/ui/index.tsx`
- Props interface follows TypeScript strict mode
- `className` prop for customization
- `cn()` helper from `tailwind-merge` for conditional classes

## 2. Page Designs

### 2.1 Landing Page (`src/app/page.tsx`)
```
┌─────────────────────────────────────────────────────┐
│                     Header                           │
│  • Logo (left)                                       │
│  • Nav links (right): Features, Pricing, Sign in   │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                     Hero Section                     │
│  • Main headline: "Optimize Your LLM Costs"         │
│  • Subhead: "Track, calculate, and reduce your AI   │
│    spending with precision"                         │
│  • CTA button: "Start Tracking →"                    │
│  • Decorative illustration/graphic                   │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                     Features Section                 │
│  • 3-column grid (mobile: 1 column)                  │
│    • Model Tracking                                  │
│    • Cost Calculation                                │
│    • Savings Recommendations                         │
│  • "Learn More" CTAs                                 │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                     Footer                           │
│  • Copyright 2026 TokenWise AI                       │
│  • Links: GitHub, Terms, Privacy                     │
└─────────────────────────────────────────────────────┘
```

### 2.2 Cost Form (`src/app/costs/form/page.tsx`)
```
┌─────────────────────────────────────────────────────┐
│                     Page Header                       │
│  • "Track LLM Costs" title + back arrow              │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                     Form Card                        │
│  • Card background with subtle shadow                │
│  • Form fields stacked vertically (mobile)           │
│    • Model select                                    │
│    • Prompt tokens (number)                          │
│    • Completion tokens (number)                      │
│    • Cached tokens (number)                          │
│    • Storage GB (number)                             │
│    • Data Transfer GB (number)                       │
│    • Cost per 1M tokens ($)                          │
│    • Cost per GB/month ($)                           │
│    • Cost per GB transfer ($)                        │
│  • All fields required                               │
│  • Real-time validation errors shown                 │
│  • Submit button: "Calculate Costs"                  │
│  • "Clear" button to reset form                      │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                     Cost Breakdown                   │
│  • Post-submission: cost breakdown displayed         │
│  • Pie chart: compute vs storage vs data transfer    │
│  • Table: itemized costs by category                 │
│  • "Save to localStorage" indicator                  │
│  • "Recalculate" button                              │
└─────────────────────────────────────────────────────┘
```

### 2.3 Cost Results (`src/app/costs/page.tsx`)
```
┌─────────────────────────────────────────────────────┐
│                     Header + Breadcrumbs             │
│  • "TokenWise AI" + "Costs" breadcrumb               │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                     Summary Card                     │
│  • Total cost per month                              │
│  • Breakdown by category (pie chart)                 │
│  • Comparison to previous submission (if any)        │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│                     Recommendations                 │
│  • Deterministic recommendations based on input      │
│  • "Consider cached tokens for repeated prompts"     │
│  • "Evaluate model for cost/performance"             │
│  • "Review data transfer patterns"                   │
└─────────────────────────────────────────────────────┘
```

## 3. Form Field Specifications

| Field | Type | Validation | Error Message |
|-------|------|------------|---------------|
| Model | select | required | "Select a model" |
| Prompt tokens | number | min: 0, required | "Enter prompt tokens" |
| Completion tokens | number | min: 0, required | "Enter completion tokens" |
| Cached tokens | number | min: 0, required | "Enter cached tokens" |
| Storage GB | number | min: 0, required | "Enter storage GB" |
| Data Transfer GB | number | min: 0, required | "Enter data transfer GB" |
| Cost per 1M tokens ($) | number | min: 0, required | "Enter cost per 1M tokens" |
| Cost per GB/month ($) | number | min: 0, required | "Enter cost per GB/month" |
| Cost per GB transfer ($) | number | min: 0, required | "Enter cost per GB transfer" |

## 4. Interaction Patterns

### 4.1 Form State
- React Hook Form with `mode="onBlur"` + `revalidateMode="onChange"`
- Zod schema validates on submit and on blur
- Error messages displayed inline below each field
- Success state: green border + checkmark icon

### 4.2 localStorage Persistence
- Key: `tokenwise_form_state_v1`
- Serialized form data persists across reloads
- On form load, restore from localStorage if present
- "Clear storage" link in footer resets persistence
- Version key for future schema changes

### 4.3 Cost Calculation
- Instant calculation on submit
- No page reload
- Results rendered in-place below form
- "Calculate another" returns form to pristine state

### 4.4 Error Handling
- Validation errors: red border + error message
- Server errors: toast notification (if backend exists)
- Network errors: fallback to last known good state
- All errors logged to console (development only)

## 5. Accessibility Checklist

- [ ] All form fields have `<label>` elements or `aria-label`
- [ ] Color contrast: 4.5:1 minimum for normal text, 3:1 for large text
- [ ] Focus-visible outlines on all interactive elements
- [ ] Keyboard navigable: Tab order logical, no trap focus
- [ ] Error announcements for screen readers (`role="alert"`)
- [ ] Lucide icons have `aria-hidden="true"`, decorative only
- [ ] Skip links for navigation (mobile)
- [ ] Page language declared: `<html lang="en">`
- [ ] Form submit accessible: Enter key triggers submit, not new line

## 6. Responsive Breakpoints

| Screen | Width | Layout Changes |
|--------|-------|----------------|
| Mobile | <640px | Full-width forms, single column, stacked |
| Tablet | 640-1024px | Two-column layouts where appropriate |
| Desktop | >1024px | Wider cards, multi-column grids, more whitespace |

## 7. Dark Mode
- Tailwind `dark:` variants where appropriate
- shadcn/ui components support dark mode out of box
- Color palette adapts: `gray-50` → `gray-900` in dark
- Preference respects `prefers-color-scheme`