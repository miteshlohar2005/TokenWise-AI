import { CheckCircle2 } from "lucide-react";
import { providerModels } from "../../forms/cost-form.schema";
import { PROVIDER_LABELS } from "../../lib/utils";

const PROVIDER_ORDER = [
  "openai",
  "anthropic",
  "google-gemini",
  "mistral",
  "deepseek",
  "groq",
  "together",
] as const;

export function ProviderList() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {PROVIDER_ORDER.map((providerKey) => {
        const models = providerModels[providerKey] ?? [];
        const label = PROVIDER_LABELS[providerKey] ?? providerKey;

        return (
          <div
            key={providerKey}
            className="flex flex-col justify-between rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:border-border-strong"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">{label}</h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-savings-border bg-savings-bg px-2 py-0.5 text-[11px] font-medium text-savings">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Supported
                </span>
              </div>
              <ul className="mt-3 space-y-1.5">
                {models.map((model) => (
                  <li
                    key={model}
                    className="truncate rounded-md bg-surface-muted px-2 py-1 font-mono text-xs text-muted"
                    title={model}
                  >
                    {model}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      })}
    </div>
  );
}
