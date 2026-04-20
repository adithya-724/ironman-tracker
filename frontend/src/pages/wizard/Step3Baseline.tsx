import { useState, useEffect } from "react";
import type { WizardData } from "@/components/Wizard";

export function Step3Baseline({
  data,
  update,
}: {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
}) {
  const disciplines = data.disciplines ?? [];
  const [baseline, setBaseline] = useState<Record<string, string>>(
    data.baseline ?? {}
  );

  useEffect(() => {
    update({ baseline });
  }, [baseline]);

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-bold text-text">Fitness Baseline</h2>
      <p className="text-sm text-text-dim">
        Be honest — this shapes your plan. Free-text is fine; we use it for context.
      </p>

      <div className="space-y-4">
        {disciplines.map((d) => (
          <div key={d.name}>
            <label className="text-xs text-text-mute font-mono uppercase block mb-1">
              {d.name}
            </label>
            <textarea
              className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan resize-none"
              rows={2}
              placeholder={`e.g. Current ${d.name.toLowerCase()} capability...`}
              value={baseline[d.name] ?? ""}
              onChange={(e) =>
                setBaseline({ ...baseline, [d.name]: e.target.value })
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}
