"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { useReducedMotion } from "framer-motion";
import { useElementVisible } from "@/components/motion/MotionPrimitives";

const VERT = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute vec3 aColor;

  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position;

    // Slow, serene orbital drift behind the mascot (never chaotic explosion)
    float speed = 0.22 + aSeed * 0.26;
    pos.x += sin(uTime * speed + aSeed * 19.0) * 0.08;
    pos.y += cos(uTime * (speed * 0.85) + aSeed * 23.0) * 0.09;

    // Gentle cursor deflection for living atmospheric depth
    vec2 diff = pos.xy - uPointer;
    float d = length(diff);
    if (uPointerActive > 0.01 && d < 0.65 && d > 0.001) {
      float f = pow(1.0 - d / 0.65, 2.0);
      pos.xy += normalize(diff) * f * 0.14 * uPointerActive;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aSize * uPixelRatio;

    vColor = aColor;
    vAlpha = 0.28 + 0.36 * (0.5 + 0.5 * sin(uTime * 1.4 + aSeed * 31.0));
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    float soft = 1.0 - smoothstep(0.08, 0.5, d);
    gl_FragColor = vec4(vColor, soft * vAlpha);
  }
`;

/**
 * Subtle interactive GPU ambient particle field rendered strictly BEHIND the
 * crisp, high-resolution Care Companion mascot — delivers living atmospheric
 * depth and pointer responsiveness without degrading facial/coat sharpness.
 */
export function AmbientParticleField({
  darkSurface = false,
  className = "",
  countDesktop = 340,
}: {
  darkSurface?: boolean;
  className?: string;
  countDesktop?: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isVisible = useElementVisible(wrapRef);
  const prefersReducedMotion = useReducedMotion();
  const visibleRef = useRef(isVisible);

  useEffect(() => {
    visibleRef.current = isVisible;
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

    try {
      const vw = window.innerWidth;
      const count = vw >= 1024 ? countDesktop : Math.round(countDesktop * 0.55);

      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
      camera.position.z = 2.8;

      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const seeds = new Float32Array(count);

      const palette = darkSurface
        ? [
            new THREE.Color("#7FE0BE"),
            new THREE.Color("#19A77A"),
            new THREE.Color("#E8B65E"),
            new THREE.Color("#B8F2DB"),
          ]
        : [
            new THREE.Color("#087F5B"),
            new THREE.Color("#19A77A"),
            new THREE.Color("#E8B65E"),
            new THREE.Color("#4DA889"),
          ];

      for (let i = 0; i < count; i++) {
        // Place particles in a natural outer ring halo around the mascot silhouette
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const radius = 0.62 + Math.pow(Math.random(), 0.7) * 1.15;
        positions[i * 3] = Math.cos(angle) * radius * 1.12;
        positions[i * 3 + 1] = Math.sin(angle) * radius * 0.96;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 0.8 - 0.2;

        const c = palette[Math.floor(Math.random() * palette.length)];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;

        sizes[i] = 3.5 + Math.random() * 7.5;
        seeds[i] = Math.random();
      }

      geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
      geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
      geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

      mat = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        blending: darkSurface ? THREE.AdditiveBlending : THREE.NormalBlending,
        uniforms: {
          uTime: { value: 0 },
          uPointer: { value: new THREE.Vector2(99, 99) },
          uPointerActive: { value: 0 },
          uPixelRatio: { value: dpr },
        },
      });

      const points = new THREE.Points(geo, mat);
      scene.add(points);

      const resize = () => {
        if (!renderer || !wrap) return;
        const r = wrap.getBoundingClientRect();
        const w = Math.max(80, Math.round(r.width));
        const h = Math.max(80, Math.round(r.height));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(wrap);

      const pTarget = new THREE.Vector2(99, 99);
      const pSmooth = new THREE.Vector2(99, 99);
      let pActive = 0;

      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        const r = wrap.getBoundingClientRect();
        pTarget.set(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -(((e.clientY - r.top) / r.height) * 2 - 1)
        );
        pActive = 1;
      };
      const onLeave = () => {
        pActive = 0;
      };
      const host = wrap.parentElement ?? wrap;
      host.addEventListener("pointermove", onMove, { passive: true });
      host.addEventListener("pointerleave", onLeave, { passive: true });

      const t0 = performance.now();
      const loop = (now: number) => {
        if (disposed) return;
        rafId = requestAnimationFrame(loop);
        if (!visibleRef.current || !renderer || !mat) return;
        mat.uniforms.uTime.value = (now - t0) * 0.001;
        pSmooth.lerp(pTarget, 0.08);
        mat.uniforms.uPointer.value.copy(pSmooth);
        mat.uniforms.uPointerActive.value +=
          (pActive - mat.uniforms.uPointerActive.value) * 0.08;
        renderer.render(scene, camera);
      };
      rafId = requestAnimationFrame(loop);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        ro.disconnect();
        host.removeEventListener("pointermove", onMove);
        host.removeEventListener("pointerleave", onLeave);
        geo?.dispose();
        mat?.dispose();
        renderer?.dispose();
      };
    } catch {
      return undefined;
    }
  }, [darkSurface, countDesktop, prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <div ref={wrapRef} aria-hidden="true" className={`pointer-events-none ${className}`}>
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
}
