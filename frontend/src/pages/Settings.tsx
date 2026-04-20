import { useState } from "react";
import {
  Key,
  Bike,
  Calendar,
  Trash2,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export function Settings({
  onResetWizard,
}: {
  onResetWizard: () => void;
}) {
  const [apiKey, setApiKey] = useState("");
  const [keyStatus, setKeyStatus] = useState<"idle" | "saved">("idle");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const saveKey = () => {
    if (!apiKey.trim()) return;
    localStorage.setItem("trainpath_anthropic_key", apiKey);
    setKeyStatus("saved");
    setTimeout(() => setKeyStatus("idle"), 2000);
  };

  const hasKey = !!localStorage.getItem("trainpath_anthropic_key");

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-text">Settings</h1>
        <p className="text-text-dim mt-1">Configure integrations, keys, and data.</p>
      </div>

      {/* API Keys */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-cyan/20 flex items-center justify-center">
            <Key className="w-4 h-4 text-cyan" />
          </div>
          <h2 className="font-heading font-semibold text-text">AI Provider</h2>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-text-mute font-mono uppercase block mb-1">
              Anthropic API Key
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                className="flex-1 bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
                placeholder={hasKey ? "••••••••••••••••••••" : "sk-ant-api03-..."}
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setKeyStatus("idle");
                }}
              />
              <Button onClick={saveKey} disabled={!apiKey.trim()}>
                Save
              </Button>
            </div>
            {keyStatus === "saved" && (
              <div className="flex items-center gap-2 mt-2 text-success text-sm">
                <CheckCircle2 className="w-4 h-4" />
                <span>Key saved to localStorage.</span>
              </div>
            )}
          </div>
          <p className="text-xs text-text-mute">
            Required for LLM plan generation and weekly coach reports. Without a key, the app
            uses template-based plans only.
          </p>
        </div>
      </div>

      {/* Strava */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-amber/20 flex items-center justify-center">
            <Bike className="w-4 h-4 text-amber" />
          </div>
          <h2 className="font-heading font-semibold text-text">Strava</h2>
        </div>
        <p className="text-sm text-text-dim mb-3">
          Connect Strava to auto-sync activities. You need to register your own Strava API app
          first.
        </p>
        <Button variant="secondary" disabled>
          Connect Strava (v0.3)
        </Button>
      </div>

      {/* Event */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-coral/20 flex items-center justify-center">
            <Calendar className="w-4 h-4 text-coral" />
          </div>
          <h2 className="font-heading font-semibold text-text">Event & Plan</h2>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onResetWizard}>
            Re-run Wizard
          </Button>
          <Button variant="ghost" disabled>
            Regenerate Plan (v0.5)
          </Button>
        </div>
      </div>

      {/* Data */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-danger/20 flex items-center justify-center">
            <Trash2 className="w-4 h-4 text-danger" />
          </div>
          <h2 className="font-heading font-semibold text-text">Data</h2>
        </div>

        {showDeleteConfirm ? (
          <div className="rounded-lg border border-danger/50 bg-danger/10 p-4">
            <div className="flex items-center gap-2 text-danger mb-2">
              <AlertTriangle className="w-4 h-4" />
              <span className="font-semibold text-sm">This will delete all local data.</span>
            </div>
            <div className="flex gap-2">
              <Button variant="danger" size="sm" onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}>
                Confirm Delete
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="danger" onClick={() => setShowDeleteConfirm(true)}>
            Delete All Local Data
          </Button>
        )}
      </div>
    </div>
  );
}
