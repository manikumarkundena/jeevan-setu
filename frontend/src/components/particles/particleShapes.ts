/**
 * Pure Point-Cloud Mascot Sampler & Healthcare Morph Target Generator.
 *
 * Samples actual RGBA pixel values from the transparent JeevanSetu teddy PNGs
 * strictly as particle data sources — NO solid image is ever displayed in normal
 * WebGL operation. Assigns anatomical region masks so the GLSL shader animates
 * breathing, blinking, head tilting, nodding, waving, tablet writing, and hops
 * coherently WITHOUT dispersing the character into a noisy random cloud.
 */

export type MorphShape =
  | "teddy"
  | "heart"
  | "ecg"
  | "chat"
  | "calendar"
  | "network"
  | "check";

export interface ParticleCloudData {
  count: number;
  positions: Float32Array; // vec3 (x, y, z)
  colors: Float32Array; // vec3 sRGB [0, 1]
  sizes: Float32Array; // base point size (leaves crisp micro-spacing!)
  faceMask: Float32Array; // 0..1 restraint against pointer scatter
  region: Float32Array; // 0=body, 1=head, 2=eyes, 3=rightArm, 4=tablet, 5=legs
  seeds: Float32Array; // deterministic [0, 1]
}

export interface MorphTargetData {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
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

function hexToRgb01(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const EMERALD = hexToRgb01("#087F5B");
const JADE = hexToRgb01("#19A77A");
const DEEP_FOREST = hexToRgb01("#103F33");
const AMBER = hexToRgb01("#E8B65E");
const MINT = hexToRgb01("#7FE0BE");
const SLATE_BLUE = hexToRgb01("#2C7FB2");

/**
 * Sample RGBA pixels from a transparent mascot pose PNG using adaptive
 * importance density + anatomical region classification.
 * Uses jittered Poisson-like spacing so individual coloured points remain
 * unmistakably visible like a museum-grade point-cloud sculpture.
 */
export async function sampleMascotParticles(
  imageSrc: string,
  targetCount: number
): Promise<ParticleCloudData> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = (err) => reject(err);
    el.src = imageSrc;
  });

  const sampleRes = targetCount >= 24000 ? 300 : targetCount >= 14000 ? 240 : 180;
  const canvas = document.createElement("canvas");
  canvas.width = sampleRes;
  canvas.height = sampleRes;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D canvas context unavailable");

  ctx.clearRect(0, 0, sampleRes, sampleRes);
  ctx.drawImage(img, 0, 0, sampleRes, sampleRes);
  const { data } = ctx.getImageData(0, 0, sampleRes, sampleRes);

  const lum = new Float32Array(sampleRes * sampleRes);
  for (let i = 0; i < sampleRes * sampleRes; i++) {
    const o = i * 4;
    lum[i] = (0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]) / 255;
  }

  interface Candidate {
    x: number;
    y: number;
    r: number;
    g: number;
    b: number;
    weight: number;
    isFace: number;
    region: number;
    edge: number;
    sortKey: number;
  }

  const candidates: Candidate[] = [];
  const rand = mulberry32(20261221);

  for (let py = 1; py < sampleRes - 1; py++) {
    const v = py / sampleRes;
    for (let px = 1; px < sampleRes - 1; px++) {
      const u = px / sampleRes;
      const idx = py * sampleRes + px;
      const o = idx * 4;
      const a = data[o + 3];
      if (a < 140) continue;

      const r = data[o] / 255;
      const g = data[o + 1] / 255;
      const b = data[o + 2] / 255;

      const gx = Math.abs(lum[idx + 1] - lum[idx - 1]);
      const gy = Math.abs(lum[idx + sampleRes] - lum[idx - sampleRes]);
      const edge = Math.min(1, (gx + gy) * 3.8);

      // Exact anatomical zones on aligned 720×720 teddy reference
      const inLeftEye = u >= 0.42 && u <= 0.505 && v >= 0.22 && v <= 0.29;
      const inRightEye = u >= 0.545 && u <= 0.625 && v >= 0.215 && v <= 0.285;
      const inEyes = inLeftEye || inRightEye;
      const inGlassesOrFace = u >= 0.30 && u <= 0.72 && v >= 0.08 && v <= 0.41;
      const inMuzzle = u >= 0.44 && u <= 0.64 && v >= 0.27 && v <= 0.40;
      const inTablet = u >= 0.50 && u <= 0.82 && v >= 0.42 && v <= 0.64;
      const inRightArm = u >= 0.14 && u <= 0.41 && v >= 0.26 && v <= 0.62 && !inGlassesOrFace;
      const inLegs = v >= 0.72;

      let region = 0; // torso
      if (inEyes) region = 2;
      else if (inGlassesOrFace) region = 1; // head / ears / spectacles / muzzle
      else if (inTablet) region = 4;
      else if (inRightArm) region = 3;
      else if (inLegs) region = 5;

      let weight = 0.82 + edge * 2.4;
      let isFace = 0.0;
      if (inGlassesOrFace) {
        weight += 1.6;
        isFace = 0.85;
      }
      if (inEyes) {
        weight += 3.2;
        isFace = 1.0;
      }
      if (inMuzzle) {
        weight += 1.8;
        isFace = 0.92;
      }
      if (inTablet) {
        weight += 1.4;
        isFace = Math.max(isFace, 0.4);
      }

      // Slight sub-pixel jitter breaks rigid grid moiré so particles feel sculpted
      const wx = (u - 0.5) * 2.0 + (rand() - 0.5) * (1.2 / sampleRes);
      const wy = -(v - 0.5) * 2.0 + (rand() - 0.5) * (1.2 / sampleRes);

      // Quantized grid-ish spatial sort keeps same-body-region particles paired tightly across poses
      const sortKey = Math.round(v * 36) * 100 + Math.round(u * 36);

      candidates.push({ x: wx, y: wy, r, g, b, weight, isFace, region, edge, sortKey });
    }
  }

  // Importance-weighted sampling without replacement
  const weighted = candidates.map((c) => ({
    c,
    key: Math.pow(rand(), 1.0 / Math.max(0.1, c.weight)),
  }));
  weighted.sort((a, b) => b.key - a.key);
  const chosen = weighted.slice(0, Math.min(targetCount, weighted.length)).map((w) => w.c);

  // Coherent spatial sort (prevents random cross-body scattering during pose morphs!)
  chosen.sort((a, b) => a.sortKey - b.sortKey);

  const count = chosen.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const faceMask = new Float32Array(count);
  const regionArr = new Float32Array(count);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const c = chosen[i];
    const radial = Math.min(1, Math.hypot(c.x, c.y));
    const wz =
      (1 - radial * 0.68) * 0.14 +
      c.isFace * 0.06 +
      c.edge * 0.03 +
      (rand() - 0.5) * 0.025;

    positions[i * 3] = c.x;
    positions[i * 3 + 1] = c.y;
    positions[i * 3 + 2] = wz;

    // Vivid, faithful natural mascot RGB (no washout, preserves dark pupils & bright catchlights)
    colors[i * 3] = Math.min(1, c.r * 1.01);
    colors[i * 3 + 1] = Math.min(1, c.g * 1.01);
    colors[i * 3 + 2] = Math.min(1, c.b * 1.01);

    // Deliberately crisp point sizes so microscopic spacing between particles stays unmistakably visible!
    const baseSize =
      c.region === 2
        ? 2.4 + rand() * 0.7 // razor-sharp pupils & highlights
        : c.isFace > 0.75
        ? 2.7 + rand() * 0.9 // sharp spectacles, nose, mouth
        : c.edge > 0.35
        ? 2.9 + rand() * 1.0 // coat lapels, stethoscope, heartbeat icon
        : 3.3 + rand() * 1.3; // fur/coat with visible point-cloud breathing room
    sizes[i] = baseSize;
    faceMask[i] = c.isFace;
    regionArr[i] = c.region;
    seeds[i] = rand();
  }

  return { count, positions, colors, sizes, faceMask, region: regionArr, seeds };
}

/**
 * Deterministic healthcare morph target generator.
 * Uses exact particle count so every particle physically travels.
 */
export function generateMorphTarget(
  shape: MorphShape,
  base: ParticleCloudData
): MorphTargetData {
  const { count } = base;
  if (shape === "teddy") {
    return {
      positions: new Float32Array(base.positions),
      colors: new Float32Array(base.colors),
      sizes: new Float32Array(base.sizes),
    };
  }

  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const rand = mulberry32(
    shape.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17)
  );

  for (let i = 0; i < count; i++) {
    const tNorm = i / count;
    let x = 0;
    let y = 0;
    let z = (rand() - 0.5) * 0.14;
    let col: [number, number, number] = EMERALD;
    let sz = 3.2 + rand() * 1.2;

    if (shape === "heart") {
      const t = tNorm * Math.PI * 2;
      const fill = 0.25 + 0.75 * Math.sqrt(rand());
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy =
        13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t);
      x = (hx / 22) * fill * 0.9;
      y = ((hy + 2) / 22) * fill * 0.9;
      z = (1 - fill * 0.5) * (rand() - 0.5) * 0.22;
      col = fill > 0.85 ? JADE : fill > 0.5 ? EMERALD : MINT;
      if (rand() > 0.94) col = AMBER;
    } else if (shape === "ecg") {
      const u = tNorm;
      x = (u - 0.5) * 1.68;
      let wave = 0;
      if (u > 0.22 && u < 0.28) wave = Math.sin(((u - 0.22) / 0.06) * Math.PI) * 0.14;
      else if (u >= 0.34 && u < 0.38) wave = -((u - 0.34) / 0.04) * 0.2;
      else if (u >= 0.38 && u < 0.43) wave = -0.2 + ((u - 0.38) / 0.05) * 0.98;
      else if (u >= 0.43 && u < 0.48) wave = 0.78 - ((u - 0.43) / 0.05) * 1.12;
      else if (u >= 0.48 && u < 0.53) wave = -0.34 + ((u - 0.48) / 0.05) * 0.34;
      else if (u >= 0.62 && u < 0.72) wave = Math.sin(((u - 0.62) / 0.1) * Math.PI) * 0.22;
      const thickness = (rand() - 0.5) * (0.04 + Math.abs(wave) * 0.025);
      y = wave * 0.78 + thickness;
      col = Math.abs(wave) > 0.35 ? MINT : Math.abs(wave) > 0.1 ? JADE : EMERALD;
      if (u >= 0.38 && u <= 0.48 && rand() > 0.78) col = AMBER;
    } else if (shape === "chat") {
      const p = rand();
      if (p < 0.72) {
        const theta = rand() * Math.PI * 2;
        const r = 0.8 + rand() * 0.2;
        x = Math.sign(Math.cos(theta)) * 0.68 * Math.pow(Math.abs(Math.cos(theta)), 0.72) * r;
        y = Math.sign(Math.sin(theta)) * 0.48 * Math.pow(Math.abs(Math.sin(theta)), 0.72) * r + 0.06;
        col = r > 0.93 ? DEEP_FOREST : JADE;
      } else if (p < 0.8) {
        const k = rand();
        x = -0.45 + k * 0.22 + (rand() - 0.5) * 0.05;
        y = -0.34 - (1 - k) * 0.26;
        col = EMERALD;
      } else {
        const dotIdx = Math.floor(rand() * 3) - 1;
        const a = rand() * Math.PI * 2;
        const dr = Math.sqrt(rand()) * 0.085;
        x = dotIdx * 0.24 + Math.cos(a) * dr;
        y = 0.06 + Math.sin(a) * dr;
        col = dotIdx === 0 ? AMBER : MINT;
      }
    } else if (shape === "calendar") {
      const p = rand();
      if (p < 0.22) {
        x = (rand() - 0.5) * 1.16;
        y = 0.36 + (rand() - 0.5) * 0.18;
        col = DEEP_FOREST;
      } else if (p < 0.3) {
        const ring = rand() > 0.5 ? 0.3 : -0.3;
        const a = rand() * Math.PI * 2;
        x = ring + Math.cos(a) * 0.06;
        y = 0.52 + Math.sin(a) * 0.1;
        col = AMBER;
      } else if (p < 0.7) {
        const side = Math.floor(rand() * 4);
        if (side === 0) {
          x = (rand() - 0.5) * 1.16;
          y = -0.48 + (rand() - 0.5) * 0.045;
        } else if (side === 1) {
          x = (rand() - 0.5) * 1.16;
          y = 0.46 + (rand() - 0.5) * 0.045;
        } else {
          x = (side === 2 ? -0.58 : 0.58) + (rand() - 0.5) * 0.045;
          y = (rand() - 0.5) * 0.94 - 0.01;
        }
        col = EMERALD;
      } else {
        const cx = (Math.floor(rand() * 3) - 1) * 0.32;
        const cy = (Math.floor(rand() * 2) - 0.5) * 0.28 - 0.1;
        const a = rand() * Math.PI * 2;
        const dr = Math.sqrt(rand()) * 0.068;
        x = cx + Math.cos(a) * dr;
        y = cy + Math.sin(a) * dr;
        col = cx > 0 && cy < -0.1 ? AMBER : JADE;
      }
    } else if (shape === "network") {
      const p = rand();
      const nodes: Array<[number, number, [number, number, number]]> = [
        [0, 0, DEEP_FOREST],
        [-0.62, 0.36, EMERALD],
        [0.62, 0.36, JADE],
        [-0.7, -0.1, SLATE_BLUE],
        [0.7, -0.1, SLATE_BLUE],
        [-0.4, -0.56, AMBER],
        [0.4, -0.56, EMERALD],
      ];
      if (p < 0.52) {
        const idx = Math.floor(rand() * nodes.length);
        const [nx, ny, ncol] = nodes[idx];
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * (idx === 0 ? 0.17 : 0.1);
        x = nx + Math.cos(a) * r;
        y = ny + Math.sin(a) * r;
        col = ncol;
      } else {
        const target = nodes[1 + Math.floor(rand() * (nodes.length - 1))];
        const k = rand();
        x = target[0] * k + (rand() - 0.5) * 0.022;
        y = target[1] * k + (rand() - 0.5) * 0.022;
        col = k > 0.5 ? JADE : MINT;
      }
    } else if (shape === "check") {
      const p = rand();
      if (p < 0.62) {
        const a = rand() * Math.PI * 2;
        const r = 0.62 + (rand() - 0.5) * 0.06;
        x = Math.cos(a) * r;
        y = Math.sin(a) * r;
        col = JADE;
      } else {
        const k = rand();
        if (k < 0.38) {
          const u = k / 0.38;
          x = -0.3 + u * 0.24 + (rand() - 0.5) * 0.04;
          y = -0.02 - u * 0.22 + (rand() - 0.5) * 0.04;
        } else {
          const u = (k - 0.38) / 0.62;
          x = -0.06 + u * 0.44 + (rand() - 0.5) * 0.04;
          y = -0.24 + u * 0.52 + (rand() - 0.5) * 0.04;
        }
        col = rand() > 0.85 ? AMBER : EMERALD;
      }
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    colors[i * 3] = col[0];
    colors[i * 3 + 1] = col[1];
    colors[i * 3 + 2] = col[2];
    sizes[i] = sz;
  }

  return { positions, colors, sizes };
}
