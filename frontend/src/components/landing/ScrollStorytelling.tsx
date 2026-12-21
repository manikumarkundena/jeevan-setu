"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Bot,
  CheckCircle2,
  MessageSquare,
  ShieldCheck,
  Terminal,
  UserCheck,
} from "lucide-react";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";

const CHAPTERS = [
  {
    id: "problem",
    num: "01",
    eyebrow: "The Silent Gap",
    title: "Care drops off the moment a patient walks out of the ward.",
    body: "Once discharged, hospitals lose continuous visibility. Missed cardiology visits, uncompleted lab panels, and confusing recovery instructions quietly turn preventable issues into readmissions.",
    icon: Activity,
    accent: "#E47767",
    softBg: "#FDF0ED",
    visualLabel: "Unmonitored Post-Discharge Window",
    visualMetric: "Day 1 → Day 30",
    visualCaption: "Zero visibility into why a patient misses a follow-up.",
  },
  {
    id: "detect",
    num: "02",
    eyebrow: "Persistent Detection",
    title: "Every overdue milestone activates a durable state machine.",
    body: "Instead of firing a disposable cron notification, JeevanSetu instantiates a database-backed workflow tied to the patient's discharge summary, red-flag triggers, and assigned coordinator.",
    icon: Bot,
    accent: "#1D4E75",
    softBg: "#EAF2F8",
    visualLabel: "Workflow State: DETECTED",
    visualMetric: "Persisted UUID",
    visualCaption: "Survives restarts with full retry and idempotency guarantees.",
  },
  {
    id: "barrier",
    num: "03",
    eyebrow: "Barrier Understanding",
    title: "Multilingual WhatsApp conversations uncover the real obstacle.",
    body: "Patients reply naturally on WhatsApp via Kipps.AI in English or Hindi. JeevanSetu separates schedule conflicts, cost hurdles, and urgent clinical red flags immediately.",
    icon: MessageSquare,
    accent: "#087F5B",
    softBg: "#E9F5EE",
    visualLabel: "Kipps.AI Bidirectional Thread",
    visualMetric: "EN / HI / Regional",
    visualCaption: "Zero new mobile apps or logins required for families.",
  },
  {
    id: "tools",
    num: "04",
    eyebrow: "Tool Execution & Policy",
    title: "Typed tools act — without ever bypassing hospital rules.",
    body: "Every action runs through Pydantic-validated, tenant-scoped tools. AI arguments cannot skip coordinator approval policies or fabricate unapproved financial assistance grants.",
    icon: Terminal,
    accent: "#103F33",
    softBg: "#E9F5EE",
    visualLabel: "Authorized Tool Layer (10 Tools)",
    visualMetric: "Policy-Gated",
    visualCaption: "Cross-tenant access denied; red-flag check runs in 6ms.",
  },
  {
    id: "approval",
    num: "05",
    eyebrow: "Human Approval",
    title: "Coordinators and clinicians own the decisions that matter.",
    body: "Sensitive reschedules, diagnostic subsidies, and critical symptom escalations route directly to the hospital's approval queue with conversation context and recommended next steps.",
    icon: UserCheck,
    accent: "#B47A12",
    softBg: "#FDF7E8",
    visualLabel: "Human-in-the-Loop Gate",
    visualMetric: "RBAC Enforced",
    visualCaption: "One-click approve, reject, reassign, or clinical acknowledge.",
  },
  {
    id: "closure",
    num: "06",
    eyebrow: "Verified Closure",
    title: "Every loop ends with confirmation and an immutable audit trail.",
    body: "Once approved, JeevanSetu dispatches WhatsApp confirmation, closes the care task, updates analytics derived strictly from real database rows, and records the full execution trace.",
    icon: CheckCircle2,
    accent: "#087F5B",
    softBg: "#E9F5EE",
    visualLabel: "Workflow State: RESOLVED",
    visualMetric: "Audit Complete",
    visualCaption: "End-to-end accountability from detection to patient receipt.",
  },
];

export function ScrollStorytelling() {
  const [activeIndex, setActiveIndex] = useState(0);
  const refs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          const idx = Number(visible[0].target.getAttribute("data-chapter-index"));
          if (!Number.isNaN(idx)) setActiveIndex(idx);
        }
      },
      { rootMargin: "-25% 0px -35% 0px", threshold: [0.25, 0.5, 0.75] }
    );

    refs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const current = CHAPTERS[activeIndex] || CHAPTERS[0];
  const Icon = current.icon;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
      {/* LEFT: Natural Scrolling Editorial Chapters */}
      <div className="space-y-4 lg:col-span-6">
        <div className="mb-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#C5E3D2] bg-[#E9F5EE] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#087F5B]">
            How Autonomous Coordination Works
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#103F33] sm:text-4xl">
            Six orchestrated chapters behind every closed care gap.
          </h2>
        </div>

        {CHAPTERS.map((ch, idx) => {
          const active = idx === activeIndex;
          return (
            <div
              key={ch.id}
              data-chapter-index={idx}
              ref={(el) => {
                refs.current[idx] = el;
              }}
              onClick={() => setActiveIndex(idx)}
              className={`rounded-2xl border p-6 transition-all duration-300 cursor-pointer ${
                active
                  ? "border-[#087F5B]/45 bg-white shadow-[0_14px_34px_-16px_rgba(16,63,51,0.18)]"
                  : "border-[#E3EAE5] bg-white/55 opacity-75 hover:opacity-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  style={{
                    backgroundColor: active ? ch.accent : "#EEF2EF",
                    color: active ? "#FFFFFF" : "#5C6D64",
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-colors"
                >
                  {ch.num}
                </span>
                <span
                  style={{ color: active ? ch.accent : "#5C6D64" }}
                  className="text-xs font-bold uppercase tracking-wider"
                >
                  {ch.eyebrow}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#103F33]">{ch.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C6D64] font-secondary">{ch.body}</p>
            </div>
          );
        })}
      </div>

      {/* RIGHT: Selective Sticky Visual Stage (Zero scroll hijacking) */}
      <div className="lg:sticky lg:top-24 lg:col-span-6">
        <div className="overflow-hidden rounded-[28px] border border-[#D4E2D9] bg-white p-7 sm:p-9 shadow-[0_24px_64px_-24px_rgba(16,63,51,0.18)]">
          {/* Chapter Progress Indicator */}
          <div className="flex items-center justify-between gap-2 pb-6 border-b border-[#DFE7E1]">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5C6D64]">
              Chapter {current.num} / 06
            </span>
            <div className="flex items-center gap-1.5">
              {CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View chapter ${ch.num}`}
                  style={{
                    backgroundColor: idx === activeIndex ? current.accent : "#DCE5DF",
                  }}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === activeIndex ? "w-8" : "w-2"
                  }`}
                />
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.35, ease: EASE_PREMIUM }}
              className="pt-8"
            >
              <div
                style={{ backgroundColor: current.softBg }}
                className="relative overflow-hidden rounded-2xl border border-[#DFE7E1] p-7 sm:p-8"
              >
                <div className="flex items-center justify-between gap-4">
                  <div
                    style={{ backgroundColor: current.accent }}
                    className="flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-md"
                  >
                    <Icon className="h-7 w-7" />
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6D64]">
                      System Guarantee
                    </p>
                    <p
                      style={{ color: current.accent }}
                      className="text-2xl font-bold tracking-tight"
                    >
                      {current.visualMetric}
                    </p>
                  </div>
                </div>

                <div className="mt-7 space-y-2">
                  <span className="inline-block rounded-full bg-white px-3 py-1 font-mono text-[11px] font-bold text-[#103F33] border border-[#DFE7E1]">
                    {current.visualLabel}
                  </span>
                  <h4 className="pt-2 text-2xl font-bold tracking-tight text-[#103F33]">
                    {current.title}
                  </h4>
                  <p className="text-sm leading-relaxed text-[#475950] font-secondary">
                    {current.visualCaption}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-2 border-t border-black/5 pt-4 text-xs font-semibold text-[#103F33]">
                  <ShieldCheck className="h-4 w-4 text-[#087F5B]" />
                  <span>Non-clinical operational orchestration · Human oversight preserved</span>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
