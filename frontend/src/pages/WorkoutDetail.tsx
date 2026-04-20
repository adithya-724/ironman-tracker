import {
  ArrowLeft,
  Timer,
  Heart,
  Gauge,
  Flame,
  MapPin,
  Droplets,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export function WorkoutDetail({ onBack }: { onBack: () => void }) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <span className="text-text-mute text-sm font-mono">Tue, 22 Apr · Week 1</span>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-0.5 rounded bg-cyan/10 text-cyan text-xs font-mono font-semibold">
              SWIM
            </span>
            <span className="text-text-mute text-xs font-mono">TECHNIQUE / DRILLS</span>
          </div>
          <h1 className="font-heading text-3xl font-bold text-text">
            Technique & Drills — 35 min
          </h1>
          <p className="text-text-dim mt-2 max-w-2xl">
            Focus on catch and pull. 200m warm-up, then 4×50m drill/swim by 25.
            Main set: 6×100m free, R :20. Cool-down 100m easy.
          </p>
        </div>
        <div className="text-right hidden md:block">
          <p className="font-mono text-3xl font-bold text-cyan">1,200m</p>
          <p className="text-text-mute text-xs font-mono">PLANNED DISTANCE</p>
        </div>
      </div>

      {/* Planned vs Actual */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <DetailCard icon={Timer} label="Duration" planned="35 min" actual="38 min" delta="+3" />
        <DetailCard icon={Droplets} label="Distance" planned="1,200m" actual="1,200m" delta="0" />
        <DetailCard icon={Heart} label="Avg HR" planned="—" actual="142 bpm" delta="—" />
        <DetailCard icon={Gauge} label="RPE" planned="5" actual="6" delta="+1" />
      </div>

      {/* Splits table */}
      <div className="rounded-xl border border-line bg-bg-2 overflow-hidden">
        <div className="px-5 py-3 border-b border-line flex items-center justify-between">
          <h3 className="font-heading font-semibold text-text">Splits</h3>
          <span className="text-xs text-text-mute font-mono">AUTOMATIC FROM WATCH</span>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-text-mute text-xs font-mono uppercase">
              <th className="text-left px-5 py-2">Split</th>
              <th className="text-left px-5 py-2">Distance</th>
              <th className="text-left px-5 py-2">Time</th>
              <th className="text-left px-5 py-2">Pace /100m</th>
              <th className="text-left px-5 py-2">Avg HR</th>
            </tr>
          </thead>
          <tbody className="text-text">
            <tr className="border-b border-line/50">
              <td className="px-5 py-2.5 font-mono">1</td>
              <td className="px-5 py-2.5 font-mono">200m</td>
              <td className="px-5 py-2.5 font-mono">4:12</td>
              <td className="px-5 py-2.5 font-mono text-text-dim">—</td>
              <td className="px-5 py-2.5 font-mono">118</td>
            </tr>
            <tr className="border-b border-line/50">
              <td className="px-5 py-2.5 font-mono">2</td>
              <td className="px-5 py-2.5 font-mono">100m</td>
              <td className="px-5 py-2.5 font-mono">2:05</td>
              <td className="px-5 py-2.5 font-mono text-text-dim">—</td>
              <td className="px-5 py-2.5 font-mono">132</td>
            </tr>
            <tr className="border-b border-line/50">
              <td className="px-5 py-2.5 font-mono">3</td>
              <td className="px-5 py-2.5 font-mono">100m</td>
              <td className="px-5 py-2.5 font-mono">2:08</td>
              <td className="px-5 py-2.5 font-mono text-text-dim">—</td>
              <td className="px-5 py-2.5 font-mono">138</td>
            </tr>
            <tr className="border-b border-line/50">
              <td className="px-5 py-2.5 font-mono">4</td>
              <td className="px-5 py-2.5 font-mono">600m</td>
              <td className="px-5 py-2.5 font-mono">12:45</td>
              <td className="px-5 py-2.5 font-mono text-cyan">2:08 /100m</td>
              <td className="px-5 py-2.5 font-mono">148</td>
            </tr>
            <tr>
              <td className="px-5 py-2.5 font-mono">5</td>
              <td className="px-5 py-2.5 font-mono">200m</td>
              <td className="px-5 py-2.5 font-mono">4:30</td>
              <td className="px-5 py-2.5 font-mono text-text-dim">—</td>
              <td className="px-5 py-2.5 font-mono">125</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* HR zone distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <h3 className="font-heading font-semibold text-text mb-4">Heart Rate Zones</h3>
          <div className="space-y-3">
            <ZoneBar label="Z1 Recovery" pct={15} color="#5a6380" />
            <ZoneBar label="Z2 Aerobic" pct={55} color="#00d4ff" />
            <ZoneBar label="Z3 Tempo" pct={22} color="#ffb020" />
            <ZoneBar label="Z4 Threshold" pct={8} color="#ff6b5a" />
          </div>
        </div>

        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <h3 className="font-heading font-semibold text-text mb-4">Conditions</h3>
          <div className="grid grid-cols-2 gap-4">
            <Condition icon={Sun} label="Weather" value="32°C / Sunny" />
            <Condition icon={Droplets} label="Pool" value="27°C" />
            <Condition icon={MapPin} label="Location" value="Local Pool" />
            <Condition icon={Flame} label="Calories" value="~340 kcal" />
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <h3 className="font-heading font-semibold text-text mb-2">Notes</h3>
        <textarea
          className="w-full bg-bg-3 border border-line rounded-lg p-3 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan resize-none"
          rows={3}
          placeholder="Add post-session notes..."
          defaultValue="Felt smooth after the first 200m. Focused on high elbow catch. Need to work on bilateral breathing."
        />
      </div>
    </div>
  );
}

function DetailCard({
  icon: Icon,
  label,
  planned,
  actual,
  delta,
}: {
  icon: React.ElementType;
  label: string;
  planned: string;
  actual: string;
  delta: string;
}) {
  const isBad = delta.startsWith("+") && label !== "Distance";
  return (
    <div className="rounded-xl border border-line bg-bg-2 p-4">
      <div className="flex items-center gap-2 mb-3">
        <Icon className="w-4 h-4 text-text-mute" />
        <span className="text-xs text-text-mute font-mono uppercase">{label}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-xl font-bold text-text">{actual}</span>
        <span
          className={[
            "text-xs font-mono",
            delta === "0" || delta === "—" ? "text-text-mute" : isBad ? "text-danger" : "text-success",
          ].join(" ")}
        >
          {delta !== "—" && delta !== "0" ? `${delta} vs plan` : delta === "0" ? "on plan" : "—"}
        </span>
      </div>
      <p className="text-xs text-text-mute mt-1">Planned: {planned}</p>
    </div>
  );
}

function ZoneBar({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-text-dim w-24 shrink-0">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-bg-3 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs font-mono text-text w-8 text-right">{pct}%</span>
    </div>
  );
}

function Condition({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg bg-bg-3 border border-line flex items-center justify-center">
        <Icon className="w-4 h-4 text-text-dim" />
      </div>
      <div>
        <p className="text-[10px] text-text-mute font-mono uppercase">{label}</p>
        <p className="text-sm font-mono text-text">{value}</p>
      </div>
    </div>
  );
}
