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

export type ParticleBehavior =
  | "idle"
  | "welcome"
  | "attentive"
  | "writing"
  | "nod"
  | "celebrate"
  | "focused";

const VERTEX_SHADER = /* glsl */ `
  attribute vec3 aTargetPos;
  attribute vec3 aColor;
  attribute vec3 aTargetColor;
  attribute float aSize;
  attribute float aTargetSize;
  attribute float aFaceMask;
  attribute float aRegion;
  attribute float aSeed;

  uniform float uTime;
  uniform float uFormation;
  uniform float uMorph;
  uniform float uDispersionArc; // 0 for pose transitions (NO cloud explosion!), 1 for healthcare shape morphs
  uniform float uBreath;
  uniform float uBlink; // 0 = eyes open, 1 = particle eyelids closed smoothly
  uniform float uHeadTilt; // radians around neck pivot
  uniform float uNod; // vertical pitch offset on head
  uniform float uWave; // subtle right-arm pivot wave
  uniform float uWrite; // subtle tablet-arm micro-motion
  uniform float uCelebrate; // small grounded hop offset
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

  vec2 rot2(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  }

  void main() {
    float delay = aSeed * 0.24;
    float formLocal = clamp((uFormation - delay) / (1.0 - delay), 0.0, 1.0);
    float formEased = easeOutCubic(formLocal);

    // Spatially coherent transition (NO random whole-body scatter on pose changes!)
    float morphLocal = clamp((uMorph - aSeed * 0.08 * uDispersionArc) / (1.0 - 0.08 * uDispersionArc), 0.0, 1.0);
    float morphEased = easeInOutCubic(morphLocal);

    vec3 pos = mix(position, aTargetPos, morphEased);
    vec3 col = mix(aColor, aTargetColor, morphEased);
    float sz = mix(aSize, aTargetSize, morphEased);

    // Controlled arc ONLY for abstract healthcare symbol morphs (never on teddy pose transitions!)
    float arc = sin(morphEased * 3.14159265) * uDispersionArc;
    pos.z += arc * (0.24 + (aSeed - 0.5) * 0.30);
    pos.x += arc * sin(aSeed * 18.0 + uTime) * 0.06;
    pos.y += arc * cos(aSeed * 14.0 - uTime) * 0.06;

    // --- ANATOMICAL REGION-SPECIFIC PARTICLE DEFORMATION (no image swapping!) ---
    bool isHead = (aRegion > 0.5 && aRegion < 2.5);
    bool isEye = (aRegion > 1.5 && aRegion < 2.5);
    bool isRightArm = (aRegion > 2.5 && aRegion < 3.5);
    bool isTablet = (aRegion > 3.5 && aRegion < 4.5);
    bool isLegs = (aRegion > 4.5);

    // 1. Subtle idle breathing (torso & head lift slightly, feet stay grounded!)
    float breathWeight = isLegs ? 0.0 : (isHead ? 1.0 : 0.72);
    pos.y += uBreath * 0.014 * breathWeight;
    if (!isHead && !isLegs) {
      pos.x *= 1.0 + uBreath * 0.008;
    }

    // 2. Eye blink deformation (particles compress smoothly along eye midline)
    if (isEye && uBlink > 0.01) {
      float eyeCenterY = 0.485;
      pos.y = mix(pos.y, eyeCenterY, uBlink * 0.88);
    }

    // 3. Cohesive head tilt + gentle nod around neck pivot (0.04, 0.22)
    if (isHead) {
      vec2 neck = vec2(0.04, 0.20);
      vec2 rel = pos.xy - neck;
      pos.xy = neck + rot2(rel, uHeadTilt);
      pos.y += uNod * 0.022;
    }

    // 4. Right arm gentle welcoming wave pivot around right shoulder (-0.18, 0.14)
    if (isRightArm && abs(uWave) > 0.001) {
      vec2 shoulder = vec2(-0.18, 0.14);
      vec2 rel = pos.xy - shoulder;
      pos.xy = shoulder + rot2(rel, uWave);
    }

    // 5. Tablet / stylus micro-activity during writing state
    if (isTablet && abs(uWrite) > 0.001) {
      pos.x += sin(uTime * 5.0) * 0.008 * uWrite;
      pos.y += cos(uTime * 4.2) * 0.006 * uWrite;
    }

    // 6. Small grounded celebratory hop
    if (uCelebrate > 0.001) {
      pos.y += uCelebrate * (isLegs ? 0.045 : 0.085);
    }

    // Opening constellation -> exact teddy particle coordinates
    float angle = aSeed * 6.2831853;
    float radius = 0.65 + aSeed * 1.2;
    vec3 startPos = vec3(
      cos(angle) * radius * 1.08,
      sin(angle) * radius * 0.85,
      (aSeed - 0.5) * 1.15
    );
    pos = mix(startPos, pos, formEased);

    // Localized damped pointer repulsion (restrained around eyes & spectacles)
    vec2 diff = pos.xy - uPointer;
    float dist = length(diff);
    float interactRadius = 0.30;
    if (uPointerActive > 0.01 && dist < interactRadius && dist > 0.0001) {
      float falloff = pow(1.0 - dist / interactRadius, 2.0);
      float maskScale = mix(1.0, 0.22, aFaceMask);
      pos.xy += normalize(diff) * falloff * 0.14 * maskScale * uPointerActive;
      pos.z += falloff * 0.06 * maskScale * uPointerActive;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = sz * uPixelRatio * (1.0 / max(0.65, -mvPos.z * 0.42));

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
    // Crisp solid circular point-cloud dot with smooth anti-aliased edge
    float edge = 1.0 - smoothstep(0.30, 0.5, d);
    gl_FragColor = vec4(vColor, edge * vAlpha);
  }
`;

/**
 * 100% Pure Individually Rendered Multicoloured Particle Mascot.
 *
 * ZERO solid PNG/JPG overlay during normal WebGL operation!
 * Original transparent PNGs are used exclusively on an offscreen canvas as
 * RGBA particle sampling sources. Static image fallback is rendered ONLY
 * when `prefers-reduced-motion` is enabled or WebGL is unavailable.
 */
export function LivingParticleMascot({
  shape = "teddy",
  behavior = "idle",
  poseSrc,
  className = "h-[420px] w-[420px] sm:h-[540px] sm:w-[540px]",
  mascotSrc = "/images/mascot/idle.png",
  desktopCount = 26000,
  onReady,
}: {
  shape?: MorphShape;
  behavior?: ParticleBehavior;
  /** Optional aligned transparent pose reference sampled purely as particles */
  poseSrc?: string;
  className?: string;
  mascotSrc?: string;
  desktopCount?: number;
  onReady?: (particleCount: number) => void;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isVisible = useElementVisible(wrapperRef);
  const prefersReducedMotion = useReducedMotion();

  const [webglFailed, setWebglFailed] = useState(false);
  const [actualCount, setActualCount] = useState(0);

  const shapeRef = useRef<MorphShape>(shape);
  const behaviorRef = useRef<ParticleBehavior>(behavior);
  const visibleRef = useRef<boolean>(isVisible);
  const targetsRef = useRef<Record<string, MorphTargetData>>({});
  const baseCloudRef = useRef<ParticleCloudData | null>(null);
  const geoRef = useRef<THREE.BufferGeometry | null>(null);
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const morphStartRef = useRef<number>(1);
  const currentMorphValRef = useRef<number>(1);
  const morphDurationRef = useRef<number>(950);

  useEffect(() => {
    visibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    behaviorRef.current = behavior;
  }, [behavior]);

  // Smooth coherent morph when `shape` or `poseSrc` changes (zero random cloud on poses!)
  useEffect(() => {
    shapeRef.current = shape;
    const geo = geoRef.current;
    const mat = matRef.current;
    const base = baseCloudRef.current;
    if (!geo || !mat || !base) return;

    let cancelled = false;
    const applyTarget = (next: MorphTargetData, isShapeMorph: boolean) => {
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

      mat.uniforms.uDispersionArc.value = isShapeMorph ? 1.0 : 0.0;
      morphDurationRef.current = isShapeMorph ? 1150 : 620;
      currentMorphValRef.current = 0;
      morphStartRef.current = performance.now();
      mat.uniforms.uMorph.value = 0;
    };

    const isPoseChange = shape === "teddy" && Boolean(poseSrc);
    const cacheKey = isPoseChange ? `pose:${poseSrc}` : shape;
    if (targetsRef.current[cacheKey]) {
      applyTarget(targetsRef.current[cacheKey], !isPoseChange && shape !== "teddy");
    } else if (isPoseChange && poseSrc) {
      sampleMascotParticles(poseSrc, base.count)
        .then((poseCloud) => {
          if (cancelled) return;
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
          applyTarget(target, false);
        })
        .catch(() => {});
    } else {
      const generated = generateMorphTarget(shape, base);
      targetsRef.current[cacheKey] = generated;
      applyTarget(generated, shape !== "teddy");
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

    const vw = window.innerWidth;
    const countTarget =
      vw >= 1024 ? desktopCount : vw >= 640 ? Math.round(desktopCount * 0.65) : Math.round(desktopCount * 0.42);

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
        camera.position.z = 2.6;

        geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(cloud.positions), 3));
        geo.setAttribute("aTargetPos", new THREE.BufferAttribute(new Float32Array(initialTarget.positions), 3));
        geo.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(cloud.colors), 3));
        geo.setAttribute("aTargetColor", new THREE.BufferAttribute(new Float32Array(initialTarget.colors), 3));
        geo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(cloud.sizes), 1));
        geo.setAttribute("aTargetSize", new THREE.BufferAttribute(new Float32Array(initialTarget.sizes), 1));
        geo.setAttribute("aFaceMask", new THREE.BufferAttribute(cloud.faceMask, 1));
        geo.setAttribute("aRegion", new THREE.BufferAttribute(cloud.region, 1));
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
            uDispersionArc: { value: 0 },
            uBreath: { value: 0 },
            uBlink: { value: 0 },
            uHeadTilt: { value: 0 },
            uNod: { value: 0 },
            uWave: { value: 0 },
            uWrite: { value: 0 },
            uCelebrate: { value: 0 },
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
          if (e.pointerType === "touch") return;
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
        onReady?.(cloud.count);

        const animate = (now: number) => {
          if (disposed) return;
          rafId = requestAnimationFrame(animate);
          if (!visibleRef.current || !renderer || !mat) return;

          const t = (now - startTime) * 0.001;
          const beh = behaviorRef.current;
          mat.uniforms.uTime.value = t;
          mat.uniforms.uFormation.value = Math.min(1, t / 1.55);

          if (currentMorphValRef.current < 1) {
            const mp = Math.min(1, (now - morphStartRef.current) / morphDurationRef.current);
            currentMorphValRef.current = mp;
            mat.uniforms.uMorph.value = mp;
          }

          // Smooth region-specific living motion (NO solid texture, NO whole-body spinning!)
          mat.uniforms.uBreath.value = Math.sin(t * 1.9);

          // Natural eye blink every ~4.1s (140ms smooth close & open on eye particles only)
          const blinkCycle = t % 4.1;
          const blinkAmt =
            blinkCycle > 3.7 && blinkCycle < 3.92
              ? Math.sin(((blinkCycle - 3.7) / 0.22) * Math.PI)
              : 0;
          mat.uniforms.uBlink.value = beh === "writing" ? 0.25 : blinkAmt;

          // Target anatomical parameters per behavior
          const tiltTarget =
            beh === "attentive"
              ? Math.sin(t * 1.2) * 0.08 + 0.06
              : beh === "writing"
              ? -0.055
              : beh === "focused"
              ? 0
              : Math.sin(t * 0.7) * 0.025;
          const nodTarget =
            beh === "nod"
              ? Math.sin(t * 5.2) * 0.7
              : beh === "writing"
              ? -0.35
              : 0;
          const waveTarget =
            beh === "welcome" ? Math.sin(t * 6.0) * 0.14 : 0;
          const writeTarget = beh === "writing" ? 1.0 : 0.0;
          const celTarget =
            beh === "celebrate" ? Math.max(0, Math.sin(t * 4.2)) : 0.0;

          mat.uniforms.uHeadTilt.value += (tiltTarget - mat.uniforms.uHeadTilt.value) * 0.08;
          mat.uniforms.uNod.value += (nodTarget - mat.uniforms.uNod.value) * 0.1;
          mat.uniforms.uWave.value += (waveTarget - mat.uniforms.uWave.value) * 0.1;
          mat.uniforms.uWrite.value += (writeTarget - mat.uniforms.uWrite.value) * 0.08;
          mat.uniforms.uCelebrate.value += (celTarget - mat.uniforms.uCelebrate.value) * 0.14;

          pointerSmooth.lerp(pointerTarget, 0.12);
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

  // Static fallback ONLY for reduced-motion or unsupported WebGL environments!
  if (prefersReducedMotion || webglFailed) {
    return (
      <div
        ref={wrapperRef}
        className={`relative aspect-square select-none ${className}`}
      >
        <img
          src={mascotSrc}
          alt="JeevanSetu Care Companion — static accessibility fallback"
          draggable={false}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      data-particle-count={actualCount}
      data-pure-particles="true"
      className={`relative aspect-square select-none ${className}`}
    >
      {/* ZERO <img> overlay — 100% pure individual multicoloured GPU particles! */}
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`JeevanSetu Care Companion rendered strictly as ${actualCount || desktopCount} individual coloured particles showing ${shape}`}
        className="h-full w-full block"
      />
    </div>
  );
}
