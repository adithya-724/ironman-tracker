import { useState } from "react";
import { Loader2, CheckCircle2, AlertCircle, Sparkles, LayoutTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/api/client";
import { formatLocalDate } from "@/lib/utils";
import type { WizardData } from "@/components/Wizard";
import type { Plan } from "@/api/schema";

export function Step6Plan({
  data,
  update: _update,
}: {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
}) {
  const [generating, setGenerating] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setGenerating(true);
    setError(null);
    try {
      // Map frontend presets to backend event_type enum values
      const presetToType: Record<string, string> = {
        "ironman_70.3": "triathlon",
        ironman_full: "triathlon",
        sprint_tri: "triathlon",
        marathon: "run",
        half_marathon: "run",
        hyrox: "hyrox",
        mtb: "mtb",
        custom: "custom",
      };

      // 1. Create event
      const event = await api.createEvent({
        name: data.event?.name || "Untitled Event",
        event_type: presetToType[data.event?.preset || "custom"] || "custom",
        event_date: data.event?.date || formatLocalDate(new Date()),
        location: data.event?.location || undefined,
      });

      // 2. Create disciplines
      for (const disc of data.disciplines || []) {
        await api.createDiscipline(event.id, {
          name: disc.name,
          unit: disc.unit === "reps" ? "reps" : disc.unit === "min" ? "time_s" : "distance_m",
          race_target_value: parseFloat(disc.target) || 0,
          is_priority: disc.priority,
          order: 0,
        });
      }

      // 3. Generate plan (LLM if backend has key configured, else template)
      const generatedPlan = await api.generatePlan({
        event_id: event.id,
        constraints: {
          ...data.constraints,
          ...(data.baseline ? { baseline: data.baseline } : {}),
        },
      });

      // 4. Store event id locally for dashboard reference
      localStorage.setItem("trainpath_event_id", String(event.id));

      setPlan(generatedPlan);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate plan");
    } finally {
      setGenerating(false);
    }
  };

  if (plan) {
    const isLLM = plan.generation_source === "llm";
    return (
      <div className="space-y-5 text-center">
        <CheckCircle2 className="w-12 h-12 text-success mx-auto" />
        <h2 className="font-heading text-xl font-bold text-text">Plan generated</h2>
        <p className="text-sm text-text-dim">
          Your {data.event?.name ?? "event"} plan is ready. Foundation → Build → Peak → Taper.
        </p>
        <div className="rounded-lg border border-line bg-bg p-4 text-left space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-text-dim">Source</span>
            <span className={["flex items-center gap-1.5 font-mono text-xs font-semibold px-2 py-0.5 rounded-full", isLLM ? "bg-cyan/10 text-cyan" : "bg-bg-3 text-text-mute"].join(" ")}>
              {isLLM ? <Sparkles className="w-3 h-3" /> : <LayoutTemplate className="w-3 h-3" />}
              {isLLM ? "AI-GENERATED" : "TEMPLATE"}
            </span>
          </div>
          {isLLM && plan.llm_model && (
            <div className="flex justify-between text-sm">
              <span className="text-text-dim">Model</span>
              <span className="font-mono text-text-mute text-xs">{plan.llm_model}</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-text-dim">Disciplines</span>
            <span className="font-mono text-text">
              {(data.disciplines ?? []).map((d) => d.name).join(", ")}
            </span>
          </div>
        </div>
        {!isLLM && (
          <p className="text-xs text-text-mute">
            Using a pre-baked template. Add <code className="text-cyan">TRAINPATH_LLM_API_KEY</code> to <code className="text-cyan">backend/.env</code> and regenerate for an AI-tailored plan.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-bold text-text">Generate your plan</h2>
      <p className="text-sm text-text-dim">
        We'll build a periodized plan based on your event date, baseline, and constraints.
        Uses LLM if configured in the backend, otherwise a pre-baked template.
      </p>

      <div className="rounded-lg border border-line bg-bg p-4 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-text-dim">Event</span>
          <span className="font-mono text-text">{data.event?.name}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-dim">Date</span>
          <span className="font-mono text-text">{data.event?.date}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-text-dim">Weekly hours</span>
          <span className="font-mono text-text">{data.constraints?.hoursPerWeek}h</span>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-danger/50 bg-danger/10 p-3 flex items-center gap-2 text-danger text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <Button onClick={generate} disabled={generating} className="w-full">
        {generating && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
        {generating ? "Generating…" : "Generate Plan"}
      </Button>
    </div>
  );
}
