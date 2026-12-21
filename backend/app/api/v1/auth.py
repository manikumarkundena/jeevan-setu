"""Authentication routes: login, refresh, and current user context."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.deps import get_current_user
from app.core.exceptions import AuthenticationError
from app.database.session import get_db
from app.models.hospital import User
from app.schemas.auth import AuthResponse, LoginRequest, RefreshRequest, UserSummary
from app.security.auth import (
    create_access_token,
    create_refresh_token,
    decode_token,
    verify_password,
)
from app.security.rbac import ROLE_PERMISSIONS
from app.services.audit import record_audit_log

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _serialize_user(user: User) -> UserSummary:
    perms = sorted(set(user.role.permissions or []) | set(ROLE_PERMISSIONS.get(user.role.name, [])))
    return UserSummary(
        id=user.id,
        hospital_id=user.hospital_id,
        hospital_name=user.hospital.name if user.hospital else "",
        email=user.email,
        full_name=user.full_name,
        phone=user.phone,
        department=user.department,
        role_name=user.role.name,
        role_display_name=user.role.display_name,
        permissions=perms,
        is_active=user.is_active,
        created_at=user.created_at,
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    stmt = (
        select(User)
        .options(joinedload(User.role), joinedload(User.hospital))
        .where(User.email == payload.email.lower().strip())
    )
    user = db.execute(stmt).scalar_one_or_none()
    if not user or not user.is_active or not verify_password(payload.password, user.password_hash):
        raise AuthenticationError("Invalid email or password.")

    access = create_access_token(
        user_id=user.id,
        hospital_id=user.hospital_id,
        role_name=user.role.name,
        email=user.email,
    )
    refresh = create_refresh_token(user_id=user.id, hospital_id=user.hospital_id)

    record_audit_log(
        db,
        hospital_id=user.hospital_id,
        actor_user_id=user.id,
        actor_type="USER",
        action="USER_LOGIN",
        entity_type="User",
        entity_id=user.id,
        metadata={"role": user.role.name},
    )
    db.commit()

    return AuthResponse(
        access_token=access,
        refresh_token=refresh,
        user=_serialize_user(user),
    )


@router.post("/refresh", response_model=AuthResponse)
def refresh_session(payload: RefreshRequest, db: Session = Depends(get_db)) -> AuthResponse:
    claims = decode_token(payload.refresh_token, expected_type="refresh")
    user_id = uuid.UUID(claims["sub"])
    hospital_id = uuid.UUID(claims["hospital_id"])

    user = db.execute(
        select(User)
        .options(joinedload(User.role), joinedload(User.hospital))
        .where(User.id == user_id, User.hospital_id == hospital_id, User.is_active.is_(True))
    ).scalar_one_or_none()
    if not user:
        raise AuthenticationError("Account is inactive or not found.")

    return AuthResponse(
        access_token=create_access_token(
            user_id=user.id,
            hospital_id=user.hospital_id,
            role_name=user.role.name,
            email=user.email,
        ),
        refresh_token=create_refresh_token(user_id=user.id, hospital_id=user.hospital_id),
        user=_serialize_user(user),
    )


@router.get("/me", response_model=UserSummary)
def get_me(user: User = Depends(get_current_user)) -> UserSummary:
    return _serialize_user(user)
