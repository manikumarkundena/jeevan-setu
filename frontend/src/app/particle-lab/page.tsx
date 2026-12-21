"use client";

import React, { useCallback, useState } from "react";
import {
  RiggedParticleMascot,
  type RigAnimation,
} from "@/components/particles/RiggedParticleMascot";

/**
 * Isolated LBS Skeletal Particle Rig Test Route (`/particle-lab`).
 * ZERO background decorative particles, ZERO solid image overlay.
 * Verifies the 3 priority animations strictly: idle breathing, independent paw wave, gentle head nod.
 */
export default function ParticleLabPage() {
  const [anim, setAnim] = useState<RigAnimation>("idle");
  const [stats, setStats] = useState<{ count: number; fps: number }>({ count: 0, fps: 0 });

  const handleStats = useCallback((s: { count: number; fps: number }) => {
    setStats(s);
  }, []);

  return (
    <main className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center p-6 gap-5">
      <div className="text-center space-y-1">
        <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#087F5B]">
          Isolated Skeletal Particle Rig · Single Canonical Source · No Image Overlay
        </p>
        <p className="text-xs font-mono text-[#4F6158]">
          {stats.count.toLocaleString()} persistent particles · {stats.fps || "--"} FPS · mode:{" "}
          <strong>{anim}</strong> · blinking disabled (no eyelid geometry)
        </p>
      </div>

      <div className="flex items-center justify-center">
        <RiggedParticleMascot
          animation={anim}
          desktopCount={24000}
          onStats={handleStats}
          className="h-[580px] w-[580px]"
        />
      </div>

      <div className="flex flex-wrap gap-2.5 justify-center">
        {(
          [
            { id: "idle", label: "1. Natural Idle Breathing" },
            { id: "wave", label: "2. Independent Paw Wave" },
            { id: "nod", label: "3. Gentle Head Nod" },
          ] as Array<{ id: RigAnimation; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setAnim(item.id)}
            className={`rounded-xl border px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              anim === item.id
                ? "bg-[#087F5B] text-white border-[#087F5B] shadow-sm"
                : "bg-white text-[#103F33] border-[#CBDAD1] hover:bg-[#E9F5EE]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </main>
  );
}
