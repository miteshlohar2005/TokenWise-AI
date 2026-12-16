export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export const PROVIDER_LABELS: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  "google-gemini": "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq",
  together: "Together AI",
};

export const TASK_TYPE_LABELS: Record<string, string> = {
  chat: "Chat",
  classification: "Classification / Extraction",
  summarisation: "Summarisation",
  "code-generation": "Code Generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / Multi-step",
};

export const QUALITY_LABELS: Record<string, string> = {
  frontier: "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
};

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}
