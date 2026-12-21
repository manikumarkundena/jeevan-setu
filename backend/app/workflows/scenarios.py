"""Reproducible runners for the three required end-to-end demonstration scenarios."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.agents.engine import CareResolutionEngine
from app.integrations.base import WhatsAppProvider
from app.models.clinical import Appointment, DiagnosticOrder
from app.models.patient import CarePlan, CareTask, DischargeRecord, Patient


def run_demo_scenario(
    db: Session,
    *,
    hospital_id: uuid.UUID,
    scenario: str,
    actor_user_id: uuid.UUID | None = None,
    provider: WhatsAppProvider | None = None,
) -> dict[str, Any]:
    """
    Create or pick a clean synthetic care task and execute an interactive demo scenario
    through the real stateful CareResolutionEngine.
    """
    engine = CareResolutionEngine(db, provider=provider)
    now = datetime.now(timezone.utc)

    if scenario == "SCENARIO_A_MISSED_APPOINTMENT":
        patient = _ensure_demo_patient(
            db,
            hospital_id=hospital_id,
            mrn="SYN-DEMO-A",
            full_name="Rameshwar Iyer (Synthetic)",
            phone="+919845001101",
            department="Cardiology",
            physician="Dr. Meera Krishnan",
            diagnosis="Post-PCI coronary stent follow-up",
            red_flags=["chest pain", "shortness of breath", "dizziness"],
        )
        task = CareTask(
            hospital_id=hospital_id,
            patient_id=patient.id,
            task_type="FOLLOW_UP_APPOINTMENT",
            title="7-Day Cardiology Post-Discharge Follow-Up",
            description="Missed scheduled OPD cardiology review following stent placement.",
            due_date=now - timedelta(hours=18),
            priority="HIGH",
            status="MISSED",
        )
        db.add(task)
        db.flush()
        db.add(
            Appointment(
                hospital_id=hospital_id,
                patient_id=patient.id,
                care_task_id=task.id,
                department="Cardiology",
                clinician_name="Dr. Meera Krishnan",
                location="Cardiology OPD, Wing B - Room 204",
                scheduled_at=now - timedelta(hours=18),
                status="MISSED",
                notes="Patient did not check in for scheduled appointment.",
            )
        )
        db.commit()

        wf = engine.start_workflow(
            hospital_id=hospital_id,
            care_task_id=task.id,
            scenario_type="MISSED_APPOINTMENT",
            actor_user_id=actor_user_id,
        )
        step1 = engine.process_patient_message(
            hospital_id=hospital_id,
            workflow_id=wf.id,
            message_text="Sorry I missed it, I had an urgent office shift and couldn't come in the morning. Can we reschedule for an afternoon slot?",
            external_event_id=f"demo-a-reply1-{wf.id.hex[:8]}",
        )
        step2 = engine.process_patient_message(
            hospital_id=hospital_id,
            workflow_id=wf.id,
            message_text="Option 1 works well for me, please confirm it.",
            external_event_id=f"demo-a-reply2-{wf.id.hex[:8]}",
        )
        return {
            "scenario": scenario,
            "workflow_id": str(wf.id),
            "patient_id": str(patient.id),
            "care_task_id": str(task.id),
            "current_state": step2["current_state"],
            "escalation_id": step2.get("escalation_id"),
            "steps": [step1, step2],
            "next_step": "Coordinator can now approve the pending reschedule in /escalations to send WhatsApp confirmation and close the care gap.",
        }

    if scenario == "SCENARIO_B_FINANCIAL_BARRIER":
        patient = _ensure_demo_patient(
            db,
            hospital_id=hospital_id,
            mrn="SYN-DEMO-B",
            full_name="Lakshmi Narayanan (Synthetic)",
            phone="+919845001102",
            department="Endocrinology",
            physician="Dr. Kavitha Nair",
            diagnosis="Uncontrolled Type-2 Diabetes & Renal Panel Monitoring",
            red_flags=["severe dizziness", "fainting", "confusion"],
        )
        task = CareTask(
            hospital_id=hospital_id,
            patient_id=patient.id,
            task_type="DIAGNOSTIC_TEST",
            title="HbA1c + Comprehensive Renal Profile Panel",
            description="Prescribed post-discharge diagnostic blood panel due within 5 days.",
            due_date=now + timedelta(days=1),
            priority="HIGH",
            status="OVERDUE",
        )
        db.add(task)
        db.flush()
        db.add(
            DiagnosticOrder(
                hospital_id=hospital_id,
                patient_id=patient.id,
                care_task_id=task.id,
                test_name="HbA1c + Comprehensive Renal & Lipid Panel",
                test_code="DIAG-RENAL-402",
                ordered_by="Dr. Kavitha Nair",
                due_by=now + timedelta(days=1),
                estimated_cost_inr=3400,
                status="ORDERED",
                facility_location="Central Diagnostics Lab - Ground Floor",
            )
        )
        db.commit()

        wf = engine.start_workflow(
            hospital_id=hospital_id,
            care_task_id=task.id,
            scenario_type="FINANCIAL_BARRIER",
            actor_user_id=actor_user_id,
        )
        step1 = engine.process_patient_message(
            hospital_id=hospital_id,
            workflow_id=wf.id,
            message_text="I know the test is important, but I cannot afford Rs 3400 right now after hospital discharge bills. Is there any financial assistance?",
            external_event_id=f"demo-b-reply1-{wf.id.hex[:8]}",
        )
        return {
            "scenario": scenario,
            "workflow_id": str(wf.id),
            "patient_id": str(patient.id),
            "care_task_id": str(task.id),
            "current_state": step1["current_state"],
            "support_request_id": step1.get("support_request_id"),
            "escalation_id": step1.get("escalation_id"),
            "steps": [step1],
            "next_step": "Coordinator can review verified hospital subsidy eligibility in /escalations and approve diagnostic coordination.",
        }

    if scenario == "SCENARIO_C_CONCERNING_SYMPTOMS":
        patient = _ensure_demo_patient(
            db,
            hospital_id=hospital_id,
            mrn="SYN-DEMO-C",
            full_name="Suresh Chandra Verma (Synthetic)",
            phone="+919845001103",
            department="Pulmonology",
            physician="Dr. Vikram Menon",
            diagnosis="Post-Pneumonia & COPD Exacerbation Discharge",
            red_flags=["shortness of breath", "chest tightness", "high fever"],
        )
        task = CareTask(
            hospital_id=hospital_id,
            patient_id=patient.id,
            task_type="SYMPTOM_CHECKIN",
            title="48-Hour Post-Discharge Respiratory Check-In",
            description="Routine post-discharge symptom and recovery check-in.",
            due_date=now,
            priority="MEDIUM",
            status="PENDING",
        )
        db.add(task)
        db.commit()

        wf = engine.start_workflow(
            hospital_id=hospital_id,
            care_task_id=task.id,
            scenario_type="SYMPTOM_CHECKIN",
            actor_user_id=actor_user_id,
        )
        step1 = engine.process_patient_message(
            hospital_id=hospital_id,
            workflow_id=wf.id,
            message_text="Since last night I am having chest pain and shortness of breath when walking even a few steps.",
            external_event_id=f"demo-c-reply1-{wf.id.hex[:8]}",
        )
        return {
            "scenario": scenario,
            "workflow_id": str(wf.id),
            "patient_id": str(patient.id),
            "care_task_id": str(task.id),
            "current_state": step1["current_state"],
            "escalation_id": step1.get("escalation_id"),
            "urgent_safety_triggered": step1.get("urgent_safety_triggered", True),
            "steps": [step1],
            "next_step": "Authorized clinician must immediately acknowledge the CRITICAL escalation in /escalations.",
        }

    raise ValueError(f"Unsupported demo scenario: {scenario}")


def _ensure_demo_patient(
    db: Session,
    *,
    hospital_id: uuid.UUID,
    mrn: str,
    full_name: str,
    phone: str,
    department: str,
    physician: str,
    diagnosis: str,
    red_flags: list[str],
) -> Patient:
    existing = db.execute(
        select(Patient).where(Patient.hospital_id == hospital_id, Patient.mrn == mrn)
    ).scalar_one_or_none()
    if existing:
        return existing

    now = datetime.now(timezone.utc)
    patient = Patient(
        hospital_id=hospital_id,
        mrn=mrn,
        full_name=full_name,
        gender="unspecified",
        phone=phone,
        whatsapp_opted_in=True,
        preferred_language="en",
        status="ACTIVE",
        risk_level="HIGH",
        is_synthetic=True,
    )
    db.add(patient)
    db.flush()

    discharge = DischargeRecord(
        hospital_id=hospital_id,
        patient_id=patient.id,
        admission_date=now - timedelta(days=8),
        discharge_date=now - timedelta(days=4),
        attending_physician=physician,
        department=department,
        primary_diagnosis_summary=diagnosis,
        discharge_instructions="Follow prescribed medication schedule, complete diagnostic tests, and attend post-discharge OPD review.",
        red_flag_symptoms=red_flags,
        medications_summary=[{"name": "Prescribed Discharge Regimen", "schedule": "As directed on discharge sheet"}],
    )
    db.add(discharge)
    db.flush()

    db.add(
        CarePlan(
            hospital_id=hospital_id,
            patient_id=patient.id,
            discharge_record_id=discharge.id,
            title=f"30-Day {department} Recovery Pathway",
            summary=f"Structured post-discharge follow-up for {diagnosis}.",
            start_date=(now - timedelta(days=4)).date(),
            target_end_date=(now + timedelta(days=26)).date(),
            status="ACTIVE",
        )
    )
    db.flush()
    return patient
