# Pricing Sources

## Overview
This document outlines the pricing data sources used by TokenWise AI for cost calculations and model recommendations.

## Primary Sources
- **OpenAI Pricing**: https://openai.com/pricing (gpt-4o, gpt-4o-mini, gpt-3.5-turbo)
- **Anthropic Pricing**: https://www.anthropic.com/pricing (claude-3-opus, claude-3-sonnet, claude-3-haiku)
- **Google Gemini Pricing**: https://ai.google.dev/pricing (gemini-1.5-pro, gemini-1.5-flash, gemini-1.0-pro)
- **Mistral Pricing**: https://mistral.ai/pricing (mistral-large, mistral-medium, mistral-small)
- **DeepSeek Pricing**: https://deepseek.com/pricing (deepseek-coder, deepseek-v3, deepseek-r1)
- **Groq Pricing**: https://groqcloud.com/pricing (llama-3.1-8b-instant, llama-3.1-70b-versatile)
- **Together Pricing**: https://together.xyz/pricing (mixtral, llama-3.1-70b)

## Pricing Data Model
- Prices per 1K input tokens
- Prices per 1K output tokens
- Currency: USD
- Last updated: YYYY-MM-DD
- Data refresh schedule: Monthly

## Verification
- All pricing data cross-referenced against official provider websites
- Prices stored in USD, converted from local currencies using exchange rates
- Version tracking via git tags for pricing updates