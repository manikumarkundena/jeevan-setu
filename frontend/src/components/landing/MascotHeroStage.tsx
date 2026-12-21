"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, MessageCircle } from "lucide-react";
import {
  EASE_PREMIUM,
  MOTION_DURATION,
  useElementVisible,
} from "@/components/motion/MotionPrimitives";
import {
  LivingParticleMascot,
  type ParticleBehavior,
} from "@/components/particles/LivingParticleMascot";

const JOURNEY_BEATS: Array<{
  label: string;
  state: string;
  behavior: ParticleBehavior;
  poseSrc?: string;
}> = [
  { label: "Checking in after discharge", state: "Checking in", behavior: "welcome", poseSrc: "/images/mascot/welcome.png" },
  { label: "Morning shift conflict shared", state: "Listening closely", behavior: "attentive", poseSrc: "/images/mascot/thinking.png" },
  { label: "Reviewing open afternoon slots", state: "Taking notes", behavior: "writing", poseSrc: "/images/mascot/writing.png" },
  { label: "New visit confirmed · Staff approved", state: "All set", behavior: "nod", poseSrc: "/images/mascot/idle.png" },
];

/**
 * Pure Individually Rendered Multicoloured Particle Hero Stage.
 * ZERO solid PNG/JPG overlay, ZERO background decorative particle clutter.
 */
export function MascotHeroStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const isVisible = useElementVisible(stageRef);
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    const id = window.setInterval(() => {
      setBeat((b) => (b + 1) % JOURNEY_BEATS.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, [isVisible]);

  const currentBeat = JOURNEY_BEATS[beat];

  return (
    <div
      ref={stageRef}
      className="relative mx-auto flex min-h-[440px] w-full max-w-[740px] flex-col items-center justify-end sm:min-h-[600px] xl:min-h-[640px]"
    >
      {/* Pure multicoloured GPU particle teddy — NO solid image, NO backing texture */}
      <motion.div
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.cinematic, ease: EASE_PREMIUM }}
        className="relative z-10 flex justify-center"
      >
        <LivingParticleMascot
          shape="teddy"
          behavior={currentBeat.behavior}
          poseSrc={currentBeat.poseSrc}
          desktopCount={24000}
          className="h-[380px] w-[380px] sm:h-[530px] sm:w-[530px] xl:h-[600px] xl:w-[600px]"
        />
      </motion.div>

      {/* Signal 1 — Patient Message */}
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

      {/* Signal 2 — Verified Status */}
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

      <div className="relative z-20 mt-3 flex w-full items-center justify-between rounded-xl border border-[#C3E2D0] glass-panel px-4 py-2.5 shadow-xs sm:hidden">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#103F33]">
          <CheckCircle2 className="h-4 w-4 text-[#087F5B]" />
          {currentBeat.label}
        </span>
        <span className="text-[11px] font-semibold text-[#087F5B]">{currentBeat.state}</span>
      </div>

      <p className="relative z-20 mt-2.5 text-center text-[11.5px] font-medium text-[#5C6D64]">
        JeevanSetu Care Companion · Pure point-cloud particle sculpture
      </p>
    </div>
  );
}
