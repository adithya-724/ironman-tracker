# TRAINPATH task runner — run `just` with no args to list commands.

set shell := ["bash", "-c"]
set windows-shell := ["powershell.exe", "-NoLogo", "-Command"]

default:
    @just --list

# Install all dependencies (backend + frontend)
install:
    cd backend; uv sync --extra dev
    cd frontend; pnpm install

# Start both servers for local development
dev:
    #!/usr/bin/env bash
    trap 'kill 0' EXIT
    (cd backend && uv run uvicorn trainpath.main:app --reload --port 8000) &
    (cd frontend && pnpm dev) &
    wait

# Run the whole test suite
test:
    cd backend; uv run pytest -v
    cd frontend; pnpm test:run

# Apply database migrations
migrate:
    cd backend; uv run alembic upgrade head

# Create a new migration scaffold
migration message:
    cd backend; uv run alembic revision -m "{{message}}"

# Regenerate frontend API types from the running backend
gen-api:
    cd frontend; pnpm gen:api

# Lint everything
lint:
    cd backend; uv run ruff check src tests
    cd frontend; pnpm lint

# Format backend Python
fmt:
    cd backend; uv run ruff format src tests

# Delete the local SQLite DB (destructive)
reset-db:
    rm -f ~/.trainpath/app.db ~/.trainpath/app.db-journal ~/.trainpath/app.db-wal ~/.trainpath/app.db-shm
