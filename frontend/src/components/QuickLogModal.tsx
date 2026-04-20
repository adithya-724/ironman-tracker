import { useState } from "react";
import { X, Timer, Heart, Gauge, Route, Footprints, Waves, Bike } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/api/client";
import type { Discipline } from "@/api/schema";

export function QuickLogModal({
  disciplines,
  onClose,
  onSaved,
}: {
  disciplines: Discipline[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [disciplineId, setDisciplineId] = useState<number>(disciplines[0]?.id ?? 0);
  const [title, setTitle] = useState("");
  const [durationMin, setDurationMin] = useState("");
  const [distance, setDistance] = useState("");
  const [avgHr, setAvgHr] = useState("");
  const [rpe, setRpe] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!disciplineId || !durationMin) return;
    setSaving(true);
    try {
      await api.createActivity({
        discipline_id: disciplineId,
        duration_sec: parseInt(durationMin) * 60,
        distance_m: distance ? parseFloat(distance) : null,
        avg_hr: avgHr ? parseInt(avgHr) : null,
        rpe: rpe ? parseInt(rpe) : null,
        notes: notes || null,
        source: "manual",
      });
      onSaved();
      onClose();
    } catch (e) {
      alert("Failed to save activity");
    } finally {
      setSaving(false);
    }
  };

  const disciplineIcon = (name: string) => {
    if (name.toLowerCase().includes("swim")) return <Waves className="w-4 h-4" />;
    if (name.toLowerCase().includes("bike")) return <Bike className="w-4 h-4" />;
    if (name.toLowerCase().includes("run")) return <Footprints className="w-4 h-4" />;
    return <Route className="w-4 h-4" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-xl border border-line bg-bg-2 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-heading text-lg font-bold text-text">Log Session</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-text-dim hover:text-text hover:bg-bg-3 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs text-text-mute font-mono uppercase block mb-1">Discipline</label>
            <div className="flex flex-wrap gap-2">
              {disciplines.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setDisciplineId(d.id)}
                  className={[
                    "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer",
                    disciplineId === d.id
                      ? "bg-cyan/10 text-cyan border-cyan"
                      : "bg-bg-3 text-text-dim border-line hover:text-text",
                  ].join(" ")}
                >
                  {disciplineIcon(d.name)}
                  {d.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-text-mute font-mono uppercase block mb-1">Title</label>
            <input
              className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
              placeholder="e.g. Morning Run"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-text-mute font-mono uppercase block mb-1 flex items-center gap-1">
                <Timer className="w-3 h-3" /> Duration (min)
              </label>
              <input
                type="number"
                className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
                placeholder="60"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-text-mute font-mono uppercase block mb-1 flex items-center gap-1">
                <Route className="w-3 h-3" /> Distance
              </label>
              <input
                type="number"
                step="0.01"
                className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
                placeholder="m or km"
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-text-mute font-mono uppercase block mb-1 flex items-center gap-1">
                <Heart className="w-3 h-3" /> Avg HR
              </label>
              <input
                type="number"
                className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
                placeholder="142"
                value={avgHr}
                onChange={(e) => setAvgHr(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-text-mute font-mono uppercase block mb-1 flex items-center gap-1">
                <Gauge className="w-3 h-3" /> RPE (1-10)
              </label>
              <input
                type="number"
                min={1}
                max={10}
                className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
                placeholder="6"
                value={rpe}
                onChange={(e) => setRpe(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-text-mute font-mono uppercase block mb-1">Notes</label>
            <textarea
              className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan resize-none"
              rows={2}
              placeholder="How did it feel?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving || !disciplineId || !durationMin}>
            {saving ? "Saving…" : "Save Activity"}
          </Button>
        </div>
      </div>
    </div>
  );
}
