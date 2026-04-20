import { useState, useEffect } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { WizardData } from "@/components/Wizard";

const presetDisciplines: Record<string, Array<{ name: string; unit: string; target: string }>> = {
  "ironman_70.3": [
    { name: "Swim", unit: "m", target: "1900" },
    { name: "Bike", unit: "km", target: "90" },
    { name: "Run", unit: "km", target: "21.1" },
  ],
  "ironman_full": [
    { name: "Swim", unit: "m", target: "3800" },
    { name: "Bike", unit: "km", target: "180" },
    { name: "Run", unit: "km", target: "42.2" },
  ],
  marathon: [{ name: "Run", unit: "km", target: "42.2" }],
  "half_marathon": [{ name: "Run", unit: "km", target: "21.1" }],
  "sprint_tri": [
    { name: "Swim", unit: "m", target: "750" },
    { name: "Bike", unit: "km", target: "20" },
    { name: "Run", unit: "km", target: "5" },
  ],
  mtb: [{ name: "Bike", unit: "km", target: "50" }],
  hyrox: [
    { name: "Run", unit: "km", target: "1" },
    { name: "Sled Push", unit: "m", target: "50" },
    { name: "Burpees", unit: "reps", target: "100" },
  ],
  custom: [],
};

export function Step2Disciplines({
  data,
  update,
}: {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
}) {
  const preset = data.event?.preset ?? "custom";
  const defaults = presetDisciplines[preset] || [];

  const [rows, setRows] = useState<
    Array<{ name: string; unit: string; target: string; priority: boolean }>
  >(
    data.disciplines && data.disciplines.length > 0
      ? data.disciplines
      : defaults.map((d) => ({ ...d, priority: false }))
  );

  useEffect(() => {
    update({ disciplines: rows });
  }, [rows]);

  const setRow = (i: number, patch: Partial<(typeof rows)[0]>) => {
    const next = [...rows];
    next[i] = { ...next[i], ...patch };
    setRows(next);
  };

  const addRow = () => setRows([...rows, { name: "", unit: "m", target: "", priority: false }]);
  const removeRow = (i: number) => setRows(rows.filter((_, idx) => idx !== i));

  const priorityCount = rows.filter((r) => r.priority).length;

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-bold text-text">Disciplines</h2>
      <p className="text-sm text-text-dim">
        Auto-populated from your event preset. Edit targets or add custom disciplines. Mark up to 3
        as priority for dashboard rings.
      </p>

      <div className="space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              className="flex-1 bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
              placeholder="Name"
              value={row.name}
              onChange={(e) => setRow(i, { name: e.target.value })}
            />
            <select
              className="w-24 bg-bg-3 border border-line rounded-lg px-2 py-2 text-sm text-text focus:outline-none focus:border-cyan"
              value={row.unit}
              onChange={(e) => setRow(i, { unit: e.target.value })}
            >
              <option value="m">m</option>
              <option value="km">km</option>
              <option value="reps">reps</option>
              <option value="min">min</option>
            </select>
            <input
              className="w-24 bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
              placeholder="Target"
              value={row.target}
              onChange={(e) => setRow(i, { target: e.target.value })}
            />
            <button
              onClick={() => setRow(i, { priority: !row.priority })}
              disabled={!row.priority && priorityCount >= 3}
              className={[
                "px-2 py-2 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer",
                row.priority
                  ? "bg-cyan/20 text-cyan border border-cyan"
                  : "bg-bg-3 text-text-mute border border-line hover:text-text",
              ].join(" ")}
            >
              {row.priority ? "★" : "☆"}
            </button>
            <button
              onClick={() => removeRow(i)}
              className="p-2 rounded-lg text-text-dim hover:text-danger transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={addRow}
        className="flex items-center gap-2 text-sm text-cyan hover:brightness-110 transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Add discipline
      </button>
    </div>
  );
}
