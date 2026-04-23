"""Diagnose why the active plan shows TEMPLATE instead of LLM.

Run from the backend directory:
    python -m scripts.diagnose_plan_source

Or with uv:
    uv run python -m scripts.diagnose_plan_source
"""

from __future__ import annotations

import os
import sqlite3
import sys
from pathlib import Path

import httpx


def check_env_file() -> dict:
    """Parse .env manually to spot formatting issues pydantic might hide."""
    env_path = Path(__file__).parent.parent / ".env"
    result = {
        "path": str(env_path),
        "exists": env_path.exists(),
        "raw_key": None,
        "stripped_key": None,
        "leading_space": False,
        "trailing_space": False,
        "empty": True,
    }
    if not env_path.exists():
        return result

    for line in env_path.read_text().splitlines():
        if line.startswith("TRAINPATH_LLM_API_KEY="):
            raw = line.split("=", 1)[1]
            result["raw_key"] = raw
            result["stripped_key"] = raw.strip()
            result["empty"] = len(raw) == 0
            result["leading_space"] = raw != raw.lstrip()
            result["trailing_space"] = raw != raw.rstrip()
            break
    return result


def check_pydantic_config() -> dict:
    """Load the actual backend settings to see what pydantic sees."""
    sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
    from trainpath.config import get_settings

    cfg = get_settings()
    return {
        "llm_api_key_length": len(cfg.llm_api_key) if cfg.llm_api_key else 0,
        "llm_api_key_first_char": repr(cfg.llm_api_key[:1]) if cfg.llm_api_key else None,
        "llm_api_key_last_char": repr(cfg.llm_api_key[-1:]) if cfg.llm_api_key else None,
        "llm_base_url": cfg.llm_base_url,
        "llm_provider": cfg.llm_provider,
        "llm_plan_model": cfg.llm_plan_model,
        "is_truthy": bool(cfg.llm_api_key or cfg.llm_base_url),
    }


def test_openai_key(api_key: str) -> dict:
    """Make a cheap API call to verify the key works."""
    if not api_key:
        return {"skipped": True, "reason": "no api key"}

    try:
        resp = httpx.post(
            "https://api.openai.com/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": "gpt-4o-mini",
                "messages": [{"role": "user", "content": "Say hello"}],
                "max_tokens": 5,
            },
            timeout=30,
        )
        if resp.status_code == 200:
            return {"ok": True, "status": resp.status_code}
        try:
            body = resp.json()
            err_msg = body.get("error", {}).get("message", resp.text)
        except Exception:
            err_msg = resp.text
        return {"ok": False, "status": resp.status_code, "error": err_msg}
    except Exception as exc:
        return {"ok": False, "status": None, "error": str(exc)}


def check_database() -> dict:
    """Peek at the SQLite DB to see the active plan."""
    sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
    from trainpath.config import get_settings

    cfg = get_settings()
    db_url = cfg.resolved_database_url
    if not db_url.startswith("sqlite:///"):
        return {"skipped": True, "reason": "not a sqlite db", "url": db_url}

    db_path = db_url.replace("sqlite:///", "")
    if not Path(db_path).exists():
        return {"skipped": True, "reason": "db file not found", "path": db_path}

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    # Find active plan
    cur.execute(
        "SELECT id, event_id, generation_source, llm_model, generated_at, is_active "
        "FROM plan WHERE is_active = 1 ORDER BY generated_at DESC LIMIT 1"
    )
    row = cur.fetchone()

    # Count total plans
    cur.execute("SELECT COUNT(*) as count FROM plan")
    total = cur.fetchone()["count"]

    # Count plans per source
    cur.execute(
        "SELECT generation_source, COUNT(*) as count FROM plan GROUP BY generation_source"
    )
    sources = {r["generation_source"]: r["count"] for r in cur.fetchall()}

    conn.close()

    return {
        "db_path": db_path,
        "total_plans": total,
        "sources": sources,
        "active_plan": dict(row) if row else None,
    }


def main() -> int:
    print("=" * 60)
    print("Trainpath Plan Source Diagnostics")
    print("=" * 60)

    # 1. Raw .env check
    print("\n1. Raw .env file check")
    print("-" * 40)
    env = check_env_file()
    if not env["exists"]:
        print("[FAIL] .env file not found at", env["path"])
        return 1

    if env["raw_key"] is None:
        print("[WARN] TRAINPATH_LLM_API_KEY not found in .env")
    else:
        masked = env["raw_key"][:12] + "..." + env["raw_key"][-4:] if len(env["raw_key"]) > 20 else "***"
        print(f"   Raw value (masked): {masked}")
        print(f"   Length (raw):       {len(env['raw_key'])}")
        print(f"   Length (stripped):  {len(env['stripped_key']) if env['stripped_key'] else 0}")
        if env["leading_space"]:
            print("   [FAIL] LEADING SPACE detected -- this causes 401 errors!")
        if env["trailing_space"]:
            print("   [FAIL] TRAILING SPACE detected")
        if not env["leading_space"] and not env["trailing_space"] and not env["empty"]:
            print("   [OK] No surrounding spaces")

    # 2. Pydantic config check
    print("\n2. Backend config (what pydantic sees)")
    print("-" * 40)
    try:
        cfg = check_pydantic_config()
        print(f"   Key length:     {cfg['llm_api_key_length']}")
        print(f"   First char:     {cfg['llm_api_key_first_char']}")
        print(f"   Last char:      {cfg['llm_api_key_last_char']}")
        print(f"   Provider:       {cfg['llm_provider']}")
        print(f"   Plan model:     {cfg['llm_plan_model']}")
        print(f"   Base URL:       {cfg['llm_base_url']}")
        print(f"   Will try LLM?   {'Yes' if cfg['is_truthy'] else 'No'}")
    except Exception as exc:
        print(f"   [WARN] Could not load config: {exc}")

    # 3. Live API test
    print("\n3. Live API key test")
    print("-" * 40)
    api_key = env["stripped_key"] or ""
    result = test_openai_key(api_key)
    if result.get("skipped"):
        print(f"   [SKIP] Skipped: {result['reason']}")
    elif result["ok"]:
        print("   [OK] Key is valid -- OpenAI responded with 200")
    else:
        print(f"   [FAIL] Key test failed (HTTP {result['status']})")
        print(f"   Error: {result['error']}")

    # 4. Database check
    print("\n4. Database check")
    print("-" * 40)
    try:
        db = check_database()
        if db.get("skipped"):
            print(f"   [SKIP] Skipped: {db['reason']}")
        else:
            print(f"   DB path:      {db['db_path']}")
            print(f"   Total plans:  {db['total_plans']}")
            print(f"   By source:    {db['sources']}")
            if db["active_plan"]:
                ap = db["active_plan"]
                print(f"\n   Active plan:")
                print(f"     ID:              {ap['id']}")
                print(f"     Event ID:        {ap['event_id']}")
                print(f"     Source:          {ap['generation_source']}")
                print(f"     LLM model:       {ap['llm_model']}")
                print(f"     Generated at:    {ap['generated_at']}")
                if str(ap["generation_source"]).lower() == "template":
                    print(f"\n   [WARN] Active plan is TEMPLATE -- LLM either failed or was not configured")
                else:
                    print(f"\n   [OK] Active plan is LLM-generated")
            else:
                print("   No active plan found in database")
    except Exception as exc:
        print(f"   [WARN] Could not query database: {exc}")

    print("\n" + "=" * 60)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
