import {
  LayoutDashboard,
  Dumbbell,
  CalendarDays,
  Footprints,
  Heart,
  Sparkles,
  Settings,
} from "lucide-react";

type Screen = "today" | "workout" | "weekly" | "run" | "habits" | "coach" | "settings";

const items: { id: Screen; label: string; icon: React.ElementType }[] = [
  { id: "today", label: "Today", icon: LayoutDashboard },
  { id: "workout", label: "Workout", icon: Dumbbell },
  { id: "weekly", label: "Weekly", icon: CalendarDays },
  { id: "run", label: "Run", icon: Footprints },
  { id: "habits", label: "Habits", icon: Heart },
  { id: "coach", label: "AI Coach", icon: Sparkles },
];

export function Sidebar({
  active,
  onNavigate,
}: {
  active: Screen;
  onNavigate: (s: Screen) => void;
}) {
  return (
    <aside className="w-16 lg:w-56 shrink-0 border-r border-line bg-bg-2 flex flex-col">
      <div className="h-14 border-b border-line flex items-center px-4 lg:px-5">
        <div className="w-7 h-7 rounded-full bg-cyan flex items-center justify-center">
          <span className="text-bg font-heading font-bold text-sm">T</span>
        </div>
        <span className="hidden lg:block ml-3 font-heading font-bold text-text">
          Trainpath
        </span>
      </div>

      <nav className="flex-1 py-4 space-y-1 px-2">
        {items.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={[
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                isActive
                  ? "bg-bg-3 text-cyan border border-line"
                  : "text-text-dim hover:text-text hover:bg-bg-3/50",
              ].join(" ")}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              <span className="hidden lg:block">{item.label}</span>
              {isActive && (
                <span className="hidden lg:block ml-auto w-1.5 h-1.5 rounded-full bg-cyan" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-2 border-t border-line">
        <button
          onClick={() => onNavigate("settings")}
          className={[
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
            active === "settings"
              ? "bg-bg-3 text-cyan border border-line"
              : "text-text-dim hover:text-text hover:bg-bg-3/50",
          ].join(" ")}
        >
          <Settings className="w-5 h-5 shrink-0" />
          <span className="hidden lg:block">Settings</span>
        </button>
      </div>
    </aside>
  );
}
