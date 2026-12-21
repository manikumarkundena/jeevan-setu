import { CalendarCheck, CreditCard, ShieldAlert } from "lucide-react";

export type ScenarioId = "missed" | "financial" | "symptom";

export interface ScenarioMessage {
  from: "AGENT" | "PATIENT" | "SYSTEM";
  time: string;
  text: string;
}

export interface ScenarioToolCall {
  name: string;
  latency: string;
  output: string;
  statusAtStage: "SUCCEEDED" | "PENDING_APPROVAL" | "TRIGGERED";
}

export interface ScenarioStage {
  num: string;
  label: string;
  stateCode: string;
  eventTitle: string;
  eventSummary: string;
  activePillar: "hospital" | "whatsapp" | "patient" | "appointments" | "coordinator" | "clinical";
  messagesAdded: ScenarioMessage[];
  toolCall: ScenarioToolCall;
  approvalBadge: string;
  auditEvent: string;
}

export interface UnifiedScenario {
  id: ScenarioId;
  tabLabel: string;
  patient: string;
  mrn: string;
  department: string;
  barrier: string;
  icon: typeof CalendarCheck;
  accent: string;
  softBg: string;
  border: string;
  completionLabel: string;
  stages: ScenarioStage[];
}

export const UNIFIED_SCENARIOS: UnifiedScenario[] = [
  {
    id: "missed",
    tabLabel: "A. Missed Follow-Up",
    patient: "Arjun Deshmukh",
    mrn: "SYN-2026-0101",
    department: "Cardiology OPD · Post-Angioplasty",
    barrier: "Availability Conflict",
    icon: CalendarCheck,
    accent: "#087F5B",
    softBg: "#E9F5EE",
    border: "#B7DFC8",
    completionLabel: "Care Gap Resolved",
    stages: [
      {
        num: "01",
        label: "Detect",
        stateCode: "DETECTED",
        eventTitle: "Missed Day-7 Cardiology Follow-Up Identified",
        eventSummary:
          "OPD slot closed without patient check-in. Persistent care workflow created and linked to discharge record.",
        activePillar: "hospital",
        messagesAdded: [
          {
            from: "SYSTEM",
            time: "09:05 AM",
            text: "CareTask #CT-4082 flagged MISSED · Workflow instantiated.",
          },
        ],
        toolCall: {
          name: "get_patient_context",
          latency: "14ms",
          output: '{"mrn":"SYN-2026-0101","dept":"Cardiology","risk":"HIGH"}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Monitoring active",
        auditEvent: "WORKFLOW_STATE_DETECTED · Tenant verified",
      },
      {
        num: "02",
        label: "Engage",
        stateCode: "PATIENT_CONTACTED",
        eventTitle: "Empathetic WhatsApp Outreach Sent",
        eventSummary:
          "Reached out via Kipps.AI channel asking what prevented attendance instead of sending a one-way reminder.",
        activePillar: "whatsapp",
        messagesAdded: [
          {
            from: "AGENT",
            time: "09:06 AM",
            text: "Namaste Arjun, we noticed you missed your 7-day Cardiology review. Was there a timing or transport hurdle we can help solve?",
          },
        ],
        toolCall: {
          name: "get_care_plan",
          latency: "19ms",
          output: '{"pathway":"30-Day Post-PCI","red_flags":3}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Awaiting reply",
        auditEvent: "OUTREACH_DISPATCHED · Demo Mode",
      },
      {
        num: "03",
        label: "Barrier",
        stateCode: "BARRIER_IDENTIFIED",
        eventTitle: "Morning Shift Conflict Classified",
        eventSummary:
          "Patient explained work timing prevented attendance. Intent extracted as AVAILABILITY with afternoon preference.",
        activePillar: "patient",
        messagesAdded: [
          {
            from: "PATIENT",
            time: "11:02 AM",
            text: "Couldn't take leave during morning shift. Tomorrow afternoon works much better.",
          },
        ],
        toolCall: {
          name: "classify_patient_barrier",
          latency: "8ms",
          output: '{"barrier":"AVAILABILITY","window":"afternoon"}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Barrier mapped",
        auditEvent: "BARRIER_CLASSIFIED · AVAILABILITY",
      },
      {
        num: "04",
        label: "Coordinate",
        stateCode: "ACTION_PLANNED",
        eventTitle: "Verified Afternoon Slots Offered & Selected",
        eventSummary:
          "Queried available Cardiology OPD schedule and sent 3 non-conflicting slots. Patient picked Option 1.",
        activePillar: "appointments",
        messagesAdded: [
          {
            from: "AGENT",
            time: "11:03 AM",
            text: "Option 1: Tomorrow 2:00 PM with Dr. Meera Krishnan (Wing B, Room 204). Reply Option 1 to reserve.",
          },
          {
            from: "PATIENT",
            time: "11:05 AM",
            text: "Option 1 works well for me, please book it.",
          },
        ],
        toolCall: {
          name: "get_available_appointments",
          latency: "22ms",
          output: '{"department":"Cardiology","slots":3,"selected":1}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Slot selected",
        auditEvent: "SLOTS_OFFERED · Patient confirmed Option 1",
      },
      {
        num: "05",
        label: "Escalate / Approve",
        stateCode: "ACTION_PENDING_APPROVAL",
        eventTitle: "Coordinator Policy Approval Gate",
        eventSummary:
          "Hospital policy requires coordinator approval before finalizing rescheduled bookings. AI cannot bypass it.",
        activePillar: "coordinator",
        messagesAdded: [
          {
            from: "AGENT",
            time: "11:06 AM",
            text: "Reserved Tomorrow 2:00 PM and routed to our care coordinator for quick confirmation.",
          },
        ],
        toolCall: {
          name: "request_appointment_booking",
          latency: "31ms",
          output: '{"status":"PENDING_APPROVAL","human_gate":true}',
          statusAtStage: "PENDING_APPROVAL",
        },
        approvalBadge: "Approval required",
        auditEvent: "ESCALATION_CREATED · APPOINTMENT_APPROVAL",
      },
      {
        num: "06",
        label: "Confirm",
        stateCode: "RESOLVED",
        eventTitle: "Booking Confirmed & Care Gap Closed",
        eventSummary:
          "Priya Deshpande approved the slot. Confirmation dispatched on WhatsApp and immutable audit record completed.",
        activePillar: "whatsapp",
        messagesAdded: [
          {
            from: "AGENT",
            time: "11:12 AM",
            text: "Confirmed! Your Cardiology review is set for Tomorrow 2:00 PM with Dr. Meera Krishnan (Wing B, Room 204).",
          },
        ],
        toolCall: {
          name: "update_workflow_status",
          latency: "16ms",
          output: '{"state":"RESOLVED","audit_logged":true}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Approved & closed",
        auditEvent: "WORKFLOW_STATE_RESOLVED · Receipt sent",
      },
    ],
  },
  {
    id: "financial",
    tabLabel: "B. Financial Barrier",
    patient: "Meenakshi Sundaram",
    mrn: "SYN-2026-0102",
    department: "Endocrinology · Diagnostic Lab",
    barrier: "Diagnostic Affordability",
    icon: CreditCard,
    accent: "#9A6910",
    softBg: "#FDF7E8",
    border: "#F0D8A3",
    completionLabel: "Support Coordinated",
    stages: [
      {
        num: "01",
        label: "Detect",
        stateCode: "DETECTED",
        eventTitle: "Overdue HbA1c + Renal Diagnostic Panel",
        eventSummary:
          "Prescribed diagnostic blood panel (est. ₹3,400) remained uncompleted past its discharge target window.",
        activePillar: "hospital",
        messagesAdded: [
          {
            from: "SYSTEM",
            time: "10:00 AM",
            text: "DiagnosticOrder #DIAG-ENDO-311 overdue · Workflow initiated.",
          },
        ],
        toolCall: {
          name: "get_pending_tasks",
          latency: "12ms",
          output: '{"type":"DIAGNOSTIC_TEST","est_cost_inr":3400}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Monitoring active",
        auditEvent: "WORKFLOW_STATE_DETECTED · Lab overdue",
      },
      {
        num: "02",
        label: "Engage",
        stateCode: "PATIENT_CONTACTED",
        eventTitle: "Respectful Cost & Prep Check-In",
        eventSummary:
          "Initiated a private WhatsApp check-in asking about affordability, timing, or fasting instructions.",
        activePillar: "whatsapp",
        messagesAdded: [
          {
            from: "AGENT",
            time: "10:02 AM",
            text: "Namaste Meenakshi, your HbA1c + Renal Panel is still pending. Are you facing any cost or scheduling hurdle?",
          },
        ],
        toolCall: {
          name: "get_patient_context",
          latency: "15ms",
          output: '{"mrn":"SYN-2026-0102","lang":"en"}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Awaiting reply",
        auditEvent: "OUTREACH_DISPATCHED · Demo Mode",
      },
      {
        num: "03",
        label: "Barrier",
        stateCode: "BARRIER_IDENTIFIED",
        eventTitle: "Out-of-Pocket Affordability Barrier",
        eventSummary:
          "Patient reported cost difficulty. JeevanSetu never invents grants or promises unverified financial aid.",
        activePillar: "patient",
        messagesAdded: [
          {
            from: "PATIENT",
            time: "12:18 PM",
            text: "After hospital bills I cannot afford ₹3,400 right now. Is there any assistance or installment option?",
          },
        ],
        toolCall: {
          name: "classify_patient_barrier",
          latency: "7ms",
          output: '{"barrier":"FINANCIAL","unverified_promise":false}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Barrier mapped",
        auditEvent: "BARRIER_CLASSIFIED · FINANCIAL",
      },
      {
        num: "04",
        label: "Coordinate",
        stateCode: "ACTION_PLANNED",
        eventTitle: "Approved Assistance Programs Verified",
        eventSummary:
          "Checked strictly against hospital-configured programs (Diagnostic Subsidy, Split Payment Plan) and opened a support request.",
        activePillar: "hospital",
        messagesAdded: [
          {
            from: "AGENT",
            time: "12:19 PM",
            text: "Our hospital has programs that can be reviewed (Diagnostic Subsidy Program, Split Payment Plan), subject to eligibility. I opened a support request.",
          },
        ],
        toolCall: {
          name: "create_support_request",
          latency: "26ms",
          output: '{"program":"HOSP_CHARITY_FUND","policy_verified":true}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Eligibility check",
        auditEvent: "SUPPORT_REQUEST_CREATED · HOSP_CHARITY_FUND",
      },
      {
        num: "05",
        label: "Escalate / Approve",
        stateCode: "ACTION_PENDING_APPROVAL",
        eventTitle: "Coordinator & Billing Desk Review",
        eventSummary:
          "Escalated as HIGH priority with a 24-hour follow-up timer so the patient never falls through the cracks.",
        activePillar: "coordinator",
        messagesAdded: [
          {
            from: "SYSTEM",
            time: "12:20 PM",
            text: "HIGH escalation queued · 24h automated follow-up scheduled.",
          },
        ],
        toolCall: {
          name: "create_escalation",
          latency: "29ms",
          output: '{"category":"FINANCIAL_BARRIER","followup_hours":24}',
          statusAtStage: "PENDING_APPROVAL",
        },
        approvalBadge: "Approval required",
        auditEvent: "ESCALATION_CREATED · FINANCIAL_BARRIER",
      },
      {
        num: "06",
        label: "Confirm",
        stateCode: "RESOLVED",
        eventTitle: "Subsidy Review Approved & Lab Coordinated",
        eventSummary:
          "Coordinator approved review and sent Central Diagnostics Desk instructions to the patient via WhatsApp.",
        activePillar: "whatsapp",
        messagesAdded: [
          {
            from: "AGENT",
            time: "01:05 PM",
            text: "Your assistance request has been reviewed and approved. Please visit Central Diagnostics Lab with your discharge sheet.",
          },
        ],
        toolCall: {
          name: "request_diagnostic_coordination",
          latency: "18ms",
          output: '{"order":"SCHEDULED","support":"APPROVED"}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Approved & closed",
        auditEvent: "WORKFLOW_STATE_RESOLVED · Lab coordinated",
      },
    ],
  },
  {
    id: "symptom",
    tabLabel: "C. Clinical Escalation",
    patient: "Harpreet Singh Gill",
    mrn: "SYN-2026-0103",
    department: "Pulmonology · Post-Pneumonia",
    barrier: "Urgent Symptom Alert",
    icon: ShieldAlert,
    accent: "#C44836",
    softBg: "#FDF0ED",
    border: "#F3C7BF",
    completionLabel: "Clinician Acknowledged",
    stages: [
      {
        num: "01",
        label: "Detect",
        stateCode: "DETECTED",
        eventTitle: "48-Hour Respiratory Check-In Activated",
        eventSummary:
          "Scheduled post-discharge check-in loaded with discharge-specific red-flag symptom triggers.",
        activePillar: "hospital",
        messagesAdded: [
          {
            from: "SYSTEM",
            time: "08:30 AM",
            text: "Red-flag triggers loaded: chest pain, shortness of breath, high fever.",
          },
        ],
        toolCall: {
          name: "get_patient_context",
          latency: "11ms",
          output: '{"lang":"hi","red_flag_triggers":3}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Safety loaded",
        auditEvent: "CHECKIN_INITIALIZED · Hindi preferred",
      },
      {
        num: "02",
        label: "Engage",
        stateCode: "PATIENT_CONTACTED",
        eventTitle: "Hindi Symptom Check-In Sent",
        eventSummary:
          "Dispatched accessible post-discharge check-in in Hindi on WhatsApp — zero portal login needed.",
        activePillar: "whatsapp",
        messagesAdded: [
          {
            from: "AGENT",
            time: "08:31 AM",
            text: "Namaste Harpreet ji, Sahyadri Care Institute se 48-hour check-in hai. Aaj aapki tabiyat kaisi hai?",
          },
        ],
        toolCall: {
          name: "send_whatsapp_outreach",
          latency: "84ms",
          output: '{"lang":"hi","channel":"demo_simulator"}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Awaiting reply",
        auditEvent: "OUTREACH_DISPATCHED · Hindi",
      },
      {
        num: "03",
        label: "Barrier",
        stateCode: "BARRIER_IDENTIFIED",
        eventTitle: "Red-Flag Guardrail Triggered in 6ms",
        eventSummary:
          "Deterministic safety check matched Hindi chest pain & breathlessness synchronously — never waits on an LLM.",
        activePillar: "patient",
        messagesAdded: [
          {
            from: "PATIENT",
            time: "08:52 AM",
            text: "Subah se seene mein dard aur saans phool rahi hai thoda chalne par bhi.",
          },
        ],
        toolCall: {
          name: "clinical_safety_guardrail",
          latency: "6ms",
          output: '{"flags":["chest_pain","breathlessness"],"diagnosis_issued":false}',
          statusAtStage: "TRIGGERED",
        },
        approvalBadge: "CRITICAL trigger",
        auditEvent: "SAFETY_GUARDRAIL_TRIGGERED · Zero AI diagnosis",
      },
      {
        num: "04",
        label: "Coordinate",
        stateCode: "URGENT_GUIDANCE_SENT",
        eventTitle: "Immediate Urgent-Care Guidance Sent",
        eventSummary:
          "Does NOT diagnose or prescribe. Immediately instructs emergency evaluation (108 / 112) and Hospital Desk.",
        activePillar: "whatsapp",
        messagesAdded: [
          {
            from: "AGENT",
            time: "08:52 AM",
            text: "URGENT: Kripya turant Emergency Department jayein ya 108 / 112 call karein. Helpline: +91-80-4000-1080. (No diagnosis issued.)",
          },
        ],
        toolCall: {
          name: "dispatch_urgent_guidance",
          latency: "42ms",
          output: '{"emergency":["108","112"],"prescription":false}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Emergency guided",
        auditEvent: "URGENT_GUIDANCE_SENT · No prescription",
      },
      {
        num: "05",
        label: "Escalate / Approve",
        stateCode: "ESCALATED",
        eventTitle: "CRITICAL Escalation Routed to Clinician",
        eventSummary:
          "Dr. Vikram Menon alerted immediately with the complete preserved Hindi transcript and context.",
        activePillar: "clinical",
        messagesAdded: [
          {
            from: "SYSTEM",
            time: "08:52 AM",
            text: "CRITICAL escalation assigned to Dr. Vikram Menon (Pulmonology).",
          },
        ],
        toolCall: {
          name: "create_escalation",
          latency: "29ms",
          output: '{"severity":"CRITICAL","assigned":"Dr. Vikram Menon"}',
          statusAtStage: "TRIGGERED",
        },
        approvalBadge: "Clinician alert",
        auditEvent: "ESCALATION_CREATED · CLINICAL_SYMPTOM_URGENT",
      },
      {
        num: "06",
        label: "Confirm",
        stateCode: "ACKNOWLEDGED",
        eventTitle: "Human Clinician Acknowledgement Recorded",
        eventSummary:
          "Authorized physician acknowledged the alert, telephoned patient, and logged ER triage referral.",
        activePillar: "clinical",
        messagesAdded: [
          {
            from: "SYSTEM",
            time: "08:56 AM",
            text: "Dr. Vikram Menon acknowledged CRITICAL escalation · Notes: ER triage advised.",
          },
        ],
        toolCall: {
          name: "record_clinician_ack",
          latency: "14ms",
          output: '{"status":"ACKNOWLEDGED","clinician_verified":true}',
          statusAtStage: "SUCCEEDED",
        },
        approvalBadge: "Human verified",
        auditEvent: "ESCALATION_ACKNOWLEDGE · Audit complete",
      },
    ],
  },
];
