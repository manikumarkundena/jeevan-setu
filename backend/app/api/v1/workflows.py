"""Agent Operations Centre routes: workflows, executions, tool invocations, and E2E scenario triggers."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.agents.engine import CareResolutionEngine
from app.api.deps import require_perm
from app.core.config import get_settings
from app.core.exceptions import NotFoundError
from app.database.session import get_db
from app.models.agent import (
    AgentWorkflow,
    PatientConversation,
    ToolInvocation,
    WorkflowExecution,
)
from app.models.governance import Escalation
from app.models.hospital import User
from app.models.patient import CareTask, Patient
from app.schemas.workflows import (
    ConversationOut,
    PatientReplyRequest,
    ToolInvocationOut,
    TriggerWorkflowRequest,
    WorkflowExecutionOut,
    WorkflowOut,
)
from app.workflows.scenarios import run_demo_scenario

router = APIRouter(prefix="/workflows", tags=["Agent Operations"])


class RunScenarioRequest(BaseModel):
    scenario: str = Field(
        pattern="^(SCENARIO_A_MISSED_APPOINTMENT|SCENARIO_B_FINANCIAL_BARRIER|SCENARIO_C_CONCERNING_SYMPTOMS)$"
    )


def _enrich_workflows(db: Session, hospital_id: uuid.UUID, workflows: list[AgentWorkflow]) -> list[WorkflowOut]:
    if not workflows:
        return []
    patient_ids = {w.patient_id for w in workflows}
    task_ids = {w.care_task_id for w in workflows}

    patients = {
        p.id: p
        for p in db.execute(select(Patient).where(Patient.id.in_(patient_ids))).scalars().all()
    }
    tasks = {
        t.id: t
        for t in db.execute(select(CareTask).where(CareTask.id.in_(task_ids))).scalars().all()
    }

    output: list[WorkflowOut] = []
    for wf in workflows:
        item = WorkflowOut.model_validate(wf)
        pat = patients.get(wf.patient_id)
        tsk = tasks.get(wf.care_task_id)
        item.patient_name = pat.full_name if pat else None
        item.patient_mrn = pat.mrn if pat else None
        item.care_task_title = tsk.title if tsk else None
        output.append(item)
    return output


@router.get("/status")
def agent_ops_status(
    user: User = Depends(require_perm("workflows:read")),
    db: Session = Depends(get_db),
) -> dict:
    settings = get_settings()
    active_count = db.execute(
        select(func.count(AgentWorkflow.id)).where(
            AgentWorkflow.hospital_id == user.hospital_id,
            AgentWorkflow.current_state.notin_(["RESOLVED", "CANCELLED", "FAILED"]),
        )
    ).scalar_one()
    resolved_count = db.execute(
        select(func.count(AgentWorkflow.id)).where(
            AgentWorkflow.hospital_id == user.hospital_id,
            AgentWorkflow.current_state == "RESOLVED",
        )
    ).scalar_one()
    failed_count = db.execute(
        select(func.count(AgentWorkflow.id)).where(
            AgentWorkflow.hospital_id == user.hospital_id,
            AgentWorkflow.current_state == "FAILED",
        )
    ).scalar_one()
    pending_escalations = db.execute(
        select(func.count(Escalation.id)).where(
            Escalation.hospital_id == user.hospital_id,
            Escalation.status.in_(["PENDING", "ACKNOWLEDGED"]),
        )
    ).scalar_one()
    total_tool_calls = db.execute(
        select(func.count(ToolInvocation.id)).where(ToolInvocation.hospital_id == user.hospital_id)
    ).scalar_one()
    failed_tool_calls = db.execute(
        select(func.count(ToolInvocation.id)).where(
            ToolInvocation.hospital_id == user.hospital_id,
            ToolInvocation.status.in_(["FAILED", "DENIED"]),
        )
    ).scalar_one()

    recent_executions = db.execute(
        select(WorkflowExecution)
        .where(WorkflowExecution.hospital_id == user.hospital_id)
        .order_by(WorkflowExecution.created_at.desc())
        .limit(20)
    ).scalars().all()

    recent_tools = db.execute(
        select(ToolInvocation)
        .where(ToolInvocation.hospital_id == user.hospital_id)
        .order_by(ToolInvocation.created_at.desc())
        .limit(20)
    ).scalars().all()

    return {
        "engine_status": "OPERATIONAL",
        "kipps_integration_mode": settings.resolved_kipps_mode,
        "is_simulated": settings.resolved_kipps_mode != "kipps_live",
        "counts": {
            "active_workflows": active_count,
            "resolved_workflows": resolved_count,
            "failed_workflows": failed_count,
            "pending_escalations": pending_escalations,
            "total_tool_invocations": total_tool_calls,
            "failed_or_denied_tool_invocations": failed_tool_calls,
        },
        "recent_executions": [WorkflowExecutionOut.model_validate(e).model_dump(mode="json") for e in recent_executions],
        "recent_tool_invocations": [ToolInvocationOut.model_validate(t).model_dump(mode="json") for t in recent_tools],
    }


@router.get("", response_model=list[WorkflowOut])
def list_workflows(
    state: str | None = Query(default=None),
    user: User = Depends(require_perm("workflows:read")),
    db: Session = Depends(get_db),
) -> list[WorkflowOut]:
    stmt = (
        select(AgentWorkflow)
        .options(selectinload(AgentWorkflow.executions), selectinload(AgentWorkflow.tool_invocations))
        .where(AgentWorkflow.hospital_id == user.hospital_id)
    )
    if state and state != "ALL":
        stmt = stmt.where(AgentWorkflow.current_state == state)
    stmt = stmt.order_by(AgentWorkflow.updated_at.desc())
    workflows = db.execute(stmt).scalars().all()
    return _enrich_workflows(db, user.hospital_id, workflows)


@router.get("/{workflow_id}")
def get_workflow_detail(
    workflow_id: uuid.UUID,
    user: User = Depends(require_perm("workflows:read")),
    db: Session = Depends(get_db),
) -> dict:
    wf = db.execute(
        select(AgentWorkflow)
        .options(selectinload(AgentWorkflow.executions), selectinload(AgentWorkflow.tool_invocations))
        .where(AgentWorkflow.id == workflow_id, AgentWorkflow.hospital_id == user.hospital_id)
    ).scalar_one_or_none()
    if not wf:
        raise NotFoundError("Agent workflow")

    conv = None
    if wf.conversation_id:
        conv_row = db.execute(
            select(PatientConversation)
            .options(selectinload(PatientConversation.messages))
            .where(PatientConversation.id == wf.conversation_id)
        ).scalar_one_or_none()
        if conv_row:
            conv = ConversationOut.model_validate(conv_row).model_dump(mode="json")

    enriched = _enrich_workflows(db, user.hospital_id, [wf])[0]
    return {
        "workflow": enriched.model_dump(mode="json"),
        "conversation": conv,
    }


@router.post("/trigger", response_model=WorkflowOut, status_code=201)
def trigger_workflow(
    payload: TriggerWorkflowRequest,
    user: User = Depends(require_perm("workflows:execute")),
    db: Session = Depends(get_db),
) -> WorkflowOut:
    engine = CareResolutionEngine(db)
    wf = engine.start_workflow(
        hospital_id=user.hospital_id,
        care_task_id=payload.care_task_id,
        scenario_type=payload.scenario_type,
        actor_user_id=user.id,
        idempotency_key=payload.idempotency_key,
    )
    wf_loaded = db.execute(
        select(AgentWorkflow)
        .options(selectinload(AgentWorkflow.executions), selectinload(AgentWorkflow.tool_invocations))
        .where(AgentWorkflow.id == wf.id)
    ).scalar_one()
    return _enrich_workflows(db, user.hospital_id, [wf_loaded])[0]


@router.post("/{workflow_id}/reply")
def submit_patient_reply(
    workflow_id: uuid.UUID,
    payload: PatientReplyRequest,
    user: User = Depends(require_perm("workflows:execute")),
    db: Session = Depends(get_db),
) -> dict:
    engine = CareResolutionEngine(db)
    return engine.process_patient_message(
        hospital_id=user.hospital_id,
        workflow_id=workflow_id,
        message_text=payload.message,
        external_event_id=payload.external_event_id,
        actor_type="SIMULATED_PATIENT",
    )


@router.post("/run-scenario", status_code=201)
def run_scenario_endpoint(
    payload: RunScenarioRequest,
    user: User = Depends(require_perm("workflows:execute")),
    db: Session = Depends(get_db),
) -> dict:
    return run_demo_scenario(
        db,
        hospital_id=user.hospital_id,
        scenario=payload.scenario,
        actor_user_id=user.id,
    )
