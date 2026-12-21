"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Info,
  KeyRound,
  Plus,
  Save,
  ScrollText,
  ShieldCheck,
  Users,
} from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { KippsStatus, UserSummary } from "@/lib/types";
import { formatDateTime, humanizeCode } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import {
  Button,
  Card,
  ErrorState,
  Modal,
  Skeleton,
  StatusPill,
} from "@/components/ui/Primitives";

interface HospitalConfig {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  contact_email: string;
  contact_phone: string;
  timezone: string;
  workflow_policies: {
    require_approval_for_reschedule: boolean;
    require_approval_for_financial_aid: boolean;
    auto_escalate_red_flag_symptoms: boolean;
    max_outreach_attempts: number;
    follow_up_interval_hours: number;
    emergency_helpline: string;
  };
  notification_preferences: {
    urgent_escalation_sms: boolean;
    urgent_escalation_email: boolean;
    daily_digest_enabled: boolean;
    approval_queue_alerts: boolean;
  };
}

interface AuditItem {
  id: string;
  actor_name: string | null;
  actor_type: string;
  action: string;
  entity_type: string;
  entity_id: string;
  outcome: string;
  created_at: string;
}

export default function SettingsPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const canEdit = hasPermission("settings:write");
  const canManageUsers = hasPermission("users:manage");

  const [hospital, setHospital] = useState<HospitalConfig | null>(null);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [audits, setAudits] = useState<AuditItem[]>([]);
  const [kipps, setKipps] = useState<KippsStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUser, setNewUser] = useState({
    full_name: "",
    email: "",
    password: "",
    department: "Care Coordination",
    role_name: "care_coordinator",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [h, u, a, k] = await Promise.all([
        apiFetch<HospitalConfig>("/api/v1/settings/hospital"),
        apiFetch<UserSummary[]>("/api/v1/settings/users"),
        apiFetch<AuditItem[]>("/api/v1/settings/audit-logs?limit=30"),
        apiFetch<KippsStatus>("/api/v1/integrations/kipps/status"),
      ]);
      setHospital(h);
      setUsers(u);
      setAudits(a);
      setKipps(k);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load hospital settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hospital || !canEdit) return;
    setSaving(true);
    try {
      const updated = await apiFetch<HospitalConfig>("/api/v1/settings/hospital", {
        method: "PATCH",
        body: JSON.stringify({
          name: hospital.name,
          city: hospital.city,
          state: hospital.state,
          contact_email: hospital.contact_email,
          contact_phone: hospital.contact_phone,
          workflow_policies: hospital.workflow_policies,
          notification_preferences: hospital.notification_preferences,
        }),
      });
      setHospital(updated);
      toast("success", "Settings Saved", "Hospital profile and workflow governance policies updated.");
      void load();
    } catch (err) {
      toast("error", "Save Failed", err instanceof ApiError ? err.message : "Unexpected error");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      await apiFetch("/api/v1/settings/users", {
        method: "POST",
        body: JSON.stringify(newUser),
      });
      toast("success", "Staff Member Added", `${newUser.full_name} can now sign in.`);
      setUserModalOpen(false);
      setNewUser({
        full_name: "",
        email: "",
        password: "",
        department: "Care Coordination",
        role_name: "care_coordinator",
      });
      void load();
    } catch (err) {
      toast("error", "User Creation Failed", err instanceof ApiError ? err.message : "Unexpected error");
    } finally {
      setCreatingUser(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !hospital) {
    return <ErrorState message={error || "Unable to load settings."} onRetry={() => void load()} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#087F5B]">
          Hospital Administration & Compliance
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#103F33]">
          Hospital Settings & Governance
        </h1>
        <p className="mt-1 text-sm text-[#66756C] font-secondary">
          Configure hospital profile, workflow approval policies, staff roles, Kipps.AI channel
          integration, and immutable audit trails.
        </p>
      </div>

      <form onSubmit={handleSaveHospital} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-bold text-[#103F33]">
            <Building2 className="h-4 w-4 text-[#087F5B]" />
            Hospital Profile
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#172820]">Hospital Name</label>
              <input
                type="text"
                disabled={!canEdit}
                value={hospital.name}
                onChange={(e) => setHospital({ ...hospital, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] bg-[#FAF9F5] px-3.5 py-2.5 text-sm disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172820]">City</label>
              <input
                type="text"
                disabled={!canEdit}
                value={hospital.city}
                onChange={(e) => setHospital({ ...hospital, city: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] bg-[#FAF9F5] px-3.5 py-2.5 text-sm disabled:opacity-60"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172820]">Contact Phone</label>
              <input
                type="text"
                disabled={!canEdit}
                value={hospital.contact_phone}
                onChange={(e) => setHospital({ ...hospital, contact_phone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] bg-[#FAF9F5] px-3.5 py-2.5 text-sm disabled:opacity-60"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#172820]">Operations Email</label>
              <input
                type="email"
                disabled={!canEdit}
                value={hospital.contact_email}
                onChange={(e) => setHospital({ ...hospital, contact_email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] bg-[#FAF9F5] px-3.5 py-2.5 text-sm disabled:opacity-60"
              />
            </div>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-bold text-[#103F33]">
            <ShieldCheck className="h-4 w-4 text-[#087F5B]" />
            Agent Workflow & Notification Policies
          </div>
          <div className="space-y-2.5 text-xs">
            <PolicyToggle
              label="Require coordinator approval before confirming rescheduled appointments"
              checked={hospital.workflow_policies.require_approval_for_reschedule}
              disabled={!canEdit}
              onChange={(val) =>
                setHospital({
                  ...hospital,
                  workflow_policies: {
                    ...hospital.workflow_policies,
                    require_approval_for_reschedule: val,
                  },
                })
              }
            />
            <PolicyToggle
              label="Require coordinator review for all financial assistance requests"
              checked={hospital.workflow_policies.require_approval_for_financial_aid}
              disabled={!canEdit}
              onChange={(val) =>
                setHospital({
                  ...hospital,
                  workflow_policies: {
                    ...hospital.workflow_policies,
                    require_approval_for_financial_aid: val,
                  },
                })
              }
            />
            <PolicyToggle
              label="Immediately escalate red-flag symptoms (deterministic safety filter)"
              checked={hospital.workflow_policies.auto_escalate_red_flag_symptoms}
              disabled={!canEdit}
              onChange={(val) =>
                setHospital({
                  ...hospital,
                  workflow_policies: {
                    ...hospital.workflow_policies,
                    auto_escalate_red_flag_symptoms: val,
                  },
                })
              }
            />
            <PolicyToggle
              label="Send urgent escalation alerts to assigned clinical reviewers"
              checked={hospital.notification_preferences.urgent_escalation_email}
              disabled={!canEdit}
              onChange={(val) =>
                setHospital({
                  ...hospital,
                  notification_preferences: {
                    ...hospital.notification_preferences,
                    urgent_escalation_email: val,
                  },
                })
              }
            />
          </div>

          {canEdit && (
            <div className="flex justify-end pt-2">
              <Button type="submit" size="sm" disabled={saving}>
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Governance Policies"}
              </Button>
            </div>
          )}
        </Card>
      </form>

      {kipps && (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-base font-bold text-[#103F33]">
              <KeyRound className="h-4 w-4 text-[#087F5B]" />
              Kipps.AI WhatsApp Integration Configuration
            </div>
            <StatusPill status={kipps.is_live ? "KIPPS_LIVE" : "LOCAL_SIMULATOR"} />
          </div>
          <p className="mt-2 text-xs text-[#475950] font-secondary">{kipps.honest_status_banner}</p>

          <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-3 text-xs">
            <div className="rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4">
              <p className="font-bold text-[#172820]">1. Inbound Webhook Endpoint</p>
              <code className="mt-1.5 block break-all text-[11px] font-semibold text-[#087F5B]">
                POST {kipps.webhook_endpoints.inbound_webhook}
              </code>
              <p className="mt-1.5 text-[11px] text-[#66756C]">
                Verified via HMAC-SHA256 (<code className="font-mono text-[#172820]">X-Kipps-Signature</code>).
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4">
              <p className="font-bold text-[#172820]">2. Outbound API Function Callbacks</p>
              <code className="mt-1.5 block break-all text-[11px] font-semibold text-[#087F5B]">
                POST {kipps.webhook_endpoints.tool_function_callback}
              </code>
              <p className="mt-1.5 text-[11px] text-[#66756C]">
                Secured with <code className="font-mono text-[#172820]">X-JeevanSetu-Tool-Key</code>.
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] p-4">
              <p className="font-bold text-[#172820]">3. Server Environment Variables</p>
              <ul className="mt-1.5 space-y-1 text-[11px] text-[#475950]">
                <li className="flex items-center gap-1.5">
                  {kipps.credentials_configured.kipps_api_key ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#087F5B]" />
                  ) : (
                    <Info className="h-3.5 w-3.5 text-[#8E6113]" />
                  )}
                  <code>KIPPS_API_KEY</code>
                </li>
                <li className="flex items-center gap-1.5">
                  {kipps.credentials_configured.kipps_webhook_trigger_url ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#087F5B]" />
                  ) : (
                    <Info className="h-3.5 w-3.5 text-[#8E6113]" />
                  )}
                  <code>KIPPS_WEBHOOK_TRIGGER_URL</code>
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#087F5B]" />
                  <code>KIPPS_WEBHOOK_SECRET</code>
                </li>
              </ul>
            </div>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8E3] px-6 py-4">
          <div className="flex items-center gap-2 text-base font-bold text-[#103F33]">
            <Users className="h-4 w-4 text-[#087F5B]" />
            Hospital Staff & Role Management
          </div>
          {canManageUsers && (
            <Button size="sm" onClick={() => setUserModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add Staff User
            </Button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8E3] bg-[#FAF9F5] text-[#66756C]">
              <tr>
                <th className="px-6 py-3 font-bold uppercase tracking-wider text-[11px]">Name</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Email</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Department</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Role</th>
                <th className="px-6 py-3 font-bold uppercase tracking-wider text-[11px]">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E3]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#FAF9F5]">
                  <td className="px-6 py-3.5 font-bold text-[#172820]">{u.full_name}</td>
                  <td className="px-4 py-3.5 font-mono text-[#475950]">{u.email}</td>
                  <td className="px-4 py-3.5 text-[#475950]">{u.department}</td>
                  <td className="px-4 py-3.5">
                    <StatusPill status={u.role_name} />
                  </td>
                  <td className="px-6 py-3.5">
                    <StatusPill status={u.is_active ? "ACTIVE" : "INACTIVE"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[#E2E8E3] px-6 py-4 text-base font-bold text-[#103F33]">
          <ScrollText className="h-4 w-4 text-[#087F5B]" />
          Immutable Audit Trail (Latest 30 Events)
        </div>
        <div className="max-h-80 overflow-x-auto overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 border-b border-[#E2E8E3] bg-[#FAF9F5] text-[#66756C]">
              <tr>
                <th className="px-6 py-3 font-bold uppercase tracking-wider text-[11px]">Timestamp</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Actor</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Action</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[11px]">Entity</th>
                <th className="px-6 py-3 font-bold uppercase tracking-wider text-[11px]">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E3]">
              {audits.map((a) => (
                <tr key={a.id} className="hover:bg-[#FAF9F5]">
                  <td className="px-6 py-3 text-[#66756C] whitespace-nowrap">
                    {formatDateTime(a.created_at)}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#172820]">
                    {a.actor_name || humanizeCode(a.actor_type)}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] font-semibold text-[#103F33]">
                    {a.action}
                  </td>
                  <td className="px-4 py-3 text-[#66756C]">
                    {a.entity_type} · <span className="font-mono">{a.entity_id.slice(0, 8)}</span>
                  </td>
                  <td className="px-6 py-3">
                    <StatusPill status={a.outcome === "SUCCESS" ? "SUCCEEDED" : "FAILED"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Add Hospital Staff User"
        subtitle="Provision a role-scoped account for Sahyadri Care Institute."
      >
        <form onSubmit={handleCreateUser} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-[#172820]">Full Name *</label>
            <input
              type="text"
              required
              value={newUser.full_name}
              onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172820]">Email *</label>
            <input
              type="email"
              required
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#172820]">Initial Password (min 8 chars) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#172820]">Role</label>
              <select
                value={newUser.role_name}
                onChange={(e) => setNewUser({ ...newUser, role_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3 py-2.5 text-sm"
              >
                <option value="care_coordinator">Care Coordinator</option>
                <option value="clinical_reviewer">Clinical Reviewer</option>
                <option value="hospital_admin">Hospital Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#172820]">Department</label>
              <input
                type="text"
                value={newUser.department}
                onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D8E1DB] px-3 py-2.5 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setUserModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creatingUser}>
              {creatingUser ? "Creating..." : "Create Account"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function PolicyToggle({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8E3] bg-[#FAF9F5] px-4 py-3">
      <span className="font-medium text-[#172820]">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[#087F5B]"
      />
    </label>
  );
}
