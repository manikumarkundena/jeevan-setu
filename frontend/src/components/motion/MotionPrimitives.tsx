"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useScroll, useSpring } from "framer-motion";

export const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

export const MOTION_DURATION = {
  micro: 0.18,
  component: 0.32,
  section: 0.58,
  cinematic: 0.85,
} as const;

/**
 * Tracks whether a section is visible in the viewport so continuous decorative
 * animations can pause cleanly offscreen for laptop/mobile performance.
 */
export function useElementVisible(ref: React.RefObject<HTMLElement | null>, rootMargin = "120px") {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        setVisible(entries[0]?.isIntersecting ?? true);
      },
      { rootMargin, threshold: 0.01 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, rootMargin]);

  return visible;
}

export function ScrollProgressRail() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#087F5B] via-[#19A77A] to-[#E8B65E]"
      style={{ scaleX }}
    />
  );
}

/**
 * Staggered editorial headline entrance.
 * Starts at opacity: 1 so essential copy is never invisible during SSR,
 * full-page captures, or when reduced motion is active.
 */
export function HeadlineWords({
  lines,
  className = "",
  highlightWords = [],
}: {
  lines: string[];
  className?: string;
  highlightWords?: string[];
}) {
  const highlightSet = new Set(highlightWords.map((w) => w.toLowerCase()));
  let globalIdx = 0;

  return (
    <h1 className={className}>
      {lines.map((line, lineIdx) => (
        <span key={lineIdx} className="block break-words">
          {line.split(" ").map((word, wordIdx) => {
            const clean = word.replace(/[.,!?]/g, "").toLowerCase();
            const isHighlight = highlightSet.has(clean);
            const idx = globalIdx++;
            return (
              <motion.span
                key={`${lineIdx}-${wordIdx}`}
                initial={{ y: 16 }}
                animate={{ y: 0 }}
                transition={{
                  duration: MOTION_DURATION.section,
                  delay: Math.min(idx * 0.04, 0.32),
                  ease: EASE_PREMIUM,
                }}
                className={`inline-block mr-[0.23em] last:mr-0 ${
                  isHighlight
                    ? "bg-gradient-to-r from-[#087F5B] via-[#0E956B] to-[#19A77A] bg-clip-text text-transparent"
                    : ""
                }`}
              >
                {word}
              </motion.span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

/**
 * Safe scroll reveal: uses subtle spatial motion while keeping opacity at 1
 * so tall sections never turn into blank regions.
 */
export function ScrollReveal({
  children,
  className = "",
  delay = 0,
  y = 18,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ y, opacity: 1 }}
      whileInView={{ y: 0, opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: MOTION_DURATION.section, delay, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function MagneticWrap({
  children,
  className = "",
  strength = 0.14,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 22 });
  const springY = useSpring(y, { stiffness: 260, damping: 22 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(Math.max(-4, Math.min(4, dx * strength)));
    y.set(Math.max(-3, Math.min(3, dy * strength)));
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ x: springX, y: springY }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className = "",
  stagger = 0.05,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: "some" }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 1, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: MOTION_DURATION.component, ease: EASE_PREMIUM },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
