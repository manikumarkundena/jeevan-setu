"""Health check and readiness endpoints."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.session import get_db

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
def liveness() -> dict:
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.app_env,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/ready")
def readiness(db: Session = Depends(get_db)) -> dict:
    settings = get_settings()
    db.execute(text("SELECT 1"))
    return {
        "status": "ready",
        "database": "postgresql" if settings.is_postgres else "sqlite_local_fallback",
        "kipps_integration_mode": settings.resolved_kipps_mode,
        "kipps_is_simulated": settings.resolved_kipps_mode != "kipps_live",
        "kipps_capabilities": settings.kipps_capabilities,
        "synthetic_demo_mode": settings.synthetic_demo_mode,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
