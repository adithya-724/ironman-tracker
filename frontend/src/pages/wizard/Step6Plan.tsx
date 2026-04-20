import { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  const generate = async () => {
    setGenerating(true);
    // Mock generation — in v0.5 this calls the backend LLM endpoint
    await new Promise((r) => setTimeout(r, 1500));
    setGenerating(false);
    setDone(true);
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
            <span className="text-text-dim">Total weeks</span>
            <span className="font-mono text-text">28</span>
          </div>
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

      <Button onClick={generate} disabled={generating} className="w-full">
        {generating && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
        {generating ? "Generating…" : "Generate Plan"}
      </Button>
    </div>
  );
}
