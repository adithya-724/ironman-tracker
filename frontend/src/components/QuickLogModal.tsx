import { useState } from "react";
import { X, Timer, Heart, Gauge, Route, Footprints, Waves, Bike, Plus, Trash2, Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/api/client";
import type { Discipline } from "@/api/schema";

interface ExerciseRow {
  name: string;
  sets: string;
  reps: string;
  weight_kg: string;
}

const emptyExercise = (): ExerciseRow => ({ name: "", sets: "", reps: "", weight_kg: "" });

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
  const [exercises, setExercises] = useState<ExerciseRow[]>([emptyExercise()]);
  const [saving, setSaving] = useState(false);

  const selectedDisc = disciplines.find((d) => d.id === disciplineId);
  const isGym = selectedDisc?.name?.toLowerCase() === "gym";

  const updateExercise = (i: number, field: keyof ExerciseRow, val: string) => {
    setExercises((prev) => prev.map((ex, idx) => idx === i ? { ...ex, [field]: val } : ex));
  };

  const addExercise = () => setExercises((prev) => [...prev, emptyExercise()]);

  const removeExercise = (i: number) =>
    setExercises((prev) => prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev);

  const save = async () => {
    if (!disciplineId || !durationMin) return;
    setSaving(true);
    try {
      const exercisesJson = isGym
        ? JSON.stringify(
            exercises
              .filter((e) => e.name.trim())
              .map((e) => ({
                name: e.name.trim(),
                sets: e.sets ? parseInt(e.sets) : null,
                reps: e.reps ? parseInt(e.reps) : null,
                weight_kg: e.weight_kg ? parseFloat(e.weight_kg) : null,
              }))
          )
        : null;

      await api.createActivity({
        discipline_id: disciplineId,
        duration_sec: parseInt(durationMin) * 60,
        distance_m: distance ? parseFloat(distance) : null,
        avg_hr: avgHr ? parseInt(avgHr) : null,
        rpe: rpe ? parseInt(rpe) : null,
        notes: notes || null,
        source: "manual",
        exercises: exercisesJson,
      });
      onSaved();
      onClose();
    } catch {
      alert("Failed to save activity");
    } finally {
      setSaving(false);
    }
  };

  const disciplineIcon = (name: string) => {
    if (name.toLowerCase().includes("swim")) return <Waves className="w-4 h-4" />;
    if (name.toLowerCase().includes("bike")) return <Bike className="w-4 h-4" />;
    if (name.toLowerCase().includes("run")) return <Footprints className="w-4 h-4" />;
    return <Dumbbell className="w-4 h-4" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-xl border border-line bg-bg-2 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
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
            {!isGym && (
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
            )}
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

          {/* Gym exercise logger */}
          {isGym && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-text-mute font-mono uppercase flex items-center gap-1">
                  <Dumbbell className="w-3 h-3" /> Exercises
                </label>
                <button
                  onClick={addExercise}
                  className="flex items-center gap-1 text-xs text-cyan hover:text-cyan/80 font-mono cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
              <div className="space-y-2">
                {exercises.map((ex, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input
                      className="flex-1 min-w-0 bg-bg-3 border border-line rounded-lg px-2 py-1.5 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
                      placeholder="Exercise name"
                      value={ex.name}
                      onChange={(e) => updateExercise(i, "name", e.target.value)}
                    />
                    <input
                      type="number"
                      className="w-14 bg-bg-3 border border-line rounded-lg px-2 py-1.5 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
                      placeholder="Sets"
                      value={ex.sets}
                      onChange={(e) => updateExercise(i, "sets", e.target.value)}
                    />
                    <input
                      type="number"
                      className="w-14 bg-bg-3 border border-line rounded-lg px-2 py-1.5 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
                      placeholder="Reps"
                      value={ex.reps}
                      onChange={(e) => updateExercise(i, "reps", e.target.value)}
                    />
                    <input
                      type="number"
                      step="0.5"
                      className="w-16 bg-bg-3 border border-line rounded-lg px-2 py-1.5 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan"
                      placeholder="kg"
                      value={ex.weight_kg}
                      onChange={(e) => updateExercise(i, "weight_kg", e.target.value)}
                    />
                    <button
                      onClick={() => removeExercise(i)}
                      className="p-1 text-text-mute hover:text-red-400 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <p className="text-[10px] text-text-mute font-mono">Sets · Reps · kg (all optional)</p>
              </div>
            </div>
          )}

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
