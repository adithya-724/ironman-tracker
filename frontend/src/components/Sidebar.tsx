import { useState } from "react";
import {
  LayoutDashboard,
  Target,
  CalendarDays,
  Heart,
  Sparkles,
  Settings,
  ChevronDown,
  ClipboardList,
  BarChart3,
} from "lucide-react";

type Screen = "today" | "weekly" | "disciplines" | "habits_tracker" | "habits_dashboard" | "coach" | "settings";

type NavItem =
  | { type: "link"; id: Screen; label: string; icon: React.ElementType }
  | {
      type: "group";
      id: string;
      label: string;
      icon: React.ElementType;
      children: { id: Screen; label: string; icon: React.ElementType }[];
    };

const navItems: NavItem[] = [
  { type: "link", id: "today", label: "Today", icon: LayoutDashboard },
  { type: "link", id: "weekly", label: "Weekly", icon: CalendarDays },
  { type: "link", id: "disciplines", label: "Disciplines", icon: Target },
  {
    type: "group",
    id: "habits",
    label: "Habits",
    icon: Heart,
    children: [
      { id: "habits_tracker", label: "Tracker", icon: ClipboardList },
      { id: "habits_dashboard", label: "Dashboard", icon: BarChart3 },
    ],
  },
  { type: "link", id: "coach", label: "AI Coach", icon: Sparkles },
];

export function Sidebar({
  active,
  onNavigate,
}: {
  active: Screen;
  onNavigate: (s: Screen) => void;
}) {
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set(["habits"]));

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const isInGroup = (groupId: string, screen: Screen) => {
    const group = navItems.find((i) => i.type === "group" && i.id === groupId) as
      | Extract<NavItem, { type: "group" }>
      | undefined;
    return group?.children.some((c) => c.id === screen) ?? false;
  };

  return (
    <aside className="w-16 lg:w-56 shrink-0 border-r border-line bg-bg-2 flex flex-col">
      <div className="h-14 border-b border-line flex items-center px-4 lg:px-5">
        <div className="w-7 h-7 rounded-full bg-cyan flex items-center justify-center">
          <span className="text-bg font-heading font-bold text-sm">T</span>
        </div>
        <span className="hidden lg:block ml-3 font-heading font-bold text-text">Trainpath</span>
      </div>

      <nav className="flex-1 py-4 space-y-1 px-2">
        {navItems.map((item) => {
          if (item.type === "link") {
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
          }

          // Group
          const isGroupActive = isInGroup(item.id, active);
          const isOpen = openGroups.has(item.id);
          return (
            <div key={item.id}>
              <button
                onClick={() => toggleGroup(item.id)}
                className={[
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                  isGroupActive
                    ? "bg-bg-3/50 text-text"
                    : "text-text-dim hover:text-text hover:bg-bg-3/50",
                ].join(" ")}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                <span className="hidden lg:block flex-1 text-left">{item.label}</span>
                <ChevronDown
                  className={[
                    "w-4 h-4 shrink-0 hidden lg:block transition-transform",
                    isOpen ? "" : "-rotate-90",
                  ].join(" ")}
                />
              </button>
              {isOpen && (
                <div className="mt-1 ml-2 space-y-1 border-l border-line pl-3">
                  {item.children.map((child) => {
                    const isChildActive = active === child.id;
                    return (
                      <button
                        key={child.id}
                        onClick={() => onNavigate(child.id)}
                        className={[
                          "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                          isChildActive
                            ? "bg-bg-3 text-cyan border border-line"
                            : "text-text-dim hover:text-text hover:bg-bg-3/50",
                        ].join(" ")}
                      >
                        <child.icon className="w-4 h-4 shrink-0" />
                        <span className="hidden lg:block">{child.label}</span>
                        {isChildActive && (
                          <span className="hidden lg:block ml-auto w-1.5 h-1.5 rounded-full bg-cyan" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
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
