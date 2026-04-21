# LLM Integration Design: Plan Generation + AI Coach

**Date:** 2026-04-21  
**Scope:** Fix plan generation bugs, implement real AI coach with OpenClaw-inspired persistent memory

---

## Overview

Two related features:

1. **Plan Generation (fixes)** — three targeted bug fixes to the existing LLM plan generation pipeline before further development
2. **AI Coach** — replace the current keyword-matching mock with a real LLM-backed coach that has full athlete context and persistent memory across sessions

Architecture follows the OpenClaw pattern: `SOUL.md` (static persona file) + `MEMORY.md` (curated facts, DB-backed) + fresh DB data assembled at request time. No vector DB or RAG — the full athlete dataset for one person fits comfortably in a modern model's context window.

---

## Part 1: Plan Generation Bug Fixes

Three bugs identified in code review of commit `c43b4ea`, all in `backend/src/trainpath/services/llm_client.py` and `backend/src/trainpath/api/v1/plans.py`.

### Bug 1 — `custom` provider missing argument (`llm_client.py:175`)

`call_llm` calls `_call_openai_compatible(api_key, model, system, messages)` for the `custom` provider — 4 args to a 5-param function. The `custom` provider uses the key field as the base URL (matching the wizard UI where `Step5LLMKey` shows a URL placeholder for custom endpoints).

**Fix:** Add `base_url: str | None = None` to `call_llm` signature. Pass `base_url or ""` as the `url` arg for the custom branch. Add `base_url` to `PlanGenerateRequest` (backend) and `schema.ts` (frontend).

Frontend mapping: when `provider === "custom"`, pass the value stored in `trainpath_llm_key` as `base_url` (not `api_key`), and pass `api_key` as `null`. For all other providers, pass it as `api_key` as normal.

### Bug 2 — `generate_plan_with_llm` caller missing `model` arg (`plans.py:53`)

`model: str | None` was added as a required positional param but the call site in `plans.py` was not updated — raises `TypeError` on every LLM plan request.

**Fix:** Change signature to `model: str | None = None`. Update `plans.py` call site to pass `model=None` explicitly.

### Bug 3 — `_raw` embedded in plan dict (`llm_client.py:215`)

`parsed["_raw"] = raw` works but couples the parser to an implicit side-channel key. The consumer at `plans.py:65` already reads it via `.get("_raw", "")`.

**Fix:** Change `generate_plan_with_llm` return type to `tuple[dict, str]` (parsed JSON, raw string). Unpack at the call site: `llm_data, raw = generate_plan_with_llm(...)`. Remove `_raw` from the dict.

---

## Part 2: AI Coach

### Data Model

**`CoachMessage`** (new table)

| Field | Type | Notes |
|-------|------|-------|
| `id` | int PK | |
| `event_id` | int FK → event | One conversation thread per athlete event |
| `role` | str | `"user"` or `"coach"` |
| `content` | text | Message text |
| `created_at` | datetime | |

**`CoachMemory`** (new table)

| Field | Type | Notes |
|-------|------|-------|
| `id` | int PK | |
| `event_id` | int FK → event, unique | One memory doc per event |
| `content` | text | Markdown, max ~1500 tokens |
| `updated_at` | datetime | |

**`backend/data/coach_soul.md`** (static file, authored manually)

Defines the coach's persona: direct, data-driven, triathlon-aware. Injected into every system prompt verbatim. Keep under 500 tokens. Does not change at runtime.

### Backend API

**`POST /api/v1/coach/chat`**

```
Request:
  event_id: int
  message: str
  provider: str | None
  api_key: str | None
  base_url: str | None

Response:
  reply: str
```

**`GET /api/v1/coach/messages`**

```
Query params:
  event_id: int

Response:
  messages: CoachMessage[]   (last 50, ordered ascending)
```

New router file: `backend/src/trainpath/api/v1/coach.py`. Registered in `router.py`.

### Context Assembly

Built fresh on every `POST /api/v1/coach/chat` call, in this order:

```
[SYSTEM PROMPT]
{coach_soul.md contents}

[ATHLETE MEMORY]
{CoachMemory.content for this event, or empty}

[ATHLETE SNAPSHOT]
Event: {name}, {event_type}, {date}, {weeks_until_race} weeks away

Current phase: {active phase name} — {focus}

Upcoming sessions (next 14 days):
{date} | {discipline} | {session_type} | {duration_min}min
...

Recent activities (last 14 days):
{date} | {discipline} | {distance_or_duration}
...

Recent habits (last 7 days):
{date} | sleep {h}h | mood {1-5} | weight {kg}
...

[CONVERSATION]
{last 20 CoachMessage turns as role/content pairs}
```

Token budget estimate (Claude 3.5 Sonnet, 200k context):
- SOUL: ~400 tokens
- MEMORY: ~1500 tokens max
- Snapshot: ~800 tokens typical
- History (20 turns): ~2000 tokens typical
- **Total: ~4700 tokens** — well within any supported model

### Memory Update

After each coach response, a second LLM call runs with a short extraction prompt:

```
Given this conversation turn, review the current athlete memory below.
If any new facts, goals, concerns, or milestones were mentioned that are 
worth remembering long-term, return an updated memory (max 1500 tokens).
If nothing significant was said, return the memory unchanged.
Current memory:
{content}
New turn:
User: {message}
Coach: {reply}
```

The result replaces `CoachMemory.content`. This keeps memory curated and bounded — facts are updated in place, not appended indefinitely. Uses the same provider/api_key as the main call. If the memory extraction call fails for any reason, it is silently skipped — the chat response is already saved and the user is not impacted.

If no LLM key is configured, the coach endpoint returns a `400` with a clear message: "An LLM API key is required to use the AI coach."

### Frontend Changes

**`AICoach.tsx`**
- On mount: fetch `GET /api/v1/coach/messages?event_id={id}` and populate `messages` state
- Replace `generateCoachReply` with `api.coachChat({...})` call
- Read `provider`, `api_key`, `base_url` from `localStorage` (same pattern as `Settings.tsx`)
- If no active event: show empty state — "Set up your event in the wizard first"
- If no API key: show inline notice — "Add an LLM key in Settings to enable the AI coach"
- Existing chat UI (bubbles, typing indicator, suggested prompts) unchanged

**`api/client.ts`**
- Add `coachChat(req: CoachChatRequest): Promise<CoachChatResponse>`
- Add `getCoachMessages(eventId: number): Promise<CoachMessage[]>`

**`api/schema.ts`**
- Add `CoachMessage`, `CoachChatRequest`, `CoachChatResponse` interfaces

---

## What's Not In Scope

- Streaming responses (non-streaming is fine for a personal app with one user)
- Multi-event conversation history (one memory doc per event is sufficient)
- Coach-initiated proactive messages or push notifications
- Conversation export

---

## File Changelist

| File | Change |
|------|--------|
| `backend/src/trainpath/services/llm_client.py` | Bug fixes 1, 2, 3; `base_url` param added to `call_llm` |
| `backend/src/trainpath/api/v1/plans.py` | Bug fixes 2, 3; pass `base_url` from request |
| `backend/src/trainpath/models/plan.py` | No change |
| `backend/src/trainpath/models/coach.py` | New: `CoachMessage`, `CoachMemory` models |
| `backend/src/trainpath/models/__init__.py` | Export new models |
| `backend/src/trainpath/api/v1/coach.py` | New: chat + messages endpoints |
| `backend/src/trainpath/api/v1/router.py` | Register coach router |
| `backend/src/trainpath/migrations/versions/` | New migration for coach tables |
| `backend/data/coach_soul.md` | New: static coach persona file |
| `frontend/src/api/schema.ts` | Add `CoachMessage`, `CoachChatRequest`, `CoachChatResponse`, `base_url` to `PlanGenerateRequest` |
| `frontend/src/api/client.ts` | Add `coachChat`, `getCoachMessages` |
| `frontend/src/pages/AICoach.tsx` | Wire to real API, handle no-event / no-key states |
| `frontend/src/pages/wizard/Step5LLMKey.tsx` | Pass `base_url` correctly for custom provider |
| `frontend/src/pages/Settings.tsx` | Pass `base_url` on regenerate |
