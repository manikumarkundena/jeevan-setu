"""Care-gap management workspace routes."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_perm
from app.core.exceptions import NotFoundError
from app.database.session import get_db
from app.models.agent import AgentWorkflow
from app.models.hospital import User
from app.models.patient import CareTask, Patient
from app.schemas.patients import CareTaskCreateRequest, CareTaskOut, CareTaskUpdateRequest
from app.services.audit import record_audit_log

router = APIRouter(prefix="/care-gaps", tags=["Care Gaps"])


def _enrich_tasks(db: Session, hospital_id: uuid.UUID, tasks: list[CareTask]) -> list[CareTaskOut]:
    if not tasks:
        return []
    patient_ids = {t.patient_id for t in tasks}
    coord_ids = {t.assigned_coordinator_id for t in tasks if t.assigned_coordinator_id}
    task_ids = [t.id for t in tasks]

    patients = {
        p.id: p
        for p in db.execute(
            select(Patient).where(Patient.id.in_(patient_ids), Patient.hospital_id == hospital_id)
        ).scalars().all()
    }
    coords = {
        u.id: u.full_name
        for u in db.execute(select(User).where(User.id.in_(coord_ids))).scalars().all()
    } if coord_ids else {}

    workflows = db.execute(
        select(AgentWorkflow)
        .where(AgentWorkflow.care_task_id.in_(task_ids), AgentWorkflow.hospital_id == hospital_id)
        .order_by(AgentWorkflow.created_at.desc())
    ).scalars().all()
    latest_wf: dict[uuid.UUID, AgentWorkflow] = {}
    for wf in workflows:
        latest_wf.setdefault(wf.care_task_id, wf)

    result: list[CareTaskOut] = []
    for t in tasks:
        pat = patients.get(t.patient_id)
        wf = latest_wf.get(t.id)
        item = CareTaskOut.model_validate(t)
        item.patient_name = pat.full_name if pat else None
        item.patient_mrn = pat.mrn if pat else None
        item.assigned_coordinator_name = coords.get(t.assigned_coordinator_id) if t.assigned_coordinator_id else None
        item.active_workflow_id = wf.id if wf else None
        item.active_workflow_state = wf.current_state if wf else None
        result.append(item)
    return result


@router.get("", response_model=list[CareTaskOut])
def list_care_gaps(
    status: str | None = Query(default=None),
    task_type: str | None = Query(default=None),
    priority: str | None = Query(default=None),
    barrier_category: str | None = Query(default=None),
    unresolved_only: bool = Query(default=False),
    user: User = Depends(require_perm("care_gaps:read")),
    db: Session = Depends(get_db),
) -> list[CareTaskOut]:
    stmt = select(CareTask).where(CareTask.hospital_id == user.hospital_id)
    if unresolved_only:
        stmt = stmt.where(CareTask.status.in_(["PENDING", "OVERDUE", "MISSED", "IN_PROGRESS", "ESCALATED"]))
    elif status and status != "ALL":
        stmt = stmt.where(CareTask.status == status)
    if task_type and task_type != "ALL":
        stmt = stmt.where(CareTask.task_type == task_type)
    if priority and priority != "ALL":
        stmt = stmt.where(CareTask.priority == priority)
    if barrier_category and barrier_category != "ALL":
        stmt = stmt.where(CareTask.barrier_category == barrier_category)

    stmt = stmt.order_by(CareTask.created_at.desc())
    tasks = db.execute(stmt).scalars().all()
    return _enrich_tasks(db, user.hospital_id, tasks)


@router.post("", response_model=CareTaskOut, status_code=201)
def create_care_gap(
    payload: CareTaskCreateRequest,
    user: User = Depends(require_perm("care_gaps:write")),
    db: Session = Depends(get_db),
) -> CareTaskOut:
    patient = db.execute(
        select(Patient).where(Patient.id == payload.patient_id, Patient.hospital_id == user.hospital_id)
    ).scalar_one_or_none()
    if not patient:
        raise NotFoundError("Patient")

    task = CareTask(
        hospital_id=user.hospital_id,
        patient_id=patient.id,
        care_plan_id=payload.care_plan_id,
        assigned_coordinator_id=payload.assigned_coordinator_id or patient.assigned_coordinator_id or user.id,
        task_type=payload.task_type,
        title=payload.title.strip(),
        description=payload.description.strip(),
        due_date=payload.due_date,
        priority=payload.priority,
        status=payload.status,
    )
    db.add(task)
    db.flush()

    record_audit_log(
        db,
        hospital_id=user.hospital_id,
        actor_user_id=user.id,
        actor_type="USER",
        action="CARE_TASK_CREATED",
        entity_type="CareTask",
        entity_id=task.id,
        metadata={"task_type": task.task_type, "priority": task.priority},
    )
    db.commit()
    db.refresh(task)
    return _enrich_tasks(db, user.hospital_id, [task])[0]


@router.patch("/{task_id}", response_model=CareTaskOut)
def update_care_gap(
    task_id: uuid.UUID,
    payload: CareTaskUpdateRequest,
    user: User = Depends(require_perm("care_gaps:write")),
    db: Session = Depends(get_db),
) -> CareTaskOut:
    task = db.execute(
        select(CareTask).where(CareTask.id == task_id, CareTask.hospital_id == user.hospital_id)
    ).scalar_one_or_none()
    if not task:
        raise NotFoundError("Care task")

    if payload.status is not None:
        task.status = payload.status
        if payload.status == "RESOLVED" and not task.resolved_at:
            task.resolved_at = datetime.now(timezone.utc)
    if payload.priority is not None:
        task.priority = payload.priority
    if payload.assigned_coordinator_id is not None:
        task.assigned_coordinator_id = payload.assigned_coordinator_id
    if payload.resolution_notes is not None:
        task.resolution_notes = payload.resolution_notes

    record_audit_log(
        db,
        hospital_id=user.hospital_id,
        actor_user_id=user.id,
        actor_type="USER",
        action="CARE_TASK_UPDATED",
        entity_type="CareTask",
        entity_id=task.id,
        metadata={"status": task.status, "priority": task.priority},
    )
    db.commit()
    db.refresh(task)
    return _enrich_tasks(db, user.hospital_id, [task])[0]
