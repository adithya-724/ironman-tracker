# TRAINPATH v0.1 Skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up a working full-stack TRAINPATH skeleton. End state: `just dev` starts both servers; the React homepage renders "Backend status: ok" by calling `/api/v1/health` through a typed client. No domain features, no integrations, no LLM — just the foundation every v0.2+ feature will build on.

**Architecture:** Two-process dev (FastAPI :8000, Vite :5173) joined by CORS and OpenAPI type generation. Backend is a plain FastAPI app with SQLModel for ORM and Alembic wired up (no tables yet). Frontend is Vite + React 18 + shadcn/ui with TanStack Query for server state, TanStack Router for routing. A `justfile` centralises all dev commands.

**Tech Stack:** Python 3.12 · uv · FastAPI · SQLModel · Alembic · pytest · httpx · ruff || Node 20+ · pnpm · Vite 5 · React 18 · TypeScript (strict) · Tailwind 3 · shadcn/ui · TanStack Query v5 · TanStack Router · vitest · React Testing Library || justfile · openapi-typescript · GitHub Actions.

**Spec reference:** `docs/superpowers/specs/2026-04-20-trainpath-design.md` §5 (Architecture), §6 (Tech stack), §17 (Build phases — v0.1 row).

---

## File Structure

Everything this plan creates (• = new file, ~ = modified file):

```
ironman-tracker/
• .gitignore
• README.md
• justfile
• .github/workflows/ci.yml
│
├── backend/
•   .python-version
•   pyproject.toml
•   alembic.ini
•   ruff.toml
│   src/trainpath/
•     __init__.py
•     main.py
•     config.py
•     api/__init__.py
•     api/v1/__init__.py
•     api/v1/router.py
•     api/v1/health.py
•     core/__init__.py
•     core/cors.py
•     db/__init__.py
•     db/session.py
•     migrations/env.py
•     migrations/script.py.mako
•     migrations/versions/.gitkeep
│   tests/
•     __init__.py
•     conftest.py
•     api/__init__.py
•     api/test_health.py
•     core/__init__.py
•     core/test_cors.py
│
├── frontend/
•   package.json
•   tsconfig.json
•   tsconfig.node.json
•   vite.config.ts
•   tailwind.config.ts
•   postcss.config.cjs
•   components.json
•   index.html
•   .env.example
•   .gitignore
│   src/
•     main.tsx
•     App.tsx
•     index.css
•     vite-env.d.ts
•     api/client.ts
•     api/schema.ts
•     components/ui/button.tsx
•     lib/utils.ts
│   tests/
•     App.test.tsx
•     setup.ts
│
└── docs/superpowers/plans/
•   2026-04-20-trainpath-v0.1-skeleton.md  (this file)
```

**Responsibility boundaries:**
- `backend/src/trainpath/api/v1/*` — HTTP layer only. No business logic.
- `backend/src/trainpath/db/session.py` — engine and session factory only. No queries.
- `backend/src/trainpath/config.py` — all env/config. Imported once at startup.
- `frontend/src/api/client.ts` — HTTP plumbing only. No React.
- `frontend/src/routes/*` — (introduced v0.2) page-level components only.
- `justfile` — the single source of truth for dev commands.

---

## Tasks

### Task 1: Root `.gitignore` and directory skeleton

**Files:**
- Create: `.gitignore`
- Create: `backend/` `frontend/` `.github/workflows/` (empty)

- [ ] **Step 1: Create `.gitignore` with content below.**

```gitignore
# OS / IDE
.DS_Store
Thumbs.db
.vscode/
.idea/
*.swp

# Environment
.env
.env.local
.env.*.local
!.env.example

# Claude / superpowers workspace
.claude/
.superpowers/

# Python
__pycache__/
*.pyc
*.pyo
*.egg-info/
.pytest_cache/
.ruff_cache/
.mypy_cache/
.venv/
dist/
build/

# uv
.uv/

# Node
node_modules/
frontend/dist/
frontend/.vite/
coverage/

# Database
*.db
*.db-journal
*.db-wal
*.db-shm

# Backups
~/.trainpath/
```

- [ ] **Step 2: Create empty directory placeholders so git tracks them.**

```bash
mkdir -p backend/src/trainpath frontend/src .github/workflows
```

- [ ] **Step 3: Commit.**

```bash
git add .gitignore
git commit -m "chore: add root gitignore"
```

---

### Task 2: Root `README.md`

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write `README.md`.**

```markdown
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
```

- [ ] **Step 2: Commit.**

```bash
git add README.md
git commit -m "docs: add root README with setup instructions"
```

---

### Task 3: Backend project bootstrap (`pyproject.toml`)

**Files:**
- Create: `backend/.python-version`
- Create: `backend/pyproject.toml`
- Create: `backend/ruff.toml`
- Create: `backend/src/trainpath/__init__.py`

- [ ] **Step 1: Write `backend/.python-version`.**

```
3.12
```

- [ ] **Step 2: Write `backend/pyproject.toml`.**

```toml
[project]
name = "trainpath"
version = "0.1.0"
description = "Self-hosted endurance-event planner and tracker"
requires-python = ">=3.12"
dependencies = [
    "fastapi>=0.115.0",
    "uvicorn[standard]>=0.32.0",
    "sqlmodel>=0.0.22",
    "alembic>=1.14.0",
    "pydantic>=2.9.0",
    "pydantic-settings>=2.6.0",
    "httpx>=0.28.0",
]

[project.optional-dependencies]
dev = [
    "pytest>=8.3.0",
    "pytest-asyncio>=0.24.0",
    "ruff>=0.8.0",
]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.hatch.build.targets.wheel]
packages = ["src/trainpath"]

[tool.pytest.ini_options]
testpaths = ["tests"]
pythonpath = ["src"]
asyncio_mode = "auto"
```

- [ ] **Step 3: Write `backend/ruff.toml`.**

```toml
line-length = 100
target-version = "py312"

[lint]
select = ["E", "F", "W", "I", "UP", "B", "SIM", "RUF"]
ignore = ["E501"]  # line length handled by formatter
```

- [ ] **Step 4: Write `backend/src/trainpath/__init__.py`.**

```python
__version__ = "0.1.0"
```

- [ ] **Step 5: Install deps with `uv`.**

```bash
cd backend && uv sync --extra dev
```

Expected: `uv.lock` is generated, a `.venv/` appears under `backend/`.

- [ ] **Step 6: Verify the package is importable.**

```bash
cd backend && uv run python -c "import trainpath; print(trainpath.__version__)"
```

Expected output: `0.1.0`

- [ ] **Step 7: Commit.**

```bash
git add backend/.python-version backend/pyproject.toml backend/ruff.toml backend/src/trainpath/__init__.py backend/uv.lock
git commit -m "feat(backend): bootstrap Python project with FastAPI + SQLModel deps"
```

---

### Task 4: Backend config module

**Files:**
- Create: `backend/src/trainpath/config.py`

- [ ] **Step 1: Write `backend/src/trainpath/config.py`.**

```python
"""Centralised configuration. Read once at import time.

Environment variables override defaults. An `.env` file in the backend
directory is loaded automatically via pydantic-settings.
"""

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


DEFAULT_DATA_DIR = Path.home() / ".trainpath"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="TRAINPATH_",
        extra="ignore",
    )

    environment: str = Field(default="development")
    data_dir: Path = Field(default=DEFAULT_DATA_DIR)
    database_url: str | None = Field(default=None)
    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:5173"]
    )

    @property
    def resolved_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        self.data_dir.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{self.data_dir / 'app.db'}"


@lru_cache
def get_settings() -> Settings:
    return Settings()
```

- [ ] **Step 2: Verify settings load cleanly.**

```bash
cd backend && uv run python -c "from trainpath.config import get_settings; s = get_settings(); print(s.environment, s.resolved_database_url)"
```

Expected output contains: `development sqlite:///.../app.db`

- [ ] **Step 3: Commit.**

```bash
git add backend/src/trainpath/config.py
git commit -m "feat(backend): add Settings config module"
```

---

### Task 5: SQLModel engine + session factory

**Files:**
- Create: `backend/src/trainpath/db/__init__.py`
- Create: `backend/src/trainpath/db/session.py`

- [ ] **Step 1: Write `backend/src/trainpath/db/__init__.py`.**

```python
from trainpath.db.session import engine, get_session

__all__ = ["engine", "get_session"]
```

- [ ] **Step 2: Write `backend/src/trainpath/db/session.py`.**

```python
"""SQLModel engine and session factory.

Enables SQLite WAL mode for concurrent reads during writes.
"""

from collections.abc import Generator

from sqlalchemy.engine import Engine
from sqlalchemy.event import listens_for
from sqlmodel import Session, create_engine

from trainpath.config import get_settings


def _create_engine() -> Engine:
    settings = get_settings()
    return create_engine(
        settings.resolved_database_url,
        echo=settings.environment == "development",
        connect_args={"check_same_thread": False}
        if settings.resolved_database_url.startswith("sqlite")
        else {},
    )


engine: Engine = _create_engine()


@listens_for(engine, "connect")
def _enable_sqlite_wal(dbapi_conn, _):
    if engine.dialect.name == "sqlite":
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def get_session() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session
```

- [ ] **Step 3: Verify engine instantiates.**

```bash
cd backend && uv run python -c "from trainpath.db import engine; print(engine.url)"
```

Expected: prints a `sqlite:///...` URL.

- [ ] **Step 4: Commit.**

```bash
git add backend/src/trainpath/db/
git commit -m "feat(backend): add SQLModel engine with SQLite WAL mode"
```

---

### Task 6: FastAPI application entrypoint

**Files:**
- Create: `backend/src/trainpath/main.py`
- Create: `backend/src/trainpath/api/__init__.py`
- Create: `backend/src/trainpath/api/v1/__init__.py`
- Create: `backend/src/trainpath/api/v1/router.py`

- [ ] **Step 1: Create empty `__init__.py` files.**

```bash
cd backend && touch src/trainpath/api/__init__.py src/trainpath/api/v1/__init__.py
```

- [ ] **Step 2: Write `backend/src/trainpath/api/v1/router.py`.**

```python
"""v1 API router. Mounts all v1 endpoint modules."""

from fastapi import APIRouter

router = APIRouter(prefix="/api/v1")
```

- [ ] **Step 3: Write `backend/src/trainpath/main.py`.**

```python
"""FastAPI application factory."""

from fastapi import FastAPI

from trainpath import __version__
from trainpath.api.v1.router import router as v1_router


def create_app() -> FastAPI:
    app = FastAPI(
        title="TRAINPATH",
        version=__version__,
        docs_url="/docs",
        redoc_url=None,
    )
    app.include_router(v1_router)
    return app


app = create_app()
```

- [ ] **Step 4: Verify the app boots and exposes OpenAPI.**

```bash
cd backend && uv run python -c "from trainpath.main import app; print([r.path for r in app.routes])"
```

Expected output includes `/openapi.json` and `/docs`.

- [ ] **Step 5: Commit.**

```bash
git add backend/src/trainpath/main.py backend/src/trainpath/api/
git commit -m "feat(backend): add FastAPI app factory with v1 router scaffold"
```

---

### Task 7: `/health` endpoint (TDD)

**Files:**
- Create: `backend/tests/__init__.py`
- Create: `backend/tests/conftest.py`
- Create: `backend/tests/api/__init__.py`
- Create: `backend/tests/api/test_health.py`
- Create: `backend/src/trainpath/api/v1/health.py`

- [ ] **Step 1: Create empty test package files.**

```bash
cd backend && touch tests/__init__.py tests/api/__init__.py
```

- [ ] **Step 2: Write `backend/tests/conftest.py` with a `TestClient` fixture.**

```python
"""Shared pytest fixtures."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from trainpath.main import create_app


@pytest.fixture
def client() -> Iterator[TestClient]:
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client
```

- [ ] **Step 3: Write the failing test `backend/tests/api/test_health.py`.**

```python
"""Tests for the /health endpoint."""

from fastapi.testclient import TestClient


def test_health_returns_ok(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert "version" in payload
    assert "timestamp" in payload


def test_health_version_matches_package(client: TestClient) -> None:
    from trainpath import __version__

    response = client.get("/api/v1/health")

    assert response.json()["version"] == __version__
```

- [ ] **Step 4: Run the tests and confirm they fail.**

```bash
cd backend && uv run pytest tests/api/test_health.py -v
```

Expected: both tests fail with a 404 (no such route).

- [ ] **Step 5: Write `backend/src/trainpath/api/v1/health.py`.**

```python
"""Liveness endpoint. Returns 200 with version info."""

from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

from trainpath import __version__

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    status: Literal["ok"]
    version: str
    timestamp: datetime


@router.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        version=__version__,
        timestamp=datetime.now(UTC),
    )
```

- [ ] **Step 6: Mount the health router in the v1 router.**

Modify `backend/src/trainpath/api/v1/router.py` to:

```python
"""v1 API router. Mounts all v1 endpoint modules."""

from fastapi import APIRouter

from trainpath.api.v1.health import router as health_router

router = APIRouter(prefix="/api/v1")
router.include_router(health_router)
```

- [ ] **Step 7: Run the tests and confirm they pass.**

```bash
cd backend && uv run pytest tests/api/test_health.py -v
```

Expected: both tests pass.

- [ ] **Step 8: Manually sanity-check by running the server.**

```bash
cd backend && uv run uvicorn trainpath.main:app --port 8000
```

In another terminal:

```bash
curl http://localhost:8000/api/v1/health
```

Expected: JSON with `{"status": "ok", "version": "0.1.0", "timestamp": "..."}`. Stop the server with Ctrl+C.

- [ ] **Step 9: Commit.**

```bash
git add backend/tests/ backend/src/trainpath/api/v1/health.py backend/src/trainpath/api/v1/router.py
git commit -m "feat(backend): add /health endpoint and test fixture"
```

---

### Task 8: CORS middleware (TDD)

**Files:**
- Create: `backend/src/trainpath/core/__init__.py`
- Create: `backend/src/trainpath/core/cors.py`
- Modify: `backend/src/trainpath/main.py`
- Create: `backend/tests/core/__init__.py`
- Create: `backend/tests/core/test_cors.py`

- [ ] **Step 1: Create empty package files.**

```bash
cd backend && touch src/trainpath/core/__init__.py tests/core/__init__.py
```

- [ ] **Step 2: Write the failing test `backend/tests/core/test_cors.py`.**

```python
"""Tests for CORS configuration."""

from fastapi.testclient import TestClient


def test_cors_allows_configured_frontend_origin(client: TestClient) -> None:
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_rejects_unknown_origin(client: TestClient) -> None:
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://evil.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.headers.get("access-control-allow-origin") != "http://evil.example.com"
```

- [ ] **Step 3: Run the tests; they should fail (CORS not wired).**

```bash
cd backend && uv run pytest tests/core/test_cors.py -v
```

Expected: first test fails because `access-control-allow-origin` is missing.

- [ ] **Step 4: Write `backend/src/trainpath/core/cors.py`.**

```python
"""CORS middleware setup."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from trainpath.config import get_settings


def configure_cors(app: FastAPI) -> None:
    settings = get_settings()
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
```

- [ ] **Step 5: Modify `backend/src/trainpath/main.py` to call `configure_cors`.**

Replace the file contents with:

```python
"""FastAPI application factory."""

from fastapi import FastAPI

from trainpath import __version__
from trainpath.api.v1.router import router as v1_router
from trainpath.core.cors import configure_cors


def create_app() -> FastAPI:
    app = FastAPI(
        title="TRAINPATH",
        version=__version__,
        docs_url="/docs",
        redoc_url=None,
    )
    configure_cors(app)
    app.include_router(v1_router)
    return app


app = create_app()
```

- [ ] **Step 6: Run the CORS tests.**

```bash
cd backend && uv run pytest tests/core/test_cors.py -v
```

Expected: both tests pass.

- [ ] **Step 7: Run the full backend test suite.**

```bash
cd backend && uv run pytest -v
```

Expected: all tests (health + cors) pass.

- [ ] **Step 8: Commit.**

```bash
git add backend/src/trainpath/core/ backend/src/trainpath/main.py backend/tests/core/
git commit -m "feat(backend): wire CORS middleware with configurable origins"
```

---

### Task 9: Alembic initialization

**Files:**
- Create: `backend/alembic.ini`
- Create: `backend/src/trainpath/migrations/env.py`
- Create: `backend/src/trainpath/migrations/script.py.mako`
- Create: `backend/src/trainpath/migrations/versions/.gitkeep`

- [ ] **Step 1: Write `backend/alembic.ini`.**

```ini
[alembic]
script_location = src/trainpath/migrations
prepend_sys_path = src
version_path_separator = os
sqlalchemy.url =

[loggers]
keys = root,sqlalchemy,alembic

[handlers]
keys = console

[formatters]
keys = generic

[logger_root]
level = WARN
handlers = console
qualname =

[logger_sqlalchemy]
level = WARN
handlers =
qualname = sqlalchemy.engine

[logger_alembic]
level = INFO
handlers =
qualname = alembic

[handler_console]
class = StreamHandler
args = (sys.stderr,)
level = NOTSET
formatter = generic

[formatter_generic]
format = %(levelname)-5.5s [%(name)s] %(message)s
datefmt = %H:%M:%S
```

- [ ] **Step 2: Create the migrations directory and placeholder.**

```bash
cd backend && mkdir -p src/trainpath/migrations/versions && touch src/trainpath/migrations/versions/.gitkeep
```

- [ ] **Step 3: Write `backend/src/trainpath/migrations/script.py.mako`.**

```mako
"""${message}

Revision ID: ${up_revision}
Revises: ${down_revision | comma,n}
Create Date: ${create_date}

"""
from alembic import op
import sqlalchemy as sa
import sqlmodel
${imports if imports else ""}

# revision identifiers, used by Alembic.
revision = ${repr(up_revision)}
down_revision = ${repr(down_revision)}
branch_labels = ${repr(branch_labels)}
depends_on = ${repr(depends_on)}


def upgrade() -> None:
    ${upgrades if upgrades else "pass"}


def downgrade() -> None:
    ${downgrades if downgrades else "pass"}
```

- [ ] **Step 4: Write `backend/src/trainpath/migrations/env.py`.**

```python
"""Alembic environment configuration.

Reads the database URL from trainpath.config so migrations target the
same SQLite file the app uses.
"""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool
from sqlmodel import SQLModel

from trainpath.config import get_settings

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = SQLModel.metadata


def _get_url() -> str:
    return get_settings().resolved_database_url


def run_migrations_offline() -> None:
    context.configure(
        url=_get_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    configuration = config.get_section(config.config_ini_section, {})
    configuration["sqlalchemy.url"] = _get_url()
    connectable = engine_from_config(
        configuration, prefix="sqlalchemy.", poolclass=pool.NullPool
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
```

- [ ] **Step 5: Verify Alembic can generate an empty baseline migration.**

```bash
cd backend && uv run alembic revision -m "baseline"
```

Expected: a new file appears in `src/trainpath/migrations/versions/` (e.g. `abc123_baseline.py`) with empty `upgrade`/`downgrade` functions.

- [ ] **Step 6: Run the migration; it should succeed with no changes.**

```bash
cd backend && uv run alembic upgrade head
```

Expected: "Running upgrade -> abc123, baseline" (or similar), no errors. The `~/.trainpath/app.db` file now exists with an `alembic_version` table.

- [ ] **Step 7: Commit.**

```bash
git add backend/alembic.ini backend/src/trainpath/migrations/
git commit -m "feat(backend): initialize Alembic with baseline migration"
```

---

### Task 10: Frontend Vite + React bootstrap

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tsconfig.node.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/index.html`
- Create: `frontend/.env.example`
- Create: `frontend/.gitignore`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/index.css`
- Create: `frontend/src/vite-env.d.ts`

- [ ] **Step 1: Write `frontend/package.json`.**

```json
{
  "name": "trainpath-frontend",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:run": "vitest run",
    "lint": "tsc -b --noEmit",
    "gen:api": "openapi-typescript http://localhost:8000/openapi.json -o src/api/schema.ts"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.59.0",
    "@tanstack/react-router": "^1.87.0",
    "clsx": "^2.1.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "tailwind-merge": "^2.5.0"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.5.0",
    "@testing-library/react": "^16.0.0",
    "@types/node": "^22.0.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.0",
    "jsdom": "^25.0.0",
    "openapi-typescript": "^7.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.6.0",
    "vite": "^5.4.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 2: Install dependencies.**

```bash
cd frontend && pnpm install
```

Expected: `node_modules/` is created, `pnpm-lock.yaml` is generated.

- [ ] **Step 3: Write `frontend/tsconfig.json`.**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src", "tests"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 4: Write `frontend/tsconfig.node.json`.**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "noEmit": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 5: Write `frontend/vite.config.ts`.**

```typescript
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
  },
});
```

- [ ] **Step 6: Write `frontend/index.html`.**

```html
<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='12' fill='%2300d4ff'/%3E%3C/svg%3E" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>TRAINPATH</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 7: Write `frontend/.env.example`.**

```
VITE_API_URL=http://localhost:8000
```

- [ ] **Step 8: Write `frontend/.gitignore`.**

```gitignore
node_modules/
dist/
.vite/
.env
.env.local
coverage/
*.log
```

- [ ] **Step 9: Write `frontend/src/vite-env.d.ts`.**

```typescript
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

- [ ] **Step 10: Write `frontend/src/index.css` (placeholder; Tailwind added in Task 11).**

```css
html, body {
  margin: 0;
  padding: 0;
  font-family: system-ui, sans-serif;
  background: #0a0e1a;
  color: #e6eaf5;
}

#root {
  min-height: 100vh;
}
```

- [ ] **Step 11: Write `frontend/src/App.tsx` (minimal; `/health` wiring comes in Task 15).**

```tsx
export function App() {
  return (
    <main style={{ padding: 32 }}>
      <h1>TRAINPATH</h1>
      <p>Skeleton is up.</p>
    </main>
  );
}
```

- [ ] **Step 12: Write `frontend/src/main.tsx`.**

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root not found");

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

- [ ] **Step 13: Run the dev server to verify.**

```bash
cd frontend && pnpm dev
```

Expected: Vite reports "Local: http://localhost:5173/". Opening that URL in a browser shows "TRAINPATH" on a dark background. Stop with Ctrl+C.

- [ ] **Step 14: Run the type check.**

```bash
cd frontend && pnpm lint
```

Expected: no errors.

- [ ] **Step 15: Commit.**

```bash
git add frontend/
git commit -m "feat(frontend): bootstrap Vite + React + TypeScript project"
```

---

### Task 11: Tailwind CSS setup

**Files:**
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/postcss.config.cjs`
- Modify: `frontend/src/index.css`

- [ ] **Step 1: Write `frontend/tailwind.config.ts`.**

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#0a0e1a",
          2: "#0f1524",
          3: "#161d33",
        },
        line: "#1f2942",
        text: {
          DEFAULT: "#e6eaf5",
          dim: "#8891ab",
          mute: "#5a6380",
        },
        cyan: {
          DEFAULT: "#00d4ff",
          dim: "#0096b8",
        },
        amber: "#ffb020",
        coral: "#ff6b5a",
        success: "#3cd88a",
        danger: "#ff4d6d",
      },
      fontFamily: {
        heading: ["'Space Grotesk'", "sans-serif"],
        mono: ["'JetBrains Mono'", "monospace"],
        body: ["'Inter'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
```

- [ ] **Step 2: Write `frontend/postcss.config.cjs`.**

```javascript
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 3: Replace `frontend/src/index.css`.**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@import url("https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;600;700&family=Inter:wght@400;500;600&display=swap");

html, body {
  margin: 0;
  padding: 0;
}

body {
  @apply bg-bg text-text font-body;
  -webkit-font-smoothing: antialiased;
}

#root {
  min-height: 100vh;
}
```

- [ ] **Step 4: Update `frontend/src/App.tsx` to use Tailwind classes.**

```tsx
export function App() {
  return (
    <main className="p-8">
      <h1 className="font-heading text-3xl font-bold text-cyan">TRAINPATH</h1>
      <p className="mt-2 text-text-dim">Skeleton is up.</p>
    </main>
  );
}
```

- [ ] **Step 5: Run the dev server and verify Tailwind classes apply.**

```bash
cd frontend && pnpm dev
```

Open <http://localhost:5173/>. The heading should be cyan, body font should be Inter. Stop with Ctrl+C.

- [ ] **Step 6: Type check.**

```bash
cd frontend && pnpm lint
```

Expected: no errors.

- [ ] **Step 7: Commit.**

```bash
git add frontend/tailwind.config.ts frontend/postcss.config.cjs frontend/src/index.css frontend/src/App.tsx
git commit -m "feat(frontend): configure Tailwind with TRAINPATH design tokens"
```

---

### Task 12: shadcn/ui init + `Button` component

**Files:**
- Create: `frontend/components.json`
- Create: `frontend/src/lib/utils.ts`
- Create: `frontend/src/components/ui/button.tsx`

- [ ] **Step 1: Write `frontend/components.json`.**

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "src/index.css",
    "baseColor": "neutral",
    "cssVariables": false,
    "prefix": ""
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}
```

- [ ] **Step 2: Install shadcn runtime deps.**

```bash
cd frontend && pnpm add class-variance-authority @radix-ui/react-slot lucide-react
```

- [ ] **Step 3: Write `frontend/src/lib/utils.ts`.**

```typescript
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
```

- [ ] **Step 4: Write `frontend/src/components/ui/button.tsx`.**

This is the canonical shadcn `Button` with our theme colors substituted.

```tsx
import { Slot } from "@radix-ui/react-slot";
import { type VariantProps, cva } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-cyan text-bg hover:brightness-110",
        secondary: "bg-bg-3 text-text border border-line hover:border-cyan",
        ghost: "bg-transparent text-text hover:bg-bg-3",
        danger: "bg-danger text-white hover:brightness-110",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-12 px-6 text-base",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
```

- [ ] **Step 5: Verify the button renders by dropping it into `App.tsx`.**

Replace `frontend/src/App.tsx`:

```tsx
import { Button } from "@/components/ui/button";

export function App() {
  return (
    <main className="p-8 space-y-4">
      <h1 className="font-heading text-3xl font-bold text-cyan">TRAINPATH</h1>
      <p className="text-text-dim">Skeleton is up.</p>
      <Button>Primary</Button>
      <Button variant="secondary">Secondary</Button>
    </main>
  );
}
```

- [ ] **Step 6: Run the dev server and verify both buttons render.**

```bash
cd frontend && pnpm dev
```

Expected: visually, primary is cyan-filled, secondary is outlined. Stop with Ctrl+C.

- [ ] **Step 7: Type check.**

```bash
cd frontend && pnpm lint
```

Expected: no errors.

- [ ] **Step 8: Commit.**

```bash
git add frontend/components.json frontend/src/lib/ frontend/src/components/ frontend/src/App.tsx frontend/package.json frontend/pnpm-lock.yaml
git commit -m "feat(frontend): add shadcn/ui Button with TRAINPATH variants"
```

---

### Task 13: TanStack Query provider

**Files:**
- Modify: `frontend/src/main.tsx`

- [ ] **Step 1: Update `frontend/src/main.tsx` to wrap the app in `QueryClientProvider`.**

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30_000,
      retry: 1,
    },
  },
});

const root = document.getElementById("root");
if (!root) throw new Error("#root not found");

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
```

- [ ] **Step 2: Type check.**

```bash
cd frontend && pnpm lint
```

Expected: no errors.

- [ ] **Step 3: Commit.**

```bash
git add frontend/src/main.tsx
git commit -m "feat(frontend): wire TanStack Query provider at the app root"
```

---

### Task 14: Typed API client

**Files:**
- Create: `frontend/src/api/client.ts`
- Create: `frontend/src/api/schema.ts` (placeholder; regenerated in Task 16)

- [ ] **Step 1: Write a placeholder `frontend/src/api/schema.ts` so imports resolve before Task 16 runs the generator.**

```typescript
// Auto-generated from the backend's OpenAPI schema by `pnpm gen:api`.
// This placeholder file will be overwritten the first time the generator runs.

export interface paths {
  "/api/v1/health": {
    get: {
      responses: {
        200: {
          content: {
            "application/json": {
              status: "ok";
              version: string;
              timestamp: string;
            };
          };
        };
      };
    };
  };
}

export type components = Record<string, never>;
```

- [ ] **Step 2: Write `frontend/src/api/client.ts`.**

```typescript
import type { paths } from "./schema";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(`API error ${status}`);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const body = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    throw new ApiError(response.status, body);
  }
  return body as T;
}

type HealthResponse = paths["/api/v1/health"]["get"]["responses"][200]["content"]["application/json"];

export const api = {
  health: (): Promise<HealthResponse> => request<HealthResponse>("/api/v1/health"),
};
```

- [ ] **Step 3: Type check.**

```bash
cd frontend && pnpm lint
```

Expected: no errors.

- [ ] **Step 4: Commit.**

```bash
git add frontend/src/api/
git commit -m "feat(frontend): add typed API client with /health endpoint"
```

---

### Task 15: `/health` consumption UI (TDD)

**Files:**
- Create: `frontend/tests/setup.ts`
- Create: `frontend/tests/App.test.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Write `frontend/tests/setup.ts`.**

```typescript
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 2: Write the failing test `frontend/tests/App.test.tsx`.**

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";

describe("App", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    fetchMock.mockReset();
  });

  it("renders backend status from /health", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ status: "ok", version: "0.1.0", timestamp: "2026-04-20T00:00:00Z" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Backend status:/)).toBeInTheDocument();
      expect(screen.getByText(/ok/)).toBeInTheDocument();
    });
  });
});
```

- [ ] **Step 3: Run the test to confirm it fails.**

```bash
cd frontend && pnpm test:run tests/App.test.tsx
```

Expected: fails because `App` still shows the static "Skeleton is up." text.

- [ ] **Step 4: Replace `frontend/src/App.tsx` with the health-fetching version.**

```tsx
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { api } from "@/api/client";

export function App() {
  const health = useQuery({ queryKey: ["health"], queryFn: api.health });

  return (
    <main className="p-8 space-y-4">
      <h1 className="font-heading text-3xl font-bold text-cyan">TRAINPATH</h1>

      <p className="text-text-dim font-mono">
        Backend status:{" "}
        {health.isPending && <span>loading…</span>}
        {health.isError && <span className="text-danger">unreachable</span>}
        {health.data && (
          <span className="text-success">
            {health.data.status} (v{health.data.version})
          </span>
        )}
      </p>

      <Button onClick={() => health.refetch()}>Refresh</Button>
    </main>
  );
}
```

- [ ] **Step 5: Run the test to confirm it passes.**

```bash
cd frontend && pnpm test:run tests/App.test.tsx
```

Expected: pass.

- [ ] **Step 6: Manually verify in a browser.**

In one terminal:

```bash
cd backend && uv run uvicorn trainpath.main:app --port 8000
```

In another:

```bash
cd frontend && pnpm dev
```

Open <http://localhost:5173/>. Expected: the line reads "Backend status: ok (v0.1.0)" in green. Stop both.

- [ ] **Step 7: Commit.**

```bash
git add frontend/tests/ frontend/src/App.tsx
git commit -m "feat(frontend): consume /health through typed client"
```

---

### Task 16: OpenAPI type generation pipeline

**Files:**
- Modify: `frontend/src/api/schema.ts` (regenerated)

- [ ] **Step 1: With the backend running on :8000, regenerate the schema.**

In one terminal:

```bash
cd backend && uv run uvicorn trainpath.main:app --port 8000
```

In another:

```bash
cd frontend && pnpm gen:api
```

Expected: `frontend/src/api/schema.ts` is rewritten. It still contains a `paths["/api/v1/health"]` entry. Stop the backend.

- [ ] **Step 2: Run the frontend type check to confirm the regenerated schema is compatible.**

```bash
cd frontend && pnpm lint
```

Expected: no errors.

- [ ] **Step 3: Run the frontend tests to confirm nothing regressed.**

```bash
cd frontend && pnpm test:run
```

Expected: pass.

- [ ] **Step 4: Commit the regenerated schema.**

```bash
git add frontend/src/api/schema.ts
git commit -m "chore(frontend): regenerate OpenAPI types from backend"
```

---

### Task 17: `justfile` with unified dev commands

**Files:**
- Create: `justfile`

- [ ] **Step 1: Write `justfile` at the repo root.**

```make
# TRAINPATH task runner — run `just` with no args to list commands.

set shell := ["bash", "-c"]
set windows-shell := ["powershell.exe", "-NoLogo", "-Command"]

default:
    @just --list

# Install all dependencies (backend + frontend)
install:
    cd backend && uv sync --extra dev
    cd frontend && pnpm install

# Start both servers for local development
dev:
    #!/usr/bin/env bash
    trap 'kill 0' EXIT
    (cd backend && uv run uvicorn trainpath.main:app --reload --port 8000) &
    (cd frontend && pnpm dev) &
    wait

# Run the whole test suite
test:
    cd backend && uv run pytest -v
    cd frontend && pnpm test:run

# Apply database migrations
migrate:
    cd backend && uv run alembic upgrade head

# Create a new migration scaffold
migration message:
    cd backend && uv run alembic revision -m "{{message}}"

# Regenerate frontend API types from the running backend
gen-api:
    cd frontend && pnpm gen:api

# Lint everything
lint:
    cd backend && uv run ruff check src tests
    cd frontend && pnpm lint

# Format backend Python
fmt:
    cd backend && uv run ruff format src tests

# Delete the local SQLite DB (destructive)
reset-db:
    rm -f ~/.trainpath/app.db ~/.trainpath/app.db-journal ~/.trainpath/app.db-wal ~/.trainpath/app.db-shm
```

**Note for Windows users:** The `dev` recipe uses a bash shell block. On Windows/Git-Bash this works if `bash` is on PATH. For PowerShell-only environments, start the two processes manually in separate terminals (documented in `README.md`).

- [ ] **Step 2: Verify `just` lists commands.**

```bash
just
```

Expected: a list of recipes (`install`, `dev`, `test`, etc.).

- [ ] **Step 3: Verify each command individually.**

```bash
just install
just test
just migrate
just lint
```

Each should complete without error.

- [ ] **Step 4: Verify `just dev` starts both servers.**

```bash
just dev
```

Expected: backend log lines plus Vite's "Local: http://localhost:5173" line interleave. Open <http://localhost:5173/>, verify "Backend status: ok". Stop with Ctrl+C.

- [ ] **Step 5: Commit.**

```bash
git add justfile
git commit -m "feat: add justfile with install/dev/test/migrate/gen-api recipes"
```

---

### Task 18: GitHub Actions CI

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Write `.github/workflows/ci.yml`.**

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v4
        with:
          python-version: "3.12"
      - run: uv sync --extra dev
      - run: uv run ruff check src tests
      - run: uv run pytest -v

  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 9
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: pnpm
          cache-dependency-path: frontend/pnpm-lock.yaml
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm test:run
```

- [ ] **Step 2: Commit.**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: add GitHub Actions workflow for backend and frontend"
```

---

### Task 19: End-to-end smoke verification

**Purpose:** final belt-and-braces pass to confirm the v0.1 milestone success criterion from the spec (§17): *"`just dev` starts both servers; a trivial `/health` endpoint returns from frontend."*

- [ ] **Step 1: From a clean clone state, run `just install`.**

```bash
just install
```

Expected: backend `.venv` is created and frontend `node_modules/` is populated.

- [ ] **Step 2: Apply migrations.**

```bash
just migrate
```

Expected: `~/.trainpath/app.db` exists. `alembic_version` table is populated.

- [ ] **Step 3: Run the full test suite.**

```bash
just test
```

Expected: all backend tests (health + cors) and all frontend tests (App) pass.

- [ ] **Step 4: Run lint.**

```bash
just lint
```

Expected: no ruff or tsc errors.

- [ ] **Step 5: Start both servers.**

```bash
just dev
```

- [ ] **Step 6: Verify in browser.**

Open <http://localhost:5173/>. The page shows:
- "TRAINPATH" heading in cyan
- "Backend status: ok (v0.1.0)" in green
- A "Refresh" button

Click "Refresh" — the timestamp in the backend response changes on each click (visible in the DevTools Network tab).

- [ ] **Step 7: Stop both servers and tag the milestone.**

```bash
git tag v0.1.0
git log --oneline | head -20
```

Expected: the recent commits are visible and tagged.

---

## Self-Review Notes

**Spec coverage (§17 v0.1 success criterion):** *"`just dev` starts both servers; a trivial `/health` endpoint returns from frontend."* — covered by Tasks 7, 15, 17, 19.

**§5 Architecture:** two-process dev with CORS — Tasks 6, 8, 10, 17.
**§6.1 Backend stack:** FastAPI + SQLModel + Alembic + ruff + pytest — Tasks 3, 5, 7, 9.
**§6.2 Frontend stack:** Vite + React + TS (strict) + Tailwind + shadcn + TanStack Query — Tasks 10, 11, 12, 13, 15.
**§6.3 Shared ops:** `openapi-typescript` generation, `justfile`, GitHub Actions — Tasks 14, 16, 17, 18.
**§15 Security:** `~/.trainpath/` data directory, DB file location — Task 4.
**§16 Design system (token subset):** design tokens in Tailwind config — Task 11.

Out-of-scope for v0.1 (tracked for future milestones):
- Domain models (Events, Plans, Activities) — v0.2
- First-run wizard — v0.2
- Strava integration — v0.3
- LLM integration — v0.5

**Placeholder scan:** No TBD / TODO strings remain in the plan.

**Type consistency check:**
- `HealthResponse` shape is identical in `backend/src/trainpath/api/v1/health.py`, the placeholder in `frontend/src/api/schema.ts`, and the test fixture in `frontend/tests/App.test.tsx` — all three list `status`, `version`, `timestamp`.
- `api.health()` in Task 14 matches the React `useQuery` call in Task 15.
- `configure_cors(app)` in Task 8 is the exact function name imported in `main.py`.

---

## Out of scope (explicit list)

- No `User`, `Event`, `Plan`, `Activity`, or any other domain model — those arrive with v0.2.
- No authentication — the app is single-user by design.
- No Docker / deployment packaging — v0.6 concern.
- No OpenAPI webhooks or WebSocket endpoints.
- No theming toggle (dark mode is the only mode).

---

## Execution note

Two execution options are offered after this plan is saved. Either approach is acceptable for v0.1 since it is heavy on scaffolding with clear checkpoints and no deep domain logic yet.
