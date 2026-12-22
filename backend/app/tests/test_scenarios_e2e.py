"""End-to-end API tests covering Patient/Task creation and all 3 required scenarios."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.tests.conftest import auth_header


def test_e2e_patient_creation_and_care_task_creation(client: TestClient) -> None:
    headers = auth_header(client)
    create_pat = client.post(
        "/api/v1/patients",
        headers=headers,
        json={
            "mrn": "SYN-E2E-7001",
            "full_name": "Deepak Sharma (Synthetic)",
            "phone": "+919800070001",
            "preferred_language": "en",
            "risk_level": "HIGH",
            "department": "Cardiology",
            "primary_diagnosis_summary": "Post-Valve Repair Follow-Up",
            "is_synthetic": True,
        },
    )
    assert create_pat.status_code == 201, create_pat.text
    patient_id = create_pat.json()["id"]

    create_task = client.post(
        "/api/v1/care-gaps",
        headers=headers,
        json={
            "patient_id": patient_id,
            "task_type": "FOLLOW_UP_APPOINTMENT",
            "title": "Day-7 Valve Clinic Follow-Up",
            "description": "Missed scheduled review.",
            "due_date": (datetime.now(timezone.utc) - timedelta(hours=6)).isoformat(),
            "priority": "HIGH",
            "status": "MISSED",
        },
    )
    assert create_task.status_code == 201, create_task.text
    task_id = create_task.json()["id"]

    profile = client.get(f"/api/v1/patients/{patient_id}", headers=headers)
    assert profile.status_code == 200
    assert any(t["id"] == task_id for t in profile.json()["care_tasks"])


def test_e2e_scenario_a_missed_appointment_to_resolution(client: TestClient) -> None:
    headers = auth_header(client, "coordinator@jeevansetu.health", "Coord@123")
    run_resp = client.post(
        "/api/v1/workflows/run-scenario",
        headers=headers,
        json={"scenario": "SCENARIO_A_MISSED_APPOINTMENT"},
    )
    assert run_resp.status_code == 201, run_resp.text
    data = run_resp.json()
    assert data["current_state"] == "ACTION_PENDING_APPROVAL"
    esc_id = data["escalation_id"]
    wf_id = data["workflow_id"]
    assert esc_id

    # Coordinator approves the pending appointment reschedule
    approve_resp = client.post(
        f"/api/v1/escalations/{esc_id}/decision",
        headers=headers,
        json={"decision": "APPROVE", "notes": "Approved afternoon Cardiology slot."},
    )
    assert approve_resp.status_code == 200, approve_resp.text
    assert approve_resp.json()["status"] == "APPROVED"

    # Verify workflow transitioned all the way to RESOLVED with full execution audit history
    wf_resp = client.get(f"/api/v1/workflows/{wf_id}", headers=headers)
    assert wf_resp.status_code == 200
    wf = wf_resp.json()["workflow"]
    assert wf["current_state"] == "RESOLVED"
    states = [ex["to_state"] for ex in wf["executions"]]
    assert "DETECTED" in states
    assert "PATIENT_CONTACTED" in states
    assert "BARRIER_IDENTIFIED" in states
    assert "ACTION_PLANNED" in states
    assert "ACTION_PENDING_APPROVAL" in states
    assert "ACTION_EXECUTED" in states
    assert "VERIFICATION_PENDING" in states
    assert "RESOLVED" in states


def test_e2e_scenario_b_financial_barrier_and_approval(client: TestClient) -> None:
    headers = auth_header(client, "coordinator@jeevansetu.health", "Coord@123")
    run_resp = client.post(
        "/api/v1/workflows/run-scenario",
        headers=headers,
        json={"scenario": "SCENARIO_B_FINANCIAL_BARRIER"},
    )
    assert run_resp.status_code == 201, run_resp.text
    data = run_resp.json()
    assert data["current_state"] == "ACTION_PENDING_APPROVAL"
    assert data["support_request_id"]
    esc_id = data["escalation_id"]

    # Coordinator approves financial support and diagnostic coordination
    approve = client.post(
        f"/api/v1/escalations/{esc_id}/decision",
        headers=headers,
        json={"decision": "APPROVE", "notes": "Approved 50% hospital diagnostic subsidy."},
    )
    assert approve.status_code == 200
    assert approve.json()["status"] == "APPROVED"

    wf_resp = client.get(f"/api/v1/workflows/{data['workflow_id']}", headers=headers)
    assert wf_resp.json()["workflow"]["current_state"] == "RESOLVED"


def test_e2e_scenario_c_concerning_symptoms_safety_escalation(client: TestClient) -> None:
    headers = auth_header(client, "clinician@jeevansetu.health", "Clinic@123")
    admin_headers = auth_header(client, "admin@jeevansetu.health", "Admin@123")

    run_resp = client.post(
        "/api/v1/workflows/run-scenario",
        headers=admin_headers,
        json={"scenario": "SCENARIO_C_CONCERNING_SYMPTOMS"},
    )
    assert run_resp.status_code == 201, run_resp.text
    data = run_resp.json()
    assert data["current_state"] == "ESCALATED"
    assert data["urgent_safety_triggered"] is True
    agent_reply = data["steps"][0]["agent_reply"].lower()
    assert "emergency" in agent_reply
    assert "cannot diagnose" in agent_reply

    # Clinician acknowledges the CRITICAL escalation
    esc_id = data["escalation_id"]
    ack = client.post(
        f"/api/v1/escalations/{esc_id}/decision",
        headers=headers,
        json={"decision": "ACKNOWLEDGE", "notes": "Called patient immediately; referred to ER."},
    )
    assert ack.status_code == 200, ack.text
    assert ack.json()["status"] == "ACKNOWLEDGED"
    assert ack.json()["acknowledged_at"] is not None

    # Verify audit trail recorded both urgent escalation and human acknowledgement
    audits = client.get("/api/v1/settings/audit-logs", headers=admin_headers)
    assert audits.status_code == 200
    actions = [a["action"] for a in audits.json()]
    assert "ESCALATION_CREATED" in actions
    assert "ESCALATION_ACKNOWLEDGE" in actions

    # Routine automation MUST remain paused after clinical escalation
    wf_id = data["workflow_id"]
    follow_up = client.post(
        "/api/v1/integrations/kipps/simulate-inbound",
        headers=admin_headers,
        json={"workflow_id": wf_id, "message_text": "Okay thanks, also can we reschedule next week?"},
    )
    assert follow_up.status_code == 200, follow_up.text
    f_res = follow_up.json()["result"]
    assert f_res["current_state"] == "ESCALATED"
    assert f_res["automation_paused"] is True
    assert f_res["agent_reply"] is None
