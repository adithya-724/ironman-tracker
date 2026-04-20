import {
  Waves,
  Bike,
  Footprints,
  Dumbbell,
  Timer,
  TrendingUp,
  Flame,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RingGauge } from "@/components/RingGauge";

const disciplines = [
  { name: "Swim", color: "#00d4ff", icon: Waves, current: 400, target: 1900, unit: "m" },
  { name: "Bike", color: "#ffb020", icon: Bike, current: 0, target: 90, unit: "km" },
  { name: "Run", color: "#ff6b5a", icon: Footprints, current: 10, target: 21.1, unit: "km" },
];

const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const weekStatus = [true, true, false, false, false, false, false];

export function Today({ onViewWorkout }: { onViewWorkout: () => void }) {
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Hero header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-text-mute text-sm font-mono mb-1">IRONMAN 70.3 GOA · 203 DAYS OUT</p>
          <h1 className="font-heading text-4xl font-bold text-text">Today</h1>
          <p className="text-text-dim mt-1">Week 1 · Foundation Phase · Monday</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-bold text-cyan">6:30</p>
          <p className="text-text-mute text-xs font-mono">TARGET RACE TIME</p>
        </div>
      </div>

      {/* Discipline rings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {disciplines.map((d) => (
          <div
            key={d.name}
            className="rounded-xl border border-line bg-bg-2 p-5 flex items-center gap-5"
          >
            <RingGauge
              value={d.current}
              max={d.target}
              size={96}
              stroke={8}
              color={d.color}
              label={`${d.current}${d.unit}`}
              sublabel={`/ ${d.target}${d.unit}`}
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <d.icon className="w-4 h-4" style={{ color: d.color }} />
                <span className="font-heading font-semibold text-text">{d.name}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-bg-3 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min((d.current / d.target) * 100, 100)}%`,
                    backgroundColor: d.color,
                  }}
                />
              </div>
              <p className="text-xs text-text-mute mt-2 font-mono">
                {Math.round((d.current / d.target) * 100)}% of race target
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Session + stats grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's session */}
        <div className="lg:col-span-2 rounded-xl border border-line bg-bg-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading font-semibold text-text text-lg">Scheduled Session</h2>
            <span className="px-2 py-1 rounded-md bg-cyan/10 text-cyan text-xs font-mono font-semibold">
              UPCOMING
            </span>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-bg-3 border border-line flex items-center justify-center">
              <Dumbbell className="w-6 h-6 text-cyan" />
            </div>
            <div className="flex-1">
              <h3 className="font-heading font-semibold text-text text-xl">
                Full Body — Squats, Deadlift, Push/Pull, Core
              </h3>
              <p className="text-text-dim text-sm mt-1">
                Gym Day A. Focus on form. 4×6-8 reps on compound lifts. Finish with 3×60s plank.
              </p>

              <div className="flex flex-wrap gap-4 mt-4">
                <Metric icon={Timer} label="Duration" value="60 min" />
                <Metric icon={TrendingUp} label="RPE Target" value="6-7" />
                <Metric icon={Flame} label="Focus" value="Strength base" />
              </div>

              <div className="flex gap-2 mt-5">
                <Button onClick={onViewWorkout}>View Details</Button>
                <Button variant="secondary">Log Session</Button>
                <Button variant="ghost" size="sm">
                  Reschedule
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Week strip + stats */}
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-bg-2 p-5">
            <h3 className="font-heading font-semibold text-text mb-4">This Week</h3>
            <div className="flex justify-between">
              {weekDays.map((day, i) => (
                <div key={day} className="flex flex-col items-center gap-2">
                  <span className="text-[10px] font-mono text-text-mute uppercase">{day}</span>
                  {weekStatus[i] ? (
                    <CheckCircle2 className="w-5 h-5 text-success" />
                  ) : (
                    <Circle className="w-5 h-5 text-line" />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-line">
              <div className="flex justify-between text-sm">
                <span className="text-text-dim">Volume</span>
                <span className="font-mono text-text">2h 15m / 7h</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-bg-3 mt-2 overflow-hidden">
                <div
                  className="h-full rounded-full bg-cyan"
                  style={{ width: "32%" }}
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-bg-2 p-5">
            <h3 className="font-heading font-semibold text-text mb-3">Quick Stats</h3>
            <div className="space-y-3">
              <StatRow label="7-day load" value="245 TSS" trend="+12%" />
              <StatRow label="CTL (fitness)" value="32" trend="+3" />
              <StatRow label="ATL (fatigue)" value="48" trend="-5" />
              <StatRow label="Sleep avg" value="7.2h" trend="+0.3h" />
            </div>
          </div>
        </div>
      </div>

      {/* Coach card */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-cyan/20 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-cyan" />
          </div>
          <h3 className="font-heading font-semibold text-text">Coach Note</h3>
        </div>
        <p className="text-text-dim text-sm leading-relaxed italic">
          “Week 1 is about showing up, not showing off. Hit the gym with discipline, keep every
          rep controlled, and remember: 80% of your training this block is Zone 2. Slow down to
          go fast.”
        </p>
      </div>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="w-4 h-4 text-text-mute" />
      <div>
        <p className="text-[10px] text-text-mute font-mono uppercase">{label}</p>
        <p className="text-sm font-mono font-semibold text-text">{value}</p>
      </div>
    </div>
  );
}

function StatRow({
  label,
  value,
  trend,
}: {
  label: string;
  value: string;
  trend: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-text-dim">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono text-sm font-semibold text-text">{value}</span>
        <span className="text-xs font-mono text-success">{trend}</span>
      </div>
    </div>
  );
}
