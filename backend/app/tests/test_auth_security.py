"""Authentication, RBAC, and multi-tenant isolation tests."""

from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.hospital import Hospital, Role, User
from app.models.patient import Patient
from app.security.auth import hash_password
from app.tests.conftest import auth_header


def test_login_and_me_success(client: TestClient) -> None:
    headers = auth_header(client, "admin@jeevansetu.health", "Admin@123")
    resp = client.get("/api/v1/auth/me", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["email"] == "admin@jeevansetu.health"
    assert data["role_name"] == "hospital_admin"
    assert "users:manage" in data["permissions"]


def test_login_rejects_invalid_credentials(client: TestClient) -> None:
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@jeevansetu.health", "password": "WrongPassword!"},
    )
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "UNAUTHORIZED"


def test_protected_endpoint_requires_auth(client: TestClient) -> None:
    resp = client.get("/api/v1/dashboard/summary")
    assert resp.status_code == 401


def test_rbac_blocks_coordinator_from_creating_staff_users(client: TestClient) -> None:
    coord_headers = auth_header(client, "coordinator@jeevansetu.health", "Coord@123")
    resp = client.post(
        "/api/v1/settings/users",
        headers=coord_headers,
        json={
            "email": "unauthorized@jeevansetu.health",
            "full_name": "Unauthorized Staff",
            "password": "Password@123",
            "role_name": "care_coordinator",
        },
    )
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "FORBIDDEN"


def test_tenant_isolation_prevents_cross_hospital_patient_access(
    client: TestClient, db_session: Session
) -> None:
    # Create a second hospital tenant and patient
    other_hospital = Hospital(
        name="Other Metro Hospital",
        code="OTHER-MUM",
        contact_email="ops@other.demo",
        contact_phone="+91-22-1111-2222",
    )
    db_session.add(other_hospital)
    db_session.flush()

    other_patient = Patient(
        hospital_id=other_hospital.id,
        mrn="OTH-9001",
        full_name="Tenant B Patient",
        phone="+919900099000",
        is_synthetic=True,
    )
    db_session.add(other_patient)
    admin_role = db_session.execute(select(Role).where(Role.name == "hospital_admin")).scalar_one()
    other_admin = User(
        hospital_id=other_hospital.id,
        role_id=admin_role.id,
        email="other@metro.demo",
        full_name="Other Admin",
        password_hash=hash_password("Other@123"),
    )
    db_session.add(other_admin)
    db_session.commit()

    # Sahyadri admin must NOT see Other Metro's patient
    headers = auth_header(client, "admin@jeevansetu.health", "Admin@123")
    resp = client.get(f"/api/v1/patients/{other_patient.id}", headers=headers)
    assert resp.status_code == 404
