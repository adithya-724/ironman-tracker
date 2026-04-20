# TRAINPATH

Self-hosted endurance-event planner and tracker. See
[`docs/superpowers/specs/2026-04-20-trainpath-design.md`](docs/superpowers/specs/2026-04-20-trainpath-design.md)
for the full design.

## Prerequisites

- Python 3.12+ via `uv` (<https://docs.astral.sh/uv/>)
- Node 20+ and `pnpm` (<https://pnpm.io/>)
- `just` task runner (<https://github.com/casey/just>)

## Setup

```bash
just install         # installs backend + frontend deps
just migrate         # applies database migrations
just dev             # starts backend (:8000) and frontend (:5173)
```

Visit <http://localhost:5173> — you should see "Backend status: ok".

## Common commands

```bash
just test            # runs backend + frontend tests
just gen-api         # regenerates frontend API types from backend OpenAPI
just lint            # ruff + tsc
```

## Project layout

- `backend/` — FastAPI + SQLModel
- `frontend/` — Vite + React + shadcn/ui
- `docs/superpowers/` — specs and plans
