"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, MessageCircle } from "lucide-react";
import {
  EASE_PREMIUM,
  MOTION_DURATION,
  useElementVisible,
} from "@/components/motion/MotionPrimitives";

const HERO_BEATS = [
  { label: "Checking in warmly after discharge", status: "Checking in" },
  { label: "Morning shift conflict understood", status: "Listening" },
  { label: "New follow-up slot confirmed by staff", status: "Confirmed" },
];

/**
 * Clean, Stable Final Hero Stage:
 * - Original high-resolution transparent doctor teddy (`/images/jeevansetu-mascot-hero.png`)
 * - ZERO rectangular box, ZERO image swapping, ZERO particle experiments, ZERO distortion
 * - Subtle entrance motion + 2 meaningful floating product signals
 */
export function MascotHeroStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const isVisible = useElementVisible(stageRef);
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    const id = window.setInterval(() => {
      setBeat((b) => (b + 1) % HERO_BEATS.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [isVisible]);

  const current = HERO_BEATS[beat];

  return (
    <div
      ref={stageRef}
      className="relative mx-auto flex min-h-[420px] w-full max-w-[700px] flex-col items-center justify-end sm:min-h-[560px] xl:min-h-[610px]"
    >
      {/* Seamless soft emerald radial spotlight — no rectangular border or card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -top-6 bottom-0 rounded-full"
        style={{
          background:
            "radial-gradient(48% 52% at 50% 48%, rgba(25,167,122,0.26) 0%, rgba(189,232,214,0.40) 42%, rgba(248,247,242,0) 78%)",
        }}
      />

      {/* Original solid transparent doctor teddy — crisp & un-distorted */}
      <motion.div
        initial={{ y: 16, opacity: 0.9 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: MOTION_DURATION.cinematic, ease: EASE_PREMIUM }}
        className="relative z-10 flex flex-col items-center"
      >
        <img
          src="/images/jeevansetu-mascot-hero.png"
          alt="JeevanSetu Care Companion — plush teddy bear in white medical coat and emerald scrubs holding a digital tablet"
          draggable={false}
          className="h-[370px] w-auto object-contain select-none drop-shadow-[0_28px_40px_rgba(7,59,50,0.20)] sm:h-[520px] xl:h-[590px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none -mt-4 h-5 w-56 rounded-[100%] bg-[#073B32]/20 blur-lg sm:w-72"
        />
      </motion.div>

      {/* Signal 1 — Patient WhatsApp Check-In */}
      <motion.div
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.section, delay: 0.14, ease: EASE_PREMIUM }}
        className="hidden sm:block absolute top-10 left-0 lg:-left-6 z-20 w-[228px] rounded-2xl border border-[#D4E2D9]/90 glass-panel p-3.5 shadow-[0_18px_40px_-14px_rgba(7,59,50,0.18)]"
      >
        <div className="flex items-center justify-between text-[11px] font-bold text-[#087F5B]">
          <span className="inline-flex items-center gap-1.5">
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp check-in
          </span>
          <span className="font-normal text-[#5C6D64]">11:02</span>
        </div>
        <p className="mt-2 rounded-xl rounded-tl-sm border border-[#E2EAE4] bg-white px-3 py-2 text-[12px] leading-snug text-[#172D27]">
          &ldquo;Morning shift conflict — can we move to tomorrow afternoon?&rdquo;
        </p>
      </motion.div>

      {/* Signal 2 — Live Companion Status */}
      <motion.div
        initial={{ y: 14 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.section, delay: 0.22, ease: EASE_PREMIUM }}
        className="hidden sm:flex absolute bottom-14 right-0 lg:-right-4 z-20 items-center gap-3 rounded-2xl border border-[#BDE8D6] glass-panel px-4 py-3 shadow-[0_18px_40px_-14px_rgba(7,59,50,0.20)]"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#087F5B] text-white">
          <CheckCircle2 className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-[12px] font-bold text-[#073B32]">{current.status}</p>
          <p className="text-[11px] text-[#5C6D64]">{current.label}</p>
        </div>
      </motion.div>

      {/* Compact Mobile Summary */}
      <div className="relative z-20 mt-3 flex w-full items-center justify-between rounded-xl border border-[#BDE8D6] glass-panel px-4 py-2.5 shadow-xs sm:hidden">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#073B32]">
          <CheckCircle2 className="h-4 w-4 text-[#087F5B]" />
          {current.label}
        </span>
        <span className="text-[11px] font-semibold text-[#087F5B]">{current.status}</span>
      </div>

      <p className="relative z-20 mt-2.5 text-center text-[11.5px] font-medium text-[#5C6D64]">
        JeevanSetu Care Companion · Operational coordination assistant
      </p>
    </div>
  );
}
