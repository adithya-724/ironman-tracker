import { FileText } from "lucide-react";
import type { WizardData } from "@/components/Wizard";

export function Step5LLMKey({
  data: _data,
  update: _update,
}: {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
}) {
  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-bold text-text">AI Configuration</h2>
      <p className="text-sm text-text-dim">
        LLM keys live in a <code className="text-cyan">.env</code> file on the backend — not in the browser.
        This keeps your API key off the client entirely.
      </p>

      <div className="rounded-lg border border-line bg-bg-3 p-4 space-y-3 font-mono text-sm">
        <div className="flex items-center gap-2 text-text-mute mb-2">
          <FileText className="w-4 h-4" />
          <span className="text-xs uppercase tracking-wide">backend/.env</span>
        </div>
        <div className="space-y-1 text-text-dim">
          <p><span className="text-cyan">TRAINPATH_LLM_PROVIDER</span>=openai</p>
          <p><span className="text-cyan">TRAINPATH_LLM_API_KEY</span>=sk-...</p>
        </div>
        <p className="text-xs text-text-mute pt-1 border-t border-line">
          Supports <span className="text-text">openai</span> · <span className="text-text">anthropic</span> · <span className="text-text">openrouter</span> · <span className="text-text">custom</span> (Ollama etc.)
        </p>
      </div>

      <p className="text-xs text-text-mute">
        Copy <code className="text-cyan">backend/.env.example</code> to <code className="text-cyan">backend/.env</code> and fill in your key.
        If no key is set, plans are generated from a template instead of the LLM.
      </p>
    </div>
  );
}
