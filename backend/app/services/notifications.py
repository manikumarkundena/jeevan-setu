"""Notification creation helper for hospital coordinators and clinicians."""

from __future__ import annotations

import uuid

from sqlalchemy.orm import Session

from app.models.governance import Notification


def create_notification(
    db: Session,
    *,
    hospital_id: uuid.UUID,
    title: str,
    message: str,
    severity: str = "INFO",
    recipient_user_id: uuid.UUID | None = None,
    link_url: str | None = None,
) -> Notification:
    item = Notification(
        hospital_id=hospital_id,
        recipient_user_id=recipient_user_id,
        severity=severity,
        title=title,
        message=message,
        link_url=link_url,
        is_read=False,
    )
    db.add(item)
    return item
