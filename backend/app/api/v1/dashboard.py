"""Hospital operations dashboard endpoint (100% database-derived)."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import require_perm
from app.database.session import get_db
from app.models.hospital import User
from app.services.analytics import get_dashboard_summary

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
def dashboard_summary(
    user: User = Depends(require_perm("dashboard:read")),
    db: Session = Depends(get_db),
) -> dict:
    return get_dashboard_summary(db, hospital_id=user.hospital_id)
