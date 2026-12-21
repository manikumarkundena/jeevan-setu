"""Hospital settings, user/role management, policies, notifications, and audit logs."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_perm
from app.api.v1.auth import _serialize_user
from app.core.exceptions import ConflictError, NotFoundError
from app.database.session import get_db
from app.models.governance import AuditLog, Notification
from app.models.hospital import Hospital, Role, User
from app.schemas.auth import UserCreateRequest, UserSummary
from app.schemas.workflows import AuditLogOut, HospitalSettingsUpdateRequest
from app.security.auth import hash_password
from app.services.audit import record_audit_log

router = APIRouter(prefix="/settings", tags=["Settings"])


@router.get("/hospital")
def get_hospital_settings(
    user: User = Depends(require_perm("settings:read")),
    db: Session = Depends(get_db),
) -> dict:
    hospital = db.get(Hospital, user.hospital_id)
    if not hospital:
        raise NotFoundError("Hospital")
    return {
        "id": str(hospital.id),
        "name": hospital.name,
        "code": hospital.code,
        "city": hospital.city,
        "state": hospital.state,
        "contact_email": hospital.contact_email,
        "contact_phone": hospital.contact_phone,
        "timezone": hospital.timezone,
        "workflow_policies": hospital.workflow_policies,
        "notification_preferences": hospital.notification_preferences,
        "integration_config": hospital.integration_config,
    }


@router.patch("/hospital")
def update_hospital_settings(
    payload: HospitalSettingsUpdateRequest,
    user: User = Depends(require_perm("settings:write")),
    db: Session = Depends(get_db),
) -> dict:
    hospital = db.get(Hospital, user.hospital_id)
    if not hospital:
        raise NotFoundError("Hospital")

    for field in ("name", "city", "state", "contact_email", "contact_phone"):
        val = getattr(payload, field)
        if val is not None:
            setattr(hospital, field, val)
    if payload.workflow_policies is not None:
        hospital.workflow_policies = {**(hospital.workflow_policies or {}), **payload.workflow_policies}
    if payload.notification_preferences is not None:
        hospital.notification_preferences = {
            **(hospital.notification_preferences or {}),
            **payload.notification_preferences,
        }
    if payload.integration_config is not None:
        hospital.integration_config = {**(hospital.integration_config or {}), **payload.integration_config}

    record_audit_log(
        db,
        hospital_id=user.hospital_id,
        actor_user_id=user.id,
        actor_type="USER",
        action="HOSPITAL_SETTINGS_UPDATED",
        entity_type="Hospital",
        entity_id=hospital.id,
    )
    db.commit()
    db.refresh(hospital)
    return get_hospital_settings(user=user, db=db)


@router.get("/users", response_model=list[UserSummary])
def list_hospital_users(
    user: User = Depends(require_perm("settings:read")),
    db: Session = Depends(get_db),
) -> list[UserSummary]:
    users = db.execute(
        select(User)
        .options(joinedload(User.role), joinedload(User.hospital))
        .where(User.hospital_id == user.hospital_id)
        .order_by(User.created_at.asc())
    ).scalars().all()
    return [_serialize_user(u) for u in users]


@router.post("/users", response_model=UserSummary, status_code=201)
def create_hospital_user(
    payload: UserCreateRequest,
    user: User = Depends(require_perm("users:manage")),
    db: Session = Depends(get_db),
) -> UserSummary:
    email = payload.email.lower().strip()
    existing = db.execute(
        select(User).where(User.hospital_id == user.hospital_id, User.email == email)
    ).scalar_one_or_none()
    if existing:
        raise ConflictError("A staff member with this email already exists.")

    role = db.execute(select(Role).where(Role.name == payload.role_name)).scalar_one_or_none()
    if not role:
        raise NotFoundError(f"Role '{payload.role_name}'")

    new_user = User(
        hospital_id=user.hospital_id,
        role_id=role.id,
        email=email,
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        department=payload.department,
        password_hash=hash_password(payload.password),
        is_active=True,
    )
    db.add(new_user)
    db.flush()

    record_audit_log(
        db,
        hospital_id=user.hospital_id,
        actor_user_id=user.id,
        actor_type="USER",
        action="STAFF_USER_CREATED",
        entity_type="User",
        entity_id=new_user.id,
        metadata={"role": role.name},
    )
    db.commit()
    loaded = db.execute(
        select(User)
        .options(joinedload(User.role), joinedload(User.hospital))
        .where(User.id == new_user.id)
    ).scalar_one()
    return _serialize_user(loaded)


@router.get("/roles")
def list_roles(
    _user: User = Depends(require_perm("settings:read")),
    db: Session = Depends(get_db),
) -> list[dict]:
    roles = db.execute(select(Role).order_by(Role.name.asc())).scalars().all()
    return [
        {
            "id": str(r.id),
            "name": r.name,
            "display_name": r.display_name,
            "description": r.description,
            "permissions": r.permissions,
        }
        for r in roles
    ]


@router.get("/audit-logs", response_model=list[AuditLogOut])
def list_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    user: User = Depends(require_perm("audit:read")),
    db: Session = Depends(get_db),
) -> list[AuditLogOut]:
    rows = db.execute(
        select(AuditLog)
        .where(AuditLog.hospital_id == user.hospital_id)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    ).scalars().all()
    actor_ids = {r.actor_user_id for r in rows if r.actor_user_id}
    actor_map = {
        u.id: u.full_name
        for u in db.execute(select(User).where(User.id.in_(actor_ids))).scalars().all()
    } if actor_ids else {}

    out: list[AuditLogOut] = []
    for r in rows:
        item = AuditLogOut.model_validate(r)
        item.actor_name = actor_map.get(r.actor_user_id) if r.actor_user_id else None
        out.append(item)
    return out


@router.get("/notifications")
def list_notifications(
    user: User = Depends(require_perm("dashboard:read")),
    db: Session = Depends(get_db),
) -> list[dict]:
    rows = db.execute(
        select(Notification)
        .where(Notification.hospital_id == user.hospital_id)
        .order_by(Notification.created_at.desc())
        .limit(25)
    ).scalars().all()
    return [
        {
            "id": str(n.id),
            "severity": n.severity,
            "title": n.title,
            "message": n.message,
            "link_url": n.link_url,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat(),
        }
        for n in rows
    ]


@router.post("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: uuid.UUID,
    user: User = Depends(require_perm("dashboard:read")),
    db: Session = Depends(get_db),
) -> dict:
    item = db.execute(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.hospital_id == user.hospital_id,
        )
    ).scalar_one_or_none()
    if not item:
        raise NotFoundError("Notification")
    item.is_read = True
    db.commit()
    return {"id": str(item.id), "is_read": True}
