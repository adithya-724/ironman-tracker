import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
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

export function Settings({
  onResetWizard,
}: {
  onResetWizard: () => void;
}) {
  const queryClient = useQueryClient();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
      return api.generatePlan({ event_id: event.id });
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

  const connectStrava = () => {
    window.location.href = "http://localhost:8000/api/v1/integrations/strava/connect";
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-text">Settings</h1>
        <p className="text-text-dim mt-1">Configure integrations, keys, and data.</p>
      </div>

      {/* AI Configuration */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-cyan/20 flex items-center justify-center">
            <FileText className="w-4 h-4 text-cyan" />
          </div>
          <h2 className="font-heading font-semibold text-text">AI Configuration</h2>
        </div>
        <div className="rounded-lg border border-line bg-bg-3 p-4 font-mono text-sm space-y-1 text-text-dim mb-3">
          <p><span className="text-cyan">TRAINPATH_LLM_PROVIDER</span>=openai</p>
          <p><span className="text-cyan">TRAINPATH_LLM_API_KEY</span>=sk-...</p>
        </div>
        <p className="text-xs text-text-mute">
          Set these in <code className="text-cyan">backend/.env</code>. The key never leaves the server.
          See <code className="text-cyan">backend/.env.example</code> for all options including Anthropic, OpenRouter, and local models.
        </p>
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
            {regenerateMut.isPending ? "Generating…" : "Regenerate Plan"}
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
