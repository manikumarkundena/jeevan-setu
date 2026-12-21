"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import {
  Bot,
  CalendarCheck,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  EASE_PREMIUM,
  MOTION_DURATION,
  useElementVisible,
} from "@/components/motion/MotionPrimitives";
import { LivingParticleMascot } from "@/components/particles/LivingParticleMascot";
import type { MascotState } from "@/components/landing/useNarrativeController";

const JOURNEY_BEATS: Array<{ label: string; state: string; pct: number; mascot: MascotState }> = [
  { label: "Missed follow-up spotted", state: "Checking in", pct: 25, mascot: "welcome" },
  { label: "Scheduling conflict shared", state: "Finding slots", pct: 55, mascot: "attentive" },
  { label: "Team confirmation requested", state: "Staff review", pct: 80, mascot: "acknowledging" },
  { label: "New visit confirmed", state: "All set", pct: 100, mascot: "celebrating" },
];

/**
 * Open-air, cardless hero stage: the transparent 3D Care Companion teddy bear
 * floats directly inside the full-bleed hero atmosphere with ZERO enclosing box,
 * border, or rectangular backdrop.
 */
export function MascotHeroStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const isVisible = useElementVisible(stageRef);
  const [beat, setBeat] = useState(1);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const orbX = useSpring(mouseX, { stiffness: 80, damping: 24 });
  const orbY = useSpring(mouseY, { stiffness: 80, damping: 24 });
  const widgetX = useSpring(mouseX, { stiffness: 110, damping: 20 });
  const widgetY = useSpring(mouseY, { stiffness: 110, damping: 20 });

  useEffect(() => {
    if (!isVisible) return;
    const id = window.setInterval(() => {
      setBeat((b) => (b + 1) % JOURNEY_BEATS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [isVisible]);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx * 14);
    mouseY.set(ny * 10);
  };

  const handleLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const currentBeat = JOURNEY_BEATS[beat];

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative mx-auto w-full max-w-[740px] min-h-[430px] sm:min-h-[620px] xl:min-h-[660px] flex flex-col items-center justify-end"
    >
      {/* Seamless layered emerald/jade ecosystem halo — NO rectangular border or card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-12 -top-8 bottom-0 rounded-full"
        style={{
          background:
            "radial-gradient(48% 52% at 50% 48%, rgba(25,167,122,0.34) 0%, rgba(8,127,91,0.16) 36%, rgba(233,245,238,0.32) 60%, rgba(234,244,238,0) 80%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] left-1/2 h-[340px] w-[340px] -translate-x-1/2 rounded-full border border-[#087F5B]/12 sm:h-[460px] sm:w-[460px]"
      />

      {/* Luminous orbital SVG pathways & animated connection lines BEHIND the mascot */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 680 600"
        style={{ x: orbX, y: orbY }}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id="openOrbitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#19A77A" stopOpacity="0.58" />
            <stop offset="50%" stopColor="#087F5B" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#E8B65E" stopOpacity="0.30" />
          </linearGradient>
        </defs>

        {/* Primary delicate orbital rings */}
        <ellipse
          id="heroOpenOrbit1"
          cx="340"
          cy="315"
          rx="275"
          ry="205"
          transform="rotate(-9 340 315)"
          fill="none"
          stroke="url(#openOrbitGrad)"
          strokeWidth="1.5"
          strokeDasharray="6 9"
        />
        <ellipse
          id="heroOpenOrbit2"
          cx="340"
          cy="320"
          rx="210"
          ry="245"
          transform="rotate(13 340 320)"
          fill="none"
          stroke="#103F33"
          strokeOpacity="0.09"
          strokeWidth="1.25"
        />

        {/* Delicate connector tethers linking widgets to the Care Companion's tablet */}
        <path
          d="M 152 162 Q 245 208 320 286"
          fill="none"
          stroke="#087F5B"
          strokeOpacity="0.28"
          strokeWidth="1.35"
          strokeDasharray="4 5"
          className={isVisible ? "animate-dash-flow" : ""}
        />
        <path
          d="M 526 118 Q 470 190 400 280"
          fill="none"
          stroke="#19A77A"
          strokeOpacity="0.28"
          strokeWidth="1.35"
          strokeDasharray="4 5"
          className={isVisible ? "animate-dash-flow" : ""}
        />
        <path
          d="M 505 462 Q 445 395 405 340"
          fill="none"
          stroke="#E8B65E"
          strokeOpacity="0.45"
          strokeWidth="1.35"
          strokeDasharray="4 5"
        />

        {/* Ambient traveling particles along orbits (pause automatically offscreen via opacity/render) */}
        {isVisible && (
          <>
            <circle r="4.5" fill="#19A77A">
              <animateMotion dur="9.5s" repeatCount="indefinite">
                <mpath href="#heroOpenOrbit1" />
              </animateMotion>
            </circle>
            <circle r="3.4" fill="#E8B65E">
              <animateMotion dur="12s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1">
                <mpath href="#heroOpenOrbit2" />
              </animateMotion>
            </circle>
            <circle r="2.6" fill="#087F5B" opacity="0.55">
              <animateMotion dur="7s" repeatCount="indefinite" begin="-3s">
                <mpath href="#heroOpenOrbit1" />
              </animateMotion>
            </circle>
          </>
        )}
      </motion.svg>

      {/* Soft ambient floating specks */}
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute top-16 left-28 h-2 w-2 rounded-full bg-[#19A77A]/45 animate-soft-float"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute top-44 right-14 h-2.5 w-2.5 rounded-full bg-[#E8B65E]/55 animate-soft-float"
        style={{ animationDelay: "1.4s" }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute bottom-40 left-10 h-1.5 w-1.5 rounded-full bg-[#087F5B]/45 animate-soft-float"
        style={{ animationDelay: "2.3s" }}
      />

      {/* Grounded Environmental Contact Shadow handled by CareCompanionMascot */}

      {/* Larger Grounded GPU Multicoloured Particle Care Companion (32k desktop particles) */}
      <motion.div
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.cinematic, ease: EASE_PREMIUM }}
        className="relative z-10 flex justify-center"
      >
        <LivingParticleMascot
          shape="teddy"
          poseSrc={
            currentBeat.mascot === "welcome"
              ? "/images/mascot/welcome.png"
              : currentBeat.mascot === "attentive"
              ? "/images/mascot/thinking.png"
              : currentBeat.mascot === "acknowledging"
              ? "/images/mascot/writing.png"
              : "/images/mascot/idle.png"
          }
          desktopCount={32000}
          hybridBackingOpacity={0.0}
          className="h-[380px] w-[380px] sm:h-[530px] sm:w-[530px] xl:h-[620px] xl:w-[620px]"
        />
      </motion.div>

      {/* Subtle perspective floating widgets positioned cleanly outside mascot face */}
      {/* 1. Top-Left: WhatsApp Conversation */}
      <motion.div
        style={{ x: widgetX, y: widgetY }}
        initial={{ y: 14 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.section, delay: 0.12, ease: EASE_PREMIUM }}
        className="hidden sm:block absolute top-14 left-0 lg:-left-4 z-20 w-[216px] rounded-2xl border border-[#D4E2D9]/90 glass-panel p-3.5 shadow-[0_18px_40px_-14px_rgba(16,63,51,0.22)]"
      >
        <div className="flex items-center justify-between text-[11px] font-bold text-[#087F5B]">
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="h-3.5 w-3.5" />
            Patient message
          </span>
          <span className="text-[#5C6D64] font-normal">11:02</span>
        </div>
        <p className="mt-2 rounded-xl rounded-tl-sm bg-white border border-[#E2EAE4] px-2.5 py-2 text-[11.5px] leading-snug text-[#172820]">
          &ldquo;Morning shift conflict — can we move to tomorrow afternoon?&rdquo;
        </p>
      </motion.div>

      {/* 2. Top-Right: Care Companion Status */}
      <motion.div
        style={{ x: widgetX, y: widgetY }}
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.section, delay: 0.18, ease: EASE_PREMIUM }}
        className="hidden sm:flex absolute top-6 right-0 lg:right-2 z-20 items-center gap-2.5 rounded-2xl border border-[#C3E2D0]/95 glass-panel px-3.5 py-2.5 shadow-[0_16px_36px_-12px_rgba(16,63,51,0.22)]"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#087F5B] text-white">
          <Bot className="h-4 w-4" />
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#103F33]">
            <span className="h-2 w-2 rounded-full bg-[#19A77A]" />
            Care Companion
          </p>
          <p className="text-[11px] font-medium text-[#087F5B]">
            {currentBeat.state}
          </p>
        </div>
      </motion.div>

      {/* 3. Bottom-Left: Care Journey Progress */}
      <motion.div
        initial={{ y: 16 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.section, delay: 0.24, ease: EASE_PREMIUM }}
        className="hidden sm:block absolute bottom-10 left-0 lg:-left-6 z-20 w-[232px] rounded-2xl border border-[#C3DAEC]/95 glass-panel p-3.5 shadow-[0_18px_42px_-14px_rgba(16,63,51,0.24)]"
      >
        <div className="flex items-center justify-between text-[10px] font-bold text-[#1D4E75]">
          <span className="inline-flex items-center gap-1">
            <CalendarCheck className="h-3.5 w-3.5" />
            Care Journey
          </span>
          <span>{currentBeat.pct}%</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE9F4]">
          <motion.div
            animate={{ width: `${currentBeat.pct}%` }}
            transition={{ duration: MOTION_DURATION.section, ease: EASE_PREMIUM }}
            className="h-full rounded-full bg-gradient-to-r from-[#087F5B] to-[#19A77A]"
          />
        </div>
        <p className="mt-2 text-[11px] font-semibold text-[#172820] leading-snug">
          {currentBeat.label}
        </p>
      </motion.div>

      {/* 4. Bottom-Right: Human Approval Notification */}
      <motion.div
        initial={{ y: 16 }}
        animate={{ y: 0 }}
        transition={{ duration: MOTION_DURATION.section, delay: 0.3, ease: EASE_PREMIUM }}
        className="hidden sm:flex absolute bottom-12 right-0 lg:-right-2 z-20 w-[214px] flex-col gap-2 rounded-2xl border border-[#F0D8A3]/95 glass-panel p-3.5 shadow-[0_18px_42px_-14px_rgba(16,63,51,0.24)]"
      >
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FDF7E8] text-[#9A6910]">
            <UserCheck className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-bold text-[#172820]">Staff review</p>
            <p className="truncate text-[11px] text-[#5C6D64]">Human oversight</p>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-[#E9F5EE] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#087F5B]">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" /> Tracked
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" /> Safe
          </span>
        </div>
      </motion.div>

      {/* Mobile Companion Strip (stacked neatly below mascot, ZERO overlap) */}
      <div className="relative z-20 mt-4 grid w-full grid-cols-1 gap-2 sm:hidden">
        <div className="flex items-center justify-between rounded-xl border border-[#C3E2D0] glass-panel px-3.5 py-2.5 shadow-xs">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-[#103F33]">
            <Bot className="h-4 w-4 text-[#087F5B]" />
            {currentBeat.label}
          </span>
          <span className="font-mono text-[10px] font-bold text-[#087F5B]">{currentBeat.pct}%</span>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#DFE7E1] bg-white/85 px-3.5 py-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#172820]">
            <MessageCircle className="h-3.5 w-3.5 text-[#087F5B]" />
            WhatsApp · Demo Mode
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-[#9A6910]">
            <UserCheck className="h-3.5 w-3.5" /> Approval Gate
          </span>
        </div>
      </div>

      {/* Role clarity note */}
      <p className="relative z-20 mt-3 text-center text-[11px] font-medium text-[#5C6D64] font-secondary">
        JeevanSetu Care Companion · Operational coordination assistant (not a licensed physician)
      </p>
    </div>
  );
}
