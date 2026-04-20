"""v1 API router. Mounts all v1 endpoint modules."""

from fastapi import APIRouter

from trainpath.api.v1.health import router as health_router

router = APIRouter(prefix="/api/v1")
router.include_router(health_router)
