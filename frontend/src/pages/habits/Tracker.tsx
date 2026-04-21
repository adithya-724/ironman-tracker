import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Flame,
  Moon,
  Scale,
  Smile,
  Frown,
  Loader2,
  CheckCircle2,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/api/client";

export function HabitsTracker() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });

  const logQ = useQuery({
    queryKey: ["habits", date],
    queryFn: () => api.listHabits({ from_date: date, to_date: date }),
  });

  const log = logQ.data?.[0];

  const [smokeFree, setSmokeFree] = useState<boolean | null>(log?.smoke_free ?? null);
  const [sleep, setSleep] = useState(log?.sleep_hours?.toString() ?? "");
  const [weight, setWeight] = useState(log?.weight_kg?.toString() ?? "");
  const [mood, setMood] = useState<number | null>(log?.mood ?? null);
  const [soreness, setSoreness] = useState<number | null>(log?.soreness ?? null);
  const [notes, setNotes] = useState(log?.notes ?? "");

  // Sync local state when query data arrives
  useEffect(() => {
    if (logQ.data) {
      const l = logQ.data[0];
      setSmokeFree(l?.smoke_free ?? null);
      setSleep(l?.sleep_hours?.toString() ?? "");
      setWeight(l?.weight_kg?.toString() ?? "");
      setMood(l?.mood ?? null);
      setSoreness(l?.soreness ?? null);
      setNotes(l?.notes ?? "");
    } else {
      setSmokeFree(null);
      setSleep("");
      setWeight("");
      setMood(null);
      setSoreness(null);
      setNotes("");
    }
  }, [logQ.data]);

  const saveMut = useMutation({
    mutationFn: () =>
      api.upsertHabit({
        log_date: date,
        smoke_free: smokeFree,
        sleep_hours: sleep ? parseFloat(sleep) : null,
        weight_kg: weight ? parseFloat(weight) : null,
        mood,
        soreness,
        notes: notes || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
    },
  });

  const isLoading = logQ.isLoading;
  const isSaving = saveMut.isPending;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-text">Habit Tracker</h1>
        <p className="text-text-dim mt-1">Daily recovery and lifestyle logging.</p>
      </div>

      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <h2 className="font-heading font-semibold text-text">Log for {date}</h2>
            {!!log && (
              <span className="flex items-center gap-1 text-xs text-success font-mono">
                <CheckCircle2 className="w-3.5 h-3.5" />
                LOGGED
              </span>
            )}
          </div>
          <input
            type="date"
            className="bg-bg-3 border border-line rounded-lg px-3 py-1.5 text-sm text-text focus:outline-none focus:border-cyan"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              saveMut.reset();
            }}
          />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 text-cyan animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Smoke free */}
              <div className="rounded-lg border border-line bg-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Flame className="w-4 h-4 text-coral" />
                  <span className="text-sm font-medium text-text">Smoke-free</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSmokeFree(true)}
                    className={[
                      "flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                      smokeFree === true
                        ? "bg-success/20 text-success border border-success"
                        : "bg-bg-3 text-text-dim border border-line hover:text-text",
                    ].join(" ")}
                  >
                    Yes
                  </button>
                  <button
                    onClick={() => setSmokeFree(false)}
                    className={[
                      "flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                      smokeFree === false
                        ? "bg-danger/20 text-danger border border-danger"
                        : "bg-bg-3 text-text-dim border border-line hover:text-text",
                    ].join(" ")}
                  >
                    No
                  </button>
                </div>
              </div>

              {/* Sleep */}
              <div className="rounded-lg border border-line bg-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Moon className="w-4 h-4 text-cyan" />
                  <span className="text-sm font-medium text-text">Sleep (hours)</span>
                </div>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  max={24}
                  className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
                  placeholder="8.0"
                  value={sleep}
                  onChange={(e) => setSleep(e.target.value)}
                />
              </div>

              {/* Weight */}
              <div className="rounded-lg border border-line bg-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Scale className="w-4 h-4 text-amber" />
                  <span className="text-sm font-medium text-text">Weight (kg)</span>
                </div>
                <input
                  type="number"
                  step={0.1}
                  className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
                  placeholder="75.0"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </div>

              {/* Mood */}
              <div className="rounded-lg border border-line bg-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Smile className="w-4 h-4 text-success" />
                  <span className="text-sm font-medium text-text">Mood</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button
                      key={v}
                      onClick={() => setMood(v)}
                      className={[
                        "flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                        mood === v
                          ? "bg-cyan/20 text-cyan border border-cyan"
                          : "bg-bg-3 text-text-dim border border-line hover:text-text",
                      ].join(" ")}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {/* Soreness */}
              <div className="rounded-lg border border-line bg-bg p-4 md:col-span-2">
                <div className="flex items-center gap-2 mb-3">
                  <Frown className="w-4 h-4 text-danger" />
                  <span className="text-sm font-medium text-text">Soreness</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button
                      key={v}
                      onClick={() => setSoreness(v)}
                      className={[
                        "flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                        soreness === v
                          ? "bg-coral/20 text-coral border border-coral"
                          : "bg-bg-3 text-text-dim border border-line hover:text-text",
                      ].join(" ")}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5">
              <label className="text-xs text-text-mute font-mono uppercase block mb-1">Notes</label>
              <textarea
                className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan resize-none"
                rows={2}
                placeholder="Any observations from today..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-3 mt-4">
              <Button onClick={() => saveMut.mutate()} disabled={isSaving}>
                {isSaving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                {!isSaving && !!log && <Pencil className="w-4 h-4 mr-2" />}
                {isSaving ? "Saving…" : saveMut.isSuccess ? "Updated!" : !!log ? "Update Log" : "Save Log"}
              </Button>
              {saveMut.isSuccess && <span className="text-sm text-success">Entry saved.</span>}
              {saveMut.isError && <span className="text-sm text-danger">Failed to save.</span>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
