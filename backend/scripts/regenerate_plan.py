"""Regenerate the active plan via API and report the result.

Run from the backend directory:
    python -m scripts.regenerate_plan

This finds the current active event and calls POST /api/v1/plans/generate
so you don't have to walk through the frontend wizard again.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from sqlmodel import Session, select

from trainpath.config import get_settings
from trainpath.db.session import _create_engine
from trainpath.models import Event, Plan


def main() -> int:
    engine = _create_engine()
    with Session(engine) as session:
        # Find active plan to get its event
        active_plan = session.exec(
            select(Plan).where(Plan.is_active == True).order_by(Plan.generated_at.desc())
        ).first()

        if not active_plan:
            print("[WARN] No active plan found. Cannot determine which event to regenerate.")
            return 1

        event = session.get(Event, active_plan.event_id)
        if not event:
            print(f"[WARN] Active plan references event_id={active_plan.event_id} but that event does not exist.")
            return 1

        print(f"Active event: {event.name} (id={event.id}, date={event.event_date})")
        print(f"Current plan: id={active_plan.id}, source={active_plan.generation_source}")
        print()

        # Call the endpoint via TestClient so we don't need a running server
        from fastapi.testclient import TestClient
        from trainpath.main import create_app
        from trainpath.db.session import get_session

        app = create_app()

        def _override_get_session():
            yield session

        app.dependency_overrides[get_session] = _override_get_session

        with TestClient(app) as client:
            print("Regenerating plan...")
            resp = client.post(
                "/api/v1/plans/generate",
                json={
                    "event_id": event.id,
                    "constraints": {},
                },
            )

        app.dependency_overrides.clear()

        if resp.status_code != 200:
            print(f"[FAIL] Generation failed: HTTP {resp.status_code}")
            print(resp.text)
            return 1

        new_plan = resp.json()
        print(f"New plan: id={new_plan['id']}, source={new_plan['generation_source']}")

        if new_plan["generation_source"] == "llm":
            print("[OK] Plan is now AI-generated.")
        else:
            print("[WARN] Plan is still TEMPLATE. Check backend logs for LLM errors.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
