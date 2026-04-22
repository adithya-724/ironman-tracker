import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Flame,
  Moon,
  Scale,
  Smile,
  Frown,
  Loader2,
  CheckCircle2,
  Cloud,
} from "lucide-react";
import { api } from "@/api/client";

type SaveStatus = "idle" | "saving" | "saved" | "error";

export function HabitsTracker() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });

  const logQ = useQuery({
    queryKey: ["habits", date],
    queryFn: () => api.listHabits({ from_date: date, to_date: date }),
  });

  const log = logQ.data?.[0];

  const [smokeFree, setSmokeFree] = useState<boolean | null>(null);
  const [sleep, setSleep] = useState("");
  const [weight, setWeight] = useState("");
  const [mood, setMood] = useState<number | null>(null);
  const [soreness, setSoreness] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Track whether the current form state has been loaded from the server
  const initializedRef = useRef(false);

  useEffect(() => {
    initializedRef.current = false;
    if (logQ.data !== undefined) {
      const l = logQ.data[0];
      setSmokeFree(l?.smoke_free ?? null);
      setSleep(l?.sleep_hours?.toString() ?? "");
      setWeight(l?.weight_kg?.toString() ?? "");
      setMood(l?.mood ?? null);
      setSoreness(l?.soreness ?? null);
      setNotes(l?.notes ?? "");
      // Mark as initialized after the state settles
      setTimeout(() => { initializedRef.current = true; }, 0);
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
    onMutate: () => setSaveStatus("saving"),
    onSuccess: () => {
      setSaveStatus("saved");
      queryClient.invalidateQueries({ queryKey: ["habits"] });
      setTimeout(() => setSaveStatus("idle"), 2000);
    },
    onError: () => setSaveStatus("error"),
  });

  const scheduleAutoSave = () => {
    if (!initializedRef.current) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => saveMut.mutate(), 800);
  };

  const saveImmediately = () => {
    if (!initializedRef.current) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    saveMut.mutate();
  };

  // Trigger auto-save when text fields change
  useEffect(() => { scheduleAutoSave(); }, [sleep, weight, notes]);

  // Save immediately when button fields change
  useEffect(() => { saveImmediately(); }, [smokeFree, mood, soreness]);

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
            {saveStatus === "saving" && (
              <span className="flex items-center gap-1 text-xs text-text-mute font-mono">
                <Loader2 className="w-3 h-3 animate-spin" /> SAVING
              </span>
            )}
            {saveStatus === "saved" && (
              <span className="flex items-center gap-1 text-xs text-success font-mono">
                <CheckCircle2 className="w-3.5 h-3.5" /> SAVED
              </span>
            )}
            {saveStatus === "error" && (
              <span className="text-xs text-danger font-mono">SAVE FAILED</span>
            )}
            {saveStatus === "idle" && !!log && (
              <span className="flex items-center gap-1 text-xs text-text-mute font-mono">
                <Cloud className="w-3.5 h-3.5" /> LOGGED
              </span>
            )}
          </div>
          <input
            type="date"
            className="bg-bg-3 border border-line rounded-lg px-3 py-1.5 text-sm text-text focus:outline-none focus:border-cyan"
            value={date}
            onChange={(e) => {
              initializedRef.current = false;
              setDate(e.target.value);
              setSaveStatus("idle");
            }}
          />
        </div>

        {logQ.isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 text-cyan animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Smoke free */}
            <div className="rounded-lg border border-line bg-bg p-4">
              <div className="flex items-center gap-2 mb-3">
                <Flame className="w-4 h-4 text-coral" />
                <span className="text-sm font-medium text-text">Smoke-free</span>
              </div>
              <div className="flex gap-2">
                {([true, false] as const).map((v) => (
                  <button
                    key={String(v)}
                    onClick={() => setSmokeFree(v)}
                    className={[
                      "flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                      smokeFree === v
                        ? v ? "bg-success/20 text-success border border-success" : "bg-danger/20 text-danger border border-danger"
                        : "bg-bg-3 text-text-dim border border-line hover:text-text",
                    ].join(" ")}
                  >
                    {v ? "Yes" : "No"}
                  </button>
                ))}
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
                step={0.5}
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

            {/* Notes */}
            <div className="md:col-span-2">
              <label className="text-xs text-text-mute font-mono uppercase block mb-1">Notes</label>
              <textarea
                className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan resize-none"
                rows={2}
                placeholder="Any observations from today..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
