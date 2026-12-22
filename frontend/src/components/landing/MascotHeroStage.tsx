"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, MessageCircle } from "lucide-react";
import {
  EASE_PREMIUM,
  MOTION_DURATION,
  useElementVisible,
} from "@/components/motion/MotionPrimitives";

const HERO_BEATS = [
  { label: "Morning shift conflict noted for Arjun", status: "Listening" },
  { label: "2:00 PM slot sent for staff approval", status: "Coordinating" },
  { label: "New follow-up confirmed by coordinator", status: "Confirmed" },
];

/**
 * Clean, Stable Final Hero Stage:
 * - Original high-resolution transparent doctor teddy (`/images/jeevansetu-mascot-hero.png`)
 * - ZERO rectangular box, ZERO image swapping, ZERO particle experiments, ZERO continuous float
 * - One-time entrance motion + directional lighting + 2 sequential floating product notifications
 */
export function MascotHeroStage() {
  const prefersReducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const isVisible = useElementVisible(stageRef);
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (!isVisible || prefersReducedMotion) return;
    const id = window.setInterval(() => {
      setBeat((b) => (b + 1) % HERO_BEATS.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, [isVisible, prefersReducedMotion]);

  const current = prefersReducedMotion ? HERO_BEATS[2] : HERO_BEATS[beat];

  return (
    <div
      ref={stageRef}
      className="relative mx-auto flex min-h-[420px] w-full max-w-[740px] flex-col items-center justify-end sm:min-h-[560px] lg:min-h-[515px] xl:min-h-[665px]"
    >
      {/* Subtle directional key lighting behind the mascot — no rectangular border or card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-12 -top-10 bottom-0"
        style={{
          background:
            "radial-gradient(46% 52% at 56% 36%, rgba(25,167,122,0.28) 0%, rgba(189,232,214,0.34) 38%, rgba(248,247,242,0) 74%), radial-gradient(30% 34% at 32% 62%, rgba(232,182,94,0.14) 0%, rgba(248,247,242,0) 72%)",
        }}
      />

      {/* Original solid transparent doctor teddy — enlarged, grounded & un-distorted */}
      <motion.div
        initial={prefersReducedMotion ? false : { y: 14, opacity: 1 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: MOTION_DURATION.cinematic, ease: EASE_PREMIUM }}
        className="relative z-10 flex flex-col items-center"
      >
        <img
          src="/images/jeevansetu-mascot-hero.png"
          alt="JeevanSetu Care Companion — plush teddy bear in white medical coat and emerald scrubs holding a digital tablet"
          draggable={false}
          className="h-[395px] w-auto object-contain select-none drop-shadow-[0_30px_46px_rgba(7,59,50,0.22)] sm:h-[520px] lg:h-[min(68vh,585px)] xl:h-[min(74vh,665px)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none -mt-5 h-5 w-60 rounded-[100%] bg-[#073B32]/22 blur-lg sm:w-80"
        />
      </motion.div>

      {/* Signal 1 — Patient WhatsApp Outreach (clear of teddy ear & spectacles) */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 1, y: 12, x: -6 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        transition={{ duration: 0.5, delay: 0.16, ease: EASE_PREMIUM }}
        className="hidden sm:block absolute top-14 left-0 lg:-left-4 xl:-left-10 z-20 w-[228px] rounded-2xl border border-[#CFE0D5] glass-panel p-3.5 shadow-[0_20px_44px_-16px_rgba(7,59,50,0.20)]"
      >
        <div className="flex items-center justify-between text-[11px] font-bold text-[#087F5B]">
          <span className="inline-flex items-center gap-1.5">
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp check-in
          </span>
          <span className="font-medium text-[#5C6D64]">Arjun · 11:02</span>
        </div>
        <p className="mt-2 rounded-xl rounded-tl-sm border border-[#E2EAE4] bg-white px-3 py-2 text-[12px] leading-snug text-[#172D27]">
          &ldquo;Morning shift conflict — can we move to tomorrow afternoon?&rdquo;
        </p>
      </motion.div>

      {/* Signal 2 — Coordinated Outcome (arrives sequentially after outreach, always legible) */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 1, y: 14, x: 6 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        transition={{ duration: 0.5, delay: 0.34, ease: EASE_PREMIUM }}
        className="hidden sm:flex absolute bottom-20 right-0 lg:-right-2 xl:-right-4 z-20 max-w-[260px] items-center gap-3 rounded-2xl border border-[#BDE8D6] glass-panel px-4 py-3 shadow-[0_20px_44px_-16px_rgba(7,59,50,0.22)]"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#087F5B] text-white shadow-xs">
          <CheckCircle2 className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0">
          <p className="text-[12.5px] font-bold text-[#073B32]">{current.status}</p>
          <p className="text-[11.5px] leading-snug text-[#4F6158]">{current.label}</p>
        </div>
      </motion.div>

      {/* Compact Mobile Summary */}
      <div className="relative z-20 mt-3 flex w-full items-center justify-between gap-2 rounded-xl border border-[#BDE8D6] glass-panel px-4 py-2.5 shadow-xs sm:hidden">
        <span className="inline-flex min-w-0 items-center gap-2 text-xs font-bold text-[#073B32]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#087F5B]" />
          <span className="truncate">{current.label}</span>
        </span>
        <span className="shrink-0 text-[11px] font-semibold text-[#087F5B]">{current.status}</span>
      </div>

      <p className="relative z-20 mt-2.5 text-center text-[11.5px] font-medium text-[#5C6D64]">
        JeevanSetu Care Companion · Sample post-discharge journey
      </p>
    </div>
  );
}
