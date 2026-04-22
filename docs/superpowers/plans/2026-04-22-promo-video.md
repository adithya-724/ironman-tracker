# TRAINPATH Promo Video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 30-second Instagram Reel (1080×1920) in the existing `promo-video/` Remotion scaffold that promotes TRAINPATH via a three-question hook with animated UI cards.

**Architecture:** All scenes render inside a single `PromoVideo` composition that gates visibility by absolute frame number. Reusable `RingGauge` and `WordByWord` primitives are consumed by card and scene components. All motion uses `interpolate()` with Bézier easing — no CSS transitions, no Tailwind animation classes (both are forbidden in Remotion).

**Tech Stack:** Remotion 4.0.451, React 19, TypeScript 5.9, `@remotion/google-fonts` (Inter)

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Modify | `promo-video/src/Root.tsx` | Set 1080×1920, 900 frames, id "PromoVideo" |
| Modify | `promo-video/src/Composition.tsx` | Main `PromoVideo` orchestrator |
| Create | `promo-video/src/fonts.ts` | Load Inter at module scope |
| Create | `promo-video/src/components/RingGauge.tsx` | Animated SVG ring |
| Create | `promo-video/src/components/WordByWord.tsx` | Staggered word opacity |
| Create | `promo-video/src/scenes/Intro.tsx` | Wordmark fade-in / fade-out |
| Create | `promo-video/src/scenes/QuestionScene.tsx` | Question text + card layout |
| Create | `promo-video/src/scenes/Outro.tsx` | Logo + tagline outro |
| Create | `promo-video/src/cards/TodayCard.tsx` | Today workout card |
| Create | `promo-video/src/cards/WeeklyRingsCard.tsx` | 4-ring discipline card |
| Create | `promo-video/src/cards/AICoachCard.tsx` | AI coach quote card |

## Frame Timeline

| Scene | Absolute frames | Duration |
|-------|----------------|----------|
| Intro | 0–70 | ~2.3s |
| Q1 "What am I doing today?" | 60–310 | ~8s |
| Q2 "Am I on track?" | 300–560 | ~8s |
| Q3 "Is my coach telling the truth?" | 540–800 | ~8s |
| Outro | 780–900 | ~4s |

---

### Task 1: Install @remotion/google-fonts and update Root.tsx

**Files:**
- Modify: `promo-video/src/Root.tsx`

- [ ] **Step 1: Install the font package**

```bash
cd promo-video && npx remotion add @remotion/google-fonts
```

Expected: `@remotion/google-fonts` added to `promo-video/package.json` dependencies.

- [ ] **Step 2: Update Root.tsx**

Replace the entire file:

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
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd promo-video && npm run lint
```

Expected: no errors.

- [ ] **Step 4: Commit**

```bash
cd promo-video && git add package.json package-lock.json src/Root.tsx && git commit -m "feat(promo): scaffold 1080x1920 900-frame PromoVideo composition"
```

---

### Task 2: Create fonts.ts and stub Composition.tsx

**Files:**
- Create: `promo-video/src/fonts.ts`
- Modify: `promo-video/src/Composition.tsx`

- [ ] **Step 1: Create fonts.ts**

```ts
import { loadFont } from "@remotion/google-fonts/Inter";

export const { fontFamily } = loadFont("normal", {
  weights: ["400", "600", "700", "800"],
  subsets: ["latin"],
});
```

- [ ] **Step 2: Stub Composition.tsx to verify font loads**

Replace the entire file:

```tsx
import { AbsoluteFill } from "remotion";
import { fontFamily } from "./fonts";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "#FFFFFF",
        fontFamily,
        alignItems: "center",
        justifyContent: "center",
        display: "flex",
      }}
    >
      <span style={{ fontSize: 72, fontWeight: 800, letterSpacing: "-0.02em", color: "#111111" }}>
        TRAINPATH
      </span>
    </AbsoluteFill>
  );
};
```

- [ ] **Step 3: Open Studio and verify Inter loads**

```bash
cd promo-video && npm run dev
```

Open http://localhost:3000, select "PromoVideo". The word "TRAINPATH" should render in Inter (no serifs, tight tracking). If it looks like a system fallback font, the `loadFont` call isn't working — check the package install from Task 1.

- [ ] **Step 4: Commit**

```bash
cd promo-video && git add src/fonts.ts src/Composition.tsx && git commit -m "feat(promo): load Inter font via @remotion/google-fonts"
```

---

### Task 3: Create RingGauge component

**Files:**
- Create: `promo-video/src/components/RingGauge.tsx`

- [ ] **Step 1: Create the component**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";

interface RingGaugeProps {
  size: number;
  fillPercent: number;
  color?: string;
  trackColor?: string;
  strokeWidth?: number;
  startFrame?: number;
  durationFrames?: number;
}

export const RingGauge: React.FC<RingGaugeProps> = ({
  size,
  fillPercent,
  color = "#2563EB",
  trackColor = "#E5E7EB",
  strokeWidth = 12,
  startFrame = 0,
  durationFrames = 45,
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
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashoffset}
      />
    </svg>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `promo-video/src/Composition.tsx`:

```tsx
import { AbsoluteFill } from "remotion";
import { fontFamily } from "./fonts";
import { RingGauge } from "./components/RingGauge";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "#FFFFFF",
        fontFamily,
        alignItems: "center",
        justifyContent: "center",
        display: "flex",
      }}
    >
      <RingGauge size={160} fillPercent={70} startFrame={0} durationFrames={45} />
    </AbsoluteFill>
  );
};
```

In Remotion Studio, scrub from frame 0 to 45 — the ring should animate from empty to 70% filled in blue on a grey track.

- [ ] **Step 3: Commit**

```bash
cd promo-video && git add src/components/RingGauge.tsx src/Composition.tsx && git commit -m "feat(promo): add animated RingGauge SVG component"
```

---

### Task 4: Create WordByWord component

**Files:**
- Create: `promo-video/src/components/WordByWord.tsx`

- [ ] **Step 1: Create the component**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";

interface WordByWordProps {
  text: string;
  startFrame?: number;
  staggerFrames?: number;
  style?: React.CSSProperties;
}

export const WordByWord: React.FC<WordByWordProps> = ({
  text,
  startFrame = 0,
  staggerFrames = 4,
  style,
}) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");

  return (
    <div style={style}>
      {words.map((word, i) => {
        const wordStart = startFrame + i * staggerFrames;
        const opacity = interpolate(frame, [wordStart, wordStart + 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });
        return (
          <span key={i} style={{ opacity, display: "inline-block", marginRight: "0.3em" }}>
            {word}
          </span>
        );
      })}
    </div>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `promo-video/src/Composition.tsx`:

```tsx
import { AbsoluteFill } from "remotion";
import { fontFamily } from "./fonts";
import { WordByWord } from "./components/WordByWord";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "#FFFFFF",
        fontFamily,
        alignItems: "center",
        justifyContent: "center",
        display: "flex",
        padding: "0 80px",
      }}
    >
      <WordByWord
        text="What am I doing today?"
        startFrame={0}
        staggerFrames={4}
        style={{
          fontFamily,
          fontSize: 52,
          fontWeight: 700,
          color: "#111111",
          textAlign: "center",
          lineHeight: 1.2,
        }}
      />
    </AbsoluteFill>
  );
};
```

Scrub from frame 0 to 30 in Studio — 5 words ("What", "am", "I", "doing", "today?") should fade in one by one, 4 frames apart.

- [ ] **Step 3: Commit**

```bash
cd promo-video && git add src/components/WordByWord.tsx src/Composition.tsx && git commit -m "feat(promo): add staggered WordByWord text component"
```

---

### Task 5: Create Intro scene

**Files:**
- Create: `promo-video/src/scenes/Intro.tsx`

- [ ] **Step 1: Create the scene**

```tsx
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { fontFamily } from "../fonts";

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();

  const opacity = interpolate(frame, [0, 20, 45, 65], [0, 1, 1, 0], {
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
          fontFamily,
          fontSize: 72,
          fontWeight: 800,
          letterSpacing: "-0.02em",
          color: "#111111",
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

Replace `promo-video/src/Composition.tsx`:

```tsx
import { AbsoluteFill } from "remotion";
import { fontFamily } from "./fonts";
import { Intro } from "./scenes/Intro";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#FFFFFF", fontFamily }}>
      <Intro />
    </AbsoluteFill>
  );
};
```

Scrub frames 0–70: wordmark fades+scales in by frame 20, holds, then fades out by frame 65.

- [ ] **Step 3: Commit**

```bash
cd promo-video && git add src/scenes/Intro.tsx src/Composition.tsx && git commit -m "feat(promo): add Intro scene with wordmark entrance and fade-out"
```

---

### Task 6: Create TodayCard

**Files:**
- Create: `promo-video/src/cards/TodayCard.tsx`

- [ ] **Step 1: Create the card**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { fontFamily } from "../fonts";
import { RingGauge } from "../components/RingGauge";

interface TodayCardProps {
  startFrame: number;
  exitFrame: number;
}

export const TodayCard: React.FC<TodayCardProps> = ({ startFrame, exitFrame }) => {
  const frame = useCurrentFrame();

  const enterProgress = interpolate(frame, [startFrame, startFrame + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const exitOpacity = interpolate(frame, [exitFrame, exitFrame + 20], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <div
      style={{
        width: 860,
        background: "#FFFFFF",
        borderRadius: 24,
        boxShadow: "0 8px 32px rgba(0,0,0,0.10)",
        padding: "32px 32px 32px 48px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        transform: `translateY(${(1 - enterProgress) * 80}px)`,
        opacity: enterProgress * exitOpacity,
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
          background: "#2563EB",
          borderRadius: "0 0 4px 0",
        }}
      />
      <div>
        <div style={{ fontFamily, fontSize: 28, fontWeight: 700, color: "#111111" }}>
          Zone 2 Bike
        </div>
        <div style={{ fontFamily, fontSize: 18, color: "#6B7280", marginTop: 8 }}>
          Tuesday · 60 min
        </div>
      </div>
      <RingGauge size={120} fillPercent={100} startFrame={startFrame + 15} durationFrames={45} />
    </div>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `promo-video/src/Composition.tsx`:

```tsx
import { AbsoluteFill } from "remotion";
import { fontFamily } from "./fonts";
import { TodayCard } from "./cards/TodayCard";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "#FFFFFF",
        fontFamily,
        alignItems: "center",
        justifyContent: "center",
        display: "flex",
      }}
    >
      <TodayCard startFrame={0} exitFrame={200} />
    </AbsoluteFill>
  );
};
```

Scrub 0–30: card slides up from bottom. Scrub 15–60: ring fills blue. Scrub 200–220: card fades out.

- [ ] **Step 3: Commit**

```bash
cd promo-video && git add src/cards/TodayCard.tsx src/Composition.tsx && git commit -m "feat(promo): add TodayCard with slide-in and ring animation"
```

---

### Task 7: Create WeeklyRingsCard

**Files:**
- Create: `promo-video/src/cards/WeeklyRingsCard.tsx`

- [ ] **Step 1: Create the card**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { fontFamily } from "../fonts";
import { RingGauge } from "../components/RingGauge";

const RINGS = [
  { label: "Swim", stat: "3.2 km", fill: 45 },
  { label: "Bike", stat: "82 km", fill: 70 },
  { label: "Run", stat: "24 km", fill: 55 },
  { label: "Gym", stat: "3 sessions", fill: 80 },
] as const;

interface WeeklyRingsCardProps {
  startFrame: number;
  exitFrame: number;
}

export const WeeklyRingsCard: React.FC<WeeklyRingsCardProps> = ({ startFrame, exitFrame }) => {
  const frame = useCurrentFrame();

  const enterProgress = interpolate(frame, [startFrame, startFrame + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const exitOpacity = interpolate(frame, [exitFrame, exitFrame + 20], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <div
      style={{
        width: 860,
        background: "#FFFFFF",
        borderRadius: 24,
        boxShadow: "0 8px 32px rgba(0,0,0,0.10)",
        padding: 40,
        display: "flex",
        justifyContent: "space-around",
        alignItems: "center",
        transform: `translateY(${(1 - enterProgress) * 80}px)`,
        opacity: enterProgress * exitOpacity,
      }}
    >
      {RINGS.map((ring, i) => (
        <div
          key={ring.label}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}
        >
          <RingGauge
            size={160}
            fillPercent={ring.fill}
            startFrame={startFrame + 15 + i * 8}
            durationFrames={45}
          />
          <div style={{ fontFamily, fontSize: 18, fontWeight: 600, color: "#111111" }}>
            {ring.label}
          </div>
          <div style={{ fontFamily, fontSize: 15, color: "#6B7280" }}>{ring.stat}</div>
        </div>
      ))}
    </div>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `promo-video/src/Composition.tsx`:

```tsx
import { AbsoluteFill } from "remotion";
import { fontFamily } from "./fonts";
import { WeeklyRingsCard } from "./cards/WeeklyRingsCard";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "#FFFFFF",
        fontFamily,
        alignItems: "center",
        justifyContent: "center",
        display: "flex",
      }}
    >
      <WeeklyRingsCard startFrame={0} exitFrame={200} />
    </AbsoluteFill>
  );
};
```

Scrub 0–80: 4 rings fill in staggered order — Swim starts at frame 15, Bike at 23, Run at 31, Gym at 39. Each fills over 45 frames.

- [ ] **Step 3: Commit**

```bash
cd promo-video && git add src/cards/WeeklyRingsCard.tsx src/Composition.tsx && git commit -m "feat(promo): add WeeklyRingsCard with staggered ring animations"
```

---

### Task 8: Create AICoachCard

**Files:**
- Create: `promo-video/src/cards/AICoachCard.tsx`

- [ ] **Step 1: Create the card**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { fontFamily } from "../fonts";

interface AICoachCardProps {
  startFrame: number;
  exitFrame: number;
}

export const AICoachCard: React.FC<AICoachCardProps> = ({ startFrame, exitFrame }) => {
  const frame = useCurrentFrame();

  const enterProgress = interpolate(frame, [startFrame, startFrame + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const quoteOpacity = interpolate(frame, [startFrame + 40, startFrame + 55], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const exitOpacity = interpolate(frame, [exitFrame, exitFrame + 20], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <div
      style={{
        width: 860,
        background: "#F8FAFC",
        borderRadius: 24,
        boxShadow: "0 8px 32px rgba(0,0,0,0.10)",
        padding: 40,
        transform: `translateY(${(1 - enterProgress) * 80}px)`,
        opacity: enterProgress * exitOpacity,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: "#2563EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <span style={{ fontFamily, fontSize: 13, fontWeight: 700, color: "#FFFFFF" }}>AI</span>
        </div>
        <span
          style={{
            fontFamily,
            fontSize: 14,
            fontWeight: 700,
            color: "#2563EB",
            letterSpacing: "0.08em",
            textTransform: "uppercase" as const,
          }}
        >
          Coach
        </span>
        <span style={{ fontFamily, fontSize: 14, color: "#9CA3AF" }}>· TRAINPATH AI</span>
      </div>
      <p
        style={{
          fontFamily,
          fontSize: 22,
          color: "#111111",
          fontStyle: "italic",
          lineHeight: 1.5,
          margin: 0,
          opacity: quoteOpacity,
        }}
      >
        "Your bike volume is up 23% this week — consider an easy spin Thursday."
      </p>
    </div>
  );
};
```

- [ ] **Step 2: Smoke-test in Composition.tsx**

Replace `promo-video/src/Composition.tsx`:

```tsx
import { AbsoluteFill } from "remotion";
import { fontFamily } from "./fonts";
import { AICoachCard } from "./cards/AICoachCard";

export const PromoVideo: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "#FFFFFF",
        fontFamily,
        alignItems: "center",
        justifyContent: "center",
        display: "flex",
      }}
    >
      <AICoachCard startFrame={0} exitFrame={200} />
    </AbsoluteFill>
  );
};
```

Scrub 0–30: card slides up. Scrub 40–55: quote text fades in. Scrub 200–220: card fades out.

- [ ] **Step 3: Commit**

```bash
cd promo-video && git add src/cards/AICoachCard.tsx src/Composition.tsx && git commit -m "feat(promo): add AICoachCard with delayed quote reveal"
```

---

### Task 9: Create QuestionScene and Outro scenes

**Files:**
- Create: `promo-video/src/scenes/QuestionScene.tsx`
- Create: `promo-video/src/scenes/Outro.tsx`

- [ ] **Step 1: Create QuestionScene**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { fontFamily } from "../fonts";
import { WordByWord } from "../components/WordByWord";

interface QuestionSceneProps {
  question: string;
  questionStartFrame: number;
  questionExitFrame: number;
  children: React.ReactNode;
}

export const QuestionScene: React.FC<QuestionSceneProps> = ({
  question,
  questionStartFrame,
  questionExitFrame,
  children,
}) => {
  const frame = useCurrentFrame();

  const questionOpacity = interpolate(frame, [questionExitFrame, questionExitFrame + 20], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 48,
        padding: "0 80px",
      }}
    >
      <div style={{ opacity: questionOpacity }}>
        <WordByWord
          text={question}
          startFrame={questionStartFrame}
          staggerFrames={4}
          style={{
            fontFamily,
            fontSize: 52,
            fontWeight: 700,
            color: "#111111",
            textAlign: "center",
            lineHeight: 1.2,
          }}
        />
      </div>
      {children}
    </div>
  );
};
```

- [ ] **Step 2: Create Outro**

```tsx
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { fontFamily } from "../fonts";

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
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 28,
      }}
    >
      <span
        style={{
          fontFamily,
          fontSize: 80,
          fontWeight: 800,
          letterSpacing: "-0.02em",
          color: "#111111",
          opacity: logoProgress,
          transform: `scale(${0.88 + 0.12 * logoProgress})`,
          display: "block",
        }}
      >
        TRAINPATH
      </span>
      <span
        style={{
          fontFamily,
          fontSize: 30,
          fontWeight: 400,
          color: "#111111",
          opacity: taglineOpacity,
        }}
      >
        Your race. Your data. Your rules.
      </span>
      <span
        style={{
          fontFamily,
          fontSize: 18,
          color: "#9CA3AF",
          letterSpacing: "0.06em",
          opacity: subtitleOpacity,
        }}
      >
        Self-hosted · Open source
      </span>
    </div>
  );
};
```

- [ ] **Step 3: Commit**

```bash
cd promo-video && git add src/scenes/QuestionScene.tsx src/scenes/Outro.tsx && git commit -m "feat(promo): add QuestionScene wrapper and Outro scene"
```

---

### Task 10: Wire up final Composition.tsx and full preview

**Files:**
- Modify: `promo-video/src/Composition.tsx`

- [ ] **Step 1: Replace Composition.tsx with full orchestration**

```tsx
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { fontFamily } from "./fonts";
import { Intro } from "./scenes/Intro";
import { QuestionScene } from "./scenes/QuestionScene";
import { Outro } from "./scenes/Outro";
import { TodayCard } from "./cards/TodayCard";
import { WeeklyRingsCard } from "./cards/WeeklyRingsCard";
import { AICoachCard } from "./cards/AICoachCard";

export const PromoVideo: React.FC = () => {
  const frame = useCurrentFrame();

  const showIntro = frame < 70;
  const showQ1 = frame >= 60 && frame < 310;
  const showQ2 = frame >= 300 && frame < 560;
  const showQ3 = frame >= 540 && frame < 800;
  const showOutro = frame >= 780;

  return (
    <AbsoluteFill style={{ background: "#FFFFFF", fontFamily }}>
      {showIntro && <Intro />}

      {showQ1 && (
        <QuestionScene
          question="What am I doing today?"
          questionStartFrame={60}
          questionExitFrame={230}
        >
          <TodayCard startFrame={120} exitFrame={270} />
        </QuestionScene>
      )}

      {showQ2 && (
        <QuestionScene
          question="Am I on track?"
          questionStartFrame={300}
          questionExitFrame={460}
        >
          <WeeklyRingsCard startFrame={360} exitFrame={510} />
        </QuestionScene>
      )}

      {showQ3 && (
        <QuestionScene
          question="Is my coach telling the truth?"
          questionStartFrame={540}
          questionExitFrame={700}
        >
          <AICoachCard startFrame={600} exitFrame={750} />
        </QuestionScene>
      )}

      {showOutro && <Outro startFrame={780} />}
    </AbsoluteFill>
  );
};
```

- [ ] **Step 2: TypeScript check**

```bash
cd promo-video && npm run lint
```

Expected: no errors.

- [ ] **Step 3: Full Studio walkthrough**

```bash
cd promo-video && npm run dev
```

Scrub through and verify each checkpoint:

| Frame | Expected |
|-------|----------|
| 0–20 | Wordmark fades in, scales up |
| 45–65 | Wordmark fades out |
| 60–80 | "What am I doing today?" words appear one by one |
| 120–150 | TodayCard slides up from bottom |
| 135–180 | Ring on TodayCard fills to 100% |
| 270–290 | TodayCard fades out |
| 300–320 | "Am I on track?" words appear |
| 360–390 | WeeklyRingsCard slides up |
| 375–460 | 4 rings fill in stagger (Swim → Bike → Run → Gym) |
| 510–530 | WeeklyRingsCard fades out |
| 540–565 | "Is my coach telling the truth?" words appear |
| 600–630 | AICoachCard slides up |
| 640–655 | Quote text fades in |
| 750–770 | AICoachCard fades out |
| 780–810 | TRAINPATH wordmark returns, scales in |
| 795–815 | Tagline fades in |
| 810–830 | "Self-hosted · Open source" fades in |

- [ ] **Step 4: Render a still frame to verify WeeklyRingsCard**

```bash
cd promo-video && npx remotion still PromoVideo --frame=420 --scale=0.25 out/still-420.jpeg
```

Expected: `out/still-420.jpeg` shows WeeklyRingsCard with all 4 rings at their target fill (Swim 45%, Bike 70%, Run 55%, Gym 80%).

- [ ] **Step 5: Final commit**

```bash
cd promo-video && git add src/Composition.tsx && git commit -m "feat(promo): wire up full 30s PromoVideo composition"
```
