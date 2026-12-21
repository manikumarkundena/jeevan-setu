"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useReducedMotion } from "framer-motion";
import {
  generateMorphTarget,
  type MorphShape,
  type MorphTargetData,
  type ParticleCloudData,
  sampleMascotParticles,
} from "@/components/particles/particleShapes";
import { useElementVisible } from "@/components/motion/MotionPrimitives";

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aTargetPos;
  attribute vec3 aColor;
  attribute vec3 aTargetColor;
  attribute float aSize;
  attribute float aTargetSize;
  attribute float aFaceMask;
  attribute float aSeed;

  uniform float uTime;
  uniform float uFormation;
  uniform float uMorph;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  float easeOutCubic(float t) {
    return 1.0 - pow(1.0 - t, 3.0);
  }

  float easeInOutCubic(float t) {
    return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float delay = aSeed * 0.28;
    float formLocal = clamp((uFormation - delay) / (1.0 - delay), 0.0, 1.0);
    float formEased = easeOutCubic(formLocal);

    // Morph position & colour smoothly with subtle individual wave offset
    float morphLocal = clamp((uMorph - aSeed * 0.14) / 0.86, 0.0, 1.0);
    float morphEased = easeInOutCubic(morphLocal);

    vec3 basePos = mix(position, aTargetPos, morphEased);
    vec3 col = mix(aColor, aTargetColor, morphEased);
    float sz = mix(aSize, aTargetSize, morphEased);

    // Graceful arc while morphing so particles physically travel in space
    float arc = sin(morphEased * 3.14159265);
    basePos.z += arc * (0.28 + (aSeed - 0.5) * 0.38);
    basePos.x += arc * sin(aSeed * 18.0 + uTime) * 0.08;
    basePos.y += arc * cos(aSeed * 14.0 - uTime) * 0.08;

    // Controlled initial constellation -> exact mascot coordinates
    float angle = aSeed * 6.2831853;
    float radius = 0.7 + aSeed * 1.45;
    vec3 startPos = vec3(
      cos(angle) * radius * 1.1,
      sin(angle) * radius * 0.85,
      (aSeed - 0.5) * 1.4
    );
    vec3 pos = mix(startPos, basePos, formEased);

    // Very subtle living micro-drift (never exploding, restrained near face)
    float driftAmp = mix(0.0085, 0.0022, aFaceMask);
    pos.x += sin(uTime * 1.35 + aSeed * 24.0) * driftAmp;
    pos.y += cos(uTime * 1.15 + aSeed * 19.0) * driftAmp;

    // Localized damped cursor repulsion (extra gentle around eyes & spectacles)
    vec2 diff = pos.xy - uPointer;
    float dist = length(diff);
    float interactRadius = 0.34;
    if (uPointerActive > 0.01 && dist < interactRadius && dist > 0.0001) {
      float falloff = pow(1.0 - dist / interactRadius, 2.0);
      float maskScale = mix(1.0, 0.24, aFaceMask);
      vec2 push = normalize(diff) * falloff * 0.17 * maskScale * uPointerActive;
      pos.xy += push;
      pos.z += falloff * 0.08 * maskScale * uPointerActive;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = sz * uPixelRatio * (1.0 / max(0.6, -mvPos.z * 0.42));

    vColor = col;
    vAlpha = mix(0.0, 0.96, smoothstep(0.0, 0.22, formLocal));
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    // Crisp solid core with smooth anti-aliased rim (preserves dark pupils & spectacles)
    float edge = 1.0 - smoothstep(0.32, 0.5, d);
    gl_FragColor = vec4(vColor, edge * vAlpha);
  }
`;

export function LivingParticleMascot({
  shape = "teddy",
  className = "h-[380px] sm:h-[510px] xl:h-[580px]",
  mascotSrc = "/images/mascot/idle.png",
  poseSrc,
  desktopCount = 28000,
  hybridBackingOpacity = 0.0,
  darkSurface = false,
  onReady,
}: {
  shape?: MorphShape;
  className?: string;
  mascotSrc?: string;
  /** Optional alternate aligned transparent pose PNG to physically morph particles into */
  poseSrc?: string;
  desktopCount?: number;
  /** Subtle low-opacity realistic mascot anchor behind particles (0 = pure particles) */
  hybridBackingOpacity?: number;
  darkSurface?: boolean;
  onReady?: (particleCount: number) => void;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isVisible = useElementVisible(wrapperRef);
  const prefersReducedMotion = useReducedMotion();

  const [webglFailed, setWebglFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [actualCount, setActualCount] = useState(0);

  // Refs holding active Three.js morph state so shape changes never re-init WebGL
  const shapeRef = useRef<MorphShape>(shape);
  const visibleRef = useRef<boolean>(isVisible);
  const targetsRef = useRef<Record<string, MorphTargetData>>({});
  const baseCloudRef = useRef<ParticleCloudData | null>(null);
  const geoRef = useRef<THREE.BufferGeometry | null>(null);
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const morphStartRef = useRef<number>(1);
  const currentMorphValRef = useRef<number>(1);

  useEffect(() => {
    visibleRef.current = isVisible;
  }, [isVisible]);

  // Trigger smooth physical particle morph whenever `shape` or `poseSrc` changes
  useEffect(() => {
    shapeRef.current = shape;
    const geo = geoRef.current;
    const mat = matRef.current;
    const base = baseCloudRef.current;
    if (!geo || !mat || !base) return;

    let cancelled = false;
    const applyTarget = (next: MorphTargetData) => {
      if (cancelled) return;
      const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
      const tgtPosAttr = geo.getAttribute("aTargetPos") as THREE.BufferAttribute;
      const colAttr = geo.getAttribute("aColor") as THREE.BufferAttribute;
      const tgtColAttr = geo.getAttribute("aTargetColor") as THREE.BufferAttribute;
      const sizeAttr = geo.getAttribute("aSize") as THREE.BufferAttribute;
      const tgtSizeAttr = geo.getAttribute("aTargetSize") as THREE.BufferAttribute;

      const m = Math.max(0, Math.min(1, currentMorphValRef.current));
      const pArr = posAttr.array as Float32Array;
      const tpArr = tgtPosAttr.array as Float32Array;
      const cArr = colAttr.array as Float32Array;
      const tcArr = tgtColAttr.array as Float32Array;
      const sArr = sizeAttr.array as Float32Array;
      const tsArr = tgtSizeAttr.array as Float32Array;

      for (let i = 0; i < pArr.length; i++) {
        pArr[i] = pArr[i] + (tpArr[i] - pArr[i]) * m;
        cArr[i] = cArr[i] + (tcArr[i] - cArr[i]) * m;
      }
      for (let i = 0; i < sArr.length; i++) {
        sArr[i] = sArr[i] + (tsArr[i] - sArr[i]) * m;
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      sizeAttr.needsUpdate = true;

      tpArr.set(next.positions);
      tcArr.set(next.colors);
      tsArr.set(next.sizes);
      tgtPosAttr.needsUpdate = true;
      tgtColAttr.needsUpdate = true;
      tgtSizeAttr.needsUpdate = true;

      currentMorphValRef.current = 0;
      morphStartRef.current = performance.now();
      mat.uniforms.uMorph.value = 0;
    };

    const cacheKey = shape === "teddy" && poseSrc ? `pose:${poseSrc}` : shape;
    if (targetsRef.current[cacheKey]) {
      applyTarget(targetsRef.current[cacheKey]);
    } else if (shape === "teddy" && poseSrc) {
      sampleMascotParticles(poseSrc, base.count)
        .then((poseCloud) => {
          if (cancelled) return;
          // Pad or trim cleanly to match base GPU buffer count
          const target: MorphTargetData = {
            positions: new Float32Array(base.count * 3),
            colors: new Float32Array(base.count * 3),
            sizes: new Float32Array(base.count),
          };
          for (let i = 0; i < base.count; i++) {
            const si = Math.min(i, poseCloud.count - 1);
            target.positions[i * 3] = poseCloud.positions[si * 3];
            target.positions[i * 3 + 1] = poseCloud.positions[si * 3 + 1];
            target.positions[i * 3 + 2] = poseCloud.positions[si * 3 + 2];
            target.colors[i * 3] = poseCloud.colors[si * 3];
            target.colors[i * 3 + 1] = poseCloud.colors[si * 3 + 1];
            target.colors[i * 3 + 2] = poseCloud.colors[si * 3 + 2];
            target.sizes[i] = poseCloud.sizes[si];
          }
          targetsRef.current[cacheKey] = target;
          applyTarget(target);
        })
        .catch(() => {
          // Gracefully keep current formation if optional pose fails to load
        });
    } else {
      const generated = generateMorphTarget(shape, base);
      targetsRef.current[cacheKey] = generated;
      applyTarget(generated);
    }

    return () => {
      cancelled = true;
    };
  }, [shape, poseSrc]);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    let disposed = false;
    let rafId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let geo: THREE.BufferGeometry | null = null;
    let mat: THREE.ShaderMaterial | null = null;

    // Adaptive particle count based on viewport width
    const vw = window.innerWidth;
    const countTarget =
      vw >= 1024 ? desktopCount : vw >= 640 ? Math.round(desktopCount * 0.62) : Math.round(desktopCount * 0.38);

    const init = async () => {
      try {
        const cloud = await sampleMascotParticles(mascotSrc, countTarget);
        if (disposed) return;

        baseCloudRef.current = cloud;
        targetsRef.current.teddy = generateMorphTarget("teddy", cloud);
        const initialTarget =
          shapeRef.current === "teddy"
            ? targetsRef.current.teddy
            : (targetsRef.current[shapeRef.current] = generateMorphTarget(
                shapeRef.current,
                cloud
              ));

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
        camera.position.z = 2.65;

        geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(cloud.positions), 3));
        geo.setAttribute("aTargetPos", new THREE.BufferAttribute(new Float32Array(initialTarget.positions), 3));
        geo.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(cloud.colors), 3));
        geo.setAttribute("aTargetColor", new THREE.BufferAttribute(new Float32Array(initialTarget.colors), 3));
        geo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(cloud.sizes), 1));
        geo.setAttribute("aTargetSize", new THREE.BufferAttribute(new Float32Array(initialTarget.sizes), 1));
        geo.setAttribute("aFaceMask", new THREE.BufferAttribute(cloud.faceMask, 1));
        geo.setAttribute("aSeed", new THREE.BufferAttribute(cloud.seeds, 1));

        mat = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uTime: { value: 0 },
            uFormation: { value: 0 },
            uMorph: { value: 1 },
            uPointer: { value: new THREE.Vector2(99, 99) },
            uPointerActive: { value: 0 },
            uPixelRatio: { value: dpr },
          },
        });

        geoRef.current = geo;
        matRef.current = mat;

        const points = new THREE.Points(geo, mat);
        scene.add(points);

        const resize = () => {
          if (!renderer || !wrapper) return;
          const rect = wrapper.getBoundingClientRect();
          const w = Math.max(100, Math.round(rect.width));
          const h = Math.max(100, Math.round(rect.height));
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        resize();

        const ro = new ResizeObserver(resize);
        ro.observe(wrapper);

        const pointerTarget = new THREE.Vector2(99, 99);
        const pointerSmooth = new THREE.Vector2(99, 99);
        let pointerActiveTarget = 0;

        const onPointerMove = (e: PointerEvent) => {
          if (e.pointerType === "touch") return; // Never capture touch scrolling!
          const rect = wrapper.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
          pointerTarget.set(nx, ny);
          pointerActiveTarget = 1;
        };
        const onPointerLeave = () => {
          pointerActiveTarget = 0;
        };
        wrapper.addEventListener("pointermove", onPointerMove, { passive: true });
        wrapper.addEventListener("pointerleave", onPointerLeave, { passive: true });

        const onContextLost = (e: Event) => {
          e.preventDefault();
          setWebglFailed(true);
        };
        canvas.addEventListener("webglcontextlost", onContextLost);

        const startTime = performance.now();
        morphStartRef.current = startTime;
        currentMorphValRef.current = 1;
        setActualCount(cloud.count);
        setReady(true);
        onReady?.(cloud.count);

        const animate = (now: number) => {
          if (disposed) return;
          rafId = requestAnimationFrame(animate);
          if (!visibleRef.current || !renderer || !mat) return;

          const elapsed = (now - startTime) * 0.001;
          mat.uniforms.uTime.value = elapsed;

          // Opening formation completes gracefully over 1.75s
          mat.uniforms.uFormation.value = Math.min(1, elapsed / 1.75);

          // Smooth morph progression over 1.15s
          if (currentMorphValRef.current < 1) {
            const mp = Math.min(1, (now - morphStartRef.current) / 1150);
            currentMorphValRef.current = mp;
            mat.uniforms.uMorph.value = mp;
          }

          // Smooth damped pointer interpolation
          pointerSmooth.lerp(pointerTarget, 0.14);
          mat.uniforms.uPointer.value.copy(pointerSmooth);
          mat.uniforms.uPointerActive.value +=
            (pointerActiveTarget - mat.uniforms.uPointerActive.value) * 0.1;

          renderer.render(scene, camera);
        };
        rafId = requestAnimationFrame(animate);

        return () => {
          ro.disconnect();
          wrapper.removeEventListener("pointermove", onPointerMove);
          wrapper.removeEventListener("pointerleave", onPointerLeave);
          canvas.removeEventListener("webglcontextlost", onContextLost);
        };
      } catch {
        if (!disposed) setWebglFailed(true);
      }
    };

    let cleanupEvents: (() => void) | undefined;
    init().then((fn) => {
      cleanupEvents = fn;
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      cleanupEvents?.();
      geo?.dispose();
      mat?.dispose();
      renderer?.dispose();
      geoRef.current = null;
      matRef.current = null;
    };
  }, [mascotSrc, desktopCount, prefersReducedMotion, onReady]);

  const showStaticFallback = prefersReducedMotion || webglFailed;

  return (
    <div
      ref={wrapperRef}
      data-particle-count={actualCount}
      className={`relative aspect-square select-none ${className}`}
    >
      {/* Static fallback (reduced motion / no WebGL) OR optional subtle hybrid anchor */}
      <img
        src={shape === "teddy" && poseSrc ? poseSrc : mascotSrc}
        alt="JeevanSetu Care Companion — multicoloured interactive particle sculpture"
        draggable={false}
        style={{
          opacity: showStaticFallback
            ? 1
            : shape === "teddy" && ready
            ? hybridBackingOpacity
            : shape === "teddy" && !ready
            ? 0.92
            : 0,
        }}
        className={`pointer-events-none absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${
          darkSurface ? "drop-shadow-[0_24px_38px_rgba(0,0,0,0.3)]" : ""
        }`}
      />

      {!showStaticFallback && (
        <canvas
          ref={canvasRef}
          aria-label={`Interactive multicoloured particle sculpture showing ${shape}`}
          className="relative z-10 h-full w-full block"
        />
      )}
    </div>
  );
}
