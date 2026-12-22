"use client";

import React, { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import {
  AlertCircle,
  CalendarX2,
  CheckCircle2,
  FlaskConical,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { EASE_PREMIUM, MOTION_DURATION } from "@/components/motion/MotionPrimitives";

const CHAPTERS = [
  {
    id: 0,
    tag: "Connected discharge",
    title: "Every patient leaves with a recovery plan.",
    detail:
      "Follow-up visits are booked, tests are scheduled, and instructions are shared before heading home.",
    accent: "#087F5B",
  },
  {
    id: 1,
    tag: "When life interrupts",
    title: "Then real life gets in the way.",
    detail:
      "A work shift, travel barrier, or unexpected cost breaks the journey. Traditional reminders stop at sending a message.",
    accent: "#C44836",
  },
  {
    id: 2,
    tag: "JeevanSetu closes the gap",
    title: "We notice the pause and step in to help.",
    detail:
      "JeevanSetu checks in naturally on WhatsApp, understands what is holding things up, and coordinates the next step with your care team.",
    accent: "#087F5B",
  },
];

const JOURNEY_NODES = [
  { label: "Heading home", sub: "Plan shared" },
  { label: "Follow-up visit", sub: "Missed slot", isGap: true, icon: CalendarX2 },
  { label: "Lab test", sub: "Still pending", isGap: true, icon: FlaskConical },
  { label: "Cost or travel", sub: "Obstacle hit", isGap: true, icon: Wallet },
  { label: "Back on track", sub: "Visit confirmed" },
];

/**
 * Scroll-driven patient journey narrative (Chapters 2 & 3).
 * Scrolling forward and backward maps predictably between connected discharge,
 * real-life interruption, and coordinated recovery — no play/replay toolbar needed.
 */
export function ProblemFlowStory() {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState(1);
  const [manualOverride, setManualOverride] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 80%", "end 35%"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (manualOverride) return;
    if (latest < 0.32) {
      setPhase(0);
    } else if (latest < 0.66) {
      setPhase(1);
    } else {
      setPhase(2);
    }
  });

  const current = CHAPTERS[phase];

  return (
    <div ref={containerRef} className="space-y-12">
      {/* Clean Editorial Header */}
      <div className="max-w-3xl">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#C44836]">
          When life interrupts recovery
        </p>
        <h2 className="type-section mt-3 text-[#103F33]">
          Reminders send messages.{" "}
          <span className="bg-gradient-to-r from-[#087F5B] to-[#19A77A] bg-clip-text text-transparent">
            JeevanSetu closes loops.
          </span>
        </h2>
        <p className="type-body-lg mt-4 max-w-2xl text-[#4F6158]">
          Recovery rarely fails because patients don&apos;t care. It stalls when everyday obstacles
          go unnoticed. Follow a sample journey from discharge to resolution below.
        </p>
      </div>

      {/* Subtle Chapter Selector (reflects scroll progress automatically) */}
      <div className="flex flex-wrap gap-6 border-b border-[#DCE5DF]" role="tablist" aria-label="Recovery pathway chapters">
        {CHAPTERS.map((p) => {
          const active = p.id === phase;
          return (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setManualOverride(true);
                setPhase(p.id);
              }}
              className={`relative pb-3.5 text-[13.5px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087F5B]/40 rounded-t-md ${
                active ? "text-[#103F33]" : "text-[#6D7D74] hover:text-[#103F33]"
              }`}
            >
              {p.tag}
              {active && (
                <motion.span
                  layoutId="storyPhaseLine"
                  style={{ backgroundColor: p.accent }}
                  className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Open Animated Recovery Journey */}
      <div className="relative py-4">
        <div className="mb-10 max-w-2xl">
          <h3 className="type-sub text-[#103F33]">{current.title}</h3>
          <p className="type-body-lg mt-2 text-[#4F6158]">{current.detail}</p>
        </div>

        <div className="relative">
          {/* Smooth Progressive SVG Connecting Pathway */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 32"
            preserveAspectRatio="none"
            className="hidden md:block absolute top-6 left-10 right-10 h-8 w-[calc(100%-5rem)] pointer-events-none"
          >
            <line x1="0" y1="16" x2="1000" y2="16" stroke="#E2EAE4" strokeWidth="3" />
            {phase === 0 && (
              <motion.line
                key="path-connected"
                x1="0"
                y1="16"
                x2="1000"
                y2="16"
                stroke="#087F5B"
                strokeWidth="3.2"
                strokeOpacity="0.6"
                initial={prefersReducedMotion ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.9, ease: EASE_PREMIUM }}
              />
            )}
            {phase === 1 && (
              <>
                <motion.line
                  key="path-int-1"
                  x1="0"
                  y1="16"
                  x2="200"
                  y2="16"
                  stroke="#087F5B"
                  strokeWidth="3.2"
                  initial={prefersReducedMotion ? false : { pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.45, ease: EASE_PREMIUM }}
                />
                <motion.line
                  key="path-int-2"
                  x1="215"
                  y1="16"
                  x2="785"
                  y2="16"
                  stroke="#E47767"
                  strokeWidth="3"
                  strokeDasharray="10 12"
                  initial={prefersReducedMotion ? false : { opacity: 0.25 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.55, delay: 0.25, ease: EASE_PREMIUM }}
                />
                <line
                  x1="805"
                  y1="16"
                  x2="1000"
                  y2="16"
                  stroke="#CBD5CF"
                  strokeWidth="3"
                  strokeDasharray="6 8"
                />
              </>
            )}
            {phase === 2 && (
              <motion.line
                key="path-repaired"
                x1="0"
                y1="16"
                x2="1000"
                y2="16"
                stroke="#087F5B"
                strokeWidth="3.5"
                initial={prefersReducedMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.85, ease: EASE_PREMIUM }}
              />
            )}
          </svg>

          <div className="relative z-10 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-5">
            {JOURNEY_NODES.map((node, idx) => {
              const interrupted = phase === 1 && node.isGap;
              const repaired = phase === 2 && node.isGap;
              const Icon = interrupted
                ? node.icon || AlertCircle
                : repaired
                ? ShieldCheck
                : CheckCircle2;

              return (
                <motion.div
                  key={node.label}
                  animate={{ y: interrupted ? 6 : 0 }}
                  transition={{ duration: MOTION_DURATION.component, ease: EASE_PREMIUM }}
                  className="flex items-start gap-3.5 md:flex-col md:items-center md:text-center"
                >
                  <div
                    className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                      interrupted
                        ? "border-[#E47767] bg-[#FDF0ED] text-[#C44836]"
                        : repaired
                        ? "border-[#087F5B] bg-[#087F5B] text-white shadow-md"
                        : idx === 4 && phase === 1
                        ? "border-[#CBD5CF] bg-[#F5F7F5] text-[#8E9B93]"
                        : "border-[#19A77A] bg-[#E9F5EE] text-[#087F5B]"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[15px] font-bold text-[#103F33]">{node.label}</p>
                    <p
                      className={`mt-0.5 text-[13px] font-medium ${
                        interrupted
                          ? "text-[#C44836]"
                          : repaired
                          ? "text-[#087F5B]"
                          : "text-[#5C6D64]"
                      }`}
                    >
                      {interrupted
                        ? "Needs attention"
                        : repaired
                        ? "Back on track"
                        : node.sub}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
