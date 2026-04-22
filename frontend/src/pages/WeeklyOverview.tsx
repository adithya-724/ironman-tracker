import {
  Waves,
  Bike,
  Footprints,
  Dumbbell,
  BedDouble,
  CheckCircle2,
  XCircle,
  Minus,
  Loader2,
  Sparkles,
  LayoutTemplate,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { formatLocalDate } from "@/lib/utils";

const disciplineMeta: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  swim: { icon: Waves, color: "#00d4ff", label: "Swim" },
  bike: { icon: Bike, color: "#ffb020", label: "Bike" },
  run: { icon: Footprints, color: "#ff6b5a", label: "Run" },
  gym: { icon: Dumbbell, color: "#3cd88a", label: "Gym" },
  rest: { icon: BedDouble, color: "#5a6380", label: "Rest" },
};

function isoDate(d: Date) {
  return formatLocalDate(d);
}

function weekBounds(date = new Date()) {
  const day = date.getDay(); // 0 = Sun, 1 = Mon
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(date);
  mon.setDate(date.getDate() + diffToMon);
  mon.setHours(0, 0, 0, 0);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  return { mon, sun };
}

function fmtDate(d: Date) {
  return `${d.getDate()} ${d.toLocaleDateString("en-US", { month: "short" })}`;
}

function dayName(i: number) {
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i];
}

function guessSessionType(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("swim")) return "swim";
  if (t.includes("bike") || t.includes("cycle")) return "bike";
  if (t.includes("run")) return "run";
  if (t.includes("gym") || t.includes("strength") || t.includes("body")) return "gym";
  if (t.includes("rest")) return "rest";
  return "run";
}

export function WeeklyOverview({
  onViewDay: _onViewDay,
  onViewWorkout,
}: {
  onViewDay: () => void;
  onViewWorkout: (sessionId: number) => void;
}) {
  const { mon, sun } = weekBounds();
  const from = isoDate(mon);
  const to = isoDate(sun);

  const planQ = useQuery({
    queryKey: ["plan", "active"],
    queryFn: api.getActivePlan,
  });

  const weeksQ = useQuery({
    queryKey: ["plan", planQ.data?.id, "weeks"],
    queryFn: () => api.listPlanWeeks(planQ.data!.id),
    enabled: !!planQ.data?.id,
  });

  const sessionsQ = useQuery({
    queryKey: ["sessions", "week", from, to],
    queryFn: () => api.listSessions({ from_date: from, to_date: to }),
  });

  const activitiesQ = useQuery({
    queryKey: ["activities", "week", from, to],
    queryFn: () => api.listActivities({ from_date: from, to_date: to }),
  });

  const plan = planQ.data;
  const weeks = weeksQ.data ?? [];
  const sessions = sessionsQ.data ?? [];
  const activities = activitiesQ.data ?? [];

  // Find current week
  const todayStr = isoDate(new Date());
  const currentWeek = weeks.find((w) => {
    const start = w.start_date;
    const end = isoDate(new Date(new Date(w.start_date).getTime() + 6 * 24 * 60 * 60 * 1000));
    return todayStr >= start && todayStr <= end;
  });

  const weekNumber = currentWeek?.week_number ?? 1;
  const totalWeeks = weeks.length || 1;
  const phaseName = "ACTIVE PLAN";

  // Group sessions by day index (0=Mon)
  const days: {
    day: string;
    date: string;
    status: string;
    sessions: { id: number | null; type: string; title: string; done: boolean }[];
  }[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    const ds = isoDate(d);
    const isToday = ds === todayStr;
    const daySessions: { id: number | null; type: string; title: string; done: boolean }[] = sessions
      .filter((s) => s.scheduled_date === ds)
      .map((s) => {
        const type = guessSessionType(s.title);
        const act = activities.find(
          (a) =>
            a.planned_session_id === s.id ||
            (isoDate(new Date(a.start_time)) === ds && a.discipline_id === s.discipline_id),
        );
        return { id: s.id, type, title: s.title, done: !!act };
      });
    // If no sessions and it's a rest day, show rest
    if (daySessions.length === 0) {
      daySessions.push({ id: null, type: "rest", title: "Rest / Active Recovery", done: false });
    }
    return {
      day: dayName(i),
      date: fmtDate(d),
      status: isToday ? "today" : ds < todayStr ? "past" : "upcoming",
      sessions: daySessions,
    };
  });

  // Volume by discipline
  const disciplineTotals: Record<string, number> = {};
  sessions.forEach((s) => {
    const type = guessSessionType(s.title);
    const min = s.target_duration_sec ? s.target_duration_sec / 60 : 0;
    disciplineTotals[type] = (disciplineTotals[type] || 0) + min;
  });
  const totalMin = Object.values(disciplineTotals).reduce((a, b) => a + b, 0);

  const volumeCards = [
    { key: "swim", label: "Swim", color: "#00d4ff" },
    { key: "bike", label: "Bike", color: "#ffb020" },
    { key: "run", label: "Run", color: "#ff6b5a" },
    { key: "gym", label: "Gym", color: "#3cd88a" },
  ];

  // Compliance: planned vs done per discipline
  const compliance: Record<string, { planned: number; done: number }> = {};
  volumeCards.forEach((v) => {
    compliance[v.key] = { planned: 0, done: 0 };
  });
  days.forEach((d) => {
    d.sessions.forEach((s) => {
      if (compliance[s.type]) {
        compliance[s.type].planned += 1;
        if (s.done) compliance[s.type].done += 1;
      }
    });
  });

  const completedCount = days.reduce((sum, d) => sum + d.sessions.filter((s) => s.done).length, 0);
  const totalCount = days.reduce((sum, d) => sum + d.sessions.length, 0);

  const isLoading = planQ.isLoading || sessionsQ.isLoading || activitiesQ.isLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 text-cyan animate-spin" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <h1 className="font-heading text-4xl font-bold text-text">Weekly Overview</h1>
        <div className="rounded-xl border border-line bg-bg-2 p-8 text-center">
          <p className="text-text-dim">No active plan found. Complete the wizard to generate your plan.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-end justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <p className="text-text-mute text-sm font-mono">{phaseName}</p>
            {plan.generation_source === "llm" ? (
              <span className="flex items-center gap-1 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full bg-cyan/10 text-cyan">
                <Sparkles className="w-2.5 h-2.5" /> AI
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full bg-bg-3 text-text-mute">
                <LayoutTemplate className="w-2.5 h-2.5" /> TEMPLATE
              </span>
            )}
          </div>
          <h1 className="font-heading text-4xl font-bold text-text">Weekly Overview</h1>
          <p className="text-text-dim mt-1">
            Week {weekNumber} of {totalWeeks} · {fmtDate(mon)} – {fmtDate(sun)}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-bold text-cyan">
            {Math.floor(totalMin / 60)}h {Math.round(totalMin % 60)}m
          </p>
          <p className="text-text-mute text-xs font-mono">PLANNED VOLUME</p>
        </div>
      </div>

      {/* Volume by discipline */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {volumeCards.map((v) => {
          const min = disciplineTotals[v.key] || 0;
          const pct = totalMin ? Math.round((min / totalMin) * 100) : 0;
          return (
            <VolumeCard
              key={v.key}
              label={v.label}
              value={`${Math.floor(min / 60)}h ${Math.round(min % 60)}m`}
              color={v.color}
              pct={pct}
            />
          );
        })}
      </div>

      {/* Day grid */}
      <div className="rounded-xl border border-line bg-bg-2 overflow-hidden">
        <div className="px-5 py-3 border-b border-line flex items-center justify-between">
          <h3 className="font-heading font-semibold text-text">Schedule</h3>
          <span className="text-xs text-text-mute font-mono">
            {completedCount}/{totalCount} COMPLETE
          </span>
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
                  <p
                    className={[
                      "font-heading font-bold text-sm",
                      isToday ? "text-cyan" : "text-text",
                    ].join(" ")}
                  >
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
                        onClick={() => {
                          if (s.id) onViewWorkout(s.id);
                        }}
                        className={[
                          "flex items-center gap-3 rounded-lg border border-line/60 bg-bg px-3 py-2.5 transition-colors",
                          s.id ? "cursor-pointer hover:border-cyan" : "",
                        ].join(" ")}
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
            {days.map((d, i) => {
              const dayActs = activities.filter((a) => {
                const ad = isoDate(new Date(a.start_time));
                const dd = isoDate(new Date(mon.getTime() + i * 24 * 60 * 60 * 1000));
                return ad === dd;
              });
              const tss = dayActs.reduce((s, a) => s + (a.tss || 0), 0);
              const h = Math.min(Math.max(tss, 5), 70);
              return (
                <div
                  key={i}
                  className="flex-1 rounded-t-sm bg-cyan/30 hover:bg-cyan transition-colors"
                  style={{ height: `${(h / 70) * 100}%` }}
                  title={`${d.day}: ${Math.round(tss)} TSS`}
                />
              );
            })}
          </div>
          <div className="flex justify-between mt-2 text-[10px] text-text-mute font-mono">
            <span>Mon</span>
            <span>Sun</span>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <h3 className="font-heading font-semibold text-text mb-3">Coach Focus</h3>
          <p className="text-sm text-text-dim leading-relaxed">
            This week establishes your base. Keep every session conversational. If you can&apos;t
            talk during the run, you&apos;re going too hard. Gym sessions should leave you strong,
            not smashed.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <h3 className="font-heading font-semibold text-text mb-3">Compliance</h3>
          <div className="space-y-2">
            {volumeCards.map((v) => (
              <ComplianceRow
                key={v.key}
                label={v.label}
                planned={compliance[v.key]?.planned || 0}
                done={compliance[v.key]?.done || 0}
                color={v.color}
              />
            ))}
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
          style={{ width: `${planned ? (done / planned) * 100 : 0}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
