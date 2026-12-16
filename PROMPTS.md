# Prompts

## Overview
This document captures the prompt engineering strategies and template patterns used by TokenWise AI for cost optimization recommendations and model comparisons.

## Prompt Categories

### Model Comparison Prompts
- **Objective**: Compare suitable models and optimization opportunities
- **Template**: "Compare [model_a] vs [model_b] for [use_case] considering [factors]"
- **Evidence**: Pricing data from official provider websites, token rate comparisons, context window analysis

### Cost Analysis Prompts
- **Objective**: Transparent calculations backed by evidence
- **Template**: "Based on [monthly_requests] monthly requests of [input_tokens] input and [output_tokens] output tokens using [model], the estimated cost is $[amount]."
- **Evidence**: Pricing data cross-referenced against three+ official sources

### Savings Prompts
- **Objective**: Understand potential monthly and annual savings
- **Template**: "Switching from [current_model] to [optimized_model] could save $[amount] monthly (~$[amount] annual) while maintaining [quality_requirement] quality."
- **Evidence**: Deterministic cost calculations, no API key exposure, backtestable against historical data

## Prompt Engineering Guidelines

### Do's
- Use deterministic calculations only — no API key exposure
- Reference pricing data from official sources with version tracking
- Maintain evidence-backed recommendations ("according to [source]...")
- Include fallback defaults when data is incomplete

### Don'ts
- Never fabricate customer interviews or personal reflections
- Do not invent official benchmark evidence
- Avoid reflecting on development hours or learning curves
- Do not include personal opinions about model quality

## Day 1 Prompt Templates

### Model Comparison Prompt
```
Compare [model_a] and [model_b] for [use_case_type] workloads.
Consider: token rates, context window, quality requirements, and cost per 1K tokens.
Provide evidence-backed recommendation with pricing sources.
```

### Cost Calculation Prompt
```
Calculate the monthly cost for [provider] [model] with:
- [monthly_requests] requests
- [average_input_tokens] average input tokens per request
- [average_output_tokens] average output tokens per request
- [quality_requirement] quality requirement
Output: total monthly cost in USD, breakdown by input/output tokens.
```

### Savings Analysis Prompt
```
Given current spending of $[current] on [current_model] and optimized option of $[optimized] on [optimized_model]:
- Monthly savings: $[amount] ([percentage]%)
- Annual savings: $[amount] ([percentage]%)
- Quality impact: [description, e.g., "maintains frontier quality" or "minor reduction to good-enough"]
```