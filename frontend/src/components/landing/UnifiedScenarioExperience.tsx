"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCheck,
  CheckCircle2,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  EASE_PREMIUM,
  MOTION_DURATION,
  useElementVisible,
} from "@/components/motion/MotionPrimitives";
import {
  NARRATIVE_SCENARIOS,
  type NarrativeSnapshot,
  deriveNarrativeSnapshot,
  getWeightedRanges,
} from "@/components/landing/useNarrativeController";
import type { ScenarioId } from "@/components/landing/scenariosData";

/**
 * Reliable, Zero-Blank-Space Synchronized Conversation Experience.
 * Replaces complex tall sticky pinning with a compact, accessible scroll-reveal
 * narrative (zero blank regions on any viewport, zero wheel trapping, full reverse/jump control).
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
  const wrapperRef = useRef<HTMLDivElement>(null);
  const msgContainerRef = useRef<HTMLDivElement>(null);
  const isVisible = useElementVisible(wrapperRef);

  const [stepIndex, setStepIndex] = useState<number>(prefersReducedMotion ? 5 : 1);
  const [paused, setPaused] = useState<boolean>(false);
  const [typing, setTyping] = useState<boolean>(false);

  const scenario = useMemo(
    () => NARRATIVE_SCENARIOS.find((s) => s.id === scenarioId) || NARRATIVE_SCENARIOS[0],
    [scenarioId]
  );

  // Subtle auto-progression with organic typing indicator (suspends offscreen & respects pause)
  useEffect(() => {
    if (prefersReducedMotion || paused || !isVisible) {
      setTyping(false);
      return;
    }
    if (stepIndex >= scenario.steps.length - 1) {
      setTyping(false);
      return;
    }
    const nextHasMsg = scenario.steps[stepIndex + 1]?.messages.length > 0;
    let typeTimer: number | undefined;
    if (nextHasMsg) {
      typeTimer = window.setTimeout(() => setTyping(true), 1200);
    }
    const advanceTimer = window.setTimeout(() => {
      setTyping(false);
      setStepIndex((prev) => Math.min(scenario.steps.length - 1, prev + 1));
    }, 2500);
    return () => {
      if (typeTimer) window.clearTimeout(typeTimer);
      window.clearTimeout(advanceTimer);
    };
  }, [stepIndex, paused, isVisible, prefersReducedMotion, scenario.steps]);

  const ranges = useMemo(() => getWeightedRanges(scenario), [scenario]);
  const progress = (ranges[stepIndex].start + ranges[stepIndex].end) / 2;
  const snap = useMemo(
    () => deriveNarrativeSnapshot(scenarioId, progress),
    [scenarioId, progress]
  );

  useEffect(() => {
    onSnapshotChange?.(snap);
  }, [snap.scenarioId, snap.stageIndex, snap.activePillar, onSnapshotChange]);

  // Smooth bounded INTERNAL message scroll (never jumps the page!)
  useEffect(() => {
    const el = msgContainerRef.current;
    if (!el) return;
    if (typeof el.scrollTo === "function") {
      el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion ? "auto" : "smooth" });
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [snap.visibleMessages.length, typing, prefersReducedMotion]);

  const handleSelectScenario = (id: ScenarioId) => {
    onScenarioChange(id);
    setStepIndex(prefersReducedMotion ? 5 : 1);
    setPaused(false);
    setTyping(false);
  };

  return (
    <div ref={wrapperRef} className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#087F5B]">
            How support feels
          </p>
          <h2 className="type-section mt-2 text-[#073B32]">
            One natural conversation. Every step accounted for.
          </h2>
          <p className="type-body-lg mt-2.5 text-[#4F6158]">
            Patients simply reply on WhatsApp. JeevanSetu handles the follow-through with human
            oversight at every important decision.
          </p>
        </div>

        {/* Discreet accessibility controls */}
        <div className="flex items-center gap-2 self-start lg:self-auto">
          <span className="mr-1 text-[12px] font-medium text-[#6D7D74]">Synthetic preview</span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Resume conversation" : "Pause conversation"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4E2D9] bg-white text-[#073B32] transition-colors hover:bg-[#E9F5EE] cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setStepIndex(0);
              setPaused(false);
            }}
            aria-label="Restart conversation"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4E2D9] bg-white text-[#073B32] transition-colors hover:bg-[#E9F5EE] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scenario Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE5DF]">
        <div className="flex flex-wrap gap-7" role="tablist" aria-label="Patient scenarios">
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
                  active ? "text-[#073B32]" : "text-[#6D7D74] hover:text-[#073B32]"
                }`}
              >
                <Icon className="h-4 w-4" style={active ? { color: s.accent } : undefined} />
                {s.id === "financial" ? "Financial barrier" : s.tabLabel}
                {active && (
                  <motion.span
                    layoutId="releaseScenarioLine"
                    style={{ backgroundColor: s.accent }}
                    className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <p className="hidden pb-3 text-[12.5px] font-semibold text-[#475950] sm:block">
          Step {stepIndex + 1} of {scenario.steps.length} ·{" "}
          <span style={{ color: scenario.accent }}>{snap.currentStep.statusTag}</span>
        </p>
      </div>

      {/* Compact Synchronized Split: Larger Readable WhatsApp + Care Timeline */}
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* LEFT: WhatsApp Conversation */}
        <div className="lg:col-span-6">
          <div className="mx-auto max-w-[530px] overflow-hidden rounded-[26px] border border-[#CBDAD1] bg-[#F2F6F3] shadow-[0_26px_64px_-24px_rgba(7,59,50,0.24)]">
            <div
              style={{ backgroundColor: scenario.headerBg }}
              className="flex items-center justify-between px-5 py-4 text-white transition-colors duration-300"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/18">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[15px] font-bold leading-tight">JeevanSetu Care</p>
                  <p className="text-[12.5px] text-white/85">
                    For {scenario.patientName} · {scenario.context}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
                {snap.currentStep.statusTag}
              </span>
            </div>

            <div
              ref={msgContainerRef}
              role="log"
              aria-live="polite"
              aria-label={`Sample WhatsApp conversation for ${scenario.patientName}`}
              className="flex h-[370px] flex-col overflow-y-auto px-5 py-4"
            >
              <div className="mt-auto space-y-3.5">
                {snap.visibleMessages.length === 0 ? (
                  <div className="rounded-2xl bg-white/90 px-4 py-6 text-center text-[14px] text-[#5C6D64]">
                    Follow-up flagged for <strong>{scenario.patientName}</strong>. Starting
                    check-in…
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {snap.visibleMessages.map((msg, i) => {
                      const isPatient = msg.from === "PATIENT";
                      return (
                        <motion.div
                          key={`${scenarioId}-msg-${i}`}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: MOTION_DURATION.component, ease: EASE_PREMIUM }}
                          className={`flex ${isPatient ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[88%] rounded-2xl px-4 py-3 text-[14.5px] leading-relaxed shadow-xs ${
                              isPatient
                                ? "rounded-tr-sm bg-[#DCF2E6] text-[#172D27]"
                                : "rounded-tl-sm border border-[#E6EDE8] bg-white text-[#172D27]"
                            }`}
                          >
                            <p className="mb-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#5C6D64]">
                              {isPatient ? scenario.patientName.split(" ")[0] : "JeevanSetu"}
                            </p>
                            <p>{msg.text}</p>
                            <div className="mt-1.5 flex items-center justify-end gap-1 text-[11px] text-[#66756C]">
                              <span>{msg.time}</span>
                              {isPatient && <CheckCheck className="h-3.5 w-3.5 text-[#087F5B]" />}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}

                {typing && (
                  <div className="flex justify-start">
                    <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-[#E6EDE8] bg-white px-4 py-3 shadow-xs">
                      <span className="h-2 w-2 rounded-full bg-[#087F5B]/65 animate-bounce" />
                      <span
                        className="h-2 w-2 rounded-full bg-[#087F5B]/65 animate-bounce"
                        style={{ animationDelay: "0.14s" }}
                      />
                      <span
                        className="h-2 w-2 rounded-full bg-[#087F5B]/65 animate-bounce"
                        style={{ animationDelay: "0.28s" }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#DCE6DF] bg-white px-5 py-3 text-[12px] text-[#5C6D64]">
              <span>Synthetic demonstration · No real messages sent</span>
              <ShieldCheck className="h-4 w-4 text-[#087F5B]" />
            </div>
          </div>
        </div>

        {/* RIGHT: Synchronized Care Timeline */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E1E9E3]">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: scenario.accent }}
                animate={{
                  width: `${Math.round(((stepIndex + 1) / scenario.steps.length) * 100)}%`,
                }}
                transition={{ duration: MOTION_DURATION.component, ease: EASE_PREMIUM }}
              />
            </div>
            <span className="text-[12px] font-bold text-[#073B32]">
              {Math.round(((stepIndex + 1) / scenario.steps.length) * 100)}%
            </span>
          </div>

          <ol className="relative space-y-0.5 border-l-2 border-[#E1E9E3] pl-6">
            {scenario.steps.map((st, idx) => {
              const active = idx === stepIndex;
              const done = idx < stepIndex;
              return (
                <li key={st.title}>
                  <button
                    type="button"
                    onClick={() => {
                      setPaused(true);
                      setTyping(false);
                      setStepIndex(idx);
                    }}
                    aria-current={active ? "step" : undefined}
                    className={`relative w-full rounded-xl px-4 py-2.5 text-left transition-all cursor-pointer ${
                      active ? "bg-[#F3F8F5]" : "hover:bg-[#F8F7F2]"
                    }`}
                  >
                    <span
                      style={{
                        backgroundColor: active
                          ? scenario.accent
                          : done
                          ? scenario.softBg
                          : "#FFFFFF",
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
                          active ? "text-[#073B32]" : done ? "text-[#354940]" : "text-[#7A8A81]"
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

          {(snap.pendingApproval || snap.escalationActive || snap.isFinalStage) && (
            <div
              style={{
                backgroundColor: scenario.softBg,
                borderColor: scenario.border,
              }}
              className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border px-4 py-3.5"
            >
              <div className="flex items-start gap-3">
                {snap.escalationActive ? (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B84130]" />
                ) : snap.pendingApproval ? (
                  <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6910]" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#087F5B]" />
                )}
                <div>
                  <p className="text-[13.5px] font-bold text-[#172D27]">
                    {snap.isFinalStage
                      ? scenario.outcomeLabel
                      : snap.escalationActive
                      ? "Clinical escalation active"
                      : "Staff approval required"}
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#475950]">
                    {scenario.outcomeNote}
                  </p>
                </div>
              </div>
              <a
                href="#console"
                className="self-center whitespace-nowrap text-[12px] font-bold text-[#073B32] underline-offset-2 hover:underline"
              >
                See in workspace →
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
