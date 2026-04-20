import {
  ArrowLeft,
  Timer,
  Heart,
  Gauge,
  Flame,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";

export function WorkoutDetail({
  sessionId,
  onBack,
}: {
  sessionId: number | null;
  onBack: () => void;
}) {
  const sessionQ = useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => api.getSession(sessionId!),
    enabled: !!sessionId,
  });

  const activitiesQ = useQuery({
    queryKey: ["activities", "session", sessionId],
    queryFn: () =>
      api.listActivities({
        from_date: sessionQ.data?.scheduled_date,
        to_date: sessionQ.data?.scheduled_date,
      }),
    enabled: !!sessionQ.data?.scheduled_date,
  });

  const session = sessionQ.data;
  const activities = activitiesQ.data ?? [];
  const activity = activities.find((a) => a.planned_session_id === sessionId) || activities[0];

  if (sessionQ.isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 text-cyan animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <p className="text-text-dim">Session not found.</p>
      </div>
    );
  }

  const disciplineLabel = session.session_type?.toUpperCase() || "SESSION";
  const plannedDuration = session.target_duration_sec
    ? `${Math.round(session.target_duration_sec / 60)} min`
    : "—";
  const plannedDistance = session.target_distance_m
    ? `${Math.round(session.target_distance_m)}m`
    : "—";
  const plannedRpe = session.target_rpe?.toString() ?? "—";

  const actualDuration = activity ? `${Math.round(activity.duration_sec / 60)} min` : "—";
  const actualDistance = activity?.distance_m ? `${Math.round(activity.distance_m)}m` : "—";
  const actualHr = activity?.avg_hr ? `${activity.avg_hr} bpm` : "—";
  const actualRpe = activity?.rpe?.toString() ?? "—";

  const durDelta =
    activity && session.target_duration_sec
      ? Math.round(activity.duration_sec / 60) - Math.round(session.target_duration_sec / 60)
      : null;
  const distDelta =
    activity?.distance_m && session.target_distance_m
      ? Math.round(activity.distance_m - session.target_distance_m)
      : null;
  const rpeDelta =
    activity?.rpe && session.target_rpe ? activity.rpe - session.target_rpe : null;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1">
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <span className="text-text-mute text-sm font-mono">
          {new Date(session.scheduled_date).toLocaleDateString("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
          })}
        </span>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-0.5 rounded bg-cyan/10 text-cyan text-xs font-mono font-semibold">
              {disciplineLabel}
            </span>
            <span className="text-text-mute text-xs font-mono">{session.session_type || ""}</span>
          </div>
          <h1 className="font-heading text-3xl font-bold text-text">{session.title}</h1>
          <p className="text-text-dim mt-2 max-w-2xl">
            {session.description || "No description provided."}
          </p>
        </div>
        <div className="text-right hidden md:block">
          <p className="font-mono text-3xl font-bold text-cyan">{plannedDistance}</p>
          <p className="text-text-mute text-xs font-mono">PLANNED DISTANCE</p>
        </div>
      </div>

      {/* Planned vs Actual */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <DetailCard
          icon={Timer}
          label="Duration"
          planned={plannedDuration}
          actual={actualDuration}
          delta={durDelta !== null ? `${durDelta > 0 ? "+" : ""}${durDelta}` : "—"}
        />
        <DetailCard
          icon={Flame}
          label="Distance"
          planned={plannedDistance}
          actual={actualDistance}
          delta={distDelta !== null ? `${distDelta > 0 ? "+" : ""}${distDelta}m` : "—"}
        />
        <DetailCard
          icon={Heart}
          label="Avg HR"
          planned="—"
          actual={actualHr}
          delta="—"
        />
        <DetailCard
          icon={Gauge}
          label="RPE"
          planned={plannedRpe}
          actual={actualRpe}
          delta={rpeDelta !== null ? `${rpeDelta > 0 ? "+" : ""}${rpeDelta}` : "—"}
        />
      </div>

      {/* Notes */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <h3 className="font-heading font-semibold text-text mb-2">Notes</h3>
        <p className="text-sm text-text-dim">
          {activity?.notes || session.description || "No notes recorded."}
        </p>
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
  const isBad = delta.startsWith("+") && label !== "Distance" && label !== "RPE";
  const isGood = delta.startsWith("-") && label === "RPE";
  const deltaColor =
    delta === "—" || delta === "0" || delta === "0m"
      ? "text-text-mute"
      : isBad
      ? "text-danger"
      : isGood
      ? "text-success"
      : "text-success";
  const deltaText =
    delta === "—" ? "—" : delta === "0" || delta === "0m" ? "on plan" : `${delta} vs plan`;

  return (
    <div className="rounded-xl border border-line bg-bg-2 p-4">
      <div className="flex items-center gap-2 mb-3">
        <Icon className="w-4 h-4 text-text-mute" />
        <span className="text-xs text-text-mute font-mono uppercase">{label}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-xl font-bold text-text">{actual}</span>
        <span className={["text-xs font-mono", deltaColor].join(" ")}>{deltaText}</span>
      </div>
      <p className="text-xs text-text-mute mt-1">Planned: {planned}</p>
    </div>
  );
}
