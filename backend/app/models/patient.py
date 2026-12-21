"""Patient, DischargeRecord, CarePlan, and CareTask models."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Index,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Patient(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "patients"
    __table_args__ = (
        UniqueConstraint("hospital_id", "mrn", name="uq_patients_hospital_mrn"),
        Index("ix_patients_hospital_status", "hospital_id", "status"),
        Index("ix_patients_hospital_phone", "hospital_id", "phone"),
    )

    hospital_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("hospitals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    assigned_coordinator_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    mrn: Mapped[str] = mapped_column(String(64), nullable=False)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    gender: Mapped[str] = mapped_column(String(32), nullable=False, default="unspecified")
    phone: Mapped[str] = mapped_column(String(32), nullable=False)
    whatsapp_opted_in: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    preferred_language: Mapped[str] = mapped_column(String(16), nullable=False, default="en")
    emergency_contact_name: Mapped[str | None] = mapped_column(String(160), nullable=True)
    emergency_contact_phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="ACTIVE",  # ACTIVE, AT_RISK, ESCALATED, COMPLETED, INACTIVE
    )
    risk_level: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="MEDIUM",  # LOW, MEDIUM, HIGH, CRITICAL
    )
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    discharge_records: Mapped[list["DischargeRecord"]] = relationship(
        "DischargeRecord", back_populates="patient", cascade="all, delete-orphan"
    )
    care_plans: Mapped[list["CarePlan"]] = relationship(
        "CarePlan", back_populates="patient", cascade="all, delete-orphan"
    )
    care_tasks: Mapped[list["CareTask"]] = relationship(
        "CareTask", back_populates="patient", cascade="all, delete-orphan"
    )


class DischargeRecord(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "discharge_records"
    __table_args__ = (Index("ix_discharge_hospital_patient", "hospital_id", "patient_id"),)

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
    admission_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    discharge_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    attending_physician: Mapped[str] = mapped_column(String(160), nullable=False)
    department: Mapped[str] = mapped_column(String(120), nullable=False)
    primary_diagnosis_summary: Mapped[str] = mapped_column(String(255), nullable=False)
    discharge_instructions: Mapped[str] = mapped_column(Text, nullable=False)
    red_flag_symptoms: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    medications_summary: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)

    patient: Mapped["Patient"] = relationship("Patient", back_populates="discharge_records")


class CarePlan(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "care_plans"
    __table_args__ = (Index("ix_care_plans_hospital_patient", "hospital_id", "patient_id"),)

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
    discharge_record_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("discharge_records.id", ondelete="SET NULL"),
        nullable=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    target_end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="ACTIVE",  # ACTIVE, COMPLETED, PAUSED, CANCELLED
    )

    patient: Mapped["Patient"] = relationship("Patient", back_populates="care_plans")
    care_tasks: Mapped[list["CareTask"]] = relationship("CareTask", back_populates="care_plan")


class CareTask(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "care_tasks"
    __table_args__ = (
        Index("ix_care_tasks_hospital_status", "hospital_id", "status"),
        Index("ix_care_tasks_hospital_due", "hospital_id", "due_date"),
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
    care_plan_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("care_plans.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    assigned_coordinator_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    task_type: Mapped[str] = mapped_column(
        String(40),
        nullable=False,  # FOLLOW_UP_APPOINTMENT, DIAGNOSTIC_TEST, MEDICATION_CHECKIN, SYMPTOM_CHECKIN
    )
    title: Mapped[str] = mapped_column(String(220), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    due_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    priority: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="MEDIUM",  # LOW, MEDIUM, HIGH, URGENT
    )
    status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default="PENDING",  # PENDING, OVERDUE, MISSED, IN_PROGRESS, ESCALATED, RESOLVED, CANCELLED
    )
    barrier_category: Mapped[str | None] = mapped_column(
        String(48),
        nullable=True,  # AVAILABILITY, FINANCIAL, TRANSPORT, UNDERSTANDING, SYMPTOM_ALERT, OTHER
    )
    barrier_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    resolution_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    patient: Mapped["Patient"] = relationship("Patient", back_populates="care_tasks")
    care_plan: Mapped["CarePlan | None"] = relationship("CarePlan", back_populates="care_tasks")
