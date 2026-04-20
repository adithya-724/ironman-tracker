import { useState, useEffect } from "react";
import type { WizardData } from "@/components/Wizard";

export function Step4Constraints({
  data,
  update,
}: {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
}) {
  const [hours, setHours] = useState(data.constraints?.hoursPerWeek ?? "7");
  const [restDay, setRestDay] = useState(data.constraints?.restDay ?? "Sunday");
  const [access, setAccess] = useState(data.constraints?.access ?? "");
  const [injuries, setInjuries] = useState(data.constraints?.injuries ?? "");

  useEffect(() => {
    update({
      constraints: { hoursPerWeek: hours, restDay, access, injuries },
    });
  }, [hours, restDay, access, injuries]);

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-bold text-text">Constraints</h2>
      <p className="text-sm text-text-dim">
        We build the plan around your life, not the other way around.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-text-mute font-mono uppercase block mb-1">
            Hours per week
          </label>
          <input
            type="number"
            min={3}
            max={20}
            className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs text-text-mute font-mono uppercase block mb-1">
            Preferred rest day
          </label>
          <select
            className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
            value={restDay}
            onChange={(e) => setRestDay(e.target.value)}
          >
            {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
              (d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      <div>
        <label className="text-xs text-text-mute font-mono uppercase block mb-1">
          Access (pool, gym, bike, etc.)
        </label>
        <textarea
          className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan resize-none"
          rows={2}
          placeholder="e.g. Pool 3x/week, road bike, apartment gym"
          value={access}
          onChange={(e) => setAccess(e.target.value)}
        />
      </div>

      <div>
        <label className="text-xs text-text-mute font-mono uppercase block mb-1">
          Injuries or limitations
        </label>
        <textarea
          className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan resize-none"
          rows={2}
          placeholder="e.g. Mild knee pain when squatting heavy"
          value={injuries}
          onChange={(e) => setInjuries(e.target.value)}
        />
      </div>
    </div>
  );
}
