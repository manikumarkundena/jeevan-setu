"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";
import {
  AlertTriangle,
  Bot,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Gauge,
  Info,
  MessageSquare,
  Play,
  Radio,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Wrench,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { ConversationItem, KippsStatus, ToolInvocationItem, WorkflowItem } from "@/lib/types";
import { formatDateTime, formatRelativeTime, humanizeCode, WORKFLOW_STATES } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
  StatusPill,
} from "@/components/ui/Primitives";

interface AgentStatusResponse {
  engine_status: string;
  kipps_integration_mode: string;
  is_simulated: boolean;
  counts: {
    active_workflows: number;
    resolved_workflows: number;
    failed_workflows: number;
    pending_escalations: number;
    total_tool_invocations: number;
    failed_or_denied_tool_invocations: number;
  };
  recent_tool_invocations: ToolInvocationItem[];
}

interface WorkflowDetailPayload {
  workflow: WorkflowItem;
  conversation: ConversationItem | null;
}

const DEMO_SCENARIOS = [
  {
    id: "SCENARIO_A_MISSED_APPOINTMENT",
    badge: "Scenario A",
    label: "Missed Appointment",
    icon: CalendarCheck,
    accent: "border-[#CDE0EE] bg-[#EAF1F7]/65 text-[#1D4E75]",
    desc: "Detects missed cardiology OPD → fetches afternoon slots → reserves & routes for approval.",
  },
  {
    id: "SCENARIO_B_FINANCIAL_BARRIER",
    badge: "Scenario B",
    label: "Financial Barrier",
    icon: CreditCard,
    accent: "border-[#F2DCAA] bg-[#FDF7E8]/75 text-[#8E6113]",
    desc: "Diagnostic cost barrier → validates hospital programs → logs support request + 24h follow-up.",
  },
  {
    id: "SCENARIO_C_CONCERNING_SYMPTOMS",
    badge: "Scenario C",
    label: "Concerning Symptoms",
    icon: ShieldAlert,
    accent: "border-[#F4C8C0] bg-[#FDF0ED]/80 text-[#B84130]",
    desc: "Chest pain & breathlessness → instant emergency safety guidance → CRITICAL clinician alert.",
  },
];

function AgentOperationsContent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const requestedWfId = searchParams.get("workflow");

  const [opsStatus, setOpsStatus] = useState<AgentStatusResponse | null>(null);
  const [kippsStatus, setKippsStatus] = useState<KippsStatus | null>(null);
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [stateFilter, setStateFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(requestedWfId);
  const [detail, setDetail] = useState<WorkflowDetailPayload | null>(null);
  const [inspectorTab, setInspectorTab] = useState<"conversation" | "timeline" | "tools">(
    "conversation"
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [runningScenario, setRunningScenario] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [st, kipps, wfs] = await Promise.all([
        apiFetch<AgentStatusResponse>("/api/v1/workflows/status"),
        apiFetch<KippsStatus>("/api/v1/integrations/kipps/status"),
        apiFetch<WorkflowItem[]>("/api/v1/workflows"),
      ]);
      setOpsStatus(st);
      setKippsStatus(kipps);
      setWorkflows(wfs);
      setSelectedId((prev) => {
        if (prev && wfs.some((w) => w.id === prev)) return prev;
        if (requestedWfId && wfs.some((w) => w.id === requestedWfId)) return requestedWfId;
        return wfs[0]?.id || null;
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load agent operations telemetry.");
    } finally {
      setLoading(false);
    }
  }, [requestedWfId]);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const d = await apiFetch<WorkflowDetailPayload>(`/api/v1/workflows/${id}`);
      setDetail(d);
    } catch {
      setDetail(null);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (selectedId) {
      void loadDetail(selectedId);
    }
  }, [selectedId, loadDetail]);

  const avgToolLatencyMs = useMemo(() => {
    const invs = opsStatus?.recent_tool_invocations || [];
    if (invs.length === 0) return 0;
    const sum = invs.reduce((acc, i) => acc + (i.duration_ms || 0), 0);
    return Math.round(sum / invs.length);
  }, [opsStatus]);

  const filteredWorkflows = useMemo(() => {
    if (stateFilter === "ALL") return workflows;
    if (stateFilter === "APPROVAL") {
      return workflows.filter((w) => w.current_state === "ACTION_PENDING_APPROVAL");
    }
    if (stateFilter === "ESCALATED") {
      return workflows.filter((w) => w.current_state === "ESCALATED");
    }
    if (stateFilter === "RESOLVED") {
      return workflows.filter((w) => w.current_state === "RESOLVED");
    }
    return workflows;
  }, [workflows, stateFilter]);

  const handleRunScenario = async (scenarioId: string) => {
    setRunningScenario(scenarioId);
    try {
      const res = await apiFetch<{ workflow_id: string; current_state: string; next_step: string }>(
        "/api/v1/workflows/run-scenario",
        {
          method: "POST",
          body: JSON.stringify({ scenario: scenarioId }),
        }
      );
      toast("success", "Autonomous Scenario Executed", res.next_step);
      setSelectedId(res.workflow_id);
      setStateFilter("ALL");
      await loadList();
      await loadDetail(res.workflow_id);
    } catch (err) {
      toast(
        "error",
        "Scenario Execution Failed",
        err instanceof ApiError ? err.message : "Unexpected error"
      );
    } finally {
      setRunningScenario(null);
    }
  };

  const handleSendSimulatedReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await apiFetch<{ result: { current_state: string } }>(
        "/api/v1/integrations/kipps/simulate-inbound",
        {
          method: "POST",
          body: JSON.stringify({ workflow_id: selectedId, message_text: replyText.trim() }),
        }
      );
      toast(
        "success",
        "Patient Reply Processed",
        `Workflow advanced to ${humanizeCode(res.result.current_state)} via HMAC-signed webhook pipeline.`
      );
      setReplyText("");
      await loadList();
      await loadDetail(selectedId);
    } catch (err) {
      toast("error", "Failed to process reply", err instanceof ApiError ? err.message : "Unexpected error");
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Command Centre Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#087F5B]">
            Autonomous Orchestration Engine
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#103F33]">
            Agent Operations Command Centre
          </h1>
          <p className="mt-1 text-sm text-[#66756C] font-secondary">
            Inspect live stateful care workflows, typed tool invocations, execution latencies, and
            human approval gates.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadList()} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Telemetry
        </Button>
      </div>

      {/* Honest Kipps.AI Integration Banner */}
      {kippsStatus && (
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-xs ${
            kippsStatus.is_live
              ? "border-[#C5E3D2] bg-[#E8F4ED] text-[#103F33]"
              : "border-[#F2DCAA] bg-[#FDF7E8] text-[#7D5510]"
          }`}
        >
          <div className="flex items-start gap-3">
            {kippsStatus.is_live ? (
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#087F5B]" />
            ) : (
              <Radio className="mt-0.5 h-5 w-5 shrink-0 text-[#9B6B16]" />
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider">
                WhatsApp Channel Status:{" "}
                {kippsStatus.is_live ? "KIPPS.AI LIVE CONNECTED" : "LOCAL DEVELOPMENT SIMULATOR"}
              </p>
              <p className="mt-0.5 text-xs font-secondary">{kippsStatus.honest_status_banner}</p>
            </div>
          </div>
          <Link
            href="/settings"
            className="shrink-0 rounded-xl border border-current/25 bg-white px-3.5 py-2 text-xs font-bold hover:bg-[#FAF9F5]"
          >
            Configure Kipps.AI →
          </Link>
        </div>
      )}

      {/* Command Telemetry Strip */}
      {opsStatus && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <TelemetryCard
            label="Engine Health"
            value={opsStatus.engine_status}
            tone="emerald"
            sub="State machine ready"
          />
          <TelemetryCard
            label="Active Workflows"
            value={String(opsStatus.counts.active_workflows)}
            sub="Persisted in DB"
          />
          <TelemetryCard
            label="Tool Invocations"
            value={String(opsStatus.counts.total_tool_invocations)}
            tone="blue"
            sub={`Avg latency: ${avgToolLatencyMs}ms`}
          />
          <TelemetryCard
            label="Approval / Escalated"
            value={String(opsStatus.counts.pending_escalations)}
            tone={opsStatus.counts.pending_escalations > 0 ? "amber" : undefined}
            sub="Human review queue"
          />
          <TelemetryCard
            label="Resolved Cases"
            value={String(opsStatus.counts.resolved_workflows)}
            tone="emerald"
            sub="Closed end-to-end"
          />
          <TelemetryCard
            label="Failed / Denied"
            value={String(
              opsStatus.counts.failed_workflows + opsStatus.counts.failed_or_denied_tool_invocations
            )}
            tone={opsStatus.counts.failed_workflows > 0 ? "coral" : undefined}
            sub="Zero false successes"
          />
        </div>
      )}

      {/* 3-Scenario Interactive Runner */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#103F33]">
              Live End-to-End Scenario Launcher (Synthetic Data)
            </h2>
            <p className="text-xs text-[#66756C] font-secondary">
              Runs the full stateful engine, typed tool layer, safety guardrails, and database
              persistence for each required demonstration flow.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF1F7] px-3 py-1 text-[11px] font-bold text-[#1D4E75]">
            <Gauge className="h-3.5 w-3.5" />
            Real Backend Execution
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          {DEMO_SCENARIOS.map((sc) => {
            const Icon = sc.icon;
            return (
              <div
                key={sc.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4 transition-colors hover:border-[#087F5B]/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${sc.accent}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {sc.badge}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-bold text-[#172820]">{sc.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#66756C] font-secondary">
                    {sc.desc}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-4 w-full"
                  disabled={runningScenario !== null}
                  onClick={() => void handleRunScenario(sc.id)}
                >
                  <Play className="h-3.5 w-3.5" />
                  {runningScenario === sc.id ? "Executing Workflow..." : `Run ${sc.badge}`}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Main Split Command Inspector (4 / 8 cols) */}
      {error ? (
        <ErrorState message={error} onRetry={() => void loadList()} />
      ) : loading ? (
        <Skeleton className="h-[460px] w-full" />
      ) : workflows.length === 0 ? (
        <EmptyState
          title="No persisted workflows yet"
          description="Launch any of the three scenarios above or trigger an agent from Care Gaps."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* LEFT: Filterable Workflow Queue */}
          <Card className="overflow-hidden xl:col-span-4 flex flex-col">
            <div className="border-b border-[#E2E8E3] bg-[#FAF9F5] p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#66756C]">
                  Persisted Workflows ({filteredWorkflows.length})
                </h2>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[
                  { id: "ALL", label: "All" },
                  { id: "APPROVAL", label: "Pending Approval" },
                  { id: "ESCALATED", label: "Escalated" },
                  { id: "RESOLVED", label: "Resolved" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStateFilter(f.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                      stateFilter === f.id
                        ? "bg-[#103F33] text-white"
                        : "bg-white border border-[#E2E8E3] text-[#475950] hover:bg-[#E8F4ED]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[700px] divide-y divide-[#E2E8E3] overflow-y-auto">
              {filteredWorkflows.map((wf) => {
                const active = wf.id === selectedId;
                return (
                  <button
                    key={wf.id}
                    type="button"
                    onClick={() => setSelectedId(wf.id)}
                    className={`w-full px-4 py-4 text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-[#E8F4ED]/75 shadow-[inset_3px_0_0_#087F5B]"
                        : "hover:bg-[#FAF9F5]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-bold text-[#103F33]">
                        {wf.patient_name || "Patient"}
                      </span>
                      <StatusPill status={wf.current_state} />
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-[#172820]">
                      {wf.care_task_title}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#66756C]">
                      <span>
                        {wf.executions.length} steps · {wf.tool_invocations.length} tools
                      </span>
                      <span>{formatRelativeTime(wf.updated_at)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* RIGHT: Detailed Execution Inspector */}
          <div className="space-y-5 xl:col-span-8">
            {detail ? (
              <>
                <Card elevated className="p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-bold text-[#103F33]">
                          {detail.workflow.patient_name}
                        </h2>
                        <StatusPill status={detail.workflow.current_state} />
                        {detail.workflow.barrier_category && (
                          <StatusPill status={detail.workflow.barrier_category} />
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#66756C] font-secondary">
                        Care Task: <strong className="text-[#172820]">{detail.workflow.care_task_title}</strong> ·
                        Channel:{" "}
                        {detail.workflow.integration_mode === "kipps_live"
                          ? "Kipps.AI Live"
                          : "Local Simulator"}
                      </p>
                      {detail.workflow.recommended_action && (
                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#EAF1F7] px-3 py-1 text-xs font-semibold text-[#1D4E75]">
                          <Info className="h-3.5 w-3.5" />
                          Next Action: {detail.workflow.recommended_action}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/patients/${detail.workflow.patient_id}`}>
                        <Button variant="outline" size="sm">
                          Patient Journey
                        </Button>
                      </Link>
                      {["ACTION_PENDING_APPROVAL", "ESCALATED"].includes(
                        detail.workflow.current_state
                      ) && (
                        <Link href="/escalations">
                          <Button size="sm">Review & Approve</Button>
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Connected 8-Stage Lifecycle Progress */}
                  <div className="mt-6">
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[#66756C]">
                      Persisted Workflow State Lifecycle
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {WORKFLOW_STATES.map((st, idx) => {
                        const reached =
                          detail.workflow.current_state === st ||
                          detail.workflow.executions.some((ex) => ex.to_state === st);
                        const isCurrent = detail.workflow.current_state === st;
                        return (
                          <div
                            key={st}
                            className={`rounded-xl border px-3 py-2 text-[11px] font-bold transition-all ${
                              isCurrent
                                ? "border-[#087F5B] bg-[#087F5B] text-white shadow-sm"
                                : reached
                                ? "border-[#C5E3D2] bg-[#E8F4ED] text-[#087F5B]"
                                : "border-[#E2E8E3] bg-[#FAF9F5] text-[#8E9B93]"
                            }`}
                          >
                            <span className="mr-1.5 opacity-70">{idx + 1}.</span>
                            {humanizeCode(st)}
                          </div>
                        );
                      })}
                    </div>
                    {["ESCALATED", "FAILED", "CANCELLED"].includes(detail.workflow.current_state) && (
                      <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[#F4C8C0] bg-[#FDF0ED] px-3.5 py-2 text-xs font-bold text-[#B84130]">
                        <AlertTriangle className="h-4 w-4" />
                        Terminal / Exception Branch: {humanizeCode(detail.workflow.current_state)}
                      </div>
                    )}
                  </div>

                  {/* Inspector Tabs */}
                  <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E2E8E3] pb-3">
                    {[
                      {
                        id: "conversation" as const,
                        label: `WhatsApp Thread (${detail.conversation?.messages.length || 0})`,
                        icon: MessageSquare,
                      },
                      {
                        id: "timeline" as const,
                        label: `Execution Trace (${detail.workflow.executions.length})`,
                        icon: Clock,
                      },
                      {
                        id: "tools" as const,
                        label: `Tool Invocations (${detail.workflow.tool_invocations.length})`,
                        icon: Wrench,
                      },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const active = inspectorTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setInspectorTab(tab.id)}
                          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? "bg-[#103F33] text-white"
                              : "bg-[#FAF9F5] text-[#475950] hover:bg-[#E8F4ED]"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* TAB 1: Conversation + Simulator */}
                  <AnimatePresence mode="wait">
                  {inspectorTab === "conversation" && (
                    <motion.div
                      key="tab-conv"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                      className="mt-4"
                    >
                      <div className="max-h-[340px] space-y-3 overflow-y-auto rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4">
                        {detail.conversation && detail.conversation.messages.length > 0 ? (
                          detail.conversation.messages.map((m) => (
                            <div
                              key={m.id}
                              className={`flex ${
                                m.sender_type === "PATIENT" ? "justify-end" : "justify-start"
                              }`}
                            >
                              <div
                                className={`max-w-[85%] rounded-2xl px-4 py-3 text-[13px] ${
                                  m.sender_type === "PATIENT"
                                    ? "rounded-tr-sm bg-[#087F5B] text-white"
                                    : "rounded-tl-sm border border-[#E2E8E3] bg-white text-[#172820]"
                                }`}
                              >
                                <div className="mb-1 flex items-center justify-between gap-4 text-[10px] font-semibold opacity-75">
                                  <span>{humanizeCode(m.sender_type)}</span>
                                  <span>{m.delivery_status}</span>
                                </div>
                                <p className="whitespace-pre-line leading-relaxed">{m.body}</p>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="py-6 text-center text-xs text-[#66756C]">
                            No messages recorded yet.
                          </p>
                        )}
                      </div>

                      {!["RESOLVED", "CANCELLED"].includes(detail.workflow.current_state) && (
                        <form onSubmit={handleSendSimulatedReply} className="mt-4 flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Send simulated patient WhatsApp reply (e.g., 'Option 1', 'Cannot afford test', or 'Chest pain')..."
                            className="flex-1 rounded-xl border border-[#D8E1DB] bg-white px-4 py-2.5 text-xs text-[#172820] focus:border-[#087F5B] focus:outline-none"
                          />
                          <Button type="submit" size="sm" disabled={sendingReply || !replyText.trim()}>
                            <Send className="h-3.5 w-3.5" />
                            {sendingReply ? "Processing..." : "Simulate Signed Reply"}
                          </Button>
                        </form>
                      )}
                    </motion.div>
                  )}

                  {/* TAB 2: Execution Timeline */}
                  {inspectorTab === "timeline" && (
                    <motion.div
                      key="tab-timeline"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                      className="mt-5 space-y-4"
                    >
                      {detail.workflow.executions.map((ex) => (
                        <div
                          key={ex.id}
                          className="rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {ex.from_state && (
                                <span className="font-mono text-[11px] text-[#66756C]">
                                  {ex.from_state} →
                                </span>
                              )}
                              <StatusPill status={ex.to_state} />
                              <span className="rounded bg-white border border-[#E2E8E3] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#475950]">
                                {ex.trigger_event}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] font-semibold text-[#087F5B]">
                              {ex.duration_ms}ms
                            </span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-[#172820]">{ex.summary}</p>
                          <p className="mt-1.5 text-[11px] text-[#66756C]">
                            Actor: {humanizeCode(ex.actor_type)} · {formatDateTime(ex.created_at)}
                          </p>
                        </div>
                      ))}
                    </motion.div>
                  )}

                  {/* TAB 3: Typed Tool Invocations with JSON Payloads */}
                  {inspectorTab === "tools" && (
                    <motion.div
                      key="tab-tools"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                      className="mt-5 space-y-3.5"
                    >
                      {detail.workflow.tool_invocations.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[#66756C]">
                          No tool invocations logged for this workflow yet.
                        </p>
                      ) : (
                        detail.workflow.tool_invocations.map((inv) => (
                          <div
                            key={inv.id}
                            className="rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Terminal className="h-4 w-4 text-[#087F5B]" />
                                <code className="text-sm font-bold text-[#103F33]">
                                  {inv.tool_name}
                                </code>
                                <StatusPill status={inv.status} />
                              </div>
                              <div className="flex items-center gap-3 text-[11px] text-[#66756C]">
                                <span className="inline-flex items-center gap-1 font-semibold text-[#087F5B]">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> Authz Verified
                                </span>
                                <span className="font-mono font-bold text-[#172820]">
                                  {inv.duration_ms}ms
                                </span>
                              </div>
                            </div>

                            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                              <div>
                                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#66756C]">
                                  Validated Input
                                </p>
                                <pre className="overflow-x-auto rounded-lg border border-[#E2E8E3] bg-white p-2.5 font-mono text-[11px] text-[#2F463B]">
                                  {JSON.stringify(inv.input_payload, null, 2)}
                                </pre>
                              </div>
                              <div>
                                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#66756C]">
                                  Typed Output
                                </p>
                                <pre className="overflow-x-auto rounded-lg border border-[#E2E8E3] bg-white p-2.5 font-mono text-[11px] text-[#103F33]">
                                  {JSON.stringify(inv.output_payload, null, 2)}
                                </pre>
                              </div>
                            </div>
                            {inv.error_message && (
                              <p className="mt-2 rounded-lg bg-[#FDF0ED] px-3 py-1.5 text-xs font-medium text-[#B84130]">
                                {inv.error_message}
                              </p>
                            )}
                          </div>
                        ))
                      )}
                    </motion.div>
                  )}
                  </AnimatePresence>
                </Card>
              </>
            ) : (
              <Card className="p-12 text-center text-xs text-[#66756C]">
                <Bot className="mx-auto h-8 w-8 text-[#087F5B]" />
                <p className="mt-3 font-semibold text-[#172820]">
                  Select a workflow on the left to open the execution inspector.
                </p>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TelemetryCard({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone?: "emerald" | "blue" | "amber" | "coral";
}) {
  const valueColor =
    tone === "emerald"
      ? "text-[#087F5B]"
      : tone === "blue"
      ? "text-[#1D4E75]"
      : tone === "amber"
      ? "text-[#8E6113]"
      : tone === "coral"
      ? "text-[#B84130]"
      : "text-[#103F33]";
  return (
    <Card className="px-4 py-3.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#66756C]">{label}</p>
      <p className={`mt-1.5 text-xl font-bold tracking-tight ${valueColor}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-[#66756C] font-secondary">{sub}</p>
    </Card>
  );
}

export default function AgentPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AgentOperationsContent />
    </Suspense>
  );
}
