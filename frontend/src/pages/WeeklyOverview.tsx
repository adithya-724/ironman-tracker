import {
  Waves,
  Bike,
  Footprints,
  Dumbbell,
  BedDouble,
  CheckCircle2,
  XCircle,
  Minus,
} from "lucide-react";

const days = [
  { day: "Mon", date: "21 Apr", status: "done", sessions: [{ type: "gym", title: "Full Body", done: true }] },
  { day: "Tue", date: "22 Apr", status: "today", sessions: [{ type: "swim", title: "Technique 35m", done: false }] },
  { day: "Wed", date: "23 Apr", status: "upcoming", sessions: [{ type: "run", title: "Easy Run 30m", done: false }] },
  { day: "Thu", date: "24 Apr", status: "upcoming", sessions: [{ type: "bike", title: "Z2 Bike 60m", done: false }] },
  { day: "Fri", date: "25 Apr", status: "upcoming", sessions: [{ type: "gym", title: "Upper + Core", done: false }] },
  { day: "Sat", date: "26 Apr", status: "upcoming", sessions: [{ type: "bike", title: "Brick 60+15", done: false }, { type: "run", title: "Transition Run", done: false }] },
  { day: "Sun", date: "27 Apr", status: "upcoming", sessions: [{ type: "rest", title: "Rest / Active Recovery", done: false }] },
];

const disciplineMeta: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  swim: { icon: Waves, color: "#00d4ff", label: "Swim" },
  bike: { icon: Bike, color: "#ffb020", label: "Bike" },
  run: { icon: Footprints, color: "#ff6b5a", label: "Run" },
  gym: { icon: Dumbbell, color: "#3cd88a", label: "Gym" },
  rest: { icon: BedDouble, color: "#5a6380", label: "Rest" },
};

export function WeeklyOverview({ onViewDay: _onViewDay }: { onViewDay: () => void }) {
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-text-mute text-sm font-mono mb-1">FOUNDATION PHASE</p>
          <h1 className="font-heading text-4xl font-bold text-text">Weekly Overview</h1>
          <p className="text-text-dim mt-1">Week 1 of 28 · Apr 21 – Apr 27</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-bold text-cyan">7h 00m</p>
          <p className="text-text-mute text-xs font-mono">PLANNED VOLUME</p>
        </div>
      </div>

      {/* Volume by discipline */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <VolumeCard label="Swim" value="1h 10m" color="#00d4ff" pct={17} />
        <VolumeCard label="Bike" value="2h 30m" color="#ffb020" pct={36} />
        <VolumeCard label="Run" value="1h 15m" color="#ff6b5a" pct={18} />
        <VolumeCard label="Gym" value="2h 00m" color="#3cd88a" pct={29} />
      </div>

      {/* Day grid */}
      <div className="rounded-xl border border-line bg-bg-2 overflow-hidden">
        <div className="px-5 py-3 border-b border-line flex items-center justify-between">
          <h3 className="font-heading font-semibold text-text">Schedule</h3>
          <span className="text-xs text-text-mute font-mono">1/7 COMPLETE</span>
        </div>
        <div className="divide-y divide-line">
          {days.map((d) => {
            const isToday = d.status === "today";
            return (
              <div
                key={d.day}
                className={[
                  "px-5 py-4 flex items-start gap-4 transition-colors",
                  isToday ? "bg-cyan/5" : "hover:bg-bg-3/30",
                ].join(" ")}
              >
                <div className="w-14 shrink-0 text-center">
                  <p className={["font-heading font-bold text-sm", isToday ? "text-cyan" : "text-text"].join(" ")}>
                    {d.day}
                  </p>
                  <p className="text-[10px] text-text-mute font-mono">{d.date}</p>
                </div>

                <div className="flex-1 space-y-2">
                  {d.sessions.map((s, i) => {
                    const meta = disciplineMeta[s.type] || disciplineMeta.rest;
                    const Icon = meta.icon;
                    return (
                      <div
                        key={i}
                        className="flex items-center gap-3 rounded-lg border border-line/60 bg-bg px-3 py-2.5"
                      >
                        <div
                          className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${meta.color}15` }}
                        >
                          <Icon className="w-4 h-4" style={{ color: meta.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-text truncate">{s.title}</p>
                          <p className="text-[10px] text-text-mute font-mono uppercase">{meta.label}</p>
                        </div>
                        {s.done ? (
                          <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                        ) : s.type === "rest" ? (
                          <Minus className="w-5 h-5 text-text-mute shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-line shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weekly summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <h3 className="font-heading font-semibold text-text mb-3">Load Trend</h3>
          <div className="flex items-end gap-1 h-24">
            {[35, 42, 38, 55, 48, 62, 30].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-sm bg-cyan/30 hover:bg-cyan transition-colors"
                style={{ height: `${(h / 70) * 100}%` }}
                title={`Day ${i + 1}: ${h} TSS`}
              />
            ))}
          </div>
          <div className="flex justify-between mt-2 text-[10px] text-text-mute font-mono">
            <span>Mon</span>
            <span>Sun</span>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <h3 className="font-heading font-semibold text-text mb-3">Coach Focus</h3>
          <p className="text-sm text-text-dim leading-relaxed">
            This week establishes your base. Keep every session conversational. If you can't
            talk during the run, you're going too hard. Gym sessions should leave you strong,
            not smashed.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <h3 className="font-heading font-semibold text-text mb-3">Compliance</h3>
          <div className="space-y-2">
            <ComplianceRow label="Swim" planned={3} done={0} color="#00d4ff" />
            <ComplianceRow label="Bike" planned={2} done={0} color="#ffb020" />
            <ComplianceRow label="Run" planned={2} done={0} color="#ff6b5a" />
            <ComplianceRow label="Gym" planned={2} done={1} color="#3cd88a" />
          </div>
        </div>
      </div>
    </div>
  );
}

function VolumeCard({
  label,
  value,
  color,
  pct,
}: {
  label: string;
  value: string;
  color: string;
  pct: number;
}) {
  return (
    <div className="rounded-xl border border-line bg-bg-2 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-text-mute font-mono uppercase">{label}</span>
        <span className="text-xs font-mono text-text">{pct}%</span>
      </div>
      <p className="font-mono text-xl font-bold text-text">{value}</p>
      <div className="w-full h-1.5 rounded-full bg-bg-3 mt-3 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function ComplianceRow({
  label,
  planned,
  done,
  color,
}: {
  label: string;
  planned: number;
  done: number;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <span className="text-sm text-text-dim flex-1">{label}</span>
      <span className="text-sm font-mono text-text">
        {done}/{planned}
      </span>
      <div className="w-16 h-1.5 rounded-full bg-bg-3 overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${(done / planned) * 100}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
