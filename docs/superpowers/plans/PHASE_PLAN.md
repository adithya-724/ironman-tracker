# TRAINPATH Phase Plan

> Commits are made at feature boundaries, not file boundaries. Each commit leaves the app in a working state.

---

## ✅ v0.1 Skeleton — DONE

**Goal:** Two-process dev works; backend returns `/health`; frontend renders design prototype.

**Commits:**
1. `docs: add project readme, plan, and design spec`
2. `feat(backend): bootstrap FastAPI + SQLModel + Alembic skeleton`
3. `feat(frontend): bootstrap Vite + React + Tailwind + shadcn/ui`
4. `feat(ui): build 4-screen desktop design prototype with design system panel`
5. `chore: add justfile dev commands and GitHub Actions CI`

---

## 🔄 v0.2 Onboarding + Local Data + Manual Log

**Goal:** User completes the 6-step wizard, sees a generated plan on the dashboard, and can manually log a session. No Strava, no LLM yet — template-based plan only.

**Backend:**
- [ ] Add SQLModel domain tables: `Event`, `Discipline`, `Plan`, `Phase`, `Week`, `PlannedSession`, `Activity`, `HabitLog`
- [ ] Add migration for v0.2 schema
- [ ] Add `/api/v1/events`, `/api/v1/plans`, `/api/v1/sessions`, `/api/v1/activities`, `/api/v1/habits` CRUD endpoints
- [ ] Add template-based plan generator (`services/plan_templates/`)
- [ ] Add `/api/v1/plans/generate` endpoint (template only)

**Frontend:**
- [ ] Complete 6-step wizard (Event → Disciplines → Baseline → Constraints → LLM Key → Plan Approval)
- [ ] Persist wizard progress to backend via API
- [ ] Replace mock dashboard data with real plan data from backend
- [ ] Add Habits page (smoke-free streak, sleep, weight, mood/soreness)
- [ ] Add quick-log modal (manual session entry form)
- [ ] Add Settings page (event editor, plan regenerator, API keys)

**Success criterion:**
- New user can open app → complete wizard → see today's planned session → manually log it → view habits.

---

## 📋 v0.3 Strava Integration

**Goal:** Connect Strava, sync activities, see them matched to planned sessions.

**Backend:**
- [ ] Strava OAuth flow (`/integrations/strava/connect`, `/callback`)
- [ ] Activity sync (initial + periodic)
- [ ] Activity-to-session matching logic
- [ ] Unassigned activities bucket endpoint

**Frontend:**
- [ ] Strava connect button in Settings
- [ ] Auto-sync indicator on Today screen
- [ ] Unassigned activity card on dashboard
- [ ] One-click assign to planned session

**Success criterion:**
- User connects Strava → activities appear → matched to planned sessions automatically.

---

## 📋 v0.4 Metrics + Deep-Dives

**Goal:** Answer "am I improving?" with quantitative data per discipline.

**Backend:**
- [ ] TSS/CTL/ATL/TSB computation service
- [ ] TrainingLoad materialized table
- [ ] Weekly aggregation endpoints

**Frontend:**
- [ ] Calendar view (month, drag-to-reschedule)
- [ ] Discipline deep-dive for all 3 sports (not just Run)
- [ ] CTL/ATL chart on dashboard
- [ ] Pace/speed trend charts with real data

**Success criterion:**
- User can view a 6-week fitness/fatigue trend and see if they're overreaching.

---

## 📋 v0.5 LLM Coach

**Goal:** LLM-generated plans and weekly coach reports.

**Backend:**
- [ ] Anthropic key validation endpoint
- [ ] LLM plan generation (`claude-opus-4-7`)
- [ ] Weekly coach report generation (APScheduler Sunday 20:00)
- [ ] Cost tracking (`LLMReport` table)

**Frontend:**
- [ ] AI Coach page (list of weekly reports)
- [ ] Cost meter in Settings
- [ ] Plan regeneration UI with diff preview

**Success criterion:**
- First LLM-generated plan is approved and weekly report generates on schedule.

---

## 📋 v0.6 Polish

**Goal:** Production-quality feel.

- [ ] FIT/GPX/TCX upload
- [ ] JSON/CSV export
- [ ] Backup manager UI
- [ ] Empty/error/loading states
- [ ] Responsive breakpoints
- [ ] Accessibility pass

**Success criterion:**
- Adithya uses TRAINPATH daily for 3 consecutive weeks without regressing to markdown/Strava-only workflow.

---

## Commit Convention

```
feat(scope): subject

- body bullet
- body bullet
```

**Scopes:** `backend`, `frontend`, `ui`, `db`, `api`, `ci`, `docs`, `chore`

**Examples:**
- `feat(backend): add Event and Discipline SQLModel tables`
- `feat(frontend): complete wizard Step 5 — LLM key input`
- `feat(api): add template-based plan generator for Ironman 70.3`
- `feat(ui): add Habits page with smoke-free streak`
