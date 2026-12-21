"""Operational analytics routes (100% database-derived)."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_perm
from app.database.session import get_db
from app.models.hospital import User
from app.services.analytics import get_operational_analytics

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview")
def analytics_overview(
    user: User = Depends(require_perm("analytics:read")),
    db: Session = Depends(get_db),
) -> dict:
    return get_operational_analytics(db, hospital_id=user.hospital_id)
