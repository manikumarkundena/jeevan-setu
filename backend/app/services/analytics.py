"""Database-derived operational analytics and dashboard aggregations."""

from __future__ import annotations

import uuid
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.agent import AgentWorkflow, ConversationMessage, PatientConversation, WorkflowExecution
from app.models.clinical import Appointment
from app.models.governance import Escalation
from app.models.patient import CareTask, Patient


def get_dashboard_summary(db: Session, *, hospital_id: uuid.UUID) -> dict[str, Any]:
    active_patients = db.execute(
        select(func.count(Patient.id)).where(
            Patient.hospital_id == hospital_id,
            Patient.status.in_(["ACTIVE", "AT_RISK", "ESCALATED"]),
        )
    ).scalar_one()

    pending_tasks = db.execute(
        select(func.count(CareTask.id)).where(
            CareTask.hospital_id == hospital_id,
            CareTask.status.in_(["PENDING", "OVERDUE", "MISSED", "IN_PROGRESS", "ESCALATED"]),
        )
    ).scalar_one()

    resolved_gaps = db.execute(
        select(func.count(CareTask.id)).where(
            CareTask.hospital_id == hospital_id,
            CareTask.status == "RESOLVED",
        )
    ).scalar_one()

    total_tasks = pending_tasks + resolved_gaps
    completion_rate = round((resolved_gaps / total_tasks) * 100, 1) if total_tasks > 0 else 0.0

    escalated_cases = db.execute(
        select(func.count(Escalation.id)).where(
            Escalation.hospital_id == hospital_id,
            Escalation.status.in_(["PENDING", "ACKNOWLEDGED"]),
        )
    ).scalar_one()

    # Recent agent executions
    recent_execs_rows = db.execute(
        select(WorkflowExecution, AgentWorkflow, Patient)
        .join(AgentWorkflow, WorkflowExecution.workflow_id == AgentWorkflow.id)
        .join(Patient, AgentWorkflow.patient_id == Patient.id)
        .where(WorkflowExecution.hospital_id == hospital_id)
        .order_by(WorkflowExecution.created_at.desc())
        .limit(8)
    ).all()
    recent_activity = [
        {
            "id": str(ex.id),
            "workflow_id": str(wf.id),
            "patient_id": str(pat.id),
            "patient_name": pat.full_name,
            "from_state": ex.from_state,
            "to_state": ex.to_state,
            "trigger_event": ex.trigger_event,
            "status": ex.status,
            "summary": ex.summary,
            "created_at": ex.created_at.isoformat(),
        }
        for ex, wf, pat in recent_execs_rows
    ]

    # Upcoming appointments
    now = datetime.now(timezone.utc)
    upcoming_appts_rows = db.execute(
        select(Appointment, Patient)
        .join(Patient, Appointment.patient_id == Patient.id)
        .where(
            Appointment.hospital_id == hospital_id,
            Appointment.status.in_(["SCHEDULED", "CONFIRMED", "PENDING_APPROVAL"]),
            Appointment.scheduled_at >= now - timedelta(hours=6),
        )
        .order_by(Appointment.scheduled_at.asc())
        .limit(6)
    ).all()
    upcoming_appointments = [
        {
            "id": str(appt.id),
            "patient_id": str(pat.id),
            "patient_name": pat.full_name,
            "department": appt.department,
            "clinician_name": appt.clinician_name,
            "location": appt.location,
            "scheduled_at": appt.scheduled_at.isoformat(),
            "status": appt.status,
        }
        for appt, pat in upcoming_appts_rows
    ]

    # Priority unresolved cases
    priority_rows = db.execute(
        select(CareTask, Patient)
        .join(Patient, CareTask.patient_id == Patient.id)
        .where(
            CareTask.hospital_id == hospital_id,
            CareTask.status.in_(["ESCALATED", "MISSED", "OVERDUE", "IN_PROGRESS", "PENDING"]),
        )
        .order_by(CareTask.created_at.desc())
        .limit(20)
    ).all()
    priority_order = {"URGENT": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
    priority_sorted = sorted(priority_rows, key=lambda pair: priority_order.get(pair[0].priority, 9))[:6]
    priority_cases = [
        {
            "id": str(task.id),
            "patient_id": str(pat.id),
            "patient_name": pat.full_name,
            "patient_mrn": pat.mrn,
            "title": task.title,
            "task_type": task.task_type,
            "priority": task.priority,
            "status": task.status,
            "barrier_category": task.barrier_category,
            "due_date": task.due_date.isoformat(),
        }
        for task, pat in priority_sorted
    ]

    return {
        "metrics": {
            "active_patients": active_patients,
            "pending_care_tasks": pending_tasks,
            "resolved_care_gaps": resolved_gaps,
            "escalated_cases": escalated_cases,
            "follow_up_completion_rate": completion_rate,
        },
        "recent_agent_activity": recent_activity,
        "upcoming_appointments": upcoming_appointments,
        "priority_cases": priority_cases,
    }


def get_operational_analytics(db: Session, *, hospital_id: uuid.UUID) -> dict[str, Any]:
    tasks = db.execute(select(CareTask).where(CareTask.hospital_id == hospital_id)).scalars().all()
    workflows = db.execute(select(AgentWorkflow).where(AgentWorkflow.hospital_id == hospital_id)).scalars().all()
    escalations = db.execute(select(Escalation).where(Escalation.hospital_id == hospital_id)).scalars().all()
    conversations = db.execute(
        select(PatientConversation).where(PatientConversation.hospital_id == hospital_id)
    ).scalars().all()
    messages = db.execute(
        select(ConversationMessage).where(ConversationMessage.hospital_id == hospital_id)
    ).scalars().all()

    # 1. Care-gap resolution trends (last 7 days from real timestamps)
    today = datetime.now(timezone.utc).date()
    day_buckets: dict[str, dict[str, int]] = {}
    for offset in range(6, -1, -1):
        d = (today - timedelta(days=offset)).isoformat()
        day_buckets[d] = {"date": d, "detected": 0, "resolved": 0, "escalated": 0}

    for t in tasks:
        created_key = t.created_at.date().isoformat()
        if created_key in day_buckets:
            day_buckets[created_key]["detected"] += 1
        if t.resolved_at:
            res_key = t.resolved_at.date().isoformat()
            if res_key in day_buckets:
                day_buckets[res_key]["resolved"] += 1

    for esc in escalations:
        esc_key = esc.created_at.date().isoformat()
        if esc_key in day_buckets:
            day_buckets[esc_key]["escalated"] += 1

    resolution_trends = list(day_buckets.values())

    # 2. Follow-up completion by task type
    type_counts: dict[str, dict[str, int]] = defaultdict(lambda: {"total": 0, "resolved": 0})
    for t in tasks:
        type_counts[t.task_type]["total"] += 1
        if t.status == "RESOLVED":
            type_counts[t.task_type]["resolved"] += 1

    follow_up_by_type = [
        {
            "task_type": k,
            "total": v["total"],
            "resolved": v["resolved"],
            "completion_rate": round((v["resolved"] / v["total"]) * 100, 1) if v["total"] else 0.0,
        }
        for k, v in type_counts.items()
    ]

    # 3. Average resolution time (hours) from real resolved tasks
    resolution_hours: list[float] = []
    for t in tasks:
        if t.resolved_at and t.created_at:
            c_dt = t.created_at if t.created_at.tzinfo else t.created_at.replace(tzinfo=timezone.utc)
            r_dt = t.resolved_at if t.resolved_at.tzinfo else t.resolved_at.replace(tzinfo=timezone.utc)
            delta_h = max(0.1, (r_dt - c_dt).total_seconds() / 3600.0)
            resolution_hours.append(delta_h)
    avg_resolution_hours = round(sum(resolution_hours) / len(resolution_hours), 1) if resolution_hours else 0.0

    # 4. Escalation categories
    esc_cat_counts: dict[str, int] = defaultdict(int)
    for esc in escalations:
        esc_cat_counts[esc.category] += 1
    escalation_categories = [
        {"category": k, "count": v}
        for k, v in sorted(esc_cat_counts.items(), key=lambda x: x[1], reverse=True)
    ]

    # 5. Workflow outcomes (success / active / escalated / failed)
    wf_outcomes: dict[str, int] = defaultdict(int)
    for wf in workflows:
        if wf.current_state == "RESOLVED":
            wf_outcomes["RESOLVED"] += 1
        elif wf.current_state == "ESCALATED":
            wf_outcomes["ESCALATED"] += 1
        elif wf.current_state == "FAILED":
            wf_outcomes["FAILED"] += 1
        elif wf.current_state == "CANCELLED":
            wf_outcomes["CANCELLED"] += 1
        else:
            wf_outcomes["IN_PROGRESS"] += 1
    workflow_outcomes = [{"status": k, "count": v} for k, v in wf_outcomes.items()]

    # 6. Patient engagement from real conversations
    contacted_convs = len(conversations)
    replied_conv_ids = {m.conversation_id for m in messages if m.sender_type == "PATIENT"}
    engagement_rate = round((len(replied_conv_ids) / contacted_convs) * 100, 1) if contacted_convs else 0.0

    resolved_total = sum(1 for t in tasks if t.status == "RESOLVED")
    overall_completion = round((resolved_total / len(tasks)) * 100, 1) if tasks else 0.0

    return {
        "kpis": {
            "total_care_tasks": len(tasks),
            "resolved_care_tasks": resolved_total,
            "overall_completion_rate": overall_completion,
            "average_resolution_hours": avg_resolution_hours,
            "total_workflows": len(workflows),
            "patient_response_rate": engagement_rate,
            "contacted_conversations": contacted_convs,
            "replied_conversations": len(replied_conv_ids),
        },
        "resolution_trends": resolution_trends,
        "follow_up_by_type": follow_up_by_type,
        "escalation_categories": escalation_categories,
        "workflow_outcomes": workflow_outcomes,
    }
