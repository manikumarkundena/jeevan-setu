"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useReducedMotion } from "framer-motion";
import { useElementVisible } from "@/components/motion/MotionPrimitives";

export type RigAnimation = "idle" | "wave" | "nod";

/**
 * Hierarchical 2D/2.5D Linear Blend Skinning (LBS) Skeletal Particle Rig.
 *
 * Uses ONE canonical transparent mascot PNG (`/images/mascot/idle.png`) strictly
 * as an offscreen RGBA sampling source. Every particle keeps its EXACT persistent
 * identity, rest position, and natural RGB colour forever — ZERO pose re-sampling,
 * ZERO random redistribution, ZERO scanline tearing, and ZERO corrupted eye blinking.
 *
 * Bones (parent -> child):
 *   root (hips/feet anchor)
 *    └─ torso (breathing)
 *        ├─ head (nod + gentle tilt; eyes, ears, spectacles rigidly locked w=1.0)
 *        ├─ rightArm -> rightForearm (independent paw wave, smoothstep shoulder blend)
 *        └─ leftArm + tablet (rigidly coupled so tablet stays locked to supporting paw)
 */

interface RigCloud {
  count: number;
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  // Smooth continuous bone weights [0..1] (no hard boolean tear seams!)
  wTorso: Float32Array;
  wHead: Float32Array;
  wRightArm: Float32Array;
  wLeftArmTablet: Float32Array;
  wLegs: Float32Array;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

async function sampleCanonicalRigCloud(
  imageSrc: string,
  targetCount: number
): Promise<RigCloud> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = imageSrc;
  });

  const res = targetCount >= 22000 ? 300 : 220;
  const canvas = document.createElement("canvas");
  canvas.width = res;
  canvas.height = res;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas context unavailable");

  ctx.clearRect(0, 0, res, res);
  ctx.drawImage(img, 0, 0, res, res);
  const { data } = ctx.getImageData(0, 0, res, res);

  // Luminance gradient map to keep crisp density on spectacles, pupils, coat lapels & tablet
  const lum = new Float32Array(res * res);
  for (let i = 0; i < res * res; i++) {
    const o = i * 4;
    lum[i] = (0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]) / 255;
  }

  interface Sample {
    x: number;
    y: number;
    z: number;
    r: number;
    g: number;
    b: number;
    size: number;
    weight: number;
    u: number;
    v: number;
  }

  const rand = mulberry32(424242);
  const pool: Sample[] = [];

  for (let py = 1; py < res - 1; py++) {
    const v = py / res;
    for (let px = 1; px < res - 1; px++) {
      const u = px / res;
      const idx = py * res + px;
      const o = idx * 4;
      if (data[o + 3] < 160) continue;

      const r = data[o] / 255;
      const g = data[o + 1] / 255;
      const b = data[o + 2] / 255;

      const gx = Math.abs(lum[idx + 1] - lum[idx - 1]);
      const gy = Math.abs(lum[idx + res] - lum[idx - res]);
      const edge = Math.min(1, (gx + gy) * 3.5);

      const inFace = u >= 0.30 && u <= 0.72 && v >= 0.08 && v <= 0.42;
      const inEyes = u >= 0.38 && u <= 0.66 && v >= 0.20 && v <= 0.31;
      const inMuzzle = u >= 0.44 && u <= 0.64 && v >= 0.28 && v <= 0.40;
      const inTablet = u >= 0.50 && u <= 0.82 && v >= 0.41 && v <= 0.65;

      let imp = 0.85 + edge * 2.1;
      if (inFace) imp += 1.6;
      if (inEyes) imp += 3.0;
      if (inMuzzle) imp += 1.8;
      if (inTablet) imp += 1.3;

      const wx = (u - 0.5) * 2.0 + (rand() - 0.5) * (0.9 / res);
      const wy = -(v - 0.5) * 2.0 + (rand() - 0.5) * (0.9 / res);
      const wz =
        (1 - Math.min(1, Math.hypot(wx, wy)) * 0.68) * 0.12 +
        (inFace ? 0.04 : 0) +
        edge * 0.015;

      const sz = inEyes
        ? 2.6 + rand() * 0.5
        : inFace
        ? 2.9 + rand() * 0.6
        : edge > 0.35
        ? 3.1 + rand() * 0.7
        : 3.4 + rand() * 0.8;

      pool.push({ x: wx, y: wy, z: wz, r, g, b, size: sz, weight: imp, u, v });
    }
  }

  // Importance-weighted selection without replacement (stable deterministic seed!)
  const ranked = pool.map((s) => ({ s, k: Math.pow(rand(), 1 / Math.max(0.1, s.weight)) }));
  ranked.sort((a, b) => b.k - a.k);
  const chosen = ranked.slice(0, Math.min(targetCount, ranked.length)).map((x) => x.s);

  const count = chosen.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const wTorso = new Float32Array(count);
  const wHead = new Float32Array(count);
  const wRightArm = new Float32Array(count);
  const wLeftArmTablet = new Float32Array(count);
  const wLegs = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const p = chosen[i];
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;

    colors[i * 3] = p.r;
    colors[i * 3 + 1] = p.g;
    colors[i * 3 + 2] = p.b;
    sizes[i] = p.size;

    // --- Smooth C1 Skeletal Bone Weights (NO boolean tear seams!) ---
    // Head & spectacles & ears (v <= 0.39 fully rigid head, feathered smoothly 0.39..0.44 neck)
    const wh = 1.0 - smoothstep(0.385, 0.44, p.v);

    // Legs anchored solidly near paws (v >= 0.78 fixed on ground)
    const wl = smoothstep(0.68, 0.80, p.v);

    // Right arm (viewer's left side of image, u < 0.40, below head & above hip)
    // Smooth feather across shoulder x = [-0.28 .. -0.14] so coat never tears!
    const wRightX = 1.0 - smoothstep(0.32, 0.42, p.u);
    const wRightY = smoothstep(0.39, 0.46, p.v) * (1.0 - smoothstep(0.64, 0.72, p.v));
    const wra = wRightX * wRightY * (1.0 - wh);

    // Left arm + tablet rigidly coupled together (viewer's right side u > 0.48, v 0.38..0.67)
    const wLeftX = smoothstep(0.46, 0.54, p.u);
    const wLeftY = smoothstep(0.38, 0.44, p.v) * (1.0 - smoothstep(0.63, 0.70, p.v));
    const wla = wLeftX * wLeftY * (1.0 - wh);

    // Torso gets the smooth remaining share so weights always sum cleanly to 1.0
    const rawSum = wh + wl + wra + wla;
    const wt = Math.max(0, 1.0 - rawSum);
    const norm = rawSum + wt;

    wHead[i] = wh / norm;
    wLegs[i] = wl / norm;
    wRightArm[i] = wra / norm;
    wLeftArmTablet[i] = wla / norm;
    wTorso[i] = wt / norm;
  }

  return { count, positions, colors, sizes, wTorso, wHead, wRightArm, wLeftArmTablet, wLegs };
}

const VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aWTorso;
  attribute float aWHead;
  attribute float aWRightArm;
  attribute float aWLeftArmTablet;
  attribute float aWLegs;

  uniform float uBreath;     // smooth chest/torso breathing [-1..1]
  uniform float uHeadPitch;  // nod vertical shift (rigid head!)
  uniform float uHeadRoll;   // gentle tilt radians around neck pivot
  uniform float uRightWave;  // radians around right shoulder pivot (independent paw wave!)
  uniform float uLeftHold;   // gentle counter-balance for left arm + tablet
  uniform float uPixelRatio;

  varying vec3 vColor;

  vec2 rot2(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  }

  void main() {
    vec2 p = position.xy;
    float z = position.z;

    // 1. Torso bone (subtle breathing; grounded root at hips)
    vec2 torsoP = p;
    torsoP.y += uBreath * 0.011;
    torsoP.x *= 1.0 + uBreath * 0.005;

    // 2. Head bone (child of torso! Rigidly carries eyes, ears, nose, mouth & spectacles)
    vec2 neckPivot = vec2(0.03, 0.21);
    vec2 headLocal = rot2(p - neckPivot, uHeadRoll) + neckPivot;
    headLocal.y += uHeadPitch * 0.026 + uBreath * 0.014;
    // Slight perspective scale cue during nod (never tears eyes!)
    headLocal.x *= 1.0 - max(0.0, -uHeadPitch) * 0.006;

    // 3. Right arm bone (child of torso — pivots smoothly around right shoulder)
    vec2 rShoulder = vec2(-0.24, 0.09);
    vec2 rArmLocal = rot2(p - rShoulder, uRightWave) + rShoulder;
    rArmLocal.y += uBreath * 0.010;

    // 4. Left arm + tablet bone (rigidly keeps tablet locked to supporting paw!)
    vec2 lShoulder = vec2(0.18, 0.07);
    vec2 lArmLocal = rot2(p - lShoulder, uLeftHold) + lShoulder;
    lArmLocal.y += uBreath * 0.010;

    // 5. Legs bone (planted solidly on ground — zero skating or floating!)
    vec2 legsLocal = p;

    // Linear Blend Skinning (LBS) weighted sum — guaranteed continuous, zero horizontal tears!
    vec2 finalXY =
      torsoP * aWTorso +
      headLocal * aWHead +
      rArmLocal * aWRightArm +
      lArmLocal * aWLeftArmTablet +
      legsLocal * aWLegs;

    vec4 mvPos = modelViewMatrix * vec4(finalXY, z, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aSize * uPixelRatio * (1.0 / max(0.7, -mvPos.z * 0.42));
    vColor = aColor;
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vColor;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    // Crisp solid circular point-cloud dot with smooth anti-aliased edge
    float alpha = 1.0 - smoothstep(0.32, 0.5, d);
    gl_FragColor = vec4(vColor, alpha);
  }
`;

export function RiggedParticleMascot({
  animation = "idle",
  mascotSrc = "/images/mascot/idle.png",
  desktopCount = 24000,
  className = "h-[560px] w-[560px]",
  onStats,
}: {
  animation?: RigAnimation;
  mascotSrc?: string;
  desktopCount?: number;
  className?: string;
  onStats?: (stats: { count: number; fps: number }) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isVisible = useElementVisible(wrapRef);
  const prefersReducedMotion = useReducedMotion();

  const animRef = useRef<RigAnimation>(animation);
  const visRef = useRef<boolean>(isVisible);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    animRef.current = animation;
  }, [animation]);

  useEffect(() => {
    visRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geo: THREE.BufferGeometry | null = null;
    let mat: THREE.ShaderMaterial | null = null;

    const vw = window.innerWidth;
    const countTarget = vw >= 1024 ? desktopCount : Math.round(desktopCount * 0.58);

    let cleanupResize: (() => void) | undefined;

    sampleCanonicalRigCloud(mascotSrc, countTarget)
      .then((cloud) => {
        if (disposed) return;

        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(dpr);
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 20);
        camera.position.z = 2.6;

        geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
        geo.setAttribute("aColor", new THREE.BufferAttribute(cloud.colors, 3));
        geo.setAttribute("aSize", new THREE.BufferAttribute(cloud.sizes, 1));
        geo.setAttribute("aWTorso", new THREE.BufferAttribute(cloud.wTorso, 1));
        geo.setAttribute("aWHead", new THREE.BufferAttribute(cloud.wHead, 1));
        geo.setAttribute("aWRightArm", new THREE.BufferAttribute(cloud.wRightArm, 1));
        geo.setAttribute("aWLeftArmTablet", new THREE.BufferAttribute(cloud.wLeftArmTablet, 1));
        geo.setAttribute("aWLegs", new THREE.BufferAttribute(cloud.wLegs, 1));

        mat = new THREE.ShaderMaterial({
          vertexShader: VERT,
          fragmentShader: FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uBreath: { value: 0 },
            uHeadPitch: { value: 0 },
            uHeadRoll: { value: 0 },
            uRightWave: { value: 0 },
            uLeftHold: { value: 0 },
            uPixelRatio: { value: dpr },
          },
        });

        scene.add(new THREE.Points(geo, mat));

        const resize = () => {
          if (!renderer || !wrap) return;
          const r = wrap.getBoundingClientRect();
          const w = Math.max(100, Math.round(r.width));
          const h = Math.max(100, Math.round(r.height));
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(wrap);
        cleanupResize = () => ro.disconnect();

        const t0 = performance.now();
        let fpsFrames = 0;
        let fpsLast = t0;

        // Smooth joint state (continuous interpolation — zero popping!)
        let jRoll = 0;
        let jPitch = 0;
        let jRWave = 0;
        let jLHold = 0;

        const renderLoop = (now: number) => {
          if (disposed) return;
          rafId = requestAnimationFrame(renderLoop);
          if (!visRef.current || !renderer || !mat) return;

          const t = (now - t0) * 0.001;
          const mode = animRef.current;

          // 1. Natural continuous idle breathing
          const breath = Math.sin(t * 1.85);

          // Target joint angles for the 3 verified animations
          let targetRoll = Math.sin(t * 0.65) * 0.02;
          let targetPitch = 0;
          let targetRWave = Math.sin(t * 1.85) * 0.015;
          let targetLHold = -Math.sin(t * 1.85) * 0.01;

          if (mode === "wave") {
            // Smooth independent paw wave (raises slightly outward and oscillates smoothly)
            targetRWave = -0.18 + Math.sin(t * 4.8) * 0.11;
            targetRoll = 0.035 + Math.sin(t * 2.4) * 0.015;
            targetLHold = 0.02;
          } else if (mode === "nod") {
            // Gentle welcoming head nod (twice smoothly per cycle)
            targetPitch = -Math.abs(Math.sin(t * 3.0)) * 0.72;
            targetRoll = Math.sin(t * 1.5) * 0.02;
          }

          // Critically damped smooth interpolation
          const k = 0.09;
          jRoll += (targetRoll - jRoll) * k;
          jPitch += (targetPitch - jPitch) * k;
          jRWave += (targetRWave - jRWave) * k;
          jLHold += (targetLHold - jLHold) * k;

          mat.uniforms.uBreath.value = breath;
          mat.uniforms.uHeadRoll.value = jRoll;
          mat.uniforms.uHeadPitch.value = jPitch;
          mat.uniforms.uRightWave.value = jRWave;
          mat.uniforms.uLeftHold.value = jLHold;

          renderer.render(scene, camera);

          fpsFrames++;
          if (now - fpsLast >= 600) {
            const fps = Math.round((fpsFrames * 1000) / (now - fpsLast));
            onStats?.({ count: cloud.count, fps });
            fpsFrames = 0;
            fpsLast = now;
          }
        };
        onStats?.({ count: cloud.count, fps: 0 });
        rafId = requestAnimationFrame(renderLoop);
      })
      .catch(() => {
        if (!disposed) setWebglFailed(true);
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      cleanupResize?.();
      geo?.dispose();
      mat?.dispose();
      renderer?.dispose();
    };
  }, [mascotSrc, desktopCount, prefersReducedMotion, onStats]);

  // Accessibility / non-WebGL fallback ONLY
  if (prefersReducedMotion || webglFailed) {
    return (
      <div ref={wrapRef} className={`relative aspect-square select-none ${className}`}>
        <img
          src={mascotSrc}
          alt="JeevanSetu Care Companion — static accessibility fallback"
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      data-rigged-particles="true"
      className={`relative aspect-square select-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`JeevanSetu Care Companion — persistent skeletal particle rig (${animation})`}
        className="h-full w-full block"
      />
    </div>
  );
}
