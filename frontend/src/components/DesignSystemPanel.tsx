import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DesignSystemPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40"
          onClick={onClose}
        />
      )}
      <div
        ref={panelRef}
        className={[
          "fixed top-0 right-0 h-full w-[420px] bg-bg-2 border-l border-line z-50 transform transition-transform duration-300 ease-out overflow-y-auto",
          open ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
      >
        <div className="h-14 border-b border-line flex items-center justify-between px-5 sticky top-0 bg-bg-2/95 backdrop-blur">
          <span className="font-heading font-bold text-text">Design System</span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-text-dim hover:text-text hover:bg-bg-3 transition-colors cursor-pointer"
            aria-label="Close panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-8">
          <section>
            <h3 className="font-heading font-semibold text-text mb-3 text-sm uppercase tracking-wider">
              Palette
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <ColorSwatch name="bg" hex="#0a0e1a" className="bg-bg" />
              <ColorSwatch name="bg-2" hex="#0f1524" className="bg-bg-2" />
              <ColorSwatch name="bg-3" hex="#161d33" className="bg-bg-3" />
              <ColorSwatch name="line" hex="#1f2942" className="bg-line" />
              <ColorSwatch name="text" hex="#e6eaf5" className="bg-text" textDark />
              <ColorSwatch name="text-dim" hex="#8891ab" className="bg-text-dim" textDark />
              <ColorSwatch name="cyan" hex="#00d4ff" className="bg-cyan" textDark />
              <ColorSwatch name="amber" hex="#ffb020" className="bg-amber" textDark />
              <ColorSwatch name="coral" hex="#ff6b5a" className="bg-coral" textDark />
              <ColorSwatch name="success" hex="#3cd88a" className="bg-success" textDark />
              <ColorSwatch name="danger" hex="#ff4d6d" className="bg-danger" textDark />
            </div>
          </section>

          <section>
            <h3 className="font-heading font-semibold text-text mb-3 text-sm uppercase tracking-wider">
              Discipline Colors
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-cyan" />
                <span className="text-sm text-text-dim">Swim — Cyan</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-amber" />
                <span className="text-sm text-text-dim">Bike — Amber</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-coral" />
                <span className="text-sm text-text-dim">Run — Coral</span>
              </div>
            </div>
          </section>

          <section>
            <h3 className="font-heading font-semibold text-text mb-3 text-sm uppercase tracking-wider">
              Typography
            </h3>
            <div className="space-y-3">
              <div>
                <p className="font-heading text-2xl font-bold text-text">Space Grotesk</p>
                <p className="text-xs text-text-mute font-mono mt-1">Headings · 500/600/700</p>
              </div>
              <div>
                <p className="font-mono text-lg text-text">JetBrains Mono</p>
                <p className="text-xs text-text-mute font-mono mt-1">Metrics · Tabular figures</p>
              </div>
              <div>
                <p className="font-body text-base text-text">Inter</p>
                <p className="text-xs text-text-mute font-mono mt-1">Body · 400/500/600</p>
              </div>
            </div>
          </section>

          <section>
            <h3 className="font-heading font-semibold text-text mb-3 text-sm uppercase tracking-wider">
              Components
            </h3>
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm">Small</Button>
                <Button size="default">Default</Button>
                <Button size="lg">Large</Button>
              </div>
            </div>
          </section>

          <section>
            <h3 className="font-heading font-semibold text-text mb-3 text-sm uppercase tracking-wider">
              Spacing & Radius
            </h3>
            <div className="space-y-2 text-sm text-text-dim font-mono">
              <div className="flex items-center gap-3">
                <div className="w-1 h-1 rounded-full bg-cyan" />
                <span>radius: 0.5rem (8px)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-cyan" />
                <span>radius-lg: 0.75rem (12px)</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-cyan" />
                <span>Card padding: 1.5rem (24px)</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function ColorSwatch({
  name,
  hex,
  className,
  textDark,
}: {
  name: string;
  hex: string;
  className: string;
  textDark?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line p-2 bg-bg-3/50">
      <div
        className={[
          "w-10 h-10 rounded-md border border-line shrink-0",
          className,
        ].join(" ")}
      />
      <div className="min-w-0">
        <p className={["text-xs font-mono font-semibold", textDark ? "text-bg" : "text-text"].join(" ")}>
          {name}
        </p>
        <p className="text-[10px] font-mono text-text-mute uppercase">{hex}</p>
      </div>
    </div>
  );
}
