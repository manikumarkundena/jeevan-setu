"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useElementVisible } from "@/components/motion/MotionPrimitives";

export type MascotClipKey =
  | "idle"
  | "welcome"
  | "writing"
  | "thinking"
  | "nod"
  | "celebrate"
  | "focused"
  | "farewell";

const CLIP_BASE = "/images/mascot/videos";
const POSTER_FALLBACK = "/images/mascot/idle.png";

export const MASCOT_CLIP_PATHS: Record<MascotClipKey, { webm: string; hevc?: string; loop: boolean }> = {
  idle: { webm: `${CLIP_BASE}/idle.webm`, hevc: `${CLIP_BASE}/idle.mov`, loop: true },
  welcome: { webm: `${CLIP_BASE}/welcome.webm`, hevc: `${CLIP_BASE}/welcome.mov`, loop: false },
  writing: { webm: `${CLIP_BASE}/writing.webm`, hevc: `${CLIP_BASE}/writing.mov`, loop: true },
  thinking: { webm: `${CLIP_BASE}/thinking.webm`, hevc: `${CLIP_BASE}/thinking.mov`, loop: true },
  nod: { webm: `${CLIP_BASE}/nod.webm`, hevc: `${CLIP_BASE}/nod.mov`, loop: false },
  celebrate: { webm: `${CLIP_BASE}/celebrate.webm`, hevc: `${CLIP_BASE}/celebrate.mov`, loop: false },
  focused: { webm: `${CLIP_BASE}/focused.webm`, hevc: `${CLIP_BASE}/focused.mov`, loop: true },
  farewell: { webm: `${CLIP_BASE}/farewell.webm`, hevc: `${CLIP_BASE}/farewell.mov`, loop: false },
};

/**
 * Reusable Transparent-Video Mascot Playback Engine.
 *
 * Ready for genuine 30 FPS VP9-alpha WebM (+ optional Safari HEVC-alpha MOV) clips
 * placed in `frontend/public/images/mascot/videos/`.
 *
 * Features:
 * - Muted autoplay, playsInline, seamless idle looping.
 * - Single active video decoder (pauses automatically when offscreen).
 * - Preloads upcoming clips without displaying loading flashes or black frames.
 * - One-shot clips return automatically to `idle` via `onEnded`.
 * - Falls back cleanly to a single grounded resting image (`idle.png`) when clips
 *   are missing, unsupported, or `prefers-reduced-motion` is enabled.
 *   (Intentionally does NOT simulate animation via pose slideshows or CSS floating.)
 */
export function MascotVideo({
  clip = "idle",
  preloadClips = [],
  onClipEnded,
  sizeClass = "h-[370px] sm:h-[510px] xl:h-[585px]",
  className = "",
  showShadow = true,
  alt = "JeevanSetu Care Companion — plush teddy bear in white medical coat and emerald scrubs holding a digital tablet",
}: {
  clip?: MascotClipKey;
  preloadClips?: MascotClipKey[];
  onClipEnded?: (finishedClip: MascotClipKey) => void;
  sizeClass?: string;
  className?: string;
  showShadow?: boolean;
  alt?: string;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const isVisible = useElementVisible(wrapperRef);
  const prefersReducedMotion = useReducedMotion();

  const [videoReady, setVideoReady] = useState(false);
  const [videoMissing, setVideoMissing] = useState(false);

  const meta = MASCOT_CLIP_PATHS[clip];

  // Reset readiness check when active clip changes
  useEffect(() => {
    setVideoReady(false);
    setVideoMissing(false);
  }, [clip]);

  // Preload upcoming clip URLs quietly (zero simultaneous active decoders)
  useEffect(() => {
    if (prefersReducedMotion || typeof document === "undefined") return;
    const links: HTMLLinkElement[] = [];
    preloadClips.forEach((key) => {
      const href = MASCOT_CLIP_PATHS[key].webm;
      if (document.querySelector(`link[rel="preload"][href="${href}"]`)) return;
      const link = document.createElement("link");
      link.rel = "preload";
      link.as = "video";
      link.type = "video/webm";
      link.href = href;
      document.head.appendChild(link);
      links.push(link);
    });
    return () => {
      links.forEach((l) => l.remove());
    };
  }, [preloadClips, prefersReducedMotion]);

  // Pause decoding when scrolled offscreen; resume cleanly when back in view
  useEffect(() => {
    const el = videoRef.current;
    if (!el || prefersReducedMotion || videoMissing) return;
    if (isVisible) {
      el.play().catch(() => {
        // Autoplay may be suppressed by browser power-saver; poster remains visible.
      });
    } else {
      el.pause();
    }
  }, [isVisible, prefersReducedMotion, videoMissing, clip]);

  const useFallbackPoster = prefersReducedMotion || videoMissing || !videoReady;

  return (
    <div ref={wrapperRef} className={`relative inline-flex flex-col items-center ${className}`}>
      <div className={`relative z-10 aspect-square ${sizeClass}`}>
        {/* Static grounded fallback remains opaque until video is actually playing — zero black flash */}
        <img
          src={POSTER_FALLBACK}
          alt={alt}
          draggable={false}
          style={{ opacity: useFallbackPoster ? 1 : 0 }}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none transition-opacity duration-150"
        />

        {!prefersReducedMotion && !videoMissing && (
          <video
            key={clip}
            ref={videoRef}
            muted
            playsInline
            autoPlay
            loop={meta.loop}
            preload="auto"
            poster={POSTER_FALLBACK}
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoMissing(true)}
            onEnded={() => {
              if (!meta.loop) onClipEnded?.(clip);
            }}
            style={{ opacity: videoReady ? 1 : 0 }}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain select-none transition-opacity duration-150"
            aria-label={alt}
          >
            {meta.hevc && <source src={meta.hevc} type='video/mp4; codecs="hvc1"' />}
            <source src={meta.webm} type='video/webm; codecs="vp9"' />
          </video>
        )}
      </div>

      {showShadow && (
        <div
          aria-hidden="true"
          className="pointer-events-none -mt-5 h-5 w-[60%] rounded-[100%] bg-[#103F33]/25 blur-lg"
        />
      )}
    </div>
  );
}
