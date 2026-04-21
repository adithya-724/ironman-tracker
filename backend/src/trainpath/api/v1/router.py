"""v1 API router. Mounts all v1 endpoint modules."""

from fastapi import APIRouter

from trainpath.api.v1.activities import router as activities_router
from trainpath.api.v1.coach import router as coach_router
from trainpath.api.v1.events import router as events_router
from trainpath.api.v1.habits import router as habits_router
from trainpath.api.v1.health import router as health_router
from trainpath.api.v1.integrations import router as integrations_router
from trainpath.api.v1.plans import router as plans_router
from trainpath.api.v1.reset import router as reset_router
from trainpath.api.v1.sessions import router as sessions_router

router = APIRouter(prefix="/api/v1")
router.include_router(health_router)
router.include_router(events_router)
router.include_router(plans_router)
router.include_router(sessions_router)
router.include_router(activities_router)
router.include_router(habits_router)
router.include_router(reset_router)
router.include_router(integrations_router)
router.include_router(coach_router)
