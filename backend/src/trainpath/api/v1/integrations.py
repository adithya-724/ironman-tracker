"""Strava integration endpoints."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from httpx import AsyncClient
from sqlmodel import Session, select

from trainpath.config import get_settings
from trainpath.db import get_session
from trainpath.models import Activity, ActivitySource, Discipline, StravaToken

router = APIRouter(tags=["integrations"])

STRAVA_AUTH_URL = "https://www.strava.com/oauth/authorize"
STRAVA_TOKEN_URL = "https://www.strava.com/oauth/token"
STRAVA_API_BASE = "https://www.strava.com/api/v3"


@router.get("/integrations/strava/connect")
def strava_connect() -> RedirectResponse:
    settings = get_settings()
    if not settings.strava_client_id:
        raise HTTPException(status_code=400, detail="Strava client_id not configured")
    redirect_uri = f"http://localhost:8000/api/v1/integrations/strava/callback"
    params = {
        "client_id": settings.strava_client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "read,activity:read",
        "approval_prompt": "force",
    }
    query = "&".join(f"{k}={v}" for k, v in params.items())
    return RedirectResponse(f"{STRAVA_AUTH_URL}?{query}")


@router.get("/integrations/strava/callback")
def strava_callback(
    code: str | None = None,
    error: str | None = None,
    session: Session = Depends(get_session),
) -> RedirectResponse:
    settings = get_settings()
    if error:
        return RedirectResponse(f"{settings.frontend_url}/settings?strava=error&msg={error}")
    if not code:
        return RedirectResponse(f"{settings.frontend_url}/settings?strava=error&msg=no_code")
    if not settings.strava_client_id or not settings.strava_client_secret:
        return RedirectResponse(
            f"{settings.frontend_url}/settings?strava=error&msg=missing_credentials"
        )

    import httpx

    resp = httpx.post(
        STRAVA_TOKEN_URL,
        data={
            "client_id": settings.strava_client_id,
            "client_secret": settings.strava_client_secret,
            "code": code,
            "grant_type": "authorization_code",
        },
    )
    if resp.status_code != 200:
        return RedirectResponse(
            f"{settings.frontend_url}/settings?strava=error&msg=token_exchange_failed"
        )

    data = resp.json()
    token = StravaToken(
        athlete_id=data["athlete"]["id"],
        access_token=data["access_token"],
        refresh_token=data["refresh_token"],
        expires_at=data["expires_at"],
        scope=data.get("scope", "read,activity:read"),
    )
    # Upsert
    existing = session.exec(
        select(StravaToken).where(StravaToken.athlete_id == token.athlete_id)
    ).first()
    if existing:
        existing.access_token = token.access_token
        existing.refresh_token = token.refresh_token
        existing.expires_at = token.expires_at
        existing.scope = token.scope
        existing.updated_at = datetime.now(timezone.utc)
        session.add(existing)
    else:
        session.add(token)
    session.commit()

    return RedirectResponse(f"{settings.frontend_url}/settings?strava=connected")


@router.post("/integrations/strava/sync")
def strava_sync(session: Session = Depends(get_session)) -> dict:
    settings = get_settings()
    token = session.exec(select(StravaToken)).first()
    if not token:
        raise HTTPException(status_code=400, detail="No Strava connection found")

    # Refresh token if expired
    if datetime.now(timezone.utc).timestamp() > token.expires_at:
        import httpx

        resp = httpx.post(
            STRAVA_TOKEN_URL,
            data={
                "client_id": settings.strava_client_id,
                "client_secret": settings.strava_client_secret,
                "refresh_token": token.refresh_token,
                "grant_type": "refresh_token",
            },
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to refresh Strava token")
        data = resp.json()
        token.access_token = data["access_token"]
        token.refresh_token = data["refresh_token"]
        token.expires_at = data["expires_at"]
        token.updated_at = datetime.now(timezone.utc)
        session.add(token)
        session.commit()

    import httpx

    resp = httpx.get(
        f"{STRAVA_API_BASE}/athlete/activities",
        headers={"Authorization": f"Bearer {token.access_token}"},
        params={"per_page": 30},
    )
    if resp.status_code != 200:
        raise HTTPException(status_code=400, detail=f"Strava API error: {resp.status_code}")

    activities = resp.json()
    disciplines = {d.name.lower(): d.id for d in session.exec(select(Discipline)).all()}
    created = 0

    for act in activities:
        external_id = str(act["id"])
        existing = session.exec(
            select(Activity).where(Activity.source_external_id == external_id)
        ).first()
        if existing:
            continue

        # Map sport type to discipline
        sport = act.get("sport_type", "").lower()
        disc_id = None
        if sport in ("run", "virtualrun", "walk", "hike"):
            disc_id = disciplines.get("run")
        elif sport in ("ride", "virtualride", "mountainbike", "gravelride", "ebikeride"):
            disc_id = disciplines.get("bike")
        elif sport == "swim":
            disc_id = disciplines.get("swim")
        elif sport in ("weighttraining", "workout"):
            disc_id = disciplines.get("gym")

        start = datetime.fromisoformat(act["start_date"].replace("Z", "+00:00"))
        activity = Activity(
            discipline_id=disc_id,
            source=ActivitySource.STRAVA,
            source_external_id=external_id,
            start_time=start,
            duration_sec=int(act["elapsed_time"]),
            distance_m=act.get("distance"),
            avg_hr=act.get("average_heartrate"),
            max_hr=act.get("max_heartrate"),
            avg_pace_sec_per_km=act.get("average_speed") and (1000 / act["average_speed"]),
            notes=act.get("name"),
        )
        session.add(activity)
        created += 1

    session.commit()
    return {"synced": created, "total_fetched": len(activities)}


@router.get("/integrations/strava/status")
def strava_status(session: Session = Depends(get_session)) -> dict:
    token = session.exec(select(StravaToken)).first()
    if not token:
        return {"connected": False}
    return {
        "connected": True,
        "athlete_id": token.athlete_id,
        "expires_at": token.expires_at,
    }
