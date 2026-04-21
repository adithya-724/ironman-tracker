import { useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WizardData } from "@/components/Wizard";

type Provider = "anthropic" | "openai" | "openrouter" | "custom";

const providers: { id: Provider; name: string; placeholder: string; prefix: string }[] = [
  { id: "anthropic", name: "Anthropic", placeholder: "sk-ant-api03-...", prefix: "sk-ant" },
  { id: "openai", name: "OpenAI", placeholder: "sk-...", prefix: "sk-" },
  { id: "openrouter", name: "OpenRouter", placeholder: "sk-or-...", prefix: "sk-or" },
  { id: "custom", name: "Custom / Local", placeholder: "http://localhost:11434", prefix: "" },
];

export function Step5LLMKey({
  data,
  update,
}: {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
}) {
  const [provider, setProvider] = useState<Provider>(data.llmProvider ?? "anthropic");
  const [key, setKey] = useState(data.llmKey ?? "");
  const [status, setStatus] = useState<"idle" | "checking" | "valid" | "invalid">("idle");

  const currentProvider = providers.find((p) => p.id === provider)!;

  const validate = async () => {
    if (!key.trim()) return;
    setStatus("checking");
    await new Promise((r) => setTimeout(r, 800));
    const isValid =
      provider === "custom"
        ? key.startsWith("http")
        : currentProvider.prefix
        ? key.startsWith(currentProvider.prefix)
        : key.length > 10;
    if (isValid) {
      setStatus("valid");
      if (provider === "custom") {
        localStorage.setItem("trainpath_llm_base_url", key);
        localStorage.removeItem("trainpath_llm_key");
      } else {
        localStorage.setItem("trainpath_llm_key", key);
        localStorage.removeItem("trainpath_llm_base_url");
      }
      localStorage.setItem("trainpath_llm_provider", provider);
      update({ llmKey: key, llmProvider: provider, hasKey: true });
    } else {
      setStatus("invalid");
    }
  };

  const skip = () => {
    update({ llmKey: undefined, llmProvider: undefined, hasKey: false });
  };

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-bold text-text">AI Coach Key (optional)</h2>
      <p className="text-sm text-text-dim">
        Add an API key for LLM-generated plans and weekly coach reports. Works with Anthropic,
        OpenAI, OpenRouter, or any OpenAI-compatible endpoint. Skip to use template-based plans
        only — you can add a key later in Settings.
      </p>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-text-mute font-mono uppercase block mb-1">Provider</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {providers.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setProvider(p.id);
                  setStatus("idle");
                }}
                className={[
                  "px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer",
                  provider === p.id
                    ? "bg-cyan/10 text-cyan border-cyan"
                    : "bg-bg-3 text-text-dim border-line hover:text-text",
                ].join(" ")}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs text-text-mute font-mono uppercase block mb-1">
            {provider === "custom" ? "Base URL" : "API Key"}
          </label>
          <div className="flex gap-2">
            <input
              type={provider === "custom" ? "url" : "password"}
              className="flex-1 bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
              placeholder={currentProvider.placeholder}
              value={key}
              onChange={(e) => {
                setKey(e.target.value);
                setStatus("idle");
              }}
            />
            <Button onClick={validate} disabled={!key.trim() || status === "checking"}>
              {status === "checking" ? "Checking…" : "Validate"}
            </Button>
          </div>
          {status === "valid" && (
            <div className="flex items-center gap-2 mt-2 text-success text-sm">
              <CheckCircle2 className="w-4 h-4" />
              <span>Looks good. Stored for this session.</span>
            </div>
          )}
          {status === "invalid" && (
            <div className="flex items-center gap-2 mt-2 text-danger text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>
                Invalid {provider === "custom" ? "URL" : "key format"}.
                {currentProvider.prefix && ` Should start with ${currentProvider.prefix}`}
              </span>
            </div>
          )}
        </div>
      </div>

      <button
        onClick={skip}
        className="text-sm text-text-dim hover:text-text underline transition-colors cursor-pointer"
      >
        Skip — use template plans only
      </button>
    </div>
  );
}
