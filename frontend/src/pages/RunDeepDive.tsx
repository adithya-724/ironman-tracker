import {
  Timer,
  Route,
  Footprints,
  Heart,
  Zap,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

const paceData = [
  { week: "W1", pace: 6.5, type: "Easy" },
  { week: "W2", pace: 6.3, type: "Easy" },
  { week: "W3", pace: 6.4, type: "Easy" },
  { week: "W4", pace: 6.2, type: "Easy" },
  { week: "W5", pace: 5.8, type: "Interval" },
  { week: "W6", pace: 6.1, type: "Easy" },
  { week: "W7", pace: 5.9, type: "Tempo" },
  { week: "W8", pace: 5.7, type: "Interval" },
];

const volumeData = [
  { week: "W1", distance: 10, time: 65 },
  { week: "W2", distance: 12, time: 78 },
  { week: "W3", distance: 14, time: 88 },
  { week: "W4", distance: 16, time: 100 },
  { week: "W5", distance: 18, time: 108 },
  { week: "W6", distance: 12, time: 72 },
  { week: "W7", distance: 20, time: 120 },
  { week: "W8", distance: 22, time: 130 },
];

const bests = [
  { label: "5K PB", value: "28:42", date: "Mar 2026", icon: Timer },
  { label: "10K PB", value: "65:00", date: "Current", icon: Route },
  { label: "Longest", value: "12.0 km", date: "Last week", icon: Footprints },
  { label: "Max HR", value: "186 bpm", date: "Interval session", icon: Heart },
];

const sessionsByType = [
  { type: "Zone 2", count: 18, color: "#00d4ff" },
  { type: "Intervals", count: 6, color: "#ffb020" },
  { type: "Tempo", count: 4, color: "#ff6b5a" },
  { type: "Long Run", count: 8, color: "#3cd88a" },
];

export function RunDeepDive() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Footprints className="w-5 h-5 text-coral" />
            <span className="text-coral text-xs font-mono font-semibold uppercase">Discipline</span>
          </div>
          <h1 className="font-heading text-4xl font-bold text-text">Run</h1>
          <p className="text-text-dim mt-1">Deep-dive analytics · Last 8 weeks</p>
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-bold text-coral">21.1 km</p>
          <p className="text-text-mute text-xs font-mono">RACE TARGET</p>
        </div>
      </div>

      {/* Bests row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {bests.map((b) => (
          <div key={b.label} className="rounded-xl border border-line bg-bg-2 p-4">
            <div className="flex items-center gap-2 mb-2">
              <b.icon className="w-4 h-4 text-coral" />
              <span className="text-xs text-text-mute font-mono uppercase">{b.label}</span>
            </div>
            <p className="font-mono text-xl font-bold text-text">{b.value}</p>
            <p className="text-[10px] text-text-mute font-mono mt-1">{b.date}</p>
          </div>
        ))}
      </div>

      {/* Pace trend */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading font-semibold text-text">Pace Trend</h3>
          <span className="text-xs text-text-mute font-mono">MIN/KM · LOWER IS BETTER</span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={paceData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="paceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff6b5a" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ff6b5a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2942" vertical={false} />
              <XAxis dataKey="week" stroke="#5a6380" tick={{ fontSize: 12, fontFamily: "JetBrains Mono" }} />
              <YAxis
                domain={[5, 7]}
                stroke="#5a6380"
                tick={{ fontSize: 12, fontFamily: "JetBrains Mono" }}
                tickFormatter={(v) => `${v}:00`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f1524",
                  border: "1px solid #1f2942",
                  borderRadius: "8px",
                  fontFamily: "JetBrains Mono",
                  fontSize: "12px",
                  color: "#e6eaf5",
                }}
                formatter={(value: number) => [`${value}:00 /km`, "Avg Pace"]}
              />
              <Area
                type="monotone"
                dataKey="pace"
                stroke="#ff6b5a"
                strokeWidth={2}
                fill="url(#paceGrad)"
                dot={{ r: 4, fill: "#ff6b5a", stroke: "#0a0e1a", strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Volume + distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-line bg-bg-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-text">Weekly Volume</h3>
            <span className="text-xs text-text-mute font-mono">KM PER WEEK</span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={volumeData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2942" vertical={false} />
                <XAxis dataKey="week" stroke="#5a6380" tick={{ fontSize: 12, fontFamily: "JetBrains Mono" }} />
                <YAxis stroke="#5a6380" tick={{ fontSize: 12, fontFamily: "JetBrains Mono" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f1524",
                    border: "1px solid #1f2942",
                    borderRadius: "8px",
                    fontFamily: "JetBrains Mono",
                    fontSize: "12px",
                    color: "#e6eaf5",
                  }}
                  formatter={(value: number, name: string) => [
                    name === "distance" ? `${value} km` : `${value} min`,
                    name === "distance" ? "Distance" : "Time",
                  ]}
                />
                <Bar dataKey="distance" fill="#ff6b5a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <h3 className="font-heading font-semibold text-text mb-4">Session Types</h3>
          <div className="space-y-3">
            {sessionsByType.map((s) => (
              <div key={s.type} className="flex items-center gap-3">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-sm text-text-dim flex-1">{s.type}</span>
                <span className="text-sm font-mono text-text">{s.count}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 pt-4 border-t border-line">
            <h4 className="text-xs text-text-mute font-mono uppercase mb-3">Target Gap</h4>
            <div className="flex items-center gap-4">
              <svg width="80" height="80" className="shrink-0 -rotate-90">
                <circle cx="40" cy="40" r="32" fill="none" stroke="#1f2942" strokeWidth="8" />
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="#ff6b5a"
                  strokeWidth="8"
                  strokeDasharray={`${(10 / 21.1) * 201} ${201 - (10 / 21.1) * 201}`}
                  strokeLinecap="round"
                />
              </svg>
              <div>
                <p className="font-mono text-2xl font-bold text-text">47%</p>
                <p className="text-xs text-text-mute font-mono">OF RACE DISTANCE</p>
                <p className="text-xs text-coral font-mono mt-1">+11.2 km to go</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Insights */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center gap-3 mb-3">
          <Zap className="w-5 h-5 text-coral" />
          <h3 className="font-heading font-semibold text-text">Insights</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InsightCard
            title="Pace consistency"
            body="Your easy-run pace has stabilized around 6:20/km. That's perfect for Zone 2 base building. Keep it there for 4 more weeks before introducing tempo."
            trend="good"
          />
          <InsightCard
            title="Volume ramp"
            body="You're increasing ~10% week-on-week, which is the safe limit. Week 6 is a recovery week — expect a drop to ~12km. Do not override this."
            trend="neutral"
          />
        </div>
      </div>
    </div>
  );
}

function InsightCard({
  title,
  body,
  trend,
}: {
  title: string;
  body: string;
  trend: "good" | "neutral" | "bad";
}) {
  const color = trend === "good" ? "text-success" : trend === "bad" ? "text-danger" : "text-amber";
  return (
    <div className="rounded-lg border border-line bg-bg p-4">
      <h4 className={`font-heading font-semibold text-sm mb-1 ${color}`}>{title}</h4>
      <p className="text-sm text-text-dim leading-relaxed">{body}</p>
    </div>
  );
}
