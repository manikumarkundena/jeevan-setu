"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import type { PatientListItem } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Modal,
  Skeleton,
  StatusPill,
} from "@/components/ui/Primitives";

const PAGE_SIZE = 8;

export default function PatientsPage() {
  const { toast } = useToast();
  const [patients, setPatients] = useState<PatientListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    mrn: "",
    full_name: "",
    phone: "+9198450",
    gender: "unspecified",
    preferred_language: "en",
    risk_level: "MEDIUM",
    department: "Cardiology",
    attending_physician: "Dr. Meera Krishnan",
    primary_diagnosis_summary: "",
    discharge_instructions: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (riskFilter !== "ALL") params.set("risk_level", riskFilter);
      const list = await apiFetch<PatientListItem[]>(`/api/v1/patients?${params.toString()}`);
      setPatients(list);
      setPage(1);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load patients.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, riskFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 180);
    return () => clearTimeout(timer);
  }, [load]);

  const counts = useMemo(
    () => ({
      total: patients.length,
      escalated: patients.filter((p) => p.status === "ESCALATED").length,
      atRisk: patients.filter((p) => p.status === "AT_RISK").length,
      completed: patients.filter((p) => p.status === "COMPLETED").length,
    }),
    [patients]
  );

  const totalPages = Math.max(1, Math.ceil(patients.length / PAGE_SIZE));
  const paginated = patients.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.mrn.trim() || !form.full_name.trim() || form.phone.trim().length < 8) {
      toast("error", "Validation Error", "MRN, full name, and a valid phone number are required.");
      return;
    }
    setCreating(true);
    try {
      await apiFetch("/api/v1/patients", {
        method: "POST",
        body: JSON.stringify({ ...form, is_synthetic: true }),
      });
      toast("success", "Patient Registered", `${form.full_name} added to post-discharge roster.`);
      setModalOpen(false);
      setForm({
        mrn: "",
        full_name: "",
        phone: "+9198450",
        gender: "unspecified",
        preferred_language: "en",
        risk_level: "MEDIUM",
        department: "Cardiology",
        attending_physician: "Dr. Meera Krishnan",
        primary_diagnosis_summary: "",
        discharge_instructions: "",
      });
      void load();
    } catch (err) {
      toast(
        "error",
        "Failed to create patient",
        err instanceof ApiError ? err.message : "Unexpected error"
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#087F5B]">
            Post-Discharge Roster
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#103F33]">
            Patient Management Workspace
          </h1>
          <p className="mt-1 text-sm text-[#66756C] font-secondary">
            Track discharged cohorts, clinical red-flag risk levels, pending diagnostics, and
            longitudinal WhatsApp engagement.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Synthetic Patient
          </Button>
        </div>
      </div>

      {/* Status Chip Summary Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Matching", val: counts.total, tone: "bg-white border-[#E2E8E3] text-[#103F33]" },
          { label: "At Risk", val: counts.atRisk, tone: "bg-[#FDF7E8]/70 border-[#F2DCAA] text-[#8E6113]" },
          { label: "Escalated", val: counts.escalated, tone: "bg-[#FDF0ED]/80 border-[#F4C8C0] text-[#B84130]" },
          { label: "Completed Pathway", val: counts.completed, tone: "bg-[#E8F4ED]/70 border-[#C5E3D2] text-[#087F5B]" },
        ].map((item) => (
          <div key={item.label} className={`rounded-xl border px-4 py-3.5 ${item.tone}`}>
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{item.label}</p>
            <p className="mt-1 text-2xl font-bold">{item.val}</p>
          </div>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#7A8A81]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient name, MRN, or WhatsApp phone..."
              className="w-full rounded-xl border border-[#D8E1DB] bg-[#FAF9F5] py-2 pl-10 pr-3 text-sm text-[#172820] focus:border-[#087F5B] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-1">
              {["ALL", "ACTIVE", "AT_RISK", "ESCALATED", "COMPLETED"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    statusFilter === st
                      ? "bg-[#103F33] text-white"
                      : "text-[#475950] hover:text-[#103F33]"
                  }`}
                >
                  {st === "ALL" ? "All" : st.replace("_", " ")}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by risk"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="rounded-xl border border-[#D8E1DB] bg-white px-3.5 py-2 text-xs font-semibold text-[#172820]"
            >
              <option value="ALL">All Risk Levels</option>
              <option value="CRITICAL">Critical Risk</option>
              <option value="HIGH">High Risk</option>
              <option value="MEDIUM">Medium Risk</option>
              <option value="LOW">Low Risk</option>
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
      ) : patients.length === 0 ? (
        <EmptyState
          title="No matching patients"
          description="Try broadening your search filters or register a new post-discharge patient."
          action={
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <UserPlus className="h-4 w-4" />
              Add Synthetic Patient
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8E3] bg-[#FAF9F5] text-[#66756C]">
                <tr>
                  <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider">Patient</th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">Department & Discharge</th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">WhatsApp & Lang</th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">Risk Level</th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">Open Care Gaps</th>
                  <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-right">Journey</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E3]">
                {paginated.map((p) => {
                  const initials = p.full_name
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((s) => s[0]?.toUpperCase())
                    .join("");
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-[#FAF9F5]">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F4ED] text-xs font-bold text-[#103F33]">
                            {initials}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/patients/${p.id}`}
                                className="text-sm font-bold text-[#103F33] hover:underline"
                              >
                                {p.full_name}
                              </Link>
                              {p.is_synthetic && (
                                <span className="rounded bg-[#F3F5F3] px-1.5 py-0.5 text-[10px] font-semibold text-[#66756C]">
                                  Synthetic
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 font-mono text-[11px] text-[#66756C]">{p.mrn}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-block rounded-md bg-[#EAF1F7] px-2 py-0.5 text-[11px] font-semibold text-[#1D4E75]">
                          {p.latest_department || "General Medicine"}
                        </span>
                        <p className="mt-1 text-[11px] text-[#66756C] font-secondary">
                          Discharged {formatDate(p.latest_discharge_date)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-mono font-medium text-[#172820]">{p.phone}</p>
                        <p className="mt-0.5 text-[11px] text-[#66756C]">
                          {p.whatsapp_opted_in ? "Opted-in" : "Opted-out"} ·{" "}
                          {p.preferred_language.toUpperCase()}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <StatusPill status={p.risk_level} />
                      </td>
                      <td className="px-4 py-4">
                        <StatusPill status={p.status} />
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#172820]">
                            {p.pending_tasks_count}
                          </span>
                          <span className="text-[#66756C]">open</span>
                          {p.open_escalations_count > 0 && (
                            <span className="rounded-full bg-[#FDF0ED] border border-[#F4C8C0] px-2 py-0.5 text-[10px] font-bold text-[#B84130]">
                              {p.open_escalations_count} esc
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/patients/${p.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8E1DB] bg-white px-3.5 py-2 text-xs font-bold text-[#103F33] transition-colors hover:border-[#087F5B] hover:bg-[#E8F4ED]"
                        >
                          Open Journey
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8E3] bg-[#FAF9F5] px-6 py-3.5 text-xs text-[#66756C]">
            <span>
              Showing <strong>{(page - 1) * PAGE_SIZE + 1}</strong>–
              <strong>{Math.min(page * PAGE_SIZE, patients.length)}</strong> of{" "}
              <strong>{patients.length}</strong> patients
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </Button>
              <span className="px-2 font-semibold text-[#172820]">
                Page {page} of {totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Create Patient Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Post-Discharge Patient (Synthetic)"
        subtitle="Creates a patient profile, discharge summary, and initial 30-day care pathway."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#172820]">MRN *</label>
              <input
                type="text"
                required
                placeholder="SYN-2026-0201"
                value={form.mrn}
                onChange={(e) => setForm({ ...form, mrn: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172820]">Full Name *</label>
              <input
                type="text"
                required
                placeholder="Priya Nair (Synthetic)"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-[#172820]">WhatsApp Phone *</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172820]">Language</label>
              <select
                value={form.preferred_language}
                onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3 py-2.5 text-sm"
              >
                <option value="en">English (EN)</option>
                <option value="hi">Hindi (HI)</option>
                <option value="kn">Kannada (KN)</option>
                <option value="ta">Tamil (TA)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172820]">Risk Level</label>
              <select
                value={form.risk_level}
                onChange={(e) => setForm({ ...form, risk_level: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3 py-2.5 text-sm"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#172820]">Department</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3 py-2.5 text-sm"
              >
                <option value="Cardiology">Cardiology</option>
                <option value="Endocrinology">Endocrinology</option>
                <option value="Pulmonology">Pulmonology</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Internal Medicine">Internal Medicine</option>
                <option value="General Surgery">General Surgery</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172820]">Attending Physician</label>
              <input
                type="text"
                value={form.attending_physician}
                onChange={(e) => setForm({ ...form, attending_physician: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172820]">Primary Diagnosis Summary</label>
            <input
              type="text"
              placeholder="e.g., Post-angioplasty recovery & medication adherence"
              value={form.primary_diagnosis_summary}
              onChange={(e) => setForm({ ...form, primary_diagnosis_summary: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#172820]">Discharge Instructions</label>
            <textarea
              rows={2}
              placeholder="Follow-up visit timing, diagnostic tests, and precautions..."
              value={form.discharge_instructions}
              onChange={(e) => setForm({ ...form, discharge_instructions: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Registering..." : "Create Patient"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
