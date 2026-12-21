"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { EASE_PREMIUM, useElementVisible } from "@/components/motion/MotionPrimitives";
import type { MascotState } from "@/components/landing/useNarrativeController";

type PoseKey = "idle" | "blink" | "welcome" | "writing" | "thinking" | "focused";

const POSE_SRC: Record<PoseKey, string> = {
  idle: "/images/mascot/idle.png",
  blink: "/images/mascot/blink.png",
  welcome: "/images/mascot/welcome.png",
  writing: "/images/mascot/writing.png",
  thinking: "/images/mascot/thinking.png",
  focused: "/images/mascot/focused.png",
};

const STATE_META: Record<
  MascotState,
  { haloColor: string; label: string; basePose: PoseKey }
> = {
  idle: { haloColor: "rgba(25, 167, 122, 0.22)", label: "Standing by", basePose: "idle" },
  welcome: { haloColor: "rgba(25, 167, 122, 0.30)", label: "Saying hello", basePose: "welcome" },
  attentive: { haloColor: "rgba(232, 182, 94, 0.26)", label: "Listening closely", basePose: "thinking" },
  reviewing: { haloColor: "rgba(59, 130, 182, 0.24)", label: "Taking notes", basePose: "writing" },
  acknowledging: { haloColor: "rgba(232, 182, 94, 0.22)", label: "Noted for care team", basePose: "idle" },
  celebrating: { haloColor: "rgba(25, 167, 122, 0.36)", label: "Visit confirmed", basePose: "welcome" },
  focused: { haloColor: "rgba(228, 119, 103, 0.24)", label: "Calm & alert", basePose: "focused" },
  farewell: { haloColor: "rgba(25, 167, 122, 0.28)", label: "Here to help", basePose: "welcome" },
};

let preloaded = false;
function preloadPoses() {
  if (preloaded || typeof window === "undefined") return;
  preloaded = true;
  Object.values(POSE_SRC).forEach((src) => {
    const img = new window.Image();
    img.src = src;
  });
}

/**
 * Genuine Multi-Pose Keyframe Character Controller for the JeevanSetu Care Companion.
 *
 * Uses 6 aligned 720×720 transparent PNG poses edited from the exact same reference
 * character (independent paw wave, tablet writing with stylus, head tilt + chin paw,
 * closed-eyelid blink frame, and calm grounded focused posture).
 *
 * Character remains grounded on its shadow — NO continuous artificial floating.
 */
export function CareCompanionMascot({
  state = "idle",
  sizeClass = "h-[160px] w-auto",
  showShadow = true,
  showHalo = false,
  className = "",
  heroEntrySequence = false,
  oneShotWelcome = false,
}: {
  state?: MascotState;
  sizeClass?: string;
  showShadow?: boolean;
  showHalo?: boolean;
  className?: string;
  /** Runs welcome wave -> writing on tablet -> idle blink sequence on initial hero load */
  heroEntrySequence?: boolean;
  /** Performs one warm welcoming wave then settles smoothly into blinking idle */
  oneShotWelcome?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isVisible = useElementVisible(ref);
  const prefersReducedMotion = useReducedMotion();

  const [overridePose, setOverridePose] = useState<PoseKey | null>(null);
  const [blinking, setBlinking] = useState(false);
  const [glancingUp, setGlancingUp] = useState(false);
  const [entryDone, setEntryDone] = useState(!heroEntrySequence && !oneShotWelcome);

  useEffect(() => {
    preloadPoses();
  }, []);

  // Hero opening choreography: welcome (wave!) -> writing (notes on tablet!) -> idle (blinking!)
  useEffect(() => {
    if (!heroEntrySequence || prefersReducedMotion) {
      if (heroEntrySequence) setEntryDone(true);
      return;
    }
    setEntryDone(false);
    setOverridePose("welcome");
    const t1 = window.setTimeout(() => setOverridePose("writing"), 1900);
    const t2 = window.setTimeout(() => {
      setOverridePose(null);
      setEntryDone(true);
    }, 4200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [heroEntrySequence, prefersReducedMotion]);

  // One-shot warm welcome (e.g. sign-in page — never distracts while typing!)
  useEffect(() => {
    if (!oneShotWelcome || heroEntrySequence || prefersReducedMotion) {
      if (oneShotWelcome) setEntryDone(true);
      return;
    }
    setEntryDone(false);
    setOverridePose("welcome");
    const t = window.setTimeout(() => {
      setOverridePose(null);
      setEntryDone(true);
    }, 2400);
    return () => window.clearTimeout(t);
  }, [oneShotWelcome, heroEntrySequence, prefersReducedMotion]);

  const effectiveMeta = STATE_META[state];
  const basePose: PoseKey = overridePose ?? effectiveMeta.basePose;

  // Natural eye blinking ONLY while in resting idle / acknowledging / focused states
  useEffect(() => {
    if (!isVisible || prefersReducedMotion) return;
    if (basePose !== "idle" && basePose !== "focused") {
      setBlinking(false);
      return;
    }
    let active = true;
    let blinkTimeout: number;
    let closeTimeout: number;

    const scheduleBlink = () => {
      const wait = 3200 + Math.random() * 2600;
      blinkTimeout = window.setTimeout(() => {
        if (!active) return;
        setBlinking(true);
        closeTimeout = window.setTimeout(() => {
          if (!active) return;
          setBlinking(false);
          scheduleBlink();
        }, 150);
      }, wait);
    };
    scheduleBlink();
    return () => {
      active = false;
      window.clearTimeout(blinkTimeout);
      window.clearTimeout(closeTimeout);
    };
  }, [basePose, isVisible, prefersReducedMotion]);

  // While actively writing notes, occasionally glance up at the visitor then return to tablet
  useEffect(() => {
    if (!isVisible || prefersReducedMotion || basePose !== "writing" || !entryDone) {
      setGlancingUp(false);
      return;
    }
    const id = window.setInterval(() => {
      setGlancingUp(true);
      window.setTimeout(() => setGlancingUp(false), 950);
    }, 4200);
    return () => window.clearInterval(id);
  }, [basePose, isVisible, prefersReducedMotion, entryDone]);

  const displayPose: PoseKey =
    blinking && basePose === "idle"
      ? "blink"
      : glancingUp && basePose === "writing"
      ? "idle"
      : basePose;

  const isBlinkFrame = displayPose === "blink";

  return (
    <div ref={ref} className={`relative inline-flex flex-col items-center ${className}`}>
      {showHalo && (
        <motion.div
          aria-hidden="true"
          animate={{ backgroundColor: effectiveMeta.haloColor }}
          transition={{ duration: 0.4, ease: EASE_PREMIUM }}
          className="pointer-events-none absolute inset-0 scale-105 rounded-full blur-2xl"
        />
      )}

      {/* Grounded stacked pose layers (identical 720×720 frame -> zero ghosting & zero shift!) */}
      <div className={`relative z-10 aspect-square ${sizeClass}`}>
        {(Object.keys(POSE_SRC) as PoseKey[]).map((key) => {
          const visible = key === displayPose;
          return (
            <img
              key={key}
              src={POSE_SRC[key]}
              alt={
                key === "idle"
                  ? "JeevanSetu Care Companion — plush teddy bear in white medical coat and emerald scrubs holding a digital tablet"
                  : ""
              }
              aria-hidden={key !== "idle"}
              draggable={false}
              style={{
                opacity: visible ? 1 : 0,
                transition: isBlinkFrame || key === "blink" ? "none" : "opacity 90ms ease-out",
              }}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none"
            />
          );
        })}
      </div>

      {/* Realistic Grounded Contact Shadow (character stands firmly — NO fake floating) */}
      {showShadow && (
        <div
          aria-hidden="true"
          className="pointer-events-none -mt-5 h-5 w-[60%] rounded-[100%] bg-[#103F33]/25 blur-lg"
        />
      )}
    </div>
  );
}

export function getMascotStateLabel(state: MascotState): string {
  return STATE_META[state].label;
}
