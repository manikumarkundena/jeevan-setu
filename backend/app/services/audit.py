"""Structured immutable audit trail service."""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy.orm import Session

from app.models.governance import AuditLog


def record_audit_log(
    db: Session,
    *,
    hospital_id: uuid.UUID,
    actor_type: str,
    action: str,
    entity_type: str,
    entity_id: str | uuid.UUID,
    outcome: str = "SUCCESS",
    actor_user_id: uuid.UUID | None = None,
    metadata: dict[str, Any] | None = None,
) -> AuditLog:
    entry = AuditLog(
        hospital_id=hospital_id,
        actor_user_id=actor_user_id,
        actor_type=actor_type,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        outcome=outcome,
        metadata_json=metadata or {},
    )
    db.add(entry)
    return entry
