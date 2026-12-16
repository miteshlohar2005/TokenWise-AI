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

export function formatCompactTokenCount(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  const formatUnit = (divisor: number, suffix: string): string => {
    const scaled = abs / divisor;
    const rounded = Math.round(scaled * 10) / 10;
    const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(/\.0$/, "");
    return `${sign}${text}${suffix}`;
  };

  if (abs >= 1_000_000_000_000) return formatUnit(1_000_000_000_000, "T");
  if (abs >= 1_000_000_000) return formatUnit(1_000_000_000, "B");
  if (abs >= 1_000_000) return formatUnit(1_000_000, "M");
  if (abs >= 1_000) return formatUnit(1_000, "K");
  return new Intl.NumberFormat("en-US").format(value);
}
