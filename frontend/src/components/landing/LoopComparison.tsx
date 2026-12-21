"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  MessageSquareOff,
  Send,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";

const OLD_FLOW = [
  { label: "Message sent", sub: "One-way SMS broadcast", icon: Send },
  { label: "Patient does not respond", sub: "Barrier never investigated", icon: MessageSquareOff },
  { label: "Task remains unresolved", sub: "Silent care-gap drop-off", icon: XCircle },
];

const NEW_FLOW = [
  { label: "Task detected", sub: "Missed OPD / overdue lab", icon: Bot },
  { label: "Patient contacted", sub: "WhatsApp in preferred lang", icon: Send },
  { label: "Barrier understood", sub: "Shift, cost, or red-flag", icon: ShieldCheck },
  { label: "Action coordinated", sub: "Slots, aid, or escalation", icon: UserCheck },
  { label: "Outcome verified", sub: "Audited & loop closed", icon: CheckCircle2 },
];

export function LoopComparison() {
  return (
    <div className="space-y-10">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#C3DAEC] bg-[#EAF2F8] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#1D4E75]">
          Why Reminders Fail
        </span>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#103F33] sm:text-4xl lg:text-[44px] lg:leading-[1.06]">
          Reminders send messages.{" "}
          <span className="bg-gradient-to-r from-[#087F5B] to-[#19A77A] bg-clip-text text-transparent">
            JeevanSetu closes loops.
          </span>
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#5C6D64] font-secondary sm:text-base">
          Patients rarely miss care because they forgot a date. They face shift conflicts, lab
          costs, transport hurdles, or sudden symptoms. Broadcast reminders stop right where the
          real barrier starts.
        </p>
      </div>

      <div className="space-y-5">
        {/* BEFORE: Broken Linear Dead-End */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: EASE_PREMIUM }}
          className="relative overflow-hidden rounded-[24px] border border-[#F2CFC8] bg-gradient-to-r from-[#FDF6F4] to-[#FFFFFF] p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F4C8C0] bg-white px-3 py-1 text-xs font-bold text-[#B84130]">
              <XCircle className="h-3.5 w-3.5" />
              Traditional Reminder System
            </span>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#B84130]">
              Open Loop · Unresolved Risk
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-3">
            {OLD_FLOW.map((step, idx) => {
              const Icon = step.icon;
              const isDeadEnd = idx === OLD_FLOW.length - 1;
              return (
                <div key={step.label} className="relative flex items-center gap-3">
                  <div
                    className={`flex flex-1 items-center gap-3.5 rounded-2xl border p-4 ${
                      isDeadEnd
                        ? "border-[#E47767] bg-[#FDF0ED]"
                        : "border-[#EAD5D0] bg-white"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        isDeadEnd
                          ? "bg-[#E47767] text-white"
                          : "bg-[#FBEAE6] text-[#B84130]"
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#172820]">{step.label}</p>
                      <p className="text-xs text-[#6D5A56] font-secondary">{step.sub}</p>
                    </div>
                  </div>
                  {idx < OLD_FLOW.length - 1 && (
                    <ArrowRight className="hidden md:block h-4 w-4 shrink-0 text-[#E47767]" />
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* AFTER: Continuous Luminous Resolution Loop */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, delay: 0.1, ease: EASE_PREMIUM }}
          className="relative overflow-hidden rounded-[24px] border border-[#B8DEC7] bg-gradient-to-r from-[#E9F5EE] via-[#F7FCF9] to-[#EAF2F8] p-6 sm:p-8 shadow-[0_18px_46px_-22px_rgba(8,127,91,0.28)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#087F5B] px-3.5 py-1 text-xs font-bold text-white">
              <CheckCircle2 className="h-3.5 w-3.5" />
              JeevanSetu Resolution Engine
            </span>
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#087F5B]">
              Closed Loop · Audited & Verified
            </span>
          </div>

          <div className="relative">
            {/* Flowing animated connector track on desktop */}
            <svg
              className="hidden lg:block absolute top-1/2 left-6 right-6 -translate-y-1/2 h-4 w-[calc(100%-3rem)] overflow-visible pointer-events-none"
              preserveAspectRatio="none"
            >
              <line
                x1="0"
                y1="8"
                x2="100%"
                y2="8"
                stroke="#19A77A"
                strokeOpacity="0.45"
                strokeWidth="2.5"
                className="animate-dash-flow"
              />
            </svg>

            <div className="relative z-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
              {NEW_FLOW.map((step, idx) => {
                const Icon = step.icon;
                const isFinal = idx === NEW_FLOW.length - 1;
                return (
                  <motion.div
                    key={step.label}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.45, delay: 0.08 * idx, ease: EASE_PREMIUM }}
                    className={`rounded-2xl border p-4 ${
                      isFinal
                        ? "border-[#087F5B] bg-[#103F33] text-white shadow-md"
                        : "border-[#C3E2D0] bg-white/95 shadow-xs"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        isFinal
                          ? "bg-[#19A77A] text-white"
                          : "bg-[#E9F5EE] text-[#087F5B]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <p
                      className={`mt-3 text-sm font-bold ${
                        isFinal ? "text-white" : "text-[#103F33]"
                      }`}
                    >
                      {step.label}
                    </p>
                    <p
                      className={`mt-0.5 text-xs font-secondary ${
                        isFinal ? "text-[#CFE2D8]" : "text-[#5C6D64]"
                      }`}
                    >
                      {step.sub}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
