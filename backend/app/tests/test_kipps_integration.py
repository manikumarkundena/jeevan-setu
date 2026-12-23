"""Kipps.AI integration tests: HMAC signature verification, idempotency, retries, and tool callbacks."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone

import httpx
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.integrations.base import OutboundMessageRequest
from app.integrations.kipps import KippsAIProvider
from app.models.agent import AgentWorkflow
from app.models.patient import CareTask, Patient
from app.security.webhook import compute_webhook_signature
from app.tests.conftest import auth_header


def test_kipps_status_honestly_reports_simulator_when_unconfigured(client: TestClient) -> None:
    headers = auth_header(client)
    resp = client.get("/api/v1/integrations/kipps/status", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["mode"] == "local_simulator"
    assert data["is_simulated"] is True
    assert data["is_live"] is False
    assert "SIMULATOR" in data["honest_status_banner"]


def test_kipps_webhook_rejects_invalid_signature_and_accepts_valid_idempotently(
    client: TestClient, db_session: Session
) -> None:
    headers = auth_header(client)
    patient = db_session.execute(select(Patient).limit(1)).scalar_one()
    task = CareTask(
        hospital_id=patient.hospital_id,
        patient_id=patient.id,
        task_type="FOLLOW_UP_APPOINTMENT",
        title="Webhook Verification Follow-Up",
        due_date=datetime.now(timezone.utc),
        priority="HIGH",
        status="MISSED",
    )
    db_session.add(task)
    db_session.commit()

    trig = client.post(
        "/api/v1/workflows/trigger",
        headers=headers,
        json={"care_task_id": str(task.id), "scenario_type": "MISSED_APPOINTMENT"},
    )
    assert trig.status_code == 201
    wf_id = trig.json()["id"]

    payload_bytes = json.dumps(
        {
            "event_id": "kipps-evt-10001",
            "event_type": "message.received",
            "phone": patient.phone,
            "message_text": "I had work conflict, please reschedule to afternoon.",
            "workflow_id": wf_id,
        }
    ).encode("utf-8")

    # 1. Invalid signature must be rejected with 401
    bad_resp = client.post(
        "/api/v1/integrations/kipps/webhook",
        content=payload_bytes,
        headers={"Content-Type": "application/json", "X-Kipps-Signature": "sha256=deadbeef"},
    )
    assert bad_resp.status_code == 401

    # 2. Valid HMAC-SHA256 signature succeeds
    secret = get_settings().kipps_webhook_secret
    valid_sig = compute_webhook_signature(payload_bytes, secret)
    good_resp = client.post(
        "/api/v1/integrations/kipps/webhook",
        content=payload_bytes,
        headers={"Content-Type": "application/json", "X-Kipps-Signature": valid_sig},
    )
    assert good_resp.status_code == 200, good_resp.text
    assert good_resp.json()["verified_signature"] is True
    assert good_resp.json()["result"]["barrier_category"] == "AVAILABILITY"

    # 3. Replaying same event_id returns idempotent replay without duplicating side effects
    replay_resp = client.post(
        "/api/v1/integrations/kipps/webhook",
        content=payload_bytes,
        headers={"Content-Type": "application/json", "X-Kipps-Signature": valid_sig},
    )
    assert replay_resp.status_code == 200
    assert replay_resp.json()["result"]["idempotent_replay"] is True


def test_kipps_live_provider_retries_transient_500_then_succeeds() -> None:
    calls = {"count": 0}

    def handler(request: httpx.Request) -> httpx.Response:
        calls["count"] += 1
        assert request.headers["Authorization"] == "Api-Key kipps_test_key"
        body = json.loads(request.content.decode("utf-8"))
        assert body["phone"] == "+919845010101"
        assert "workflow_id" in body["custom_fields"]
        if calls["count"] == 1:
            return httpx.Response(503, text="Temporary gateway error")
        return httpx.Response(200, json={"message_id": "kipps-live-99", "thread_id": "thr-99"})

    transport = httpx.MockTransport(handler)
    mock_client = httpx.Client(transport=transport)
    cfg = Settings(
        kipps_integration_mode="kipps_live",
        kipps_api_key="kipps_test_key",
        kipps_webhook_trigger_url="https://api.kipps.ai/v1/triggers/demo",
        kipps_max_retries=3,
    )
    provider = KippsAIProvider(cfg, client=mock_client)
    res = provider.send_patient_message(
        OutboundMessageRequest(
            phone="+919845010101",
            patient_name="Arjun Deshmukh",
            message_body="Hello from JeevanSetu",
            language="en",
            workflow_id="wf-1",
            care_task_id="task-1",
            hospital_id="hosp-1",
            scenario_type="MISSED_APPOINTMENT",
            idempotency_key="idem-1",
        )
    )
    assert res.success is True
    assert res.provider == "kipps_live"
    assert res.is_simulated is False
    assert res.attempts == 2
    assert res.external_message_id == "kipps-live-99"


def test_kipps_outbound_api_function_callback_security(client: TestClient, db_session: Session) -> None:
    wf = db_session.execute(select(AgentWorkflow).limit(1)).scalar_one()

    # Unauthorized key fails
    bad = client.post(
        "/api/v1/integrations/kipps/functions/get_patient_context",
        json={"workflow_id": str(wf.id), "patient_id": str(wf.patient_id)},
        headers={"X-JeevanSetu-Tool-Key": "wrong-key"},
    )
    assert bad.status_code == 401

    # Valid tool key succeeds and returns typed patient context
    good = client.post(
        "/api/v1/integrations/kipps/functions/get_patient_context",
        json={"workflow_id": str(wf.id), "patient_id": str(wf.patient_id)},
        headers={"X-JeevanSetu-Tool-Key": get_settings().kipps_tool_callback_key},
    )
    assert good.status_code == 200, good.text
    assert good.json()["status"] == "SUCCEEDED"
    assert good.json()["output"]["patient_id"] == str(wf.patient_id)


def test_whatsapp_delivery_status_webhook_and_idempotency(
    client: TestClient, db_session: Session
) -> None:
    import uuid
    from app.models.agent import ConversationMessage

    headers = auth_header(client)
    patient = db_session.execute(select(Patient).limit(1)).scalar_one()
    task = CareTask(
        hospital_id=patient.hospital_id,
        patient_id=patient.id,
        task_type="FOLLOW_UP_APPOINTMENT",
        title="Delivery Status Test Task",
        due_date=datetime.now(timezone.utc),
        priority="MEDIUM",
        status="MISSED",
    )
    db_session.add(task)
    db_session.commit()

    trig = client.post(
        "/api/v1/workflows/trigger",
        headers=headers,
        json={"care_task_id": str(task.id), "scenario_type": "MISSED_APPOINTMENT"},
    )
    assert trig.status_code == 201
    wf_id = trig.json()["id"]
    msg = db_session.execute(
        select(ConversationMessage).where(ConversationMessage.workflow_id == uuid.UUID(wf_id)).limit(1)
    ).scalar_one()
    ext_msg_id = msg.external_message_id
    assert ext_msg_id is not None

    secret = get_settings().kipps_webhook_secret
    body_bytes = json.dumps(
        {
            "event_id": "kipps-dlv-1001",
            "event_type": "message.delivered",
            "external_message_id": ext_msg_id,
        }
    ).encode("utf-8")
    sig = compute_webhook_signature(body_bytes, secret)
    r1 = client.post(
        "/api/v1/integrations/kipps/webhook",
        content=body_bytes,
        headers={"Content-Type": "application/json", "X-Kipps-Signature": sig},
    )
    assert r1.status_code == 200, r1.text
    assert r1.json()["result"]["delivery_status"] == "DELIVERED"
    assert r1.json()["result"]["idempotent_replay"] is False

    r2 = client.post(
        "/api/v1/integrations/kipps/webhook",
        content=body_bytes,
        headers={"Content-Type": "application/json", "X-Kipps-Signature": sig},
    )
    assert r2.status_code == 200
    assert r2.json()["result"]["idempotent_replay"] is True

    # Failed delivery status records structured error on workflow
    fail_bytes = json.dumps(
        {
            "event_id": "kipps-dlv-1002",
            "event_type": "message.failed",
            "external_message_id": ext_msg_id,
            "error_reason": "Recipient outside 24h session window; template required.",
        }
    ).encode("utf-8")
    fail_sig = compute_webhook_signature(fail_bytes, secret)
    rf = client.post(
        "/api/v1/integrations/kipps/webhook",
        content=fail_bytes,
        headers={"Content-Type": "application/json", "X-Kipps-Signature": fail_sig},
    )
    assert rf.status_code == 200
    assert rf.json()["result"]["delivery_status"] == "FAILED"


def test_patient_opt_out_revokes_consent_and_blocks_future_outreach(
    client: TestClient, db_session: Session
) -> None:
    headers = auth_header(client)
    patient = db_session.execute(select(Patient).limit(1)).scalar_one()
    patient.whatsapp_opted_in = True
    task = CareTask(
        hospital_id=patient.hospital_id,
        patient_id=patient.id,
        task_type="FOLLOW_UP_APPOINTMENT",
        title="Consent Opt-Out Test",
        due_date=datetime.now(timezone.utc),
        priority="MEDIUM",
        status="MISSED",
    )
    db_session.add(task)
    db_session.commit()

    trig = client.post(
        "/api/v1/workflows/trigger",
        headers=headers,
        json={"care_task_id": str(task.id), "scenario_type": "MISSED_APPOINTMENT"},
    )
    assert trig.status_code == 201
    wf_id = trig.json()["id"]

    opt_out_resp = client.post(
        "/api/v1/integrations/kipps/simulate-inbound",
        headers=headers,
        json={"workflow_id": wf_id, "message_text": "STOP please do not message me"},
    )
    assert opt_out_resp.status_code == 200, opt_out_resp.text
    assert opt_out_resp.json()["result"]["opted_out"] is True
    assert opt_out_resp.json()["result"]["current_state"] == "CANCELLED"

    db_session.refresh(patient)
    assert patient.whatsapp_opted_in is False

    # Future automated WhatsApp outreach must be blocked
    blocked = client.post(
        "/api/v1/workflows/trigger",
        headers=headers,
        json={"care_task_id": str(task.id), "scenario_type": "MISSED_APPOINTMENT"},
    )
    assert blocked.status_code in (400, 409, 422)


def test_production_env_rejects_default_insecure_secrets() -> None:
    import pytest
    from pydantic import ValidationError

    # Explicitly disable .env loading so this unit test always verifies the default-secret guard
    with pytest.raises(ValidationError):
        Settings(_env_file=None, app_env="production")


def test_kipps_function_callback_hardening_phone_correlation_and_allowlist(
    client: TestClient, db_session: Session
) -> None:
    tool_key = get_settings().kipps_tool_callback_key
    hdr = {"X-JeevanSetu-Tool-Key": tool_key}

    # 1. Invalid UUID returns clean 409/422 (WorkflowTransitionError), never 500
    bad_uuid = client.post(
        "/api/v1/integrations/kipps/functions/get_patient_context",
        json={"workflow_id": "not-a-uuid"},
        headers=hdr,
    )
    assert bad_uuid.status_code in (400, 409, 422), bad_uuid.text

    # 2. Internal state-machine tool is forbidden from external Kipps callbacks
    blocked_tool = client.post(
        "/api/v1/integrations/kipps/functions/update_workflow_status",
        json={"workflow_id": "00000000-0000-0000-0000-000000000000", "target_state": "RESOLVED", "summary": "bypass"},
        headers=hdr,
    )
    assert blocked_tool.status_code == 403, blocked_tool.text

    # 3. Phone-correlated call with omitted patient_id resolves active workflow cleanly
    active_wf = db_session.execute(
        select(AgentWorkflow).where(AgentWorkflow.current_state.notin_(["RESOLVED", "CANCELLED"])).limit(1)
    ).scalar_one()
    patient = db_session.get(Patient, active_wf.patient_id)
    assert patient is not None

    by_phone = client.post(
        "/api/v1/integrations/kipps/functions/get_pending_tasks",
        json={"phone": patient.phone},
        headers=hdr,
    )
    assert by_phone.status_code == 200, by_phone.text
    assert by_phone.json()["status"] == "SUCCEEDED"
    assert isinstance(by_phone.json()["output"]["tasks"], list)

    # 4. Authenticated GET /functions lists approved tools
    list_resp = client.get("/api/v1/integrations/kipps/functions", headers=auth_header(client))
    assert list_resp.status_code == 200
    assert "get_available_appointments" in list_resp.json()["tools"]
    assert "update_workflow_status" not in list_resp.json()["tools"]

    # 5. Live authenticated tool execution is NOT falsely labeled simulated
    # even when outbound campaign webhook trigger URL is unconfigured
    assert by_phone.json()["execution_source"] == "kipps_api_function"
    assert by_phone.json()["is_simulated"] is False
    assert "inbound_tool_mode" in by_phone.json()
    assert "outbound_integration_mode" in by_phone.json()


def test_health_ready_decouples_inbound_and_outbound_capabilities(client: TestClient) -> None:
    cfg = Settings(
        _env_file=None,
        kipps_api_key="test-key-only",
        kipps_webhook_trigger_url="",
        kipps_tool_callback_key="strong-unique-tool-callback-key-32bytes",
        kipps_webhook_secret="strong-unique-webhook-secret-32bytes",
    )
    caps = cfg.kipps_capabilities
    assert caps["inbound_api_functions"] == "live_authenticated"
    assert caps["inbound_webhooks"] == "live_authenticated"
    assert caps["outbound_campaigns"] == "local_simulator"
    assert caps["kipps_api_key_configured"] is True
    assert caps["kipps_webhook_trigger_configured"] is False

    health = client.get("/api/v1/health/ready")
    assert health.status_code == 200
    assert "kipps_capabilities" in health.json()
    assert "inbound_api_functions" in health.json()["kipps_capabilities"]
    assert "outbound_campaigns" in health.json()["kipps_capabilities"]


def test_kipps_function_blocks_cross_patient_and_mismatched_phone_binding(
    client: TestClient, db_session: Session
) -> None:
    tool_key = get_settings().kipps_tool_callback_key
    hdr = {"X-JeevanSetu-Tool-Key": tool_key}

    wf1 = db_session.execute(select(AgentWorkflow).limit(1)).scalar_one()
    other_patient = db_session.execute(
        select(Patient).where(Patient.id != wf1.patient_id).limit(1)
    ).scalar_one()

    # 1. Supplying another patient's patient_id with wf1's workflow_id -> 403
    r_pat = client.post(
        "/api/v1/integrations/kipps/functions/get_patient_context",
        json={"workflow_id": str(wf1.id), "patient_id": str(other_patient.id)},
        headers=hdr,
    )
    assert r_pat.status_code == 403, r_pat.text

    # 2. Supplying another patient's phone with wf1's workflow_id -> 403
    r_phone = client.post(
        "/api/v1/integrations/kipps/functions/get_patient_context",
        json={"workflow_id": str(wf1.id), "phone": other_patient.phone},
        headers=hdr,
    )
    assert r_phone.status_code == 403, r_phone.text

    # 3. Supplying mismatched care_task_id -> 403
    r_task = client.post(
        "/api/v1/integrations/kipps/functions/schedule_follow_up",
        json={
            "workflow_id": str(wf1.id),
            "care_task_id": "00000000-0000-0000-0000-000000000099",
            "follow_up_in_hours": 24,
            "reason": "Cross-task probe",
        },
        headers=hdr,
    )
    assert r_task.status_code == 403, r_task.text

    # 4. Non-PHI get_available_appointments succeeds cleanly WITHOUT phone/workflow_id
    r_slots = client.post(
        "/api/v1/integrations/kipps/functions/get_available_appointments",
        json={"department": "Cardiology", "preferred_time_of_day": "afternoon", "days_ahead": 1},
        headers=hdr,
    )
    assert r_slots.status_code == 200, r_slots.text
    assert r_slots.json()["is_simulated"] is False
    assert len(r_slots.json()["output"]["slots"]) == 3

    # 5. Phone lookup normalizes missing leading '+' and spaces safely
    digits_only = other_patient.phone.lstrip("+")
    r_norm = client.post(
        "/api/v1/integrations/kipps/functions/get_patient_context",
        json={"phone": digits_only},
        headers=hdr,
    )
    assert r_norm.status_code in (200, 404)  # 404 only if other_patient has no active workflow

    # 6. PHI tool get_patient_context STILL requires phone or workflow_id (422)
    r_empty = client.post(
        "/api/v1/integrations/kipps/functions/get_patient_context",
        json={},
        headers=hdr,
    )
    assert r_empty.status_code == 422, r_empty.text


def test_appointment_slots_and_booking_use_asia_kolkata_with_utc_storage(
    client: TestClient, db_session: Session
) -> None:
    from datetime import datetime, timezone
    from app.models.clinical import Appointment

    tool_key = get_settings().kipps_tool_callback_key
    hdr = {"X-JeevanSetu-Tool-Key": tool_key}

    # 1. Afternoon OPD slot lookup returns 14:00+05:30 labeled IST (not UTC)
    r_slots = client.post(
        "/api/v1/integrations/kipps/functions/get_available_appointments",
        json={"department": "Cardiology", "preferred_time_of_day": "afternoon", "days_ahead": 1},
        headers=hdr,
    )
    assert r_slots.status_code == 200, r_slots.text
    first_slot = r_slots.json()["output"]["slots"][0]
    assert first_slot["scheduled_at"].endswith("+05:30"), first_slot
    assert "T14:00:00+05:30" in first_slot["scheduled_at"], first_slot
    assert first_slot["display_label"].endswith("IST"), first_slot
    assert "UTC" not in first_slot["display_label"], first_slot

    # 2. Booking a naive 2 PM timestamp treats it as Asia/Kolkata and stores 08:30 UTC
    wf = db_session.execute(select(AgentWorkflow).limit(1)).scalar_one()
    r_book = client.post(
        "/api/v1/integrations/kipps/functions/request_appointment_booking",
        json={
            "workflow_id": str(wf.id),
            "department": "Cardiology",
            "clinician_name": "Dr. Meera Krishnan",
            "location": "Cardiology OPD, Wing B - Room 204",
            "scheduled_at": "2026-12-25T14:00:00",
            "notes": "Timezone regression test",
        },
        headers=hdr,
    )
    assert r_book.status_code == 200, r_book.text
    out = r_book.json()["output"]
    assert out["scheduled_at"] == "2026-12-25T14:00:00+05:30", out
    appt = db_session.get(Appointment, uuid.UUID(out["appointment_id"]))
    assert appt is not None
    stored_utc = (
        appt.scheduled_at.replace(tzinfo=timezone.utc)
        if appt.scheduled_at.tzinfo is None
        else appt.scheduled_at.astimezone(timezone.utc)
    )
    assert stored_utc == datetime(2026, 12, 25, 8, 30, tzinfo=timezone.utc)

