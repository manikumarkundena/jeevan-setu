"""Human-in-the-loop Escalations workspace routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.engine import CareResolutionEngine
from app.api.deps import require_perm
from app.core.exceptions import NotFoundError
from app.database.session import get_db
from app.models.agent import AgentWorkflow
from app.models.governance import Escalation
from app.models.hospital import User
from app.models.patient import CareTask, Patient
from app.schemas.workflows import EscalationAssignRequest, EscalationDecisionRequest, EscalationOut
from app.services.audit import record_audit_log

router = APIRouter(prefix="/escalations", tags=["Escalations"])


def _enrich_escalations(db: Session, hospital_id: uuid.UUID, rows: list[Escalation]) -> list[EscalationOut]:
    if not rows:
        return []
    pat_ids = {r.patient_id for r in rows}
    task_ids = {r.care_task_id for r in rows if r.care_task_id}
    wf_ids = {r.workflow_id for r in rows if r.workflow_id}
    user_ids = {r.assigned_to_user_id for r in rows if r.assigned_to_user_id} | {
        r.decided_by_user_id for r in rows if r.decided_by_user_id
    }

    patients = {
        p.id: p
        for p in db.execute(
            select(Patient).where(Patient.id.in_(pat_ids), Patient.hospital_id == hospital_id)
        ).scalars().all()
    }
    tasks = {
        t.id: t
        for t in db.execute(select(CareTask).where(CareTask.id.in_(task_ids))).scalars().all()
    } if task_ids else {}
    workflows = {
        w.id: w
        for w in db.execute(select(AgentWorkflow).where(AgentWorkflow.id.in_(wf_ids))).scalars().all()
    } if wf_ids else {}
    users = {
        u.id: u.full_name
        for u in db.execute(select(User).where(User.id.in_(user_ids))).scalars().all()
    } if user_ids else {}

    out: list[EscalationOut] = []
    for r in rows:
        item = EscalationOut.model_validate(r)
        pat = patients.get(r.patient_id)
        tsk = tasks.get(r.care_task_id) if r.care_task_id else None
        wf = workflows.get(r.workflow_id) if r.workflow_id else None
        item.patient_name = pat.full_name if pat else None
        item.patient_mrn = pat.mrn if pat else None
        item.patient_phone = pat.phone if pat else None
        item.care_task_title = tsk.title if tsk else None
        item.workflow_state = wf.current_state if wf else None
        item.assigned_to_name = users.get(r.assigned_to_user_id) if r.assigned_to_user_id else None
        item.decided_by_name = users.get(r.decided_by_user_id) if r.decided_by_user_id else None
        out.append(item)
    return out


@router.get("", response_model=list[EscalationOut])
def list_escalations(
    status: str | None = Query(default=None),
    severity: str | None = Query(default=None),
    category: str | None = Query(default=None),
    user: User = Depends(require_perm("escalations:read")),
    db: Session = Depends(get_db),
) -> list[EscalationOut]:
    stmt = select(Escalation).where(Escalation.hospital_id == user.hospital_id)
    if status and status != "ALL":
        stmt = stmt.where(Escalation.status == status)
    if severity and severity != "ALL":
        stmt = stmt.where(Escalation.severity == severity)
    if category and category != "ALL":
        stmt = stmt.where(Escalation.category == category)

    stmt = stmt.order_by(Escalation.created_at.desc())
    rows = db.execute(stmt).scalars().all()
    return _enrich_escalations(db, user.hospital_id, rows)


@router.post("/{escalation_id}/decision", response_model=EscalationOut)
def decide_escalation(
    escalation_id: uuid.UUID,
    payload: EscalationDecisionRequest,
    user: User = Depends(require_perm("escalations:decide")),
    db: Session = Depends(get_db),
) -> EscalationOut:
    esc = db.execute(
        select(Escalation).where(Escalation.id == escalation_id, Escalation.hospital_id == user.hospital_id)
    ).scalar_one_or_none()
    if not esc:
        raise NotFoundError("Escalation")

    if payload.assign_to_user_id:
        esc.assigned_to_user_id = payload.assign_to_user_id

    engine = CareResolutionEngine(db)
    updated = engine.handle_escalation_decision(
        escalation=esc,
        decision=payload.decision,
        actor=user,
        notes=payload.notes,
    )
    return _enrich_escalations(db, user.hospital_id, [updated])[0]


@router.patch("/{escalation_id}/assign", response_model=EscalationOut)
def assign_escalation(
    escalation_id: uuid.UUID,
    payload: EscalationAssignRequest,
    user: User = Depends(require_perm("escalations:decide")),
    db: Session = Depends(get_db),
) -> EscalationOut:
    esc = db.execute(
        select(Escalation).where(Escalation.id == escalation_id, Escalation.hospital_id == user.hospital_id)
    ).scalar_one_or_none()
    if not esc:
        raise NotFoundError("Escalation")

    assignee = db.execute(
        select(User).where(User.id == payload.assigned_to_user_id, User.hospital_id == user.hospital_id)
    ).scalar_one_or_none()
    if not assignee:
        raise NotFoundError("Coordinator user")

    esc.assigned_to_user_id = assignee.id
    record_audit_log(
        db,
        hospital_id=user.hospital_id,
        actor_user_id=user.id,
        actor_type="USER",
        action="ESCALATION_REASSIGNED",
        entity_type="Escalation",
        entity_id=esc.id,
        metadata={"assigned_to_user_id": str(assignee.id)},
    )
    db.commit()
    db.refresh(esc)
    return _enrich_escalations(db, user.hospital_id, [esc])[0]
