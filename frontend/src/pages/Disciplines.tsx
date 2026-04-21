import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Waves,
  Bike,
  Footprints,
  Dumbbell,
  Loader2,
  Timer,
  Route,
  Gauge,
  ArrowRight,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { api } from "@/api/client";
import type { Activity, Discipline, PlannedSession } from "@/api/schema";

const disciplineMeta: Record<
  string,
  { icon: React.ElementType; color: string; unit: string }
> = {
  Swim: { icon: Waves, color: "#00d4ff", unit: "m" },
  Bike: { icon: Bike, color: "#ffb020", unit: "km" },
  Run: { icon: Footprints, color: "#ff6b5a", unit: "km" },
  Gym: { icon: Dumbbell, color: "#3cd88a", unit: "min" },
};

function weekStart(d: Date) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(date.setDate(diff));
}

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function fmtDuration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function fmtDistance(m: number | null, disciplineName: string) {
  if (!m) return "—";
  if (disciplineName === "Swim") return `${Math.round(m)}m`;
  return `${(m / 1000).toFixed(1)}km`;
}

export function Disciplines({
  onViewWorkout,
}: {
  onViewWorkout: (sessionId: number) => void;
}) {
  const [selectedDiscipline, setSelectedDiscipline] = useState<string | null>(null);

  const eventQ = useQuery({
    queryKey: ["event", "current"],
    queryFn: api.getCurrentEvent,
  });

  const disciplinesQ = useQuery({
    queryKey: ["disciplines", eventQ.data?.id],
    queryFn: () => api.listDisciplines(eventQ.data!.id),
    enabled: !!eventQ.data?.id,
  });

  const activitiesQ = useQuery({
    queryKey: ["activities", "all"],
    queryFn: () => api.listActivities(),
  });

  const sessionsQ = useQuery({
    queryKey: ["sessions", "all"],
    queryFn: () => api.listSessions(),
  });

  const disciplines = disciplinesQ.data ?? [];
  const activities = activitiesQ.data ?? [];
  const sessions = sessionsQ.data ?? [];

  // Auto-select first discipline on load
  const activeDiscipline = useMemo(() => {
    if (selectedDiscipline) {
      return disciplines.find((d) => d.name === selectedDiscipline) ?? disciplines[0];
    }
    return disciplines[0];
  }, [disciplines, selectedDiscipline]);

  const filteredActivities = useMemo(() => {
    if (!activeDiscipline) return [];
    return activities
      .filter((a) => a.discipline_id === activeDiscipline.id)
      .sort((a, b) => +new Date(b.start_time) - +new Date(a.start_time));
  }, [activities, activeDiscipline]);

  const stats = useMemo(() => {
    if (!filteredActivities.length) {
      return { sessions: 0, time: 0, distance: 0, avgRpe: null };
    }
    const time = filteredActivities.reduce((s, a) => s + a.duration_sec, 0);
    const distance = filteredActivities.reduce(
      (s, a) => s + (a.distance_m || 0),
      0,
    );
    const rpes = filteredActivities.filter((a) => a.rpe !== null).map((a) => a.rpe!);
    const avgRpe = rpes.length ? Math.round(rpes.reduce((a, b) => a + b, 0) / rpes.length) : null;
    return { sessions: filteredActivities.length, time, distance, avgRpe };
  }, [filteredActivities]);

  // Weekly volume bars — last 8 weeks
  const weeklyBars = useMemo(() => {
    if (!filteredActivities.length) return [];
    const now = new Date();
    const weeks: { label: string; duration: number; distance: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const ws = new Date(now);
      ws.setDate(ws.getDate() - i * 7);
      const start = weekStart(ws);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      const label = start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const weekActs = filteredActivities.filter((a) => {
        const d = new Date(a.start_time);
        return d >= start && d <= end;
      });
      const duration = weekActs.reduce((s, a) => s + a.duration_sec, 0);
      const distance = weekActs.reduce((s, a) => s + (a.distance_m || 0), 0);
      weeks.push({ label, duration, distance });
    }
    return weeks;
  }, [filteredActivities]);

  const maxDuration = Math.max(...weeklyBars.map((w) => w.duration), 1);

  const isLoading = disciplinesQ.isLoading || activitiesQ.isLoading || sessionsQ.isLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 text-cyan animate-spin" />
      </div>
    );
  }

  if (!disciplines.length) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <h1 className="font-heading text-4xl font-bold text-text">Disciplines</h1>
        <div className="rounded-xl border border-line bg-bg-2 p-8 text-center">
          <p className="text-text-dim">
            No disciplines found. Complete the wizard to set up your training plan.
          </p>
        </div>
      </div>
    );
  }

  const meta = activeDiscipline
    ? disciplineMeta[activeDiscipline.name] || { icon: Circle, color: "#5a6380", unit: "min" }
    : { icon: Circle, color: "#5a6380", unit: "min" };
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-text-mute text-sm font-mono mb-1">
            {eventQ.data?.name ? eventQ.data.name.toUpperCase() : "NO EVENT"}
          </p>
          <h1 className="font-heading text-4xl font-bold text-text">Disciplines</h1>
          <p className="text-text-dim mt-1">
            Deep-dive into each sport — volume, trends, and session history
          </p>
        </div>
      </div>

      {/* Discipline tabs */}
      <div className="flex gap-2">
        {disciplines.map((d) => {
          const dm = disciplineMeta[d.name] || { icon: Circle, color: "#5a6380", unit: "min" };
          const Icon = dm.icon;
          const isActive = activeDiscipline?.id === d.id;
          return (
            <button
              key={d.id}
              onClick={() => setSelectedDiscipline(d.name)}
              className={[
                "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer border",
                isActive
                  ? "bg-bg-2 text-text border-line"
                  : "text-text-dim border-transparent hover:bg-bg-2 hover:border-line",
              ].join(" ")}
            >
              <Icon className="w-4 h-4" style={{ color: dm.color }} />
              <span>{d.name}</span>
              {isActive && (
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: dm.color }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          icon={CheckCircle2}
          label="Sessions"
          value={String(stats.sessions)}
          color={meta.color}
        />
        <StatCard
          icon={Timer}
          label="Total Time"
          value={fmtDuration(stats.time)}
          color={meta.color}
        />
        <StatCard
          icon={Route}
          label="Total Distance"
          value={fmtDistance(stats.distance, activeDiscipline?.name || "")}
          color={meta.color}
        />
        <StatCard
          icon={Gauge}
          label="Avg RPE"
          value={stats.avgRpe !== null ? String(stats.avgRpe) : "—"}
          color={meta.color}
        />
      </div>

      {/* Weekly volume */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-heading font-semibold text-text">Weekly Volume</h3>
          <span className="text-xs text-text-mute font-mono">DURATION · LAST 8 WEEKS</span>
        </div>
        {weeklyBars.length > 0 ? (
          <div className="flex items-end gap-2 h-32">
            {weeklyBars.map((bar, i) => {
              const h = Math.max((bar.duration / maxDuration) * 100, 4);
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="w-full flex items-end justify-center h-24">
                    <div
                      className="w-full max-w-[32px] rounded-t-sm transition-all duration-500"
                      style={{ height: `${h}%`, backgroundColor: meta.color + "80" }}
                      title={`${bar.label}: ${fmtDuration(bar.duration)}`}
                    />
                  </div>
                  <span className="text-[10px] text-text-mute font-mono truncate w-full text-center">
                    {bar.label.split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-text-dim text-sm py-8 text-center">
            No activities logged yet. Complete a session or sync from Strava to see trends.
          </p>
        )}
      </div>

      {/* Recent activities */}
      <div className="rounded-xl border border-line bg-bg-2 overflow-hidden">
        <div className="px-5 py-3 border-b border-line flex items-center justify-between">
          <h3 className="font-heading font-semibold text-text">Recent Sessions</h3>
          <span className="text-xs text-text-mute font-mono">
            {filteredActivities.length} ACTIVITIES
          </span>
        </div>
        <div className="divide-y divide-line">
          {filteredActivities.length === 0 && (
            <div className="px-5 py-8 text-center">
              <p className="text-text-dim text-sm">
                No {activeDiscipline?.name} activities yet. Log a session or sync from Strava.
              </p>
            </div>
          )}
          {filteredActivities.slice(0, 10).map((act) => (
            <ActivityRow
              key={act.id}
              activity={act}
              discipline={activeDiscipline!}
              sessions={sessions}
              onViewWorkout={onViewWorkout}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-bg-2 p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4" style={{ color }} />
        <span className="text-xs text-text-mute font-mono uppercase">{label}</span>
      </div>
      <p className="font-mono text-xl font-bold text-text">{value}</p>
    </div>
  );
}

function ActivityRow({
  activity,
  discipline,
  sessions,
  onViewWorkout,
}: {
  activity: Activity;
  discipline: Discipline;
  sessions: PlannedSession[];
  onViewWorkout: (sessionId: number) => void;
}) {
  const linkedSession = sessions.find((s) => s.id === activity.planned_session_id);
  const dm = disciplineMeta[discipline.name] || { icon: Circle, color: "#5a6380", unit: "min" };
  const Icon = dm.icon;

  return (
    <div className="px-5 py-3 flex items-center gap-4 hover:bg-bg-3/30 transition-colors">
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${dm.color}15` }}
      >
        <Icon className="w-5 h-5" style={{ color: dm.color }} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-text truncate">
            {activity.notes || `${discipline.name} Session`}
          </p>
          {linkedSession && (
            <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
          )}
        </div>
        <p className="text-[10px] text-text-mute font-mono uppercase">
          {fmtDate(activity.start_time)} · {fmtDuration(activity.duration_sec)}
          {activity.distance_m ? ` · ${fmtDistance(activity.distance_m, discipline.name)}` : ""}
          {activity.avg_hr ? ` · ${activity.avg_hr} bpm` : ""}
          {activity.rpe ? ` · RPE ${activity.rpe}` : ""}
          {activity.source !== "manual" && ` · ${activity.source}`}
        </p>
      </div>

      {linkedSession ? (
        <button
          onClick={() => onViewWorkout(linkedSession.id)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-bg-3 border border-line text-text-dim text-xs font-mono hover:text-cyan hover:border-cyan transition-colors cursor-pointer shrink-0"
        >
          View
          <ArrowRight className="w-3 h-3" />
        </button>
      ) : (
        <span className="text-[10px] text-text-mute font-mono shrink-0">UNASSIGNED</span>
      )}
    </div>
  );
}
