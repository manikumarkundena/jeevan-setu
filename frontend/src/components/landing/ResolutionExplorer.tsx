"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  MessageSquare,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  UserCheck,
} from "lucide-react";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";

interface StageDetail {
  num: string;
  label: string;
  shortState: string;
  eventTitle: string;
  eventSummary: string;
  messages: Array<{ from: "AGENT" | "PATIENT" | "SYSTEM"; text: string; time: string }>;
  toolName: string;
  toolStatus: "SUCCEEDED" | "PENDING_APPROVAL" | "TRIGGERED";
  latency: string;
  payload: string;
  badgeText: string;
}

interface ScenarioConfig {
  id: "missed" | "financial" | "symptom";
  tabLabel: string;
  patient: string;
  mrn: string;
  department: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  softBg: string;
  border: string;
  stages: StageDetail[];
}

const SCENARIOS: ScenarioConfig[] = [
  {
    id: "missed",
    tabLabel: "A. Missed Follow-Up",
    patient: "Arjun Deshmukh",
    mrn: "SYN-2026-0101",
    department: "Cardiology OPD · Post-Angioplasty",
    icon: CalendarCheck,
    accent: "#087F5B",
    softBg: "#E9F5EE",
    border: "#B8DEC7",
    stages: [
      {
        num: "01",
        label: "Care Gap Detected",
        shortState: "DETECTED",
        eventTitle: "Missed Day-7 Cardiology Follow-Up Identified",
        eventSummary: "OPD check-in closed without patient arrival; persistent workflow instantiated.",
        messages: [
          {
            from: "SYSTEM",
            time: "09:05 AM",
            text: "CareTask #CT-4082 transitioned to MISSED · Triggered JeevanSetu resolution engine.",
          },
        ],
        toolName: "get_patient_context",
        toolStatus: "SUCCEEDED",
        latency: "14ms",
        payload: '{"mrn":"SYN-2026-0101","department":"Cardiology","risk_level":"HIGH"}',
        badgeText: "Workflow Initialized",
      },
      {
        num: "02",
        label: "Patient Contacted",
        shortState: "PATIENT_CONTACTED",
        eventTitle: "Empathetic WhatsApp Outreach Dispatched",
        eventSummary: "Reached out via Kipps.AI channel asking what prevented attendance instead of sending a blunt reminder.",
        messages: [
          {
            from: "AGENT",
            time: "09:06 AM",
            text: "Namaste Arjun, we noticed you missed your 7-day Cardiology review. Was there a timing or transport hurdle we can help resolve?",
          },
        ],
        toolName: "get_care_plan",
        toolStatus: "SUCCEEDED",
        latency: "19ms",
        payload: '{"pathway":"30-Day Post-PCI","red_flags":["chest pain","shortness of breath"]}',
        badgeText: "Awaiting Patient Reply",
      },
      {
        num: "03",
        label: "Barrier Identified",
        shortState: "BARRIER_IDENTIFIED",
        eventTitle: "Morning Work-Shift Conflict Classified",
        eventSummary: "Deterministic intent extraction categorized AVAILABILITY barrier and preferred afternoon window.",
        messages: [
          {
            from: "AGENT",
            time: "09:06 AM",
            text: "We noticed you missed your 7-day Cardiology review. Could you share what prevented attendance?",
          },
          {
            from: "PATIENT",
            time: "11:02 AM",
            text: "Couldn't take leave during morning shift. Tomorrow afternoon would work much better.",
          },
        ],
        toolName: "classify_patient_barrier",
        toolStatus: "SUCCEEDED",
        latency: "8ms",
        payload: '{"barrier":"AVAILABILITY","preferred_time_of_day":"afternoon","confidence":0.94}',
        badgeText: "Barrier: Availability",
      },
      {
        num: "04",
        label: "Action Planned",
        shortState: "ACTION_PLANNED",
        eventTitle: "Verified OPD Slots Offered on WhatsApp",
        eventSummary: "Queried Cardiology schedule avoiding already-booked windows and sent 3 selectable options.",
        messages: [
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
        toolName: "get_available_appointments",
        toolStatus: "SUCCEEDED",
        latency: "22ms",
        payload: '{"department":"Cardiology","window":"afternoon","slots_returned":3}',
        badgeText: "Patient Selected Option 1",
      },
      {
        num: "05",
        label: "Human Approval",
        shortState: "ACTION_PENDING_APPROVAL",
        eventTitle: "Coordinator Policy Approval Gate",
        eventSummary: "Hospital policy enforces human approval before confirming rescheduled appointments — AI arguments cannot bypass it.",
        messages: [
          {
            from: "AGENT",
            time: "11:06 AM",
            text: "Reserved Tomorrow 2:00 PM and routed to our care coordinator for quick confirmation.",
          },
        ],
        toolName: "request_appointment_booking",
        toolStatus: "PENDING_APPROVAL",
        latency: "31ms",
        payload: '{"status":"PENDING_APPROVAL","requires_human_approval":true,"slot":"2:00 PM"}',
        badgeText: "Pending Coordinator Sign-Off",
      },
      {
        num: "06",
        label: "Verified Closure",
        shortState: "RESOLVED",
        eventTitle: "Confirmed & Audit Trail Finalized",
        eventSummary: "Priya Deshpande approved slot; WhatsApp confirmation dispatched and care gap marked RESOLVED.",
        messages: [
          {
            from: "AGENT",
            time: "11:12 AM",
            text: "Good news Arjun! Your Cardiology review is confirmed for Tomorrow 2:00 PM with Dr. Meera Krishnan at Wing B, Room 204.",
          },
        ],
        toolName: "update_workflow_status",
        toolStatus: "SUCCEEDED",
        latency: "16ms",
        payload: '{"current_state":"RESOLVED","audit_logged":true,"care_gap_closed":true}',
        badgeText: "Care Gap Resolved",
      },
    ],
  },
  {
    id: "financial",
    tabLabel: "B. Financial Barrier",
    patient: "Meenakshi Sundaram",
    mrn: "SYN-2026-0102",
    department: "Endocrinology · Diagnostic Lab",
    icon: CreditCard,
    accent: "#B47A12",
    softBg: "#FDF7E8",
    border: "#F0D8A3",
    stages: [
      {
        num: "01",
        label: "Care Gap Detected",
        shortState: "DETECTED",
        eventTitle: "Overdue HbA1c + Renal Diagnostic Panel",
        eventSummary: "Ordered lab panel (₹3,400 est.) remained uncompleted 48h past recommended discharge milestone.",
        messages: [
          {
            from: "SYSTEM",
            time: "10:00 AM",
            text: "DiagnosticOrder #DIAG-ENDO-311 overdue · Initiated proactive coordination workflow.",
          },
        ],
        toolName: "get_pending_tasks",
        toolStatus: "SUCCEEDED",
        latency: "12ms",
        payload: '{"task_type":"DIAGNOSTIC_TEST","estimated_cost_inr":3400,"status":"OVERDUE"}',
        badgeText: "Overdue Lab Detected",
      },
      {
        num: "02",
        label: "Patient Contacted",
        shortState: "PATIENT_CONTACTED",
        eventTitle: "Respectful Diagnostic Check-In Sent",
        eventSummary: "Opened a private, stigma-free WhatsApp thread asking about cost, timing, or fasting instructions.",
        messages: [
          {
            from: "AGENT",
            time: "10:02 AM",
            text: "Namaste Meenakshi, your HbA1c + Renal Panel is still pending. Are you facing any cost or scheduling difficulty completing it?",
          },
        ],
        toolName: "get_patient_context",
        toolStatus: "SUCCEEDED",
        latency: "15ms",
        payload: '{"mrn":"SYN-2026-0102","preferred_language":"en","department":"Endocrinology"}',
        badgeText: "Outreach Delivered",
      },
      {
        num: "03",
        label: "Barrier Identified",
        shortState: "BARRIER_IDENTIFIED",
        eventTitle: "Out-of-Pocket Affordability Barrier",
        eventSummary: "Detected financial barrier without inventing grants or making unauthorized discount promises.",
        messages: [
          {
            from: "PATIENT",
            time: "12:18 PM",
            text: "After hospital bills I cannot afford ₹3,400 right now. Is there any subsidy or installment plan?",
          },
        ],
        toolName: "classify_patient_barrier",
        toolStatus: "SUCCEEDED",
        latency: "7ms",
        payload: '{"barrier":"FINANCIAL","confidence":0.95,"promised_aid":false}',
        badgeText: "Barrier: Financial",
      },
      {
        num: "04",
        label: "Action Planned",
        shortState: "ACTION_PLANNED",
        eventTitle: "Verified Programs Checked & Support Logged",
        eventSummary: "Validated against hospital policy programs only, flagged diagnostic order, and scheduled a 24h follow-up.",
        messages: [
          {
            from: "AGENT",
            time: "12:19 PM",
            text: "Our hospital has programs that can be reviewed (Diagnostic Subsidy Program, Split Payment Plan), subject to eligibility. I have opened a support request for our coordinator.",
          },
        ],
        toolName: "create_support_request",
        toolStatus: "SUCCEEDED",
        latency: "26ms",
        payload: '{"program_code":"HOSP_CHARITY_FUND","verified_against_policy":true}',
        badgeText: "Support Request Logged",
      },
      {
        num: "05",
        label: "Human Approval",
        shortState: "ACTION_PENDING_APPROVAL",
        eventTitle: "Billing & Coordinator Eligibility Review",
        eventSummary: "Escalated to Care Coordinator with 24-hour automated follow-up timer so the patient never falls through the cracks.",
        messages: [
          {
            from: "SYSTEM",
            time: "12:20 PM",
            text: "HIGH escalation queued · 24h follow-up scheduled via schedule_follow_up tool.",
          },
        ],
        toolName: "create_escalation",
        toolStatus: "PENDING_APPROVAL",
        latency: "29ms",
        payload: '{"category":"FINANCIAL_BARRIER","severity":"HIGH","followup_hours":24}',
        badgeText: "Awaiting Subsidy Approval",
      },
      {
        num: "06",
        label: "Verified Closure",
        shortState: "RESOLVED",
        eventTitle: "Subsidy Coordinated & Lab Scheduled",
        eventSummary: "Coordinator approved Diagnostic Subsidy Program review and notified patient with next lab desk instructions.",
        messages: [
          {
            from: "AGENT",
            time: "01:05 PM",
            text: "Your financial assistance request has been approved for review. Please visit Central Diagnostics Lab (Ground Floor) with your discharge sheet.",
          },
        ],
        toolName: "request_diagnostic_coordination",
        toolStatus: "SUCCEEDED",
        latency: "18ms",
        payload: '{"order_status":"SCHEDULED","support_status":"APPROVED","resolved":true}',
        badgeText: "Barrier Resolved",
      },
    ],
  },
  {
    id: "symptom",
    tabLabel: "C. Concerning Symptoms",
    patient: "Harpreet Singh Gill",
    mrn: "SYN-2026-0103",
    department: "Pulmonology · Post-Pneumonia",
    icon: ShieldAlert,
    accent: "#C94F3D",
    softBg: "#FDF0ED",
    border: "#F4C8C0",
    stages: [
      {
        num: "01",
        label: "Care Gap Detected",
        shortState: "DETECTED",
        eventTitle: "48-Hour Respiratory Check-In Due",
        eventSummary: "Scheduled high-risk post-COPD discharge safety check-in initiated automatically.",
        messages: [
          {
            from: "SYSTEM",
            time: "08:30 AM",
            text: "Scheduled check-in activated · Red-flag triggers loaded: chest pain, shortness of breath, high fever.",
          },
        ],
        toolName: "get_patient_context",
        toolStatus: "SUCCEEDED",
        latency: "11ms",
        payload: '{"language":"hi","red_flag_count":3,"risk_level":"CRITICAL_MONITOR"}',
        badgeText: "Check-In Active",
      },
      {
        num: "02",
        label: "Patient Contacted",
        shortState: "PATIENT_CONTACTED",
        eventTitle: "Hindi Symptom Check-In Sent",
        eventSummary: "Delivered concise, accessible Hindi WhatsApp prompt with zero app download needed.",
        messages: [
          {
            from: "AGENT",
            time: "08:31 AM",
            text: "Namaste Harpreet ji, Sahyadri Care Institute se 48-hour post-discharge check-in hai. Aaj aapki tabiyat kaisi hai?",
          },
        ],
        toolName: "send_whatsapp_outreach",
        toolStatus: "SUCCEEDED",
        latency: "84ms",
        payload: '{"language":"hi","channel":"kipps_whatsapp","stage":"initial_outreach"}',
        badgeText: "Sent in Hindi",
      },
      {
        num: "03",
        label: "Barrier Identified",
        shortState: "RED_FLAG_DETECTED",
        eventTitle: "Deterministic Red-Flag Guardrail Triggered",
        eventSummary: "Matched Hindi chest pain & breathlessness synchronously in 6ms — zero waiting on an LLM.",
        messages: [
          {
            from: "PATIENT",
            time: "08:52 AM",
            text: "Subah se seene mein dard aur saans phool rahi hai thoda chalne par bhi.",
          },
        ],
        toolName: "clinical_safety_guardrail",
        toolStatus: "TRIGGERED",
        latency: "6ms",
        payload: '{"matched":["chest_pain","shortness_of_breath"],"diagnosis_issued":false}',
        badgeText: "CRITICAL SAFETY TRIGGER",
      },
      {
        num: "04",
        label: "Action Planned",
        shortState: "URGENT_GUIDANCE_SENT",
        eventTitle: "Immediate Emergency Care Guidance Sent",
        eventSummary: "Refuses to diagnose or prescribe; immediately advises ER evaluation (108 / 112) and Hospital Emergency Desk.",
        messages: [
          {
            from: "AGENT",
            time: "08:52 AM",
            text: "URGENT: Kripya turant Emergency Department jayein ya 108 / 112 call karein. Hospital Emergency Desk: +91-80-4000-1080. (No diagnosis issued.)",
          },
        ],
        toolName: "dispatch_urgent_guidance",
        toolStatus: "SUCCEEDED",
        latency: "42ms",
        payload: '{"emergency_numbers":["108","112"],"clinical_prescription":false}',
        badgeText: "Emergency Guidance Sent",
      },
      {
        num: "05",
        label: "Human Approval",
        shortState: "ESCALATED",
        eventTitle: "CRITICAL Clinical Escalation Created",
        eventSummary: "Alerted Dr. Vikram Menon immediately with full multilingual transcript and zero AI modification.",
        messages: [
          {
            from: "SYSTEM",
            time: "08:52 AM",
            text: "CRITICAL escalation assigned to Dr. Vikram Menon · Pulmonology Clinical Reviewer.",
          },
        ],
        toolName: "create_escalation",
        toolStatus: "TRIGGERED",
        latency: "29ms",
        payload: '{"severity":"CRITICAL","category":"CLINICAL_SYMPTOM_URGENT"}',
        badgeText: "Urgent Clinician Alert",
      },
      {
        num: "06",
        label: "Verified Closure",
        shortState: "ACKNOWLEDGED",
        eventTitle: "Human Clinician Acknowledgement Logged",
        eventSummary: "Doctor acknowledged alert, called patient directly, and documented ER referral in immutable audit log.",
        messages: [
          {
            from: "SYSTEM",
            time: "08:56 AM",
            text: "Dr. Vikram Menon acknowledged CRITICAL escalation · Notes: Patient telephoned and directed to ER triage.",
          },
        ],
        toolName: "record_clinician_ack",
        toolStatus: "SUCCEEDED",
        latency: "14ms",
        payload: '{"status":"ACKNOWLEDGED","human_clinician_verified":true,"audit_logged":true}',
        badgeText: "Clinician Verified",
      },
    ],
  },
];

export function ResolutionExplorer() {
  const [scenarioId, setScenarioId] = useState<ScenarioConfig["id"]>("missed");
  const [stageIndex, setStageIndex] = useState(2);
  const [autoPlay, setAutoPlay] = useState(false);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId) || SCENARIOS[0];
  const stage = scenario.stages[stageIndex];
  const progressPct = Math.round(((stageIndex + 1) / scenario.stages.length) * 100);

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setStageIndex((prev) => {
        if (prev >= 5) {
          setAutoPlay(false);
          return 5;
        }
        return prev + 1;
      });
    }, 2400);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  const handleScenarioSwitch = (id: ScenarioConfig["id"]) => {
    setScenarioId(id);
    setStageIndex(0);
    setAutoPlay(false);
  };

  return (
    <div className="space-y-8">
      {/* Header + 3 Distinct Scenario Tabs */}
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#C5E3D2] bg-[#E9F5EE] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#087F5B]">
            <Bot className="h-3.5 w-3.5" />
            Interactive Resolution Walkthrough
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#103F33] sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
            Watch a care gap become a resolved outcome.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C6D64] font-secondary sm:text-base">
            Select a scenario and click any stage to inspect the exact WhatsApp message, typed tool
            invocation, policy gate, and verified state transition.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SCENARIOS.map((sc) => {
            const Icon = sc.icon;
            const active = sc.id === scenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleScenarioSwitch(sc.id)}
                style={
                  active
                    ? { backgroundColor: sc.accent, borderColor: sc.accent, color: "#FFFFFF" }
                    : undefined
                }
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "shadow-md"
                    : "border-[#D8E1DB] bg-white text-[#475950] hover:bg-[#FAF9F5]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {sc.tabLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Main Canvas */}
      <div className="overflow-hidden rounded-[28px] border border-[#D4E2D9] bg-white shadow-[0_24px_64px_-24px_rgba(16,63,51,0.16)]">
        {/* Top Context Strip + Auto-Play */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DFE7E1] bg-[#FAF9F5] px-6 py-4">
          <div className="flex items-center gap-3.5">
            <div
              style={{ backgroundColor: scenario.softBg, color: scenario.accent, borderColor: scenario.border }}
              className="flex h-11 w-11 items-center justify-center rounded-xl border text-sm font-bold"
            >
              {scenario.patient
                .split(" ")
                .slice(0, 2)
                .map((w) => w[0])
                .join("")}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold text-[#172820]">{scenario.patient}</span>
                <span className="rounded bg-white border border-[#DFE7E1] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#5C6D64]">
                  {scenario.mrn}
                </span>
                <span className="rounded-full bg-[#EAF2F8] px-2.5 py-0.5 text-[10px] font-bold text-[#1D4E75]">
                  Synthetic Demo
                </span>
              </div>
              <p className="text-xs text-[#5C6D64] font-secondary">{scenario.department}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-[#172820]">Progress: {progressPct}%</span>
            <button
              type="button"
              onClick={() => {
                if (stageIndex === 5 && !autoPlay) setStageIndex(0);
                setAutoPlay((p) => !p);
              }}
              style={{ backgroundColor: scenario.accent }}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
            >
              {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {autoPlay ? "Pause Flow" : "Play Sequence"}
            </button>
          </div>
        </div>

        {/* 6-Stage Interactive Pathway Nodes */}
        <div className="relative border-b border-[#DFE7E1] bg-white px-6 py-7">
          {/* Animated Connecting Progress Line */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute left-14 right-14 top-[50px] h-1 rounded-full bg-[#E6ECE7]"
          >
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: scenario.accent }}
              initial={false}
              animate={{ width: `${(stageIndex / 5) * 100}%` }}
              transition={{ duration: 0.45, ease: EASE_PREMIUM }}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {scenario.stages.map((st, idx) => {
              const isSelected = idx === stageIndex;
              const isCompleted = idx < stageIndex;
              return (
                <button
                  key={st.num}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setStageIndex(idx);
                  }}
                  className="group relative flex flex-col items-start lg:items-center text-left lg:text-center cursor-pointer"
                >
                  <motion.div
                    animate={{
                      scale: isSelected ? 1.1 : 1,
                    }}
                    transition={{ type: "spring", stiffness: 320, damping: 22 }}
                    style={{
                      backgroundColor: isSelected
                        ? scenario.accent
                        : isCompleted
                        ? scenario.softBg
                        : "#FFFFFF",
                      borderColor: isSelected || isCompleted ? scenario.accent : "#D5DFD8",
                      color: isSelected ? "#FFFFFF" : isCompleted ? scenario.accent : "#66756C",
                    }}
                    className="relative z-10 flex h-11 w-11 items-center justify-center rounded-2xl border-2 text-xs font-bold shadow-xs"
                  >
                    {isCompleted ? <CheckCircle2 className="h-4.5 w-4.5" /> : st.num}
                  </motion.div>
                  <span
                    className={`mt-2.5 text-xs font-bold transition-colors ${
                      isSelected ? "text-[#103F33]" : "text-[#5C6D64] group-hover:text-[#103F33]"
                    }`}
                  >
                    {st.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Detail Stage Panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${scenarioId}-${stage.num}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: EASE_PREMIUM }}
            className="grid grid-cols-1 divide-y divide-[#DFE7E1] lg:grid-cols-12 lg:divide-x lg:divide-y-0"
          >
            {/* Left: Event + Conversation */}
            <div className="min-w-0 p-5 sm:p-6 lg:col-span-6 bg-[#FAF9F5]/65">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  style={{
                    backgroundColor: scenario.softBg,
                    borderColor: scenario.border,
                    color: scenario.accent,
                  }}
                  className="rounded-full border px-3 py-0.5 font-mono text-[11px] font-bold"
                >
                  STAGE {stage.num} · {stage.shortState}
                </span>
                <span className="text-xs font-bold text-[#103F33]">{stage.badgeText}</span>
              </div>

              <h3 className="mt-4 text-xl font-bold text-[#103F33]">{stage.eventTitle}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475950] font-secondary">
                {stage.eventSummary}
              </p>

              <div className="mt-5 space-y-2.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5C6D64]">
                  <MessageSquare className="h-3.5 w-3.5" style={{ color: scenario.accent }} />
                  Corresponding Event / WhatsApp Exchange
                </span>

                {stage.messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex ${m.from === "PATIENT" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3 text-[13px] leading-relaxed ${
                        m.from === "PATIENT"
                          ? "rounded-tr-sm bg-[#087F5B] text-white"
                          : m.from === "SYSTEM"
                          ? "rounded-lg border border-[#C3DAEC] bg-[#EAF2F8] text-[#1D4E75] font-mono text-[11.5px]"
                          : "rounded-tl-sm border border-[#DFE7E1] bg-white text-[#172820] shadow-xs"
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-4 text-[10px] font-bold opacity-75">
                        <span>{m.from}</span>
                        <span>{m.time}</span>
                      </div>
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Tool Execution + Outcome State */}
            <div className="flex min-w-0 flex-col justify-between bg-white p-5 sm:p-6 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#172820]">
                    <Terminal className="h-4 w-4" style={{ color: scenario.accent }} />
                    Typed Tool Execution Record
                  </span>
                  <span className="rounded-full bg-[#E9F5EE] px-2.5 py-0.5 text-[11px] font-bold text-[#087F5B]">
                    Tenant Authz Verified
                  </span>
                </div>

                <div className="mt-4 rounded-2xl border border-[#DFE7E1] bg-[#FAF9F5] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <code className="text-sm font-bold text-[#103F33]">{stage.toolName}</code>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#5C6D64]">{stage.latency}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          stage.toolStatus === "TRIGGERED"
                            ? "bg-[#FDF0ED] text-[#B84130]"
                            : stage.toolStatus === "PENDING_APPROVAL"
                            ? "bg-[#FDF7E8] text-[#8E6113]"
                            : "bg-[#E9F5EE] text-[#087F5B]"
                        }`}
                      >
                        {stage.toolStatus}
                      </span>
                    </div>
                  </div>
                  <pre className="mt-3 overflow-x-auto rounded-xl border border-[#DFE7E1] bg-white p-3.5 font-mono text-xs text-[#2E463B]">
                    {stage.payload}
                  </pre>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: stage.toolStatus === "TRIGGERED" ? "#FDF0ED" : scenario.softBg,
                  borderColor: stage.toolStatus === "TRIGGERED" ? "#F4C8C0" : scenario.border,
                }}
                className="mt-6 flex items-center justify-between gap-3 rounded-2xl border px-5 py-4"
              >
                <div className="flex items-center gap-3">
                  {stage.toolStatus === "TRIGGERED" ? (
                    <AlertTriangle className="h-5 w-5 shrink-0 text-[#B84130]" />
                  ) : stage.num === "05" ? (
                    <UserCheck className="h-5 w-5 shrink-0" style={{ color: scenario.accent }} />
                  ) : (
                    <ShieldCheck className="h-5 w-5 shrink-0" style={{ color: scenario.accent }} />
                  )}
                  <div>
                    <p className="text-xs font-bold text-[#172820]">
                      Workflow State: {stage.shortState.replace(/_/g, " ")}
                    </p>
                    <p className="text-[11px] text-[#475950] font-secondary">
                      Step {stageIndex + 1} of 6 · Persisted with immutable audit entry
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#103F33]">{progressPct}%</span>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
