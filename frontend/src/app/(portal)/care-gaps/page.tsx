"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bot, CheckCircle2, Play, Plus, RefreshCw } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { CareTaskItem, PatientListItem, WorkflowItem } from "@/lib/types";
import { formatDateTime, humanizeCode } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  Skeleton,
  StatusPill,
} from "@/components/ui/Primitives";

export default function CareGapsPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [tasks, setTasks] = useState<CareTaskItem[]>([]);
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("UNRESOLVED");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [triggeringId, setTriggeringId] = useState<string | null>(null);
  const [resolveTarget, setResolveTarget] = useState<CareTaskItem | null>(null);
  const [resolving, setResolving] = useState(false);

  const [form, setForm] = useState({
    patient_id: "",
    task_type: "FOLLOW_UP_APPOINTMENT",
    title: "",
    description: "",
    due_date: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
    priority: "HIGH",
    status: "MISSED",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter === "UNRESOLVED") {
        params.set("unresolved_only", "true");
      } else if (statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }
      if (typeFilter !== "ALL") params.set("task_type", typeFilter);
      if (priorityFilter !== "ALL") params.set("priority", priorityFilter);

      const [gapsList, patientList] = await Promise.all([
        apiFetch<CareTaskItem[]>(`/api/v1/care-gaps?${params.toString()}`),
        apiFetch<PatientListItem[]>("/api/v1/patients"),
      ]);
      setTasks(gapsList);
      setPatients(patientList);
      if (!form.patient_id && patientList.length > 0) {
        setForm((prev) => ({ ...prev, patient_id: patientList[0].id }));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load care gaps.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, priorityFilter, form.patient_id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patient_id || form.title.trim().length < 3) {
      toast("error", "Validation Error", "Select a patient and enter a descriptive care task title.");
      return;
    }
    setCreating(true);
    try {
      await apiFetch("/api/v1/care-gaps", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          due_date: new Date(form.due_date).toISOString(),
        }),
      });
      toast("success", "Care Task Created", "Care gap added to the active coordination queue.");
      setCreateOpen(false);
      setForm((prev) => ({ ...prev, title: "", description: "" }));
      void load();
    } catch (err) {
      toast("error", "Failed to create care task", err instanceof ApiError ? err.message : "Unexpected error");
    } finally {
      setCreating(false);
    }
  };

  const handleTriggerAgent = async (task: CareTaskItem) => {
    setTriggeringId(task.id);
    try {
      const wf = await apiFetch<WorkflowItem>("/api/v1/workflows/trigger", {
        method: "POST",
        body: JSON.stringify({ care_task_id: task.id }),
      });
      toast(
        "success",
        "Autonomous Workflow Launched",
        `Proactive outreach initiated for ${task.patient_name} (${humanizeCode(wf.current_state)}).`
      );
      router.push(`/agent?workflow=${wf.id}`);
    } catch (err) {
      toast("error", "Failed to start agent", err instanceof ApiError ? err.message : "Unexpected error");
    } finally {
      setTriggeringId(null);
    }
  };

  const handleResolveTask = async () => {
    if (!resolveTarget) return;
    setResolving(true);
    try {
      await apiFetch(`/api/v1/care-gaps/${resolveTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "RESOLVED",
          resolution_notes: "Marked resolved manually from Care Gaps workspace.",
        }),
      });
      toast("success", "Care Gap Resolved", `"${resolveTarget.title}" marked as resolved.`);
      setResolveTarget(null);
      void load();
    } catch (err) {
      toast("error", "Update failed", err instanceof ApiError ? err.message : "Unexpected error");
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#087F5B]">
            Care-Gap Queue
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#103F33]">
            Post-Discharge Care Gaps
          </h1>
          <p className="mt-1 text-sm text-[#66756C] font-secondary">
            Missed appointments, pending diagnostics, reported patient barriers, and autonomous
            resolution workflows.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New Care Task
          </Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-1">
            {[
              { id: "UNRESOLVED", label: "Unresolved" },
              { id: "ALL", label: "All Tasks" },
              { id: "ESCALATED", label: "Escalated" },
              { id: "RESOLVED", label: "Resolved" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-[#103F33] text-white"
                    : "text-[#475950] hover:text-[#103F33]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by task type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-[#D8E1DB] bg-white px-3.5 py-2 text-xs font-semibold text-[#172820]"
            >
              <option value="ALL">All Care Types</option>
              <option value="FOLLOW_UP_APPOINTMENT">Follow-Up Appointments</option>
              <option value="DIAGNOSTIC_TEST">Diagnostic Tests</option>
              <option value="SYMPTOM_CHECKIN">Symptom Check-Ins</option>
              <option value="MEDICATION_CHECKIN">Medication Check-Ins</option>
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-xl border border-[#D8E1DB] bg-white px-3.5 py-2 text-xs font-semibold text-[#172820]"
            >
              <option value="ALL">All Priorities</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : loading ? (
        <Card className="p-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </Card>
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No care gaps in this view"
          description="Create a new care task or switch filters to review resolved cases."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8E3] bg-[#FAF9F5] text-[#66756C]">
                <tr>
                  <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider">Patient</th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">Care Task & Barrier</th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">Priority</th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">Coordinator</th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">Status / Agent State</th>
                  <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E3]">
                {tasks.map((task) => (
                  <tr key={task.id} className="transition-colors hover:bg-[#FAF9F5]">
                    <td className="px-6 py-4">
                      <Link
                        href={`/patients/${task.patient_id}`}
                        className="text-sm font-bold text-[#103F33] hover:underline"
                      >
                        {task.patient_name}
                      </Link>
                      <p className="font-mono text-[11px] text-[#66756C]">{task.patient_mrn}</p>
                    </td>
                    <td className="px-4 py-4 max-w-md">
                      <p className="text-sm font-semibold text-[#172820]">{task.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#66756C] font-secondary">
                        {humanizeCode(task.task_type)} · Due {formatDateTime(task.due_date)}
                      </p>
                      {task.barrier_category && (
                        <div className="mt-1.5 flex items-center gap-2">
                          <StatusPill status={task.barrier_category} />
                          {task.barrier_summary && (
                            <span className="truncate text-[11px] text-[#475950]">
                              {task.barrier_summary}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <StatusPill status={task.priority} />
                    </td>
                    <td className="px-4 py-4 font-medium text-[#475950]">
                      {task.assigned_coordinator_name || "Unassigned"}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col items-start gap-1.5">
                        <StatusPill status={task.status} />
                        {task.active_workflow_state && (
                          <Link
                            href={`/agent?workflow=${task.active_workflow_id}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#087F5B] hover:underline"
                          >
                            <Bot className="h-3.5 w-3.5" />
                            {humanizeCode(task.active_workflow_state)}
                          </Link>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {task.status !== "RESOLVED" && (
                          <>
                            <Button
                              size="sm"
                              disabled={triggeringId === task.id}
                              onClick={() => void handleTriggerAgent(task)}
                            >
                              <Play className="h-3.5 w-3.5" />
                              {triggeringId === task.id ? "Starting..." : "Run Agent"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setResolveTarget(task)}
                              title="Mark Resolved"
                            >
                              <CheckCircle2 className="h-4 w-4 text-[#087F5B]" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Care-Gap Task"
        subtitle="Track a missed appointment, pending diagnostic order, or post-discharge check-in."
      >
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#172820]">Patient *</label>
            <select
              required
              value={form.patient_id}
              onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} ({p.mrn})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#172820]">Task Type</label>
              <select
                value={form.task_type}
                onChange={(e) => setForm({ ...form, task_type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3 py-2.5 text-sm"
              >
                <option value="FOLLOW_UP_APPOINTMENT">Follow-Up Appointment</option>
                <option value="DIAGNOSTIC_TEST">Diagnostic Test</option>
                <option value="SYMPTOM_CHECKIN">Symptom Check-In</option>
                <option value="MEDICATION_CHECKIN">Medication Check-In</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172820]">Initial Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3 py-2.5 text-sm"
              >
                <option value="MISSED">Missed</option>
                <option value="OVERDUE">Overdue</option>
                <option value="PENDING">Pending</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172820]">Title *</label>
            <input
              type="text"
              required
              placeholder="e.g., 14-Day Cardiology Echocardiogram Follow-Up"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#172820]">Due Date</label>
              <input
                type="datetime-local"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172820]">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3 py-2.5 text-sm"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172820]">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Clinical context or missed visit details..."
              className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create Care Task"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(resolveTarget)}
        title="Mark Care Gap Resolved?"
        description={`Confirm that "${resolveTarget?.title}" for ${resolveTarget?.patient_name} has been resolved.`}
        confirmLabel="Mark Resolved"
        busy={resolving}
        onConfirm={() => void handleResolveTask()}
        onCancel={() => setResolveTarget(null)}
      />
    </div>
  );
}
