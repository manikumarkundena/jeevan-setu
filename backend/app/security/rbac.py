"""Role-based access control and tenant isolation guards."""

from __future__ import annotations

import uuid

from app.core.exceptions import AuthorizationError
from app.models.hospital import User

ROLE_PERMISSIONS: dict[str, list[str]] = {
    "hospital_admin": [
        "dashboard:read",
        "patients:read",
        "patients:write",
        "care_gaps:read",
        "care_gaps:write",
        "workflows:read",
        "workflows:execute",
        "escalations:read",
        "escalations:decide",
        "analytics:read",
        "settings:read",
        "settings:write",
        "users:manage",
        "audit:read",
    ],
    "care_coordinator": [
        "dashboard:read",
        "patients:read",
        "patients:write",
        "care_gaps:read",
        "care_gaps:write",
        "workflows:read",
        "workflows:execute",
        "escalations:read",
        "escalations:decide",
        "analytics:read",
        "settings:read",
        "audit:read",
    ],
    "clinical_reviewer": [
        "dashboard:read",
        "patients:read",
        "care_gaps:read",
        "workflows:read",
        "escalations:read",
        "escalations:decide",
        "analytics:read",
        "audit:read",
    ],
}


def has_permission(user: User, permission: str) -> bool:
    if not user.is_active or not user.role:
        return False
    perms = set(user.role.permissions or []) | set(ROLE_PERMISSIONS.get(user.role.name, []))
    return permission in perms


def require_permission(user: User, permission: str) -> None:
    if not has_permission(user, permission):
        raise AuthorizationError(f"Missing required permission: {permission}")


def assert_tenant_match(user_hospital_id: uuid.UUID, resource_hospital_id: uuid.UUID) -> None:
    if user_hospital_id != resource_hospital_id:
        raise AuthorizationError("Cross-tenant access denied.")
