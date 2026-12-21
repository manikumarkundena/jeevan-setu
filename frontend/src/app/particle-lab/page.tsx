"use client";

import React, { useState } from "react";
import {
  LivingParticleMascot,
  type ParticleBehavior,
} from "@/components/particles/LivingParticleMascot";
import type { MorphShape } from "@/components/particles/particleShapes";

/**
 * Isolated Pure-Particle Mascot Verification Canvas.
 * ZERO background particles, ZERO solid image overlay, ZERO decorative effects.
 */
export default function ParticleLabPage() {
  const [behavior, setBehavior] = useState<ParticleBehavior>("idle");
  const [shape, setShape] = useState<MorphShape>("teddy");
  const [count, setCount] = useState<number>(0);

  return (
    <main className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center p-6 gap-4">
      <p className="text-xs font-bold uppercase tracking-widest text-[#087F5B]">
        Isolated Pure Particle Verification · {count.toLocaleString()} Individual GPU Particles · No Image Overlay
      </p>

      <div className="flex items-center justify-center">
        <LivingParticleMascot
          shape={shape}
          behavior={behavior}
          desktopCount={24000}
          onReady={setCount}
          className="h-[620px] w-[620px]"
        />
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        {(["idle", "welcome", "attentive", "writing", "nod", "celebrate", "focused"] as ParticleBehavior[]).map(
          (b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setShape("teddy");
                setBehavior(b);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                behavior === b && shape === "teddy"
                  ? "bg-[#087F5B] text-white border-[#087F5B]"
                  : "bg-white text-[#103F33] border-[#CBDAD1]"
              }`}
            >
              {b}
            </button>
          )
        )}
        {(["heart", "ecg", "chat", "calendar", "network", "check"] as MorphShape[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setShape(s)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
              shape === s
                ? "bg-[#103F33] text-white border-[#103F33]"
                : "bg-white text-[#103F33] border-[#CBDAD1]"
            }`}
          >
            {s}
          </button>
        ))}
      </div>
    </main>
  );
}
