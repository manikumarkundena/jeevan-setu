"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  ArrowDown,
  CheckCheck,
  CheckCircle2,
  MessageCircle,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { EASE_PREMIUM, MOTION_DURATION } from "@/components/motion/MotionPrimitives";
import {
  deriveNarrativeSnapshot,
  getWeightedRanges,
  NARRATIVE_SCENARIOS,
  type NarrativeSnapshot,
} from "@/components/landing/useNarrativeController";
import {
  CareCompanionMascot,
  getMascotStateLabel,
} from "@/components/landing/CareCompanionMascot";
import type { ScenarioId } from "@/components/landing/scenariosData";

/**
 * Phase VI Scroll-Engineered Conversation & Care Activity Experience.
 *
 * Root-cause fixes from Phase V:
 * 1. Dedicated ~1240px net scroll travel on desktop (~205–235px per stage, right in 180–300px).
 * 2. Weighted stage ranges per scenario (not naive Math.floor(p * 6)).
 * 3. Continuous spring-smoothed visual progress bar separated from discrete semantic stage.
 * 4. Non-accumulating internal chat scroll (instant on fast jumps >1 message, smooth on single reveal).
 * 5. Preserves scroll position on scenario switch with zero viewport jump.
 * 6. Reactive CareCompanionMascot wired directly to semantic narrative state.
 */
export function UnifiedScenarioExperience({
  scenarioId,
  onScenarioChange,
  onSnapshotChange,
}: {
  scenarioId: ScenarioId;
  onScenarioChange: (id: ScenarioId) => void;
  onSnapshotChange?: (snap: NarrativeSnapshot) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const msgContainerRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef<number>(0);

  const [rawProgress, setRawProgress] = useState<number>(prefersReducedMotion ? 1 : 0.34);
  const [manualStage, setManualStage] = useState<number | null>(null);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  // Smoothed continuous progress strictly for visual bar (zero jitter)
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 30,
    mass: 0.4,
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (prefersReducedMotion) return;
    setManualStage(null);
    setRawProgress(latest);
  });

  const activeScenario =
    NARRATIVE_SCENARIOS.find((s) => s.id === scenarioId) || NARRATIVE_SCENARIOS[0];
  const ranges = getWeightedRanges(activeScenario);

  const effectiveProgress = prefersReducedMotion
    ? 1
    : manualStage !== null
    ? (ranges[manualStage].start + ranges[manualStage].end) / 2
    : rawProgress;

  const snap = deriveNarrativeSnapshot(scenarioId, effectiveProgress);
  const {
    scenario,
    stageIndex,
    visibleMessages,
    currentStep,
    pendingApproval,
    escalationActive,
    isFinalStage,
    mascotState,
  } = snap;

  // Broadcast snapshot upward to Care Ecosystem & Console Showcase
  useEffect(() => {
    onSnapshotChange?.(snap);
  }, [scenarioId, stageIndex, snap.activePillar, onSnapshotChange]);

  // Reset message baseline when scenario changes (prevents stale jump)
  useEffect(() => {
    prevMsgCountRef.current = 0;
  }, [scenarioId]);

  // Non-accumulating internal chat auto-scroll (never calls scrollIntoView on window)
  useEffect(() => {
    const el = msgContainerRef.current;
    if (!el) return;
    const prev = prevMsgCountRef.current;
    const delta = visibleMessages.length - prev;
    prevMsgCountRef.current = visibleMessages.length;

    if (delta === 0) return;
    const useInstant = prefersReducedMotion || Math.abs(delta) > 1;
    if (typeof el.scrollTo === "function") {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: useInstant ? "auto" : "smooth",
      });
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [visibleMessages.length, scenarioId, prefersReducedMotion]);

  const handleSelectScenario = (id: ScenarioId) => {
    onScenarioChange(id);
    // Keep current relative stage predictable without jumping viewport
    setManualStage(prefersReducedMotion ? 5 : Math.min(2, stageIndex));
  };

  return (
    <div
      ref={trackRef}
      className={prefersReducedMotion ? "relative" : "relative lg:min-h-[1780px]"}
    >
      <div
        className={
          prefersReducedMotion
            ? "space-y-8"
            : "lg:sticky lg:top-[88px] lg:py-7 space-y-6"
        }
      >
        {/* Header + Living Mascot Status Companion */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#087F5B]">
              How support feels · Scroll smoothly to explore
            </p>
            <h2 className="type-section mt-2 text-[#103F33]">
              One natural conversation. Every step accounted for.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="text-[12px] font-medium text-[#6D7D74]">Synthetic example</span>
            <a
              href="#ecosystem"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#087F5B] hover:underline"
            >
              Skip to ecosystem
              <ArrowDown className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Scenario Selector Tabs + Continuous Spring Progress Hairline */}
        <div className="relative border-b border-[#DCE5DF]">
          <div
            className="flex flex-wrap items-center justify-between gap-4"
            role="tablist"
            aria-label="Patient scenarios"
          >
            <div className="flex flex-wrap gap-7">
              {NARRATIVE_SCENARIOS.map((s) => {
                const Icon = s.icon;
                const active = s.id === scenarioId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectScenario(s.id)}
                    className={`relative flex items-center gap-2 pb-3 text-[14.5px] font-semibold transition-colors cursor-pointer ${
                      active ? "text-[#103F33]" : "text-[#6D7D74] hover:text-[#103F33]"
                    }`}
                  >
                    <Icon className="h-4 w-4" style={active ? { color: s.accent } : undefined} />
                    {s.tabLabel}
                    {active && (
                      <motion.span
                        layoutId="phase6ScenarioLine"
                        style={{ backgroundColor: s.accent }}
                        className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="hidden pb-3 text-[12.5px] font-semibold text-[#475950] sm:block">
              Step {stageIndex + 1} of {scenario.steps.length} ·{" "}
              <span style={{ color: scenario.accent }}>{currentStep.statusTag}</span>
            </div>
          </div>

          {/* Smooth continuous scroll hairline (distinct from discrete steps) */}
          {!prefersReducedMotion && manualStage === null && (
            <motion.div
              aria-hidden="true"
              style={{
                scaleX: smoothProgress,
                backgroundColor: scenario.accent,
                transformOrigin: "0% 50%",
              }}
              className="pointer-events-none hidden lg:block absolute -bottom-[1px] left-0 right-0 h-[2px] opacity-40"
            />
          )}
        </div>

        {/* Synchronized Split: Bounded WhatsApp Conversation + Living Timeline */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:items-center">
          {/* LEFT: Bounded WhatsApp Conversation */}
          <div className="lg:col-span-6">
            <div className="mx-auto max-w-[495px] overflow-hidden rounded-[28px] border border-[#CBDAD1] bg-[#F2F6F3] shadow-[0_28px_64px_-24px_rgba(16,63,51,0.22)]">
              {/* Stable Header */}
              <div
                style={{ backgroundColor: scenario.headerBg }}
                className="flex items-center justify-between px-5 py-4 text-white transition-colors duration-300"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/16">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[14.5px] font-bold leading-tight">JeevanSetu Care</p>
                    <p className="text-[12px] text-white/85">
                      For {scenario.patientName} · {scenario.context}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[10.5px] font-semibold">
                  Sample
                </span>
              </div>

              {/* Bounded Internal Message Scroll Container */}
              <div
                ref={msgContainerRef}
                role="log"
                aria-live="polite"
                aria-label={`Sample WhatsApp conversation for ${scenario.patientName}`}
                className="flex h-[320px] sm:h-[365px] flex-col overflow-y-auto px-5 py-4"
              >
                <div className="mt-auto space-y-3">
                  {visibleMessages.length === 0 ? (
                    <div className="rounded-2xl bg-white/85 px-4 py-6 text-center text-[13.5px] text-[#5C6D64]">
                      Follow-up spotted for <strong>{scenario.patientName}</strong>. Scroll gently
                      to watch the conversation unfold.
                    </div>
                  ) : (
                    <AnimatePresence initial={false}>
                      {visibleMessages.map((msg, i) => {
                        const isPatient = msg.from === "PATIENT";
                        return (
                          <motion.div
                            key={`${scenarioId}-msg-${i}`}
                            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: MOTION_DURATION.component, ease: EASE_PREMIUM }}
                            className={`flex ${isPatient ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[86%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed shadow-xs ${
                                isPatient
                                  ? "rounded-tr-sm bg-[#DCF2E6] text-[#172820]"
                                  : "rounded-tl-sm bg-white text-[#172820]"
                              }`}
                            >
                              <p>{msg.text}</p>
                              <div className="mt-1 flex items-center justify-end gap-1 text-[10.5px] text-[#66756C]">
                                <span>{msg.time}</span>
                                {isPatient && <CheckCheck className="h-3.5 w-3.5 text-[#087F5B]" />}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  )}
                </div>
              </div>

              {/* Stable Footer */}
              <div className="flex items-center justify-between border-t border-[#DCE6DF] bg-white px-5 py-3 text-[12px] text-[#5C6D64]">
                <span>Synthetic preview · No real messages sent</span>
                <ShieldCheck className="h-4 w-4 text-[#087F5B]" />
              </div>
            </div>
          </div>

          {/* RIGHT: Reactive Care Companion + Care Activity Timeline */}
          <div className="lg:col-span-6 space-y-4">
            {/* Reactive Mascot Reaction Strip */}
            <div className="flex items-center gap-4 rounded-2xl border border-[#DCE6DF] bg-[#FAF9F5] px-4 py-2.5">
              <CareCompanionMascot
                state={mascotState}
                sizeClass="h-[88px] w-[88px]"
                showShadow={false}
                showHalo
                className="shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6D64]">
                  Care Companion
                </p>
                <p className="text-[14.5px] font-bold text-[#103F33]">
                  {getMascotStateLabel(mascotState)}
                </p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E1E9E3]">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: scenario.accent }}
                    animate={{ width: `${Math.round(((stageIndex + 1) / scenario.steps.length) * 100)}%` }}
                    transition={{ duration: MOTION_DURATION.component, ease: EASE_PREMIUM }}
                  />
                </div>
              </div>
              <span className="shrink-0 text-[12px] font-bold text-[#103F33]">
                {Math.round(((stageIndex + 1) / scenario.steps.length) * 100)}%
              </span>
            </div>

            <ol className="relative space-y-0.5 border-l-2 border-[#E1E9E3] pl-6">
              {scenario.steps.map((st, idx) => {
                const active = idx === stageIndex;
                const done = idx < stageIndex;
                return (
                  <li key={st.title}>
                    <button
                      type="button"
                      onClick={() => setManualStage(idx)}
                      aria-current={active ? "step" : undefined}
                      className={`relative w-full rounded-xl px-4 py-2 text-left transition-all cursor-pointer ${
                        active ? "bg-[#F3F8F5]" : "hover:bg-[#FAF9F5]"
                      }`}
                    >
                      <span
                        style={{
                          backgroundColor: active ? scenario.accent : done ? scenario.softBg : "#FFFFFF",
                          borderColor: active || done ? scenario.accent : "#CBDAD1",
                          color: active ? "#FFFFFF" : done ? scenario.accent : "#66756C",
                        }}
                        className="absolute -left-[35px] top-3 flex h-5 w-5 items-center justify-center rounded-full border-2 text-[10px] font-bold"
                      >
                        {done ? "✓" : idx + 1}
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className={`text-[14.5px] font-bold ${
                            active ? "text-[#103F33]" : done ? "text-[#354940]" : "text-[#7A8A81]"
                          }`}
                        >
                          {st.title}
                        </p>
                        <span
                          className={`text-[11px] font-semibold ${
                            active ? "text-[#087F5B]" : "text-[#6D7D74]"
                          }`}
                        >
                          {done ? "Done" : active ? st.statusTag : "Upcoming"}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 text-[13px] leading-snug ${
                          active ? "text-[#475950]" : "text-[#6D7D74]"
                        }`}
                      >
                        {st.detail}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Honest Outcome / Approval / Escalation Status Callout */}
            {(pendingApproval || escalationActive || isFinalStage) && (
              <div
                style={{
                  backgroundColor: scenario.softBg,
                  borderColor: scenario.border,
                }}
                className="flex items-start gap-3 rounded-2xl border px-4 py-3"
              >
                {escalationActive ? (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B84130]" />
                ) : pendingApproval ? (
                  <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6910]" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#087F5B]" />
                )}
                <div>
                  <p className="text-[13.5px] font-bold text-[#172820]">
                    {isFinalStage
                      ? scenario.outcomeLabel
                      : escalationActive
                      ? "Clinical escalation active"
                      : "Staff approval required"}
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#475950]">
                    {scenario.outcomeNote}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
