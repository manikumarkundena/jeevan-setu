"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  CalendarCheck,
  CheckCircle2,
  Heart,
  MessageCircle,
  Network,
  Sparkles,
} from "lucide-react";
import { LivingParticleMascot } from "@/components/particles/LivingParticleMascot";
import type { MorphShape } from "@/components/particles/particleShapes";
import { useElementVisible } from "@/components/motion/MotionPrimitives";

const MORPH_ITEMS: Array<{
  id: MorphShape;
  label: string;
  caption: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "teddy",
    label: "Care Companion",
    caption: "Sampled directly from the JeevanSetu teddy mascot — warm fur, spectacles, coat & tablet.",
    icon: Sparkles,
  },
  {
    id: "heart",
    label: "Empathy",
    caption: "Proactive recovery support centered around every patient at home.",
    icon: Heart,
  },
  {
    id: "ecg",
    label: "Safety Signals",
    caption: "Immediate recognition of concerning symptoms with calm clinical escalation.",
    icon: Activity,
  },
  {
    id: "chat",
    label: "Conversation",
    caption: "Simple WhatsApp outreach in the patient's preferred language.",
    icon: MessageCircle,
  },
  {
    id: "calendar",
    label: "Scheduling",
    caption: "Finding flexible follow-up windows when real life interrupts recovery.",
    icon: CalendarCheck,
  },
  {
    id: "network",
    label: "Connected Care",
    caption: "Keeping patients, conversations, and hospital care teams aligned.",
    icon: Network,
  },
  {
    id: "check",
    label: "Closed Loop",
    caption: "Approved actions confirmed and tracked through to real closure.",
    icon: CheckCircle2,
  },
];

const POSE_OPTIONS = [
  { id: "idle", label: "Resting", src: "/images/mascot/idle.png" },
  { id: "welcome", label: "Wave", src: "/images/mascot/welcome.png" },
  { id: "writing", label: "Take notes", src: "/images/mascot/writing.png" },
  { id: "thinking", label: "Think", src: "/images/mascot/thinking.png" },
  { id: "focused", label: "Calm alert", src: "/images/mascot/focused.png" },
];

export function ParticleMorphShowcase() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const isVisible = useElementVisible(sectionRef);
  const [activeShape, setActiveShape] = useState<MorphShape>("teddy");
  const [activePose, setActivePose] = useState<string>("/images/mascot/idle.png");
  const [autoCycle, setAutoCycle] = useState(true);
  const [particleCount, setParticleCount] = useState<number>(0);

  useEffect(() => {
    if (!autoCycle || !isVisible) return;
    const id = window.setInterval(() => {
      setActiveShape((prev) => {
        const idx = MORPH_ITEMS.findIndex((m) => m.id === prev);
        return MORPH_ITEMS[(idx + 1) % MORPH_ITEMS.length].id;
      });
    }, 3400);
    return () => window.clearInterval(id);
  }, [autoCycle, isVisible]);

  const current = MORPH_ITEMS.find((m) => m.id === activeShape) || MORPH_ITEMS[0];

  return (
    <div ref={sectionRef} className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
      {/* Left: Editorial Copy + Interactive Morph Selector */}
      <div className="min-w-0 lg:col-span-5 space-y-6">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#087F5B]">
            Living Intelligence
          </p>
          <h2 className="type-section mt-3 text-[#103F33]">
            One companion. Every moment of recovery.
          </h2>
          <p className="type-body-lg mt-3 text-[#4F6158]">
            Move your cursor across the particle sculpture or select a moment below to watch the
            same particles reshape from the Care Companion into each stage of post-discharge care.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Living particle formations">
          {MORPH_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeShape;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setAutoCycle(false);
                  setActiveShape(item.id);
                }}
                className={`relative inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition-all cursor-pointer ${
                  active
                    ? "border-[#087F5B] bg-[#087F5B] text-white shadow-sm"
                    : "border-[#D6E2DA] bg-white text-[#354940] hover:bg-[#E9F5EE]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {activeShape === "teddy" && (
          <div className="space-y-2">
            <p className="text-[11.5px] font-bold uppercase tracking-wider text-[#5C6D64]">
              Morph companion pose (same particles travel continuously)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {POSE_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setAutoCycle(false);
                    setActivePose(p.src);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[12px] font-semibold transition-colors cursor-pointer ${
                    activePose === p.src
                      ? "border-[#103F33] bg-[#103F33] text-white"
                      : "border-[#D6E2DA] bg-[#FAF9F5] text-[#354940] hover:bg-[#E9F5EE]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <motion.div
          key={current.id}
          initial={{ opacity: 0.7, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-l-2 border-[#19A77A] pl-4"
        >
          <p className="text-[15px] font-bold text-[#103F33]">{current.label}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-[#4F6158]">{current.caption}</p>
        </motion.div>

        {particleCount > 0 && (
          <p className="text-[12px] font-medium text-[#6D7D74]">
            {particleCount.toLocaleString()} live GPU particles · Natural mascot colours transition
            into JeevanSetu emerald tones
          </p>
        )}
      </div>

      {/* Right: GPU Particle Morph Stage */}
      <div className="flex justify-center lg:col-span-7">
        <div className="relative flex w-full max-w-[540px] items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded-full"
            style={{
              background:
                "radial-gradient(50% 50% at 50% 50%, rgba(25,167,122,0.16) 0%, rgba(233,245,238,0.32) 45%, rgba(250,249,245,0) 76%)",
            }}
          />
          <LivingParticleMascot
            shape={activeShape}
            poseSrc={activeShape === "teddy" ? activePose : undefined}
            desktopCount={24000}
            className="h-[340px] w-[340px] sm:h-[480px] sm:w-[480px]"
            onReady={setParticleCount}
          />
        </div>
      </div>
    </div>
  );
}
