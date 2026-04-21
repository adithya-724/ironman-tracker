import { useState } from "react";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/api/client";
import { formatLocalDate } from "@/lib/utils";
import type { WizardData } from "@/components/Wizard";

export function Step6Plan({
  data,
  update: _update,
}: {
  data: WizardData;
  update: (patch: Partial<WizardData>) => void;
}) {
  const [generating, setGenerating] = useState(false);
  const [done, setDone] = useState(false);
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
      const disciplineMap: Record<string, number> = {};
      for (const disc of data.disciplines || []) {
        const created = await api.createDiscipline(event.id, {
          name: disc.name,
          unit: disc.unit === "reps" ? "reps" : disc.unit === "min" ? "time_s" : "distance_m",
          race_target_value: parseFloat(disc.target) || 0,
          is_priority: disc.priority,
          order: 0,
        });
        disciplineMap[disc.name] = created.id;
      }

      // 3. Generate plan (LLM if key available, else template)
      const provider = localStorage.getItem("trainpath_llm_provider");
      const apiKey = localStorage.getItem("trainpath_llm_key");
      const baseUrl = localStorage.getItem("trainpath_llm_base_url");
      await api.generatePlan({
        event_id: event.id,
        constraints: data.constraints || {},
        provider: provider || null,
        api_key: apiKey || null,
        base_url: baseUrl || null,
      });

      // 4. Store event id locally for dashboard reference
      localStorage.setItem("trainpath_event_id", String(event.id));

      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to generate plan");
    } finally {
      setGenerating(false);
    }
  };

  if (done) {
    return (
      <div className="space-y-5 text-center">
        <CheckCircle2 className="w-12 h-12 text-success mx-auto" />
        <h2 className="font-heading text-xl font-bold text-text">Plan generated</h2>
        <p className="text-sm text-text-dim">
          Your {data.event?.name ?? "event"} plan is ready. Foundation → Build → Peak → Taper.
        </p>
        <div className="rounded-lg border border-line bg-bg p-4 text-left space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-text-dim">Source</span>
            <span className="font-mono text-cyan">
              {data.hasKey ? "LLM-generated" : "Template"}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-text-dim">Disciplines</span>
            <span className="font-mono text-text">
              {(data.disciplines ?? []).map((d) => d.name).join(", ")}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-xl font-bold text-text">Generate your plan</h2>
      <p className="text-sm text-text-dim">
        We'll build a periodized plan based on your event date, baseline, and constraints.
        {data.hasKey
          ? " Using LLM for custom tailoring."
          : " Using pre-baked templates (add an AI key later for LLM plans)."}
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
