"""Idempotent synthetic demonstration database seeder.

All seeded patient records are explicitly marked `is_synthetic=True` and use fictional
identities and phone numbers. Never represents synthetic data as real clinical records.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.agent import (
    AgentWorkflow,
    ConversationMessage,
    PatientConversation,
    ToolInvocation,
    WorkflowExecution,
)
from app.models.clinical import Appointment, DiagnosticOrder, SupportRequest
from app.models.governance import AuditLog, Escalation, Notification
from app.models.hospital import Hospital, Role, User
from app.models.patient import CarePlan, CareTask, DischargeRecord, Patient
from app.security.auth import hash_password
from app.security.rbac import ROLE_PERMISSIONS


def seed_demo_data(db: Session) -> Hospital:
    """Seed realistic synthetic hospital operations data if not already seeded."""
    existing_hospital = db.execute(
        select(Hospital).where(Hospital.code == "SAHYADRI-BLR")
    ).scalar_one_or_none()
    if existing_hospital:
        return existing_hospital

    now = datetime.now(timezone.utc)

    # 1. Hospital tenant
    hospital = Hospital(
        name="Sahyadri Care Institute",
        code="SAHYADRI-BLR",
        city="Bengaluru",
        state="Karnataka",
        contact_email="careops@sahyadricare.demo",
        contact_phone="+91-80-4000-1080",
        timezone="Asia/Kolkata",
    )
    db.add(hospital)
    db.flush()

    # 2. Roles
    roles_spec = [
        ("hospital_admin", "Hospital Administrator", "Full operational visibility, policy governance, and staff management."),
        ("care_coordinator", "Care Coordinator", "Manages care gaps, reviews WhatsApp conversations, and approves escalations."),
        ("clinical_reviewer", "Clinical Reviewer", "Handles urgent clinical symptom escalations and clinical oversight."),
    ]
    roles: dict[str, Role] = {}
    for r_name, r_display, r_desc in roles_spec:
        existing_role = db.execute(select(Role).where(Role.name == r_name)).scalar_one_or_none()
        if existing_role:
            roles[r_name] = existing_role
        else:
            role = Role(
                name=r_name,
                display_name=r_display,
                description=r_desc,
                permissions=ROLE_PERMISSIONS[r_name],
            )
            db.add(role)
            db.flush()
            roles[r_name] = role

    # 3. Hospital users (demo accounts documented in README & login screen)
    admin = User(
        hospital_id=hospital.id,
        role_id=roles["hospital_admin"].id,
        email="admin@jeevansetu.health",
        full_name="Dr. Ananya Rao",
        phone="+91-80-4000-1001",
        department="Hospital Operations",
        password_hash=hash_password("Admin@123"),
    )
    coordinator = User(
        hospital_id=hospital.id,
        role_id=roles["care_coordinator"].id,
        email="coordinator@jeevansetu.health",
        full_name="Priya Deshpande",
        phone="+91-80-4000-1002",
        department="Post-Discharge Care Coordination",
        password_hash=hash_password("Coord@123"),
    )
    clinician = User(
        hospital_id=hospital.id,
        role_id=roles["clinical_reviewer"].id,
        email="clinician@jeevansetu.health",
        full_name="Dr. Vikram Menon",
        phone="+91-80-4000-1003",
        department="Clinical Triage & Pulmonology",
        password_hash=hash_password("Clinic@123"),
    )
    db.add_all([admin, coordinator, clinician])
    db.flush()

    # 4. Synthetic Patients covering active, at-risk, escalated, and resolved journeys
    patients_data = [
        {
            "mrn": "SYN-2026-0101",
            "full_name": "Arjun Deshmukh",
            "dob": date(1968, 4, 14),
            "gender": "male",
            "phone": "+919845010101",
            "lang": "en",
            "status": "AT_RISK",
            "risk": "HIGH",
            "dept": "Cardiology",
            "physician": "Dr. Meera Krishnan",
            "diagnosis": "Post-Angioplasty & Stent Recovery",
            "instructions": "Attend 7-day Cardiology OPD review, take prescribed antiplatelet therapy, avoid heavy lifting.",
            "red_flags": ["chest pain", "shortness of breath", "sudden dizziness"],
            "discharged_days_ago": 8,
        },
        {
            "mrn": "SYN-2026-0102",
            "full_name": "Meenakshi Sundaram",
            "dob": date(1974, 9, 22),
            "gender": "female",
            "phone": "+919845010102",
            "lang": "en",
            "status": "AT_RISK",
            "risk": "HIGH",
            "dept": "Endocrinology",
            "physician": "Dr. Kavitha Nair",
            "diagnosis": "Diabetic Ketoacidosis Recovery & Glycemic Stabilization",
            "instructions": "Complete HbA1c and comprehensive renal panel within 5 days; review insulin chart at OPD.",
            "red_flags": ["severe vomiting", "confusion", "fainting"],
            "discharged_days_ago": 6,
        },
        {
            "mrn": "SYN-2026-0103",
            "full_name": "Harpreet Singh Gill",
            "dob": date(1961, 11, 5),
            "gender": "male",
            "phone": "+919845010103",
            "lang": "hi",
            "status": "ESCALATED",
            "risk": "CRITICAL",
            "dept": "Pulmonology",
            "physician": "Dr. Vikram Menon",
            "diagnosis": "Community-Acquired Pneumonia & COPD Exacerbation",
            "instructions": "Monitor SpO2 twice daily, complete inhaler course, attend respiratory check-in at 48 hours.",
            "red_flags": ["shortness of breath", "chest pain", "high fever"],
            "discharged_days_ago": 3,
        },
        {
            "mrn": "SYN-2026-0104",
            "full_name": "Kavita Joshi",
            "dob": date(1982, 2, 18),
            "gender": "female",
            "phone": "+919845010104",
            "lang": "en",
            "status": "ACTIVE",
            "risk": "MEDIUM",
            "dept": "Orthopedics",
            "physician": "Dr. Arvind Rao",
            "diagnosis": "Right Knee Arthroplasty Post-Op Rehabilitation",
            "instructions": "Begin supervised physiotherapy on Day 5, keep incision dry, attend suture check at Day 10.",
            "red_flags": ["wound pus", "high fever", "severe calf swelling"],
            "discharged_days_ago": 7,
        },
        {
            "mrn": "SYN-2026-0105",
            "full_name": "Mohammed Rafiq",
            "dob": date(1959, 7, 30),
            "gender": "male",
            "phone": "+919845010105",
            "lang": "en",
            "status": "ACTIVE",
            "risk": "MEDIUM",
            "dept": "Internal Medicine",
            "physician": "Dr. Sunita Deshmukh",
            "diagnosis": "Hypertensive Urgency & Fluid Overload Stabilization",
            "instructions": "Log home blood pressure morning & evening, complete electrolyte panel at Day 7.",
            "red_flags": ["chest tightness", "vision loss", "severe headache"],
            "discharged_days_ago": 5,
        },
        {
            "mrn": "SYN-2026-0106",
            "full_name": "Savita Kulkarni",
            "dob": date(1977, 12, 11),
            "gender": "female",
            "phone": "+919845010106",
            "lang": "en",
            "status": "COMPLETED",
            "risk": "LOW",
            "dept": "General Surgery",
            "physician": "Dr. Rajesh Kulkarni",
            "diagnosis": "Laparoscopic Cholecystectomy Recovery",
            "instructions": "Follow low-fat diet for 2 weeks and attend surgical wound check at Day 7.",
            "red_flags": ["high fever", "severe abdominal pain", "wound opening"],
            "discharged_days_ago": 10,
        },
    ]

    patients: dict[str, Patient] = {}
    care_plans: dict[str, CarePlan] = {}
    for pdata in patients_data:
        pat = Patient(
            hospital_id=hospital.id,
            assigned_coordinator_id=coordinator.id,
            mrn=pdata["mrn"],
            full_name=pdata["full_name"],
            date_of_birth=pdata["dob"],
            gender=pdata["gender"],
            phone=pdata["phone"],
            whatsapp_opted_in=True,
            preferred_language=pdata["lang"],
            emergency_contact_name="Family Caregiver (Synthetic)",
            emergency_contact_phone="+919845099999",
            status=pdata["status"],
            risk_level=pdata["risk"],
            is_synthetic=True,
        )
        db.add(pat)
        db.flush()
        patients[pdata["mrn"]] = pat

        dis_at = now - timedelta(days=pdata["discharged_days_ago"])
        dr = DischargeRecord(
            hospital_id=hospital.id,
            patient_id=pat.id,
            admission_date=dis_at - timedelta(days=4),
            discharge_date=dis_at,
            attending_physician=pdata["physician"],
            department=pdata["dept"],
            primary_diagnosis_summary=pdata["diagnosis"],
            discharge_instructions=pdata["instructions"],
            red_flag_symptoms=pdata["red_flags"],
            medications_summary=[
                {"name": "Discharge Medication Set A", "dosage": "Per discharge summary", "frequency": "Daily"},
            ],
        )
        db.add(dr)
        db.flush()

        cp = CarePlan(
            hospital_id=hospital.id,
            patient_id=pat.id,
            discharge_record_id=dr.id,
            title=f"30-Day {pdata['dept']} Post-Discharge Pathway",
            summary=f"Coordinated follow-up and recovery milestone tracking for {pdata['diagnosis']}.",
            start_date=dis_at.date(),
            target_end_date=(dis_at + timedelta(days=30)).date(),
            status="COMPLETED" if pdata["status"] == "COMPLETED" else "ACTIVE",
        )
        db.add(cp)
        db.flush()
        care_plans[pdata["mrn"]] = cp

    # --- Seed Scenario A (In ACTION_PENDING_APPROVAL waiting for coordinator approval) ---
    p_a = patients["SYN-2026-0101"]
    task_a = CareTask(
        hospital_id=hospital.id,
        patient_id=p_a.id,
        care_plan_id=care_plans["SYN-2026-0101"].id,
        assigned_coordinator_id=coordinator.id,
        task_type="FOLLOW_UP_APPOINTMENT",
        title="7-Day Cardiology Post-Angioplasty Review",
        description="Patient missed morning Cardiology OPD slot; rescheduled option pending coordinator approval.",
        due_date=now - timedelta(days=1),
        priority="HIGH",
        status="IN_PROGRESS",
        barrier_category="AVAILABILITY",
        barrier_summary="Patient could not leave work shift during morning OPD window; requested afternoon slot.",
        created_at=now - timedelta(days=2),
    )
    db.add(task_a)
    db.flush()

    appt_a_missed = Appointment(
        hospital_id=hospital.id,
        patient_id=p_a.id,
        care_task_id=task_a.id,
        department="Cardiology",
        clinician_name="Dr. Meera Krishnan",
        location="Cardiology OPD, Wing B - Room 204",
        scheduled_at=now - timedelta(days=1),
        status="MISSED",
        notes="Original post-discharge follow-up slot missed.",
    )
    slot_a_new_time = (now + timedelta(days=1)).replace(hour=14, minute=0, second=0, microsecond=0)
    appt_a_pending = Appointment(
        hospital_id=hospital.id,
        patient_id=p_a.id,
        care_task_id=task_a.id,
        department="Cardiology",
        clinician_name="Dr. Meera Krishnan",
        location="Cardiology OPD, Wing B - Room 204",
        scheduled_at=slot_a_new_time,
        status="PENDING_APPROVAL",
        notes="Patient selected Option 1 afternoon reschedule slot via WhatsApp.",
    )
    db.add_all([appt_a_missed, appt_a_pending])
    db.flush()

    conv_a = PatientConversation(
        hospital_id=hospital.id,
        patient_id=p_a.id,
        channel="whatsapp",
        provider="local_simulator",
        is_simulated=True,
        external_thread_id="sim-thread-arjun-01",
        language="en",
        status="OPEN",
        last_message_at=now - timedelta(hours=2),
    )
    db.add(conv_a)
    db.flush()

    wf_a = AgentWorkflow(
        hospital_id=hospital.id,
        patient_id=p_a.id,
        care_task_id=task_a.id,
        conversation_id=conv_a.id,
        scenario_type="MISSED_APPOINTMENT",
        current_state="ACTION_PENDING_APPROVAL",
        barrier_category="AVAILABILITY",
        recommended_action=f"Approve afternoon Cardiology reschedule ({slot_a_new_time.strftime('%a, %d %b at %I:%M %p UTC')}).",
        pending_action_payload={
            "appointment_id": str(appt_a_pending.id),
            "slot": {
                "slot_index": 1,
                "scheduled_at": slot_a_new_time.isoformat(),
                "display_label": slot_a_new_time.strftime("%a, %d %b at %I:%M %p UTC"),
                "department": "Cardiology",
                "clinician_name": "Dr. Meera Krishnan",
                "location": "Cardiology OPD, Wing B - Room 204",
            },
        },
        attempt_count=1,
        integration_mode="local_simulator",
        created_at=now - timedelta(hours=5),
    )
    db.add(wf_a)
    db.flush()

    db.add_all([
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_a.id,
            workflow_id=wf_a.id,
            sender_type="AGENT",
            body="Namaste Arjun, this is JeevanSetu Care Coordination on behalf of Sahyadri Care Institute. We noticed you missed your 7-Day Cardiology Post-Angioplasty Review. Could you share what prevented you from attending so we can coordinate a convenient slot?",
            delivery_status="SIMULATED",
            created_at=now - timedelta(hours=5),
        ),
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_a.id,
            workflow_id=wf_a.id,
            sender_type="PATIENT",
            body="I could not take leave during the morning shift. An afternoon slot tomorrow would be much easier.",
            delivery_status="RECEIVED",
            created_at=now - timedelta(hours=3),
        ),
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_a.id,
            workflow_id=wf_a.id,
            sender_type="AGENT",
            body=f"Understood! Option 1: {slot_a_new_time.strftime('%a, %d %b at %I:%M %p UTC')} with Dr. Meera Krishnan (Cardiology OPD, Wing B - Room 204). Reply Option 1 to reserve.",
            delivery_status="SIMULATED",
            created_at=now - timedelta(hours=2, minutes=55),
        ),
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_a.id,
            workflow_id=wf_a.id,
            sender_type="PATIENT",
            body="Option 1 works for me, please book it.",
            delivery_status="RECEIVED",
            created_at=now - timedelta(hours=2),
        ),
    ])

    db.add_all([
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_a.id,
            from_state=None,
            to_state="DETECTED",
            trigger_event="MISSED_APPOINTMENT_EVENT",
            actor_type="SYSTEM",
            summary="Detected missed 7-Day Cardiology follow-up appointment.",
            duration_ms=28,
            created_at=now - timedelta(hours=5),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_a.id,
            from_state="DETECTED",
            to_state="PATIENT_CONTACTED",
            trigger_event="INITIAL_OUTREACH_SENT",
            actor_type="AGENT",
            summary="Sent proactive WhatsApp follow-up message (local simulator).",
            duration_ms=112,
            created_at=now - timedelta(hours=4, minutes=59),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_a.id,
            from_state="PATIENT_CONTACTED",
            to_state="BARRIER_IDENTIFIED",
            trigger_event="PATIENT_REPLIED",
            actor_type="AGENT",
            summary="Identified availability conflict during morning work shift.",
            duration_ms=42,
            created_at=now - timedelta(hours=3),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_a.id,
            from_state="BARRIER_IDENTIFIED",
            to_state="ACTION_PLANNED",
            trigger_event="SLOTS_RETRIEVED",
            actor_type="AGENT",
            summary="Fetched 3 verified afternoon Cardiology OPD slots and sent options.",
            duration_ms=64,
            created_at=now - timedelta(hours=2, minutes=55),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_a.id,
            from_state="ACTION_PLANNED",
            to_state="ACTION_PENDING_APPROVAL",
            trigger_event="AWAITING_COORDINATOR_APPROVAL",
            actor_type="AGENT",
            summary="Reserved afternoon Cardiology slot; awaiting care coordinator approval per hospital policy.",
            duration_ms=71,
            created_at=now - timedelta(hours=2),
        ),
    ])

    db.add_all([
        ToolInvocation(
            hospital_id=hospital.id,
            workflow_id=wf_a.id,
            tool_name="get_patient_context",
            input_payload={"patient_id": str(p_a.id)},
            output_payload={"mrn": p_a.mrn, "department": "Cardiology", "risk_level": "HIGH"},
            status="SUCCEEDED",
            duration_ms=14,
            created_at=now - timedelta(hours=5),
        ),
        ToolInvocation(
            hospital_id=hospital.id,
            workflow_id=wf_a.id,
            tool_name="get_available_appointments",
            input_payload={"department": "Cardiology", "preferred_time_of_day": "afternoon"},
            output_payload={"slot_count": 3},
            status="SUCCEEDED",
            duration_ms=22,
            created_at=now - timedelta(hours=2, minutes=55),
        ),
        ToolInvocation(
            hospital_id=hospital.id,
            workflow_id=wf_a.id,
            tool_name="request_appointment_booking",
            input_payload={"patient_id": str(p_a.id), "department": "Cardiology"},
            output_payload={"appointment_id": str(appt_a_pending.id), "status": "PENDING_APPROVAL"},
            status="PENDING_APPROVAL",
            duration_ms=31,
            created_at=now - timedelta(hours=2),
        ),
    ])

    db.add(
        Escalation(
            hospital_id=hospital.id,
            patient_id=p_a.id,
            care_task_id=task_a.id,
            workflow_id=wf_a.id,
            assigned_to_user_id=coordinator.id,
            category="APPOINTMENT_APPROVAL",
            severity="MEDIUM",
            status="PENDING",
            reason="Patient selected an alternative afternoon Cardiology follow-up slot after missing morning OPD.",
            conversation_summary="[PATIENT] I could not take leave during the morning shift. Option 1 works for me, please book it.",
            agent_actions_taken=[
                "Detected missed Cardiology follow-up and contacted patient via WhatsApp",
                "Identified morning shift conflict and retrieved verified afternoon OPD slots",
                "Created pending appointment reservation awaiting coordinator approval",
            ],
            recommended_next_action=f"Approve reschedule for {slot_a_new_time.strftime('%a, %d %b at %I:%M %p UTC')} with Dr. Meera Krishnan.",
            proposed_action_payload={
                "action": "CONFIRM_APPOINTMENT",
                "appointment_id": str(appt_a_pending.id),
                "slot": {
                    "slot_index": 1,
                    "scheduled_at": slot_a_new_time.isoformat(),
                    "display_label": slot_a_new_time.strftime("%a, %d %b at %I:%M %p UTC"),
                    "department": "Cardiology",
                    "clinician_name": "Dr. Meera Krishnan",
                    "location": "Cardiology OPD, Wing B - Room 204",
                },
            },
            created_at=now - timedelta(hours=2),
        )
    )

    # --- Seed Scenario B (Financial Barrier pending coordinator approval) ---
    p_b = patients["SYN-2026-0102"]
    task_b = CareTask(
        hospital_id=hospital.id,
        patient_id=p_b.id,
        care_plan_id=care_plans["SYN-2026-0102"].id,
        assigned_coordinator_id=coordinator.id,
        task_type="DIAGNOSTIC_TEST",
        title="Post-Discharge HbA1c + Renal Function Panel",
        description="Prescribed diagnostic blood panel overdue due to patient-reported affordability barrier.",
        due_date=now - timedelta(hours=12),
        priority="HIGH",
        status="ESCALATED",
        barrier_category="FINANCIAL",
        barrier_summary="Patient reported inability to cover full Rs 3,400 diagnostic lab fee out of pocket.",
        created_at=now - timedelta(days=3),
    )
    db.add(task_b)
    db.flush()

    diag_b = DiagnosticOrder(
        hospital_id=hospital.id,
        patient_id=p_b.id,
        care_task_id=task_b.id,
        test_name="HbA1c + Comprehensive Renal & Electrolyte Panel",
        test_code="DIAG-ENDO-311",
        ordered_by="Dr. Kavitha Nair",
        due_by=now + timedelta(days=1),
        estimated_cost_inr=3400,
        status="ASSISTANCE_REQUESTED",
        facility_location="Central Diagnostics Lab - Ground Floor",
        notes="Flagged for Hospital Diagnostic Subsidy Program verification.",
    )
    db.add(diag_b)
    db.flush()

    conv_b = PatientConversation(
        hospital_id=hospital.id,
        patient_id=p_b.id,
        channel="whatsapp",
        provider="local_simulator",
        is_simulated=True,
        external_thread_id="sim-thread-meenakshi-02",
        language="en",
        status="ESCALATED",
        last_message_at=now - timedelta(hours=1, minutes=20),
    )
    db.add(conv_b)
    db.flush()

    wf_b = AgentWorkflow(
        hospital_id=hospital.id,
        patient_id=p_b.id,
        care_task_id=task_b.id,
        conversation_id=conv_b.id,
        scenario_type="FINANCIAL_BARRIER",
        current_state="ACTION_PENDING_APPROVAL",
        barrier_category="FINANCIAL",
        recommended_action="Verify eligibility for Hospital Diagnostic Subsidy Program and schedule lab slot.",
        attempt_count=1,
        next_follow_up_at=now + timedelta(hours=22),
        integration_mode="local_simulator",
        created_at=now - timedelta(hours=4),
    )
    db.add(wf_b)
    db.flush()

    sr_b = SupportRequest(
        hospital_id=hospital.id,
        patient_id=p_b.id,
        care_task_id=task_b.id,
        workflow_id=wf_b.id,
        category="FINANCIAL_ASSISTANCE",
        program_code="HOSP_CHARITY_FUND",
        summary="Patient requested billing assistance review for Rs 3,400 post-discharge diagnostic panel.",
        details={"estimated_cost_inr": 3400, "patient_not_promised_approval": True},
        status="PENDING_REVIEW",
    )
    db.add(sr_b)
    db.flush()

    db.add_all([
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_b.id,
            workflow_id=wf_b.id,
            sender_type="AGENT",
            body="Namaste Meenakshi, your post-discharge HbA1c + Renal Function Panel is still pending. Are you facing any difficulty completing this test?",
            delivery_status="SIMULATED",
            created_at=now - timedelta(hours=4),
        ),
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_b.id,
            workflow_id=wf_b.id,
            sender_type="PATIENT",
            body="After hospitalization expenses I cannot afford Rs 3,400 right now. Is there any subsidy or payment plan available?",
            delivery_status="RECEIVED",
            created_at=now - timedelta(hours=1, minutes=30),
        ),
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_b.id,
            workflow_id=wf_b.id,
            sender_type="AGENT",
            body="Thank you for sharing openly. Our hospital has programs that can be explored (Hospital Diagnostic Subsidy Program, Government Scheme Pre-Verification, Zero-Interest Split Payment Plan), subject to eligibility review. I have logged a support request and connected your case to a care coordinator.",
            delivery_status="SIMULATED",
            created_at=now - timedelta(hours=1, minutes=20),
        ),
    ])

    db.add_all([
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_b.id,
            from_state=None,
            to_state="DETECTED",
            trigger_event="OVERDUE_DIAGNOSTIC_ORDER",
            actor_type="SYSTEM",
            summary="Detected overdue HbA1c + Renal diagnostic order.",
            duration_ms=21,
            created_at=now - timedelta(hours=4),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_b.id,
            from_state="DETECTED",
            to_state="PATIENT_CONTACTED",
            trigger_event="INITIAL_OUTREACH_SENT",
            actor_type="AGENT",
            summary="Sent proactive WhatsApp check-in regarding pending diagnostic panel.",
            duration_ms=98,
            created_at=now - timedelta(hours=3, minutes=59),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_b.id,
            from_state="PATIENT_CONTACTED",
            to_state="BARRIER_IDENTIFIED",
            trigger_event="PATIENT_REPLIED",
            actor_type="AGENT",
            summary="Identified financial affordability barrier (Rs 3,400 diagnostic panel).",
            duration_ms=35,
            created_at=now - timedelta(hours=1, minutes=30),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_b.id,
            from_state="BARRIER_IDENTIFIED",
            to_state="ACTION_PENDING_APPROVAL",
            trigger_event="FINANCIAL_ASSISTANCE_PENDING_COORDINATOR",
            actor_type="AGENT",
            summary="Created verified support request, flagged diagnostic order, scheduled 24h follow-up, and escalated to coordinator.",
            duration_ms=89,
            created_at=now - timedelta(hours=1, minutes=20),
        ),
    ])

    db.add(
        Escalation(
            hospital_id=hospital.id,
            patient_id=p_b.id,
            care_task_id=task_b.id,
            workflow_id=wf_b.id,
            assigned_to_user_id=coordinator.id,
            category="FINANCIAL_BARRIER",
            severity="HIGH",
            status="PENDING",
            reason="Patient cannot afford Rs 3,400 post-discharge diagnostic panel out of pocket.",
            conversation_summary="[PATIENT] After hospitalization expenses I cannot afford Rs 3,400 right now. Is there any subsidy or payment plan available?",
            agent_actions_taken=[
                "Identified financial barrier without promising unverified aid",
                "Created SupportRequest linked to hospital-approved subsidy program",
                "Flagged DiagnosticOrder for coordinator scheduling & scheduled 24h follow-up",
            ],
            recommended_next_action="Approve Hospital Diagnostic Subsidy Program (50% subsidy) and notify patient to visit Central Diagnostics Lab.",
            proposed_action_payload={
                "action": "APPROVE_FINANCIAL_ASSISTANCE",
                "support_request_id": str(sr_b.id),
                "diagnostic_order_id": str(diag_b.id),
                "program_code": "HOSP_CHARITY_FUND",
            },
            created_at=now - timedelta(hours=1, minutes=20),
        )
    )

    # --- Seed Scenario C (CRITICAL Urgent Symptom Escalation) ---
    p_c = patients["SYN-2026-0103"]
    task_c = CareTask(
        hospital_id=hospital.id,
        patient_id=p_c.id,
        care_plan_id=care_plans["SYN-2026-0103"].id,
        assigned_coordinator_id=clinician.id,
        task_type="SYMPTOM_CHECKIN",
        title="48-Hour Post-Discharge Respiratory Symptom Check-In",
        description="Urgent escalation triggered after patient reported chest pain and breathlessness.",
        due_date=now - timedelta(hours=1),
        priority="URGENT",
        status="ESCALATED",
        barrier_category="SYMPTOM_ALERT",
        barrier_summary="Red-flag symptoms detected: chest_pain, shortness_of_breath",
        created_at=now - timedelta(hours=3),
    )
    db.add(task_c)
    db.flush()

    conv_c = PatientConversation(
        hospital_id=hospital.id,
        patient_id=p_c.id,
        channel="whatsapp",
        provider="local_simulator",
        is_simulated=True,
        external_thread_id="sim-thread-harpreet-03",
        language="hi",
        status="ESCALATED",
        last_message_at=now - timedelta(minutes=35),
    )
    db.add(conv_c)
    db.flush()

    wf_c = AgentWorkflow(
        hospital_id=hospital.id,
        patient_id=p_c.id,
        care_task_id=task_c.id,
        conversation_id=conv_c.id,
        scenario_type="SYMPTOM_CHECKIN",
        current_state="ESCALATED",
        barrier_category="SYMPTOM_ALERT",
        recommended_action="Immediate clinician phone triage and emergency access verification.",
        attempt_count=1,
        integration_mode="local_simulator",
        created_at=now - timedelta(hours=2),
    )
    db.add(wf_c)
    db.flush()

    db.add_all([
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_c.id,
            workflow_id=wf_c.id,
            sender_type="AGENT",
            body="Namaste Harpreet ji, Sahyadri Care Institute se 48-hour post-discharge check-in hai. Aaj aapki tabiyat kaisi hai?",
            delivery_status="SIMULATED",
            created_at=now - timedelta(hours=1),
        ),
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_c.id,
            workflow_id=wf_c.id,
            sender_type="PATIENT",
            body="Subah se seene mein dard aur saans phool rahi hai thoda chalne par bhi.",
            delivery_status="RECEIVED",
            created_at=now - timedelta(minutes=36),
        ),
        ConversationMessage(
            hospital_id=hospital.id,
            conversation_id=conv_c.id,
            workflow_id=wf_c.id,
            sender_type="AGENT",
            body="IMPORTANT / URGENT: Aapne jo lakshan bataye hain unke liye turant doctor ki dekhrekh zaroori hai. Kripya intezaar na karein — turant najdeeki Emergency Department jayein ya 108 / 112 par call karein. Hospital Emergency Desk: +91-80-4000-1080. Maine aapki clinical care team ko tatkaal alert bhej diya hai.",
            delivery_status="SIMULATED",
            created_at=now - timedelta(minutes=35),
        ),
    ])

    db.add_all([
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_c.id,
            from_state=None,
            to_state="DETECTED",
            trigger_event="SCHEDULED_SYMPTOM_CHECKIN",
            actor_type="SYSTEM",
            summary="Initiated 48-hour post-discharge respiratory check-in.",
            duration_ms=18,
            created_at=now - timedelta(hours=1),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_c.id,
            from_state="DETECTED",
            to_state="PATIENT_CONTACTED",
            trigger_event="INITIAL_OUTREACH_SENT",
            actor_type="AGENT",
            summary="Sent Hindi post-discharge symptom check-in via WhatsApp.",
            duration_ms=94,
            created_at=now - timedelta(minutes=59),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_c.id,
            from_state="PATIENT_CONTACTED",
            to_state="BARRIER_IDENTIFIED",
            trigger_event="RED_FLAG_SYMPTOM_DETECTED",
            actor_type="AGENT",
            summary="Deterministic safety filter matched chest_pain & shortness_of_breath (Hindi). Sent immediate emergency guidance.",
            duration_ms=6,
            created_at=now - timedelta(minutes=36),
        ),
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_c.id,
            from_state="BARRIER_IDENTIFIED",
            to_state="ESCALATED",
            trigger_event="CLINICAL_TEAM_NOTIFIED",
            actor_type="AGENT",
            summary="Raised CRITICAL clinical escalation for Dr. Vikram Menon; zero clinical diagnosis issued.",
            duration_ms=41,
            created_at=now - timedelta(minutes=35),
        ),
    ])

    db.add(
        Escalation(
            hospital_id=hospital.id,
            patient_id=p_c.id,
            care_task_id=task_c.id,
            workflow_id=wf_c.id,
            assigned_to_user_id=clinician.id,
            category="CLINICAL_SYMPTOM_URGENT",
            severity="CRITICAL",
            status="PENDING",
            reason="Patient reported chest pain (seene mein dard) and shortness of breath (saans phool rahi hai) 72h post-pneumonia discharge.",
            conversation_summary="[PATIENT] Subah se seene mein dard aur saans phool rahi hai thoda chalne par bhi.",
            agent_actions_taken=[
                "Triggered deterministic clinical red-flag safety filter in 6ms (no AI delay)",
                "Dispatched immediate emergency care guidance (108/112 + Hospital Emergency Desk) in Hindi",
                "Preserved full transcript without diagnosing or prescribing",
            ],
            recommended_next_action="Immediate clinician callback to Harpreet Singh Gill to confirm emergency evaluation.",
            proposed_action_payload={"flags": ["chest_pain", "shortness_of_breath"], "requires_clinician_acknowledgement": True},
            created_at=now - timedelta(minutes=35),
        )
    )

    # --- Seed Additional Active + Resolved Care Tasks & Historical Workflows (for rich DB-derived analytics) ---
    p_d = patients["SYN-2026-0104"]
    p_e = patients["SYN-2026-0105"]
    p_f = patients["SYN-2026-0106"]

    task_d = CareTask(
        hospital_id=hospital.id,
        patient_id=p_d.id,
        care_plan_id=care_plans["SYN-2026-0104"].id,
        assigned_coordinator_id=coordinator.id,
        task_type="FOLLOW_UP_APPOINTMENT",
        title="Day-10 Orthopedic Suture Check & Mobility Review",
        description="Upcoming post-arthroplasty wound & mobility follow-up.",
        due_date=now + timedelta(days=2),
        priority="MEDIUM",
        status="PENDING",
        created_at=now - timedelta(days=2),
    )
    task_e = CareTask(
        hospital_id=hospital.id,
        patient_id=p_e.id,
        care_plan_id=care_plans["SYN-2026-0105"].id,
        assigned_coordinator_id=coordinator.id,
        task_type="DIAGNOSTIC_TEST",
        title="Day-7 Serum Electrolytes & Potassium Check",
        description="Routine post-discharge electrolyte panel following diuretic adjustment.",
        due_date=now + timedelta(days=1),
        priority="MEDIUM",
        status="MISSED",
        created_at=now - timedelta(days=1),
    )
    task_f_resolved = CareTask(
        hospital_id=hospital.id,
        patient_id=p_f.id,
        care_plan_id=care_plans["SYN-2026-0106"].id,
        assigned_coordinator_id=coordinator.id,
        task_type="FOLLOW_UP_APPOINTMENT",
        title="Day-7 Laparoscopic Wound Check",
        description="Rescheduled via JeevanSetu autonomous workflow and completed.",
        due_date=now - timedelta(days=3),
        priority="LOW",
        status="RESOLVED",
        barrier_category="AVAILABILITY",
        barrier_summary="Requested evening slot due to family caregiver availability.",
        resolution_notes="Rescheduled to 5:00 PM slot; patient attended and cleared.",
        resolved_at=now - timedelta(days=2),
        created_at=now - timedelta(days=4),
    )
    task_d_resolved = CareTask(
        hospital_id=hospital.id,
        patient_id=p_d.id,
        care_plan_id=care_plans["SYN-2026-0104"].id,
        assigned_coordinator_id=coordinator.id,
        task_type="MEDICATION_CHECKIN",
        title="Day-3 Anticoagulant Adherence Verification",
        description="Confirmed daily dosing understanding and refill availability.",
        due_date=now - timedelta(days=4),
        priority="MEDIUM",
        status="RESOLVED",
        resolution_notes="Patient confirmed adherence via WhatsApp check-in.",
        resolved_at=now - timedelta(days=3),
        created_at=now - timedelta(days=5),
    )
    task_e_resolved = CareTask(
        hospital_id=hospital.id,
        patient_id=p_e.id,
        care_plan_id=care_plans["SYN-2026-0105"].id,
        assigned_coordinator_id=coordinator.id,
        task_type="SYMPTOM_CHECKIN",
        title="48-Hour Blood Pressure & Edema Check-In",
        description="Routine post-discharge symptom check-in.",
        due_date=now - timedelta(days=2),
        priority="MEDIUM",
        status="RESOLVED",
        resolution_notes="No red-flag symptoms reported; home BP log within discharge parameters.",
        resolved_at=now - timedelta(days=1),
        created_at=now - timedelta(days=3),
    )
    db.add_all([task_d, task_e, task_f_resolved, task_d_resolved, task_e_resolved])
    db.flush()

    # Upcoming confirmed appointments
    db.add_all([
        Appointment(
            hospital_id=hospital.id,
            patient_id=p_d.id,
            care_task_id=task_d.id,
            department="Orthopedics",
            clinician_name="Dr. Arvind Rao",
            location="Ortho & Rehab Wing A - Room 112",
            scheduled_at=now + timedelta(days=2, hours=3),
            status="CONFIRMED",
        ),
        Appointment(
            hospital_id=hospital.id,
            patient_id=p_e.id,
            department="Internal Medicine",
            clinician_name="Dr. Sunita Deshmukh",
            location="General Medicine OPD - Room 108",
            scheduled_at=now + timedelta(days=3, hours=1),
            status="SCHEDULED",
        ),
        DiagnosticOrder(
            hospital_id=hospital.id,
            patient_id=p_e.id,
            care_task_id=task_e.id,
            test_name="Serum Electrolytes & Creatinine Panel",
            test_code="DIAG-MED-205",
            ordered_by="Dr. Sunita Deshmukh",
            due_by=now + timedelta(days=1),
            estimated_cost_inr=1200,
            status="ORDERED",
            facility_location="Central Diagnostics Lab - Ground Floor",
        ),
    ])

    # Historical resolved workflow for Savita Kulkarni
    wf_f = AgentWorkflow(
        hospital_id=hospital.id,
        patient_id=p_f.id,
        care_task_id=task_f_resolved.id,
        scenario_type="MISSED_APPOINTMENT",
        current_state="RESOLVED",
        barrier_category="AVAILABILITY",
        recommended_action="Rescheduled Day-7 surgical review to evening OPD slot.",
        attempt_count=1,
        completed_at=now - timedelta(days=2),
        integration_mode="local_simulator",
        created_at=now - timedelta(days=4),
    )
    db.add(wf_f)
    db.flush()
    db.add(
        WorkflowExecution(
            hospital_id=hospital.id,
            workflow_id=wf_f.id,
            from_state="VERIFICATION_PENDING",
            to_state="RESOLVED",
            trigger_event="CARE_GAP_RESOLVED",
            actor_type="COORDINATOR",
            actor_id=str(coordinator.id),
            summary="Evening surgical follow-up completed and care gap closed.",
            duration_ms=48,
            created_at=now - timedelta(days=2),
        )
    )

    # Seed notifications & audit log entries
    db.add_all([
        Notification(
            hospital_id=hospital.id,
            recipient_user_id=clinician.id,
            severity="CRITICAL",
            title="CRITICAL Escalation: Harpreet Singh Gill (Clinical Symptom Urgent)",
            message="Patient reported chest pain and shortness of breath in Hindi. Emergency guidance dispatched immediately.",
            link_url="/escalations",
        ),
        Notification(
            hospital_id=hospital.id,
            recipient_user_id=coordinator.id,
            severity="WARNING",
            title="Approval Pending: Arjun Deshmukh Cardiology Reschedule",
            message="Patient confirmed afternoon Cardiology slot Option 1. Review and approve in Escalations.",
            link_url="/escalations",
        ),
        AuditLog(
            hospital_id=hospital.id,
            actor_user_id=admin.id,
            actor_type="SYSTEM",
            action="SYNTHETIC_DEMO_SEED_INITIALIZED",
            entity_type="Hospital",
            entity_id=str(hospital.id),
            outcome="SUCCESS",
            metadata_json={"synthetic_patients": len(patients), "hospital_code": hospital.code},
        ),
    ])

    db.commit()
    return hospital
