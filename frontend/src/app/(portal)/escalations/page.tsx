"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";
import {
  AlertTriangle,
  CheckCircle2,
  MessageSquare,
  Phone,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  XCircle,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { EscalationItem, UserSummary } from "@/lib/types";
import { formatDateTime, humanizeCode } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Skeleton,
  StatusPill,
} from "@/components/ui/Primitives";

export default function EscalationsPage() {
  const { toast } = useToast();
  const [escalations, setEscalations] = useState<EscalationItem[]>([]);
  const [staff, setStaff] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [pendingAction, setPendingAction] = useState<{
    item: EscalationItem;
    decision: "APPROVE" | "REJECT" | "ACKNOWLEDGE" | "RESOLVE";
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      const [escList, usersList] = await Promise.all([
        apiFetch<EscalationItem[]>(`/api/v1/escalations?${params.toString()}`),
        apiFetch<UserSummary[]>("/api/v1/settings/users").catch(() => []),
      ]);
      setEscalations(escList);
      setStaff(usersList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load escalations.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const executeDecision = async () => {
    if (!pendingAction) return;
    setSubmitting(true);
    const { item, decision } = pendingAction;
    try {
      await apiFetch(`/api/v1/escalations/${item.id}/decision`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          notes: notesById[item.id] || "",
        }),
      });
      toast(
        "success",
        `Escalation ${humanizeCode(decision)}d`,
        `Action recorded and audit trail updated for ${item.patient_name}.`
      );
      setPendingAction(null);
      void load();
    } catch (err) {
      toast("error", "Decision failed", err instanceof ApiError ? err.message : "Unexpected error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssign = async (escalationId: string, userId: string) => {
    try {
      await apiFetch(`/api/v1/escalations/${escalationId}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ assigned_to_user_id: userId }),
      });
      toast("success", "Coordinator Reassigned", "Case owner updated.");
      void load();
    } catch (err) {
      toast("error", "Assignment failed", err instanceof ApiError ? err.message : "Unexpected error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#B84130]">
            Human-in-the-Loop Governance
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#103F33]">
            Escalations & Approval Workspace
          </h1>
          <p className="mt-1 text-sm text-[#66756C] font-secondary">
            Authorize sensitive appointment & financial assistance actions, assign owners, and
            acknowledge urgent clinical safety alerts.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Queue
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {["PENDING", "ACKNOWLEDGED", "APPROVED", "RESOLVED", "REJECTED", "ALL"].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`rounded-xl border px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              statusFilter === tab
                ? "border-[#103F33] bg-[#103F33] text-white"
                : "border-[#D8E1DB] bg-white text-[#475950] hover:bg-[#E8F4ED]"
            }`}
          >
            {humanizeCode(tab)}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52 w-full" />
          ))}
        </div>
      ) : escalations.length === 0 ? (
        <EmptyState
          title={`No ${humanizeCode(statusFilter).toLowerCase()} escalations`}
          description="Pending coordinator approvals and urgent clinical safety alerts will appear here."
        />
      ) : (
        <div className="space-y-5">
          {escalations.map((esc, idx) => {
            const isCritical = esc.severity === "CRITICAL";
            const isActionable = ["PENDING", "ACKNOWLEDGED"].includes(esc.status);

            return (
              <motion.div
                key={esc.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.05, ease: EASE_PREMIUM }}
              >
              <Card
                elevated={isCritical}
                className={`overflow-hidden ${isCritical ? "border-[#E47767]" : ""}`}
              >
                {isCritical && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#B84130] px-6 py-2.5 text-xs font-bold text-white">
                    <span className="inline-flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4" />
                      CRITICAL CLINICAL SAFETY ESCALATION — Immediate Clinician Callback Required
                    </span>
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px]">
                      Zero AI Diagnosis Issued
                    </span>
                  </div>
                )}

                <div className="p-6">
                  {/* Top Row: Patient Context & Assignment */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8E3] pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          href={`/patients/${esc.patient_id}`}
                          className="text-lg font-bold text-[#103F33] hover:underline"
                        >
                          {esc.patient_name}
                        </Link>
                        <StatusPill status={esc.severity} />
                        <StatusPill status={esc.category} />
                        <StatusPill status={esc.status} />
                      </div>
                      <p className="mt-1.5 text-xs text-[#66756C] font-secondary">
                        MRN: <span className="font-mono font-semibold text-[#172820]">{esc.patient_mrn}</span> ·{" "}
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#172820]">
                          <Phone className="h-3 w-3 text-[#087F5B]" />
                          {esc.patient_phone}
                        </span>{" "}
                        · Raised {formatDateTime(esc.created_at)}
                      </p>
                    </div>

                    {staff.length > 0 && isActionable && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#66756C]">Owner:</span>
                        <select
                          aria-label="Assign coordinator"
                          value={esc.assigned_to_user_id || ""}
                          onChange={(e) => void handleAssign(esc.id, e.target.value)}
                          className="rounded-xl border border-[#D8E1DB] bg-[#FAF9F5] px-3 py-2 text-xs font-semibold text-[#172820]"
                        >
                          <option value="">Unassigned</option>
                          {staff.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.full_name} ({u.role_display_name})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Body Split: Reason + Conversation | Agent Actions + Recommended Next Step */}
                  <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-7">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#66756C]">
                          Escalation Reason
                        </p>
                        <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#172820]">
                          {esc.reason}
                        </p>
                      </div>

                      {esc.conversation_summary && (
                        <div className="rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4">
                          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#66756C]">
                            <MessageSquare className="h-3.5 w-3.5 text-[#087F5B]" />
                            Preserved Conversation Context
                          </p>
                          <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#475950] font-secondary">
                            {esc.conversation_summary}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-4 lg:col-span-5">
                      <div className="rounded-xl border border-[#E2E8E3] bg-white p-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#66756C]">
                          Previous Agent Actions Performed
                        </p>
                        <ul className="mt-2.5 space-y-2 text-xs text-[#2F463B] font-secondary">
                          {esc.agent_actions_taken.map((act, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#087F5B]" />
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div
                        className={`rounded-xl border p-4 ${
                          isCritical
                            ? "border-[#F4C8C0] bg-[#FDF0ED]"
                            : "border-[#C5E3D2] bg-[#E8F4ED]/80"
                        }`}
                      >
                        <p
                          className={`text-[11px] font-bold uppercase tracking-wider ${
                            isCritical ? "text-[#B84130]" : "text-[#087F5B]"
                          }`}
                        >
                          Recommended Next Action
                        </p>
                        <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#172820]">
                          {esc.recommended_next_action}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Decision Controls */}
                  {isActionable ? (
                    <div className="mt-5 flex flex-col gap-3 border-t border-[#E2E8E3] pt-5 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        placeholder="Add decision notes or triage findings (persisted in immutable audit log)..."
                        value={notesById[esc.id] || ""}
                        onChange={(e) => setNotesById({ ...notesById, [esc.id]: e.target.value })}
                        className="flex-1 rounded-xl border border-[#D8E1DB] bg-[#FAF9F5] px-4 py-2.5 text-xs text-[#172820] focus:border-[#087F5B] focus:bg-white focus:outline-none"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        {isCritical ? (
                          <>
                            {esc.status === "PENDING" && (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => setPendingAction({ item: esc, decision: "ACKNOWLEDGE" })}
                              >
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Acknowledge Clinical Alert
                              </Button>
                            )}
                            <Button
                              size="sm"
                              onClick={() => setPendingAction({ item: esc, decision: "RESOLVE" })}
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              Mark Triaged & Resolved
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              onClick={() => setPendingAction({ item: esc, decision: "APPROVE" })}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve & Execute
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setPendingAction({ item: esc, decision: "REJECT" })}
                            >
                              <XCircle className="h-3.5 w-3.5 text-[#B84130]" />
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8E3] pt-3.5 text-xs text-[#66756C]">
                      <span>
                        Decided by <strong className="text-[#172820]">{esc.decided_by_name || "Staff"}</strong>
                        {esc.decision_notes ? ` · "${esc.decision_notes}"` : ""}
                      </span>
                      <span>Closed {formatDateTime(esc.resolved_at || esc.updated_at)}</span>
                    </div>
                  )}
                </div>
              </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={`Confirm ${humanizeCode(pendingAction?.decision)} Action`}
        description={
          pendingAction?.decision === "APPROVE"
            ? `Approve this action for ${pendingAction.item.patient_name}? The agent will execute the authorized booking or support coordination step and dispatch a WhatsApp confirmation.`
            : pendingAction?.decision === "ACKNOWLEDGE"
            ? `Record your clinical acknowledgement for ${pendingAction.item.patient_name}'s urgent symptom alert?`
            : `Proceed with ${humanizeCode(pendingAction?.decision)} on this escalation?`
        }
        confirmLabel={humanizeCode(pendingAction?.decision)}
        confirmVariant={pendingAction?.decision === "REJECT" ? "danger" : "primary"}
        busy={submitting}
        onConfirm={() => void executeDecision()}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
