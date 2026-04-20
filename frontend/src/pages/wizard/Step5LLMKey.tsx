import { useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WizardData } from "@/components/Wizard";

export function Step5LLMKey({
  data,
  update,
}: {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
}) {
  const [key, setKey] = useState(data.llmKey ?? "");
  const [status, setStatus] = useState<"idle" | "checking" | "valid" | "invalid">("idle");

  const validate = async () => {
    if (!key.trim()) return;
    setStatus("checking");
    // Mock validation — in v0.5 this hits the backend
    await new Promise((r) => setTimeout(r, 800));
    if (key.startsWith("sk-ant-")) {
      setStatus("valid");
      update({ llmKey: key, hasKey: true });
    } else {
      setStatus("invalid");
    }
  };

  const skip = () => {
    update({ llmKey: undefined, hasKey: false });
  };

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-bold text-text">AI Coach Key (optional)</h2>
      <p className="text-sm text-text-dim">
        Add an Anthropic API key for LLM-generated plans and weekly coach reports. Skip to use
        template-based plans only — you can add a key later in Settings.
      </p>

      <div>
        <label className="text-xs text-text-mute font-mono uppercase block mb-1">
          Anthropic API Key
        </label>
        <div className="flex gap-2">
          <input
            type="password"
            className="flex-1 bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
            placeholder="sk-ant-api03-..."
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
            <span>Key looks valid. Stored securely.</span>
          </div>
        )}
        {status === "invalid" && (
          <div className="flex items-center gap-2 mt-2 text-danger text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>Invalid key format. Should start with sk-ant-</span>
          </div>
        )}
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
