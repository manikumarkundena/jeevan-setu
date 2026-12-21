"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CalendarClock, Wallet } from "lucide-react";
import type { ScenarioId } from "@/components/landing/scenariosData";

export type MascotState =
  | "idle"
  | "welcome"
  | "attentive"
  | "reviewing"
  | "acknowledging"
  | "celebrating"
  | "focused"
  | "farewell";

export interface NarrativeMessage {
  from: "CARE_TEAM" | "PATIENT";
  text: string;
  time: string;
}

export interface NarrativeStep {
  title: string;
  detail: string;
  pillar: "patient" | "whatsapp" | "hospital" | "appointments" | "coordinator" | "clinical";
  statusTag: string;
  /** Relative scroll weight so message-rich stages get extra breathing room */
  scrollWeight: number;
  mascotState: MascotState;
  requiresApproval?: boolean;
  isEscalation?: boolean;
  messages: NarrativeMessage[];
}

export interface NarrativeScenario {
  id: ScenarioId;
  tabLabel: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  accent: string;
  softBg: string;
  border: string;
  headerBg: string;
  patientName: string;
  context: string;
  outcomeState: "RESOLVED" | "PENDING_STAFF_REVIEW" | "AWAITING_CLINICIAN_REVIEW";
  outcomeLabel: string;
  outcomeNote: string;
  steps: NarrativeStep[];
}

export const NARRATIVE_SCENARIOS: NarrativeScenario[] = [
  {
    id: "missed",
    tabLabel: "Missed follow-up",
    icon: CalendarClock,
    accent: "#087F5B",
    softBg: "#E9F5EE",
    border: "#B7DFC8",
    headerBg: "#103F33",
    patientName: "Arjun Deshmukh",
    context: "Cardiology follow-up",
    outcomeState: "RESOLVED",
    outcomeLabel: "Visit rescheduled & confirmed",
    outcomeNote: "Hospital workspace updated after coordinator approval.",
    steps: [
      {
        title: "Missed visit spotted",
        detail: "The hospital noticed Arjun missed his morning follow-up.",
        pillar: "hospital",
        statusTag: "Noticed",
        scrollWeight: 0.85,
        mascotState: "idle",
        messages: [],
      },
      {
        title: "Friendly check-in sent",
        detail: "JeevanSetu reaches out on WhatsApp to ask what got in the way.",
        pillar: "whatsapp",
        statusTag: "Sent",
        scrollWeight: 1.05,
        mascotState: "welcome",
        messages: [
          {
            from: "CARE_TEAM",
            text: "Hi Arjun, we noticed you missed your cardiology check-in today. Is everything alright? Let us know if a different time works better.",
            time: "10:55 AM",
          },
        ],
      },
      {
        title: "Conflict understood",
        detail: "Arjun explains he has a morning work shift conflict.",
        pillar: "patient",
        statusTag: "Replied",
        scrollWeight: 1.15,
        mascotState: "attentive",
        messages: [
          {
            from: "PATIENT",
            text: "I'm fine, just stuck in a morning shift. Could we move it to tomorrow afternoon?",
            time: "11:02 AM",
          },
        ],
      },
      {
        title: "Checking open times",
        detail: "Available afternoon options are checked against his care plan.",
        pillar: "appointments",
        statusTag: "Options ready",
        scrollWeight: 1.1,
        mascotState: "reviewing",
        messages: [
          {
            from: "CARE_TEAM",
            text: "Of course. Tomorrow we have 2:00 PM or 4:30 PM with Dr. Meera. Would either work?",
            time: "11:02 AM",
          },
        ],
      },
      {
        title: "Staff approval required",
        detail: "The coordinator reviews and approves the new appointment slot.",
        pillar: "coordinator",
        statusTag: "Approval pending",
        scrollWeight: 1.0,
        mascotState: "acknowledging",
        requiresApproval: true,
        messages: [
          {
            from: "PATIENT",
            text: "2:00 PM tomorrow works great. Thank you!",
            time: "11:04 AM",
          },
        ],
      },
      {
        title: "Visit confirmed",
        detail: "Arjun receives confirmation and the hospital schedule updates.",
        pillar: "hospital",
        statusTag: "Completed",
        scrollWeight: 1.05,
        mascotState: "celebrating",
        messages: [
          {
            from: "CARE_TEAM",
            text: "You're all set for tomorrow at 2:00 PM. We'll send a gentle reminder in the morning.",
            time: "11:06 AM",
          },
        ],
      },
    ],
  },
  {
    id: "financial",
    tabLabel: "Cost concern",
    icon: Wallet,
    accent: "#9A6910",
    softBg: "#FDF7E8",
    border: "#F0D8A3",
    headerBg: "#6E4B0A",
    patientName: "Meenakshi Sundaram",
    context: "Post-discharge lab test",
    outcomeState: "PENDING_STAFF_REVIEW",
    outcomeLabel: "Staff review in progress",
    outcomeNote: "Support availability is verified by hospital staff — not marked resolved early.",
    steps: [
      {
        title: "Pending test noticed",
        detail: "A prescribed follow-up blood test hasn't been completed yet.",
        pillar: "hospital",
        statusTag: "Pending",
        scrollWeight: 0.85,
        mascotState: "idle",
        messages: [],
      },
      {
        title: "Supportive check-in",
        detail: "JeevanSetu checks in gently without judgement.",
        pillar: "whatsapp",
        statusTag: "Sent",
        scrollWeight: 1.05,
        mascotState: "welcome",
        messages: [
          {
            from: "CARE_TEAM",
            text: "Hi Meenakshi, your follow-up lab test is still open. Is anything making it difficult to visit this week?",
            time: "09:15 AM",
          },
        ],
      },
      {
        title: "Cost barrier shared",
        detail: "Meenakshi mentions she is waiting on funds to cover the test.",
        pillar: "patient",
        statusTag: "Barrier noted",
        scrollWeight: 1.15,
        mascotState: "attentive",
        messages: [
          {
            from: "PATIENT",
            text: "I'm worried about the cost right now. Can I delay it until next month?",
            time: "09:22 AM",
          },
        ],
      },
      {
        title: "Requesting extra support",
        detail: "Approved assistance pathways are checked without promising unverified aid.",
        pillar: "coordinator",
        statusTag: "Support requested",
        scrollWeight: 1.1,
        mascotState: "reviewing",
        messages: [
          {
            from: "CARE_TEAM",
            text: "Thank you for sharing that. Our care team can review available support options with you.",
            time: "09:23 AM",
          },
        ],
      },
      {
        title: "Staff review active",
        detail: "A coordinator receives the case to discuss eligibility personally.",
        pillar: "coordinator",
        statusTag: "Staff review",
        scrollWeight: 1.0,
        mascotState: "attentive",
        requiresApproval: true,
        messages: [
          {
            from: "PATIENT",
            text: "That would really help, thank you.",
            time: "09:25 AM",
          },
        ],
      },
      {
        title: "Remains open until reviewed",
        detail: "The test stays visibly open while the care team completes financial review.",
        pillar: "hospital",
        statusTag: "Open · Review",
        scrollWeight: 1.05,
        mascotState: "acknowledging",
        requiresApproval: true,
        messages: [
          {
            from: "CARE_TEAM",
            text: "Priya from our care team will reach out today to walk through verified options with you.",
            time: "09:26 AM",
          },
        ],
      },
    ],
  },
  {
    id: "symptom",
    tabLabel: "Urgent symptoms",
    icon: AlertTriangle,
    accent: "#C44836",
    softBg: "#FDF0ED",
    border: "#F3C7BF",
    headerBg: "#8A2B1F",
    patientName: "Harpreet Singh Gill",
    context: "Routine wellness check-in",
    outcomeState: "AWAITING_CLINICIAN_REVIEW",
    outcomeLabel: "Clinician alerted · Not yet resolved",
    outcomeNote: "Acknowledgement confirms receipt only; clinical care stays with doctors.",
    steps: [
      {
        title: "Wellness check scheduled",
        detail: "A post-discharge check-in goes out as part of recovery follow-up.",
        pillar: "hospital",
        statusTag: "Scheduled",
        scrollWeight: 0.85,
        mascotState: "idle",
        messages: [],
      },
      {
        title: "Checking how recovery feels",
        detail: "Plain language makes it easy to reply comfortably from home.",
        pillar: "whatsapp",
        statusTag: "Sent",
        scrollWeight: 1.05,
        mascotState: "welcome",
        messages: [
          {
            from: "CARE_TEAM",
            text: "Hi Harpreet, checking in on your recovery today. How have you been feeling since coming home?",
            time: "06:10 PM",
          },
        ],
      },
      {
        title: "Safety concern recognized",
        detail: "Concerning chest discomfort triggers immediate safety escalation rules.",
        pillar: "clinical",
        statusTag: "Urgent trigger",
        scrollWeight: 1.15,
        mascotState: "focused",
        isEscalation: true,
        messages: [
          {
            from: "PATIENT",
            text: "I'm feeling tightness in my chest and a bit breathless since this evening.",
            time: "06:12 PM",
          },
        ],
      },
      {
        title: "Emergency guidance sent",
        detail: "Clear urgent-care instructions are sent immediately — no waiting, no diagnosis.",
        pillar: "whatsapp",
        statusTag: "Guidance sent",
        scrollWeight: 1.1,
        mascotState: "focused",
        isEscalation: true,
        messages: [
          {
            from: "CARE_TEAM",
            text: "Please seek emergency medical care or call our 24/7 hospital helpline immediately. Do not wait for a callback.",
            time: "06:12 PM",
          },
        ],
      },
      {
        title: "Clinical team notified",
        detail: "Full conversation context is escalated directly to on-call clinicians.",
        pillar: "clinical",
        statusTag: "Escalated",
        scrollWeight: 1.0,
        mascotState: "focused",
        isEscalation: true,
        messages: [],
      },
      {
        title: "Awaiting clinical judgement",
        detail: "Staff acknowledgement confirms receipt — clinical resolution remains with clinicians.",
        pillar: "clinical",
        statusTag: "Acknowledged",
        scrollWeight: 1.05,
        mascotState: "focused",
        isEscalation: true,
        messages: [
          {
            from: "CARE_TEAM",
            text: "Our clinical team has been alerted and will follow up directly.",
            time: "06:13 PM",
          },
        ],
      },
    ],
  },
];

/** Compute cumulative [start, end] scroll ranges from each scenario's stage weights */
export function getWeightedRanges(scenario: NarrativeScenario): Array<{ start: number; end: number }> {
  const totalWeight = scenario.steps.reduce((sum, st) => sum + st.scrollWeight, 0);
  let cursor = 0;
  return scenario.steps.map((st, idx) => {
    const start = cursor / totalWeight;
    cursor += st.scrollWeight;
    const end = idx === scenario.steps.length - 1 ? 1 : cursor / totalWeight;
    return { start, end };
  });
}

export interface NarrativeSnapshot {
  scenario: NarrativeScenario;
  scenarioId: ScenarioId;
  progress: number;
  stageIndex: number;
  stageLocalProgress: number;
  currentStep: NarrativeStep;
  visibleMessages: NarrativeMessage[];
  completedCount: number;
  pendingApproval: boolean;
  escalationActive: boolean;
  isFinalStage: boolean;
  activePillar: string;
  mascotState: MascotState;
}

export function deriveNarrativeSnapshot(
  scenarioId: ScenarioId,
  progress: number
): NarrativeSnapshot {
  const scenario =
    NARRATIVE_SCENARIOS.find((s) => s.id === scenarioId) || NARRATIVE_SCENARIOS[0];
  const clamped = Math.max(0, Math.min(1, progress));
  const ranges = getWeightedRanges(scenario);

  let stageIndex = scenario.steps.length - 1;
  for (let i = 0; i < ranges.length; i++) {
    if (clamped < ranges[i].end || i === ranges.length - 1) {
      stageIndex = i;
      break;
    }
  }
  const range = ranges[stageIndex];
  const span = Math.max(0.0001, range.end - range.start);
  const stageLocalProgress = Math.max(0, Math.min(1, (clamped - range.start) / span));

  const currentStep = scenario.steps[stageIndex];
  const visibleMessages = scenario.steps
    .slice(0, stageIndex + 1)
    .flatMap((st) => st.messages);

  return {
    scenario,
    scenarioId,
    progress: clamped,
    stageIndex,
    stageLocalProgress,
    currentStep,
    visibleMessages,
    completedCount: stageIndex,
    pendingApproval: Boolean(currentStep.requiresApproval),
    escalationActive: Boolean(currentStep.isEscalation),
    isFinalStage: stageIndex === scenario.steps.length - 1,
    activePillar: currentStep.pillar,
    mascotState: currentStep.mascotState,
  };
}

export function useNarrativeController(initialScenario: ScenarioId = "missed") {
  const [scenarioId, setScenarioId] = useState<ScenarioId>(initialScenario);
  const [progress, setProgress] = useState<number>(0);

  const snapshot = useMemo(
    () => deriveNarrativeSnapshot(scenarioId, progress),
    [scenarioId, progress]
  );

  return {
    ...snapshot,
    setScenarioId,
    setProgress,
  };
}
