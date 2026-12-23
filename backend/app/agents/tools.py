"""Typed, validated, tenant-authorized agent tool registry.

Every tool:
- Validates inputs and outputs with strict Pydantic v2 schemas.
- Verifies hospital tenant isolation and policy guardrails (AI args can never bypass rules).
- Records an auditable `ToolInvocation` row in PostgreSQL for complete traceability.
"""

from __future__ import annotations

import time
import uuid
from datetime import datetime, timedelta, timezone, tzinfo
from typing import Any
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, Field, ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import AuthorizationError, NotFoundError
from app.models.agent import AgentWorkflow, ToolInvocation
from app.models.clinical import Appointment, DiagnosticOrder, SupportRequest
from app.models.governance import Escalation, IdempotencyRecord
from app.models.hospital import Hospital, User
from app.models.patient import CarePlan, CareTask, DischargeRecord, Patient
from app.services.audit import record_audit_log
from app.services.notifications import create_notification

# ---------------------------------------------------------------------------
# Hospital Timezone Helpers (Asia/Kolkata default, Windows-safe fallback)
# ---------------------------------------------------------------------------

IST = timezone(timedelta(hours=5, minutes=30), name="IST")


def resolve_hospital_tz(tz_name: str | None) -> tzinfo:
    name = (tz_name or "Asia/Kolkata").strip() or "Asia/Kolkata"
    if name in {"Asia/Kolkata", "Asia/Calcutta", "IST"}:
        try:
            return ZoneInfo("Asia/Kolkata")
        except ZoneInfoNotFoundError:
            return IST
    try:
        return ZoneInfo(name)
    except ZoneInfoNotFoundError:
        return IST if name.upper().startswith("ASIA/") else timezone.utc


def normalize_appointment_dt(dt: datetime, tz_name: str | None) -> tuple[datetime, datetime]:
    """Return (utc_dt, local_dt) for an appointment timestamp.

    Naive timestamps (e.g. when an LLM omits an offset) are interpreted in the
    hospital's local timezone (Asia/Kolkata) rather than silently treated as UTC.
    """
    hospital_tz = resolve_hospital_tz(tz_name)
    local_dt = dt.replace(tzinfo=hospital_tz) if dt.tzinfo is None else dt.astimezone(hospital_tz)
    return local_dt.astimezone(timezone.utc), local_dt


def build_available_slots(
    *,
    department: str,
    preferred_time_of_day: str,
    tz_name: str | None = "Asia/Kolkata",
    existing_times: set[datetime] | None = None,
) -> list[AppointmentSlot]:
    clinician_by_dept = {
        "Cardiology": ("Dr. Meera Krishnan", "Cardiology OPD, Wing B - Room 204"),
        "Orthopedics": ("Dr. Arvind Rao", "Ortho & Rehab Wing A - Room 112"),
        "Internal Medicine": ("Dr. Sunita Deshmukh", "General Medicine OPD - Room 108"),
        "Pulmonology": ("Dr. Vikram Menon", "Respiratory Care Clinic - Room 305"),
        "Endocrinology": ("Dr. Kavitha Nair", "Metabolic & Diabetes Clinic - Room 215"),
        "General Surgery": ("Dr. Rajesh Kulkarni", "Surgical Follow-Up OPD - Room 118"),
    }
    clinician, location = clinician_by_dept.get(
        department, ("Dr. Sunita Deshmukh", f"{department} OPD Clinic")
    )

    hospital_tz = resolve_hospital_tz(tz_name)
    now_local = datetime.now(hospital_tz)
    base_day = (now_local + timedelta(days=1)).replace(minute=0, second=0, microsecond=0)
    hours = [10, 14, 11]
    if preferred_time_of_day == "morning":
        hours = [9, 10, 11]
    elif preferred_time_of_day == "afternoon":
        hours = [14, 15, 16]
    elif preferred_time_of_day == "evening":
        hours = [16, 17, 18]

    existing_utc: set[datetime] = set()
    for t in existing_times or set():
        utc_t, _ = normalize_appointment_dt(t, tz_name)
        existing_utc.add(utc_t)

    tz_label = "IST" if (tz_name or "Asia/Kolkata") in {"Asia/Kolkata", "Asia/Calcutta", "IST"} else None
    slots: list[AppointmentSlot] = []
    for day_offset, (idx, hour) in enumerate(enumerate(hours, start=1)):
        candidate_local = (base_day + timedelta(days=day_offset)).replace(hour=hour)
        if candidate_local.astimezone(timezone.utc) in existing_utc:
            candidate_local = candidate_local + timedelta(minutes=30)
        abbr = tz_label or candidate_local.tzname() or "IST"
        slots.append(
            AppointmentSlot(
                slot_index=idx,
                scheduled_at=candidate_local.isoformat(),
                display_label=f"{candidate_local.strftime('%a, %d %b at %I:%M %p')} {abbr}",
                department=department,
                clinician_name=clinician,
                location=location,
            )
        )
    return slots


# ---------------------------------------------------------------------------
# Typed Input / Output Schemas
# ---------------------------------------------------------------------------


class PatientContextInput(BaseModel):
    patient_id: uuid.UUID


class PatientContextOutput(BaseModel):
    patient_id: uuid.UUID
    mrn: str
    full_name: str
    preferred_language: str
    status: str
    risk_level: str
    whatsapp_opted_in: bool
    latest_department: str | None = None
    attending_physician: str | None = None
    primary_diagnosis_summary: str | None = None
    red_flag_symptoms: list[str] = Field(default_factory=list)


class CarePlanInput(BaseModel):
    patient_id: uuid.UUID


class CarePlanOutput(BaseModel):
    care_plans: list[dict[str, Any]]


class PendingTasksInput(BaseModel):
    patient_id: uuid.UUID


class PendingTasksOutput(BaseModel):
    tasks: list[dict[str, Any]]


class AvailableAppointmentsInput(BaseModel):
    department: str = Field(min_length=2, max_length=120)
    preferred_time_of_day: str | None = Field(default=None, pattern="^(morning|afternoon|evening)$")
    days_ahead: int = Field(default=5, ge=1, le=14)


class AppointmentSlot(BaseModel):
    slot_index: int
    scheduled_at: str
    display_label: str
    department: str
    clinician_name: str
    location: str


class AvailableAppointmentsOutput(BaseModel):
    slots: list[AppointmentSlot]


class RequestAppointmentBookingInput(BaseModel):
    patient_id: uuid.UUID
    care_task_id: uuid.UUID
    department: str = Field(min_length=2, max_length=120)
    clinician_name: str = Field(min_length=2, max_length=160)
    location: str = Field(default="OPD Wing B", max_length=160)
    scheduled_at: datetime
    notes: str = Field(default="", max_length=1000)
    require_approval_override: bool | None = None


class RequestAppointmentBookingOutput(BaseModel):
    appointment_id: uuid.UUID
    status: str
    requires_human_approval: bool
    scheduled_at: str


class RequestDiagnosticCoordinationInput(BaseModel):
    patient_id: uuid.UUID
    care_task_id: uuid.UUID
    diagnostic_order_id: uuid.UUID | None = None
    coordination_notes: str = Field(min_length=3, max_length=1000)


class RequestDiagnosticCoordinationOutput(BaseModel):
    diagnostic_order_id: uuid.UUID | None
    status: str
    notes: str


class CreateSupportRequestInput(BaseModel):
    patient_id: uuid.UUID
    care_task_id: uuid.UUID | None = None
    category: str = Field(
        pattern="^(FINANCIAL_ASSISTANCE|TRANSPORT_ASSISTANCE|LANGUAGE_SUPPORT|CAREGIVER_COORDINATION)$"
    )
    program_code: str | None = Field(default=None, max_length=64)
    summary: str = Field(min_length=5, max_length=1000)
    details: dict[str, Any] = Field(default_factory=dict)


class CreateSupportRequestOutput(BaseModel):
    support_request_id: uuid.UUID
    status: str
    verified_program_name: str | None = None


class ScheduleFollowUpInput(BaseModel):
    care_task_id: uuid.UUID
    follow_up_in_hours: int = Field(default=24, ge=1, le=168)
    reason: str = Field(min_length=3, max_length=500)


class ScheduleFollowUpOutput(BaseModel):
    next_follow_up_at: str
    reason: str


class CreateEscalationInput(BaseModel):
    patient_id: uuid.UUID
    care_task_id: uuid.UUID | None = None
    category: str = Field(
        pattern="^(APPOINTMENT_APPROVAL|FINANCIAL_BARRIER|CLINICAL_SYMPTOM_URGENT|UNRESPONSIVE_PATIENT|POLICY_EXCEPTION)$"
    )
    severity: str = Field(pattern="^(LOW|MEDIUM|HIGH|CRITICAL)$")
    reason: str = Field(min_length=5, max_length=2000)
    conversation_summary: str = Field(default="", max_length=4000)
    agent_actions_taken: list[str] = Field(default_factory=list)
    recommended_next_action: str = Field(min_length=5, max_length=1000)
    proposed_action_payload: dict[str, Any] | None = None


class CreateEscalationOutput(BaseModel):
    escalation_id: uuid.UUID
    severity: str
    status: str
    assigned_to_user_id: uuid.UUID | None = None


class UpdateWorkflowStatusInput(BaseModel):
    target_state: str
    summary: str = Field(min_length=3, max_length=1000)


class UpdateWorkflowStatusOutput(BaseModel):
    workflow_id: uuid.UUID
    current_state: str


# ---------------------------------------------------------------------------
# Tool Executor with Authorization, Policy Enforcement, Idempotency & Audit
# ---------------------------------------------------------------------------


class AgentToolRunner:
    def __init__(self, db: Session, *, hospital_id: uuid.UUID, workflow: AgentWorkflow) -> None:
        self.db = db
        self.hospital_id = hospital_id
        self.workflow = workflow
        self.hospital = db.get(Hospital, hospital_id)
        if not self.hospital:
            raise NotFoundError("Hospital")

    def _assert_patient_in_tenant(self, patient_id: uuid.UUID) -> Patient:
        patient = self.db.execute(
            select(Patient).where(Patient.id == patient_id, Patient.hospital_id == self.hospital_id)
        ).scalar_one_or_none()
        if not patient:
            raise AuthorizationError("Patient does not exist in the authorized hospital tenant.")
        return patient

    def _assert_task_in_tenant(self, care_task_id: uuid.UUID) -> CareTask:
        task = self.db.execute(
            select(CareTask).where(CareTask.id == care_task_id, CareTask.hospital_id == self.hospital_id)
        ).scalar_one_or_none()
        if not task:
            raise AuthorizationError("Care task does not exist in the authorized hospital tenant.")
        return task

    def _check_idempotency(self, tool_name: str, idempotency_key: str | None) -> dict[str, Any] | None:
        if not idempotency_key:
            return None
        existing = self.db.execute(
            select(IdempotencyRecord).where(
                IdempotencyRecord.hospital_id == self.hospital_id,
                IdempotencyRecord.scope == f"tool:{tool_name}",
                IdempotencyRecord.idempotency_key == idempotency_key,
            )
        ).scalar_one_or_none()
        return existing.response_payload if existing else None

    def _save_idempotency(self, tool_name: str, idempotency_key: str | None, payload: dict[str, Any]) -> None:
        if not idempotency_key:
            return
        self.db.add(
            IdempotencyRecord(
                hospital_id=self.hospital_id,
                scope=f"tool:{tool_name}",
                idempotency_key=idempotency_key,
                response_payload=payload,
            )
        )
        self.db.flush()

    def invoke(
        self,
        tool_name: str,
        raw_input: dict[str, Any],
        *,
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        started = time.perf_counter()
        cached = self._check_idempotency(tool_name, idempotency_key)
        if cached is not None:
            return cached

        handlers = {
            "get_patient_context": (PatientContextInput, self._get_patient_context),
            "get_care_plan": (CarePlanInput, self._get_care_plan),
            "get_pending_tasks": (PendingTasksInput, self._get_pending_tasks),
            "get_available_appointments": (AvailableAppointmentsInput, self._get_available_appointments),
            "request_appointment_booking": (RequestAppointmentBookingInput, self._request_appointment_booking),
            "request_diagnostic_coordination": (
                RequestDiagnosticCoordinationInput,
                self._request_diagnostic_coordination,
            ),
            "create_support_request": (CreateSupportRequestInput, self._create_support_request),
            "schedule_follow_up": (ScheduleFollowUpInput, self._schedule_follow_up),
            "create_escalation": (CreateEscalationInput, self._create_escalation),
            "update_workflow_status": (UpdateWorkflowStatusInput, self._update_workflow_status),
        }

        if tool_name not in handlers:
            raise AuthorizationError(f"Tool '{tool_name}' is not in the authorized tool registry.")

        schema_cls, handler_fn = handlers[tool_name]
        try:
            validated_input = schema_cls.model_validate(raw_input)
        except ValidationError as exc:
            duration_ms = int((time.perf_counter() - started) * 1000)
            self._log_invocation(
                tool_name=tool_name,
                idempotency_key=idempotency_key,
                input_payload=raw_input,
                output_payload={},
                status="FAILED",
                error_message=f"Input validation failed: {exc.errors()}",
                duration_ms=duration_ms,
            )
            raise

        try:
            result_model = handler_fn(validated_input)
            output_dict = result_model.model_dump(mode="json")
            duration_ms = int((time.perf_counter() - started) * 1000)
            inv_status = (
                "PENDING_APPROVAL"
                if output_dict.get("requires_human_approval") is True
                else "SUCCEEDED"
            )
            self._log_invocation(
                tool_name=tool_name,
                idempotency_key=idempotency_key,
                input_payload=validated_input.model_dump(mode="json"),
                output_payload=output_dict,
                status=inv_status,
                error_message=None,
                duration_ms=duration_ms,
            )
            self._save_idempotency(tool_name, idempotency_key, output_dict)
            return output_dict
        except AuthorizationError as exc:
            duration_ms = int((time.perf_counter() - started) * 1000)
            self._log_invocation(
                tool_name=tool_name,
                idempotency_key=idempotency_key,
                input_payload=validated_input.model_dump(mode="json"),
                output_payload={},
                status="DENIED",
                error_message=str(exc),
                duration_ms=duration_ms,
            )
            raise
        except Exception as exc:
            duration_ms = int((time.perf_counter() - started) * 1000)
            self._log_invocation(
                tool_name=tool_name,
                idempotency_key=idempotency_key,
                input_payload=validated_input.model_dump(mode="json"),
                output_payload={},
                status="FAILED",
                error_message=str(exc),
                duration_ms=duration_ms,
            )
            raise

    def _log_invocation(
        self,
        *,
        tool_name: str,
        idempotency_key: str | None,
        input_payload: dict[str, Any],
        output_payload: dict[str, Any],
        status: str,
        error_message: str | None,
        duration_ms: int,
    ) -> None:
        self.db.add(
            ToolInvocation(
                hospital_id=self.hospital_id,
                workflow_id=self.workflow.id,
                tool_name=tool_name,
                idempotency_key=idempotency_key,
                input_payload=input_payload,
                output_payload=output_payload,
                status=status,
                authorization_checked=True,
                error_message=error_message,
                duration_ms=duration_ms,
            )
        )

    # -----------------------------------------------------------------------
    # Individual Tool Implementations
    # -----------------------------------------------------------------------

    def _get_patient_context(self, inp: PatientContextInput) -> PatientContextOutput:
        patient = self._assert_patient_in_tenant(inp.patient_id)
        latest_discharge = self.db.execute(
            select(DischargeRecord)
            .where(DischargeRecord.patient_id == patient.id, DischargeRecord.hospital_id == self.hospital_id)
            .order_by(DischargeRecord.discharge_date.desc())
            .limit(1)
        ).scalar_one_or_none()
        return PatientContextOutput(
            patient_id=patient.id,
            mrn=patient.mrn,
            full_name=patient.full_name,
            preferred_language=patient.preferred_language,
            status=patient.status,
            risk_level=patient.risk_level,
            whatsapp_opted_in=patient.whatsapp_opted_in,
            latest_department=latest_discharge.department if latest_discharge else None,
            attending_physician=latest_discharge.attending_physician if latest_discharge else None,
            primary_diagnosis_summary=latest_discharge.primary_diagnosis_summary if latest_discharge else None,
            red_flag_symptoms=list(latest_discharge.red_flag_symptoms) if latest_discharge else [],
        )

    def _get_care_plan(self, inp: CarePlanInput) -> CarePlanOutput:
        patient = self._assert_patient_in_tenant(inp.patient_id)
        plans = self.db.execute(
            select(CarePlan).where(CarePlan.patient_id == patient.id, CarePlan.hospital_id == self.hospital_id)
        ).scalars().all()
        return CarePlanOutput(
            care_plans=[
                {
                    "id": str(p.id),
                    "title": p.title,
                    "summary": p.summary,
                    "status": p.status,
                    "start_date": p.start_date.isoformat(),
                }
                for p in plans
            ]
        )

    def _get_pending_tasks(self, inp: PendingTasksInput) -> PendingTasksOutput:
        patient = self._assert_patient_in_tenant(inp.patient_id)
        tasks = self.db.execute(
            select(CareTask).where(
                CareTask.patient_id == patient.id,
                CareTask.hospital_id == self.hospital_id,
                CareTask.status.in_(["PENDING", "OVERDUE", "MISSED", "IN_PROGRESS", "ESCALATED"]),
            )
        ).scalars().all()
        return PendingTasksOutput(
            tasks=[
                {
                    "id": str(t.id),
                    "task_type": t.task_type,
                    "title": t.title,
                    "status": t.status,
                    "priority": t.priority,
                    "due_date": t.due_date.isoformat(),
                }
                for t in tasks
            ]
        )

    def _get_available_appointments(self, inp: AvailableAppointmentsInput) -> AvailableAppointmentsOutput:
        existing_times = set(
            self.db.execute(
                select(Appointment.scheduled_at).where(
                    Appointment.hospital_id == self.hospital_id,
                    Appointment.department == inp.department,
                    Appointment.status.in_(["SCHEDULED", "CONFIRMED", "PENDING_APPROVAL"]),
                )
            ).scalars().all()
        )
        slots = build_available_slots(
            department=inp.department,
            preferred_time_of_day=inp.preferred_time_of_day,
            tz_name=self.hospital.timezone,
            existing_times=existing_times,
        )
        return AvailableAppointmentsOutput(slots=slots)

    def _request_appointment_booking(
        self, inp: RequestAppointmentBookingInput
    ) -> RequestAppointmentBookingOutput:
        patient = self._assert_patient_in_tenant(inp.patient_id)
        task = self._assert_task_in_tenant(inp.care_task_id)
        if task.patient_id != patient.id:
            raise AuthorizationError("Care task does not belong to the specified patient.")

        # Enforce hospital policy: AI args can NEVER silently disable mandatory coordinator approval!
        policy_requires_approval = bool(
            (self.hospital.workflow_policies or {}).get("require_approval_for_reschedule", True)
        )
        # Only allow turning approval OFF if hospital policy itself does not require it
        requires_approval = policy_requires_approval or bool(inp.require_approval_override)

        scheduled_utc, scheduled_local = normalize_appointment_dt(
            inp.scheduled_at, self.hospital.timezone
        )
        appt = Appointment(
            hospital_id=self.hospital_id,
            patient_id=patient.id,
            care_task_id=task.id,
            department=inp.department,
            clinician_name=inp.clinician_name,
            location=inp.location,
            scheduled_at=scheduled_utc,
            status="PENDING_APPROVAL" if requires_approval else "CONFIRMED",
            notes=inp.notes or "Requested by JeevanSetu autonomous care-gap workflow.",
        )
        self.db.add(appt)
        self.db.flush()

        record_audit_log(
            self.db,
            hospital_id=self.hospital_id,
            actor_type="AGENT",
            action="APPOINTMENT_BOOKING_REQUESTED" if requires_approval else "APPOINTMENT_BOOKED",
            entity_type="Appointment",
            entity_id=appt.id,
            metadata={
                "workflow_id": str(self.workflow.id),
                "requires_approval": requires_approval,
                "department": inp.department,
            },
        )

        return RequestAppointmentBookingOutput(
            appointment_id=appt.id,
            status=appt.status,
            requires_human_approval=requires_approval,
            scheduled_at=scheduled_local.isoformat(),
        )

    def _request_diagnostic_coordination(
        self, inp: RequestDiagnosticCoordinationInput
    ) -> RequestDiagnosticCoordinationOutput:
        patient = self._assert_patient_in_tenant(inp.patient_id)
        task = self._assert_task_in_tenant(inp.care_task_id)
        if task.patient_id != patient.id:
            raise AuthorizationError("Care task does not belong to the specified patient.")

        order: DiagnosticOrder | None = None
        if inp.diagnostic_order_id:
            order = self.db.execute(
                select(DiagnosticOrder).where(
                    DiagnosticOrder.id == inp.diagnostic_order_id,
                    DiagnosticOrder.hospital_id == self.hospital_id,
                    DiagnosticOrder.patient_id == patient.id,
                )
            ).scalar_one_or_none()
        else:
            order = self.db.execute(
                select(DiagnosticOrder).where(
                    DiagnosticOrder.care_task_id == task.id,
                    DiagnosticOrder.hospital_id == self.hospital_id,
                )
            ).scalar_one_or_none()

        if order:
            order.status = "ASSISTANCE_REQUESTED"
            order.notes = inp.coordination_notes
            self.db.flush()

        return RequestDiagnosticCoordinationOutput(
            diagnostic_order_id=order.id if order else None,
            status=order.status if order else "COORDINATOR_NOTIFIED",
            notes=inp.coordination_notes,
        )

    def _create_support_request(self, inp: CreateSupportRequestInput) -> CreateSupportRequestOutput:
        patient = self._assert_patient_in_tenant(inp.patient_id)
        if inp.care_task_id:
            task = self._assert_task_in_tenant(inp.care_task_id)
            if task.patient_id != patient.id:
                raise AuthorizationError("Care task does not belong to the specified patient.")

        # Business rule: NEVER invent financial assistance programs! Validate against hospital policy.
        verified_program_name: str | None = None
        if inp.category == "FINANCIAL_ASSISTANCE":
            programs = (self.hospital.workflow_policies or {}).get("approved_assistance_programs", [])
            allowed_by_code = {p["code"]: p["name"] for p in programs if isinstance(p, dict) and "code" in p}
            if inp.program_code and inp.program_code not in allowed_by_code:
                raise AuthorizationError(
                    f"Program '{inp.program_code}' is not an approved assistance program for this hospital."
                )
            if inp.program_code:
                verified_program_name = allowed_by_code[inp.program_code]

        req = SupportRequest(
            hospital_id=self.hospital_id,
            patient_id=patient.id,
            care_task_id=inp.care_task_id,
            workflow_id=self.workflow.id,
            category=inp.category,
            program_code=inp.program_code,
            summary=inp.summary,
            details=inp.details,
            status="PENDING_REVIEW",
        )
        self.db.add(req)
        self.db.flush()

        record_audit_log(
            self.db,
            hospital_id=self.hospital_id,
            actor_type="AGENT",
            action="SUPPORT_REQUEST_CREATED",
            entity_type="SupportRequest",
            entity_id=req.id,
            metadata={"category": inp.category, "program_code": inp.program_code},
        )

        return CreateSupportRequestOutput(
            support_request_id=req.id,
            status=req.status,
            verified_program_name=verified_program_name,
        )

    def _schedule_follow_up(self, inp: ScheduleFollowUpInput) -> ScheduleFollowUpOutput:
        self._assert_task_in_tenant(inp.care_task_id)
        next_at = datetime.now(timezone.utc) + timedelta(hours=inp.follow_up_in_hours)
        self.workflow.next_follow_up_at = next_at
        self.db.flush()
        return ScheduleFollowUpOutput(next_follow_up_at=next_at.isoformat(), reason=inp.reason)

    def _create_escalation(self, inp: CreateEscalationInput) -> CreateEscalationOutput:
        patient = self._assert_patient_in_tenant(inp.patient_id)
        if inp.care_task_id:
            task = self._assert_task_in_tenant(inp.care_task_id)
            if task.patient_id != patient.id:
                raise AuthorizationError("Care task does not belong to the specified patient.")

        assigned_id = patient.assigned_coordinator_id
        if not assigned_id:
            coordinator = self.db.execute(
                select(User).where(User.hospital_id == self.hospital_id, User.is_active.is_(True)).limit(1)
            ).scalar_one_or_none()
            assigned_id = coordinator.id if coordinator else None

        escalation = Escalation(
            hospital_id=self.hospital_id,
            patient_id=patient.id,
            care_task_id=inp.care_task_id,
            workflow_id=self.workflow.id,
            assigned_to_user_id=assigned_id,
            category=inp.category,
            severity=inp.severity,
            status="PENDING",
            reason=inp.reason,
            conversation_summary=inp.conversation_summary,
            agent_actions_taken=inp.agent_actions_taken,
            recommended_next_action=inp.recommended_next_action,
            proposed_action_payload=inp.proposed_action_payload,
        )
        self.db.add(escalation)
        self.db.flush()

        create_notification(
            self.db,
            hospital_id=self.hospital_id,
            recipient_user_id=assigned_id,
            severity="CRITICAL" if inp.severity == "CRITICAL" else "WARNING",
            title=f"{inp.severity} Escalation: {patient.full_name} ({inp.category.replace('_', ' ')})",
            message=inp.reason,
            link_url="/escalations",
        )
        record_audit_log(
            self.db,
            hospital_id=self.hospital_id,
            actor_type="AGENT",
            action="ESCALATION_CREATED",
            entity_type="Escalation",
            entity_id=escalation.id,
            metadata={"category": inp.category, "severity": inp.severity, "workflow_id": str(self.workflow.id)},
        )

        return CreateEscalationOutput(
            escalation_id=escalation.id,
            severity=escalation.severity,
            status=escalation.status,
            assigned_to_user_id=assigned_id,
        )

    def _update_workflow_status(self, inp: UpdateWorkflowStatusInput) -> UpdateWorkflowStatusOutput:
        allowed_states = {
            "DETECTED",
            "PATIENT_CONTACTED",
            "BARRIER_IDENTIFIED",
            "ACTION_PLANNED",
            "ACTION_PENDING_APPROVAL",
            "ACTION_EXECUTED",
            "VERIFICATION_PENDING",
            "RESOLVED",
            "ESCALATED",
            "FAILED",
            "CANCELLED",
        }
        if inp.target_state not in allowed_states:
            raise AuthorizationError(f"Unsupported workflow state: {inp.target_state}")
        self.workflow.current_state = inp.target_state
        self.db.flush()
        return UpdateWorkflowStatusOutput(workflow_id=self.workflow.id, current_state=self.workflow.current_state)
