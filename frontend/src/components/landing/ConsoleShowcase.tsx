"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  HeartHandshake,
  LayoutDashboard,
  Route,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";

type ViewId = "dashboard" | "followups" | "journey";

const VIEWS: Array<{
  id: ViewId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  caption: string;
}> = [
  {
    id: "dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    caption: "See open follow-ups, recent completions, and patients who need attention today.",
  },
  {
    id: "followups",
    label: "Follow-ups",
    icon: HeartHandshake,
    caption: "Review pending approvals, cost support requests, and urgent alerts in one queue.",
  },
  {
    id: "journey",
    label: "Patient journey",
    icon: Route,
    caption: "View the discharge plan, patient conversation, and confirmed next steps together.",
  },
];

export function ConsoleShowcase({
  activeScenarioId = "missed",
}: {
  activeScenarioId?: "missed" | "financial" | "symptom";
} = {}) {
  const prefersReducedMotion = useReducedMotion();
  const [active, setActive] = useState<ViewId>("dashboard");
  const frameRef = useRef<HTMLDivElement>(null);

  const FEATURED_PATIENT =
    activeScenarioId === "financial"
      ? {
          name: "Meenakshi Sundaram",
          subtitle: "Post-discharge lab test · Cost review active",
          coordinator: "Coordinator: Priya Deshpande",
          steps: [
            { step: "Day 0 · Heading home", title: "Lab test ordered", desc: "Follow-up diagnostic test added to her recovery plan." },
            { step: "Day 5 · Check-in", title: "Cost concern shared", desc: "Meenakshi explained she needed help reviewing options." },
            { step: "Today · Staff review", title: "Remains open", desc: "Coordinator is verifying approved assistance before closing." },
          ],
          audit: [
            "09:15 AM · Check-in sent on WhatsApp",
            "09:22 AM · Financial barrier recorded",
            "09:26 AM · Assigned to Priya for staff review",
          ],
        }
      : activeScenarioId === "symptom"
      ? {
          name: "Harpreet Singh Gill",
          subtitle: "Routine check-in · Urgent clinician alert",
          coordinator: "On-call reviewer: Dr. Vikram Menon",
          steps: [
            { step: "Day 0 · Heading home", title: "Recovery check-ins active", desc: "Simple post-discharge wellness checks scheduled." },
            { step: "Evening · Alert", title: "Emergency guidance sent", desc: "Immediate urgent-care guidance delivered without delay." },
            { step: "Active · Clinical review", title: "Awaiting doctor care", desc: "Full message history shared. Clinical decisions stay human." },
          ],
          audit: [
            "06:10 PM · Wellness check-in sent",
            "06:12 PM · Emergency guidance delivered",
            "06:13 PM · On-call clinician alerted (open)",
          ],
        }
      : {
          name: "Arjun Deshmukh",
          subtitle: "Cardiology recovery plan · Sample patient profile",
          coordinator: "Coordinator: Priya Deshpande",
          steps: [
            { step: "Day 0 · Heading home", title: "Recovery plan shared", desc: "Follow-up visit scheduled and care team contact shared clearly." },
            { step: "Day 7 · Check-in", title: "Conflict caught early", desc: "Arjun shared his morning shift conflict and picked an afternoon option." },
            { step: "Day 8 · Confirmed", title: "Journey back on track", desc: "Care team approved the new visit and sent a clear confirmation." },
          ],
          audit: [
            "10:55 AM · Missed follow-up check-in sent",
            "11:02 AM · Shift conflict noted · 2:00 PM proposed",
            "11:06 AM · Coordinator approved · Confirmation sent",
          ],
        };
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "center center"],
  });

  const rotateX = useTransform(scrollYProgress, [0, 1], [5, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.97, 1]);
  const translateY = useTransform(scrollYProgress, [0, 1], [18, 0]);

  const current = VIEWS.find((v) => v.id === active) || VIEWS[0];

  return (
    <div className="space-y-10">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#087F5B]">
            For hospital teams
          </p>
          <h2 className="type-section mt-3 text-[#103F33]">
            Intelligent coordination. Human oversight.
          </h2>
          <p className="type-body-lg mt-3 text-[#4F6158]">
            Your care team keeps full visibility — reviewing approvals, helping patients through
            obstacles, and stepping in whenever a human touch matters.
          </p>
        </div>

        <Link
          href="/login"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#103F33] px-5 py-3 text-[14.5px] font-bold text-white shadow-sm transition-colors hover:bg-[#087F5B]"
        >
          Launch Console
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Simple View Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {VIEWS.map((view) => {
            const Icon = view.icon;
            const isSelected = view.id === active;
            return (
              <button
                key={view.id}
                type="button"
                onClick={() => setActive(view.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[13.5px] font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "border-[#087F5B] bg-[#087F5B] text-white shadow-sm"
                    : "border-[#D8E1DB] bg-white text-[#475950] hover:bg-[#E9F5EE]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {view.label}
              </button>
            );
          })}
        </div>
        <span className="text-[12px] font-medium text-[#6D7D74]">
          Sample workspace preview · Highlighting {FEATURED_PATIENT.name}
        </span>
      </div>

      {/* Clean Elevated Product Window with Gentle Scroll Perspective */}
      <div ref={frameRef} style={{ perspective: "1400px" }}>
        <motion.div
          style={{ rotateX, scale, y: translateY, transformOrigin: "center top" }}
          className="overflow-hidden rounded-[26px] border border-[#CBDAD1] bg-white shadow-[0_32px_80px_-28px_rgba(16,63,51,0.24)]"
        >
          {/* Minimal Chrome */}
          <div className="flex items-center justify-between border-b border-[#DFE7E1] bg-[#F5F7F5] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#E47767]/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#E8B65E]/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#19A77A]/85" />
            </div>
            <span className="text-[12px] font-semibold text-[#5C6D64]">
              Sahyadri Care Institute · {current.label}
            </span>
            <Link
              href="/login"
              className="text-[12.5px] font-semibold text-[#087F5B] hover:underline"
            >
              Open workspace →
            </Link>
          </div>

          <div className="bg-[#FAF9F5] p-5 sm:p-8">
            <AnimatePresence mode="wait">
              {active === "dashboard" && (
                <motion.div
                  key="view-dashboard"
                  initial={{ y: 8, opacity: 0.7 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -6, opacity: 0 }}
                  transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                  className="grid grid-cols-1 gap-5 lg:grid-cols-12"
                >
                  <div className="rounded-2xl border border-[#DFE7E1] bg-white p-6 lg:col-span-7">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[15px] font-bold text-[#103F33]">Follow-up progress</p>
                        <p className="text-[13px] text-[#5C6D64]">
                          Recent care journeys returning to schedule
                        </p>
                      </div>
                      <span className="rounded-full bg-[#E9F5EE] px-3 py-1 text-[11.5px] font-semibold text-[#087F5B]">
                        Past 7 days
                      </span>
                    </div>

                    <svg viewBox="0 0 540 165" className="mt-5 h-[165px] w-full" aria-hidden="true">
                      <defs>
                        <linearGradient id="showcaseArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#19A77A" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#19A77A" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      {[30, 70, 110, 145].map((y) => (
                        <line key={y} x1="0" y1={y} x2="540" y2={y} stroke="#E8EDE9" strokeDasharray="4 4" />
                      ))}
                      <path
                        d="M 10 128 C 90 120, 150 96, 220 98 C 290 100, 340 62, 420 56 C 470 52, 505 42, 530 34 L 530 148 L 10 148 Z"
                        fill="url(#showcaseArea)"
                      />
                      <motion.path
                        d="M 10 128 C 90 120, 150 96, 220 98 C 290 100, 340 62, 420 56 C 470 52, 505 42, 530 34"
                        fill="none"
                        stroke="#087F5B"
                        strokeWidth="3"
                        strokeLinecap="round"
                        initial={prefersReducedMotion ? false : { pathLength: 0 }}
                        whileInView={{ pathLength: 1 }}
                        viewport={{ once: true, amount: "some" }}
                        transition={{ duration: 0.95, ease: EASE_PREMIUM }}
                      />
                      {[
                        { x: 10, y: 128 },
                        { x: 220, y: 98 },
                        { x: 420, y: 56 },
                        { x: 530, y: 34 },
                      ].map((pt) => (
                        <circle key={pt.x} cx={pt.x} cy={pt.y} r="4.5" fill="#FFFFFF" stroke="#087F5B" strokeWidth="2.5" />
                      ))}
                    </svg>
                  </div>

                  <div className="rounded-2xl border border-[#DFE7E1] bg-white p-6 lg:col-span-5 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-[15px] font-bold text-[#103F33]">
                        <ShieldAlert className="h-4 w-4 text-[#C44836]" />
                        Needs team review
                      </span>
                      <span className="text-[12px] font-semibold text-[#C44836]">3 open</span>
                    </div>

                    {[
                      {
                        id: "symptom",
                        name: "Harpreet Singh Gill",
                        tag: "Urgent",
                        desc: "Reported chest discomfort · Guidance sent",
                        bg: "border-[#F3C7BF] bg-[#FDF0ED]/70",
                      },
                      {
                        id: "financial",
                        name: "Meenakshi Sundaram",
                        tag: "Support",
                        desc: "Asked about cost help for follow-up lab test",
                        bg: "border-[#F0D8A3] bg-[#FDF7E8]/70",
                      },
                      {
                        id: "missed",
                        name: "Arjun Deshmukh",
                        tag: "Confirm",
                        desc: "Afternoon follow-up slot ready for approval",
                        bg: "border-[#C3DAEC] bg-[#EAF2F8]/60",
                      },
                    ].map((row) => (
                      <div
                        key={row.name}
                        className={`rounded-xl border px-4 py-3 transition-shadow ${row.bg} ${
                          row.id === activeScenarioId ? "ring-2 ring-[#087F5B]/35 shadow-xs" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[13.5px] font-bold text-[#172820]">{row.name}</span>
                          <span className="text-[11px] font-bold text-[#103F33]">{row.tag}</span>
                        </div>
                        <p className="mt-0.5 text-[12.5px] text-[#475950]">{row.desc}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {active === "followups" && (
                <motion.div
                  key="view-followups"
                  initial={{ y: 8, opacity: 0.7 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -6, opacity: 0 }}
                  transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                  className="grid grid-cols-1 gap-4 md:grid-cols-3"
                >
                  {[
                    {
                      id: "missed",
                      title: "Arjun Deshmukh",
                      status: "Staff approval needed",
                      badgeBg: "bg-[#EAF2F8] text-[#1D4E75]",
                      note: "Wants to move his missed cardiology follow-up to tomorrow at 2:00 PM.",
                      action: "Ready to confirm",
                      icon: CalendarCheck,
                    },
                    {
                      id: "financial",
                      title: "Meenakshi Sundaram",
                      status: "Assistance check",
                      badgeBg: "bg-[#FDF7E8] text-[#9A6910]",
                      note: "Delayed her follow-up blood test due to cost concerns. Waiting on a call.",
                      action: "Coordinator assigned",
                      icon: HeartHandshake,
                    },
                    {
                      id: "symptom",
                      title: "Harpreet Singh Gill",
                      status: "Urgent clinical alert",
                      badgeBg: "bg-[#FDF0ED] text-[#B84130]",
                      note: "Emergency guidance delivered immediately. Full message history shared.",
                      action: "On-call clinician alerted",
                      icon: ShieldAlert,
                    },
                  ].map((card) => {
                    const Icon = card.icon;
                    const isFocused = card.id === activeScenarioId;
                    return (
                      <div
                        key={card.title}
                        className={`rounded-2xl border bg-white p-5 space-y-3 transition-shadow ${
                          isFocused
                            ? "border-[#087F5B] ring-2 ring-[#087F5B]/20 shadow-sm"
                            : "border-[#DFE7E1]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Icon className="h-5 w-5 text-[#087F5B]" />
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${card.badgeBg}`}>
                            {card.status}
                          </span>
                        </div>
                        <p className="text-[16px] font-bold text-[#103F33]">{card.title}</p>
                        <p className="text-[13.5px] leading-relaxed text-[#4F6158]">{card.note}</p>
                        <p className="pt-1 text-[12px] font-semibold text-[#087F5B]">
                          {card.action}
                        </p>
                      </div>
                    );
                  })}
                </motion.div>
              )}

              {active === "journey" && (
                <motion.div
                  key="view-journey"
                  initial={{ y: 8, opacity: 0.7 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -6, opacity: 0 }}
                  transition={{ duration: 0.25, ease: EASE_PREMIUM }}
                  className="rounded-2xl border border-[#DFE7E1] bg-white p-6 space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DFE7E1] pb-4">
                    <div>
                      <p className="text-[18px] font-bold text-[#103F33]">{FEATURED_PATIENT.name}</p>
                      <p className="text-[13px] text-[#5C6D64]">
                        {FEATURED_PATIENT.subtitle}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F5EE] px-3.5 py-1 text-[12px] font-bold text-[#087F5B]">
                      <UserCheck className="h-3.5 w-3.5" />
                      {FEATURED_PATIENT.coordinator}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {FEATURED_PATIENT.steps.map((milestone, idx) => {
                      const MIcon = idx === 1 ? Clock : CheckCircle2;
                      return (
                        <div
                          key={milestone.step}
                          className="rounded-2xl border border-[#DFE7E1] bg-[#FAF9F5] p-5"
                        >
                          <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#087F5B]">
                            <MIcon className="h-4 w-4" />
                            {milestone.step}
                          </div>
                          <p className="mt-2 text-[15px] font-bold text-[#172820]">
                            {milestone.title}
                          </p>
                          <p className="mt-1 text-[13.5px] leading-relaxed text-[#5C6D64]">
                            {milestone.desc}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Audit history strip */}
                  <div className="rounded-2xl border border-[#DFE7E1] bg-[#F5F8F6] px-5 py-4">
                    <p className="text-[11.5px] font-bold uppercase tracking-[0.09em] text-[#073B32]">
                      Activity history
                    </p>
                    <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {FEATURED_PATIENT.audit.map((entry) => (
                        <li
                          key={entry}
                          className="flex items-center gap-2 text-[12.5px] text-[#475950]"
                        >
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#087F5B]" />
                          <span>{entry}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DFE7E1] bg-white px-6 py-4 text-[13px] text-[#5C6D64]">
            <span>{current.caption}</span>
            <Link href="/login" className="font-semibold text-[#087F5B] hover:underline">
              Explore workspace →
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
