"""Agentic orchestration models: Conversations, Workflows, Executions, ToolInvocations."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Index, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class PatientConversation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "patient_conversations"
    __table_args__ = (
        Index("ix_conversations_hospital_patient", "hospital_id", "patient_id"),
        Index("ix_conversations_external_thread", "external_thread_id"),
    )

    hospital_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("hospitals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    patient_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("patients.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    channel: Mapped[str] = mapped_column(String(32), nullable=False, default="whatsapp")
    provider: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="local_simulator",  # kipps_live | local_simulator
    )
    is_simulated: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    external_thread_id: Mapped[str | None] = mapped_column(String(160), nullable=True)
    language: Mapped[str] = mapped_column(String(16), nullable=False, default="en")
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="OPEN",  # OPEN, AWAITING_PATIENT, ESCALATED, CLOSED
    )
    last_message_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    messages: Mapped[list["ConversationMessage"]] = relationship(
        "ConversationMessage",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="ConversationMessage.created_at",
    )


class ConversationMessage(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "conversation_messages"
    __table_args__ = (
        Index("ix_conv_messages_conversation", "conversation_id", "created_at"),
    )

    hospital_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("hospitals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    conversation_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("patient_conversations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    workflow_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("agent_workflows.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    sender_type: Mapped[str] = mapped_column(
        String(24),
        nullable=False,  # AGENT, PATIENT, COORDINATOR, SYSTEM
    )
    body: Mapped[str] = mapped_column(Text, nullable=False)
    external_message_id: Mapped[str | None] = mapped_column(String(160), nullable=True, index=True)
    delivery_status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="SENT",  # QUEUED, SENT, DELIVERED, RECEIVED, FAILED, SIMULATED
    )
    metadata_json: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)

    conversation: Mapped["PatientConversation"] = relationship(
        "PatientConversation", back_populates="messages"
    )


class AgentWorkflow(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Persistent stateful care-gap resolution workflow."""

    __tablename__ = "agent_workflows"
    __table_args__ = (
        Index("ix_workflows_hospital_state", "hospital_id", "current_state"),
        Index("ix_workflows_patient_task", "patient_id", "care_task_id"),
    )

    hospital_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("hospitals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    patient_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("patients.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    care_task_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("care_tasks.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    conversation_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("patient_conversations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    scenario_type: Mapped[str] = mapped_column(
        String(48),
        nullable=False,
        default="GENERAL_CARE_GAP",  # MISSED_APPOINTMENT, FINANCIAL_BARRIER, SYMPTOM_CHECKIN, GENERAL_CARE_GAP
    )
    current_state: Mapped[str] = mapped_column(
        String(36),
        nullable=False,
        default="DETECTED",
        # DETECTED -> PATIENT_CONTACTED -> BARRIER_IDENTIFIED -> ACTION_PLANNED
        # -> ACTION_PENDING_APPROVAL -> ACTION_EXECUTED -> VERIFICATION_PENDING -> RESOLVED
        # Alternative: ESCALATED, FAILED, CANCELLED
    )
    barrier_category: Mapped[str | None] = mapped_column(String(48), nullable=True)
    recommended_action: Mapped[str | None] = mapped_column(Text, nullable=True)
    pending_action_payload: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    context_snapshot: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    attempt_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    next_follow_up_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_error: Mapped[str | None] = mapped_column(Text, nullable=True)
    integration_mode: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="local_simulator",
    )

    executions: Mapped[list["WorkflowExecution"]] = relationship(
        "WorkflowExecution",
        back_populates="workflow",
        cascade="all, delete-orphan",
        order_by="WorkflowExecution.created_at",
    )
    tool_invocations: Mapped[list["ToolInvocation"]] = relationship(
        "ToolInvocation",
        back_populates="workflow",
        cascade="all, delete-orphan",
        order_by="ToolInvocation.created_at",
    )


class WorkflowExecution(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Immutable log of every workflow state transition and execution step."""

    __tablename__ = "workflow_executions"
    __table_args__ = (Index("ix_wf_exec_workflow_created", "workflow_id", "created_at"),)

    hospital_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("hospitals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    workflow_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("agent_workflows.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    from_state: Mapped[str | None] = mapped_column(String(36), nullable=True)
    to_state: Mapped[str] = mapped_column(String(36), nullable=False)
    trigger_event: Mapped[str] = mapped_column(String(80), nullable=False)
    actor_type: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="AGENT",  # AGENT, COORDINATOR, SYSTEM, PATIENT, WEBHOOK
    )
    actor_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    status: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="SUCCEEDED",  # SUCCEEDED, FAILED, RETRYING
    )
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    details: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    duration_ms: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    workflow: Mapped["AgentWorkflow"] = relationship("AgentWorkflow", back_populates="executions")


class ToolInvocation(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Auditable record of every typed agent tool invocation."""

    __tablename__ = "tool_invocations"
    __table_args__ = (Index("ix_tool_inv_workflow_created", "workflow_id", "created_at"),)

    hospital_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("hospitals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    workflow_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("agent_workflows.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    tool_name: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    idempotency_key: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    input_payload: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    output_payload: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="SUCCEEDED",  # SUCCEEDED, DENIED, FAILED, PENDING_APPROVAL
    )
    authorization_checked: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    duration_ms: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    workflow: Mapped["AgentWorkflow"] = relationship("AgentWorkflow", back_populates="tool_invocations")
