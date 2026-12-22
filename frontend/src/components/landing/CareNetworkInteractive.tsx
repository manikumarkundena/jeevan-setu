"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  HeartHandshake,
  MessageCircle,
  ShieldAlert,
  User,
} from "lucide-react";
import { EASE_PREMIUM } from "@/components/motion/MotionPrimitives";

interface EcoNode {
  id: string;
  label: string;
  shortSub: string;
  x: number;
  y: number;
  color: string;
  softBg: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  highlight: string;
}

const CENTER = { x: 380, y: 260 };

const ECO_NODES: EcoNode[] = [
  {
    id: "patient",
    label: "Patient",
    shortSub: "Replies in comfort",
    x: 132,
    y: 112,
    color: "#087F5B",
    softBg: "#E9F5EE",
    icon: User,
    summary:
      "Patients stay connected from home, share real obstacles in their own words, and receive clear confirmations without downloading an app.",
    highlight: "Simple, multilingual recovery support",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    shortSub: "Familiar channel",
    x: 628,
    y: 112,
    color: "#0F8A64",
    softBg: "#E9F5EE",
    icon: MessageCircle,
    summary:
      "Outreach meets patients on the messaging app they already trust and check every day.",
    highlight: "No passwords or portals required",
  },
  {
    id: "hospital",
    label: "Hospital",
    shortSub: "Care plans & visits",
    x: 88,
    y: 265,
    color: "#103F33",
    softBg: "#E9F5EE",
    icon: Building2,
    summary:
      "Connects discharge plans and pending follow-ups so your team always knows who still needs attention.",
    highlight: "Continuous visibility after discharge",
  },
  {
    id: "appointments",
    label: "Appointments",
    shortSub: "Flexible scheduling",
    x: 672,
    y: 265,
    color: "#1D4E75",
    softBg: "#EAF2F8",
    icon: CalendarCheck,
    summary:
      "Finds convenient follow-up options when timing conflicts happen and keeps reservations aligned with hospital rules.",
    highlight: "Fewer missed visits & phone tag",
  },
  {
    id: "coordinator",
    label: "Care team",
    shortSub: "Human guidance",
    x: 185,
    y: 422,
    color: "#9A6910",
    softBg: "#FDF7E8",
    icon: HeartHandshake,
    summary:
      "Coordinators review approvals, support patients facing cost concerns, and always stay in full control.",
    highlight: "Staff approve sensitive changes",
  },
  {
    id: "clinical",
    label: "Coordinated outcome",
    shortSub: "Urgent care & closure",
    x: 575,
    y: 422,
    color: "#C44836",
    softBg: "#FDF0ED",
    icon: ShieldAlert,
    summary:
      "If concerning symptoms come up, clear safety guidance is sent right away and on-call clinicians are alerted immediately.",
    highlight: "Clinical decisions always stay human",
  },
];

function curve(n: EcoNode) {
  const mx = (CENTER.x + n.x) / 2;
  const my = (CENTER.y + n.y) / 2;
  const bendY = n.y < CENTER.y ? -22 : n.y > CENTER.y ? 22 : -16;
  return `M ${CENTER.x} ${CENTER.y} Q ${mx} ${my + bendY} ${n.x} ${n.y}`;
}

export function CareNetworkInteractive({
  syncedNodeId,
}: {
  syncedNodeId?: string;
} = {}) {
  const [selectedId, setSelectedId] = useState<string>(syncedNodeId || "patient");

  React.useEffect(() => {
    if (syncedNodeId) {
      setSelectedId(syncedNodeId);
    }
  }, [syncedNodeId]);

  const active = ECO_NODES.find((n) => n.id === selectedId) || ECO_NODES[0];
  const ActiveIcon = active.icon;

  return (
    <div className="space-y-10">
      <div className="max-w-2xl">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#087F5B]">
          One connected ecosystem
        </p>
        <h2 className="type-section mt-3 text-[#103F33]">
          Connecting patients, conversations and care teams.
        </h2>
        <p className="type-body-lg mt-3 text-[#43564D]">
          Tap any part of the circle to see how JeevanSetu keeps everyone aligned from discharge
          through recovery.
        </p>
      </div>

      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Larger Open Care Ecosystem */}
        <div className="relative min-w-0 lg:col-span-8">
          <div className="relative mx-auto aspect-[760/510] w-full max-w-[820px]">
            <svg
              viewBox="0 0 760 510"
              className="h-full w-full overflow-visible"
              role="img"
              aria-label="JeevanSetu care ecosystem connecting patients, WhatsApp, hospital, appointments, care team, and coordinated outcomes"
            >
              <defs>
                <radialGradient id="ecoGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#19A77A" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#087F5B" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="ecoCore" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#087F5B" />
                  <stop offset="100%" stopColor="#103F33" />
                </linearGradient>
                <marker
                  id="ecoArrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#087F5B" opacity="0.8" />
                </marker>
              </defs>

              <circle
                cx={CENTER.x}
                cy={CENTER.y}
                r="205"
                fill="none"
                stroke="#103F33"
                strokeOpacity="0.09"
                strokeDasharray="4 8"
              />
              <circle cx={CENTER.x} cy={CENTER.y} r="102" fill="url(#ecoGlow)" className="animate-orbit-pulse" />

              {ECO_NODES.map((node, idx) => {
                const pathId = `simple-eco-${node.id}`;
                const d = curve(node);
                const isSelected = node.id === selectedId;
                return (
                  <g key={node.id}>
                    <path
                      id={pathId}
                      d={d}
                      fill="none"
                      stroke={isSelected ? node.color : "#C2D4C8"}
                      strokeWidth={isSelected ? 3.2 : 1.75}
                      markerMid={isSelected ? "url(#ecoArrow)" : undefined}
                      className={isSelected ? "animate-dash-flow" : ""}
                    />
                    <circle
                      r={isSelected ? "5.5" : "3.2"}
                      fill={isSelected ? node.color : "#19A77A"}
                      opacity={isSelected ? 1 : 0.6}
                    >
                      <animateMotion
                        dur={isSelected ? "2s" : `${4.5 + idx * 0.4}s`}
                        repeatCount="indefinite"
                        keyPoints={idx % 2 === 0 ? "0;1" : "1;0"}
                        keyTimes="0;1"
                      >
                        <mpath href={`#${pathId}`} />
                      </animateMotion>
                    </circle>
                  </g>
                );
              })}

              {/* Center Hub */}
              <g transform={`translate(${CENTER.x}, ${CENTER.y})`}>
                <circle r="54" fill="#FFFFFF" stroke="#BFE0CE" strokeWidth="1.5" />
                <circle r="44" fill="url(#ecoCore)" />
                <path
                  d="M-19 2h7l4-11 6.5 18 5-10.5 3.5 3.5H19"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="16" cy="-12" r="3.4" fill="#E8B65E" />
                <text y="74" textAnchor="middle" className="fill-[#103F33] text-[13px] font-bold">
                  Care Companion
                </text>
              </g>
            </svg>

            {ECO_NODES.map((node) => {
              const Icon = node.icon;
              const isSelected = node.id === selectedId;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  style={{
                    left: `${(node.x / 760) * 100}%`,
                    top: `${(node.y / 510) * 100}%`,
                    transform: "translate(-50%, -50%)",
                    borderColor: isSelected ? node.color : "#D6E2DA",
                  }}
                  aria-pressed={isSelected}
                  className={`absolute z-10 flex items-center gap-2.5 rounded-2xl border-2 bg-white px-3 py-2 sm:px-4 sm:py-2.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "scale-[1.06] shadow-[0_16px_32px_-10px_rgba(16,63,51,0.22)]"
                      : "shadow-xs hover:scale-[1.03]"
                  }`}
                >
                  <div
                    style={{
                      backgroundColor: isSelected ? node.color : node.softBg,
                      color: isSelected ? "#FFFFFF" : node.color,
                    }}
                    className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl transition-colors"
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="hidden md:block">
                    <p className="whitespace-nowrap text-[13.5px] font-bold text-[#172820]">
                      {node.label}
                    </p>
                    <p className="whitespace-nowrap text-[11.5px] text-[#5C6D64]">{node.shortSub}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-2 md:hidden">
            {ECO_NODES.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setSelectedId(n.id)}
                style={
                  selectedId === n.id
                    ? { backgroundColor: n.color, color: "#FFFFFF", borderColor: n.color }
                    : undefined
                }
                className="rounded-lg border border-[#D8E1DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#172820] cursor-pointer"
              >
                {n.label}
              </button>
            ))}
          </div>
        </div>

        {/* Calm Focused Detail — always visible, never fades to blank */}
        <div className="lg:col-span-4 lg:border-l lg:border-[#C9DBD0] lg:pl-9">
          <motion.div
            key={active.id}
            initial={{ y: 6, opacity: 1 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.24, ease: EASE_PREMIUM }}
            className="space-y-4"
          >
            <div
              style={{ backgroundColor: active.color }}
              className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
            >
              <ActiveIcon className="h-6 w-6" />
            </div>
            <h3 className="type-sub text-[#103F33]">{active.label}</h3>
            <p className="type-body-lg text-[#43564D]">{active.summary}</p>
            <p className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#087F5B]">
              <CheckCircle2 className="h-4 w-4" />
              {active.highlight}
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
