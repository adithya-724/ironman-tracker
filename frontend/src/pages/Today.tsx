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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RingGauge } from "@/components/RingGauge";
import { api } from "@/api/client";
import { QuickLogModal } from "@/components/QuickLogModal";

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
  return new Date().toISOString().split("T")[0];
}

function isoDate(d: Date) {
  return d.toISOString().split("T")[0];
}

export function Today({ onViewWorkout }: { onViewWorkout: (sessionId: number) => void }) {
  const [showLogModal, setShowLogModal] = useState(false);
  const queryClient = useQueryClient();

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

  const unassignedQ = useQuery({
    queryKey: ["activities", "unassigned"],
    queryFn: api.listUnassignedActivities,
  });

  const event = eventQ.data;
  const disciplines = disciplinesQ.data ?? [];
  const sessions = sessionsQ.data ?? [];
  const activities = activitiesQ.data ?? [];
  const unassigned = unassignedQ.data ?? [];

  const assignMut = useMutation({
    mutationFn: ({ activityId, sessionId }: { activityId: number; sessionId: number }) =>
      api.updateActivity(activityId, { planned_session_id: sessionId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
  });

  const todaySession = sessions[0];
  const hasLogged = activities.length > 0;

  const daysToRace = event?.event_date
    ? Math.max(0, Math.ceil((new Date(event.event_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Hero header */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-text-mute text-sm font-mono mb-1">
            {event?.name ? `${event.name.toUpperCase()} · ${daysToRace} DAYS OUT` : "NO ACTIVE EVENT"}
          </p>
          <h1 className="font-heading text-4xl font-bold text-text">Today</h1>
          <p className="text-text-dim mt-1">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-3xl font-bold text-cyan">
            {hasLogged ? `${Math.round(activities.reduce((s, a) => s + a.duration_sec, 0) / 60)}m` : "—"}
          </p>
          <p className="text-text-mute text-xs font-mono">
            {hasLogged ? "LOGGED TODAY" : "NOTHING LOGGED"}
          </p>
        </div>
      </div>

      {/* Discipline rings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {disciplines.length === 0 && (
          <div className="md:col-span-3 rounded-xl border border-line bg-bg-2 p-5 text-center">
            <p className="text-text-dim text-sm">Complete the wizard to see your disciplines here.</p>
          </div>
        )}
        {disciplines.map((d) => {
          const color = disciplineColors[d.name] || "#00d4ff";
          const Icon = disciplineIcons[d.name] || Dumbbell;
          return (
            <div
              key={d.id}
              className="rounded-xl border border-line bg-bg-2 p-5 flex items-center gap-5"
            >
              <RingGauge
                value={0}
                max={d.race_target_value}
                size={96}
                stroke={8}
                color={color}
                label={`0${d.unit === "distance_m" ? "m" : d.unit === "time_s" ? "min" : d.unit}`}
                sublabel={`/ ${d.race_target_value}${d.unit === "distance_m" ? "m" : d.unit === "time_s" ? "min" : d.unit}`}
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Icon className="w-4 h-4" style={{ color }} />
                  <span className="font-heading font-semibold text-text">{d.name}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-bg-3 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700 bg-cyan" style={{ width: "0%" }} />
                </div>
                <p className="text-xs text-text-mute mt-2 font-mono">0% of race target</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Session + stats grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's session */}
        <div className="lg:col-span-2 rounded-xl border border-line bg-bg-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading font-semibold text-text text-lg">Scheduled Session</h2>
            <span
              className={[
                "px-2 py-1 rounded-md text-xs font-mono font-semibold",
                hasLogged
                  ? "bg-success/10 text-success"
                  : todaySession
                  ? "bg-cyan/10 text-cyan"
                  : "bg-text-mute/10 text-text-mute",
              ].join(" ")}
            >
              {hasLogged ? "DONE" : todaySession ? "UPCOMING" : "REST"}
            </span>
          </div>

          {todaySession ? (
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-bg-3 border border-line flex items-center justify-center">
                <Dumbbell className="w-6 h-6 text-cyan" />
              </div>
              <div className="flex-1">
                <h3 className="font-heading font-semibold text-text text-xl">{todaySession.title}</h3>
                <p className="text-text-dim text-sm mt-1">
                  {todaySession.description || "No description provided."}
                </p>

                <div className="flex flex-wrap gap-4 mt-4">
                  {todaySession.target_duration_sec && (
                    <Metric icon={Timer} label="Duration" value={`${Math.round(todaySession.target_duration_sec / 60)} min`} />
                  )}
                  {todaySession.target_rpe && (
                    <Metric icon={TrendingUp} label="RPE Target" value={`${todaySession.target_rpe}`} />
                  )}
                  <Metric icon={Flame} label="Focus" value="Execute as planned" />
                </div>

                <div className="flex gap-2 mt-5">
                  <Button onClick={() => onViewWorkout(todaySession.id)}>View Details</Button>
                  <Button variant="secondary" onClick={() => setShowLogModal(true)}>
                    Log Session
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-text-dim text-sm">No session scheduled for today.</p>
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
              <StatRow label="Total time" value={`${Math.round(activities.reduce((s, a) => s + a.duration_sec, 0) / 60)}m`} trend="" />
              <StatRow label="Avg RPE" value={activities.length ? `${Math.round(activities.reduce((s, a) => s + (a.rpe || 0), 0) / activities.length)}` : "—"} trend="" />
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
