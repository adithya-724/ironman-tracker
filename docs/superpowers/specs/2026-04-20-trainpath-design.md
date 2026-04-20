# TRAINPATH — Technical Design Specification

**Status:** Draft for review
**Date:** 2026-04-20
**First target race:** IRONMAN 70.3 Goa, 9 November 2026 (~203 days)

---

## 1. Overview

TRAINPATH is a single-user, locally-run web application for planning and tracking endurance-event preparation. Given an event (Ironman, marathon, Hyrox, MTB, etc.), a race date, and an honest fitness baseline, it uses an LLM to generate a periodized training plan, then tracks actual performance (via Strava auto-sync, FIT upload, or manual entry) against the plan. A weekly LLM-generated coach report compares planned vs actual volume and intensity, identifies trends, and surfaces actionable insights.

The app is BYOK (bring-your-own-key) for the LLM provider and stores all data locally in SQLite. The LLM is the intended plan-generation engine and weekly analyst; without a key the app degrades gracefully to template-based plan generation and disables weekly coach reports (see §12.7). There is no cloud component, no server the user does not control, and no shared account system.

### 1.1 First user

Adithya Madhu, training for **IRONMAN 70.3 Goa, 9 November 2026**. Baseline: 10km run capable, basic swim (~400m pool), bike baseline unknown, gym background. Plan-generation context seeds from `IRONMAN_GOA_PLAN.md` at the project root.

---

## 2. Goals

- Single-pane view of today, this week, and the current training phase
- Zero-friction logging of completed sessions — Strava auto-sync is the primary path
- Honest comparison of planned vs actual volume, intensity, pace/speed
- LLM-driven plan generation from event + baseline + constraints, supporting any endurance event
- Weekly LLM-driven coach report with trend analysis and one pull-quote
- Fully self-hostable, single-user, all data on the user's machine
- Usable offline for logging (Strava sync and LLM calls are the only online paths)

## 3. Non-goals

- Multi-user accounts, social features, coach-athlete pairing
- Mobile-native app (v1 is responsive desktop web)
- Race-day GPS / live tracking
- Nutrition macro tracking beyond simple daily calorie log (revisit v0.7+)
- Sleep/wearable integrations (HealthKit, Google Fit) — manual habit log only in v1
- Managed LLM billing / payment processing
- Event registration, bib pickup, or any real-world race logistics

---

## 4. Users and use cases

**Primary user profile.** A self-coached endurance athlete with a specific race goal 12–52 weeks out, technically comfortable running a local app (`pnpm` + `uv run`), already has or will have a GPS watch that syncs to Strava.

**Primary use cases.**
1. "I just registered — design my plan for the next 6 months."
2. "What am I doing today?"
3. "Did I actually hold zone 2, or did I drift?"
4. "Is my swim getting faster or am I fooling myself?"
5. "I'm tired this week — is my load the issue?"
6. "Got sick for 4 days — regenerate my plan and account for the lost week."

---

## 5. Architecture

```
┌────────────────────────┐     HTTP/JSON      ┌────────────────────────────┐
│   Vite + React SPA     │ ─────────────────► │   FastAPI (Python 3.12+)   │
│   (TypeScript)         │                    │                            │
│   shadcn/ui + Tailwind │                    │   /api/v1 route handlers   │
│   TanStack Query       │                    │   services/                │
│   TanStack Router      │                    │     plan_gen.py            │
│                        │                    │     weekly_coach.py        │
│   dev :5173            │                    │     strava_sync.py         │
│   prod served at :8000 │                    │     fit_parser.py          │
└────────────────────────┘                    │     training_load.py       │
                                              │   SQLModel ORM             │
                                              │   SQLite ~/.trainpath/     │
                                              │   APScheduler (cron)       │
                                              │   dev :8000                │
                                              └────────────────────────────┘
                                                           │
                                                           ├──► Strava API
                                                           └──► Anthropic API
```

**Dev:** two processes, `uv run fastapi dev` on :8000 and `pnpm dev` on :5173, CORS enabled to :5173.
**Prod / single-user packaging:** `pnpm build` produces a static React bundle that FastAPI serves at `/`. One process, one port.
**Data location:** `~/.trainpath/app.db` (SQLite), `~/.trainpath/backups/` (nightly JSON dumps), `~/.trainpath/cache/` (LLM response cache, FIT file originals).

---

## 6. Tech stack

### 6.1 Backend

| Area | Choice |
|---|---|
| Runtime | Python 3.12+ |
| Package manager | `uv` |
| Web framework | FastAPI |
| ORM | SQLModel (SQLAlchemy 2 + Pydantic v2) |
| Migrations | Alembic |
| Database | SQLite (WAL mode) |
| LLM | `anthropic` SDK (`claude-opus-4-7` for plan gen + weekly coach; `claude-haiku-4-5-20251001` for light queries) |
| Strava | `stravalib` |
| FIT parsing | `fitparse` |
| Scheduler | APScheduler (in-process) |
| Encryption | `cryptography` (Fernet) for API keys |
| Linter/formatter | `ruff` |
| Tests | `pytest` + `httpx` + VCR for LLM/Strava mocking |

### 6.2 Frontend

| Area | Choice |
|---|---|
| Runtime | Node 20+, pnpm |
| Build | Vite |
| Framework | React 18 + TypeScript (strict) |
| UI | shadcn/ui (Radix + Tailwind) |
| Styling | Tailwind CSS |
| Server state | TanStack Query |
| Client state | Zustand (only where React Query is the wrong fit) |
| Routing | TanStack Router (file-based) |
| Charts | Recharts (first choice), Tremor if Recharts struggles with custom rings |
| Forms | React Hook Form + Zod |
| API types | `openapi-typescript` generated from FastAPI's OpenAPI schema |
| Tests | Vitest + React Testing Library |

### 6.3 Shared / ops

- `openapi-typescript http://localhost:8000/openapi.json -o src/api/schema.ts` on backend change (runnable via `pnpm gen:api`)
- `justfile` (or `Makefile`) exposes `just dev`, `just test`, `just migrate`, `just backup`
- GitHub Actions: backend (ruff + pytest) and frontend (tsc + vitest) on push

---

## 7. Domain model

All entities live in one SQLite database. Foreign keys enforced. Dates stored as ISO strings for portability.

### 7.1 Event and disciplines

```python
class EventType(str, Enum):
    TRIATHLON = "triathlon"
    RUN = "run"
    HYROX = "hyrox"
    MTB = "mtb"
    CUSTOM = "custom"

class Event:
    id: int
    name: str                         # "Ironman 70.3 Goa"
    event_type: EventType
    event_date: date
    location: str | None
    notes: str                        # free-text, fed to LLM
    created_at: datetime

class DisciplineUnit(str, Enum):
    DISTANCE_M = "distance_m"
    TIME_S = "time_s"
    REPS = "reps"
    WEIGHT_KG = "weight_kg"

class Discipline:
    id: int
    event_id: int                     # FK Event
    name: str                         # "Swim", "Bike", "Run", "Sled Push"
    unit: DisciplineUnit
    race_target_value: float
    race_target_time_sec: int | None
    order: int
    color_hex: str
    is_priority: bool                 # top 3 = dashboard rings

class FitnessBaseline:
    id: int
    discipline_id: int
    current_capability_text: str
    current_metric_value: float | None
    assessment_date: date
```

### 7.2 Plan / phases / weeks / sessions

```python
class GenerationSource(str, Enum):
    LLM = "llm"
    TEMPLATE = "template"            # pre-baked fallback
    MANUAL = "manual"                # user authored

class Plan:
    id: int
    event_id: int
    version: int                      # increments on regeneration
    generated_at: datetime
    generation_source: GenerationSource
    llm_model: str | None
    user_constraints: dict            # hours/week, days, access, injuries
    raw_llm_response: dict | None     # full response cached for audit
    is_active: bool

class Phase:
    id: int
    plan_id: int
    name: str                         # "Foundation", "Build", "Peak", "Taper"
    order: int
    start_week: int
    end_week: int
    focus: str
    target_volume_hours: float

class Week:
    id: int
    plan_id: int
    phase_id: int
    week_number: int                  # 1-based relative to plan start
    start_date: date
    is_recovery: bool
    target_volume_hours: float
    notes: str | None

class PlannedSession:
    id: int
    week_id: int
    scheduled_date: date
    discipline_id: int | None         # null = rest
    session_type: str                 # "z2_bike", "intervals_run", "brick", "gym_push"
    title: str
    description: str
    target_duration_sec: int | None
    target_distance_m: float | None
    target_rpe: int | None
    is_skipped: bool
    rescheduled_from_id: int | None   # FK self; tracks drag-to-reschedule
```

### 7.3 Activities, habits, load, reports

```python
class ActivitySource(str, Enum):
    STRAVA = "strava"
    FIT = "fit"
    MANUAL = "manual"

class Activity:
    id: int
    discipline_id: int
    planned_session_id: int | None    # matched after ingest
    source: ActivitySource
    source_external_id: str | None
    start_time: datetime
    duration_sec: int
    distance_m: float | None
    avg_hr: int | None
    max_hr: int | None
    avg_pace_sec_per_km: float | None
    tss: float | None
    splits: list[dict] | None
    rpe: int | None
    notes: str | None

class HabitLog:
    id: int
    date: date                        # unique
    smoke_free: bool | None
    sleep_hours: float | None
    weight_kg: float | None
    mood: int | None                  # 1-5
    soreness: int | None              # 1-5
    notes: str | None

class TrainingLoad:
    date: date                        # unique, materialized
    daily_tss: float
    ctl: float                        # fitness, 42-day exp-weighted avg
    atl: float                        # fatigue, 7-day exp-weighted avg
    tsb: float                        # form = ctl - atl

class LLMReport:
    id: int
    week_start: date
    generated_at: datetime
    model: str
    prompt_hash: str
    summary_md: str
    pull_quote: str
    raw_response: dict
    token_usage: dict                 # input, output, cache_read, cache_creation
    cost_usd: float
```

### 7.4 Settings

```python
class Setting:
    key: str                          # unique, e.g. "anthropic_api_key"
    value_encrypted: bytes | None     # Fernet-encrypted
    value_plain: str | None           # for non-secret values
    updated_at: datetime
```

Secrets (Anthropic key, Strava tokens) go in `value_encrypted`. The Fernet key lives in OS keyring (`keyring` library). Non-secret prefs (units, timezone, theme) go in `value_plain`.

---

## 8. First-run wizard

Six steps, each a discrete screen. Skippable only where marked.

1. **Event** — preset picker (Ironman 70.3 / Ironman Full / Marathon / Half Marathon / Hyrox / Sprint Tri / MTB / Custom) + event date + location (optional).
2. **Disciplines** — auto-populated for presets (editable). Custom = user adds rows. Each row: name, unit, race target, priority flag (max 3).
3. **Fitness baseline** — per-discipline capability in free-text + structured metric where applicable ("Run: 10km in 65 min, not yet attempted half-marathon").
4. **Constraints** — weekly hours available, preferred rest day, gym/pool/open-water access, current injuries or limitations (free-text).
5. **LLM key** — strongly recommended. Anthropic key paste, validated by a trivial API ping. Stored Fernet-encrypted. Skip is allowed; skipping means: (a) plan is generated from the pre-baked template library in §12.7, not a custom LLM plan, and (b) weekly coach reports are disabled until a key is added. The app shows a persistent reminder in the AI Coach screen when no key is present.
6. **Plan generation** — spinner while LLM runs, then week-by-week summary. User taps "Approve" to lock in, "Regenerate" to retry, or "Edit first" to open the plan editor.

A user can re-enter the wizard from Settings to redo any step; re-generating the plan bumps `Plan.version`.

---

## 9. Core user flows

### 9.1 Daily loop

1. User opens Today screen.
2. See scheduled session for today + quick status (week N of total, phase, % of week complete).
3. Session card has three primary actions: **Start** (opens a timer + log form), **Log now** (manual entry form pre-filled from plan), **Reschedule** (drag to another day).
4. If Strava is connected, an auto-sync runs every 15 min while app is open. Incoming activities match to the nearest planned session within ±24h of the same discipline; unmatched activities drop into an "Unassigned" bucket on the dashboard for one-click assignment.

### 9.2 Plan editing

- Drag-to-reschedule on the Calendar screen
- Click a planned session → modal with all fields editable
- Bulk operations: "shift this week by N days," "mark this week as recovery"
- Undo stack (last 20 edits, in-memory; not persisted across reload)

### 9.3 Plan regeneration

- Settings → "Regenerate plan" shows a diff preview of inputs (event, baseline, constraints) vs current plan's version
- Explicit confirm with estimated cost ("~$0.12 for claude-opus-4-7") before LLM call
- Regeneration preserves all logged Activities; only PlannedSessions for future dates are replaced. Past planned sessions are locked.
- Old plan versions retained (`is_active=False`) for audit.

### 9.4 Weekly coach report

- APScheduler fires Sunday 20:00 local time
- Collects: last 7 days of Activities, the week's PlannedSessions, HabitLogs, CTL/ATL/TSB trend, unresolved anomalies
- Prompts `claude-opus-4-7` with cached system prompt (race context + plan + prior week's report) and fresh user prompt (this week's data)
- Validates response against a Pydantic schema (summary_md, pull_quote, tags, risk_level)
- Stores as `LLMReport`, surfaces on dashboard "AI Coach" card and full AI Coach page
- If scheduler run fails, logs to `~/.trainpath/logs/scheduler.log` and retries at 20:15 and 20:30

---

## 10. Screens

(Mockup for screen 1 already approved; remaining screens to be mocked as implementation proceeds.)

1. **Today / Dashboard** — approved. Hero rings (top 3 priority disciplines), today's session card, week strip, stat tiles, AI Coach preview, recent activity feed.
2. **Weekly Overview** — full week grid. Rows = days, columns = planned vs actual. Volume bar at top.
3. **Calendar** — month view, drag-to-reschedule, phase color strip on the left edge.
4. **Workout Detail** — per-session: title, planned vs actual deltas, HR chart, splits table, notes editor.
5. **Discipline Deep-Dive** — one per Discipline. Pace/speed trend (Strava-style), volume trend, target-gap ring, best-ever times, distribution of session types.
6. **AI Coach** — list of weekly reports, full text view with collapsible sections.
7. **Habits** — smoke-free streak, sleep, weight, mood/soreness trends. Moved from dashboard per user decision.
8. **Settings** — Strava OAuth, Anthropic key, race/event editor, plan regenerator, data export (JSON + CSV), backup manager, theme toggle.
9. **First-run Wizard** — six steps, full-screen, cannot access main app until complete.

---

## 11. API surface

High-level. Exact paths and payloads finalized during implementation. All endpoints under `/api/v1`.

```
# Events and plan
GET    /events/current
POST   /events                         # wizard step 1
PATCH  /events/{id}
GET    /plans/active
POST   /plans/generate                 # triggers LLM call
POST   /plans/{id}/activate
GET    /plans/{id}/weeks

# Sessions
GET    /sessions?from=&to=
PATCH  /sessions/{id}                  # edit / reschedule / skip

# Activities
GET    /activities?from=&to=&discipline_id=
POST   /activities                     # manual log
POST   /activities/upload-fit          # multipart file upload
POST   /activities/{id}/assign-session # match to planned session

# Strava
POST   /integrations/strava/connect    # starts OAuth
GET    /integrations/strava/callback   # OAuth redirect target
POST   /integrations/strava/sync       # manual sync trigger

# LLM
POST   /coach/generate-report          # manual trigger (normally cron)
GET    /coach/reports?limit=
GET    /coach/reports/{id}

# Habits
GET    /habits?from=&to=
POST   /habits                         # upsert for a given date

# Settings
GET    /settings
PATCH  /settings
POST   /settings/anthropic-key/validate

# Export / backup
GET    /export/json
GET    /export/csv?entity=activities
POST   /backup/run                     # force a backup
```

---

## 12. LLM integration design

### 12.1 Model selection

- **Plan generation:** `claude-opus-4-7`. Larger output, better structured reasoning. One-shot call with retry on schema-validation failure.
- **Weekly coach report:** `claude-opus-4-7`. Quality over cost here — this is the user's main analytical touchpoint.
- **Ad-hoc chat / quick queries (future):** `claude-haiku-4-5-20251001`. Cheap and fast.

### 12.2 Prompt caching

Anthropic prompt caching enabled with a 5-minute TTL on:
- System prompt (role, output schema, output style)
- Race context block (event name, date, target times, user baseline)
- Active plan summary

Cache is re-warmed at 20:00 Sunday for weekly report generation, and on any session/plan edit within the same minute.

### 12.3 Output validation

Every LLM call uses a Pydantic response schema. Anthropic's structured output via tool use where available. If the response fails validation, retry once with the validation error appended to the prompt. Second failure surfaces an error UI with the raw response.

### 12.4 Plan generation prompt

System prompt contains:
- Output schema (Pydantic-derived JSON spec for Plan → Phases → Weeks → PlannedSessions)
- Training principles: 80/20, progressive overload, recovery weeks every 4th, taper shape, discipline-specific technique considerations
- Guardrails: no exceeding user's hours/week constraint, never zero-volume gym in build/peak, always include recovery weeks

User prompt contains:
- Event details (name, type, date, target times)
- Fitness baseline per discipline
- Constraints (hours/week, preferred rest day, access limits, injuries)
- Weeks available (computed: `(event_date - today).days // 7`)

Expected output: full plan JSON, roughly 15–30k output tokens depending on plan length.

### 12.5 Weekly coach prompt

System prompt contains:
- Output schema (summary_md, pull_quote, tags, risk_level, recommended_adjustments)
- Coach persona (encouraging, specific, evidence-cite, tone set to "coach-like / encouraging")

User prompt contains:
- This week's PlannedSessions
- This week's Activities (aggregated + per-session)
- HabitLogs for the week
- TrainingLoad series for the last 6 weeks
- Last week's coach report summary (for continuity)
- Any user notes from the week

### 12.6 Cost control

- **Cost meter** on Settings and the AI Coach page shows weekly and monthly spend (derived from `LLMReport.cost_usd` + plan generation events)
- **Hard cap** (optional, user-set) — if monthly spend exceeds threshold, fall through to template fallback for coach reports and queue plan regenerations for explicit confirmation
- **No silent retries** — any retry is logged and visible

### 12.7 Fallback: pre-baked templates

For the top 5 events (Ironman 70.3, Ironman Full, Marathon, Hyrox Pro, Sprint Triathlon), `services/plan_templates/` ships YAML files with phase structures scaled by `weeks_available`. If the LLM fails, quota is exhausted, or the user declines to add a key, the app generates a plan from these templates. Templates are plainly labeled as such in the UI.

Template weeks follow the scaling rule:
```
weeks_available = floor((event_date - start_date).days / 7)
taper      = min(6, max(3, round(weeks_available * 0.18)))
remaining  = weeks_available - taper
foundation = round(remaining * 0.30)
build      = round(remaining * 0.35)
peak       = remaining - foundation - build
every 4th week within Foundation/Build/Peak = recovery (-35% volume)
```

---

## 13. Strava integration design

### 13.1 OAuth

- User registers their own Strava API app at `https://developers.strava.com/` (guided, screenshots in Settings)
- Pastes client ID + client secret into TRAINPATH Settings
- One-click "Authorize" opens Strava auth page; redirect hits `/api/v1/integrations/strava/callback`
- Refresh token stored encrypted; access token cached in memory, refreshed automatically via `stravalib`

### 13.2 Sync strategy

- **Initial sync:** last 90 days of activities, pulled with respect to rate limits (100 req / 15 min, 1000 / day).
- **Ongoing:** polling every 15 minutes while the app window is focused. Tracks last-synced activity timestamp. No webhooks in v1 (requires public tunnel).
- **Manual sync:** button in Settings.
- **Rate limit handling:** `stravalib` raises on 429; back off 15 min + toast.

### 13.3 Activity-to-session matching

Each incoming Strava activity:
1. Map Strava `type` / `sport_type` → our Discipline via a configurable mapping table (seeded with sensible defaults, user-editable).
2. Look for a PlannedSession on the same calendar day with the same discipline. If match, link.
3. If ambiguous (multiple same-discipline planned sessions), pick by start time proximity.
4. If no match within ±24h, leave unassigned → surfaces on dashboard for one-click assign.

---

## 14. Data input paths summary

| Path | v0.x | Used for |
|---|---|---|
| Manual quick-log form | v0.2 | Gym sets, habit logs, any offline session, early-app before Strava is connected |
| Strava auto-sync | v0.3 | Swim / bike / run / open water / walk / any watch-recorded activity |
| FIT / GPX / TCX upload | v0.6 | Recovery from sync failures, pre-Strava history import |

---

## 15. Security and privacy

- All secrets (Anthropic key, Strava tokens, client secret) stored Fernet-encrypted in SQLite. Fernet key in OS keyring.
- API keys never returned to the frontend after save (frontend only sees `"set": true / false` flags).
- LLM requests and responses logged without the API key header.
- No telemetry. No analytics. No outbound calls other than user-initiated (Strava, Anthropic) and version-check (disable-able).
- `export/json` dumps the full database; user can audit every byte.
- Database file permissions set to user-only on Unix; on Windows, relies on default user-profile ACLs.

---

## 16. Design system

Tokens derived from the approved aesthetic direction.

**Colors.**
```
--bg           #0a0e1a
--bg-2         #0f1524
--bg-3         #161d33
--line         #1f2942
--text         #e6eaf5
--text-dim     #8891ab
--text-mute    #5a6380
--cyan         #00d4ff     (primary accent)
--amber        #ffb020     (secondary / bike default)
--coral        #ff6b5a     (tertiary / run default)
--green        #3cd88a     (success)
--red          #ff4d6d     (danger)
```

Discipline colors are auto-assigned from a fixed palette based on `Discipline.order`. User can override per discipline in Settings.

**Typography.**
- Headings: Space Grotesk (500/600/700)
- Metrics and numbers: JetBrains Mono (tabular figures)
- Body: Inter

**Component primitives** (shadcn/ui based, restyled to theme): Button, Input, Card, Dialog, Select, Tabs, Toast, Badge, Progress, Avatar, Sheet, Calendar. Custom components: RingGauge, WeekStrip, DisciplineTile, SessionCard, PaceLine chart.

---

## 17. Build phases

| Milestone | Scope | Success criterion |
|---|---|---|
| **v0.1 Skeleton** | FastAPI + SQLModel + Alembic bootstrap; Vite + React bootstrap; CORS; OpenAPI type generation; `justfile` | `just dev` starts both servers; a trivial `/health` endpoint returns from frontend |
| **v0.2 Wizard + manual log + plan** | First-run wizard (all 6 steps, template fallback only), Today screen, quick-log form, Habits page, basic plan renderer | User can complete wizard and see today's session; can manually log a run |
| **v0.3 Strava** | Strava OAuth, initial + periodic sync, activity→session matching, unassigned bucket | Connect Strava, sync runs, activity shows on today's card |
| **v0.4 Metrics + deep-dives** | TSS/CTL/ATL/TSB computation, Weekly Overview, Calendar, Discipline Deep-Dive screens | Can answer "am I improving" quantitatively per discipline |
| **v0.5 LLM coach** | Anthropic key flow, plan-generation via LLM, APScheduler weekly report, AI Coach screen, cost meter | Weekly reports generate on schedule; plan regen works end-to-end |
| **v0.6 Polish** | FIT/GPX/TCX upload, JSON/CSV export, backup UI, empty/error/loading states, accessibility pass, responsive breakpoints | App feels production-quality for the first user |

Each milestone ends with the user able to do something meaningful that they couldn't do before. No milestone requires "come back in 3 weeks before this is usable."

---

## 18. Testing approach

- **Backend:** pytest. Unit tests for `services/` modules. Integration tests for `/api/v1/*` with httpx. LLM calls mocked via `anthropic`'s VCR-style fixture capture in tests; one opt-in end-to-end LLM test behind an env flag.
- **Frontend:** Vitest for hooks and pure components. React Testing Library for smoke tests on key flows (wizard, log form). No end-to-end tests in v1 — revisit v0.6+.
- **Schema sync:** CI step fails if `schema.ts` is out of date relative to backend OpenAPI.

---

## 19. Open questions and future work

- **Open water swim logging** — Strava supports "Swim" but not necessarily open water distinction; may need a manual flag
- **Nutrition tracking** — out of v1; revisit v0.7
- **Travel/timezone** — plan dates are user-timezone; what happens for race-week travel? Likely manual overrides v1
- **Mobile companion** — not v1; if needed later, reuse the same backend via a React Native or Capacitor wrapper
- **Multi-event** — user has one active event at a time in v1. Support for parallel or sequential events (e.g., marathon → Ironman) revisit post-v0.6
- **Taper rules per event type** — each `event_type` will need its own taper shape; v1 uses generic proportional taper, refinement is a follow-up
- **Hyrox-specific stations** — color palette for 8 disciplines needs testing; may need collapsed views

---

## 20. Success criteria for v0.6

- First user (Adithya) uses TRAINPATH daily for at least 3 consecutive weeks without regressing to the markdown plan or Strava-only workflow
- Weekly LLM coach report has been cited as "useful" at least 3 times (subjective — user judgment)
- Plan has been regenerated at least once in response to a real-life change (sickness, schedule, progress) without data loss
- All three input paths (Strava, manual, FIT) have been exercised successfully
- No data loss incidents, no LLM key leaks, no API rate-limit lockouts that required a support ticket
