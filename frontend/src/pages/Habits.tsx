import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Flame,
  Moon,
  Scale,
  Smile,
  Frown,
  Loader2,
  CheckCircle2,
  Pencil,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  AreaChart,
  Area,

  ReferenceLine,
} from "recharts";
import { Button } from "@/components/ui/button";
import { api } from "@/api/client";
import type { HabitLog } from "@/api/schema";

function fmtDateShort(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0];
}

function rollingAvg(data: (number | null)[], window: number) {
  return data.map((_, i) => {
    const slice = data.slice(Math.max(0, i - window + 1), i + 1).filter((v) => v !== null) as number[];
    if (slice.length === 0) return null;
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
}

export function Habits() {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);

  const logQ = useQuery({
    queryKey: ["habits", date],
    queryFn: () => api.listHabits({ from_date: date, to_date: date }),
  });

  // Fetch last 90 days for analytics
  const historyQ = useQuery({
    queryKey: ["habits", "history", daysAgo(90), daysAgo(0)],
    queryFn: () => api.listHabits({ from_date: daysAgo(90), to_date: daysAgo(0) }),
  });

  const log = logQ.data?.[0];
  const history = historyQ.data ?? [];

  const [smokeFree, setSmokeFree] = useState<boolean | null>(log?.smoke_free ?? null);
  const [sleep, setSleep] = useState(log?.sleep_hours?.toString() ?? "");
  const [weight, setWeight] = useState(log?.weight_kg?.toString() ?? "");
  const [mood, setMood] = useState<number | null>(log?.mood ?? null);
  const [soreness, setSoreness] = useState<number | null>(log?.soreness ?? null);
  const [notes, setNotes] = useState(log?.notes ?? "");

  // Sync local state when query data arrives
  useState(() => {
    if (logQ.data) {
      const l = logQ.data[0];
      setSmokeFree(l?.smoke_free ?? null);
      setSleep(l?.sleep_hours?.toString() ?? "");
      setWeight(l?.weight_kg?.toString() ?? "");
      setMood(l?.mood ?? null);
      setSoreness(l?.soreness ?? null);
      setNotes(l?.notes ?? "");
    }
  });

  const saveMut = useMutation({
    mutationFn: () =>
      api.upsertHabit({
        log_date: date,
        smoke_free: smokeFree,
        sleep_hours: sleep ? parseFloat(sleep) : null,
        weight_kg: weight ? parseFloat(weight) : null,
        mood,
        soreness,
        notes: notes || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
    },
  });

  const isLoading = logQ.isLoading;
  const isSaving = saveMut.isPending;

  // Analytics
  const chartData = useMemo(() => {
    const sorted = [...history].sort((a, b) => +new Date(a.log_date) - +new Date(b.log_date));
    const weights = sorted.map((h) => h.weight_kg);
    const sleeps = sorted.map((h) => h.sleep_hours);
    const moods = sorted.map((h) => h.mood);


    const weightAvg = rollingAvg(weights, 7);
    const sleepAvg = rollingAvg(sleeps, 7);
    const moodAvg = rollingAvg(moods, 7);

    return sorted.map((h, i) => ({
      date: fmtDateShort(h.log_date),
      rawDate: h.log_date,
      weight: h.weight_kg,
      weightAvg: weightAvg[i],
      sleep: h.sleep_hours,
      sleepAvg: sleepAvg[i],
      mood: h.mood,
      moodAvg: moodAvg[i],
      soreness: h.soreness,
      smokeFree: h.smoke_free,
    }));
  }, [history]);

  const stats = useMemo(() => {
    const withWeight = history.filter((h) => h.weight_kg !== null);
    const withMood = history.filter((h) => h.mood !== null);
    const withSleep = history.filter((h) => h.sleep_hours !== null);

    const avgWeight = withWeight.length
      ? withWeight.reduce((s, h) => s + (h.weight_kg || 0), 0) / withWeight.length
      : null;
    const avgMood = withMood.length
      ? withMood.reduce((s, h) => s + (h.mood || 0), 0) / withMood.length
      : null;
    const avgSleep = withSleep.length
      ? withSleep.reduce((s, h) => s + (h.sleep_hours || 0), 0) / withSleep.length
      : null;

    // Smoke-free streak
    let streak = 0;
    const sortedDesc = [...history].sort((a, b) => +new Date(b.log_date) - +new Date(a.log_date));
    for (const h of sortedDesc) {
      if (h.smoke_free === true) streak++;
      else if (h.smoke_free === false) break;
    }

    // Weight change: first logged vs last logged
    const weightChange =
      withWeight.length >= 2
        ? (withWeight[withWeight.length - 1].weight_kg || 0) - (withWeight[0].weight_kg || 0)
        : null;

    return { avgWeight, avgMood, avgSleep, streak, weightChange, totalLogged: history.length };
  }, [history]);

  const last30Days = useMemo(() => {
    const result: { date: string; smokeFree: boolean | null }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = daysAgo(i);
      const log = history.find((h) => h.log_date === d);
      result.push({ date: d, smokeFree: log?.smoke_free ?? null });
    }
    return result;
  }, [history]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="font-heading text-3xl font-bold text-text">Habits</h1>
        <p className="text-text-dim mt-1">Daily recovery and lifestyle tracking.</p>
      </div>

      {/* Log form */}
      <div className="rounded-xl border border-line bg-bg-2 p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <h2 className="font-heading font-semibold text-text">Log for {date}</h2>
            {!!log && (
              <span className="flex items-center gap-1 text-xs text-success font-mono">
                <CheckCircle2 className="w-3.5 h-3.5" />
                LOGGED
              </span>
            )}
          </div>
          <input
            type="date"
            className="bg-bg-3 border border-line rounded-lg px-3 py-1.5 text-sm text-text focus:outline-none focus:border-cyan"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              saveMut.reset();
            }}
          />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 text-cyan animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Smoke free */}
              <div className="rounded-lg border border-line bg-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Flame className="w-4 h-4 text-coral" />
                  <span className="text-sm font-medium text-text">Smoke-free</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setSmokeFree(true)}
                    className={[
                      "flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                      smokeFree === true
                        ? "bg-success/20 text-success border border-success"
                        : "bg-bg-3 text-text-dim border border-line hover:text-text",
                    ].join(" ")}
                  >
                    Yes
                  </button>
                  <button
                    onClick={() => setSmokeFree(false)}
                    className={[
                      "flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                      smokeFree === false
                        ? "bg-danger/20 text-danger border border-danger"
                        : "bg-bg-3 text-text-dim border border-line hover:text-text",
                    ].join(" ")}
                  >
                    No
                  </button>
                </div>
              </div>

              {/* Sleep */}
              <div className="rounded-lg border border-line bg-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Moon className="w-4 h-4 text-cyan" />
                  <span className="text-sm font-medium text-text">Sleep (hours)</span>
                </div>
                <input
                  type="number"
                  step={0.1}
                  min={0}
                  max={24}
                  className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
                  placeholder="8.0"
                  value={sleep}
                  onChange={(e) => setSleep(e.target.value)}
                />
              </div>

              {/* Weight */}
              <div className="rounded-lg border border-line bg-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Scale className="w-4 h-4 text-amber" />
                  <span className="text-sm font-medium text-text">Weight (kg)</span>
                </div>
                <input
                  type="number"
                  step={0.1}
                  className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text focus:outline-none focus:border-cyan"
                  placeholder="75.0"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </div>

              {/* Mood */}
              <div className="rounded-lg border border-line bg-bg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Smile className="w-4 h-4 text-success" />
                  <span className="text-sm font-medium text-text">Mood</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button
                      key={v}
                      onClick={() => setMood(v)}
                      className={[
                        "flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                        mood === v
                          ? "bg-cyan/20 text-cyan border border-cyan"
                          : "bg-bg-3 text-text-dim border border-line hover:text-text",
                      ].join(" ")}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {/* Soreness */}
              <div className="rounded-lg border border-line bg-bg p-4 md:col-span-2">
                <div className="flex items-center gap-2 mb-3">
                  <Frown className="w-4 h-4 text-danger" />
                  <span className="text-sm font-medium text-text">Soreness</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button
                      key={v}
                      onClick={() => setSoreness(v)}
                      className={[
                        "flex-1 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                        soreness === v
                          ? "bg-coral/20 text-coral border border-coral"
                          : "bg-bg-3 text-text-dim border border-line hover:text-text",
                      ].join(" ")}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5">
              <label className="text-xs text-text-mute font-mono uppercase block mb-1">Notes</label>
              <textarea
                className="w-full bg-bg-3 border border-line rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-mute focus:outline-none focus:border-cyan resize-none"
                rows={2}
                placeholder="Any observations from today..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-3 mt-4">
              <Button onClick={() => saveMut.mutate()} disabled={isSaving}>
                {isSaving && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                {!isSaving && !!log && <Pencil className="w-4 h-4 mr-2" />}
                {isSaving ? "Saving…" : saveMut.isSuccess ? "Updated!" : !!log ? "Update Log" : "Save Log"}
              </Button>
              {saveMut.isSuccess && <span className="text-sm text-success">Entry saved.</span>}
              {saveMut.isError && <span className="text-sm text-danger">Failed to save.</span>}
            </div>
          </>
        )}
      </div>

      {/* Dashboard */}
      {history.length > 0 && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <SummaryCard
              icon={Scale}
              label="Avg Weight"
              value={stats.avgWeight !== null ? `${stats.avgWeight.toFixed(1)} kg` : "—"}
              trend={
                stats.weightChange !== null
                  ? stats.weightChange < 0
                    ? { text: `${stats.weightChange.toFixed(1)} kg`, color: "text-success", icon: TrendingDown }
                    : stats.weightChange > 0
                    ? { text: `+${stats.weightChange.toFixed(1)} kg`, color: "text-danger", icon: TrendingUp }
                    : { text: "0 kg", color: "text-text-mute", icon: Minus }
                  : null
              }
            />
            <SummaryCard
              icon={Smile}
              label="Avg Mood"
              value={stats.avgMood !== null ? stats.avgMood.toFixed(1) : "—"}
              trend={null}
            />
            <SummaryCard
              icon={Moon}
              label="Avg Sleep"
              value={stats.avgSleep !== null ? `${stats.avgSleep.toFixed(1)}h` : "—"}
              trend={null}
            />
            <SummaryCard
              icon={Flame}
              label="Smoke-free Streak"
              value={`${stats.streak} day${stats.streak !== 1 ? "s" : ""}`}
              trend={null}
            />
          </div>

          {/* Smoke-free calendar grid */}
          <div className="rounded-xl border border-line bg-bg-2 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-text">Smoke-free Calendar</h3>
              <span className="text-xs text-text-mute font-mono">LAST 30 DAYS</span>
            </div>
            <div className="grid grid-cols-10 gap-1.5">
              {last30Days.map((d, i) => (
                <div
                  key={i}
                  className={[
                    "aspect-square rounded-md flex items-center justify-center",
                    d.smokeFree === true
                      ? "bg-success/20 border border-success/40"
                      : d.smokeFree === false
                      ? "bg-danger/20 border border-danger/40"
                      : "bg-bg-3 border border-line",
                  ].join(" ")}
                  title={d.date}
                />
              ))}
            </div>
            <div className="flex items-center gap-4 mt-3 text-[10px] text-text-mute font-mono">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm bg-success/20 border border-success/40" /> Yes
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm bg-danger/20 border border-danger/40" /> No
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-sm bg-bg-3 border border-line" /> No data
              </span>
            </div>
          </div>

          {/* Weight chart */}
          <div className="rounded-xl border border-line bg-bg-2 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-text">Weight Progression</h3>
              <span className="text-xs text-text-mute font-mono">KG · 7-DAY ROLLING AVG</span>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2942" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="#5a6380"
                    tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                    interval="preserveStartEnd"
                    minTickGap={30}
                  />
                  <YAxis
                    stroke="#5a6380"
                    tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                    domain={["auto", "auto"]}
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
                  />
                  <ReferenceLine
                    y={stats.avgWeight ?? undefined}
                    stroke="#5a6380"
                    strokeDasharray="4 4"
                    label={{
                      value: `avg ${stats.avgWeight?.toFixed(1)}`,
                      position: "insideBottomRight",
                      fill: "#5a6380",
                      fontSize: 10,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke="#ffb020"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "#ffb020", stroke: "#0a0e1a", strokeWidth: 2 }}
                    activeDot={{ r: 5 }}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="weightAvg"
                    stroke="#ffb020"
                    strokeWidth={2}
                    strokeOpacity={0.4}
                    dot={false}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sleep + Mood row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-line bg-bg-2 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-semibold text-text">Sleep Trend</h3>
                <span className="text-xs text-text-mute font-mono">HOURS</span>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2942" vertical={false} />
                    <XAxis
                      dataKey="date"
                      stroke="#5a6380"
                      tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                      interval="preserveStartEnd"
                      minTickGap={30}
                    />
                    <YAxis
                      stroke="#5a6380"
                      tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                      domain={[0, 12]}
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
                    />
                    <ReferenceLine
                      y={8}
                      stroke="#5a6380"
                      strokeDasharray="4 4"
                      label={{
                        value: "target 8h",
                        position: "insideBottomRight",
                        fill: "#5a6380",
                        fontSize: 10,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="sleep"
                      stroke="#00d4ff"
                      strokeWidth={2}
                      fill="url(#sleepGrad)"
                      dot={{ r: 3, fill: "#00d4ff", stroke: "#0a0e1a", strokeWidth: 2 }}
                      activeDot={{ r: 5 }}
                      connectNulls={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-bg-2 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-semibold text-text">Mood & Soreness</h3>
                <span className="text-xs text-text-mute font-mono">1-5 SCALE</span>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2942" vertical={false} />
                    <XAxis
                      dataKey="date"
                      stroke="#5a6380"
                      tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                      interval="preserveStartEnd"
                      minTickGap={30}
                    />
                    <YAxis
                      stroke="#5a6380"
                      tick={{ fontSize: 11, fontFamily: "JetBrains Mono" }}
                      domain={[1, 5]}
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
                    />
                    <Line
                      type="monotone"
                      dataKey="mood"
                      stroke="#3cd88a"
                      strokeWidth={2}
                      dot={{ r: 3, fill: "#3cd88a", stroke: "#0a0e1a", strokeWidth: 2 }}
                      activeDot={{ r: 5 }}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="soreness"
                      stroke="#ff6b5a"
                      strokeWidth={2}
                      dot={{ r: 3, fill: "#ff6b5a", stroke: "#0a0e1a", strokeWidth: 2 }}
                      activeDot={{ r: 5 }}
                      connectNulls={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center gap-4 mt-3 text-[10px] text-text-mute font-mono">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-success" /> Mood
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-coral" /> Soreness
                </span>
              </div>
            </div>
          </div>

          {/* Mood distribution */}
          <div className="rounded-xl border border-line bg-bg-2 p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-text">Mood Distribution</h3>
              <span className="text-xs text-text-mute font-mono">COUNT</span>
            </div>
            <div className="h-40">
              <MoodDistribution history={history} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  trend,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  trend: { text: string; color: string; icon: React.ElementType } | null;
}) {
  return (
    <div className="rounded-xl border border-line bg-bg-2 p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4 text-text-mute" />
        <span className="text-xs text-text-mute font-mono uppercase">{label}</span>
      </div>
      <p className="font-mono text-xl font-bold text-text">{value}</p>
      {trend && (
        <div className={`flex items-center gap-1 mt-1 text-xs font-mono ${trend.color}`}>
          <trend.icon className="w-3 h-3" />
          {trend.text}
        </div>
      )}
    </div>
  );
}

function MoodDistribution({ history }: { history: HabitLog[] }) {
  const counts = useMemo(() => {
    const c = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    history.forEach((h) => {
      if (h.mood && h.mood >= 1 && h.mood <= 5) {
        c[h.mood as 1 | 2 | 3 | 4 | 5]++;
      }
    });
    return [
      { mood: "1", count: c[1], color: "#ff6b5a" },
      { mood: "2", count: c[2], color: "#ffb020" },
      { mood: "3", count: c[3], color: "#5a6380" },
      { mood: "4", count: c[4], color: "#3cd88a" },
      { mood: "5", count: c[5], color: "#00d4ff" },
    ];
  }, [history]);

  const maxCount = Math.max(...counts.map((c) => c.count), 1);

  return (
    <div className="flex items-end gap-2 h-full px-2">
      {counts.map((c) => (
        <div key={c.mood} className="flex-1 flex flex-col items-center gap-2">
          <div className="w-full flex items-end justify-center flex-1">
            <div
              className="w-full max-w-[48px] rounded-t-md transition-all duration-500"
              style={{
                height: `${(c.count / maxCount) * 100}%`,
                backgroundColor: c.color,
                minHeight: c.count > 0 ? "4px" : "0",
              }}
            />
          </div>
          <span className="text-xs font-mono text-text">{c.mood}</span>
          <span className="text-[10px] font-mono text-text-mute">{c.count}</span>
        </div>
      ))}
    </div>
  );
}
