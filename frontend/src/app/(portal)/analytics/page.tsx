"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch, ApiError } from "@/lib/api";
import type { AnalyticsOverview } from "@/lib/types";
import { humanizeCode } from "@/lib/format";
import { Button, Card, ErrorState, Skeleton } from "@/components/ui/Primitives";

const PALETTE = ["#087F5B", "#1D4E75", "#E7B45A", "#E47767", "#14A477"];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await apiFetch<AnalyticsOverview>("/api/v1/analytics/overview");
      setData(overview);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#087F5B]">
            Performance Telemetry
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#103F33]">
            Operational Analytics
          </h1>
          <p className="mt-1 text-sm text-[#66756C] font-secondary">
            Care-gap closure trends, follow-up completion, escalation distribution, and patient
            engagement — 100% database-derived.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : loading || !data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="border-[#C5E3D2] bg-gradient-to-br from-white to-[#E8F4ED]/60 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                Overall Completion Rate
              </p>
              <p className="mt-2 text-3xl font-bold text-[#087F5B]">
                {data.kpis.overall_completion_rate}%
              </p>
              <p className="mt-1 text-xs text-[#66756C]">
                {data.kpis.resolved_care_tasks} of {data.kpis.total_care_tasks} care tasks closed
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#66756C]">
                Average Resolution Time
              </p>
              <p className="mt-2 text-3xl font-bold text-[#103F33]">
                {data.kpis.average_resolution_hours}h
              </p>
              <p className="mt-1 text-xs text-[#66756C]">From detection to verified closure</p>
            </Card>
            <Card className="border-[#CDE0EE] bg-gradient-to-br from-white to-[#EAF1F7]/65 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D4E75]">
                Patient Response Rate
              </p>
              <p className="mt-2 text-3xl font-bold text-[#1D4E75]">
                {data.kpis.patient_response_rate}%
              </p>
              <p className="mt-1 text-xs text-[#66756C]">
                {data.kpis.replied_conversations} replied / {data.kpis.contacted_conversations} contacted
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#66756C]">
                Total Agent Workflows
              </p>
              <p className="mt-2 text-3xl font-bold text-[#103F33]">{data.kpis.total_workflows}</p>
              <p className="mt-1 text-xs text-[#66756C]">Persisted stateful orchestrations</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="text-base font-bold text-[#103F33]">7-Day Care-Gap Resolution Trend</h2>
              <p className="text-xs text-[#66756C] font-secondary">
                Detected vs. resolved vs. escalated records by date
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.resolution_trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE9" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Area type="monotone" dataKey="detected" name="Detected" stroke="#3B82B6" fill="#EAF1F7" strokeWidth={2} />
                    <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#087F5B" fill="#14A477" fillOpacity={0.22} strokeWidth={2.5} />
                    <Area type="monotone" dataKey="escalated" name="Escalated" stroke="#E47767" fill="#E47767" fillOpacity={0.16} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-bold text-[#103F33]">Follow-Up Completion by Task Type</h2>
              <p className="text-xs text-[#66756C] font-secondary">
                Total tasks vs. resolved tasks across care pathways
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.follow_up_by_type.map((r) => ({
                      ...r,
                      label: humanizeCode(r.task_type),
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE9" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="total" name="Total Tasks" fill="#CDE0EE" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="resolved" name="Resolved" fill="#087F5B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-bold text-[#103F33]">Escalation Categories</h2>
              <p className="text-xs text-[#66756C] font-secondary">
                Distribution of human-in-the-loop reviews and clinical alerts
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={data.escalation_categories.map((e) => ({
                      ...e,
                      label: humanizeCode(e.category),
                    }))}
                    margin={{ left: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE9" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="label" type="category" width={150} tick={{ fontSize: 11, fill: "#172820" }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Escalations" radius={[0, 6, 6, 0]}>
                      {data.escalation_categories.map((_, idx) => (
                        <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-bold text-[#103F33]">Workflow Success, Escalation & Failure</h2>
              <p className="text-xs text-[#66756C] font-secondary">
                Current terminal and in-progress states across all persisted workflows
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.workflow_outcomes.map((o) => ({
                      ...o,
                      label: humanizeCode(o.status),
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E8EDE9" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#66756C" }} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Workflows" radius={[6, 6, 0, 0]}>
                      {data.workflow_outcomes.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={
                            entry.status === "RESOLVED"
                              ? "#087F5B"
                              : entry.status === "FAILED"
                              ? "#E47767"
                              : entry.status === "ESCALATED"
                              ? "#E7B45A"
                              : "#1D4E75"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
