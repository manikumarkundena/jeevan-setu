"""Stateful Agentic Care-Gap Resolution Engine.

Lifecycle:
  DETECTED -> PATIENT_CONTACTED -> BARRIER_IDENTIFIED -> ACTION_PLANNED
  -> ACTION_PENDING_APPROVAL -> ACTION_EXECUTED -> VERIFICATION_PENDING -> RESOLVED
  Alternative outcomes: ESCALATED, FAILED, CANCELLED

Every transition is validated, persisted in `workflow_executions`, and audited.
"""

from __future__ import annotations

import time
import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.classifier import classify_patient_message
from app.agents.safety import evaluate_clinical_safety
from app.agents.tools import AgentToolRunner
from app.core.exceptions import NotFoundError, WorkflowTransitionError
from app.integrations.base import OutboundMessageRequest, WhatsAppProvider
from app.integrations.simulator import get_whatsapp_provider
from app.models.agent import (
    AgentWorkflow,
    ConversationMessage,
    PatientConversation,
    WorkflowExecution,
)
from app.models.clinical import Appointment, DiagnosticOrder, SupportRequest
from app.models.governance import Escalation, IdempotencyRecord
from app.models.hospital import Hospital, User
from app.models.patient import CareTask, Patient
from app.services.audit import record_audit_log
from app.services.notifications import create_notification

VALID_TRANSITIONS: dict[str, set[str]] = {
    "DETECTED": {"PATIENT_CONTACTED", "ESCALATED", "FAILED", "CANCELLED"},
    "PATIENT_CONTACTED": {"BARRIER_IDENTIFIED", "PATIENT_CONTACTED", "ESCALATED", "RESOLVED", "FAILED", "CANCELLED"},
    "BARRIER_IDENTIFIED": {"ACTION_PLANNED", "ESCALATED", "FAILED", "CANCELLED"},
    "ACTION_PLANNED": {"ACTION_PENDING_APPROVAL", "ACTION_EXECUTED", "PATIENT_CONTACTED", "ESCALATED", "FAILED", "CANCELLED"},
    "ACTION_PENDING_APPROVAL": {"ACTION_EXECUTED", "ESCALATED", "CANCELLED", "FAILED"},
    "ACTION_EXECUTED": {"VERIFICATION_PENDING", "RESOLVED", "ESCALATED", "FAILED"},
    "VERIFICATION_PENDING": {"RESOLVED", "ESCALATED", "FAILED"},
    "ESCALATED": {"ACTION_EXECUTED", "RESOLVED", "CANCELLED", "PATIENT_CONTACTED"},
    "FAILED": {"PATIENT_CONTACTED", "ESCALATED", "CANCELLED"},
    "RESOLVED": set(),
    "CANCELLED": set(),
}


OPT_OUT_KEYWORDS = {
    "stop",
    "unsubscribe",
    "opt out",
    "opt-out",
    "optout",
    "do not message",
    "cancel messages",
    "बंद",
    "रोकें",
}


def _is_opt_out_message(message_text: str) -> bool:
    normalized = " ".join(message_text.lower().strip().split())
    if normalized in OPT_OUT_KEYWORDS:
        return True
    return any(kw in normalized for kw in ("opt out", "opt-out", "unsubscribe", "do not message"))


class CareResolutionEngine:
    def __init__(self, db: Session, provider: WhatsAppProvider | None = None) -> None:
        self.db = db
        self.provider = provider or get_whatsapp_provider()

    def _transition(
        self,
        workflow: AgentWorkflow,
        *,
        to_state: str,
        trigger_event: str,
        summary: str,
        actor_type: str = "AGENT",
        actor_id: str | None = None,
        details: dict[str, Any] | None = None,
        status: str = "SUCCEEDED",
        duration_ms: int = 0,
    ) -> WorkflowExecution:
        from_state = workflow.current_state
        if from_state != to_state and to_state not in VALID_TRANSITIONS.get(from_state, set()):
            raise WorkflowTransitionError(f"Cannot transition workflow from {from_state} to {to_state}.")

        workflow.current_state = to_state
        if to_state in {"RESOLVED", "CANCELLED"}:
            workflow.completed_at = datetime.now(timezone.utc)

        execution = WorkflowExecution(
            hospital_id=workflow.hospital_id,
            workflow_id=workflow.id,
            from_state=from_state,
            to_state=to_state,
            trigger_event=trigger_event,
            actor_type=actor_type,
            actor_id=actor_id,
            status=status,
            summary=summary,
            details=details or {},
            duration_ms=duration_ms,
        )
        self.db.add(execution)
        record_audit_log(
            self.db,
            hospital_id=workflow.hospital_id,
            actor_type=actor_type,
            action=f"WORKFLOW_STATE_{to_state}",
            entity_type="AgentWorkflow",
            entity_id=workflow.id,
            outcome="SUCCESS" if status == "SUCCEEDED" else "FAILURE",
            metadata={"from_state": from_state, "to_state": to_state, "trigger": trigger_event},
        )
        self.db.flush()
        return execution

    def _get_or_create_conversation(self, patient: Patient) -> PatientConversation:
        conv = self.db.execute(
            select(PatientConversation)
            .where(
                PatientConversation.hospital_id == patient.hospital_id,
                PatientConversation.patient_id == patient.id,
                PatientConversation.channel == "whatsapp",
            )
            .order_by(PatientConversation.created_at.desc())
            .limit(1)
        ).scalar_one_or_none()
        if conv:
            return conv

        conv = PatientConversation(
            hospital_id=patient.hospital_id,
            patient_id=patient.id,
            channel="whatsapp",
            provider=self.provider.mode,
            is_simulated=self.provider.is_simulated,
            language=patient.preferred_language,
            status="OPEN",
        )
        self.db.add(conv)
        self.db.flush()
        return conv

    def _send_whatsapp(
        self,
        *,
        workflow: AgentWorkflow,
        patient: Patient,
        conversation: PatientConversation,
        message_body: str,
        idempotency_key: str,
        sender_type: str = "AGENT",
        custom_fields: dict[str, Any] | None = None,
    ) -> ConversationMessage:
        result = self.provider.send_patient_message(
            OutboundMessageRequest(
                phone=patient.phone,
                patient_name=patient.full_name,
                message_body=message_body,
                language=patient.preferred_language,
                workflow_id=str(workflow.id),
                care_task_id=str(workflow.care_task_id),
                hospital_id=str(workflow.hospital_id),
                scenario_type=workflow.scenario_type,
                idempotency_key=idempotency_key,
                custom_fields=custom_fields or {},
            )
        )
        conversation.provider = result.provider
        conversation.is_simulated = result.is_simulated
        if result.external_thread_id and not conversation.external_thread_id:
            conversation.external_thread_id = result.external_thread_id
        conversation.last_message_at = datetime.now(timezone.utc)

        msg = ConversationMessage(
            hospital_id=workflow.hospital_id,
            conversation_id=conversation.id,
            workflow_id=workflow.id,
            sender_type=sender_type,
            body=message_body,
            external_message_id=result.external_message_id,
            delivery_status=result.delivery_status,
            metadata_json={
                "provider": result.provider,
                "is_simulated": result.is_simulated,
                "attempts": result.attempts,
                "error_message": result.error_message,
            },
        )
        self.db.add(msg)
        self.db.flush()

        if not result.success:
            workflow.last_error = result.error_message
            self._transition(
                workflow,
                to_state="FAILED",
                trigger_event="WHATSAPP_DELIVERY_FAILED",
                summary=f"Failed to send WhatsApp message via {result.provider}: {result.error_message}",
                status="FAILED",
                details={"attempts": result.attempts, "provider": result.provider},
            )
            raise RuntimeError(result.error_message or "WhatsApp dispatch failed")

        return msg

    def _build_conversation_summary(self, conversation_id: uuid.UUID | None) -> str:
        if not conversation_id:
            return "No conversation messages recorded."
        msgs = self.db.execute(
            select(ConversationMessage)
            .where(ConversationMessage.conversation_id == conversation_id)
            .order_by(ConversationMessage.created_at.asc())
        ).scalars().all()
        lines = [f"[{m.sender_type}] {m.body}" for m in msgs[-6:]]
        return "\n".join(lines)

    def process_delivery_status_event(
        self,
        *,
        event_id: str,
        external_message_id: str,
        status: str,
        error_reason: str | None = None,
    ) -> dict[str, Any]:
        """Apply idempotent WhatsApp delivery status updates (SENT/DELIVERED/READ/FAILED)."""
        msg = self.db.execute(
            select(ConversationMessage).where(
                ConversationMessage.external_message_id == external_message_id
            )
        ).scalar_one_or_none()
        if not msg:
            raise NotFoundError("Conversation message for delivery status update")

        dup = self.db.execute(
            select(IdempotencyRecord).where(
                IdempotencyRecord.hospital_id == msg.hospital_id,
                IdempotencyRecord.scope == "webhook:status",
                IdempotencyRecord.idempotency_key == event_id,
            )
        ).scalar_one_or_none()
        if dup:
            return {**dup.response_payload, "idempotent_replay": True}

        normalized_status = status.upper().strip()
        if normalized_status not in {"QUEUED", "SENT", "DELIVERED", "READ", "FAILED"}:
            normalized_status = "SENT"

        msg.delivery_status = normalized_status
        meta = dict(msg.metadata_json or {})
        meta["last_delivery_event_id"] = event_id
        meta["last_delivery_status"] = normalized_status
        if error_reason:
            meta["delivery_error"] = error_reason
        msg.metadata_json = meta

        if normalized_status == "FAILED" and msg.workflow_id:
            wf = self.db.get(AgentWorkflow, msg.workflow_id)
            if wf:
                wf.last_error = error_reason or "Downstream WhatsApp delivery failure reported by provider."
                self.db.add(
                    WorkflowExecution(
                        hospital_id=wf.hospital_id,
                        workflow_id=wf.id,
                        from_state=wf.current_state,
                        to_state=wf.current_state,
                        trigger_event="WHATSAPP_DELIVERY_STATUS_FAILED",
                        actor_type="WEBHOOK",
                        actor_id="kipps_webhook",
                        status="FAILED",
                        summary=f"Message delivery failed ({external_message_id}): {wf.last_error}",
                        details={"external_message_id": external_message_id, "event_id": event_id},
                        duration_ms=0,
                    )
                )

        record_audit_log(
            self.db,
            hospital_id=msg.hospital_id,
            actor_type="WEBHOOK",
            action=f"WHATSAPP_MESSAGE_{normalized_status}",
            entity_type="ConversationMessage",
            entity_id=msg.id,
            outcome="FAILURE" if normalized_status == "FAILED" else "SUCCESS",
            metadata={"external_message_id": external_message_id, "error_reason": error_reason},
        )
        result = {
            "message_id": str(msg.id),
            "external_message_id": external_message_id,
            "delivery_status": normalized_status,
            "error_reason": error_reason,
            "idempotent_replay": False,
        }
        self.db.add(
            IdempotencyRecord(
                hospital_id=msg.hospital_id,
                scope="webhook:status",
                idempotency_key=event_id,
                response_payload=result,
            )
        )
        self.db.commit()
        return result

    # -----------------------------------------------------------------------
    # 1. Start Workflow (DETECTED -> PATIENT_CONTACTED)
    # -----------------------------------------------------------------------

    def start_workflow(
        self,
        *,
        hospital_id: uuid.UUID,
        care_task_id: uuid.UUID,
        scenario_type: str | None = None,
        actor_user_id: uuid.UUID | None = None,
        idempotency_key: str | None = None,
    ) -> AgentWorkflow:
        started = time.perf_counter()
        if idempotency_key:
            existing_idem = self.db.execute(
                select(IdempotencyRecord).where(
                    IdempotencyRecord.hospital_id == hospital_id,
                    IdempotencyRecord.scope == "workflow:start",
                    IdempotencyRecord.idempotency_key == idempotency_key,
                )
            ).scalar_one_or_none()
            if existing_idem and existing_idem.response_payload.get("workflow_id"):
                wf = self.db.get(AgentWorkflow, uuid.UUID(existing_idem.response_payload["workflow_id"]))
                if wf:
                    return wf

        task = self.db.execute(
            select(CareTask).where(CareTask.id == care_task_id, CareTask.hospital_id == hospital_id)
        ).scalar_one_or_none()
        if not task:
            raise NotFoundError("Care task")

        patient = self.db.execute(
            select(Patient).where(Patient.id == task.patient_id, Patient.hospital_id == hospital_id)
        ).scalar_one_or_none()
        if not patient:
            raise NotFoundError("Patient")

        if not patient.whatsapp_opted_in:
            raise WorkflowTransitionError(
                "Patient has opted out of WhatsApp outreach. Use manual coordinator phone outreach instead."
            )

        hospital = self.db.get(Hospital, hospital_id)
        if not hospital:
            raise NotFoundError("Hospital")

        inferred_scenario = scenario_type or (
            "MISSED_APPOINTMENT"
            if task.task_type == "FOLLOW_UP_APPOINTMENT"
            else "FINANCIAL_BARRIER"
            if task.task_type == "DIAGNOSTIC_TEST"
            else "SYMPTOM_CHECKIN"
            if task.task_type == "SYMPTOM_CHECKIN"
            else "GENERAL_CARE_GAP"
        )

        conversation = self._get_or_create_conversation(patient)
        workflow = AgentWorkflow(
            hospital_id=hospital_id,
            patient_id=patient.id,
            care_task_id=task.id,
            conversation_id=conversation.id,
            scenario_type=inferred_scenario,
            current_state="DETECTED",
            attempt_count=1,
            integration_mode=self.provider.mode,
        )
        self.db.add(workflow)
        self.db.flush()

        # Log initial DETECTED execution
        self.db.add(
            WorkflowExecution(
                hospital_id=hospital_id,
                workflow_id=workflow.id,
                from_state=None,
                to_state="DETECTED",
                trigger_event="CARE_GAP_DETECTED",
                actor_type="USER" if actor_user_id else "SYSTEM",
                actor_id=str(actor_user_id) if actor_user_id else "scheduler",
                status="SUCCEEDED",
                summary=f"Detected unresolved care gap: {task.title} ({task.status}).",
                details={"task_type": task.task_type, "priority": task.priority},
                duration_ms=int((time.perf_counter() - started) * 1000),
            )
        )

        # Retrieve authorized context via typed tools
        tools = AgentToolRunner(self.db, hospital_id=hospital_id, workflow=workflow)
        ctx = tools.invoke(
            "get_patient_context",
            {"patient_id": str(patient.id)},
            idempotency_key=f"{workflow.id}:ctx",
        )
        plans = tools.invoke(
            "get_care_plan",
            {"patient_id": str(patient.id)},
            idempotency_key=f"{workflow.id}:plan",
        )
        pending = tools.invoke(
            "get_pending_tasks",
            {"patient_id": str(patient.id)},
            idempotency_key=f"{workflow.id}:tasks",
        )
        workflow.context_snapshot = {
            "patient_context": ctx,
            "care_plans": plans["care_plans"],
            "pending_tasks_count": len(pending["tasks"]),
        }

        # Compose empathetic, clear multilingual outreach message
        first_name = patient.full_name.split()[0]
        if inferred_scenario == "MISSED_APPOINTMENT":
            outreach = (
                f"Namaste {first_name}, this is JeevanSetu Care Coordination on behalf of {hospital.name}. "
                f"We noticed you missed your scheduled follow-up ({task.title}). "
                "We want to make sure your recovery stays on track. Could you share what prevented you from attending "
                "(e.g., timing conflict, transport, or anything else) so we can help coordinate a new slot?"
            )
        elif inferred_scenario == "FINANCIAL_BARRIER":
            outreach = (
                f"Namaste {first_name}, this is JeevanSetu Care Coordination from {hospital.name}. "
                f"Your post-discharge diagnostic order ({task.title}) is still pending. "
                "Are you facing any difficulty completing this test — such as cost, timing, or fasting instructions? "
                "Please reply and our team will help coordinate the right support."
            )
        else:
            outreach = (
                f"Namaste {first_name}, this is JeevanSetu Care Coordination from {hospital.name} checking in after your discharge. "
                f"Regarding your care task ({task.title}), how are you feeling today and are you facing any difficulties "
                "or symptoms we should know about?"
            )

        self._send_whatsapp(
            workflow=workflow,
            patient=patient,
            conversation=conversation,
            message_body=outreach,
            idempotency_key=f"{workflow.id}:outreach:1",
            custom_fields={"stage": "initial_outreach"},
        )

        task.status = "IN_PROGRESS"
        conversation.status = "AWAITING_PATIENT"
        self._transition(
            workflow,
            to_state="PATIENT_CONTACTED",
            trigger_event="INITIAL_OUTREACH_SENT",
            summary=f"Contacted {patient.full_name} via WhatsApp ({self.provider.mode}) regarding '{task.title}'.",
            details={"provider": self.provider.mode, "is_simulated": self.provider.is_simulated},
            duration_ms=int((time.perf_counter() - started) * 1000),
        )

        if idempotency_key:
            self.db.add(
                IdempotencyRecord(
                    hospital_id=hospital_id,
                    scope="workflow:start",
                    idempotency_key=idempotency_key,
                    response_payload={"workflow_id": str(workflow.id)},
                )
            )
        self.db.commit()
        self.db.refresh(workflow)
        return workflow

    # -----------------------------------------------------------------------
    # 2. Process Inbound Patient Reply (Webhook or Simulator)
    # -----------------------------------------------------------------------

    def process_patient_message(
        self,
        *,
        hospital_id: uuid.UUID,
        workflow_id: uuid.UUID,
        message_text: str,
        external_event_id: str | None = None,
        actor_type: str = "PATIENT",
    ) -> dict[str, Any]:
        started = time.perf_counter()
        if external_event_id:
            dup = self.db.execute(
                select(IdempotencyRecord).where(
                    IdempotencyRecord.hospital_id == hospital_id,
                    IdempotencyRecord.scope == "webhook:inbound",
                    IdempotencyRecord.idempotency_key == external_event_id,
                )
            ).scalar_one_or_none()
            if dup:
                return {**dup.response_payload, "idempotent_replay": True}

        workflow = self.db.execute(
            select(AgentWorkflow).where(
                AgentWorkflow.id == workflow_id,
                AgentWorkflow.hospital_id == hospital_id,
            )
        ).scalar_one_or_none()
        if not workflow:
            raise NotFoundError("Agent workflow")

        patient = self.db.get(Patient, workflow.patient_id)
        task = self.db.get(CareTask, workflow.care_task_id)
        hospital = self.db.get(Hospital, hospital_id)
        if not patient or not task or not hospital:
            raise NotFoundError("Workflow context")

        conversation = (
            self.db.get(PatientConversation, workflow.conversation_id)
            if workflow.conversation_id
            else self._get_or_create_conversation(patient)
        )
        workflow.conversation_id = conversation.id

        # Persist incoming patient message first
        inbound_msg = ConversationMessage(
            hospital_id=hospital_id,
            conversation_id=conversation.id,
            workflow_id=workflow.id,
            sender_type="PATIENT",
            body=message_text,
            external_message_id=external_event_id,
            delivery_status="RECEIVED",
            metadata_json={"actor_type": actor_type},
        )
        self.db.add(inbound_msg)
        conversation.last_message_at = datetime.now(timezone.utc)
        self.db.flush()

        # STEP 0: PATIENT CONSENT / OPT-OUT HANDLING (HONOR IMMEDIATELY)
        if _is_opt_out_message(message_text):
            patient.whatsapp_opted_in = False
            conversation.status = "OPTED_OUT"
            task.barrier_summary = "Patient opted out of automated WhatsApp messages."
            self._transition(
                workflow,
                to_state="CANCELLED",
                trigger_event="PATIENT_OPTED_OUT",
                summary="Patient requested WhatsApp opt-out. Automated outreach stopped immediately.",
                actor_type=actor_type,
                details={"whatsapp_opted_in": False},
                duration_ms=int((time.perf_counter() - started) * 1000),
            )
            record_audit_log(
                self.db,
                hospital_id=hospital_id,
                actor_type=actor_type,
                action="WHATSAPP_CONSENT_REVOKED",
                entity_type="Patient",
                entity_id=patient.id,
                outcome="SUCCESS",
                metadata={"workflow_id": str(workflow.id)},
            )
            create_notification(
                self.db,
                hospital_id=hospital_id,
                title=f"WhatsApp Opt-Out: {patient.full_name}",
                message="Automated WhatsApp messages halted. Use direct coordinator outreach if follow-up is needed.",
                severity="WARNING",
                link_url=f"/patients/{patient.id}",
            )
            opt_out_result = {
                "workflow_id": str(workflow.id),
                "current_state": workflow.current_state,
                "opted_out": True,
                "whatsapp_opted_in": False,
                "agent_reply": None,
                "is_simulated": self.provider.is_simulated,
            }
            if external_event_id:
                self.db.add(
                    IdempotencyRecord(
                        hospital_id=hospital_id,
                        scope="webhook:inbound",
                        idempotency_key=external_event_id,
                        response_payload=opt_out_result,
                    )
                )
            self.db.commit()
            return opt_out_result

        tools = AgentToolRunner(self.db, hospital_id=hospital_id, workflow=workflow)

        # STEP A: DETERMINISTIC CLINICAL SAFETY CHECK (ZERO DELAY, NEVER WAITS FOR AI)
        red_flags = (workflow.context_snapshot or {}).get("patient_context", {}).get("red_flag_symptoms", [])
        helpline = (hospital.workflow_policies or {}).get("emergency_helpline", "+91-80-4000-1080")
        safety = evaluate_clinical_safety(
            message_text,
            patient_red_flags=red_flags,
            hospital_helpline=helpline,
            language=patient.preferred_language,
        )

        if safety.triggered:
            return self._handle_urgent_symptom_escalation(
                workflow=workflow,
                patient=patient,
                task=task,
                conversation=conversation,
                tools=tools,
                safety_flags=safety.matched_flags,
                guidance_message=safety.urgent_guidance_message or "",
                external_event_id=external_event_id,
                started=started,
            )

        # STEP A.5: HARD STOP ON ROUTINE AUTOMATION WHILE ESCALATED TO HUMAN STAFF
        if workflow.current_state == "ESCALATED":
            create_notification(
                self.db,
                hospital_id=hospital_id,
                recipient_user_id=patient.assigned_coordinator_id,
                severity="WARNING",
                title=f"Follow-up on Escalated Case: {patient.full_name}",
                message=f"Patient sent a new message while case is escalated. Automated replies remain paused: {message_text[:140]}",
                link_url="/escalations",
            )
            record_audit_log(
                self.db,
                hospital_id=hospital_id,
                actor_type=actor_type,
                action="POST_ESCALATION_AUTOMATION_PAUSED",
                entity_type="AgentWorkflow",
                entity_id=workflow.id,
                outcome="SUCCESS",
                metadata={"state": workflow.current_state},
            )
            paused_result: dict[str, Any] = {
                "workflow_id": str(workflow.id),
                "current_state": workflow.current_state,
                "automation_paused": True,
                "human_handoff_active": True,
                "agent_reply": None,
                "summary": "Case is escalated to human staff; message recorded for clinician review with automated AI replies paused.",
                "is_simulated": self.provider.is_simulated,
            }
            if external_event_id:
                self.db.add(
                    IdempotencyRecord(
                        hospital_id=hospital_id,
                        scope="webhook:inbound",
                        idempotency_key=external_event_id,
                        response_payload=paused_result,
                    )
                )
            self.db.commit()
            return paused_result

        # STEP B: CLASSIFY BARRIER & ORCHESTRATE RESOLUTION
        offered_slots = (workflow.context_snapshot or {}).get("offered_slots", [])
        awaiting_slot = bool(offered_slots) and workflow.current_state in {"PATIENT_CONTACTED", "ACTION_PLANNED"}
        analysis = classify_patient_message(message_text, awaiting_slot_selection=awaiting_slot)

        if awaiting_slot and analysis.barrier_category == "CONFIRMATION":
            result = self._handle_slot_selection_and_booking(
                workflow=workflow,
                patient=patient,
                task=task,
                conversation=conversation,
                tools=tools,
                offered_slots=offered_slots,
                slot_index=analysis.selected_slot_index or 1,
                started=started,
            )
        elif analysis.barrier_category == "AVAILABILITY":
            result = self._handle_availability_barrier(
                workflow=workflow,
                patient=patient,
                task=task,
                conversation=conversation,
                tools=tools,
                preferred_tod=analysis.preferred_time_of_day,
                summary=analysis.summary,
                started=started,
            )
        elif analysis.barrier_category == "FINANCIAL":
            result = self._handle_financial_barrier(
                workflow=workflow,
                patient=patient,
                task=task,
                hospital=hospital,
                conversation=conversation,
                tools=tools,
                summary=analysis.summary,
                started=started,
            )
        else:
            result = self._handle_general_coordinator_handoff(
                workflow=workflow,
                patient=patient,
                task=task,
                conversation=conversation,
                tools=tools,
                barrier_category=analysis.barrier_category,
                summary=analysis.summary,
                started=started,
            )

        if external_event_id:
            self.db.add(
                IdempotencyRecord(
                    hospital_id=hospital_id,
                    scope="webhook:inbound",
                    idempotency_key=external_event_id,
                    response_payload=result,
                )
            )
        self.db.commit()
        return result

    # -----------------------------------------------------------------------
    # Scenario C: Urgent Clinical Symptom Escalation
    # -----------------------------------------------------------------------

    def _handle_urgent_symptom_escalation(
        self,
        *,
        workflow: AgentWorkflow,
        patient: Patient,
        task: CareTask,
        conversation: PatientConversation,
        tools: AgentToolRunner,
        safety_flags: list[str],
        guidance_message: str,
        external_event_id: str | None,
        started: float,
    ) -> dict[str, Any]:
        workflow.barrier_category = "SYMPTOM_ALERT"
        workflow.recommended_action = "Immediate clinician callback and emergency triage verification."
        task.barrier_category = "SYMPTOM_ALERT"
        task.barrier_summary = f"Red-flag symptoms detected: {', '.join(safety_flags)}"
        task.priority = "URGENT"
        task.status = "ESCALATED"
        patient.status = "ESCALATED"
        patient.risk_level = "CRITICAL"
        conversation.status = "ESCALATED"

        # Immediately send emergency guidance (never wait!)
        self._send_whatsapp(
            workflow=workflow,
            patient=patient,
            conversation=conversation,
            message_body=guidance_message,
            idempotency_key=f"{workflow.id}:urgent:{uuid.uuid4().hex[:8]}",
            custom_fields={"urgent_safety_trigger": True, "flags": safety_flags},
        )

        if workflow.current_state == "PATIENT_CONTACTED":
            self._transition(
                workflow,
                to_state="BARRIER_IDENTIFIED",
                trigger_event="RED_FLAG_SYMPTOM_DETECTED",
                summary=f"Clinical safety guardrail triggered ({', '.join(safety_flags)}). Immediate urgent-care guidance sent.",
                details={"matched_flags": safety_flags, "clinical_diagnosis_made": False},
            )

        esc = tools.invoke(
            "create_escalation",
            {
                "patient_id": str(patient.id),
                "care_task_id": str(task.id),
                "category": "CLINICAL_SYMPTOM_URGENT",
                "severity": "CRITICAL",
                "reason": f"Patient reported red-flag symptoms ({', '.join(safety_flags)}) during post-discharge check-in.",
                "conversation_summary": self._build_conversation_summary(conversation.id),
                "agent_actions_taken": [
                    "Evaluated deterministic clinical red-flag safety filter immediately",
                    "Sent urgent-care emergency guidance and 24/7 hospital helpline via WhatsApp",
                    "Preserved full conversation transcript without making any diagnosis or medication recommendation",
                ],
                "recommended_next_action": "Authorized clinician must immediately contact patient to assess symptoms and confirm emergency care access.",
                "proposed_action_payload": {"flags": safety_flags, "requires_clinician_acknowledgement": True},
            },
            idempotency_key=f"{workflow.id}:urgent_esc:{len(workflow.executions)}",
        )

        self._transition(
            workflow,
            to_state="ESCALATED",
            trigger_event="CLINICAL_TEAM_NOTIFIED",
            summary="Created CRITICAL clinical escalation and notified authorized clinical team.",
            details={"escalation_id": esc["escalation_id"], "flags": safety_flags},
            duration_ms=int((time.perf_counter() - started) * 1000),
        )

        result = {
            "workflow_id": str(workflow.id),
            "current_state": workflow.current_state,
            "barrier_category": "SYMPTOM_ALERT",
            "escalation_id": esc["escalation_id"],
            "urgent_safety_triggered": True,
            "agent_reply": guidance_message,
            "is_simulated": self.provider.is_simulated,
        }
        if external_event_id:
            self.db.add(
                IdempotencyRecord(
                    hospital_id=workflow.hospital_id,
                    scope="webhook:inbound",
                    idempotency_key=external_event_id,
                    response_payload=result,
                )
            )
        self.db.commit()
        return result

    # -----------------------------------------------------------------------
    # Scenario A: Missed Appointment -> Availability Barrier -> Slot Offer -> Approval -> Book
    # -----------------------------------------------------------------------

    def _handle_availability_barrier(
        self,
        *,
        workflow: AgentWorkflow,
        patient: Patient,
        task: CareTask,
        conversation: PatientConversation,
        tools: AgentToolRunner,
        preferred_tod: str | None,
        summary: str,
        started: float,
    ) -> dict[str, Any]:
        workflow.barrier_category = "AVAILABILITY"
        task.barrier_category = "AVAILABILITY"
        task.barrier_summary = summary

        self._transition(
            workflow,
            to_state="BARRIER_IDENTIFIED",
            trigger_event="PATIENT_REPLIED",
            summary=summary,
            details={"barrier_category": "AVAILABILITY", "preferred_time_of_day": preferred_tod},
        )

        dept = (
            (workflow.context_snapshot or {}).get("patient_context", {}).get("latest_department")
            or "Cardiology"
        )
        slot_input: dict[str, Any] = {"department": dept}
        if preferred_tod:
            slot_input["preferred_time_of_day"] = preferred_tod

        slots_out = tools.invoke(
            "get_available_appointments",
            slot_input,
            idempotency_key=f"{workflow.id}:slots:{preferred_tod or 'any'}",
        )
        slots = slots_out["slots"]

        ctx = dict(workflow.context_snapshot or {})
        ctx["offered_slots"] = slots
        workflow.context_snapshot = ctx
        workflow.recommended_action = f"Reschedule {dept} follow-up using patient-selected slot."

        self._transition(
            workflow,
            to_state="ACTION_PLANNED",
            trigger_event="SLOTS_RETRIEVED",
            summary=f"Retrieved {len(slots)} available {dept} follow-up slots and prepared reschedule options.",
            details={"slot_count": len(slots), "department": dept},
        )

        options_text = "\n".join(
            f"Option {s['slot_index']}: {s['display_label']} with {s['clinician_name']} ({s['location']})"
            for s in slots
        )
        reply = (
            "Thank you for letting us know — we completely understand. "
            f"Here are the next available {dept} follow-up slots:\n\n"
            f"{options_text}\n\n"
            "Please reply with Option 1, Option 2, or Option 3, and I will submit your reschedule request right away."
        )
        self._send_whatsapp(
            workflow=workflow,
            patient=patient,
            conversation=conversation,
            message_body=reply,
            idempotency_key=f"{workflow.id}:offer_slots:{len(workflow.executions)}",
        )
        self._transition(
            workflow,
            to_state="PATIENT_CONTACTED",
            trigger_event="SLOTS_OFFERED_TO_PATIENT",
            summary="Sent available reschedule slots to patient via WhatsApp; awaiting slot confirmation.",
            duration_ms=int((time.perf_counter() - started) * 1000),
        )
        return {
            "workflow_id": str(workflow.id),
            "current_state": workflow.current_state,
            "barrier_category": "AVAILABILITY",
            "offered_slots": slots,
            "agent_reply": reply,
            "is_simulated": self.provider.is_simulated,
        }

    def _handle_slot_selection_and_booking(
        self,
        *,
        workflow: AgentWorkflow,
        patient: Patient,
        task: CareTask,
        conversation: PatientConversation,
        tools: AgentToolRunner,
        offered_slots: list[dict[str, Any]],
        slot_index: int,
        started: float,
    ) -> dict[str, Any]:
        chosen = next((s for s in offered_slots if s["slot_index"] == slot_index), offered_slots[0])

        if workflow.current_state == "PATIENT_CONTACTED":
            self._transition(
                workflow,
                to_state="BARRIER_IDENTIFIED",
                trigger_event="PATIENT_SELECTED_SLOT",
                summary=f"Patient confirmed Option {chosen['slot_index']} ({chosen['display_label']}).",
            )
            self._transition(
                workflow,
                to_state="ACTION_PLANNED",
                trigger_event="RESCHEDULE_ACTION_PLANNED",
                summary=f"Planned appointment reschedule with {chosen['clinician_name']}.",
            )

        booking = tools.invoke(
            "request_appointment_booking",
            {
                "patient_id": str(patient.id),
                "care_task_id": str(task.id),
                "department": chosen["department"],
                "clinician_name": chosen["clinician_name"],
                "location": chosen["location"],
                "scheduled_at": chosen["scheduled_at"],
                "notes": f"Patient selected Option {chosen['slot_index']} via WhatsApp.",
            },
            idempotency_key=f"{workflow.id}:book:{chosen['slot_index']}",
        )

        if booking["requires_human_approval"]:
            esc = tools.invoke(
                "create_escalation",
                {
                    "patient_id": str(patient.id),
                    "care_task_id": str(task.id),
                    "category": "APPOINTMENT_APPROVAL",
                    "severity": "MEDIUM",
                    "reason": f"Patient selected reschedule slot ({chosen['display_label']}); hospital policy requires coordinator approval before confirming.",
                    "conversation_summary": self._build_conversation_summary(conversation.id),
                    "agent_actions_taken": [
                        "Contacted patient after missed follow-up appointment",
                        "Identified availability barrier and fetched verified OPD slots",
                        f"Created pending appointment reservation ({booking['appointment_id']}) for {chosen['display_label']}",
                    ],
                    "recommended_next_action": f"Approve appointment reschedule for {chosen['display_label']} with {chosen['clinician_name']}.",
                    "proposed_action_payload": {
                        "action": "CONFIRM_APPOINTMENT",
                        "appointment_id": booking["appointment_id"],
                        "slot": chosen,
                    },
                },
                idempotency_key=f"{workflow.id}:esc_appt:{booking['appointment_id']}",
            )
            workflow.pending_action_payload = {
                "appointment_id": booking["appointment_id"],
                "escalation_id": esc["escalation_id"],
                "slot": chosen,
            }
            reply = (
                f"Got it — I have reserved Option {chosen['slot_index']} ({chosen['display_label']} with {chosen['clinician_name']}) "
                "and sent it to our care coordinator for quick confirmation. "
                "You will receive a confirmation message here as soon as it is approved."
            )
            self._send_whatsapp(
                workflow=workflow,
                patient=patient,
                conversation=conversation,
                message_body=reply,
                idempotency_key=f"{workflow.id}:pending_approval:{booking['appointment_id']}",
            )
            self._transition(
                workflow,
                to_state="ACTION_PENDING_APPROVAL",
                trigger_event="AWAITING_COORDINATOR_APPROVAL",
                summary=f"Appointment request submitted for coordinator approval ({chosen['display_label']}).",
                details={"appointment_id": booking["appointment_id"], "escalation_id": esc["escalation_id"]},
                duration_ms=int((time.perf_counter() - started) * 1000),
            )
            return {
                "workflow_id": str(workflow.id),
                "current_state": workflow.current_state,
                "appointment_id": booking["appointment_id"],
                "escalation_id": esc["escalation_id"],
                "agent_reply": reply,
                "is_simulated": self.provider.is_simulated,
            }

        # Direct booking when hospital policy does not require approval
        self._transition(
            workflow,
            to_state="ACTION_EXECUTED",
            trigger_event="APPOINTMENT_CONFIRMED",
            summary=f"Booked alternative appointment for {chosen['display_label']}.",
        )
        reply = (
            f"Your follow-up appointment is confirmed for {chosen['display_label']} with "
            f"{chosen['clinician_name']} at {chosen['location']}. Please carry your discharge summary."
        )
        self._send_whatsapp(
            workflow=workflow,
            patient=patient,
            conversation=conversation,
            message_body=reply,
            idempotency_key=f"{workflow.id}:direct_confirm:{booking['appointment_id']}",
        )
        self._transition(
            workflow,
            to_state="VERIFICATION_PENDING",
            trigger_event="CONFIRMATION_SENT",
            summary="Sent appointment confirmation via WhatsApp.",
        )
        task.status = "RESOLVED"
        task.resolution_notes = f"Rescheduled to {chosen['display_label']} ({chosen['clinician_name']})."
        task.resolved_at = datetime.now(timezone.utc)
        self._transition(
            workflow,
            to_state="RESOLVED",
            trigger_event="CARE_GAP_CLOSED",
            summary="Missed follow-up appointment care gap resolved.",
            duration_ms=int((time.perf_counter() - started) * 1000),
        )
        return {
            "workflow_id": str(workflow.id),
            "current_state": workflow.current_state,
            "appointment_id": booking["appointment_id"],
            "agent_reply": reply,
            "is_simulated": self.provider.is_simulated,
        }

    # -----------------------------------------------------------------------
    # Scenario B: Financial Barrier -> Verified Programs Only -> Support Request + Escalation + Follow-up
    # -----------------------------------------------------------------------

    def _handle_financial_barrier(
        self,
        *,
        workflow: AgentWorkflow,
        patient: Patient,
        task: CareTask,
        hospital: Hospital,
        conversation: PatientConversation,
        tools: AgentToolRunner,
        summary: str,
        started: float,
    ) -> dict[str, Any]:
        workflow.barrier_category = "FINANCIAL"
        task.barrier_category = "FINANCIAL"
        task.barrier_summary = summary

        self._transition(
            workflow,
            to_state="BARRIER_IDENTIFIED",
            trigger_event="PATIENT_REPLIED",
            summary=summary,
            details={"barrier_category": "FINANCIAL"},
        )

        # Retrieve ONLY hospital-approved assistance options — NEVER invent programs!
        approved_programs = (hospital.workflow_policies or {}).get("approved_assistance_programs", [])
        primary_program = approved_programs[0] if approved_programs else None

        support_out = tools.invoke(
            "create_support_request",
            {
                "patient_id": str(patient.id),
                "care_task_id": str(task.id),
                "category": "FINANCIAL_ASSISTANCE",
                "program_code": primary_program["code"] if primary_program else None,
                "summary": f"Patient reported financial barrier for '{task.title}'. Requested review of hospital assistance options.",
                "details": {
                    "eligible_programs_to_review": [p.get("name") for p in approved_programs],
                    "patient_not_promised_approval": True,
                },
            },
            idempotency_key=f"{workflow.id}:support_fin",
        )
        diag_out = tools.invoke(
            "request_diagnostic_coordination",
            {
                "patient_id": str(patient.id),
                "care_task_id": str(task.id),
                "coordination_notes": "Flagged for billing/financial assistance review prior to diagnostic scheduling.",
            },
            idempotency_key=f"{workflow.id}:diag_coord",
        )
        follow_up_out = tools.invoke(
            "schedule_follow_up",
            {
                "care_task_id": str(task.id),
                "follow_up_in_hours": 24,
                "reason": "Follow up on diagnostic financial assistance review and test completion.",
            },
            idempotency_key=f"{workflow.id}:followup_fin",
        )

        program_names = [p["name"] for p in approved_programs if isinstance(p, dict) and p.get("name")]
        workflow.recommended_action = (
            f"Review financial assistance eligibility ({', '.join(program_names) or 'Billing Desk Review'}) "
            f"and coordinate diagnostic completion for '{task.title}'."
        )

        self._transition(
            workflow,
            to_state="ACTION_PLANNED",
            trigger_event="FINANCIAL_SUPPORT_WORKFLOW_PLANNED",
            summary="Created financial support request, flagged diagnostic order, and scheduled 24h follow-up.",
            details={"support_request_id": support_out["support_request_id"], "programs": program_names},
        )

        esc = tools.invoke(
            "create_escalation",
            {
                "patient_id": str(patient.id),
                "care_task_id": str(task.id),
                "category": "FINANCIAL_BARRIER",
                "severity": "HIGH",
                "reason": f"Patient cannot afford prescribed diagnostic test ({task.title}). Financial support review required.",
                "conversation_summary": self._build_conversation_summary(conversation.id),
                "agent_actions_taken": [
                    "Identified financial barrier from patient WhatsApp response",
                    "Checked hospital-approved assistance options without making unauthorized guarantees",
                    f"Created support request ({support_out['support_request_id']}) and flagged diagnostic order",
                    f"Scheduled automatic follow-up for {follow_up_out['next_follow_up_at']}",
                ],
                "recommended_next_action": "Verify eligibility for Hospital Diagnostic Subsidy / Scheme verification and approve diagnostic coordination.",
                "proposed_action_payload": {
                    "action": "APPROVE_FINANCIAL_ASSISTANCE",
                    "support_request_id": support_out["support_request_id"],
                    "diagnostic_order_id": diag_out["diagnostic_order_id"],
                    "program_code": primary_program["code"] if primary_program else None,
                },
            },
            idempotency_key=f"{workflow.id}:esc_fin",
        )

        workflow.pending_action_payload = {
            "support_request_id": support_out["support_request_id"],
            "escalation_id": esc["escalation_id"],
            "diagnostic_order_id": diag_out["diagnostic_order_id"],
        }
        task.status = "ESCALATED"

        if program_names:
            options_str = ", ".join(program_names)
            reply = (
                "Thank you for sharing this openly with us. Please don't worry — our hospital has care coordination "
                f"options that can be explored (such as {options_str}), subject to eligibility review. "
                "I have created a financial assistance support request and connected your case to a care coordinator "
                "who will reach out shortly to review your options and help schedule your test. "
                "We will also follow up with you within 24 hours."
            )
        else:
            reply = (
                "Thank you for sharing this with us. I have logged a financial assistance inquiry and escalated your case "
                "to a hospital care coordinator who can explore available billing support options with you directly."
            )

        self._send_whatsapp(
            workflow=workflow,
            patient=patient,
            conversation=conversation,
            message_body=reply,
            idempotency_key=f"{workflow.id}:reply_fin",
        )
        self._transition(
            workflow,
            to_state="ACTION_PENDING_APPROVAL",
            trigger_event="FINANCIAL_ASSISTANCE_PENDING_COORDINATOR",
            summary="Financial assistance request submitted and escalated to care coordinator for approval.",
            details={"escalation_id": esc["escalation_id"], "support_request_id": support_out["support_request_id"]},
            duration_ms=int((time.perf_counter() - started) * 1000),
        )
        return {
            "workflow_id": str(workflow.id),
            "current_state": workflow.current_state,
            "barrier_category": "FINANCIAL",
            "support_request_id": support_out["support_request_id"],
            "escalation_id": esc["escalation_id"],
            "agent_reply": reply,
            "is_simulated": self.provider.is_simulated,
        }

    # -----------------------------------------------------------------------
    # General / Transport / Understanding / Human Request Handoff
    # -----------------------------------------------------------------------

    def _handle_general_coordinator_handoff(
        self,
        *,
        workflow: AgentWorkflow,
        patient: Patient,
        task: CareTask,
        conversation: PatientConversation,
        tools: AgentToolRunner,
        barrier_category: str,
        summary: str,
        started: float,
    ) -> dict[str, Any]:
        workflow.barrier_category = barrier_category
        task.barrier_category = barrier_category
        task.barrier_summary = summary
        task.status = "ESCALATED"

        if workflow.current_state == "PATIENT_CONTACTED":
            self._transition(
                workflow,
                to_state="BARRIER_IDENTIFIED",
                trigger_event="PATIENT_REPLIED",
                summary=summary,
                details={"barrier_category": barrier_category},
            )

        esc = tools.invoke(
            "create_escalation",
            {
                "patient_id": str(patient.id),
                "care_task_id": str(task.id),
                "category": "POLICY_EXCEPTION" if barrier_category != "OTHER" else "UNRESPONSIVE_PATIENT",
                "severity": "MEDIUM",
                "reason": summary,
                "conversation_summary": self._build_conversation_summary(conversation.id),
                "agent_actions_taken": [
                    "Contacted patient via WhatsApp",
                    f"Classified response as {barrier_category} requiring personalized human coordination",
                ],
                "recommended_next_action": "Review conversation context and contact patient directly.",
            },
            idempotency_key=f"{workflow.id}:esc_gen:{len(workflow.executions)}",
        )
        reply = (
            "Thank you for letting us know. I have shared your message with our hospital care coordinator "
            "so they can assist you personally shortly."
        )
        self._send_whatsapp(
            workflow=workflow,
            patient=patient,
            conversation=conversation,
            message_body=reply,
            idempotency_key=f"{workflow.id}:reply_gen:{len(workflow.executions)}",
        )
        self._transition(
            workflow,
            to_state="ESCALATED",
            trigger_event="COORDINATOR_HANDOFF",
            summary="Escalated case to care coordinator for human follow-up.",
            details={"escalation_id": esc["escalation_id"]},
            duration_ms=int((time.perf_counter() - started) * 1000),
        )
        return {
            "workflow_id": str(workflow.id),
            "current_state": workflow.current_state,
            "barrier_category": barrier_category,
            "escalation_id": esc["escalation_id"],
            "agent_reply": reply,
            "is_simulated": self.provider.is_simulated,
        }

    # -----------------------------------------------------------------------
    # 3. Human-in-the-Loop Escalation Decision (Approve / Reject / Acknowledge / Resolve)
    # -----------------------------------------------------------------------

    def handle_escalation_decision(
        self,
        *,
        escalation: Escalation,
        decision: str,
        actor: User,
        notes: str = "",
    ) -> Escalation:
        now = datetime.now(timezone.utc)
        escalation.decided_by_user_id = actor.id
        escalation.decision_notes = notes or escalation.decision_notes

        workflow = self.db.get(AgentWorkflow, escalation.workflow_id) if escalation.workflow_id else None
        patient = self.db.get(Patient, escalation.patient_id)
        task = self.db.get(CareTask, escalation.care_task_id) if escalation.care_task_id else None
        conversation = (
            self.db.get(PatientConversation, workflow.conversation_id)
            if workflow and workflow.conversation_id
            else (self._get_or_create_conversation(patient) if patient else None)
        )

        if decision == "ACKNOWLEDGE":
            escalation.status = "ACKNOWLEDGED"
            escalation.acknowledged_at = now
            if workflow:
                self.db.add(
                    WorkflowExecution(
                        hospital_id=escalation.hospital_id,
                        workflow_id=workflow.id,
                        from_state=workflow.current_state,
                        to_state=workflow.current_state,
                        trigger_event="CLINICIAN_ACKNOWLEDGED",
                        actor_type="COORDINATOR",
                        actor_id=str(actor.id),
                        status="SUCCEEDED",
                        summary=f"Urgent escalation acknowledged by {actor.full_name}. Notes: {notes or 'Clinical callback initiated.'}",
                        details={"escalation_id": str(escalation.id)},
                    )
                )

        elif decision == "APPROVE":
            escalation.status = "APPROVED"
            escalation.acknowledged_at = escalation.acknowledged_at or now
            escalation.resolved_at = now
            payload = escalation.proposed_action_payload or {}

            if workflow and patient and conversation:
                action_kind = payload.get("action")
                if action_kind == "CONFIRM_APPOINTMENT" and payload.get("appointment_id"):
                    appt = self.db.get(Appointment, uuid.UUID(payload["appointment_id"]))
                    if appt:
                        appt.status = "CONFIRMED"
                    slot = payload.get("slot", {})
                    self._transition(
                        workflow,
                        to_state="ACTION_EXECUTED",
                        trigger_event="COORDINATOR_APPROVED_RESCHEDULE",
                        actor_type="COORDINATOR",
                        actor_id=str(actor.id),
                        summary=f"{actor.full_name} approved reschedule for {slot.get('display_label', 'requested slot')}.",
                    )
                    confirm_msg = (
                        f"Good news, {patient.full_name.split()[0]}! Your rescheduled appointment has been confirmed for "
                        f"{slot.get('display_label', 'your selected time')} with {slot.get('clinician_name', 'your clinician')} "
                        f"at {slot.get('location', 'OPD')}. Please bring your discharge summary."
                    )
                    self._send_whatsapp(
                        workflow=workflow,
                        patient=patient,
                        conversation=conversation,
                        message_body=confirm_msg,
                        sender_type="AGENT",
                        idempotency_key=f"{workflow.id}:approved_appt:{escalation.id}",
                    )
                    self._transition(
                        workflow,
                        to_state="VERIFICATION_PENDING",
                        trigger_event="CONFIRMATION_DISPATCHED",
                        summary="Sent approved appointment confirmation to patient via WhatsApp.",
                    )
                    if task:
                        task.status = "RESOLVED"
                        task.resolution_notes = f"Rescheduled & approved by {actor.full_name}. {notes}".strip()
                        task.resolved_at = now
                    patient.status = "ACTIVE"
                    conversation.status = "CLOSED"
                    self._transition(
                        workflow,
                        to_state="RESOLVED",
                        trigger_event="CARE_GAP_RESOLVED",
                        actor_type="COORDINATOR",
                        actor_id=str(actor.id),
                        summary="Missed appointment care gap resolved after coordinator approval.",
                    )

                elif action_kind == "APPROVE_FINANCIAL_ASSISTANCE":
                    if payload.get("support_request_id"):
                        sr = self.db.get(SupportRequest, uuid.UUID(payload["support_request_id"]))
                        if sr:
                            sr.status = "APPROVED"
                    if payload.get("diagnostic_order_id"):
                        do = self.db.get(DiagnosticOrder, uuid.UUID(payload["diagnostic_order_id"]))
                        if do:
                            do.status = "SCHEDULED"
                    self._transition(
                        workflow,
                        to_state="ACTION_EXECUTED",
                        trigger_event="COORDINATOR_APPROVED_FINANCIAL_SUPPORT",
                        actor_type="COORDINATOR",
                        actor_id=str(actor.id),
                        summary=f"{actor.full_name} approved financial assistance coordination.",
                    )
                    confirm_msg = (
                        f"Update from {actor.hospital.name if actor.hospital else 'Hospital'} Care Coordination: "
                        "Your financial assistance request has been reviewed and approved by our coordinator. "
                        f"{notes or 'Please visit the Central Diagnostics Desk with your discharge sheet to complete your test.'}"
                    )
                    self._send_whatsapp(
                        workflow=workflow,
                        patient=patient,
                        conversation=conversation,
                        message_body=confirm_msg,
                        sender_type="AGENT",
                        idempotency_key=f"{workflow.id}:approved_fin:{escalation.id}",
                    )
                    self._transition(
                        workflow,
                        to_state="VERIFICATION_PENDING",
                        trigger_event="ASSISTANCE_UPDATE_SENT",
                        summary="Notified patient of approved financial assistance & diagnostic coordination.",
                    )
                    if task:
                        task.status = "RESOLVED"
                        task.resolution_notes = f"Financial assistance coordinated by {actor.full_name}. {notes}".strip()
                        task.resolved_at = now
                    self._transition(
                        workflow,
                        to_state="RESOLVED",
                        trigger_event="FINANCIAL_BARRIER_RESOLVED",
                        actor_type="COORDINATOR",
                        actor_id=str(actor.id),
                        summary="Financial barrier addressed and diagnostic task resolved.",
                    )
                else:
                    if workflow.current_state in {"ACTION_PENDING_APPROVAL", "ESCALATED"}:
                        self._transition(
                            workflow,
                            to_state="RESOLVED",
                            trigger_event="COORDINATOR_APPROVED",
                            actor_type="COORDINATOR",
                            actor_id=str(actor.id),
                            summary=f"Escalation approved by {actor.full_name}.",
                        )
                    if task:
                        task.status = "RESOLVED"
                        task.resolved_at = now

        elif decision == "REJECT":
            escalation.status = "REJECTED"
            escalation.resolved_at = now
            if workflow and workflow.current_state not in {"RESOLVED", "CANCELLED"}:
                self._transition(
                    workflow,
                    to_state="CANCELLED",
                    trigger_event="COORDINATOR_REJECTED",
                    actor_type="COORDINATOR",
                    actor_id=str(actor.id),
                    summary=f"Action rejected by {actor.full_name}. Reason: {notes or 'Coordinator declined proposed action.'}",
                )
            if workflow and workflow.pending_action_payload and workflow.pending_action_payload.get("appointment_id"):
                appt = self.db.get(Appointment, uuid.UUID(workflow.pending_action_payload["appointment_id"]))
                if appt:
                    appt.status = "CANCELLED"

        elif decision == "RESOLVE":
            escalation.status = "RESOLVED"
            escalation.acknowledged_at = escalation.acknowledged_at or now
            escalation.resolved_at = now
            if workflow and workflow.current_state not in {"RESOLVED", "CANCELLED"}:
                self._transition(
                    workflow,
                    to_state="RESOLVED",
                    trigger_event="COORDINATOR_RESOLVED_ESCALATION",
                    actor_type="COORDINATOR",
                    actor_id=str(actor.id),
                    summary=f"Case resolved by {actor.full_name}. {notes}".strip(),
                )
            if task and task.status != "RESOLVED":
                task.status = "RESOLVED"
                task.resolution_notes = notes or f"Resolved by {actor.full_name}."
                task.resolved_at = now
            if patient and patient.status == "ESCALATED":
                patient.status = "ACTIVE"

        record_audit_log(
            self.db,
            hospital_id=escalation.hospital_id,
            actor_user_id=actor.id,
            actor_type="USER",
            action=f"ESCALATION_{decision}",
            entity_type="Escalation",
            entity_id=escalation.id,
            metadata={"notes": notes, "category": escalation.category},
        )
        create_notification(
            self.db,
            hospital_id=escalation.hospital_id,
            severity="INFO",
            title=f"Escalation {decision.title()}",
            message=f"{actor.full_name} marked escalation ({escalation.category}) as {escalation.status}.",
            link_url="/escalations",
        )
        self.db.commit()
        self.db.refresh(escalation)
        return escalation
