"""FastAPI dependencies for authentication, RBAC, and tenant isolation."""

from __future__ import annotations

import uuid
from collections.abc import Callable

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import AuthenticationError
from app.database.session import get_db
from app.models.hospital import User
from app.security.auth import decode_token
from app.security.rbac import require_permission

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or not credentials.credentials:
        raise AuthenticationError("Missing bearer token.")

    payload = decode_token(credentials.credentials, expected_type="access")
    try:
        user_id = uuid.UUID(payload["sub"])
        hospital_id = uuid.UUID(payload["hospital_id"])
    except (KeyError, ValueError) as exc:
        raise AuthenticationError("Malformed token claims.") from exc

    stmt = (
        select(User)
        .options(joinedload(User.role), joinedload(User.hospital))
        .where(User.id == user_id, User.hospital_id == hospital_id)
    )
    user = db.execute(stmt).scalar_one_or_none()
    if not user or not user.is_active:
        raise AuthenticationError("User account is inactive or no longer exists.")
    return user


def require_perm(permission: str) -> Callable[[User], User]:
    def _checker(user: User = Depends(get_current_user)) -> User:
        require_permission(user, permission)
        return user

    return _checker
