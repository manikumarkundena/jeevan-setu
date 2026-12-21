"""JeevanSetu FastAPI application entrypoint."""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging, get_logger
from app.core.rate_limit import SlidingWindowRateLimiter
from app.database.base import Base
from app.database.seed import seed_demo_data
from app.database.session import SessionLocal, engine
import app.models  # noqa: F401

settings = get_settings()
configure_logging(settings.log_level)
logger = get_logger("jeevansetu.main")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info(
        "Starting JeevanSetu API (env=%s, kipps_mode=%s, synthetic_demo=%s)",
        settings.app_env,
        settings.resolved_kipps_mode,
        settings.synthetic_demo_mode,
    )
    if settings.app_env != "test":
        Base.metadata.create_all(bind=engine)
        if settings.synthetic_demo_mode:
            with SessionLocal() as db:
                seed_demo_data(db)
    yield
    logger.info("Shutting down JeevanSetu API")


def create_app() -> FastAPI:
    app = FastAPI(
        title="JeevanSetu Care Coordination API",
        description="Autonomous post-discharge patient care-gap resolution engine.",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(
        SlidingWindowRateLimiter,
        max_requests_per_minute=settings.rate_limit_requests_per_minute,
    )
    register_exception_handlers(app)
    app.include_router(api_router)
    return app


app = create_app()
