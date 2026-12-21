"""Patient management workspace and full longitudinal patient profile routes."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import require_perm
from app.core.exceptions import ConflictError, NotFoundError
from app.database.session import get_db
from app.models.agent import AgentWorkflow, PatientConversation
from app.models.clinical import Appointment, DiagnosticOrder, SupportRequest
from app.models.governance import Escalation
from app.models.hospital import User
from app.models.patient import CarePlan, CareTask, DischargeRecord, Patient
from app.schemas.patients import (
    AppointmentOut,
    CarePlanOut,
    CareTaskOut,
    DiagnosticOrderOut,
    DischargeRecordOut,
    PatientCreateRequest,
    PatientListItem,
    SupportRequestOut,
)
from app.schemas.workflows import ConversationOut, EscalationOut, WorkflowOut
from app.services.audit import record_audit_log

router = APIRouter(prefix="/patients", tags=["Patients"])


@router.get("", response_model=list[PatientListItem])
def list_patients(
    search: str | None = Query(default=None, max_length=120),
    status: str | None = Query(default=None),
    risk_level: str | None = Query(default=None),
    user: User = Depends(require_perm("patients:read")),
    db: Session = Depends(get_db),
) -> list[PatientListItem]:
    stmt = select(Patient).where(Patient.hospital_id == user.hospital_id)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Patient.full_name.ilike(pattern),
                Patient.mrn.ilike(pattern),
                Patient.phone.ilike(pattern),
            )
        )
    if status and status != "ALL":
        stmt = stmt.where(Patient.status == status)
    if risk_level and risk_level != "ALL":
        stmt = stmt.where(Patient.risk_level == risk_level)

    stmt = stmt.order_by(Patient.created_at.desc())
    patients = db.execute(stmt).scalars().all()

    if not patients:
        return []

    patient_ids = [p.id for p in patients]
    coord_ids = {p.assigned_coordinator_id for p in patients if p.assigned_coordinator_id}
    coord_map = {
        u.id: u.full_name
        for u in db.execute(select(User).where(User.id.in_(coord_ids))).scalars().all()
    } if coord_ids else {}

    pending_counts = dict(
        db.execute(
            select(CareTask.patient_id, func.count(CareTask.id))
            .where(
                CareTask.hospital_id == user.hospital_id,
                CareTask.patient_id.in_(patient_ids),
                CareTask.status.in_(["PENDING", "OVERDUE", "MISSED", "IN_PROGRESS", "ESCALATED"]),
            )
            .group_by(CareTask.patient_id)
        ).all()
    )
    esc_counts = dict(
        db.execute(
            select(Escalation.patient_id, func.count(Escalation.id))
            .where(
                Escalation.hospital_id == user.hospital_id,
                Escalation.patient_id.in_(patient_ids),
                Escalation.status.in_(["PENDING", "ACKNOWLEDGED"]),
            )
            .group_by(Escalation.patient_id)
        ).all()
    )

    discharges = db.execute(
        select(DischargeRecord)
        .where(
            DischargeRecord.hospital_id == user.hospital_id,
            DischargeRecord.patient_id.in_(patient_ids),
        )
        .order_by(DischargeRecord.discharge_date.desc())
    ).scalars().all()
    latest_discharge_by_patient: dict[uuid.UUID, DischargeRecord] = {}
    for dr in discharges:
        latest_discharge_by_patient.setdefault(dr.patient_id, dr)

    items: list[PatientListItem] = []
    for p in patients:
        dr = latest_discharge_by_patient.get(p.id)
        items.append(
            PatientListItem(
                id=p.id,
                mrn=p.mrn,
                full_name=p.full_name,
                date_of_birth=p.date_of_birth,
                gender=p.gender,
                phone=p.phone,
                whatsapp_opted_in=p.whatsapp_opted_in,
                preferred_language=p.preferred_language,
                status=p.status,
                risk_level=p.risk_level,
                is_synthetic=p.is_synthetic,
                assigned_coordinator_id=p.assigned_coordinator_id,
                assigned_coordinator_name=coord_map.get(p.assigned_coordinator_id)
                if p.assigned_coordinator_id
                else None,
                pending_tasks_count=pending_counts.get(p.id, 0),
                open_escalations_count=esc_counts.get(p.id, 0),
                latest_discharge_date=dr.discharge_date if dr else None,
                latest_department=dr.department if dr else None,
                created_at=p.created_at,
            )
        )
    return items


@router.post("", response_model=PatientListItem, status_code=201)
def create_patient(
    payload: PatientCreateRequest,
    user: User = Depends(require_perm("patients:write")),
    db: Session = Depends(get_db),
) -> PatientListItem:
    existing = db.execute(
        select(Patient).where(Patient.hospital_id == user.hospital_id, Patient.mrn == payload.mrn.strip())
    ).scalar_one_or_none()
    if existing:
        raise ConflictError(f"A patient with MRN '{payload.mrn}' already exists in this hospital.")

    patient = Patient(
        hospital_id=user.hospital_id,
        assigned_coordinator_id=payload.assigned_coordinator_id or user.id,
        mrn=payload.mrn.strip(),
        full_name=payload.full_name.strip(),
        date_of_birth=payload.date_of_birth,
        gender=payload.gender,
        phone=payload.phone.strip(),
        whatsapp_opted_in=payload.whatsapp_opted_in,
        preferred_language=payload.preferred_language,
        emergency_contact_name=payload.emergency_contact_name,
        emergency_contact_phone=payload.emergency_contact_phone,
        risk_level=payload.risk_level,
        status="ACTIVE",
        is_synthetic=payload.is_synthetic,
    )
    db.add(patient)
    db.flush()

    now = datetime.now(timezone.utc)
    dept = payload.department or "Internal Medicine"
    dr: DischargeRecord | None = None
    if payload.primary_diagnosis_summary or payload.discharge_instructions:
        dr = DischargeRecord(
            hospital_id=user.hospital_id,
            patient_id=patient.id,
            admission_date=now - timedelta(days=3),
            discharge_date=now,
            attending_physician=payload.attending_physician or "Dr. Sunita Deshmukh",
            department=dept,
            primary_diagnosis_summary=payload.primary_diagnosis_summary or "Post-Discharge Recovery",
            discharge_instructions=payload.discharge_instructions
            or "Follow prescribed discharge summary and attend scheduled OPD review.",
            red_flag_symptoms=["chest pain", "shortness of breath", "high fever"],
        )
        db.add(dr)
        db.flush()

        db.add(
            CarePlan(
                hospital_id=user.hospital_id,
                patient_id=patient.id,
                discharge_record_id=dr.id,
                title=f"30-Day {dept} Post-Discharge Plan",
                summary=f"Coordinated follow-up for {dr.primary_diagnosis_summary}.",
                start_date=now.date(),
                target_end_date=(now + timedelta(days=30)).date(),
                status="ACTIVE",
            )
        )

    record_audit_log(
        db,
        hospital_id=user.hospital_id,
        actor_user_id=user.id,
        actor_type="USER",
        action="PATIENT_CREATED",
        entity_type="Patient",
        entity_id=patient.id,
        metadata={"mrn": patient.mrn, "is_synthetic": patient.is_synthetic},
    )
    db.commit()
    db.refresh(patient)

    return PatientListItem(
        id=patient.id,
        mrn=patient.mrn,
        full_name=patient.full_name,
        date_of_birth=patient.date_of_birth,
        gender=patient.gender,
        phone=patient.phone,
        whatsapp_opted_in=patient.whatsapp_opted_in,
        preferred_language=patient.preferred_language,
        status=patient.status,
        risk_level=patient.risk_level,
        is_synthetic=patient.is_synthetic,
        assigned_coordinator_id=patient.assigned_coordinator_id,
        assigned_coordinator_name=user.full_name,
        pending_tasks_count=0,
        open_escalations_count=0,
        latest_discharge_date=dr.discharge_date if dr else None,
        latest_department=dr.department if dr else None,
        created_at=patient.created_at,
    )


@router.get("/{patient_id}")
def get_patient_profile(
    patient_id: uuid.UUID,
    user: User = Depends(require_perm("patients:read")),
    db: Session = Depends(get_db),
) -> dict:
    patient = db.execute(
        select(Patient).where(Patient.id == patient_id, Patient.hospital_id == user.hospital_id)
    ).scalar_one_or_none()
    if not patient:
        raise NotFoundError("Patient")

    coord = db.get(User, patient.assigned_coordinator_id) if patient.assigned_coordinator_id else None

    discharges = db.execute(
        select(DischargeRecord)
        .where(DischargeRecord.patient_id == patient.id, DischargeRecord.hospital_id == user.hospital_id)
        .order_by(DischargeRecord.discharge_date.desc())
    ).scalars().all()

    care_plans = db.execute(
        select(CarePlan)
        .where(CarePlan.patient_id == patient.id, CarePlan.hospital_id == user.hospital_id)
        .order_by(CarePlan.created_at.desc())
    ).scalars().all()

    tasks = db.execute(
        select(CareTask)
        .where(CareTask.patient_id == patient.id, CareTask.hospital_id == user.hospital_id)
        .order_by(CareTask.due_date.asc())
    ).scalars().all()

    appointments = db.execute(
        select(Appointment)
        .where(Appointment.patient_id == patient.id, Appointment.hospital_id == user.hospital_id)
        .order_by(Appointment.scheduled_at.desc())
    ).scalars().all()

    diagnostics = db.execute(
        select(DiagnosticOrder)
        .where(DiagnosticOrder.patient_id == patient.id, DiagnosticOrder.hospital_id == user.hospital_id)
        .order_by(DiagnosticOrder.due_by.asc())
    ).scalars().all()

    support_requests = db.execute(
        select(SupportRequest)
        .where(SupportRequest.patient_id == patient.id, SupportRequest.hospital_id == user.hospital_id)
        .order_by(SupportRequest.created_at.desc())
    ).scalars().all()

    conversations = db.execute(
        select(PatientConversation)
        .options(selectinload(PatientConversation.messages))
        .where(PatientConversation.patient_id == patient.id, PatientConversation.hospital_id == user.hospital_id)
        .order_by(PatientConversation.created_at.desc())
    ).scalars().all()

    workflows = db.execute(
        select(AgentWorkflow)
        .options(selectinload(AgentWorkflow.executions), selectinload(AgentWorkflow.tool_invocations))
        .where(AgentWorkflow.patient_id == patient.id, AgentWorkflow.hospital_id == user.hospital_id)
        .order_by(AgentWorkflow.created_at.desc())
    ).scalars().all()

    escalations = db.execute(
        select(Escalation)
        .where(Escalation.patient_id == patient.id, Escalation.hospital_id == user.hospital_id)
        .order_by(Escalation.created_at.desc())
    ).scalars().all()

    return {
        "patient": {
            "id": str(patient.id),
            "mrn": patient.mrn,
            "full_name": patient.full_name,
            "date_of_birth": patient.date_of_birth.isoformat() if patient.date_of_birth else None,
            "gender": patient.gender,
            "phone": patient.phone,
            "whatsapp_opted_in": patient.whatsapp_opted_in,
            "preferred_language": patient.preferred_language,
            "emergency_contact_name": patient.emergency_contact_name,
            "emergency_contact_phone": patient.emergency_contact_phone,
            "status": patient.status,
            "risk_level": patient.risk_level,
            "is_synthetic": patient.is_synthetic,
            "assigned_coordinator_id": str(patient.assigned_coordinator_id) if patient.assigned_coordinator_id else None,
            "assigned_coordinator_name": coord.full_name if coord else None,
            "created_at": patient.created_at.isoformat(),
        },
        "discharge_records": [DischargeRecordOut.model_validate(d).model_dump(mode="json") for d in discharges],
        "care_plans": [CarePlanOut.model_validate(cp).model_dump(mode="json") for cp in care_plans],
        "care_tasks": [CareTaskOut.model_validate(t).model_dump(mode="json") for t in tasks],
        "appointments": [AppointmentOut.model_validate(a).model_dump(mode="json") for a in appointments],
        "diagnostic_orders": [DiagnosticOrderOut.model_validate(d).model_dump(mode="json") for d in diagnostics],
        "support_requests": [SupportRequestOut.model_validate(s).model_dump(mode="json") for s in support_requests],
        "conversations": [ConversationOut.model_validate(c).model_dump(mode="json") for c in conversations],
        "workflows": [WorkflowOut.model_validate(w).model_dump(mode="json") for w in workflows],
        "escalations": [EscalationOut.model_validate(e).model_dump(mode="json") for e in escalations],
    }
