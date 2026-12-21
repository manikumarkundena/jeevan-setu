"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { AnalyticsOverview, DashboardSummary, EscalationItem } from "@/lib/types";
import { formatDateTime, formatRelativeTime, humanizeCode } from "@/lib/format";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Skeleton,
  StatusPill,
} from "@/components/ui/Primitives";

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [escalations, setEscalations] = useState<EscalationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, anaRes, escRes] = await Promise.all([
        apiFetch<DashboardSummary>("/api/v1/dashboard/summary"),
        apiFetch<AnalyticsOverview>("/api/v1/analytics/overview"),
        apiFetch<EscalationItem[]>("/api/v1/escalations?status=PENDING"),
      ]);
      setSummary(sumRes);
      setAnalytics(anaRes);
      setEscalations(escRes);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load hospital operations data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return "Good morning";
    if (hr < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    []
  );

  const criticalEscCount = escalations.filter((e) => e.severity === "CRITICAL").length;
  const totalWorkflows = analytics?.workflow_outcomes.reduce((acc, w) => acc + w.count, 0) || 0;

  return (
    <div className="space-y-7">
      {/* TOP EXECUTIVE HEADER */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_PREMIUM }}
        className="relative overflow-hidden rounded-2xl border border-[#D4E2D9] bg-gradient-to-r from-white via-[#F9FCF9] to-[#E9F5EE]/80 p-6 shadow-[0_10px_30px_-14px_rgba(16,63,51,0.14)]"
      >
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#087F5B]">
              <span className="rounded-full bg-[#E8F4ED] border border-[#C5E3D2] px-2.5 py-0.5">
                {user?.hospital_name || "Sahyadri Care Institute"}
              </span>
              <span className="text-[#66756C] font-secondary">· {todayFormatted}</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#103F33] sm:text-3xl">
              {greeting}, {user?.full_name || "Care Team"}
            </h1>
            <p className="mt-1 text-sm text-[#66756C] font-secondary">
              Post-discharge care-gap telemetry, autonomous WhatsApp workflows, and human escalation
              queues — derived live from persisted database records.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Link href="/patients">
              <Button variant="secondary" size="sm">
                <UserPlus className="h-3.5 w-3.5" />
                Patients Roster
              </Button>
            </Link>
            <Link href="/agent">
              <Button size="sm">
                <Sparkles className="h-3.5 w-3.5" />
                Agent Command Centre
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : loading || !summary || !analytics ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="p-5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-4 h-9 w-20" />
                <Skeleton className="mt-3 h-3 w-full" />
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <Skeleton className="h-80 xl:col-span-8" />
            <Skeleton className="h-80 xl:col-span-4" />
          </div>
        </div>
      ) : (
        <>
          {/* 4 RICH CONTEXTUAL KPI CARDS */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {/* KPI 1: Active Patients */}
            <Link href="/patients" className="group block">
              <Card className="h-full p-5 transition-all group-hover:border-[#087F5B]/40 group-hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#66756C]">
                    Active Patients
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF1F7] text-[#1D4E75]">
                    <Users className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="text-3xl font-bold tracking-tight text-[#103F33]">
                    {summary.metrics.active_patients}
                  </span>
                  <span className="text-xs font-semibold text-[#1D4E75]">
                    {analytics.kpis.patient_response_rate}% WhatsApp reply rate
                  </span>
                </div>
                <p className="mt-2.5 text-xs text-[#66756C] font-secondary">
                  {analytics.kpis.replied_conversations} of {analytics.kpis.contacted_conversations}{" "}
                  contacted patients actively engaged
                </p>
              </Card>
            </Link>

            {/* KPI 2: Open Care Gaps */}
            <Link href="/care-gaps" className="group block">
              <Card className="h-full p-5 transition-all group-hover:border-[#E7B45A] group-hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#66756C]">
                    Open Care Gaps
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF7E8] text-[#8E6113]">
                    <ClipboardList className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="text-3xl font-bold tracking-tight text-[#172820]">
                    {summary.metrics.pending_care_tasks}
                  </span>
                  <span className="text-xs font-semibold text-[#8E6113]">
                    of {analytics.kpis.total_care_tasks} total tasks
                  </span>
                </div>
                <p className="mt-2.5 text-xs text-[#66756C] font-secondary">
                  Avg closure time: <strong className="text-[#172820]">{analytics.kpis.average_resolution_hours}h</strong>{" "}
                  across active pathways
                </p>
              </Card>
            </Link>

            {/* KPI 3: Successfully Resolved Cases */}
            <Link href="/analytics" className="group block">
              <Card className="h-full border-[#C5E3D2] bg-gradient-to-br from-white to-[#E8F4ED]/55 p-5 transition-all group-hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                    Resolved Care Gaps
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F4ED] text-[#087F5B]">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="text-3xl font-bold tracking-tight text-[#087F5B]">
                    {summary.metrics.resolved_care_gaps}
                  </span>
                  <span className="rounded-full bg-[#E8F4ED] px-2 py-0.5 text-xs font-bold text-[#087F5B]">
                    {summary.metrics.follow_up_completion_rate}% completion
                  </span>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#DCEAE1]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, summary.metrics.follow_up_completion_rate)}%` }}
                    transition={{ duration: 0.85, ease: EASE_PREMIUM }}
                    className="h-full rounded-full bg-gradient-to-r from-[#087F5B] to-[#19A77A]"
                  />
                </div>
              </Card>
            </Link>

            {/* KPI 4: Escalations Requiring Attention */}
            <Link href="/escalations" className="group block">
              <Card
                className={`h-full p-5 transition-all group-hover:shadow-md ${
                  summary.metrics.escalated_cases > 0
                    ? "border-[#F4C8C0] bg-gradient-to-br from-white to-[#FDF0ED]/65"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#B84130]">
                    Escalations Queue
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF0ED] text-[#B84130]">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="text-3xl font-bold tracking-tight text-[#B84130]">
                    {summary.metrics.escalated_cases}
                  </span>
                  {criticalEscCount > 0 ? (
                    <span className="rounded-full bg-[#FDF0ED] border border-[#F4C8C0] px-2 py-0.5 text-[11px] font-bold text-[#B84130]">
                      {criticalEscCount} critical alert{criticalEscCount > 1 ? "s" : ""}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-[#66756C]">Awaiting review</span>
                  )}
                </div>
                <p className="mt-2.5 text-xs text-[#66756C] font-secondary">
                  Human approval & clinical triage actions pending
                </p>
              </Card>
            </Link>
          </div>

          {/* MAIN ASYMMETRIC CONTENT: LEFT (Charts 8 cols) + RIGHT (Escalations & Live Activity 4 cols) */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Left 8 Columns: Two Distinct Charts */}
            <div className="space-y-6 xl:col-span-8">
              {/* Chart 1: Care-Gap Resolution Trend */}
              <Card className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#103F33]">
                      Care-Gap Resolution Trend (Last 7 Days)
                    </h2>
                    <p className="text-xs text-[#66756C] font-secondary">
                      Daily care tasks detected, resolved, and escalated from live hospital records
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1.5 text-[#103F33]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#1D4E75]" /> Detected
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#087F5B]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#14A477]" /> Resolved
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#B84130]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#E47767]" /> Escalated
                    </span>
                  </div>
                </div>
                <div className="mt-5 h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.resolution_trends}>
                      <defs>
                        <linearGradient id="dashResolvedGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#14A477" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#14A477" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="dashDetectedGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82B6" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#3B82B6" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE9" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          borderColor: "#E2E8E3",
                          fontSize: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="detected"
                        name="Detected"
                        stroke="#3B82B6"
                        fill="url(#dashDetectedGrad)"
                        strokeWidth={2.2}
                      />
                      <Area
                        type="monotone"
                        dataKey="resolved"
                        name="Resolved"
                        stroke="#087F5B"
                        fill="url(#dashResolvedGrad)"
                        strokeWidth={2.5}
                      />
                      <Area
                        type="monotone"
                        dataKey="escalated"
                        name="Escalated"
                        stroke="#E47767"
                        fill="#E47767"
                        fillOpacity={0.12}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Chart 2: Patient Follow-Up Completion by Care Pathway */}
              <Card className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#103F33]">
                      Follow-Up Completion by Care Pathway
                    </h2>
                    <p className="text-xs text-[#66756C] font-secondary">
                      Total vs. resolved care tasks across appointments, diagnostics, and check-ins
                    </p>
                  </div>
                  <Link
                    href="/analytics"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#087F5B] hover:underline"
                  >
                    Full Analytics <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="mt-5 h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.follow_up_by_type.map((item) => ({
                        ...item,
                        label: humanizeCode(item.task_type),
                      }))}
                      barGap={6}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE9" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          borderColor: "#E2E8E3",
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="total" name="Total Assigned" fill="#CDE0EE" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="resolved" name="Resolved" fill="#087F5B" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            {/* Right 4 Columns: Priority Escalation Queue + Live Agent Activity */}
            <div className="space-y-6 xl:col-span-4">
              {/* Priority Escalation Queue */}
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#E2E8E3] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#B84130]" />
                    <h2 className="text-sm font-bold text-[#172820]">Priority Escalation Queue</h2>
                  </div>
                  <Link
                    href="/escalations"
                    className="text-xs font-bold text-[#087F5B] hover:underline"
                  >
                    Open Queue
                  </Link>
                </div>
                <div className="divide-y divide-[#E2E8E3]">
                  {escalations.length === 0 ? (
                    <div className="p-5 text-center text-xs text-[#66756C]">
                      No pending escalations right now.
                    </div>
                  ) : (
                    escalations.slice(0, 4).map((esc) => (
                      <div
                        key={esc.id}
                        className={`p-4 transition-colors hover:bg-[#FAF9F5] ${
                          esc.severity === "CRITICAL" ? "bg-[#FDF0ED]/55" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/patients/${esc.patient_id}`}
                            className="text-sm font-bold text-[#103F33] hover:underline truncate"
                          >
                            {esc.patient_name}
                          </Link>
                          <StatusPill status={esc.severity} />
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[#475950] font-secondary">
                          {esc.reason}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-[11px] text-[#66756C]">
                            {humanizeCode(esc.category)} · {formatRelativeTime(esc.created_at)}
                          </span>
                          <Link
                            href="/escalations"
                            className="rounded-lg bg-[#103F33] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#087F5B]"
                          >
                            Review
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>

              {/* Live Agent Activity */}
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#E2E8E3] px-5 py-4">
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-[#087F5B]" />
                    <h2 className="text-sm font-bold text-[#172820]">Recent Agent Activity</h2>
                  </div>
                  <Link href="/agent" className="text-xs font-bold text-[#087F5B] hover:underline">
                    Agent Ops
                  </Link>
                </div>
                <div className="max-h-[340px] divide-y divide-[#E2E8E3] overflow-y-auto">
                  {summary.recent_agent_activity.length === 0 ? (
                    <div className="p-5 text-center text-xs text-[#66756C]">
                      No workflow executions yet.
                    </div>
                  ) : (
                    summary.recent_agent_activity.slice(0, 6).map((ev) => (
                      <div key={ev.id} className="px-5 py-3.5 hover:bg-[#FAF9F5]">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/agent?workflow=${ev.workflow_id}`}
                            className="text-xs font-bold text-[#103F33] hover:underline truncate"
                          >
                            {ev.patient_name}
                          </Link>
                          <span className="shrink-0 text-[10px] text-[#66756C]">
                            {formatRelativeTime(ev.created_at)}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[#475950] font-secondary">
                          {ev.summary}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <StatusPill status={ev.to_state} />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          </div>

          {/* LOWER CONTENT: Priority Patient Follow-Up Table + Upcoming Appointments & Resolution Distribution */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Patient Follow-Up Table (8 cols) */}
            <Card className="overflow-hidden xl:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8E3] px-6 py-4">
                <div>
                  <h2 className="text-base font-bold text-[#103F33]">
                    Priority Patient Follow-Up Queue
                  </h2>
                  <p className="text-xs text-[#66756C] font-secondary">
                    Unresolved post-discharge appointments, diagnostic panels, and symptom checks
                  </p>
                </div>
                <Link
                  href="/care-gaps"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#087F5B] hover:underline"
                >
                  Manage All Care Gaps <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {summary.priority_cases.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="All care gaps closed"
                    description="Every tracked post-discharge care task has been resolved."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E8E3] bg-[#FAF9F5] text-[#66756C]">
                      <tr>
                        <th className="px-6 py-3 font-bold uppercase tracking-wider text-[11px]">Patient</th>
                        <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Care Task</th>
                        <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Barrier</th>
                        <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Priority</th>
                        <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8E3]">
                      {summary.priority_cases.map((c) => (
                        <tr key={c.id} className="hover:bg-[#FAF9F5]">
                          <td className="px-6 py-3.5">
                            <Link
                              href={`/patients/${c.patient_id}`}
                              className="text-sm font-bold text-[#103F33] hover:underline"
                            >
                              {c.patient_name}
                            </Link>
                            <p className="font-mono text-[11px] text-[#66756C]">{c.patient_mrn}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[#172820]">{c.title}</p>
                            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#66756C] font-secondary">
                              <Clock className="h-3 w-3" /> Due {formatDateTime(c.due_date)}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            {c.barrier_category ? (
                              <StatusPill status={c.barrier_category} />
                            ) : (
                              <span className="text-[#66756C]">Pending outreach</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusPill status={c.priority} />
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusPill status={c.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            {/* Right 4 cols: Upcoming Appointments + Workflow Resolution Distribution */}
            <div className="space-y-6 xl:col-span-4">
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#087F5B]" />
                    <h2 className="text-sm font-bold text-[#172820]">Resolution Distribution</h2>
                  </div>
                  <span className="text-xs font-semibold text-[#66756C]">
                    {totalWorkflows} workflows
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {analytics.workflow_outcomes.map((item) => {
                    const pct = totalWorkflows > 0 ? Math.round((item.count / totalWorkflows) * 100) : 0;
                    const barColor =
                      item.status === "RESOLVED"
                        ? "bg-[#14A477]"
                        : item.status === "ESCALATED"
                        ? "bg-[#E7B45A]"
                        : item.status === "FAILED"
                        ? "bg-[#E47767]"
                        : "bg-[#3B82B6]";
                    return (
                      <div key={item.status}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#172820]">
                            {humanizeCode(item.status)}
                          </span>
                          <span className="font-mono text-[#66756C]">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EEF2EF]">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card className="overflow-hidden">
                <div className="flex items-center gap-2 border-b border-[#E2E8E3] px-5 py-4">
                  <Calendar className="h-4 w-4 text-[#087F5B]" />
                  <h2 className="text-sm font-bold text-[#172820]">Upcoming OPD Appointments</h2>
                </div>
                <div className="divide-y divide-[#E2E8E3]">
                  {summary.upcoming_appointments.length === 0 ? (
                    <p className="p-5 text-center text-xs text-[#66756C]">No upcoming appointments.</p>
                  ) : (
                    summary.upcoming_appointments.slice(0, 4).map((appt) => (
                      <div key={appt.id} className="px-5 py-3.5 hover:bg-[#FAF9F5]">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/patients/${appt.patient_id}`}
                            className="text-xs font-bold text-[#103F33] hover:underline"
                          >
                            {appt.patient_name}
                          </Link>
                          <StatusPill status={appt.status} />
                        </div>
                        <p className="mt-1 text-xs font-medium text-[#172820]">
                          {appt.department} · {appt.clinician_name}
                        </p>
                        <p className="mt-1 text-[11px] font-semibold text-[#087F5B]">
                          {formatDateTime(appt.scheduled_at)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
