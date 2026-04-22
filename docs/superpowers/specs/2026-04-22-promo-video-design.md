# TRAINPATH Promo Video — Design Spec

**Status:** Approved  
**Date:** 2026-04-22  
**Output:** 30-second Instagram Reel (9:16)

---

## 1. Overview

A 30-second Instagram Reel targeting endurance athletes. Uses a "three questions" hook — presenting three pain points every triathlete recognises, each answered by an animated UI card built in Remotion. Style is clean and minimal.

Built inside the existing `promo-video/` Remotion scaffold.

---

## 2. Format

| Property | Value |
|----------|-------|
| Dimensions | 1080 × 1920 (9:16 vertical) |
| Frame rate | 30 fps |
| Duration | 900 frames (30 seconds) |
| Background | `#FFFFFF` white |
| Text color | `#111111` |
| Accent color | `#2563EB` (blue) |
| Font | Inter (loaded via `@remotion/google-fonts`) |

---

## 3. Scene Breakdown

### Scene 0 — Intro (frames 0–60, 0–2s)
- TRAINPATH wordmark fades in at center (`opacity` 0 → 1, scale 0.9 → 1)
- At frame 45 it translates upward to the top third of the frame to make room for Scene 1

### Scene 1 — "What am I doing today?" (frames 60–300, 2–10s)
- Question text types in word-by-word using staggered `spring()` opacity
- At frame 120, **Today Card** springs up from `translateY: 80px → 0` with `spring({ fps, frame, config: { damping: 14 } })`
- Card exits via `opacity` fade at frame 270

### Scene 2 — "Am I on track?" (frames 300–540, 10–18s)
- Question fades in
- At frame 360, **Weekly Rings Card** springs in from bottom
- Each ring animates its stroke-dashoffset from empty to target fill, staggered by 8 frames per ring (swim → bike → run → gym)
- Card exits at frame 510

### Scene 3 — "Is my coach telling the truth?" (frames 540–780, 18–26s)
- Question fades in
- At frame 600, **AI Coach Card** springs in from bottom
- Coach quote text fades in after card settles (frame 640)
- Card exits at frame 750

### Scene 4 — Outro (frames 780–900, 26–30s)
- TRAINPATH wordmark returns to center, scales up (`spring()` entrance)
- Tagline fades in below: *"Your race. Your data. Your rules."*
- Subtitle: *"Self-hosted · Open source"* at smaller weight

---

## 4. UI Cards

All cards share:
- White fill (`#FFFFFF`)
- Border radius: `24px`
- Box shadow: `0 8px 32px rgba(0,0,0,0.10)`
- Padding: `32px`
- Width: `860px`, centered horizontally

### Today Card
```
┌──────────────────────────────────┐
│ ▌  Zone 2 Bike          [ring]  │
│    Tuesday · 60 min              │
└──────────────────────────────────┘
```
- Left column: workout name (24px bold), discipline + duration (16px muted)
- Top-left accent bar: 4px × 48px blue rectangle
- Right column: SVG circular ring (120px diameter), animates 0 → 100% fill in blue

### Weekly Rings Card
```
┌────────────────────────────────────────┐
│   ()    ()    ()    ()                 │
│  Swim  Bike   Run   Gym               │
│  3.2k  82k   24k   3 ses             │
└────────────────────────────────────────┘
```
- 4 rings in a row, each 160px diameter
- Ring color: blue (`#2563EB`), track color: `#E5E7EB`
- Label + stat below each ring in 14px regular
- Sample fill values: Swim 45%, Bike 70%, Run 55%, Gym 80%

### AI Coach Card
```
┌──────────────────────────────────────────┐
│  Coach  ·  TRAINPATH AI                  │
│                                          │
│  "Your bike volume is up 23% this week   │
│   — consider an easy spin Thursday."     │
└──────────────────────────────────────────┘
```
- Header row: "Coach" label in blue (14px bold caps), dot separator, "TRAINPATH AI" in muted grey
- Quote text: 20px regular, `#111111`, italic
- Card background: `#F8FAFC` (very light grey, distinct from white BG)

---

## 5. Animations

All motion uses Remotion's `spring()` with `{ damping: 14, stiffness: 100 }` unless noted.

| Element | Animation |
|---------|-----------|
| Cards | `translateY: 80 → 0` + `opacity: 0 → 1` on entry |
| Card exit | `opacity: 1 → 0` over 20 frames |
| Question text | Each word: `opacity: 0 → 1` staggered 4 frames apart |
| Ring fill | SVG `strokeDashoffset` interpolated over 45 frames |
| Wordmark | `scale: 0.9 → 1` + `opacity: 0 → 1` |
| Tagline | `opacity: 0 → 1` delayed 15 frames after wordmark |

---

## 6. File Structure

```
promo-video/src/
  Root.tsx              # updated: 1080×1920, 900 frames
  Composition.tsx       # main PromoVideo component, orchestrates scenes
  scenes/
    Intro.tsx
    QuestionScene.tsx   # reusable: accepts question text + card component
    TodayCard.tsx
    WeeklyRingsCard.tsx
    AICoachCard.tsx
    Outro.tsx
  components/
    RingGauge.tsx       # animated SVG ring, reusable
    WordByWord.tsx      # staggered word animation
```

---

## 7. Out of Scope

- Audio / music track
- Real app screenshots or screen recordings
- Strava or external data
- Rendering pipeline / CI export (render manually with `npx remotion render`)
