# TRAINPATH Promo Video — Redesign Spec

**Date:** 2026-04-22  
**Status:** Approved  
**Canvas:** 1080×1920 · 30 fps · ~1410 frames (~47s)  
**Output:** Instagram Reel (9:16 vertical)

---

## Goal

Replace the existing white-theme Remotion scaffold with a ~47s promo video that tells the complete TRAINPATH user journey: pick a race → AI builds the plan → daily execution → weekly tracking → AI insights. Design tokens and visual language must match the app's dark design system exactly.

---

## Design System

### Colors

```ts
export const C = {
  bg:       "#0a0e1a",  // canvas background
  bg2:      "#0f1524",  // card background
  bg3:      "#161d33",  // elevated surface
  line:     "#1f2942",  // border / track ring
  text:     "#e6eaf5",  // primary text
  textDim:  "#8891ab",  // secondary text
  textMute: "#5a6380",  // labels / timestamps
  cyan:     "#00d4ff",  // Swim · primary accent · AI coach
  amber:    "#ffb020",  // Bike
  coral:    "#ff6b5a",  // Run
  success:  "#3cd88a",  // Gym · compliance
  danger:   "#ff4d6d",  // not used in video
} as const;
```

### Discipline mapping

| Discipline | Color | Icon (emoji stand-in) |
|------------|-------|-----------------------|
| Swim       | `#00d4ff` | 🏊 |
| Bike       | `#ffb020` | 🚴 |
| Run        | `#ff6b5a` | 🏃 |
| Gym        | `#3cd88a` | 🏋️ |

### Typography

| Role | Font | Weight | Usage |
|------|------|--------|-------|
| Wordmark / headings | Space Grotesk | 800 | TRAINPATH, scene titles |
| Metrics / data | JetBrains Mono | 600 | km, %, days, times |
| Body / questions | Inter | 700 | question text, card labels |
| Labels / muted | Inter | 400 | subtitles, sublabels |

All three fonts loaded via `@remotion/google-fonts` at module scope in `fonts.ts`.

### Animation rules

- **No CSS transitions.** All motion uses `interpolate()` with explicit easing.
- **Entry easing:** `Easing.bezier(0.16, 1, 0.3, 1)` (spring-like) for slide-ins and scale reveals.
- **Exit easing:** `Easing.in(Easing.cubic)` for fade-outs.
- **Data fills:** `Easing.out(Easing.cubic)` for ring gauges and bar charts.
- **Stagger:** 6–8 frames between sibling elements.

---

## Frame Timeline

| Scene | Frames | Duration | Description |
|-------|--------|----------|-------------|
| 1 — Intro | 0–60 | 2s | TRAINPATH wordmark scale+fade in |
| 2 — Event Picker | 60–300 | 8s | Event tiles stagger in, IRONMAN GOA selects |
| 3 — AI Plan Generation | 300–600 | 10s | Coach builds plan, week rows appear, race countdown reveals |
| 4 — Today + Calendar | 600–840 | 8s | Today card + 7-day calendar strip |
| 5 — Weekly Progress | 840–1110 | 9s | 4 discipline rings + compliance stat |
| 6 — AI Insights | 1110–1290 | 6s | AI chat card with data-backed quote |
| 7 — Outro | 1290–1410 | 4s | Wordmark + tagline + subtitle |

---

## Scene Specifications

### Scene 1 — Intro (frames 0–60)

Dark canvas. TRAINPATH wordmark (Space Grotesk 800, `#e6eaf5`, 80px) scales from 0.88 → 1.0 and fades 0 → 1 over frames 0–25. Holds through frame 50. Fades out frames 50–60.

### Scene 2 — Event Picker (frames 60–300)

**Question text** (Inter 700, 48px): "What's your race?" fades word-by-word starting frame 65.

**Event tiles** — laid out as a 2×2 grid (480px per cell), stagger in (slide up + fade), 12 frames apart starting frame 100:

| Tile | Label | Sub-label | Icon (lucide-react) |
|------|-------|-----------|---------------------|
| 1 | IRONMAN | Full distance tri | `Waves` (cyan) |
| 2 | OLYMPIC TRI | Sprint/Olympic | `Bike` (amber) |
| 3 | MARATHON | Road running | `Footprints` (coral) |
| 4 | HALF-IM | 70.3 distance | `Dumbbell` (success) |

Each tile: `bg2` background, `line` border, 16px border-radius, lucide-react icon (32px, discipline color), name in Inter 700 `text`, sub-label in Inter 400 `textMute`. Tiles are 440px wide × 140px tall inside a 2×2 grid with 16px gap.

**Selection animation** (frames 210–240): IRONMAN GOA tile gets cyan border (`#00d4ff`, 1.5px), cyan glow (`box-shadow: 0 0 24px rgba(0,212,255,0.3)`), a cyan checkmark fades in top-right. Other tiles dim to 40% opacity.

**Race label reveal** (frames 240–270): Below selected tile, "IRONMAN GOA · NOV 2026" fades in (JetBrains Mono 600, `#00d4ff`, 14px).

### Scene 3 — AI Plan Generation (frames 300–600)

**Coach avatar row** (frames 310–340): Cyan circle avatar (32px, `rgba(0,212,255,0.2)` fill) + "COACH · TRAINPATH AI" label (JetBrains Mono 700, `#00d4ff`, uppercase) slides in from left.

**Chat card** (frames 320–370): Card (`bg2`, `line` border, 20px radius) slides up. Text fades in: *"Analysing your race date and fitness history…"* (Inter 400 italic, `textDim`).

**Phase rows build** (frames 380–520): Four week-phase rows appear staggered (35 frames apart), each sliding in from right:

| Row | Label | Weeks | Color accent |
|-----|-------|-------|-------------|
| 1 | BASE | Wk 1–8 | `textMute` |
| 2 | BUILD | Wk 9–16 | `amber` |
| 3 | PEAK | Wk 17–20 | `coral` |
| 4 | TAPER | Wk 21–24 | `cyan` |

Each row: left color bar (4px, accent color), label (JetBrains Mono 700), week range (Inter 400 `textMute`).

**Race countdown reveal** (frames 540–580): Previous content fades down. Large stat appears center: number `47` (JetBrains Mono 800, `#00d4ff`, 96px) counts from 0 → 47 over 30 frames. Below: "DAYS TO RACE" (JetBrains Mono 600, `textMute`, 14px uppercase). Below that: "IRONMAN GOA" (Space Grotesk 700, `text`, 28px).

### Scene 4 — Today + Calendar (frames 600–840)

**Question** (frames 605–620): "What am I doing today?" word-by-word (Inter 700, 52px, `text`).

**Today card** (frames 650–820, exit 800–820):
- Container: `bg2`, `line` border, 24px radius, 860px wide
- Left accent bar: 6px wide, 56px tall, `amber`
- Discipline icon: amber bike SVG (28px)
- Title: "Zone 2 Bike" (Inter 700, 28px, `text`)
- Sub-label: "Tuesday · 60 min · RPE 3" (Inter 400, 16px, `textDim`)
- RingGauge (right): size 120, `amber`, fills to 100% over frames 665–710

**Weekly calendar strip** (frames 700–830): Below the Today card, a 7-column strip (Mon–Sun):
- Each day: day name (JetBrains Mono 600, 10px, `textMute`), 28px circle
- Past days with sessions: small colored dot inside circle (`cyan` / `amber` / `coral`)
- Today (Tue): filled cyan circle, date number in `bg` color (inverted)
- Future days: empty `line`-bordered circle

### Scene 5 — Weekly Progress (frames 840–1110)

**Question** (frames 845–860): "Am I on track?" word-by-word.

**Four discipline rings** (frames 880–1080, exit 1080–1100): Horizontal row, stagger 8 frames apart.

| Ring | Fill | Color | Value label | Sub-label |
|------|------|-------|-------------|-----------|
| Swim | 45% | `#00d4ff` | 3.2 km | SWIM |
| Bike | 70% | `#ffb020` | 82 km | BIKE |
| Run | 55% | `#ff6b5a` | 24 km | RUN |
| Gym | 80% | `#3cd88a` | 3 sessions | GYM |

Each ring: size 160, strokeWidth 12, `line` track. Value label in JetBrains Mono 700 (discipline color). Sub-label in JetBrains Mono 600 `textMute`.

**Compliance stat** (frames 1000–1040): Below the ring row, fades in centered: `87%` (JetBrains Mono 800, `success`, 48px) + "WEEKLY COMPLIANCE" (JetBrains Mono 600, `textMute`, 12px uppercase).

### Scene 6 — AI Insights (frames 1110–1290)

**Question** (frames 1115–1130): "Is my coach telling the truth?" word-by-word.

**AI chat card** (frames 1150–1260, exit 1260–1280):
- Card: `bg2`, `line` border, 24px radius, 860px wide, `bg3` tint (`#161d33`)
- Header row: cyan avatar circle (40px, `rgba(0,212,255,0.2)`), "COACH" (JetBrains Mono 700, `cyan`, uppercase), "· TRAINPATH AI" (Inter 400, `textMute`)
- Quote text (frames 1190–1210, word-by-word): *"Your bike volume is up 23% this week — consider an easy spin Thursday."* (Inter 400 italic, `text`, 22px)
- Data badge (frames 1220–1240): pill tag fades in — `amber` background 20% opacity, `amber` border, "+23% BIKE VOL" (JetBrains Mono 700, `amber`, 12px)

### Scene 7 — Outro (frames 1290–1410)

- TRAINPATH wordmark (Space Grotesk 800, `text`, 80px) scales 0.88 → 1.0 and fades in, frames 1290–1320
- "Your race. Your data. Your rules." (Inter 400, `text`, 30px) fades in, frames 1305–1330
- "Self-hosted · Open source" (Inter 400, `textMute`, 18px, letter-spacing 0.06em) fades in, frames 1320–1345

---

## File Map

| Action | Path | Responsibility |
|--------|------|----------------|
| Modify | `promo-video/src/Root.tsx` | Update to 1410 frames |
| Modify | `promo-video/src/fonts.ts` | Add Space Grotesk + JetBrains Mono |
| Create | `promo-video/src/design.ts` | Color tokens + font families |
| Modify | `promo-video/src/components/RingGauge.tsx` | Dark track (`#1f2942`), discipline colors, mono labels |
| Keep | `promo-video/src/components/WordByWord.tsx` | No changes needed |
| Create | `promo-video/src/components/CalendarStrip.tsx` | 7-day Mon–Sun strip |
| Create | `promo-video/src/components/EventTile.tsx` | Single event type card |
| Modify | `promo-video/src/scenes/Intro.tsx` | Dark theme, Space Grotesk |
| Create | `promo-video/src/scenes/EventPicker.tsx` | Staggered tiles + selection animation |
| Create | `promo-video/src/scenes/PlanGeneration.tsx` | Chat card + phase rows + countdown |
| Create | `promo-video/src/scenes/TodayScene.tsx` | Today card + calendar strip |
| Create | `promo-video/src/scenes/WeeklyScene.tsx` | 4 rings + compliance stat |
| Create | `promo-video/src/scenes/InsightsScene.tsx` | AI chat card + data badge |
| Modify | `promo-video/src/scenes/Outro.tsx` | Dark theme |
| Delete | `promo-video/src/cards/TodayCard.tsx` | Absorbed into TodayScene |
| Delete | `promo-video/src/cards/WeeklyRingsCard.tsx` | Absorbed into WeeklyScene |
| Delete | `promo-video/src/cards/AICoachCard.tsx` | Absorbed into InsightsScene |
| Modify | `promo-video/src/Composition.tsx` | Wire all 7 scenes by absolute frame |

---

## Implementation Notes

- All three fonts (`Space Grotesk`, `JetBrains Mono`, `Inter`) must be loaded via `@remotion/google-fonts` at module scope in `fonts.ts`. Export named constants: `headingFont`, `monoFont`, `bodyFont`.
- `design.ts` exports the `C` color object and the three font families. Every component imports from here — no hardcoded hex values in component files.
- The existing `cards/` directory is deleted; card logic moves inline into scene files to keep the scene self-contained.
- Scene visibility is gated by absolute frame number in `Composition.tsx` with a small overlap window (10 frames) for cross-fades.
- `RingGauge` receives `trackColor` defaulting to `C.line` (`#1f2942`) to match the dark theme.
- The `EventPicker` selection animation uses a single hardcoded winner (IRONMAN GOA) — no runtime state needed.
- `CalendarStrip` receives a static data prop (array of `{day, hasSession, discipline, isToday}`) — no API calls.
- The plan phase rows in `PlanGeneration` are static — no API needed.
