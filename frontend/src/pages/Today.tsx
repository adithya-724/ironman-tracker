import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import {
  Waves,
  Bike,
  Footprints,
  Dumbbell,
  Timer,
  TrendingUp,
  Flame,
  Circle,
  Link2,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RingGauge } from "@/components/RingGauge";
import { api } from "@/api/client";
import { QuickLogModal } from "@/components/QuickLogModal";
import { formatLocalDate } from "@/lib/utils";
import { loadWizardData } from "@/components/Wizard";

const disciplineColors: Record<string, string> = {
  Swim: "#00d4ff",
  Bike: "#ffb020",
  Run: "#ff6b5a",
  Gym: "#3cd88a",
};

const disciplineIcons: Record<string, React.ElementType> = {
  Swim: Waves,
  Bike: Bike,
  Run: Footprints,
  Gym: Dumbbell,
};

function todayStr() {
  return formatLocalDate(new Date());
}

function isoDate(d: Date) {
  return formatLocalDate(d);
}

function weekRange(): { start: string; end: string } {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun
  const diffToMon = (day === 0 ? -6 : 1 - day);
  const mon = new Date(now);
  mon.setDate(now.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  return { start: formatLocalDate(mon), end: formatLocalDate(sun) };
}

function fmtDuration(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function fmtDistance(m: number | null, unit: string) {
  if (!m) return "0";
  if (unit === "distance_m") {
    if (m >= 1000) return `${(m / 1000).toFixed(1)}k`;
    return `${Math.round(m)}`;
  }
  return `${Math.round(m)}`;
}

function unitLabel(unit: string) {
  if (unit === "distance_m") return "m";
  if (unit === "time_s") return "min";
  return unit;
}

export function Today({ onViewWorkout }: { onViewWorkout: (sessionId: number) => void }) {
  const [showLogModal, setShowLogModal] = useState(false);
  const queryClient = useQueryClient();
  const athleteName = loadWizardData()?.athleteName?.trim() || "";

  const eventQ = useQuery({
    queryKey: ["event", "current"],
    queryFn: api.getCurrentEvent,
  });

  const disciplinesQ = useQuery({
    queryKey: ["disciplines", eventQ.data?.id],
    queryFn: () => api.listDisciplines(eventQ.data!.id),
    enabled: !!eventQ.data?.id,
  });

  const sessionsQ = useQuery({
    queryKey: ["sessions", "today", todayStr()],
    queryFn: () => api.listSessions({ from_date: todayStr(), to_date: todayStr() }),
  });

  const activitiesQ = useQuery({
    queryKey: ["activities", "today", todayStr()],
    queryFn: () => api.listActivities({ from_date: todayStr(), to_date: todayStr() }),
  });

  const week = weekRange();
  const weekSessionsQ = useQuery({
    queryKey: ["sessions", "week", week.start],
    queryFn: () => api.listSessions({ from_date: week.start, to_date: week.end }),
  });
  const weekActivitiesQ = useQuery({
    queryKey: ["activities", "week", week.start],
    queryFn: () => api.listActivities({ from_date: week.start, to_date: week.end }),
  });

  const unassignedQ = useQuery({
    queryKey: ["activities", "unassigned"],
    queryFn: api.listUnassignedActivities,
  });

  const event = eventQ.data;
  const disciplines = disciplinesQ.data ?? [];
  const sessions = sessionsQ.data ?? [];
  const activities = activitiesQ.data ?? [];
  const unassigned = unassignedQ.data ?? [];
  const weekSessions = weekSessionsQ.data ?? [];
  const weekActivities = weekActivitiesQ.data ?? [];

  const assignMut = useMutation({
    mutationFn: ({ activityId, sessionId }: { activityId: number; sessionId: number }) =>
      api.updateActivity(activityId, { planned_session_id: sessionId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });

  const daysToRace = event?.event_date
    ? Math.max(0, Math.ceil((new Date(event.event_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  const completedSessions = sessions.filter((s) =>
    activities.some((a) => a.planned_session_id === s.id)
  ).length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Hero header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-text-mute text-sm font-mono mb-1">
            {event?.name ? `${event.name.toUpperCase()} · ${daysToRace} DAYS OUT` : "NO ACTIVE EVENT"}
          </p>
          <h1 className="font-heading text-4xl font-bold text-text">
            {athleteName ? `Hi, ${athleteName}` : "Today"}
          </h1>
          <p className="text-text-dim mt-1">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-bold text-cyan">
            {activities.length > 0 ? fmtDuration(activities.reduce((s, a) => s + a.duration_sec, 0)) : "—"}
          </p>
          <p className="text-text-mute text-xs font-mono">
            {activities.length > 0 ? `${activities.length} LOGGED` : "NOTHING LOGGED"}
          </p>
        </div>
      </div>

      {/* Discipline rings — real data */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {disciplines.length === 0 && (
          <div className="md:col-span-3 rounded-xl border border-line bg-bg-2 p-5 text-center">
            <p className="text-text-dim text-sm">Complete the wizard to see your disciplines here.</p>
          </div>
        )}
        {disciplines.map((d) => {
          const color = disciplineColors[d.name] || "#00d4ff";
          const Icon = disciplineIcons[d.name] || Dumbbell;

          // Weekly planned duration for this discipline (seconds)
          const weekPlannedSec = weekSessions
            .filter((s) => s.discipline_id === d.id && !s.is_skipped)
            .reduce((sum, s) => sum + (s.target_duration_sec ?? 0), 0);

          // Weekly actual duration for this discipline (seconds)
          const weekActualSec = weekActivities
            .filter((a) => a.discipline_id === d.id)
            .reduce((sum, a) => sum + a.duration_sec, 0);

          const maxVal = weekPlannedSec || 1;
          const pct = weekPlannedSec > 0 ? Math.min((weekActualSec / weekPlannedSec) * 100, 100) : 0;

          const actualMin = Math.round(weekActualSec / 60);
          const plannedMin = Math.round(weekPlannedSec / 60);

          return (
            <div
              key={d.id}
              className="rounded-xl border border-line bg-bg-2 p-5 flex items-center gap-5"
            >
              <RingGauge
                value={weekActualSec}
                max={maxVal}
                size={96}
                stroke={8}
                color={color}
                label={`${actualMin}m`}
                sublabel={weekPlannedSec > 0 ? `/ ${plannedMin}m` : "no plan"}
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Icon className="w-4 h-4" style={{ color }} />
                  <span className="font-heading font-semibold text-text">{d.name}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-bg-3 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                </div>
                <p className="text-xs text-text-mute mt-2 font-mono">
                  {weekPlannedSec > 0
                    ? `${Math.round(pct)}% of weekly plan`
                    : weekActualSec > 0
                    ? `${actualMin}m logged · no plan`
                    : "Rest week"}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Session + stats grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's sessions */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-semibold text-text text-lg">
              Scheduled {sessions.length > 1 ? "Sessions" : "Session"}
            </h2>
            <span
              className={[
                "px-2 py-1 rounded-md text-xs font-mono font-semibold",
                completedSessions === sessions.length && sessions.length > 0
                  ? "bg-success/10 text-success"
                  : sessions.length > 0
                  ? "bg-cyan/10 text-cyan"
                  : "bg-text-mute/10 text-text-mute",
              ].join(" ")}
            >
              {sessions.length > 0
                ? `${completedSessions}/${sessions.length} DONE`
                : "REST DAY"}
            </span>
          </div>

          {sessions.length > 0 ? (
            sessions.map((s) => {
              const linked = activities.find((a) => a.planned_session_id === s.id);
              const isDone = !!linked;
              return (
                <div
                  key={s.id}
                  className="rounded-xl border border-line bg-bg-2 p-5"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-bg-3 border border-line flex items-center justify-center">
                      <Dumbbell className="w-6 h-6 text-cyan" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-heading font-semibold text-text text-xl truncate">
                          {s.title}
                        </h3>
                        {isDone && <CheckCircle2 className="w-5 h-5 text-success shrink-0" />}
                      </div>
                      <p className="text-text-dim text-sm">
                        {s.description || "No description provided."}
                      </p>

                      <div className="flex flex-wrap gap-4 mt-4">
                        {s.target_duration_sec && (
                          <Metric
                            icon={Timer}
                            label="Duration"
                            value={`${Math.round(s.target_duration_sec / 60)} min`}
                          />
                        )}
                        {s.target_rpe && (
                          <Metric icon={TrendingUp} label="RPE Target" value={`${s.target_rpe}`} />
                        )}
                        <Metric icon={Flame} label="Focus" value="Execute as planned" />
                      </div>

                      <div className="flex gap-2 mt-5">
                        <Button onClick={() => onViewWorkout(s.id)}>View Details</Button>
                        {!isDone && (
                          <Button variant="secondary" onClick={() => setShowLogModal(true)}>
                            Log Session
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-line bg-bg-2 p-8 text-center">
              <p className="text-text-dim text-sm">No sessions scheduled for today.</p>
              <Button variant="secondary" className="mt-3" onClick={() => setShowLogModal(true)}>
                Log Anyway
              </Button>
            </div>
          )}
        </div>

        {/* Week strip + stats */}
        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-bg-2 p-5">
            <h3 className="font-heading font-semibold text-text mb-4">This Week</h3>
            <div className="flex justify-between">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => {
                const isToday = new Date().getDay() === (i + 1) % 7;
                return (
                  <div key={day} className="flex flex-col items-center gap-2">
                    <span className="text-[10px] font-mono text-text-mute uppercase">{day}</span>
                    {isToday ? (
                      <div className="w-5 h-5 rounded-full bg-cyan flex items-center justify-center">
                        <span className="text-bg text-[10px] font-bold">{new Date().getDate()}</span>
                      </div>
                    ) : (
                      <Circle className="w-5 h-5 text-line" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-bg-2 p-5">
            <h3 className="font-heading font-semibold text-text mb-3">Quick Stats</h3>
            <div className="space-y-3">
              <StatRow label="Sessions today" value={`${activities.length}`} trend="" />
              <StatRow
                label="Total time"
                value={
                  activities.length > 0
                    ? fmtDuration(activities.reduce((s, a) => s + a.duration_sec, 0))
                    : "—"
                }
                trend=""
              />
              <StatRow
                label="Avg RPE"
                value={
                  activities.length
                    ? `${Math.round(activities.reduce((s, a) => s + (a.rpe || 0), 0) / activities.length)}`
                    : "—"
                }
                trend=""
              />
            </div>
          </div>
        </div>
      </div>

      {/* Logged Today */}
      {activities.length > 0 && (
        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-success/20 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-success" />
            </div>
            <h3 className="font-heading font-semibold text-text">Logged Today</h3>
            <span className="ml-auto text-xs text-text-mute font-mono">
              {activities.length} ACTIVITIES
            </span>
          </div>
          <div className="space-y-2">
            {activities.map((act) => {
              const disc = disciplines.find((d) => d.id === act.discipline_id);
              const linkedSession = sessions.find((s) => s.id === act.planned_session_id);
              const color = disciplineColors[disc?.name || ""] || "#5a6380";
              const Icon = disciplineIcons[disc?.name || ""] || Dumbbell;
              return (
                <div
                  key={act.id}
                  className="flex items-center gap-3 rounded-lg border border-line/60 bg-bg px-3 py-2.5"
                >
                  <div
                    className="w-8 h-8 rounded-md flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${color}15` }}
                  >
                    <Icon className="w-4 h-4" style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text truncate">
                      {act.notes || `${disc?.name || "Activity"} Session`}
                    </p>
                    <p className="text-[10px] text-text-mute font-mono uppercase">
                      {disc?.name || "Unknown"} · {fmtDuration(act.duration_sec)}
                      {act.distance_m ? ` · ${fmtDistance(act.distance_m, disc?.unit || "")}${unitLabel(disc?.unit || "")}` : ""}
                      {act.avg_hr ? ` · ${act.avg_hr} bpm` : ""}
                      {act.rpe ? ` · RPE ${act.rpe}` : ""}
                      {act.source !== "manual" && ` · ${act.source}`}
                    </p>
                    {act.exercises && (() => {
                      try {
                        const exs: Array<{ name: string; sets: number | null; reps: number | null; weight_kg: number | null }> = JSON.parse(act.exercises);
                        if (!exs.length) return null;
                        return (
                          <p className="text-[10px] text-text-mute font-mono mt-0.5">
                            {exs.map((e) => [e.name, e.sets && e.reps ? `${e.sets}×${e.reps}` : null, e.weight_kg ? `${e.weight_kg}kg` : null].filter(Boolean).join(" ")).join(" · ")}
                          </p>
                        );
                      } catch { return null; }
                    })()}
                  </div>
                  {linkedSession ? (
                    <button
                      onClick={() => onViewWorkout(linkedSession.id)}
                      className="flex items-center gap-1 px-2 py-1 rounded-md bg-bg-3 border border-line text-text-dim text-xs font-mono hover:text-cyan hover:border-cyan transition-colors cursor-pointer shrink-0"
                    >
                      Linked
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="text-[10px] text-text-mute font-mono shrink-0">UNASSIGNED</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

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

      {/* Unassigned Strava activities */}
      {unassigned.length > 0 && (
        <div className="rounded-xl border border-line bg-bg-2 p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-amber/20 flex items-center justify-center">
              <Link2 className="w-4 h-4 text-amber" />
            </div>
            <h3 className="font-heading font-semibold text-text">Unassigned Activities</h3>
            <span className="ml-auto text-xs text-text-mute font-mono">{unassigned.length} FROM STRAVA</span>
          </div>
          <div className="space-y-2">
            {unassigned.slice(0, 5).map((act) => {
              const disc = disciplines.find((d) => d.id === act.discipline_id);
              const actDate = isoDate(new Date(act.start_time));
              const matchSession = sessions.find(
                (s) => s.scheduled_date === actDate && s.discipline_id === act.discipline_id
              );
              return (
                <div
                  key={act.id}
                  className="flex items-center gap-3 rounded-lg border border-line/60 bg-bg px-3 py-2.5"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text truncate">{act.notes || "Unnamed activity"}</p>
                    <p className="text-[10px] text-text-mute font-mono uppercase">
                      {disc?.name || "Unknown"} · {Math.round(act.duration_sec / 60)}m
                      {act.distance_m ? ` · ${(act.distance_m / 1000).toFixed(1)}km` : ""}
                    </p>
                  </div>
                  {matchSession ? (
                    <button
                      onClick={() => assignMut.mutate({ activityId: act.id, sessionId: matchSession.id })}
                      disabled={assignMut.isPending}
                      className="px-2 py-1 rounded-md bg-amber/10 text-amber text-xs font-mono font-semibold hover:bg-amber/20 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {assignMut.isPending ? "…" : "Assign"}
                    </button>
                  ) : (
                    <span className="text-[10px] text-text-mute font-mono">
                      {new Date(act.start_time).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showLogModal && disciplines.length > 0 && (
        <QuickLogModal
          disciplines={disciplines}
          onClose={() => setShowLogModal(false)}
          onSaved={() => {
            queryClient.invalidateQueries({ queryKey: ["activities"] });
          }}
        />
      )}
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
        {trend && <span className="text-xs font-mono text-success">{trend}</span>}
      </div>
    </div>
  );
}
