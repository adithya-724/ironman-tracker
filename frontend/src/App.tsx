import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Sidebar } from "@/components/Sidebar";
import { DesignSystemPanel } from "@/components/DesignSystemPanel";
import { Wizard, isWizardComplete } from "@/components/Wizard";
import { Today } from "@/pages/Today";
import { WorkoutDetail } from "@/pages/WorkoutDetail";
import { WeeklyOverview } from "@/pages/WeeklyOverview";
import { Disciplines } from "@/pages/Disciplines";
import { HabitsTracker } from "@/pages/habits/Tracker";
import { HabitsDashboard } from "@/pages/habits/Dashboard";
import { AICoach } from "@/pages/AICoach";
import { Settings } from "@/pages/Settings";

type Screen = "today" | "weekly" | "disciplines" | "habits_tracker" | "habits_dashboard" | "coach" | "settings";

export function App() {
  const [screen, setScreen] = useState<Screen>("today");
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [designOpen, setDesignOpen] = useState(false);
  const [showWizard, setShowWizard] = useState(!isWizardComplete());

  const health = useQuery({ queryKey: ["health"], queryFn: api.health });

  const handleViewWorkout = (sessionId: number) => {
    setSelectedSessionId(sessionId);
  };

  const handleBackFromWorkout = () => {
    setSelectedSessionId(null);
  };

  const renderScreen = () => {
    switch (screen) {
      case "today":
        return <Today onViewWorkout={handleViewWorkout} />;
      case "weekly":
        return (
          <WeeklyOverview
            onViewDay={() => setScreen("today")}
            onViewWorkout={handleViewWorkout}
          />
        );
      case "disciplines":
        return <Disciplines onViewWorkout={handleViewWorkout} />;
      case "habits_tracker":
        return <HabitsTracker />;
      case "habits_dashboard":
        return <HabitsDashboard />;
      case "coach":
        return <AICoach />;
      case "settings":
        return (
          <Settings
            onResetWizard={() => {
              localStorage.removeItem("trainpath_wizard");
              setShowWizard(true);
            }}
          />
        );
      default:
        return <Today onViewWorkout={handleViewWorkout} />;
    }
  };

  if (showWizard) {
    return <Wizard onComplete={() => setShowWizard(false)} />;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg">
      <Sidebar
        active={screen}
        onNavigate={(s) => {
          setSelectedSessionId(null);
          setScreen(s);
        }}
      />

      <main className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-14 border-b border-line flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-heading text-lg font-bold text-cyan tracking-tight">
              TRAINPATH
            </span>
            <span className="text-text-mute text-xs font-mono">
              {health.data ? `v${health.data.version}` : health.isPending ? "…" : "—"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-text-mute">API:</span>
              {health.isPending && <span className="text-text-dim">loading…</span>}
              {health.isError && <span className="text-danger">unreachable</span>}
              {health.data && (
                <span className="text-success">
                  {health.data.status}
                </span>
              )}
            </div>
            <button
              onClick={() => setDesignOpen(true)}
              className="text-xs font-mono px-3 py-1.5 rounded-md border border-line text-text-dim hover:text-cyan hover:border-cyan transition-colors"
            >
              Design System
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6 relative">
          {selectedSessionId !== null ? (
            <WorkoutDetail
              sessionId={selectedSessionId}
              onBack={handleBackFromWorkout}
            />
          ) : (
            renderScreen()
          )}
        </div>
      </main>

      <DesignSystemPanel open={designOpen} onClose={() => setDesignOpen(false)} />
    </div>
  );
}
