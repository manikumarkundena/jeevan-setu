"use client";

import React from "react";
import {
  Bot,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MessageSquare,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "lucide-react";

const PROGRESS_STAGES = [
  { label: "Detected", done: true },
  { label: "Contacted", done: true },
  { label: "Barrier", done: true },
  { label: "Planned", done: true },
  { label: "Approval", current: true },
  { label: "Resolved", done: false },
];

export function HeroCommandPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[700px] pt-2 pb-4 sm:pt-7 sm:pb-16">
      {/* Subtle atmospheric glow behind centerpiece */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#E8F4ED] via-[#EAF1F7]/70 to-transparent blur-2xl opacity-90"
      />

      {/* Overlapping Top-Right Clinical Safety Pill */}
      <div className="relative z-20 mb-3 flex justify-end sm:absolute sm:top-0 sm:right-5 sm:mb-0">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#C5E3D2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#103F33] shadow-[0_8px_24px_rgba(16,63,51,0.10)]">
          <ShieldCheck className="h-4 w-4 text-[#087F5B]" />
          <span>Deterministic Safety Guardrail</span>
          <span className="rounded-full bg-[#E8F4ED] px-2 py-0.5 text-[10px] font-bold text-[#087F5B]">
            6ms
          </span>
        </div>
      </div>

      {/* Main Operations Centerpiece Window */}
      <div className="relative z-10 overflow-hidden rounded-2xl border border-[#D4E0D8] bg-white shadow-[0_24px_60px_-20px_rgba(16,63,51,0.18)]">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8E3] bg-[#FAF9F5] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#E47767]/75" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E7B45A]/85" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#14A477]/85" />
            </div>
            <div className="h-4 w-px bg-[#D8E1DB]" />
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#087F5B]" />
              <span className="text-xs font-bold text-[#103F33]">
                Care-Gap Resolution Workflow
              </span>
            </div>
          </div>
          <span className="rounded-full border border-[#F2DCAA] bg-[#FDF7E8] px-2.5 py-0.5 text-[11px] font-bold text-[#8E6113]">
            Pending Coordinator Approval
          </span>
        </div>

        {/* Patient Header + Progress Bar */}
        <div className="border-b border-[#E2E8E3] bg-white px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#103F33] text-xs font-bold text-white">
                AD
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-[#172820]">Arjun Deshmukh</p>
                  <span className="rounded bg-[#EAF1F7] px-1.5 py-0.5 text-[10px] font-semibold text-[#1D4E75]">
                    Cardiology OPD
                  </span>
                </div>
                <p className="text-xs text-[#66756C] font-secondary">
                  Day-7 Post-Angioplasty Review · Missed Morning Slot (Synthetic)
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#087F5B]">
                <Clock className="h-3.5 w-3.5" />
                Active · 4 steps logged
              </span>
            </div>
          </div>

          {/* Connected Progress Track */}
          <div className="mt-4 grid grid-cols-6 gap-1.5">
            {PROGRESS_STAGES.map((stage) => (
              <div key={stage.label} className="space-y-1.5">
                <div
                  className={`h-1.5 w-full rounded-full ${
                    stage.current
                      ? "bg-[#E7B45A]"
                      : stage.done
                      ? "bg-[#14A477]"
                      : "bg-[#E6ECE7]"
                  }`}
                />
                <p
                  className={`text-[10px] font-semibold truncate ${
                    stage.current
                      ? "text-[#8E6113]"
                      : stage.done
                      ? "text-[#087F5B]"
                      : "text-[#8E9B93]"
                  }`}
                >
                  {stage.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Body Split: WhatsApp Conversation + Tool Execution */}
        <div className="grid grid-cols-1 divide-y divide-[#E2E8E3] sm:grid-cols-12 sm:divide-x sm:divide-y-0">
          {/* Conversation Column */}
          <div className="p-4 sm:col-span-7 bg-[#FAF9F5]/60">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#66756C]">
                <MessageSquare className="h-3.5 w-3.5 text-[#087F5B]" />
                WhatsApp Thread
              </span>
              <span className="text-[10px] font-semibold text-[#087F5B]">Kipps.AI Channel</span>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-xl rounded-tl-sm border border-[#E2E8E3] bg-white p-3 text-xs leading-relaxed text-[#172820] shadow-[0_1px_2px_rgba(16,63,51,0.03)]">
                We noticed you missed your 7-day Cardiology review. Was there a timing or travel
                conflict we can resolve?
              </div>
              <div className="ml-6 rounded-xl rounded-tr-sm bg-[#087F5B] p-3 text-xs leading-relaxed text-white">
                Couldn&apos;t get leave during morning shift. Tomorrow afternoon works better.
              </div>
              <div className="rounded-xl rounded-tl-sm border border-[#C5E3D2] bg-[#E8F4ED]/65 p-3 text-xs leading-relaxed text-[#103F33]">
                Reserved <strong>Tomorrow 2:00 PM</strong> with Dr. Meera Krishnan (Wing B). Sent
                to our coordinator for fast confirmation.
              </div>
            </div>
          </div>

          {/* Agent Tool Trace Column */}
          <div className="p-4 sm:col-span-5 bg-white flex flex-col justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#66756C]">
                <Wrench className="h-3.5 w-3.5 text-[#087F5B]" />
                Typed Tool Calls
              </span>

              <div className="mt-3 space-y-2">
                {[
                  { tool: "get_patient_context", ms: "14ms", status: "OK" },
                  { tool: "get_available_appointments", ms: "22ms", status: "OK" },
                  { tool: "request_appointment_booking", ms: "31ms", status: "WAIT" },
                ].map((item) => (
                  <div
                    key={item.tool}
                    className="rounded-lg border border-[#E2E8E3] bg-[#FAF9F5] px-2.5 py-2"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <code className="truncate text-[11px] font-semibold text-[#103F33]">
                        {item.tool}
                      </code>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          item.status === "WAIT"
                            ? "bg-[#FDF7E8] text-[#8E6113]"
                            : "bg-[#E8F4ED] text-[#087F5B]"
                        }`}
                      >
                        {item.status === "WAIT" ? "APPROVAL" : "PASSED"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-[#66756C] font-secondary">
                      Tenant authz checked · {item.ms}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-[#CDE0EE] bg-[#EAF1F7] px-3 py-2 text-[11px] text-[#1D4E75]">
              <span className="font-bold">Policy Guard:</span> AI cannot bypass hospital reschedule
              approval rules.
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping Bottom-Left Coordinator Approval Panel */}
      <div className="relative z-20 mt-3 sm:absolute sm:bottom-2 sm:left-4 lg:-left-6 sm:mt-0 sm:w-[332px]">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C5E3D2] bg-white px-4 py-3 shadow-[0_14px_34px_-8px_rgba(16,63,51,0.20)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E8F4ED] text-[#087F5B]">
              <UserCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#172820] truncate">
                Coordinator Approval Ready
              </p>
              <p className="text-[11px] text-[#66756C] truncate font-secondary">
                Priya Deshpande · Confirm 2:00 PM OPD
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#087F5B] px-2.5 py-1.5 text-[11px] font-bold text-white">
            <CalendarCheck className="h-3.5 w-3.5" />
            Approve
          </span>
        </div>
      </div>

      {/* Overlapping Bottom-Right Audit Pill */}
      <div className="hidden md:flex items-center gap-1.5 absolute bottom-4 right-5 z-20 rounded-full border border-[#E2E8E3] bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-[#475950] shadow-md">
        <CheckCircle2 className="h-3.5 w-3.5 text-[#14A477]" />
        Immutable Audit Persisted
      </div>
    </div>
  );
}
