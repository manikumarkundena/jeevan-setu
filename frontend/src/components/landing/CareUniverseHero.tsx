"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  FlaskConical,
  MessageSquare,
  Pause,
  Play,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";

interface UniverseNode {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  color: string;
  softBg: string;
  border: string;
  icon: React.ComponentType<{ className?: string }>;
  stepIndex: number;
}

const CENTER = { x: 340, y: 270 };

const NODES: UniverseNode[] = [
  {
    id: "hospital",
    label: "Hospital",
    sub: "Discharge & EHR",
    x: 118,
    y: 122,
    color: "#103F33",
    softBg: "#E9F5EE",
    border: "#BBDCC8",
    icon: Building2,
    stepIndex: 0,
  },
  {
    id: "patient",
    label: "Patient / WhatsApp",
    sub: "Kipps.AI Channel",
    x: 562,
    y: 122,
    color: "#087F5B",
    softBg: "#E9F5EE",
    border: "#B8DEC7",
    icon: MessageSquare,
    stepIndex: 1,
  },
  {
    id: "appointments",
    label: "Appointment System",
    sub: "Verified OPD Slots",
    x: 110,
    y: 392,
    color: "#1D4E75",
    softBg: "#EAF2F8",
    border: "#C3DAEC",
    icon: CalendarClock,
    stepIndex: 2,
  },
  {
    id: "coordinator",
    label: "Care Coordinator",
    sub: "Human Approval",
    x: 566,
    y: 392,
    color: "#8E6113",
    softBg: "#FDF7E8",
    border: "#F0D8A3",
    icon: UserCheck,
    stepIndex: 3,
  },
  {
    id: "diagnostics",
    label: "Diagnostic Centre",
    sub: "Orders & Subsidies",
    x: 340,
    y: 472,
    color: "#19A77A",
    softBg: "#E9F5EE",
    border: "#B8DEC7",
    icon: FlaskConical,
    stepIndex: 4,
  },
];

const SEQUENCE_STEPS = [
  {
    id: "detected",
    activeNode: "hospital",
    tag: "01 · DETECTED",
    title: "Patient follow-up detected",
    detail: "Arjun Deshmukh missed Day-7 Cardiology OPD review post-angioplasty.",
    meta: "Discharge context synced · Synthetic demo",
    accent: "#103F33",
    pillBg: "bg-[#E9F5EE] text-[#103F33] border-[#BBDCC8]",
  },
  {
    id: "conflict",
    activeNode: "patient",
    tag: "02 · BARRIER IDENTIFIED",
    title: "Availability conflict identified",
    detail: "Patient replied on WhatsApp: morning work shift prevented attendance.",
    meta: "Barrier: AVAILABILITY · EN intent verified",
    accent: "#087F5B",
    pillBg: "bg-[#E9F5EE] text-[#087F5B] border-[#B8DEC7]",
  },
  {
    id: "slots",
    activeNode: "appointments",
    tag: "03 · ACTION PLANNED",
    title: "Appointment alternatives retrieved",
    detail: "Fetched 3 verified afternoon slots with Dr. Meera Krishnan (Wing B).",
    meta: "get_available_appointments · 22ms",
    accent: "#1D4E75",
    pillBg: "bg-[#EAF2F8] text-[#1D4E75] border-[#C3DAEC]",
  },
  {
    id: "approval",
    activeNode: "coordinator",
    tag: "04 · HUMAN OVERSIGHT",
    title: "Coordinator approval requested",
    detail: "Reserved Option 1 (Tomorrow 2:00 PM) pending policy sign-off.",
    meta: "Policy Guard: AI cannot bypass approval",
    accent: "#8E6113",
    pillBg: "bg-[#FDF7E8] text-[#8E6113] border-[#F0D8A3]",
  },
  {
    id: "resolved",
    activeNode: "diagnostics",
    tag: "05 · VERIFIED CLOSURE",
    title: "Care gap resolved",
    detail: "Appointment confirmed, WhatsApp receipt sent, audit record persisted.",
    meta: "Status: RESOLVED · Loop closed end-to-end",
    accent: "#087F5B",
    pillBg: "bg-[#E9F5EE] text-[#087F5B] border-[#B8DEC7]",
  },
];

function buildCurvePath(n: UniverseNode): string {
  const mx = (CENTER.x + n.x) / 2;
  const my = (CENTER.y + n.y) / 2;
  const offset = n.x < CENTER.x ? -28 : n.x > CENTER.x ? 28 : 0;
  return `M ${CENTER.x} ${CENTER.y} Q ${mx + offset} ${my - 18} ${n.x} ${n.y}`;
}

export function CareUniverseHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const parallaxX = useSpring(mouseX, { stiffness: 120, damping: 22 });
  const parallaxY = useSpring(mouseY, { stiffness: 120, damping: 22 });

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % SEQUENCE_STEPS.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx * 14);
    mouseY.set(ny * 10);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const current = SEQUENCE_STEPS[activeStep];

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative mx-auto w-full max-w-[740px] select-none"
    >
      {/* Layered Luminous Canvas */}
      <div className="relative overflow-hidden rounded-[28px] border border-[#D4E2D9] bg-gradient-to-br from-white/95 via-[#F4FAF6]/90 to-[#EAF2F8]/80 p-3 sm:p-5 shadow-[0_28px_72px_-24px_rgba(16,63,51,0.22)]">
        {/* Top Control Bar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-2 pb-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C8E1D2] bg-white/90 px-3 py-1 text-[11px] font-bold text-[#103F33] shadow-xs">
            <span className="h-2 w-2 rounded-full bg-[#19A77A]" />
            Care-Resolution Network
            <span className="hidden sm:inline font-normal text-[#5C6D64]">
              · Synthetic Demo Sequence
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E2D9] bg-white/95 px-3 py-1 text-[11px] font-bold text-[#103F33] transition-colors hover:bg-[#E9F5EE] cursor-pointer"
              aria-label={isPlaying ? "Pause sequence" : "Play sequence"}
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {isPlaying ? "Pause" : "Play"}
            </button>
          </div>
        </div>

        {/* SVG Interactive Care Universe */}
        <motion.div
          style={{ x: parallaxX, y: parallaxY }}
          className="relative mx-auto aspect-[680/540] w-full"
        >
          <svg
            viewBox="0 0 680 540"
            className="h-full w-full overflow-visible"
            role="img"
            aria-label="Animated JeevanSetu care-resolution network connecting hospital, patient WhatsApp, appointment system, diagnostic centre, and care coordinator"
          >
            <defs>
              <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#19A77A" stopOpacity="0.32" />
                <stop offset="55%" stopColor="#087F5B" stopOpacity="0.10" />
                <stop offset="100%" stopColor="#087F5B" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="coreFill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#087F5B" />
                <stop offset="100%" stopColor="#103F33" />
              </linearGradient>
              <filter id="particleGlow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="2.8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Ambient Orbital Rings */}
            <circle
              cx={CENTER.x}
              cy={CENTER.y}
              r="188"
              fill="none"
              stroke="#103F33"
              strokeOpacity="0.06"
              strokeWidth="1.2"
              strokeDasharray="4 8"
            />
            <circle
              cx={CENTER.x}
              cy={CENTER.y}
              r="128"
              fill="none"
              stroke="#087F5B"
              strokeOpacity="0.10"
              strokeWidth="1.2"
            />
            <circle cx={CENTER.x} cy={CENTER.y} r="108" fill="url(#coreGlow)" className="animate-orbit-pulse" />
            <circle
              cx={CENTER.x}
              cy={CENTER.y}
              r="76"
              fill="none"
              stroke="#19A77A"
              strokeOpacity="0.28"
              strokeWidth="1.5"
              className="animate-orbit-pulse"
              style={{ animationDelay: "1.1s" }}
            />

            {/* Curved Connection Pathways + Flowing Particles */}
            {NODES.map((node, idx) => {
              const pathId = `conn-${node.id}`;
              const d = buildCurvePath(node);
              const isActive = current.activeNode === node.id;
              const isVisited = node.stepIndex < activeStep;
              return (
                <g key={node.id}>
                  <path
                    id={pathId}
                    d={d}
                    fill="none"
                    stroke={isActive ? node.color : isVisited ? "#19A77A" : "#C9D8CE"}
                    strokeWidth={isActive ? 2.8 : isVisited ? 2 : 1.5}
                    strokeOpacity={isActive ? 0.95 : isVisited ? 0.65 : 0.75}
                    className={isActive ? "animate-dash-flow" : ""}
                  />

                  {/* Subtle ambient flowing particle */}
                  <circle
                    r={isActive ? "4.6" : "2.8"}
                    fill={isActive ? node.color : "#19A77A"}
                    opacity={isActive ? 1 : 0.55}
                    filter={isActive ? "url(#particleGlow)" : undefined}
                  >
                    <animateMotion
                      dur={isActive ? "1.9s" : `${3.8 + idx * 0.55}s`}
                      repeatCount="indefinite"
                      keyPoints={idx % 2 === 0 ? "1;0" : "0;1"}
                      keyTimes="0;1"
                      calcMode="linear"
                    >
                      <mpath href={`#${pathId}`} />
                    </animateMotion>
                  </circle>

                  {/* Active care-task beacon returning to center */}
                  {isActive && (
                    <circle r="6" fill="#E8B65E" filter="url(#particleGlow)">
                      <animateMotion dur="2.4s" repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1">
                        <mpath href={`#${pathId}`} />
                      </animateMotion>
                    </circle>
                  )}
                </g>
              );
            })}

            {/* Central JeevanSetu Agent Node */}
            <g transform={`translate(${CENTER.x}, ${CENTER.y})`}>
              <circle r="54" fill="white" stroke="#C5E3D2" strokeWidth="1.5" />
              <circle r="44" fill="url(#coreFill)" />
              <path
                d="M-19 3h7l4.2-12 6.8 19 5-11 3.4 4H19"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="16" cy="-12" r="3.6" fill="#E8B65E" />
              <text
                y="73"
                textAnchor="middle"
                className="fill-[#103F33] text-[12px] font-bold"
              >
                JeevanSetu Agent
              </text>
              <text
                y="88"
                textAnchor="middle"
                className="fill-[#5C6D64] text-[10px] font-medium"
              >
                Stateful Orchestrator
              </text>
            </g>
          </svg>

          {/* Interactive HTML Node Cards Positioned Over SVG Coordinates */}
          {NODES.map((node) => {
            const Icon = node.icon;
            const isActive = current.activeNode === node.id;
            const isVisited = node.stepIndex < activeStep;
            const leftPct = (node.x / 680) * 100;
            const topPct = (node.y / 540) * 100;

            return (
              <button
                key={node.id}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setActiveStep(node.stepIndex);
                }}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  transform: "translate(-50%, -50%)",
                }}
                className={`absolute z-10 flex items-center gap-2 rounded-2xl border bg-white/95 px-2.5 py-2 sm:px-3.5 sm:py-2.5 text-left transition-all duration-300 cursor-pointer ${
                  isActive
                    ? "scale-[1.06] shadow-[0_14px_30px_-8px_rgba(16,63,51,0.28)] ring-2 ring-[#19A77A]/35"
                    : "shadow-[0_6px_18px_-6px_rgba(16,63,51,0.12)] hover:scale-[1.03]"
                }`}
              >
                <div
                  style={{
                    backgroundColor: isActive ? node.color : node.softBg,
                    color: isActive ? "#FFFFFF" : node.color,
                  }}
                  className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl transition-colors"
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </div>
                <div className="hidden sm:block min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="whitespace-nowrap text-[11.5px] font-bold text-[#172820]">
                      {node.label}
                    </p>
                    {isVisited && (
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-[#19A77A]" />
                    )}
                  </div>
                  <p className="whitespace-nowrap text-[10px] font-medium text-[#5C6D64] font-secondary">
                    {node.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </motion.div>

        {/* Active Step Floating Telemetry Panel */}
        <div className="relative z-20 mt-1 rounded-2xl border border-[#D4E2D9] glass-panel p-4 shadow-[0_10px_30px_-12px_rgba(16,63,51,0.16)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: EASE_PREMIUM }}
                className="min-w-0 flex-1"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${current.pillBg}`}
                  >
                    {current.tag}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C6D64]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#087F5B]" />
                    {current.meta}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#103F33]">{current.title}</p>
                <p className="text-xs text-[#475950] font-secondary">{current.detail}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* 5-Step Interactive Sequence Selector */}
          <div className="mt-3.5 grid grid-cols-5 gap-1.5">
            {SEQUENCE_STEPS.map((st, idx) => {
              const active = idx === activeStep;
              const done = idx < activeStep;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStep(idx);
                  }}
                  aria-label={`Jump to step ${idx + 1}: ${st.title}`}
                  className="group py-1 text-left cursor-pointer"
                >
                  <div
                    className={`h-1.5 w-full rounded-full transition-colors ${
                      active
                        ? "bg-[#087F5B]"
                        : done
                        ? "bg-[#19A77A]/65"
                        : "bg-[#DCE5DF] group-hover:bg-[#BBDCC8]"
                    }`}
                  />
                  <span
                    className={`mt-1 hidden sm:block truncate text-[10px] font-semibold ${
                      active ? "text-[#103F33]" : "text-[#6D7D74]"
                    }`}
                  >
                    {idx + 1}. {st.activeNode}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
