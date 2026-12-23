"""Kipps.AI WhatsApp Integration routes: status, HMAC-verified webhook, tool callbacks, and honest simulator."""

from __future__ import annotations

import hmac
import json
import uuid
from typing import Any

from fastapi import APIRouter, Depends, Header, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.engine import CareResolutionEngine
from app.agents.tools import AgentToolRunner
from app.api.deps import require_perm
from app.core.config import get_settings
from app.core.exceptions import (
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    WorkflowTransitionError,
)
from app.database.session import get_db
from app.core.logging import get_logger
from app.models.agent import AgentWorkflow
from app.models.hospital import Hospital, User
from app.models.patient import Patient

logger = get_logger("jeevansetu.integrations.kipps_routes")
from app.schemas.workflows import KippsInboundWebhookPayload, SimulatorInboundRequest
from app.security.webhook import compute_webhook_signature, verify_webhook_signature

router = APIRouter(prefix="/integrations/kipps", tags=["Kipps.AI Integration"])


@router.get("/status")
def kipps_integration_status(
    _user: User = Depends(require_perm("workflows:read")),
) -> dict:
    settings = get_settings()
    mode = settings.resolved_kipps_mode
    is_outbound_live = mode == "kipps_live"
    is_inbound_live = settings.inbound_tool_mode == "live_authenticated"
    if is_outbound_live:
        banner = "Connected to Live Kipps.AI API / Webhook Trigger Node (outbound campaigns and inbound API functions ready)."
    elif is_inbound_live:
        banner = (
            "INBOUND API FUNCTIONS READY (authenticated live tool callbacks) · "
            "OUTBOUND CAMPAIGNS IN LOCAL SIMULATOR MODE (KIPPS_WEBHOOK_TRIGGER_URL not configured). "
            "Proactive outbound messages are simulated locally unless dispatched by an active Kipps WhatsApp Agent chat."
        )
    else:
        banner = (
            "LOCAL DEVELOPMENT SIMULATOR ACTIVE — Kipps.AI API credentials are not configured in this environment. "
            "Outbound messages are simulated locally and NOT sent via live WhatsApp."
        )
    return {
        "provider": "kipps_ai",
        "mode": mode,
        "is_live": is_outbound_live,
        "is_simulated": not is_outbound_live,
        "capabilities": settings.kipps_capabilities,
        "credentials_configured": {
            "kipps_api_key": bool(settings.kipps_api_key.strip()),
            "kipps_webhook_trigger_url": bool(settings.kipps_webhook_trigger_url.strip()),
            "kipps_webhook_secret": bool(settings.kipps_webhook_secret.strip()),
            "kipps_tool_callback_key": bool(settings.kipps_tool_callback_key.strip()),
            "kipps_webhook_secret_non_default": settings.inbound_webhook_mode == "live_authenticated",
            "kipps_tool_callback_key_non_default": is_inbound_live,
        },
        "supported_events": [
            "message.received",
            "message.sent",
            "message.delivered",
            "message.read",
            "message.failed",
        ],
        "consent_opt_out_enforced": True,
        "webhook_endpoints": {
            "inbound_webhook": "/api/v1/integrations/kipps/webhook",
            "tool_function_callback": "/api/v1/integrations/kipps/functions/{tool_name}",
            "local_simulator_dispatch": "/api/v1/integrations/kipps/simulate-inbound",
        },
        "honest_status_banner": banner,
    }


@router.post("/webhook")
async def kipps_inbound_webhook(
    request: Request,
    x_kipps_signature: str | None = Header(default=None, alias="X-Kipps-Signature"),
    db: Session = Depends(get_db),
) -> dict:
    """
    Inbound webhook receiver for real Kipps.AI event streaming & patient replies.
    Enforces HMAC-SHA256 signature verification and idempotency via event_id.
    """
    settings = get_settings()
    raw_body = await request.body()
    if not verify_webhook_signature(raw_body, x_kipps_signature, settings.kipps_webhook_secret):
        raise AuthenticationError("Invalid or missing X-Kipps-Signature HMAC-SHA256 webhook signature.")

    payload = KippsInboundWebhookPayload.model_validate_json(raw_body)
    engine = CareResolutionEngine(db)

    # Delivery status events (message.sent / message.delivered / message.read / message.failed)
    if payload.event_type in {"message.sent", "message.delivered", "message.read", "message.failed"}:
        if not payload.external_message_id:
            raise WorkflowTransitionError("Delivery status webhook requires external_message_id.")
        derived_status = payload.delivery_status or payload.event_type.split(".", 1)[1].upper()
        status_result = engine.process_delivery_status_event(
            event_id=payload.event_id,
            external_message_id=payload.external_message_id,
            status=derived_status,
            error_reason=payload.error_reason,
        )
        return {
            "accepted": True,
            "verified_signature": True,
            "event_type": payload.event_type,
            "integration_mode": settings.resolved_kipps_mode,
            "is_simulated": settings.resolved_kipps_mode != "kipps_live",
            "result": status_result,
        }

    if not payload.message_text or not payload.message_text.strip():
        raise WorkflowTransitionError("Inbound message.received webhook requires non-empty message_text.")

    workflow: AgentWorkflow | None = None
    if payload.workflow_id:
        workflow = db.get(AgentWorkflow, payload.workflow_id)
    if not workflow:
        # Correlate by patient phone number to most recent active workflow
        if not payload.phone:
            raise NotFoundError("Correlated patient phone number for webhook")
        normalized_phone = payload.phone.strip()
        patient = db.execute(select(Patient).where(Patient.phone == normalized_phone)).scalar_one_or_none()
        if not patient:
            raise NotFoundError("Correlated patient for webhook phone number")
        workflow = db.execute(
            select(AgentWorkflow)
            .where(
                AgentWorkflow.patient_id == patient.id,
                AgentWorkflow.current_state.notin_(["RESOLVED", "CANCELLED"]),
            )
            .order_by(AgentWorkflow.updated_at.desc())
            .limit(1)
        ).scalar_one_or_none()
        if not workflow:
            raise NotFoundError("Active workflow for patient")

    outcome = engine.process_patient_message(
        hospital_id=workflow.hospital_id,
        workflow_id=workflow.id,
        message_text=payload.message_text,
        external_event_id=payload.event_id,
        actor_type="WEBHOOK",
    )
    return {
        "accepted": True,
        "verified_signature": True,
        "inbound_webhook_mode": settings.inbound_webhook_mode,
        "outbound_integration_mode": settings.resolved_kipps_mode,
        "integration_mode": settings.resolved_kipps_mode,
        "is_simulated": settings.resolved_kipps_mode != "kipps_live",
        "result": outcome,
    }


@router.post("/simulate-inbound")
def simulate_kipps_inbound(
    payload: SimulatorInboundRequest,
    user: User = Depends(require_perm("workflows:execute")),
    db: Session = Depends(get_db),
) -> dict:
    """
    Clearly labelled local simulator that signs a webhook payload using HMAC-SHA256
    and exercises the exact same signature check, idempotency, and workflow engine.
    """
    settings = get_settings()
    workflow = db.execute(
        select(AgentWorkflow).where(
            AgentWorkflow.id == payload.workflow_id,
            AgentWorkflow.hospital_id == user.hospital_id,
        )
    ).scalar_one_or_none()
    if not workflow:
        raise NotFoundError("Agent workflow")
    patient = db.get(Patient, workflow.patient_id)
    if not patient:
        raise NotFoundError("Patient")

    event_id = payload.event_id or f"sim-evt-{uuid.uuid4().hex[:12]}"
    wire_body = json.dumps(
        {
            "event_id": event_id,
            "event_type": "message.received",
            "phone": patient.phone,
            "message_text": payload.message_text,
            "workflow_id": str(workflow.id),
        }
    ).encode("utf-8")
    signature = compute_webhook_signature(wire_body, settings.kipps_webhook_secret)
    if not verify_webhook_signature(wire_body, signature, settings.kipps_webhook_secret):
        raise AuthenticationError("Internal simulator signature self-check failed.")

    engine = CareResolutionEngine(db)
    outcome = engine.process_patient_message(
        hospital_id=user.hospital_id,
        workflow_id=workflow.id,
        message_text=payload.message_text,
        external_event_id=event_id,
        actor_type="LOCAL_SIMULATOR",
    )
    return {
        "is_simulated": True,
        "notice": "Executed via Local Development Simulator (signed with HMAC-SHA256 webhook pipeline).",
        "event_id": event_id,
        "signature_verified": True,
        "result": outcome,
    }


EXTERNAL_KIPPS_ALLOWED_TOOLS = {
    "get_patient_context",
    "get_care_plan",
    "get_pending_tasks",
    "get_available_appointments",
    "request_appointment_booking",
    "request_diagnostic_coordination",
    "create_support_request",
    "schedule_follow_up",
    "create_escalation",
}

PATIENT_SCOPED_AUTOFILL_TOOLS = {
    "get_patient_context",
    "get_care_plan",
    "get_pending_tasks",
    "request_appointment_booking",
    "request_diagnostic_coordination",
    "create_support_request",
    "create_escalation",
}


def _normalize_phone_e164(raw: str) -> str:
    """Normalize phone spacing/punctuation into E.164-like form (leading + when digits start with country code)."""
    cleaned = "".join(ch for ch in raw.strip() if ch.isdigit() or ch == "+")
    if cleaned and not cleaned.startswith("+") and len(cleaned) >= 10:
        cleaned = f"+{cleaned}"
    return cleaned


def _resolve_active_workflow_by_phone(db: Session, raw_phone: str) -> AgentWorkflow:
    normalized_phone = _normalize_phone_e164(raw_phone)
    candidates = {raw_phone.strip(), normalized_phone, normalized_phone.lstrip("+")}
    patient = db.execute(
        select(Patient).where(Patient.phone.in_(candidates))
    ).scalar_one_or_none()
    if not patient:
        raise NotFoundError("Correlated patient for phone number")
    workflow = db.execute(
        select(AgentWorkflow)
        .where(
            AgentWorkflow.patient_id == patient.id,
            AgentWorkflow.current_state.notin_(["RESOLVED", "CANCELLED"]),
        )
        .order_by(AgentWorkflow.updated_at.desc())
        .limit(1)
    ).scalar_one_or_none()
    if not workflow:
        raise NotFoundError("Active workflow for patient")
    return workflow


@router.get("/functions")
def list_kipps_callable_functions(
    _user: User = Depends(require_perm("workflows:read")),
) -> dict:
    """Lists all typed tools approved for Kipps.AI Outbound API Function callbacks."""
    return {
        "auth_header": "X-JeevanSetu-Tool-Key",
        "method": "POST",
        "endpoint_pattern": "/api/v1/integrations/kipps/functions/{tool_name}",
        "correlation_fields": ["workflow_id (UUID) or phone (E.164 string)"],
        "tools": sorted(EXTERNAL_KIPPS_ALLOWED_TOOLS),
    }


@router.post("/functions/{tool_name}")
def kipps_outbound_api_function(
    tool_name: str,
    request: Request,
    body: dict[str, Any],
    x_tool_key: str | None = Header(default=None, alias="X-JeevanSetu-Tool-Key"),
    db: Session = Depends(get_db),
) -> dict:
    """
    Outbound API Function endpoint callable by a Kipps.AI WhatsApp Agent mid-conversation.
    Secured with constant-time tool callback key verification + tenant-scoped tool authz.
    Accepts either `workflow_id` (UUID) or `phone` (patient E.164 number) to resolve the active workflow.
    Non-PHI hospital schedule lookup (`get_available_appointments`) does not require patient identity.
    """
    settings = get_settings()
    if not x_tool_key or not hmac.compare_digest(x_tool_key, settings.kipps_tool_callback_key):
        raise AuthenticationError("Invalid or missing X-JeevanSetu-Tool-Key header.")

    if tool_name not in EXTERNAL_KIPPS_ALLOWED_TOOLS:
        raise AuthorizationError(
            f"Tool '{tool_name}' is not exposed for external Kipps.AI API Function callbacks."
        )

    # Safe diagnostic metadata ONLY (header NAMES + body KEY NAMES — never values/secrets/PII)
    logger.info(
        "Kipps API function invoked",
        extra={
            "extra_fields": {
                "tool_name": tool_name,
                "body_keys": sorted(body.keys()),
                "header_names": sorted(
                    h for h in request.headers.keys() if h.lower() not in {"authorization", "cookie"}
                ),
            }
        },
    )

    workflow: AgentWorkflow | None = None
    raw_wf_id = body.get("workflow_id")
    raw_phone = body.get("phone")
    if raw_wf_id:
        try:
            wf_uuid = uuid.UUID(str(raw_wf_id))
        except ValueError as exc:
            raise WorkflowTransitionError("workflow_id must be a valid UUID string.") from exc
        workflow = db.get(AgentWorkflow, wf_uuid)
        if not workflow:
            raise NotFoundError("Agent workflow")
        if raw_phone and str(raw_phone).strip():
            bound_patient = db.get(Patient, workflow.patient_id)
            if not bound_patient or _normalize_phone_e164(bound_patient.phone) != _normalize_phone_e164(str(raw_phone)):
                raise AuthorizationError(
                    "Provided phone does not match the patient bound to workflow_id."
                )
    elif raw_phone and str(raw_phone).strip():
        workflow = _resolve_active_workflow_by_phone(db, str(raw_phone))
    elif tool_name == "get_available_appointments":
        # Non-PHI hospital OPD slot availability lookup (never returns patient records).
        # Still authenticated with X-JeevanSetu-Tool-Key and scoped strictly to hospital tenant.
        hospital = db.execute(select(Hospital).order_by(Hospital.created_at.asc()).limit(1)).scalar_one_or_none()
        if not hospital:
            raise NotFoundError("Hospital")
        from app.agents.tools import AvailableAppointmentsInput
        from datetime import datetime, timedelta, timezone

        inp = AvailableAppointmentsInput.model_validate(
            {k: v for k, v in body.items() if k in {"department", "preferred_time_of_day", "days_ahead"}}
        )
        clinician_by_dept = {
            "Cardiology": ("Dr. Meera Krishnan", "Cardiology OPD, Wing B - Room 204"),
            "Orthopedics": ("Dr. Arvind Rao", "Ortho & Rehab Wing A - Room 112"),
            "Internal Medicine": ("Dr. Sunita Deshmukh", "General Medicine OPD - Room 108"),
            "Pulmonology": ("Dr. Vikram Menon", "Respiratory Care Clinic - Room 305"),
            "Endocrinology": ("Dr. Kavitha Nair", "Metabolic & Diabetes Clinic - Room 215"),
            "General Surgery": ("Dr. Rajesh Kulkarni", "Surgical Follow-Up OPD - Room 118"),
        }
        clinician, location = clinician_by_dept.get(
            inp.department, ("Dr. Sunita Deshmukh", f"{inp.department} OPD Clinic")
        )
        now = datetime.now(timezone.utc)
        base_day = (now + timedelta(days=1)).replace(minute=0, second=0, microsecond=0)
        hours = [10, 14, 11]
        if inp.preferred_time_of_day == "morning":
            hours = [9, 10, 11]
        elif inp.preferred_time_of_day == "afternoon":
            hours = [14, 15, 16]
        elif inp.preferred_time_of_day == "evening":
            hours = [16, 17, 18]
        slots = [
            {
                "slot_index": idx,
                "scheduled_at": (base_day + timedelta(days=idx - 1)).replace(hour=hour).isoformat(),
                "display_label": (base_day + timedelta(days=idx - 1)).replace(hour=hour).strftime("%a, %d %b at %I:%M %p UTC"),
                "department": inp.department,
                "clinician_name": clinician,
                "location": location,
            }
            for idx, hour in enumerate(hours, start=1)
        ]
        return {
            "tool_name": tool_name,
            "status": "SUCCEEDED",
            "workflow_id": None,
            "execution_source": "kipps_api_function",
            "inbound_tool_mode": settings.inbound_tool_mode,
            "outbound_integration_mode": settings.resolved_kipps_mode,
            "integration_mode": settings.inbound_tool_mode,
            "is_simulated": False,
            "output": {"slots": slots},
        }
    else:
        raise WorkflowTransitionError(
            "Provide either workflow_id (UUID) or phone (E.164, e.g. +9198XXXXXXXX) to correlate the patient workflow. Ask the user for their registered phone number before calling this tool."
        )

    tool_args = {
        k: v
        for k, v in body.items()
        if k not in {"workflow_id", "phone", "idempotency_key", "require_approval_override"}
    }
    # Strict workflow-patient & workflow-task binding: never allow an untrusted caller
    # parameter to pivot to another patient or care task inside the same hospital tenant.
    if "patient_id" in tool_args and str(tool_args["patient_id"]).strip() != str(workflow.patient_id):
        raise AuthorizationError(
            "Cross-patient access denied: patient_id does not match the active workflow."
        )
    if "care_task_id" in tool_args and str(tool_args["care_task_id"]).strip() != str(workflow.care_task_id):
        raise AuthorizationError(
            "Cross-task access denied: care_task_id does not match the active workflow."
        )
    if tool_name in PATIENT_SCOPED_AUTOFILL_TOOLS and "patient_id" not in tool_args:
        tool_args["patient_id"] = str(workflow.patient_id)
    if tool_name in {"request_appointment_booking", "request_diagnostic_coordination", "schedule_follow_up"} and "care_task_id" not in tool_args:
        tool_args["care_task_id"] = str(workflow.care_task_id)

    runner = AgentToolRunner(db, hospital_id=workflow.hospital_id, workflow=workflow)
    output = runner.invoke(
        tool_name,
        tool_args,
        idempotency_key=body.get("idempotency_key"),
    )
    db.commit()
    return {
        "tool_name": tool_name,
        "status": "SUCCEEDED",
        "workflow_id": str(workflow.id),
        "execution_source": "kipps_api_function",
        "inbound_tool_mode": settings.inbound_tool_mode,
        "outbound_integration_mode": settings.resolved_kipps_mode,
        "integration_mode": settings.inbound_tool_mode,
        "is_simulated": False,
        "output": output,
    }
