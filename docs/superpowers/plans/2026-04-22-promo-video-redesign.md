# Promo Video Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the white-theme Remotion scaffold with a ~47s dark-theme Instagram Reel that tells the complete TRAINPATH user journey: pick a race → AI builds the plan → daily execution → weekly tracking → AI insights.

**Architecture:** Seven scene components gated by absolute frame number in `Composition.tsx`. All design tokens live in `design.ts` (colors + font families); no hex values are hardcoded in component files. All motion uses Remotion's `interpolate()` — no CSS transitions.

**Tech Stack:** Remotion 4.0.451, React 19, TypeScript 5.9, `@remotion/google-fonts` (Space Grotesk + JetBrains Mono + Inter), `lucide-react`

**Working directory for all commands:** `.worktrees/feat-promo-video/promo-video/`

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Modify | `src/Root.tsx` | Update to 1410 frames |
| Modify | `src/fonts.ts` | Load Space Grotesk + JetBrains Mono + Inter |
| Create | `src/design.ts` | Color tokens + font family re-exports |
| Modify | `src/components/RingGauge.tsx` | Dark track, label/sublabel in mono font |
| Keep   | `src/components/WordByWord.tsx` | No changes |
| Create | `src/components/CalendarStrip.tsx` | 7-day Mon–Sun strip |
| Create | `src/components/EventTile.tsx` | Single event type card with selection animation |
| Modify | `src/scenes/Intro.tsx` | Dark theme, Space Grotesk, C colors |
| Create | `src/scenes/EventPicker.tsx` | 2×2 event tile grid + selection |
| Create | `src/scenes/PlanGeneration.tsx` | Coach card + phase rows + countdown |
| Create | `src/scenes/TodayScene.tsx` | Today card + CalendarStrip |
| Create | `src/scenes/WeeklyScene.tsx` | 4 discipline rings + compliance stat |
| Create | `src/scenes/InsightsScene.tsx` | AI chat card + word-by-word quote + data badge |
| Modify | `src/scenes/Outro.tsx` | Dark theme, C colors |
| Delete | `src/cards/TodayCard.tsx` | Logic absorbed into TodayScene |
| Delete | `src/cards/WeeklyRingsCard.tsx` | Logic absorbed into WeeklyScene |
| Delete | `src/cards/AICoachCard.tsx` | Logic absorbed into InsightsScene |
| Modify | `src/Composition.tsx` | Wire all 7 scenes, remove old card imports |

---

## Frame Timeline Reference

| Scene | Frames | Duration |
|-------|--------|----------|
| Intro | 0–60 | 2s |
| EventPicker | 60–300 | 8s |
| PlanGeneration | 300–600 | 10s |
| TodayScene | 600–840 | 8s |
| WeeklyScene | 840–1110 | 9s |
| InsightsScene | 1110–1290 | 6s |
| Outro | 1290–1410 | 4s |

---

### Task 1: Install dependencies, update fonts.ts, create design.ts, update Root.tsx

**Files:**
- Modify: `src/Root.tsx`
- Modify: `src/fonts.ts`
- Create: `src/design.ts`

- [ ] **Step 1: Install lucide-react**

```bash
npm install lucide-react
```

Expected: `"lucide-react"` appears in `package.json` dependencies.

- [ ] **Step 2: Replace `src/fonts.ts`**

```ts
import { loadFont as loadSpaceGrotesk } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";

export const { fontFamily: headingFont } = loadSpaceGrotesk("normal", {
  weights: ["800"],
  subsets: ["latin"],
});

export const { fontFamily: monoFont } = loadJetBrainsMono("normal", {
  weights: ["400", "600", "700"],
  subsets: ["latin"],
});

export const { fontFamily: bodyFont } = loadInter("normal", {
  weights: ["400", "600", "700", "800"],
  subsets: ["latin"],
});
```

- [ ] **Step 3: Create `src/design.ts`**

```ts
import { headingFont, monoFont, bodyFont } from "./fonts";

export const C = {
  bg:       "#0a0e1a",
  bg2:      "#0f1524",
  bg3:      "#161d33",
  line:     "#1f2942",
  text:     "#e6eaf5",
  textDim:  "#8891ab",
  textMute: "#5a6380",
  cyan:     "#00d4ff",
  amber:    "#ffb020",
  coral:    "#ff6b5a",
  success:  "#3cd88a",
} as const;

export { headingFont, monoFont, bodyFont };
```

- [ ] **Step 4: Update `src/Root.tsx`**

```tsx
import "./index.css";
import { Composition } from "remotion";
import { PromoVideo } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="PromoVideo"
        component={PromoVideo}
        durationInFrames={1410}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/fonts.ts src/design.ts src/Root.tsx
git commit -m "feat(promo): install lucide-react, load 3 fonts, create design tokens, extend to 1410 frames"
```

---

### Task 2: Update RingGauge to dark theme with label support

**Files:**
- Modify: `src/components/RingGauge.tsx`

- [ ] **Step 1: Replace `src/components/RingGauge.tsx`**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C, monoFont } from "../design";

interface RingGaugeProps {
  size: number;
  fillPercent: number;
  color?: string;
  trackColor?: string;
  strokeWidth?: number;
  startFrame?: number;
  durationFrames?: number;
  label?: string;
  sublabel?: string;
}

export const RingGauge: React.FC<RingGaugeProps> = ({
  size,
  fillPercent,
  color = C.cyan,
  trackColor = C.line,
  strokeWidth = 12,
  startFrame = 0,
  durationFrames = 45,
  label,
  sublabel,
}) => {
  const frame = useCurrentFrame();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const progress = interpolate(
    frame,
    [startFrame, startFrame + durationFrames],
    [0, fillPercent / 100],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }
  );

  const dashoffset = circumference * (1 - progress);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={trackColor} strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashoffset}
        />
      </svg>
      {label && (
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: monoFont, fontSize: 18, fontWeight: 700, color }}>
            {label}
          </div>
          {sublabel && (
            <div style={{ fontFamily: monoFont, fontSize: 12, fontWeight: 600, color: C.textMute, marginTop: 2 }}>
              {sublabel}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/RingGauge.tsx
git commit -m "feat(promo): update RingGauge to dark theme with mono label support"
```

---

### Task 3: Create CalendarStrip component

**Files:**
- Create: `src/components/CalendarStrip.tsx`

- [ ] **Step 1: Create `src/components/CalendarStrip.tsx`**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C, monoFont } from "../design";

export interface DayData {
  day: string;
  date: number;
  hasSession: boolean;
  discipline?: "swim" | "bike" | "run" | "gym";
  isToday: boolean;
}

interface CalendarStripProps {
  days: DayData[];
  startFrame?: number;
}

const DISCIPLINE_COLORS: Record<string, string> = {
  swim: C.cyan,
  bike: C.amber,
  run: C.coral,
  gym: C.success,
};

export const CalendarStrip: React.FC<CalendarStripProps> = ({ days, startFrame = 0 }) => {
  const frame = useCurrentFrame();

  const opacity = interpolate(frame, [startFrame, startFrame + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div style={{ display: "flex", gap: 8, opacity, width: 860 }}>
      {days.map((d, i) => {
        const dotColor = d.discipline ? DISCIPLINE_COLORS[d.discipline] : C.textMute;
        return (
          <div
            key={i}
            style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}
          >
            <div style={{ fontFamily: monoFont, fontSize: 10, fontWeight: 600, color: C.textMute }}>
              {d.day}
            </div>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: d.isToday ? C.cyan : "transparent",
                border: d.isToday ? "none" : `1.5px solid ${d.hasSession ? dotColor : C.line}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {d.isToday ? (
                <span style={{ fontFamily: monoFont, fontSize: 11, fontWeight: 700, color: C.bg }}>
                  {d.date}
                </span>
              ) : d.hasSession ? (
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: dotColor }} />
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/CalendarStrip.tsx
git commit -m "feat(promo): add CalendarStrip component with discipline dot colors"
```

---

### Task 4: Create EventTile component

**Files:**
- Create: `src/components/EventTile.tsx`

- [ ] **Step 1: Create `src/components/EventTile.tsx`**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C, bodyFont } from "../design";

interface EventTileProps {
  label: string;
  sublabel: string;
  icon: React.ReactNode;
  accentColor: string;
  enterFrame: number;
  selectionFrame: number;
  isWinner: boolean;
}

export const EventTile: React.FC<EventTileProps> = ({
  label,
  sublabel,
  icon,
  accentColor,
  enterFrame,
  selectionFrame,
  isWinner,
}) => {
  const frame = useCurrentFrame();

  const enterProgress = interpolate(frame, [enterFrame, enterFrame + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const dimOpacity = !isWinner
    ? interpolate(frame, [selectionFrame, selectionFrame + 20], [1, 0.35], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.in(Easing.cubic),
      })
    : 1;

  const glowOpacity = isWinner
    ? interpolate(frame, [selectionFrame, selectionFrame + 25], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      })
    : 0;

  const checkOpacity = isWinner
    ? interpolate(frame, [selectionFrame + 12, selectionFrame + 28], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      })
    : 0;

  const borderColor = isWinner && frame >= selectionFrame ? C.cyan : C.line;

  return (
    <div
      style={{
        width: 440,
        height: 140,
        background: C.bg2,
        borderRadius: 16,
        border: `1.5px solid ${borderColor}`,
        boxShadow: glowOpacity > 0 ? `0 0 ${24 * glowOpacity}px rgba(0,212,255,${0.35 * glowOpacity})` : "none",
        padding: "20px 24px",
        display: "flex",
        alignItems: "center",
        gap: 16,
        transform: `translateY(${(1 - enterProgress) * 60}px)`,
        opacity: enterProgress * dimOpacity,
        position: "relative",
      }}
    >
      <div style={{ color: accentColor, flexShrink: 0 }}>{icon}</div>
      <div>
        <div style={{ fontFamily: bodyFont, fontSize: 18, fontWeight: 700, color: C.text }}>{label}</div>
        <div style={{ fontFamily: bodyFont, fontSize: 13, color: C.textMute, marginTop: 4 }}>{sublabel}</div>
      </div>
      {isWinner && (
        <div
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            width: 22,
            height: 22,
            borderRadius: "50%",
            background: C.cyan,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: checkOpacity,
          }}
        >
          <span style={{ color: C.bg, fontSize: 12, fontWeight: 700, lineHeight: 1 }}>✓</span>
        </div>
      )}
    </div>
  );
};
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/EventTile.tsx
git commit -m "feat(promo): add EventTile component with entrance and selection animations"
```

---

### Task 5: Update Intro scene to dark theme

**Files:**
- Modify: `src/scenes/Intro.tsx`

- [ ] **Step 1: Replace `src/scenes/Intro.tsx`**

```tsx
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, headingFont } from "../design";

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();

  const opacity = interpolate(frame, [0, 20, 50, 60], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const scale = interpolate(frame, [0, 20], [0.88, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", display: "flex" }}>
      <span
        style={{
          fontFamily: headingFont,
          fontSize: 80,
          fontWeight: 800,
          letterSpacing: "-0.02em",
          color: C.text,
          opacity,
          transform: `scale(${scale})`,
          display: "block",
        }}
      >
        TRAINPATH
      </span>
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Temporarily replace `src/Composition.tsx` with:

```tsx
import { AbsoluteFill } from "remotion";
import { C, bodyFont } from "./design";
import { Intro } from "./scenes/Intro";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: bodyFont }}>
      <Intro />
    </AbsoluteFill>
  );
};
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/scenes/Intro.tsx src/Composition.tsx
git commit -m "feat(promo): update Intro scene to dark theme with Space Grotesk wordmark"
```

---

### Task 6: Create EventPicker scene

**Files:**
- Create: `src/scenes/EventPicker.tsx`

- [ ] **Step 1: Create `src/scenes/EventPicker.tsx`**

```tsx
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Waves, Bike, Footprints, Dumbbell } from "lucide-react";
import { C, bodyFont, monoFont } from "../design";
import { WordByWord } from "../components/WordByWord";
import { EventTile } from "../components/EventTile";

const SELECTION_FRAME = 210;
const LABEL_FRAME = 242;

interface EventDef {
  label: string;
  sublabel: string;
  icon: React.ReactNode;
  color: string;
  isWinner: boolean;
}

const EVENTS: EventDef[] = [
  { label: "IRONMAN",     sublabel: "Full distance tri", icon: <Waves size={32} />,     color: C.cyan,    isWinner: true  },
  { label: "OLYMPIC TRI", sublabel: "Sprint/Olympic",    icon: <Bike size={32} />,      color: C.amber,   isWinner: false },
  { label: "MARATHON",    sublabel: "Road running",      icon: <Footprints size={32} />, color: C.coral,   isWinner: false },
  { label: "HALF-IM",     sublabel: "70.3 distance",     icon: <Dumbbell size={32} />,  color: C.success, isWinner: false },
];

export const EventPicker: React.FC = () => {
  const frame = useCurrentFrame();

  const labelOpacity = interpolate(frame, [LABEL_FRAME, LABEL_FRAME + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const sceneExitOpacity = interpolate(frame, [285, 300], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 40,
        padding: "0 80px",
        opacity: sceneExitOpacity,
      }}
    >
      <WordByWord
        text="What's your race?"
        startFrame={65}
        staggerFrames={4}
        style={{
          fontFamily: bodyFont,
          fontSize: 48,
          fontWeight: 700,
          color: C.text,
          textAlign: "center",
          lineHeight: 1.2,
        }}
      />
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          width: 896,
          justifyContent: "center",
        }}
      >
        {EVENTS.map((ev, i) => (
          <EventTile
            key={ev.label}
            label={ev.label}
            sublabel={ev.sublabel}
            icon={ev.icon}
            accentColor={ev.color}
            enterFrame={100 + i * 12}
            selectionFrame={SELECTION_FRAME}
            isWinner={ev.isWinner}
          />
        ))}
      </div>
      <div style={{ opacity: labelOpacity, textAlign: "center" }}>
        <span
          style={{
            fontFamily: monoFont,
            fontSize: 16,
            fontWeight: 600,
            color: C.cyan,
            letterSpacing: "0.06em",
          }}
        >
          IRONMAN GOA · NOV 2026
        </span>
      </div>
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `src/Composition.tsx` with:

```tsx
import { AbsoluteFill } from "remotion";
import { C, bodyFont } from "./design";
import { EventPicker } from "./scenes/EventPicker";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: bodyFont }}>
      <EventPicker />
    </AbsoluteFill>
  );
};
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/scenes/EventPicker.tsx src/Composition.tsx
git commit -m "feat(promo): add EventPicker scene with staggered tiles and selection animation"
```

---

### Task 7: Create PlanGeneration scene

**Files:**
- Create: `src/scenes/PlanGeneration.tsx`

- [ ] **Step 1: Create `src/scenes/PlanGeneration.tsx`**

```tsx
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, headingFont, monoFont, bodyFont } from "../design";

const AVATAR_FRAME = 310;
const CARD_FRAME = 322;
const PHASES = [
  { label: "BASE", weeks: "Wk 1–8", color: C.textMute },
  { label: "BUILD", weeks: "Wk 9–16", color: C.amber },
  { label: "PEAK", weeks: "Wk 17–20", color: C.coral },
  { label: "TAPER", weeks: "Wk 21–24", color: C.cyan },
] as const;
const PHASE_START = 382;
const PHASE_STAGGER = 35;
const PLAN_EXIT_FRAME = 520;
const COUNTDOWN_FRAME = 548;

export const PlanGeneration: React.FC = () => {
  const frame = useCurrentFrame();

  // Phase 1: coach card + rows
  const avatarOpacity = interpolate(frame, [AVATAR_FRAME, AVATAR_FRAME + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const avatarX = interpolate(frame, [AVATAR_FRAME, AVATAR_FRAME + 25], [-80, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const cardProgress = interpolate(frame, [CARD_FRAME, CARD_FRAME + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const cardY = (1 - cardProgress) * 60;
  const cardOpacity = cardProgress;

  const planContentOpacity = interpolate(frame, [PLAN_EXIT_FRAME, PLAN_EXIT_FRAME + 25], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  // Phase 2: countdown
  const countdownOpacity = interpolate(frame, [COUNTDOWN_FRAME, COUNTDOWN_FRAME + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const countValue = Math.round(
    interpolate(frame, [COUNTDOWN_FRAME + 5, COUNTDOWN_FRAME + 35], [0, 47], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    })
  );
  const raceNameOpacity = interpolate(frame, [COUNTDOWN_FRAME + 20, COUNTDOWN_FRAME + 38], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const sceneExitOpacity = interpolate(frame, [585, 600], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 28,
        padding: "0 80px",
        opacity: sceneExitOpacity,
      }}
    >
      {/* Phase 1: coach card content */}
      <div style={{ opacity: planContentOpacity, display: "flex", flexDirection: "column", gap: 24, width: 860 }}>
        {/* Avatar row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            opacity: avatarOpacity,
            transform: `translateX(${avatarX}px)`,
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: `rgba(0,212,255,0.2)`,
              border: `1.5px solid ${C.cyan}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <span style={{ fontFamily: monoFont, fontSize: 10, fontWeight: 700, color: C.cyan }}>AI</span>
          </div>
          <span
            style={{
              fontFamily: monoFont,
              fontSize: 13,
              fontWeight: 700,
              color: C.cyan,
              letterSpacing: "0.08em",
              textTransform: "uppercase" as const,
            }}
          >
            COACH · TRAINPATH AI
          </span>
        </div>

        {/* Chat card */}
        <div
          style={{
            background: C.bg2,
            border: `1px solid ${C.line}`,
            borderRadius: 20,
            padding: "24px 28px",
            transform: `translateY(${cardY}px)`,
            opacity: cardOpacity,
          }}
        >
          <p
            style={{
              fontFamily: bodyFont,
              fontSize: 20,
              color: C.textDim,
              fontStyle: "italic",
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            "Analysing your race date and fitness history…"
          </p>
        </div>

        {/* Phase rows */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {PHASES.map((phase, i) => {
            const rowStart = PHASE_START + i * PHASE_STAGGER;
            const rowOpacity = interpolate(frame, [rowStart, rowStart + 18], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.out(Easing.cubic),
            });
            const rowX = interpolate(frame, [rowStart, rowStart + 25], [80, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            });
            return (
              <div
                key={phase.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  background: C.bg2,
                  border: `1px solid ${C.line}`,
                  borderRadius: 12,
                  padding: "14px 20px",
                  opacity: rowOpacity,
                  transform: `translateX(${rowX}px)`,
                }}
              >
                <div
                  style={{
                    width: 4,
                    height: 32,
                    borderRadius: 2,
                    background: phase.color,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{ fontFamily: monoFont, fontSize: 16, fontWeight: 700, color: C.text, flex: 1 }}
                >
                  {phase.label}
                </span>
                <span style={{ fontFamily: bodyFont, fontSize: 14, color: C.textMute }}>
                  {phase.weeks}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Phase 2: countdown */}
      <div
        style={{
          position: "absolute",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          opacity: countdownOpacity,
        }}
      >
        <span
          style={{
            fontFamily: monoFont,
            fontSize: 96,
            fontWeight: 700,
            color: C.cyan,
            lineHeight: 1,
          }}
        >
          {countValue}
        </span>
        <span
          style={{
            fontFamily: monoFont,
            fontSize: 14,
            fontWeight: 600,
            color: C.textMute,
            letterSpacing: "0.1em",
          }}
        >
          DAYS TO RACE
        </span>
        <span
          style={{
            fontFamily: headingFont,
            fontSize: 28,
            fontWeight: 700,
            color: C.text,
            marginTop: 8,
            opacity: raceNameOpacity,
          }}
        >
          IRONMAN GOA
        </span>
      </div>
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `src/Composition.tsx` with:

```tsx
import { AbsoluteFill } from "remotion";
import { C, bodyFont } from "./design";
import { PlanGeneration } from "./scenes/PlanGeneration";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: bodyFont }}>
      <PlanGeneration />
    </AbsoluteFill>
  );
};
```

Scrub frames 310–600 in Remotion Studio:
- 310–340: coach avatar slides in from left
- 322–352: chat card slides up
- 382–520: phase rows slide in from right, staggered
- 548–583: countdown counts up 0→47, IRONMAN GOA fades in below

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/scenes/PlanGeneration.tsx src/Composition.tsx
git commit -m "feat(promo): add PlanGeneration scene with coach card, phase rows, and countdown"
```

---

### Task 8: Create TodayScene

**Files:**
- Create: `src/scenes/TodayScene.tsx`

- [ ] **Step 1: Create `src/scenes/TodayScene.tsx`**

```tsx
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, bodyFont } from "../design";
import { WordByWord } from "../components/WordByWord";
import { RingGauge } from "../components/RingGauge";
import { CalendarStrip, DayData } from "../components/CalendarStrip";

const QUESTION_START = 605;
const CARD_ENTER = 650;
const CARD_EXIT = 800;
const CALENDAR_START = 710;

const CALENDAR_DAYS: DayData[] = [
  { day: "MON", date: 20, hasSession: true,  discipline: "swim", isToday: false },
  { day: "TUE", date: 21, hasSession: true,  discipline: "bike", isToday: true  },
  { day: "WED", date: 22, hasSession: false, discipline: undefined, isToday: false },
  { day: "THU", date: 23, hasSession: true,  discipline: "run",  isToday: false },
  { day: "FRI", date: 24, hasSession: false, discipline: undefined, isToday: false },
  { day: "SAT", date: 25, hasSession: true,  discipline: "bike", isToday: false },
  { day: "SUN", date: 26, hasSession: false, discipline: undefined, isToday: false },
];

export const TodayScene: React.FC = () => {
  const frame = useCurrentFrame();

  const cardEnterProgress = interpolate(frame, [CARD_ENTER, CARD_ENTER + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const cardExitOpacity = interpolate(frame, [CARD_EXIT, CARD_EXIT + 20], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  const sceneExitOpacity = interpolate(frame, [825, 840], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 40,
        padding: "0 80px",
        opacity: sceneExitOpacity,
      }}
    >
      <WordByWord
        text="What am I doing today?"
        startFrame={QUESTION_START}
        staggerFrames={4}
        style={{
          fontFamily: bodyFont,
          fontSize: 52,
          fontWeight: 700,
          color: C.text,
          textAlign: "center",
          lineHeight: 1.2,
        }}
      />

      {/* Today card */}
      <div
        style={{
          width: 860,
          background: C.bg2,
          border: `1px solid ${C.line}`,
          borderRadius: 24,
          padding: "28px 32px 28px 48px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          transform: `translateY(${(1 - cardEnterProgress) * 80}px)`,
          opacity: cardEnterProgress * cardExitOpacity,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 6,
            height: 56,
            background: C.amber,
            borderRadius: "0 0 4px 0",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: `rgba(255,176,32,0.15)`,
              border: `1px solid rgba(255,176,32,0.3)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {/* Bike icon simplified SVG */}
            <svg width="24" height="20" viewBox="0 0 24 20" fill="none">
              <circle cx="5" cy="15" r="4" stroke={C.amber} strokeWidth="2" fill="none"/>
              <circle cx="19" cy="15" r="4" stroke={C.amber} strokeWidth="2" fill="none"/>
              <path d="M5 15L9 7H15L19 15" stroke={C.amber} strokeWidth="2" strokeLinecap="round" fill="none"/>
              <path d="M9 7L12 4H15" stroke={C.amber} strokeWidth="2" strokeLinecap="round" fill="none"/>
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: bodyFont, fontSize: 28, fontWeight: 700, color: C.text }}>
              Zone 2 Bike
            </div>
            <div style={{ fontFamily: bodyFont, fontSize: 16, color: C.textDim, marginTop: 6 }}>
              Tuesday · 60 min · RPE 3
            </div>
          </div>
        </div>
        <RingGauge
          size={120}
          fillPercent={100}
          color={C.amber}
          startFrame={CARD_ENTER + 15}
          durationFrames={45}
        />
      </div>

      {/* Calendar strip */}
      <CalendarStrip days={CALENDAR_DAYS} startFrame={CALENDAR_START} />
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `src/Composition.tsx` with:

```tsx
import { AbsoluteFill } from "remotion";
import { C, bodyFont } from "./design";
import { TodayScene } from "./scenes/TodayScene";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: bodyFont }}>
      <TodayScene />
    </AbsoluteFill>
  );
};
```

Scrub frames 600–840 in Studio:
- 605–630: question words fade in one by one
- 650–680: card slides up with amber accent
- 665–710: amber ring fills to 100%
- 710–730: calendar strip fades in with discipline dots

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/scenes/TodayScene.tsx src/Composition.tsx
git commit -m "feat(promo): add TodayScene with amber card, ring fill, and calendar strip"
```

---

### Task 9: Create WeeklyScene

**Files:**
- Create: `src/scenes/WeeklyScene.tsx`

- [ ] **Step 1: Create `src/scenes/WeeklyScene.tsx`**

```tsx
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, bodyFont, monoFont } from "../design";
import { WordByWord } from "../components/WordByWord";
import { RingGauge } from "../components/RingGauge";

const QUESTION_START = 845;
const RINGS_START = 882;
const COMPLIANCE_START = 1002;
const RINGS_EXIT = 1082;

const RINGS = [
  { fill: 45, color: C.cyan,    label: "3.2 km",     sublabel: "SWIM" },
  { fill: 70, color: C.amber,   label: "82 km",      sublabel: "BIKE" },
  { fill: 55, color: C.coral,   label: "24 km",      sublabel: "RUN"  },
  { fill: 80, color: C.success, label: "3 sessions", sublabel: "GYM"  },
] as const;

export const WeeklyScene: React.FC = () => {
  const frame = useCurrentFrame();

  const ringsExitOpacity = interpolate(frame, [RINGS_EXIT, RINGS_EXIT + 20], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  const complianceOpacity = interpolate(frame, [COMPLIANCE_START, COMPLIANCE_START + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const sceneExitOpacity = interpolate(frame, [1095, 1110], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 48,
        padding: "0 80px",
        opacity: sceneExitOpacity,
      }}
    >
      <WordByWord
        text="Am I on track?"
        startFrame={QUESTION_START}
        staggerFrames={4}
        style={{
          fontFamily: bodyFont,
          fontSize: 52,
          fontWeight: 700,
          color: C.text,
          textAlign: "center",
          lineHeight: 1.2,
        }}
      />

      <div
        style={{
          display: "flex",
          justifyContent: "space-around",
          width: 860,
          background: C.bg2,
          border: `1px solid ${C.line}`,
          borderRadius: 24,
          padding: 40,
          opacity: ringsExitOpacity,
        }}
      >
        {RINGS.map((ring, i) => (
          <RingGauge
            key={ring.sublabel}
            size={160}
            fillPercent={ring.fill}
            color={ring.color}
            startFrame={RINGS_START + i * 8}
            durationFrames={45}
            label={ring.label}
            sublabel={ring.sublabel}
          />
        ))}
      </div>

      <div style={{ opacity: complianceOpacity, textAlign: "center" }}>
        <div style={{ fontFamily: monoFont, fontSize: 52, fontWeight: 700, color: C.success }}>
          87%
        </div>
        <div
          style={{
            fontFamily: monoFont,
            fontSize: 13,
            fontWeight: 600,
            color: C.textMute,
            letterSpacing: "0.1em",
            marginTop: 6,
          }}
        >
          WEEKLY COMPLIANCE
        </div>
      </div>
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `src/Composition.tsx` with:

```tsx
import { AbsoluteFill } from "remotion";
import { C, bodyFont } from "./design";
import { WeeklyScene } from "./scenes/WeeklyScene";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: bodyFont }}>
      <WeeklyScene />
    </AbsoluteFill>
  );
};
```

Scrub frames 840–1110: question appears, 4 rings fill in staggered order (Swim→Bike→Run→Gym), compliance stat fades in below.

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/scenes/WeeklyScene.tsx src/Composition.tsx
git commit -m "feat(promo): add WeeklyScene with staggered discipline rings and compliance stat"
```

---

### Task 10: Create InsightsScene

**Files:**
- Create: `src/scenes/InsightsScene.tsx`

- [ ] **Step 1: Create `src/scenes/InsightsScene.tsx`**

```tsx
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, bodyFont, monoFont } from "../design";
import { WordByWord } from "../components/WordByWord";

const QUESTION_START = 1115;
const CARD_ENTER = 1152;
const QUOTE_START = 1192;
const BADGE_START = 1222;
const CARD_EXIT = 1262;

export const InsightsScene: React.FC = () => {
  const frame = useCurrentFrame();

  const cardEnterProgress = interpolate(frame, [CARD_ENTER, CARD_ENTER + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const cardExitOpacity = interpolate(frame, [CARD_EXIT, CARD_EXIT + 20], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  const badgeOpacity = interpolate(frame, [BADGE_START, BADGE_START + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const sceneExitOpacity = interpolate(frame, [1278, 1292], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 40,
        padding: "0 80px",
        opacity: sceneExitOpacity,
      }}
    >
      <WordByWord
        text="Is my coach telling the truth?"
        startFrame={QUESTION_START}
        staggerFrames={4}
        style={{
          fontFamily: bodyFont,
          fontSize: 48,
          fontWeight: 700,
          color: C.text,
          textAlign: "center",
          lineHeight: 1.2,
        }}
      />

      <div
        style={{
          width: 860,
          background: C.bg3,
          border: `1px solid ${C.line}`,
          borderRadius: 24,
          padding: 36,
          transform: `translateY(${(1 - cardEnterProgress) * 80}px)`,
          opacity: cardEnterProgress * cardExitOpacity,
        }}
      >
        {/* Coach header */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: `rgba(0,212,255,0.2)`,
              border: `1.5px solid ${C.cyan}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <span style={{ fontFamily: monoFont, fontSize: 10, fontWeight: 700, color: C.cyan }}>AI</span>
          </div>
          <span
            style={{
              fontFamily: monoFont,
              fontSize: 13,
              fontWeight: 700,
              color: C.cyan,
              letterSpacing: "0.08em",
              textTransform: "uppercase" as const,
            }}
          >
            COACH
          </span>
          <span style={{ fontFamily: bodyFont, fontSize: 13, color: C.textMute }}>· TRAINPATH AI</span>
        </div>

        {/* Quote */}
        <WordByWord
          text="Your bike volume is up 23% this week — consider an easy spin Thursday."
          startFrame={QUOTE_START}
          staggerFrames={3}
          style={{
            fontFamily: bodyFont,
            fontSize: 22,
            color: C.text,
            fontStyle: "italic",
            lineHeight: 1.55,
          }}
        />

        {/* Data badge */}
        <div style={{ marginTop: 20, opacity: badgeOpacity }}>
          <span
            style={{
              display: "inline-block",
              background: `rgba(255,176,32,0.15)`,
              border: `1px solid ${C.amber}`,
              borderRadius: 20,
              padding: "5px 14px",
              fontFamily: monoFont,
              fontSize: 12,
              fontWeight: 700,
              color: C.amber,
              letterSpacing: "0.06em",
            }}
          >
            +23% BIKE VOL
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `src/Composition.tsx` with:

```tsx
import { AbsoluteFill } from "remotion";
import { C, bodyFont } from "./design";
import { InsightsScene } from "./scenes/InsightsScene";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: bodyFont }}>
      <InsightsScene />
    </AbsoluteFill>
  );
};
```

Scrub frames 1110–1290: question appears, coach card slides up, quote types in word-by-word, amber badge fades in.

- [ ] **Step 3: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/scenes/InsightsScene.tsx src/Composition.tsx
git commit -m "feat(promo): add InsightsScene with AI chat card and data badge"
```

---

### Task 11: Update Outro scene to dark theme

**Files:**
- Modify: `src/scenes/Outro.tsx`

- [ ] **Step 1: Replace `src/scenes/Outro.tsx`**

```tsx
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, headingFont, bodyFont } from "../design";

export const Outro: React.FC<{ startFrame: number }> = ({ startFrame }) => {
  const frame = useCurrentFrame();

  const logoProgress = interpolate(frame, [startFrame, startFrame + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const taglineOpacity = interpolate(frame, [startFrame + 15, startFrame + 35], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const subtitleOpacity = interpolate(frame, [startFrame + 30, startFrame + 50], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 28,
      }}
    >
      <span
        style={{
          fontFamily: headingFont,
          fontSize: 80,
          fontWeight: 800,
          letterSpacing: "-0.02em",
          color: C.text,
          opacity: logoProgress,
          transform: `scale(${0.88 + 0.12 * logoProgress})`,
          display: "block",
        }}
      >
        TRAINPATH
      </span>
      <span
        style={{
          fontFamily: bodyFont,
          fontSize: 30,
          fontWeight: 400,
          color: C.text,
          opacity: taglineOpacity,
        }}
      >
        Your race. Your data. Your rules.
      </span>
      <span
        style={{
          fontFamily: bodyFont,
          fontSize: 18,
          color: C.textMute,
          letterSpacing: "0.06em",
          opacity: subtitleOpacity,
        }}
      >
        Self-hosted · Open source
      </span>
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/scenes/Outro.tsx
git commit -m "feat(promo): update Outro scene to dark theme with C colors"
```

---

### Task 12: Delete old cards, wire final Composition.tsx, render verification

**Files:**
- Delete: `src/cards/TodayCard.tsx`
- Delete: `src/cards/WeeklyRingsCard.tsx`
- Delete: `src/cards/AICoachCard.tsx`
- Modify: `src/Composition.tsx`

- [ ] **Step 1: Delete old card files**

```bash
rm src/cards/TodayCard.tsx src/cards/WeeklyRingsCard.tsx src/cards/AICoachCard.tsx
```

Expected: the three files are gone; `src/cards/` directory is now empty (delete it too):

```bash
rmdir src/cards
```

- [ ] **Step 2: Replace `src/Composition.tsx` with full orchestration**

```tsx
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C, bodyFont } from "./design";
import { Intro } from "./scenes/Intro";
import { EventPicker } from "./scenes/EventPicker";
import { PlanGeneration } from "./scenes/PlanGeneration";
import { TodayScene } from "./scenes/TodayScene";
import { WeeklyScene } from "./scenes/WeeklyScene";
import { InsightsScene } from "./scenes/InsightsScene";
import { Outro } from "./scenes/Outro";

export const PromoVideo: React.FC = () => {
  const frame = useCurrentFrame();

  const showIntro       = frame < 65;
  const showEventPicker = frame >= 55  && frame < 310;
  const showPlanGen     = frame >= 292 && frame < 610;
  const showToday       = frame >= 592 && frame < 850;
  const showWeekly      = frame >= 832 && frame < 1120;
  const showInsights    = frame >= 1102 && frame < 1300;
  const showOutro       = frame >= 1282;

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: bodyFont }}>
      {showIntro       && <Intro />}
      {showEventPicker && <EventPicker />}
      {showPlanGen     && <PlanGeneration />}
      {showToday       && <TodayScene />}
      {showWeekly      && <WeeklyScene />}
      {showInsights    && <InsightsScene />}
      {showOutro       && <Outro startFrame={1290} />}
    </AbsoluteFill>
  );
};
```

- [ ] **Step 3: TypeScript check**

```bash
npm run lint
```

Expected: no errors.

- [ ] **Step 4: Render still at frame 150 (EventPicker with tiles visible)**

```bash
mkdir -p out && npx remotion still PromoVideo --frame=150 --scale=0.25 out/still-150.jpeg
```

Expected: `out/still-150.jpeg` shows 4 event tiles on dark background with the question text above.

- [ ] **Step 5: Render still at frame 480 (PlanGeneration — all phase rows visible)**

```bash
npx remotion still PromoVideo --frame=480 --scale=0.25 out/still-480.jpeg
```

Expected: coach avatar, chat card, and all 4 phase rows (BASE/BUILD/PEAK/TAPER) visible on dark background.

- [ ] **Step 6: Render still at frame 960 (WeeklyScene — all 4 rings partially filled)**

```bash
npx remotion still PromoVideo --frame=960 --scale=0.25 out/still-960.jpeg
```

Expected: 4 discipline rings in cyan/amber/coral/green at various fill levels, compliance stat visible below.

- [ ] **Step 7: Final commit**

```bash
git add src/Composition.tsx
git rm src/cards/TodayCard.tsx src/cards/WeeklyRingsCard.tsx src/cards/AICoachCard.tsx
git commit -m "feat(promo): wire full 7-scene PromoVideo, remove old card files"
```
