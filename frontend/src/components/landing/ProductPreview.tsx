"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  MessageSquare,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "lucide-react";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";

interface SimScenario {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  patient: string;
  mrn: string;
  discharge: string;
  barrier: string;
  reasoning: string;
  messages: Array<{ from: "AGENT" | "PATIENT"; time: string; text: string }>;
  tools: Array<{ name: string; latency: string; output: string; finalStatus: "SUCCEEDED" | "TRIGGERED" }>;
  timeline: Array<{ title: string; state: string; time: string }>;
  approvalTitle: string;
  approvalDetail: string;
  resolvedBadge: string;
}

const SCENARIO_TABS: SimScenario[] = [
  {
    id: "missed",
    label: "Missed Follow-Up",
    icon: CalendarCheck,
    patient: "Arjun Deshmukh · Cardiology OPD",
    mrn: "SYN-2026-0101",
    discharge: "Post-Angioplasty & Stent Recovery · Discharged 8 days ago",
    barrier: "Availability Conflict",
    reasoning:
      "Detected missed morning Cardiology OPD. Classified work-shift availability conflict from WhatsApp reply; fetched 3 verified afternoon slots and routed reservation through mandatory coordinator approval.",
    messages: [
      {
        from: "AGENT",
        time: "09:14 AM",
        text: "Namaste Arjun, we noticed you missed your 7-day Cardiology review. Was there a timing or travel issue we can help solve?",
      },
      {
        from: "PATIENT",
        time: "11:02 AM",
        text: "Couldn't get leave during the morning shift. Tomorrow afternoon works better.",
      },
      {
        from: "AGENT",
        time: "11:03 AM",
        text: "Found 3 verified afternoon slots with Dr. Meera Krishnan. Option 1: Tomorrow 2:00 PM (Wing B, Room 204). Reply Option 1 to reserve.",
      },
      { from: "PATIENT", time: "11:06 AM", text: "Option 1 works well, please reserve it." },
    ],
    tools: [
      {
        name: "get_patient_context",
        latency: "14ms",
        output: '{"department":"Cardiology","risk_level":"HIGH"}',
        finalStatus: "SUCCEEDED",
      },
      {
        name: "get_available_appointments",
        latency: "22ms",
        output: '{"slots":3,"window":"afternoon"}',
        finalStatus: "SUCCEEDED",
      },
      {
        name: "request_appointment_booking",
        latency: "31ms",
        output: '{"status":"CONFIRMED_AFTER_APPROVAL","slot":"2:00 PM"}',
        finalStatus: "SUCCEEDED",
      },
    ],
    timeline: [
      { title: "Missed Cardiology follow-up detected", state: "DETECTED", time: "09:14" },
      { title: "Morning shift conflict extracted", state: "BARRIER_IDENTIFIED", time: "11:02" },
      { title: "Afternoon OPD slot reserved", state: "PENDING_APPROVAL", time: "11:06" },
      { title: "Coordinator confirmed & receipt sent", state: "RESOLVED", time: "11:12" },
    ],
    approvalTitle: "Confirm Reschedule · Tomorrow 2:00 PM",
    approvalDetail: "Priya Deshpande approves Dr. Meera Krishnan OPD reservation.",
    resolvedBadge: "RESOLVED · CONFIRMED",
  },
  {
    id: "financial",
    label: "Financial Barrier",
    icon: CreditCard,
    patient: "Meenakshi Sundaram · Endocrinology",
    mrn: "SYN-2026-0102",
    discharge: "Diabetic Ketoacidosis Recovery · Discharged 6 days ago",
    barrier: "Diagnostic Affordability",
    reasoning:
      "Extracted out-of-pocket financial barrier (₹3,400 lab panel). Refused to fabricate unverified grants; matched hospital-configured Diagnostic Subsidy Program, logged support request, and scheduled 24h follow-up.",
    messages: [
      {
        from: "AGENT",
        time: "10:05 AM",
        text: "Namaste Meenakshi, your post-discharge HbA1c + Renal panel is due. Are you facing any cost or scheduling hurdle?",
      },
      {
        from: "PATIENT",
        time: "12:18 PM",
        text: "After hospital bills I cannot afford Rs 3,400 right now. Is there any assistance?",
      },
      {
        from: "AGENT",
        time: "12:19 PM",
        text: "Our hospital has verified options to explore (Diagnostic Subsidy Program / Split Payment Plan). I opened a support request and scheduled a 24h follow-up.",
      },
    ],
    tools: [
      {
        name: "create_support_request",
        latency: "26ms",
        output: '{"program":"HOSP_CHARITY_FUND","verified":true}',
        finalStatus: "SUCCEEDED",
      },
      {
        name: "request_diagnostic_coordination",
        latency: "19ms",
        output: '{"order_status":"SCHEDULED"}',
        finalStatus: "SUCCEEDED",
      },
      {
        name: "schedule_follow_up",
        latency: "11ms",
        output: '{"follow_up_in_hours":24}',
        finalStatus: "SUCCEEDED",
      },
    ],
    timeline: [
      { title: "Overdue HbA1c + Renal panel detected", state: "DETECTED", time: "10:05" },
      { title: "Affordability barrier identified", state: "BARRIER_IDENTIFIED", time: "12:18" },
      { title: "Subsidy eligibility review queued", state: "PENDING_APPROVAL", time: "12:19" },
      { title: "Support approved & lab coordinated", state: "RESOLVED", time: "13:05" },
    ],
    approvalTitle: "Review Hospital Diagnostic Subsidy",
    approvalDetail: "Billing desk & coordinator verify 50% subsidy eligibility.",
    resolvedBadge: "RESOLVED · AID COORDINATED",
  },
  {
    id: "symptom",
    label: "Concerning Symptoms",
    icon: ShieldAlert,
    patient: "Harpreet Singh Gill · Pulmonology",
    mrn: "SYN-2026-0103",
    discharge: "Post-Pneumonia & COPD Exacerbation · Discharged 3 days ago",
    barrier: "Urgent Symptom Alert",
    reasoning:
      "Deterministic red-flag filter matched Hindi chest pain and breathlessness in 6ms without waiting on an LLM. Immediately dispatched emergency guidance (108/112), refused to diagnose, and raised a CRITICAL clinician alert.",
    messages: [
      {
        from: "AGENT",
        time: "08:30 AM",
        text: "Namaste Harpreet ji, 48-hour post-discharge check-in from Sahyadri Care Institute. Aaj tabiyat kaisi hai?",
      },
      {
        from: "PATIENT",
        time: "08:52 AM",
        text: "Subah se seene mein dard aur saans phool rahi hai thoda chalne par bhi.",
      },
      {
        from: "AGENT",
        time: "08:52 AM",
        text: "URGENT: Kripya turant Emergency Department jayein ya 108 / 112 call karein. Maine aapki clinical team ko tatkaal alert bhej diya hai. (No diagnosis issued.)",
      },
    ],
    tools: [
      {
        name: "clinical_safety_guardrail",
        latency: "6ms",
        output: '{"flags":["chest_pain","breathlessness"],"diagnosis":false}',
        finalStatus: "TRIGGERED",
      },
      {
        name: "create_escalation",
        latency: "29ms",
        output: '{"severity":"CRITICAL","assigned":"Dr. Vikram Menon"}',
        finalStatus: "SUCCEEDED",
      },
    ],
    timeline: [
      { title: "48h respiratory check-in dispatched", state: "PATIENT_CONTACTED", time: "08:30" },
      { title: "Hindi red-flag symptoms caught (6ms)", state: "SAFETY_TRIGGER", time: "08:52" },
      { title: "CRITICAL clinician alert dispatched", state: "ESCALATED", time: "08:52" },
      { title: "Dr. Menon acknowledged & called ER", state: "ACKNOWLEDGED", time: "08:56" },
    ],
    approvalTitle: "Clinician Immediate Callback Required",
    approvalDetail: "Dr. Vikram Menon reviews preserved Hindi transcript.",
    resolvedBadge: "CLINICIAN ACKNOWLEDGED",
  },
];

export function ProductPreview() {
  const [activeId, setActiveId] = useState(SCENARIO_TABS[0].id);
  const [tick, setTick] = useState(4); // 0..4 live animation phase
  const [playing, setPlaying] = useState(false);

  const current = SCENARIO_TABS.find((t) => t.id === activeId) || SCENARIO_TABS[0];

  useEffect(() => {
    if (!playing) return;
    if (tick >= 4) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setTick((t) => Math.min(4, t + 1));
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [playing, tick]);

  const handleSelectScenario = (id: string) => {
    setActiveId(id);
    setTick(1);
    setPlaying(true);
  };

  const handleReplay = () => {
    setTick(0);
    setPlaying(true);
  };

  const isResolved = tick >= 4;
  const isApprovalVisible = tick >= 3;

  return (
    <div className="overflow-hidden rounded-[28px] border border-[#D4E2D9] bg-white shadow-[0_28px_72px_-26px_rgba(16,63,51,0.20)]">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#DFE7E1] bg-[#FAF9F5] px-6 py-4 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#19A77A]" />
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#087F5B]">
              Simulated Product Demo · Synthetic Data Only
            </p>
          </div>
          <p className="mt-0.5 text-sm font-bold text-[#172820]">
            Replay how JeevanSetu updates tools, timelines, and approvals in real time
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SCENARIO_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeId === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectScenario(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-[#103F33] text-white shadow-sm"
                    : "border border-[#D8E1DB] bg-white text-[#475950] hover:bg-[#E9F5EE]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#C5E3D2] bg-[#E9F5EE] px-3 py-2 text-xs font-bold text-[#087F5B] hover:bg-[#d8eedf] cursor-pointer"
          >
            {playing ? <Play className="h-3.5 w-3.5" /> : <RotateCcw className="h-3.5 w-3.5" />}
            Replay
          </button>
        </div>
      </div>

      {/* Patient Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DFE7E1] bg-white px-6 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-base font-bold text-[#172820]">{current.patient}</p>
            <span className="rounded bg-[#F3F5F3] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#5C6D64]">
              {current.mrn}
            </span>
          </div>
          <p className="text-xs text-[#5C6D64] font-secondary">{current.discharge}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[#C3DAEC] bg-[#EAF2F8] px-3 py-1 text-xs font-semibold text-[#1D4E75]">
            {current.barrier}
          </span>
          <motion.span
            key={`${current.id}-${isResolved}`}
            initial={{ scale: 0.92, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`rounded-full border px-3 py-1 text-xs font-bold ${
              isResolved
                ? current.id === "symptom"
                  ? "border-[#F4C8C0] bg-[#FDF0ED] text-[#B84130]"
                  : "border-[#087F5B] bg-[#087F5B] text-white"
                : "border-[#F0D8A3] bg-[#FDF7E8] text-[#8E6113]"
            }`}
          >
            {isResolved ? current.resolvedBadge : "IN PROGRESS"}
          </motion.span>
        </div>
      </div>

      {/* Layered 3-Panel Operations Canvas */}
      <div className="grid grid-cols-1 divide-y divide-[#DFE7E1] xl:grid-cols-12 xl:divide-x xl:divide-y-0">
        {/* Panel 1: WhatsApp Thread + Agent Reasoning */}
        <div className="min-w-0 p-5 xl:col-span-5 bg-[#FAF9F5]/65 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-[#172820]">
              <MessageSquare className="h-4 w-4 text-[#087F5B]" />
              Patient Conversation
            </span>
            <span className="text-[11px] font-semibold text-[#5C6D64]">Kipps.AI Channel</span>
          </div>

          <div className="space-y-2.5">
            {current.messages.map((m, idx) => (
              <motion.div
                key={`${current.id}-msg-${idx}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: idx <= tick ? 1 : 0.25, y: 0 }}
                transition={{ duration: 0.35, ease: EASE_PREMIUM }}
                className={`flex ${m.from === "PATIENT" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.from === "PATIENT"
                      ? "rounded-tr-sm bg-[#087F5B] text-white"
                      : "rounded-tl-sm border border-[#DFE7E1] bg-white text-[#172820] shadow-xs"
                  }`}
                >
                  <div className="mb-0.5 flex items-center justify-between gap-4 text-[10px] font-semibold opacity-75">
                    <span>{m.from === "PATIENT" ? "Patient" : "JeevanSetu Agent"}</span>
                    <span>{m.time}</span>
                  </div>
                  {m.text}
                </div>
              </motion.div>
            ))}
          </div>

          <div className="rounded-xl border border-[#C3DAEC] bg-[#EAF2F8]/80 p-3.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1D4E75]">
              <Bot className="h-3.5 w-3.5" />
              Agent Reasoning Summary
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#25455E] font-secondary">
              {current.reasoning}
            </p>
          </div>
        </div>

        {/* Panel 2: Typed Tool Invocations (transition PENDING -> SUCCEEDED) */}
        <div className="min-w-0 p-5 xl:col-span-4 bg-white space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-[#172820]">
              <Wrench className="h-4 w-4 text-[#087F5B]" />
              Typed Tool Invocations
            </span>
            <span className="text-[11px] font-bold text-[#087F5B]">Policy Verified</span>
          </div>

          <div className="space-y-2.5">
            {current.tools.map((tool, idx) => {
              const completed = tick >= idx + 2;
              const statusLabel = completed
                ? tool.finalStatus
                : tick >= idx + 1
                ? "PENDING"
                : "QUEUED";

              return (
                <div
                  key={`${current.id}-${tool.name}`}
                  className={`rounded-xl border p-3.5 transition-all ${
                    completed ? "border-[#C5E3D2] bg-[#FAF9F5]" : "border-[#DFE7E1] bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <code className="truncate text-xs font-bold text-[#103F33]">{tool.name}</code>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        statusLabel === "TRIGGERED"
                          ? "bg-[#FDF0ED] text-[#B84130]"
                          : statusLabel === "SUCCEEDED"
                          ? "bg-[#E9F5EE] text-[#087F5B]"
                          : statusLabel === "PENDING"
                          ? "bg-[#FDF7E8] text-[#8E6113]"
                          : "bg-[#F3F5F3] text-[#66756C]"
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </div>
                  <code className="mt-2 block overflow-x-auto rounded-lg border border-[#DFE7E1] bg-white px-2.5 py-1.5 text-[10.5px] text-[#475950]">
                    {tool.output}
                  </code>
                  <p className="mt-1 text-[10px] text-[#5C6D64] font-secondary">
                    Authorized & logged · {tool.latency}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel 3: Activity Timeline + Approval Queue + Outcome */}
        <div className="flex min-w-0 flex-col justify-between p-5 xl:col-span-3 bg-[#FAF9F5]/45 space-y-4">
          <div>
            <p className="text-xs font-bold text-[#172820]">Live Activity Timeline</p>
            <div className="mt-3 space-y-2.5">
              {current.timeline.map((ev, idx) => {
                const entered = tick >= idx + 1;
                return (
                  <motion.div
                    key={`${current.id}-tl-${idx}`}
                    initial={false}
                    animate={{
                      opacity: entered ? 1 : 0.25,
                      x: entered ? 0 : 8,
                    }}
                    transition={{ duration: 0.35, ease: EASE_PREMIUM }}
                    className="rounded-xl border border-[#DFE7E1] bg-white p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                      <span className="text-[#087F5B]">{ev.state.replace(/_/g, " ")}</span>
                      <span className="font-mono text-[#5C6D64]">{ev.time}</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#172820]">{ev.title}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <AnimatePresence>
            {isApprovalVisible && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.35, ease: EASE_PREMIUM }}
                className={`rounded-xl border p-3.5 ${
                  current.id === "symptom"
                    ? "border-[#F4C8C0] bg-[#FDF0ED]"
                    : "border-[#C5E3D2] bg-[#E9F5EE]"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {current.id === "symptom" ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B84130]" />
                  ) : (
                    <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#087F5B]" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-[#172820]">{current.approvalTitle}</p>
                    <p className="mt-0.5 text-[11px] text-[#475950] font-secondary">
                      {current.approvalDetail}
                    </p>
                  </div>
                </div>
                <Link
                  href="/login"
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#103F33] px-3 py-2 text-[11px] font-bold text-white hover:bg-[#087F5B]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Try in Live Console
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DFE7E1] bg-white px-6 py-3 text-[11px] font-medium text-[#5C6D64]">
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#087F5B]" />
          Simulated demonstration sequence · Actual persisted backend workflows run in{" "}
          <code className="font-mono font-semibold text-[#103F33]">/agent</code>
        </span>
        <span className="font-mono font-semibold text-[#103F33]">
          Step {Math.min(tick, 4)}/4
        </span>
      </div>
    </div>
  );
}
