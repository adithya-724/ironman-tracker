import { useState, useEffect } from "react";
import type { WizardData } from "@/components/Wizard";

const presets = [
  { id: "ironman_70.3", name: "Ironman 70.3", disciplines: ["Swim", "Bike", "Run"] },
  { id: "ironman_full", name: "Ironman Full", disciplines: ["Swim", "Bike", "Run"] },
  { id: "marathon", name: "Marathon", disciplines: ["Run"] },
  { id: "half_marathon", name: "Half Marathon", disciplines: ["Run"] },
  { id: "hyrox", name: "Hyrox", disciplines: ["Run", "Sled Push", "Burpees"] },
  { id: "sprint_tri", name: "Sprint Triathlon", disciplines: ["Swim", "Bike", "Run"] },
  { id: "mtb", name: "MTB Race", disciplines: ["Bike"] },
  { id: "custom", name: "Custom", disciplines: [] },
];

export function Step1Event({
  data,
  update,
}: {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
}) {
  const [athleteName, setAthleteName] = useState(data.athleteName ?? "");
  const [preset, setPreset] = useState(data.event?.preset ?? "");
  const [name, setName] = useState(data.event?.name ?? "");
  const [date, setDate] = useState(data.event?.date ?? "");
  const [location, setLocation] = useState(data.event?.location ?? "");

  useEffect(() => {
    const p = presets.find((x) => x.id === preset);
    update({
      athleteName,
      event: { preset, name: name || p?.name || "", date, location },
    });
  }, [athleteName, preset, name, date, location]);

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-bold text-text">Choose your event</h2>

      <div>
        <label className="text-xs text-text-mute font-mono uppercase block mb-1">Your name</label>
        <input
          className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
          value={athleteName}
          onChange={(e) => setAthleteName(e.target.value)}
          placeholder="e.g. Adithya"
        />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {presets.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setPreset(p.id);
              if (!name) setName(p.name);
            }}
            className={[
              "rounded-lg border p-3 text-left transition-colors cursor-pointer",
              preset === p.id
                ? "border-cyan bg-cyan/10 text-cyan"
                : "border-line bg-bg text-text-dim hover:border-text-dim",
            ].join(" ")}
          >
            <p className="font-heading font-semibold text-sm">{p.name}</p>
            <p className="text-[10px] text-text-mute font-mono mt-1">
              {p.disciplines.join(" · ") || "Custom"}
            </p>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-text-mute font-mono uppercase block mb-1">Event name</label>
          <input
            className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. IRONMAN 70.3 Goa"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-text-mute font-mono uppercase block mb-1">Race date</label>
            <input
              type="date"
              className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-text-mute font-mono uppercase block mb-1">Location</label>
            <input
              className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Goa, India"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
