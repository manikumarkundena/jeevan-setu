"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, MessageCircle } from "lucide-react";
import {
  EASE_PREMIUM,
  MOTION_DURATION,
  useElementVisible,
} from "@/components/motion/MotionPrimitives";
import { CareCompanionMascot } from "@/components/landing/CareCompanionMascot";
import { AmbientParticleField } from "@/components/particles/AmbientParticleField";
import type { MascotState } from "@/components/landing/useNarrativeController";

const JOURNEY_BEATS: Array<{ label: string; state: string; mascot: MascotState }> = [
  { label: "Missed follow-up spotted", state: "Checking in", mascot: "welcome" },
  { label: "Morning shift conflict shared", state: "Listening closely", mascot: "attentive" },
  { label: "Afternoon slot requested", state: "Taking notes", mascot: "reviewing" },
  { label: "New visit confirmed · Staff approved", state: "All set", mascot: "idle" },
];

/**
 * Refined Hybrid Hero Stage:
 * - Razor-sharp, grounded, multi-pose CareCompanionMascot (zero noisy face dots!)
 * - Subtle interactive GPU ambient particle field swirling cleanly BEHIND the mascot
 * - Streamlined to just 2 meaningful floating product signals (uncluttered editorial feel)
 */
export function MascotHeroStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const isVisible = useElementVisible(stageRef);
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    const id = window.setInterval(() => {
      setBeat((b) => (b + 1) % JOURNEY_BEATS.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [isVisible]);

  const currentBeat = JOURNEY_BEATS[beat];

  return (
    <div
      ref={stageRef}
      className="relative mx-auto flex min-h-[430px] w-full max-w-[740px] flex-col items-center justify-end sm:min-h-[600px] xl:min-h-[650px]"
    >
      {/* Seamless Emerald Radial Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -top-6 bottom-0 rounded-full"
        style={{
          background:
            "radial-gradient(48% 52% at 50% 48%, rgba(25,167,122,0.32) 0%, rgba(8,127,91,0.14) 38%, rgba(233,245,238,0.28) 62%, rgba(234,244,238,0) 82%)",
        }}
      />

      {/* Interactive GPU Ambient Particle Aura (strictly BEHIND the mascot) */}
      <AmbientParticleField className="absolute inset-0 z-0" countDesktop={320} />

      {/* Grounded High-Resolution Multi-Pose Care Companion */}
      <motion.div
        initial={{ y: 18 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.cinematic, ease: EASE_PREMIUM }}
        className="relative z-10 flex justify-center"
      >
        <CareCompanionMascot
          state={currentBeat.mascot}
          heroEntrySequence
          sizeClass="h-[370px] sm:h-[525px] xl:h-[600px] drop-shadow-[0_28px_40px_rgba(16,63,51,0.22)]"
          showShadow
        />
      </motion.div>

      {/* Signal 1 — Patient Message (Left, clear of face & waving paw) */}
      <motion.div
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.section, delay: 0.14, ease: EASE_PREMIUM }}
        className="hidden sm:block absolute top-10 left-0 lg:-left-6 z-20 w-[228px] rounded-2xl border border-[#D4E2D9]/90 glass-panel p-3.5 shadow-[0_18px_40px_-14px_rgba(16,63,51,0.20)]"
      >
        <div className="flex items-center justify-between text-[11px] font-bold text-[#087F5B]">
          <span className="inline-flex items-center gap-1.5">
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp check-in
          </span>
          <span className="font-normal text-[#5C6D64]">11:02</span>
        </div>
        <p className="mt-2 rounded-xl rounded-tl-sm border border-[#E2EAE4] bg-white px-3 py-2 text-[12px] leading-snug text-[#172820]">
          &ldquo;Morning shift conflict — can we move to tomorrow afternoon?&rdquo;
        </p>
      </motion.div>

      {/* Signal 2 — Verified Outcome / Live Companion Status (Bottom Right) */}
      <motion.div
        initial={{ y: 14 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.section, delay: 0.22, ease: EASE_PREMIUM }}
        className="hidden sm:flex absolute bottom-14 right-0 lg:-right-4 z-20 items-center gap-3 rounded-2xl border border-[#C3E2D0]/95 glass-panel px-4 py-3 shadow-[0_18px_40px_-14px_rgba(16,63,51,0.22)]"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#087F5B] text-white">
          <CheckCircle2 className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-[12px] font-bold text-[#103F33]">{currentBeat.state}</p>
          <p className="text-[11px] text-[#5C6D64]">{currentBeat.label}</p>
        </div>
      </motion.div>

      {/* Clean Mobile Summary Strip */}
      <div className="relative z-20 mt-3 flex w-full items-center justify-between rounded-xl border border-[#C3E2D0] glass-panel px-4 py-2.5 shadow-xs sm:hidden">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#103F33]">
          <CheckCircle2 className="h-4 w-4 text-[#087F5B]" />
          {currentBeat.label}
        </span>
        <span className="text-[11px] font-semibold text-[#087F5B]">{currentBeat.state}</span>
      </div>

      <p className="relative z-20 mt-2.5 text-center text-[11.5px] font-medium text-[#5C6D64]">
        JeevanSetu Care Companion · Operational coordination assistant (not a licensed physician)
      </p>
    </div>
  );
}
