"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  FlaskConical,
  MessageSquare,
  Phone,
  Play,
  ShieldAlert,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type {
  CareTaskItem,
  ConversationItem,
  EscalationItem,
  WorkflowItem,
} from "@/lib/types";
import { formatDate, formatDateTime, humanizeCode } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import { motion } from "framer-motion";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
  StatusPill,
} from "@/components/ui/Primitives";

interface PatientProfilePayload {
  patient: {
    id: string;
    mrn: string;
    full_name: string;
    date_of_birth: string | null;
    gender: string;
    phone: string;
    whatsapp_opted_in: boolean;
    preferred_language: string;
    emergency_contact_name: string | null;
    emergency_contact_phone: string | null;
    status: string;
    risk_level: string;
    is_synthetic: boolean;
    assigned_coordinator_name: string | null;
  };
  discharge_records: Array<{
    id: string;
    admission_date: string;
    discharge_date: string;
    attending_physician: string;
    department: string;
    primary_diagnosis_summary: string;
    discharge_instructions: string;
    red_flag_symptoms: string[];
  }>;
  care_plans: Array<{
    id: string;
    title: string;
    summary: string;
    start_date: string;
    target_end_date: string | null;
    status: string;
  }>;
  care_tasks: CareTaskItem[];
  appointments: Array<{
    id: string;
    department: string;
    clinician_name: string;
    location: string;
    scheduled_at: string;
    status: string;
    notes: string | null;
  }>;
  diagnostic_orders: Array<{
    id: string;
    test_name: string;
    test_code: string;
    ordered_by: string;
    due_by: string;
    estimated_cost_inr: number;
    status: string;
    facility_location: string;
    notes: string | null;
  }>;
  conversations: ConversationItem[];
  workflows: WorkflowItem[];
  escalations: EscalationItem[];
}

export default function PatientProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const [data, setData] = useState<PatientProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [triggeringTaskId, setTriggeringTaskId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!params?.id) return;
    setLoading(true);
    setError(null);
    try {
      const profile = await apiFetch<PatientProfilePayload>(`/api/v1/patients/${params.id}`);
      setData(profile);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load patient profile.");
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStartWorkflow = async (taskId: string) => {
    setTriggeringTaskId(taskId);
    try {
      const wf = await apiFetch<WorkflowItem>("/api/v1/workflows/trigger", {
        method: "POST",
        body: JSON.stringify({ care_task_id: taskId }),
      });
      toast(
        "success",
        "Agent Workflow Launched",
        `Proactive outreach sent (${humanizeCode(wf.current_state)}).`
      );
      void load();
    } catch (err) {
      toast(
        "error",
        "Workflow Trigger Failed",
        err instanceof ApiError ? err.message : "Unexpected error"
      );
    } finally {
      setTriggeringTaskId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-36 w-full" />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Skeleton className="h-96 xl:col-span-7" />
          <Skeleton className="h-96 xl:col-span-5" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error || "Patient not found."} onRetry={() => void load()} />;
  }

  const { patient } = data;
  const latestDischarge = data.discharge_records[0];
  const resolvedTasks = data.care_tasks.filter((t) => t.status === "RESOLVED").length;
  const totalTasks = data.care_tasks.length;
  const progressPct = totalTasks > 0 ? Math.round((resolvedTasks / totalTasks) * 100) : 0;
  const initials = patient.full_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const allExecutions = data.workflows
    .flatMap((wf) =>
      wf.executions.map((ex) => ({
        ...ex,
        scenario_type: wf.scenario_type,
      }))
    )
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <div className="space-y-6">
      <Link
        href="/patients"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#087F5B] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Patients Roster
      </Link>

      {/* Executive Patient Journey Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_PREMIUM }}
      >
      <Card elevated className="overflow-hidden">
        <div className="bg-gradient-to-r from-[#103F33] via-[#103F33] to-[#087F5B] px-6 py-6 text-white">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 border border-white/20 text-lg font-bold">
                {initials}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight">{patient.full_name}</h1>
                  <StatusPill status={patient.status} />
                  <StatusPill status={patient.risk_level} />
                  {patient.is_synthetic && (
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#E8F4ED]">
                      Synthetic Profile
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-[#CFE2D8] font-secondary">
                  MRN: <span className="font-mono font-bold text-white">{patient.mrn}</span> ·
                  Coordinator: {patient.assigned_coordinator_name || "Unassigned"} · Preferred
                  Language: {patient.preferred_language.toUpperCase()}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-mono font-semibold text-white">
                <Phone className="h-3.5 w-3.5 text-[#14A477]" />
                {patient.phone}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.push("/agent")}
              >
                <Bot className="h-3.5 w-3.5" />
                Agent Ops Centre
              </Button>
            </div>
          </div>
        </div>

        {/* Care-Plan Completion Progress Strip */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8E3] bg-white px-6 py-4 sm:grid-cols-12 sm:items-center">
          <div className="sm:col-span-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#172820]">Post-Discharge Care-Plan Progress</span>
              <span className="font-bold text-[#087F5B]">
                {resolvedTasks}/{totalTasks} tasks closed ({progressPct}%)
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E8F4ED]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.75, ease: EASE_PREMIUM }}
                className="h-full rounded-full bg-gradient-to-r from-[#087F5B] to-[#19A77A]"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs sm:col-span-7 sm:border-l sm:border-[#E2E8E3] sm:pl-6">
            <div>
              <p className="text-[#66756C]">Department</p>
              <p className="mt-0.5 font-bold text-[#172820]">
                {latestDischarge?.department || "General"}
              </p>
            </div>
            <div>
              <p className="text-[#66756C]">Attending Physician</p>
              <p className="mt-0.5 font-bold text-[#172820]">
                {latestDischarge?.attending_physician || "—"}
              </p>
            </div>
            <div>
              <p className="text-[#66756C]">Discharge Date</p>
              <p className="mt-0.5 font-bold text-[#172820]">
                {formatDate(latestDischarge?.discharge_date)}
              </p>
            </div>
          </div>
        </div>
      </Card>
      </motion.div>

      {/* Main Longitudinal Journey Split: Left 7 cols (Tasks, Timeline, WhatsApp) | Right 5 cols (Discharge, Appts, Diagnostics, Escalations) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT COLUMN (7 cols) */}
        <div className="space-y-6 xl:col-span-7">
          {/* Care-Plan Tasks */}
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#103F33]">
                  Care-Plan Milestones & Follow-Up Tasks
                </h2>
                <p className="text-xs text-[#66756C] font-secondary">
                  Launch autonomous WhatsApp outreach on any pending or missed task
                </p>
              </div>
              <span className="rounded-full bg-[#E8F4ED] px-3 py-1 text-xs font-bold text-[#087F5B]">
                {totalTasks} tracked
              </span>
            </div>

            {data.care_tasks.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No care tasks assigned"
                  description="Create a care task from the Care Gaps workspace."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {data.care_tasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#172820]">{t.title}</span>
                        <StatusPill status={t.status} />
                        <StatusPill status={t.priority} />
                      </div>
                      <p className="text-xs text-[#66756C] font-secondary">
                        {humanizeCode(t.task_type)} · Due {formatDateTime(t.due_date)}
                      </p>
                      {t.barrier_summary && (
                        <p className="text-xs font-medium text-[#8E6113]">
                          Reported barrier: {t.barrier_summary}
                        </p>
                      )}
                      {t.resolution_notes && (
                        <p className="text-xs font-medium text-[#087F5B]">
                          Resolution: {t.resolution_notes}
                        </p>
                      )}
                    </div>

                    {t.status !== "RESOLVED" && (
                      <Button
                        size="sm"
                        disabled={triggeringTaskId === t.id}
                        onClick={() => void handleStartWorkflow(t.id)}
                      >
                        <Play className="h-3.5 w-3.5" />
                        {triggeringTaskId === t.id ? "Launching..." : "Run Agent"}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* WhatsApp Conversation History */}
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#087F5B]" />
                <h2 className="text-base font-bold text-[#103F33]">WhatsApp Conversation History</h2>
              </div>
              {data.conversations[0] && (
                <StatusPill
                  status={data.conversations[0].is_simulated ? "LOCAL_SIMULATOR" : "KIPPS_LIVE"}
                />
              )}
            </div>
            {data.conversations.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No WhatsApp conversations yet"
                  description="Run an agent workflow on a care task to start patient outreach."
                />
              </div>
            ) : (
              <div className="mt-4 max-h-[400px] space-y-3 overflow-y-auto rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4">
                {data.conversations[0].messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender_type === "PATIENT" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-[13px] ${
                        m.sender_type === "PATIENT"
                          ? "rounded-tr-sm bg-[#087F5B] text-white"
                          : "rounded-tl-sm border border-[#E2E8E3] bg-white text-[#172820] shadow-[0_1px_2px_rgba(16,63,51,0.03)]"
                      }`}
                    >
                      <div className="mb-1 flex items-center justify-between gap-4 text-[10px] font-semibold opacity-75">
                        <span>{humanizeCode(m.sender_type)}</span>
                        <span>{formatDateTime(m.created_at)}</span>
                      </div>
                      <p className="whitespace-pre-line leading-relaxed">{m.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Longitudinal Workflow Timeline */}
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#087F5B]" />
              <h2 className="text-base font-bold text-[#103F33]">
                Agentic Execution Timeline ({allExecutions.length})
              </h2>
            </div>
            {allExecutions.length === 0 ? (
              <p className="mt-4 text-xs text-[#66756C]">No workflow executions recorded yet.</p>
            ) : (
              <div className="mt-5 space-y-4">
                {allExecutions.map((ex) => (
                  <div key={ex.id} className="relative flex gap-4 pl-2">
                    <div className="flex flex-col items-center">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8F4ED] text-[#087F5B] border border-[#C5E3D2]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </div>
                      <div className="mt-1 h-full w-px bg-[#DCE6DF]" />
                    </div>
                    <div className="flex-1 pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <StatusPill status={ex.to_state} />
                          <span className="font-mono text-[11px] text-[#66756C]">
                            {humanizeCode(ex.trigger_event)}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#66756C]">
                          {formatDateTime(ex.created_at)} · {ex.duration_ms}ms
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#2F463B] font-secondary">
                        {ex.summary}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* RIGHT COLUMN (5 cols) */}
        <div className="space-y-6 xl:col-span-5">
          {/* Discharge Context & Red-Flag Safety */}
          <Card className="p-6">
            <div className="flex items-center gap-2 text-base font-bold text-[#103F33]">
              <FileText className="h-4 w-4 text-[#087F5B]" />
              Discharge Context & Safety Triggers
            </div>
            {latestDischarge ? (
              <div className="mt-4 space-y-4 text-xs">
                <div className="rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#66756C]">
                    Primary Diagnosis
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#172820]">
                    {latestDischarge.primary_diagnosis_summary}
                  </p>
                </div>
                <div>
                  <p className="font-bold text-[#172820]">Discharge Instructions</p>
                  <p className="mt-1 leading-relaxed text-[#475950] font-secondary">
                    {latestDischarge.discharge_instructions}
                  </p>
                </div>
                {latestDischarge.red_flag_symptoms.length > 0 && (
                  <div className="rounded-xl border border-[#F4C8C0] bg-[#FDF0ED] p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#B84130]">
                      <ShieldAlert className="h-4 w-4" />
                      Monitored Red-Flag Symptoms
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {latestDischarge.red_flag_symptoms.map((rf) => (
                        <span
                          key={rf}
                          className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#B84130] border border-[#F4C8C0]"
                        >
                          {rf}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#66756C]">No discharge summary attached.</p>
            )}
          </Card>

          {/* Appointments */}
          <Card className="p-6">
            <div className="flex items-center gap-2 text-base font-bold text-[#103F33]">
              <Calendar className="h-4 w-4 text-[#087F5B]" />
              Appointments ({data.appointments.length})
            </div>
            {data.appointments.length === 0 ? (
              <p className="mt-3 text-xs text-[#66756C]">No appointments recorded.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.appointments.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#103F33]">{a.department}</span>
                      <StatusPill status={a.status} />
                    </div>
                    <p className="mt-1 font-semibold text-[#172820]">{a.clinician_name}</p>
                    <p className="mt-0.5 text-[#66756C]">
                      {formatDateTime(a.scheduled_at)} · {a.location}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Diagnostic Orders */}
          <Card className="p-6">
            <div className="flex items-center gap-2 text-base font-bold text-[#103F33]">
              <FlaskConical className="h-4 w-4 text-[#1D4E75]" />
              Diagnostic Orders ({data.diagnostic_orders.length})
            </div>
            {data.diagnostic_orders.length === 0 ? (
              <p className="mt-3 text-xs text-[#66756C]">No pending diagnostic orders.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.diagnostic_orders.map((d) => (
                  <div key={d.id} className="rounded-xl border border-[#CDE0EE] bg-[#EAF1F7]/50 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#172820]">{d.test_name}</span>
                      <StatusPill status={d.status} />
                    </div>
                    <p className="mt-1 text-[#475950]">
                      {d.test_code} · Est. ₹{d.estimated_cost_inr} · Due {formatDate(d.due_by)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Escalations */}
          <Card className="p-6">
            <div className="flex items-center gap-2 text-base font-bold text-[#103F33]">
              <AlertTriangle className="h-4 w-4 text-[#B84130]" />
              Escalations ({data.escalations.length})
            </div>
            {data.escalations.length === 0 ? (
              <p className="mt-3 text-xs text-[#66756C]">No escalations recorded.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.escalations.map((esc) => (
                  <div key={esc.id} className="rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <StatusPill status={esc.severity} />
                      <StatusPill status={esc.status} />
                    </div>
                    <p className="mt-2 font-bold text-[#172820]">{humanizeCode(esc.category)}</p>
                    <p className="mt-1 text-[#475950] font-secondary">{esc.reason}</p>
                    <Link
                      href="/escalations"
                      className="mt-2 inline-block text-xs font-bold text-[#087F5B] hover:underline"
                    >
                      Open in Escalations Workspace →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
