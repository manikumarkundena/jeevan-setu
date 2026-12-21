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
from app.core.exceptions import AuthenticationError, NotFoundError, WorkflowTransitionError
from app.database.session import get_db
from app.models.agent import AgentWorkflow
from app.models.hospital import User
from app.models.patient import Patient
from app.schemas.workflows import KippsInboundWebhookPayload, SimulatorInboundRequest
from app.security.webhook import compute_webhook_signature, verify_webhook_signature

router = APIRouter(prefix="/integrations/kipps", tags=["Kipps.AI Integration"])


@router.get("/status")
def kipps_integration_status(
    _user: User = Depends(require_perm("workflows:read")),
) -> dict:
    settings = get_settings()
    mode = settings.resolved_kipps_mode
    is_live = mode == "kipps_live"
    return {
        "provider": "kipps_ai",
        "mode": mode,
        "is_live": is_live,
        "is_simulated": not is_live,
        "credentials_configured": {
            "kipps_api_key": bool(settings.kipps_api_key.strip()),
            "kipps_webhook_trigger_url": bool(settings.kipps_webhook_trigger_url.strip()),
            "kipps_webhook_secret": bool(settings.kipps_webhook_secret.strip()),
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
        "honest_status_banner": (
            "Connected to Live Kipps.AI API / Webhook Trigger Node."
            if is_live
            else "LOCAL DEVELOPMENT SIMULATOR ACTIVE — Kipps.AI API credentials are not configured in this environment. Outbound messages are simulated locally and NOT sent via live WhatsApp."
        ),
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


@router.post("/functions/{tool_name}")
def kipps_outbound_api_function(
    tool_name: str,
    body: dict[str, Any],
    x_tool_key: str | None = Header(default=None, alias="X-JeevanSetu-Tool-Key"),
    db: Session = Depends(get_db),
) -> dict:
    """
    Outbound API Function endpoint callable by a Kipps.AI WhatsApp Agent mid-conversation.
    Secured with constant-time tool callback key verification + tenant-scoped tool authz.
    """
    settings = get_settings()
    if not x_tool_key or not hmac.compare_digest(x_tool_key, settings.kipps_tool_callback_key):
        raise AuthenticationError("Invalid or missing X-JeevanSetu-Tool-Key header.")

    raw_wf_id = body.get("workflow_id")
    if not raw_wf_id:
        raise NotFoundError("workflow_id")

    workflow = db.get(AgentWorkflow, uuid.UUID(str(raw_wf_id)))
    if not workflow:
        raise NotFoundError("Agent workflow")

    tool_args = {k: v for k, v in body.items() if k not in {"workflow_id", "idempotency_key"}}
    runner = AgentToolRunner(db, hospital_id=workflow.hospital_id, workflow=workflow)
    output = runner.invoke(
        tool_name,
        tool_args,
        idempotency_key=body.get("idempotency_key"),
    )
    db.commit()
    return {"tool_name": tool_name, "status": "SUCCEEDED", "output": output}
