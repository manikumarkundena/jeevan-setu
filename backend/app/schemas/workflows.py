"""Agentic workflow, conversation, escalation, Kipps integration, and settings schemas."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ConversationMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    sender_type: str
    body: str
    external_message_id: str | None
    delivery_status: str
    metadata_json: dict[str, Any]
    created_at: datetime


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    patient_id: uuid.UUID
    channel: str
    provider: str
    is_simulated: bool
    external_thread_id: str | None
    language: str
    status: str
    last_message_at: datetime | None
    messages: list[ConversationMessageOut] = Field(default_factory=list)


class WorkflowExecutionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workflow_id: uuid.UUID
    from_state: str | None
    to_state: str
    trigger_event: str
    actor_type: str
    actor_id: str | None
    status: str
    summary: str
    details: dict[str, Any]
    duration_ms: int
    created_at: datetime


class ToolInvocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workflow_id: uuid.UUID
    tool_name: str
    idempotency_key: str | None
    input_payload: dict[str, Any]
    output_payload: dict[str, Any]
    status: str
    authorization_checked: bool
    error_message: str | None
    duration_ms: int
    created_at: datetime


class WorkflowOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    patient_id: uuid.UUID
    patient_name: str | None = None
    patient_mrn: str | None = None
    care_task_id: uuid.UUID
    care_task_title: str | None = None
    conversation_id: uuid.UUID | None
    scenario_type: str
    current_state: str
    barrier_category: str | None
    recommended_action: str | None
    pending_action_payload: dict[str, Any] | None
    attempt_count: int
    next_follow_up_at: datetime | None
    completed_at: datetime | None
    last_error: str | None
    integration_mode: str
    created_at: datetime
    updated_at: datetime
    executions: list[WorkflowExecutionOut] = Field(default_factory=list)
    tool_invocations: list[ToolInvocationOut] = Field(default_factory=list)


class TriggerWorkflowRequest(BaseModel):
    care_task_id: uuid.UUID
    scenario_type: str | None = Field(
        default=None,
        pattern="^(MISSED_APPOINTMENT|FINANCIAL_BARRIER|SYMPTOM_CHECKIN|GENERAL_CARE_GAP)$",
    )
    idempotency_key: str | None = Field(default=None, max_length=120)


class PatientReplyRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    channel: str = Field(default="whatsapp", max_length=32)
    external_event_id: str | None = Field(default=None, max_length=120)


class EscalationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    patient_id: uuid.UUID
    patient_name: str | None = None
    patient_mrn: str | None = None
    patient_phone: str | None = None
    care_task_id: uuid.UUID | None
    care_task_title: str | None = None
    workflow_id: uuid.UUID | None
    workflow_state: str | None = None
    assigned_to_user_id: uuid.UUID | None
    assigned_to_name: str | None = None
    decided_by_user_id: uuid.UUID | None
    decided_by_name: str | None = None
    category: str
    severity: str
    status: str
    reason: str
    conversation_summary: str
    agent_actions_taken: list[str]
    recommended_next_action: str
    proposed_action_payload: dict[str, Any] | None
    decision_notes: str | None
    acknowledged_at: datetime | None
    resolved_at: datetime | None
    created_at: datetime
    updated_at: datetime


class EscalationDecisionRequest(BaseModel):
    decision: str = Field(pattern="^(APPROVE|REJECT|ACKNOWLEDGE|RESOLVE)$")
    notes: str = Field(default="", max_length=2000)
    assign_to_user_id: uuid.UUID | None = None


class EscalationAssignRequest(BaseModel):
    assigned_to_user_id: uuid.UUID


class KippsInboundWebhookPayload(BaseModel):
    event_id: str = Field(min_length=2, max_length=160)
    event_type: str = Field(default="message.received", max_length=64)
    phone: str | None = Field(default=None, min_length=6, max_length=32)
    message_text: str | None = Field(default=None, max_length=4000)
    external_message_id: str | None = Field(default=None, max_length=160)
    external_thread_id: str | None = Field(default=None, max_length=160)
    delivery_status: str | None = Field(default=None, max_length=32)
    error_reason: str | None = Field(default=None, max_length=500)
    workflow_id: uuid.UUID | None = None
    language: str | None = Field(default=None, max_length=16)
    metadata: dict[str, Any] = Field(default_factory=dict)


class SimulatorInboundRequest(BaseModel):
    workflow_id: uuid.UUID
    message_text: str = Field(min_length=1, max_length=2000)
    event_id: str | None = Field(default=None, max_length=120)


class HospitalSettingsUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    city: str | None = Field(default=None, max_length=120)
    state: str | None = Field(default=None, max_length=120)
    contact_email: str | None = Field(default=None, max_length=255)
    contact_phone: str | None = Field(default=None, max_length=32)
    workflow_policies: dict[str, Any] | None = None
    notification_preferences: dict[str, Any] | None = None
    integration_config: dict[str, Any] | None = None


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    actor_user_id: uuid.UUID | None
    actor_name: str | None = None
    actor_type: str
    action: str
    entity_type: str
    entity_id: str
    outcome: str
    metadata_json: dict[str, Any]
    created_at: datetime
