"""Workflow state machine, persistence, tool authorization, and failure handling tests."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import pytest
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.engine import CareResolutionEngine
from app.agents.tools import AgentToolRunner
from app.core.exceptions import AuthorizationError, WorkflowTransitionError
from app.integrations.base import OutboundMessageRequest, OutboundMessageResult, WhatsAppProvider
from app.models.agent import AgentWorkflow, ToolInvocation, WorkflowExecution
from app.models.hospital import Hospital
from app.models.patient import CareTask, Patient


class FailingWhatsAppProvider(WhatsAppProvider):
    @property
    def mode(self) -> str:
        return "kipps_live"

    @property
    def is_simulated(self) -> bool:
        return False

    def send_patient_message(self, request: OutboundMessageRequest) -> OutboundMessageResult:
        return OutboundMessageResult(
            success=False,
            provider="kipps_live",
            is_simulated=False,
            delivery_status="FAILED",
            error_message="Simulated upstream 503 outage",
            attempts=3,
        )


def test_invalid_workflow_state_transition_rejected(db_session: Session) -> None:
    wf = db_session.execute(select(AgentWorkflow).limit(1)).scalar_one()
    wf.current_state = "RESOLVED"
    db_session.commit()

    engine = CareResolutionEngine(db_session)
    with pytest.raises(WorkflowTransitionError):
        engine._transition(
            wf,
            to_state="PATIENT_CONTACTED",
            trigger_event="ILLEGAL_REOPEN",
            summary="Should fail",
        )


def test_failed_whatsapp_delivery_marks_workflow_failed_never_false_success(db_session: Session) -> None:
    patient = db_session.execute(select(Patient).limit(1)).scalar_one()
    task = CareTask(
        hospital_id=patient.hospital_id,
        patient_id=patient.id,
        task_type="FOLLOW_UP_APPOINTMENT",
        title="Test Outage Follow-Up",
        due_date=datetime.now(timezone.utc),
        priority="HIGH",
        status="MISSED",
    )
    db_session.add(task)
    db_session.commit()

    engine = CareResolutionEngine(db_session, provider=FailingWhatsAppProvider())
    with pytest.raises(RuntimeError, match="503 outage"):
        engine.start_workflow(hospital_id=patient.hospital_id, care_task_id=task.id)

    db_session.commit()
    wf = db_session.execute(
        select(AgentWorkflow).where(AgentWorkflow.care_task_id == task.id)
    ).scalar_one()
    assert wf.current_state == "FAILED"
    assert wf.last_error and "503 outage" in wf.last_error


def test_tool_authorization_blocks_unapproved_financial_program_and_cross_tenant_patient(
    db_session: Session,
) -> None:
    wf = db_session.execute(select(AgentWorkflow).limit(1)).scalar_one()
    runner = AgentToolRunner(db_session, hospital_id=wf.hospital_id, workflow=wf)

    # Unapproved / hallucinated financial program must be denied
    with pytest.raises(AuthorizationError, match="not an approved assistance program"):
        runner.invoke(
            "create_support_request",
            {
                "patient_id": str(wf.patient_id),
                "category": "FINANCIAL_ASSISTANCE",
                "program_code": "INVENTED_FREE_GRANT_999",
                "summary": "Agent attempting to invent a grant program",
            },
        )

    # Cross-tenant / unknown patient must be denied
    with pytest.raises(AuthorizationError):
        runner.invoke("get_patient_context", {"patient_id": str(uuid.uuid4())})

    # Validation error on invalid schema
    with pytest.raises(ValidationError):
        runner.invoke("schedule_follow_up", {"care_task_id": str(wf.care_task_id), "follow_up_in_hours": 9999, "reason": "bad"})

    db_session.commit()
    denied = db_session.execute(
        select(ToolInvocation).where(ToolInvocation.workflow_id == wf.id, ToolInvocation.status == "DENIED")
    ).scalars().all()
    assert len(denied) >= 2


def test_tool_policy_prevents_ai_bypassing_appointment_approval(db_session: Session) -> None:
    wf = db_session.execute(select(AgentWorkflow).limit(1)).scalar_one()
    runner = AgentToolRunner(db_session, hospital_id=wf.hospital_id, workflow=wf)

    # Even if AI passes require_approval_override=False, hospital policy requires approval
    out = runner.invoke(
        "request_appointment_booking",
        {
            "patient_id": str(wf.patient_id),
            "care_task_id": str(wf.care_task_id),
            "department": "Cardiology",
            "clinician_name": "Dr. Meera Krishnan",
            "scheduled_at": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
            "require_approval_override": False,
        },
        idempotency_key="test-booking-idem-1",
    )
    assert out["requires_human_approval"] is True
    assert out["status"] == "PENDING_APPROVAL"

    # Calling again with same idempotency_key returns exact same appointment_id without duplicate
    out2 = runner.invoke(
        "request_appointment_booking",
        {
            "patient_id": str(wf.patient_id),
            "care_task_id": str(wf.care_task_id),
            "department": "Cardiology",
            "clinician_name": "Dr. Meera Krishnan",
            "scheduled_at": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
            "require_approval_override": False,
        },
        idempotency_key="test-booking-idem-1",
    )
    assert out2["appointment_id"] == out["appointment_id"]
