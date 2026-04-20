"""FastAPI application factory."""

from fastapi import FastAPI

from trainpath import __version__
from trainpath.api.v1.router import router as v1_router
from trainpath.core.cors import configure_cors

# Import models so SQLModel.metadata is populated at runtime
import trainpath.models  # noqa: F401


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
