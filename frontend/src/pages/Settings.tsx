import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Key,
  Bike,
  Calendar,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/api/client";

type Provider = "anthropic" | "openai" | "openrouter" | "custom";

const providers: { id: Provider; name: string; placeholder: string; prefix: string }[] = [
  { id: "anthropic", name: "Anthropic", placeholder: "sk-ant-api03-...", prefix: "sk-ant" },
  { id: "openai", name: "OpenAI", placeholder: "sk-...", prefix: "sk-" },
  { id: "openrouter", name: "OpenRouter", placeholder: "sk-or-...", prefix: "sk-or" },
  { id: "custom", name: "Custom / Local", placeholder: "http://localhost:11434", prefix: "" },
];

export function Settings({
  onResetWizard,
}: {
  onResetWizard: () => void;
}) {
  const queryClient = useQueryClient();
  const savedProvider = (localStorage.getItem("trainpath_llm_provider") as Provider) || "anthropic";
  const savedKey = localStorage.getItem("trainpath_llm_key") || "";
  const savedBaseUrl = localStorage.getItem("trainpath_llm_base_url") || "";

  const [provider, setProvider] = useState<Provider>(savedProvider);
  const [apiKey, setApiKey] = useState(savedKey || savedBaseUrl);
  const [keyStatus, setKeyStatus] = useState<"idle" | "saved">("idle");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const currentProvider = providers.find((p) => p.id === provider)!;

  const stravaQ = useQuery({
    queryKey: ["strava", "status"],
    queryFn: api.stravaStatus,
  });

  const syncMut = useMutation({
    mutationFn: api.stravaSync,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });

  const eventQ = useQuery({
    queryKey: ["event", "current"],
    queryFn: api.getCurrentEvent,
  });

  const regenerateMut = useMutation({
    mutationFn: async () => {
      const event = eventQ.data;
      if (!event) throw new Error("No active event");
      const provider = localStorage.getItem("trainpath_llm_provider");
      const apiKey = localStorage.getItem("trainpath_llm_key");
      const baseUrl = localStorage.getItem("trainpath_llm_base_url");
      return api.generatePlan({
        event_id: event.id,
        provider: provider || null,
        api_key: apiKey || null,
        base_url: baseUrl || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["plan"] });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });

  // Check URL params for Strava callback result
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("strava") === "connected") {
      stravaQ.refetch();
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const deleteAll = async () => {
    setDeleting(true);
    try {
      await api.resetAll();
      localStorage.clear();
      window.location.reload();
    } catch {
      setDeleting(false);
    }
  };

  const saveKey = () => {
    if (!apiKey.trim()) return;
    localStorage.setItem("trainpath_llm_provider", provider);
    if (provider === "custom") {
      localStorage.setItem("trainpath_llm_base_url", apiKey);
      localStorage.removeItem("trainpath_llm_key");
    } else {
      localStorage.setItem("trainpath_llm_key", apiKey);
      localStorage.removeItem("trainpath_llm_base_url");
    }
    setKeyStatus("saved");
    setTimeout(() => setKeyStatus("idle"), 2000);
  };

  const connectStrava = () => {
    window.location.href = "http://localhost:8000/api/v1/integrations/strava/connect";
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-text">Settings</h1>
        <p className="text-text-dim mt-1">Configure integrations, keys, and data.</p>
      </div>

      {/* AI Provider */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-cyan/20 flex items-center justify-center">
            <Key className="w-4 h-4 text-cyan" />
          </div>
          <h2 className="font-heading font-semibold text-text">AI Provider</h2>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-text-mute font-mono uppercase block mb-1">Provider</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
              {providers.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setProvider(p.id);
                    setKeyStatus("idle");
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
            uses template-based plans only. Supports Anthropic, OpenAI, OpenRouter, or any
            OpenAI-compatible endpoint.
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

        {stravaQ.data?.connected ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-success text-sm">
              <CheckCircle2 className="w-4 h-4" />
              <span>Connected (Athlete {stravaQ.data.athlete_id})</span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => syncMut.mutate()}
                disabled={syncMut.isPending}
              >
                {syncMut.isPending && <RefreshCw className="w-4 h-4 animate-spin mr-2" />}
                {syncMut.isPending ? "Syncing…" : "Sync Now"}
              </Button>
              <Button variant="ghost" onClick={connectStrava}>
                Re-connect
              </Button>
            </div>
            {syncMut.isSuccess && (
              <p className="text-sm text-success">
                Synced {syncMut.data.synced} new activities
              </p>
            )}
          </div>
        ) : (
          <>
            <p className="text-sm text-text-dim mb-3">
              Connect Strava to auto-sync activities. You need to register your own Strava API app
              first and set <code className="text-cyan">TRAINPATH_STRAVA_CLIENT_ID</code> and{" "}
              <code className="text-cyan">TRAINPATH_STRAVA_CLIENT_SECRET</code> in your backend{" "}
              <code className="text-cyan">.env</code> file.
            </p>
            <Button variant="secondary" onClick={connectStrava}>
              Connect Strava
            </Button>
          </>
        )}
      </div>

      {/* Event & Plan */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-coral/20 flex items-center justify-center">
            <Calendar className="w-4 h-4 text-coral" />
          </div>
          <h2 className="font-heading font-semibold text-text">Event & Plan</h2>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="secondary" onClick={onResetWizard}>
            Re-run Wizard
          </Button>
          <Button
            variant="ghost"
            onClick={() => regenerateMut.mutate()}
            disabled={regenerateMut.isPending || !eventQ.data}
          >
            {regenerateMut.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            {!regenerateMut.isPending && <Sparkles className="w-4 h-4 mr-2" />}
            {regenerateMut.isPending ? "Generating…" : apiKey ? "Regenerate with LLM" : "Regenerate (Template)"}
          </Button>
        </div>
        {regenerateMut.isSuccess && (
          <p className="text-sm text-success mt-2">Plan regenerated successfully.</p>
        )}
        {regenerateMut.isError && (
          <p className="text-sm text-danger mt-2">
            {regenerateMut.error instanceof Error ? regenerateMut.error.message : "Failed to regenerate plan"}
          </p>
        )}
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
              <Button variant="danger" size="sm" onClick={deleteAll} disabled={deleting}>
                {deleting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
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
