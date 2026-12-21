"""Patient, Discharge, CarePlan, CareTask, Appointment, and Diagnostic schemas."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class PatientCreateRequest(BaseModel):
    mrn: str = Field(min_length=3, max_length=64)
    full_name: str = Field(min_length=2, max_length=160)
    date_of_birth: date | None = None
    gender: str = Field(default="unspecified", max_length=32)
    phone: str = Field(min_length=8, max_length=32)
    whatsapp_opted_in: bool = True
    preferred_language: str = Field(default="en", max_length=16)
    emergency_contact_name: str | None = Field(default=None, max_length=160)
    emergency_contact_phone: str | None = Field(default=None, max_length=32)
    risk_level: str = Field(default="MEDIUM", pattern="^(LOW|MEDIUM|HIGH|CRITICAL)$")
    assigned_coordinator_id: uuid.UUID | None = None
    primary_diagnosis_summary: str | None = Field(default=None, max_length=255)
    attending_physician: str | None = Field(default=None, max_length=160)
    department: str | None = Field(default=None, max_length=120)
    discharge_instructions: str | None = None
    is_synthetic: bool = True


class PatientListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    mrn: str
    full_name: str
    date_of_birth: date | None
    gender: str
    phone: str
    whatsapp_opted_in: bool
    preferred_language: str
    status: str
    risk_level: str
    is_synthetic: bool
    assigned_coordinator_id: uuid.UUID | None
    assigned_coordinator_name: str | None = None
    pending_tasks_count: int = 0
    open_escalations_count: int = 0
    latest_discharge_date: datetime | None = None
    latest_department: str | None = None
    created_at: datetime


class DischargeRecordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    admission_date: datetime
    discharge_date: datetime
    attending_physician: str
    department: str
    primary_diagnosis_summary: str
    discharge_instructions: str
    red_flag_symptoms: list[str]
    medications_summary: list[dict[str, Any]]


class CarePlanOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    summary: str
    start_date: date
    target_end_date: date | None
    status: str
    created_at: datetime


class CareTaskCreateRequest(BaseModel):
    patient_id: uuid.UUID
    care_plan_id: uuid.UUID | None = None
    assigned_coordinator_id: uuid.UUID | None = None
    task_type: str = Field(
        pattern="^(FOLLOW_UP_APPOINTMENT|DIAGNOSTIC_TEST|MEDICATION_CHECKIN|SYMPTOM_CHECKIN)$"
    )
    title: str = Field(min_length=3, max_length=220)
    description: str = Field(default="", max_length=2000)
    due_date: datetime
    priority: str = Field(default="MEDIUM", pattern="^(LOW|MEDIUM|HIGH|URGENT)$")
    status: str = Field(
        default="PENDING",
        pattern="^(PENDING|OVERDUE|MISSED|IN_PROGRESS|ESCALATED|RESOLVED|CANCELLED)$",
    )


class CareTaskUpdateRequest(BaseModel):
    status: str | None = Field(
        default=None,
        pattern="^(PENDING|OVERDUE|MISSED|IN_PROGRESS|ESCALATED|RESOLVED|CANCELLED)$",
    )
    priority: str | None = Field(default=None, pattern="^(LOW|MEDIUM|HIGH|URGENT)$")
    assigned_coordinator_id: uuid.UUID | None = None
    resolution_notes: str | None = Field(default=None, max_length=2000)


class CareTaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    patient_id: uuid.UUID
    patient_name: str | None = None
    patient_mrn: str | None = None
    care_plan_id: uuid.UUID | None
    assigned_coordinator_id: uuid.UUID | None
    assigned_coordinator_name: str | None = None
    task_type: str
    title: str
    description: str
    due_date: datetime
    priority: str
    status: str
    barrier_category: str | None
    barrier_summary: str | None
    resolution_notes: str | None
    resolved_at: datetime | None
    active_workflow_id: uuid.UUID | None = None
    active_workflow_state: str | None = None
    created_at: datetime
    updated_at: datetime


class AppointmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    patient_id: uuid.UUID
    patient_name: str | None = None
    care_task_id: uuid.UUID | None
    department: str
    clinician_name: str
    location: str
    scheduled_at: datetime
    duration_minutes: int
    status: str
    notes: str | None


class DiagnosticOrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    patient_id: uuid.UUID
    care_task_id: uuid.UUID | None
    test_name: str
    test_code: str
    ordered_by: str
    due_by: datetime
    estimated_cost_inr: int
    status: str
    facility_location: str
    notes: str | None


class SupportRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    patient_id: uuid.UUID
    care_task_id: uuid.UUID | None
    workflow_id: uuid.UUID | None
    category: str
    program_code: str | None
    summary: str
    details: dict[str, Any]
    status: str
    created_at: datetime
