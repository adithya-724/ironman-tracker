import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Step1Event } from "@/pages/wizard/Step1Event";
import { Step2Disciplines } from "@/pages/wizard/Step2Disciplines";
import { Step3Baseline } from "@/pages/wizard/Step3Baseline";
import { Step4Constraints } from "@/pages/wizard/Step4Constraints";
import { Step5LLMKey } from "@/pages/wizard/Step5LLMKey";
import { Step6Plan } from "@/pages/wizard/Step6Plan";

export type WizardData = {
  athleteName?: string;
  event?: {
    preset: string;
    name: string;
    date: string;
    location: string;
  };
  disciplines?: Array<{
    name: string;
    unit: string;
    target: string;
    priority: boolean;
  }>;
  baseline?: Record<string, string>;
  constraints?: {
    hoursPerWeek: string;
    restDay: string;
    access: string;
    injuries: string;
  };
  llmKey?: string;
  llmProvider?: "anthropic" | "openai" | "openrouter" | "custom";
  hasKey: boolean;
};

const STORAGE_KEY = "trainpath_wizard";

export function loadWizardData(): WizardData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return null;
}

export function saveWizardData(data: WizardData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function isWizardComplete(): boolean {
  const data = loadWizardData();
  return !!data?.event && !!data?.disciplines && !!data?.baseline && !!data?.constraints;
}

export function Wizard({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<WizardData>(loadWizardData() ?? { hasKey: false });

  const update = (patch: Partial<WizardData>) => {
    const next = { ...data, ...patch };
    setData(next);
    saveWizardData(next);
  };

  const steps = [
    { num: 1, label: "Event", component: Step1Event },
    { num: 2, label: "Disciplines", component: Step2Disciplines },
    { num: 3, label: "Baseline", component: Step3Baseline },
    { num: 4, label: "Constraints", component: Step4Constraints },
    { num: 5, label: "AI Key", component: Step5LLMKey },
    { num: 6, label: "Plan", component: Step6Plan },
  ];

  const CurrentStep = steps[step - 1].component;
  const canProceed =
    step === 1 ? !!data.event :
    step === 2 ? !!(data.disciplines && data.disciplines.length > 0) :
    step === 3 ? !!(data.baseline && Object.keys(data.baseline).length > 0) :
    step === 4 ? !!(data.constraints) :
    true;

  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        <div className="mb-8 text-center">
          <div className="w-12 h-12 rounded-full bg-cyan flex items-center justify-center mx-auto mb-4">
            <span className="text-bg font-heading font-bold text-xl">T</span>
          </div>
          <h1 className="font-heading text-3xl font-bold text-text">Welcome to TRAINPATH</h1>
          <p className="text-text-dim mt-2">Let's build your training plan. 6 steps, ~2 minutes.</p>
        </div>

        <div className="flex items-center justify-between mb-8">
          {steps.map((s, i) => (
            <div key={s.num} className="flex items-center flex-1">
              <div
                className={[
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 transition-colors",
                  step > s.num
                    ? "bg-success text-bg"
                    : step === s.num
                    ? "bg-cyan text-bg"
                    : "bg-bg-3 text-text-mute border border-line",
                ].join(" ")}
              >
                {step > s.num ? "✓" : s.num}
              </div>
              {i < steps.length - 1 && (
                <div
                  className={[
                    "h-0.5 flex-1 mx-2 transition-colors",
                    step > s.num ? "bg-success" : "bg-line",
                  ].join(" ")}
                />
              )}
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-line bg-bg-2 p-6 mb-6">
          <CurrentStep data={data} update={update} />
        </div>

        <div className="flex justify-between">
          <Button
            variant="ghost"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
          >
            Back
          </Button>
          <div className="flex gap-2">
            {step < 6 && (
              <Button
                onClick={() => setStep((s) => s + 1)}
                disabled={!canProceed}
              >
                Next
              </Button>
            )}
            {step === 6 && (
              <Button onClick={onComplete}>Enter Dashboard</Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
