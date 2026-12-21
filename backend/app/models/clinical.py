"""Clinical operations models: Appointments, DiagnosticOrders, and SupportRequests."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import JSON, DateTime, ForeignKey, Index, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Appointment(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "appointments"
    __table_args__ = (
        Index("ix_appointments_hospital_time", "hospital_id", "scheduled_at"),
        Index("ix_appointments_patient_status", "patient_id", "status"),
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
    care_task_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("care_tasks.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    department: Mapped[str] = mapped_column(String(120), nullable=False)
    clinician_name: Mapped[str] = mapped_column(String(160), nullable=False)
    location: Mapped[str] = mapped_column(String(160), nullable=False, default="OPD Wing B")
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=20)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="SCHEDULED",  # SCHEDULED, CONFIRMED, MISSED, RESCHEDULED, COMPLETED, CANCELLED, PENDING_APPROVAL
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)


class DiagnosticOrder(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "diagnostic_orders"
    __table_args__ = (Index("ix_diagnostics_hospital_status", "hospital_id", "status"),)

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
    care_task_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("care_tasks.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    test_name: Mapped[str] = mapped_column(String(200), nullable=False)
    test_code: Mapped[str] = mapped_column(String(64), nullable=False)
    ordered_by: Mapped[str] = mapped_column(String(160), nullable=False)
    due_by: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    estimated_cost_inr: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="ORDERED",  # ORDERED, SCHEDULED, BARRIER_REPORTED, ASSISTANCE_REQUESTED, COMPLETED, CANCELLED
    )
    facility_location: Mapped[str] = mapped_column(String(160), nullable=False, default="Central Diagnostics Lab")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)


class SupportRequest(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "support_requests"
    __table_args__ = (Index("ix_support_hospital_status", "hospital_id", "status"),)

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
    care_task_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("care_tasks.id", ondelete="SET NULL"),
        nullable=True,
    )
    workflow_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("agent_workflows.id", ondelete="SET NULL"),
        nullable=True,
    )
    category: Mapped[str] = mapped_column(
        String(48),
        nullable=False,  # FINANCIAL_ASSISTANCE, TRANSPORT_ASSISTANCE, LANGUAGE_SUPPORT, CAREGIVER_COORDINATION
    )
    program_code: Mapped[str | None] = mapped_column(String(64), nullable=True)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    details: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="PENDING_REVIEW",  # PENDING_REVIEW, APPROVED, IN_PROGRESS, FULFILLED, DECLINED
    )
