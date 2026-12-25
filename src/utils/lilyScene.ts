import type { FlowerPalette, FlowerSpec } from '../data/flowers';

interface BloomColors {
  throat: string;
  mid: string;
  spot: string;
  rim: string;
  stamen: string;
  anther: string;
  glow: string;
}

interface PetalShape {
  cx: number;
  cy: number;
  angle: number;
  length: number;
  width: number;
  /** 0 = back layer, 1 = front layer */
  depth: number;
  curve: number;
  notch?: number;
  colorBase: string;
  colorMid: string;
  colorTip: string;
  rimColor: string;
  alpha: number;
  /** Special chalice placement for tulips */
  customOffsetX?: number;
  customOffsetY?: number;
  isVerticalCup?: boolean;
}

interface BloomParticle {
  cx: number;
  cy: number;
  lx: number;
  ly: number;
  isRim: boolean;
  isGlint: boolean;
  isAnther: boolean;
  depth: number;
  size: number;
  color: string;
  alpha: number;
  phase: number;
  speed: number;
}

interface StamenStrand {
  cx: number;
  cy: number;
  angle: number;
  length: number;
  bend: number;
  filamentColor: string;
  antherColor: string;
  size: number;
  phase: number;
}

interface StemPath {
  x0: number;
  y0: number;
  ctrlX: number;
  ctrlY: number;
  x1: number;
  y1: number;
  width: number;
  color: string;
}

interface LeafShape {
  x0: number;
  y0: number;
  angle: number;
  length: number;
  width: number;
  colorDark: string;
  colorMid: string;
  highlight: string;
}

interface StemParticle {
  x: number;
  y: number;
  size: number;
  color: string;
  alpha: number;
  phase: number;
}

interface RibbonStrand {
  phaseOffset: number;
  yRatio: number;
  amp: number;
  color: string;
  width: number;
}

interface RibbonParticle {
  baseX: number;
  baseY: number;
  size: number;
  color: string;
  alpha: number;
  phase: number;
  driftSpeed: number;
}

interface FloaterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  size: number;
  useTint: boolean;
  alpha: number;
  kind: 'sparkle' | 'petal' | 'mote';
  phase: number;
}

interface StarParticle {
  x: number;
  y: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  tint: string;
}

export interface LilySceneData {
  width: number;
  height: number;
  scale: number;
  flower: FlowerSpec;
  primaryCenter: { x: number; y: number };
  secondaryCenter: { x: number; y: number } | null;
  primaryPetals: PetalShape[];
  secondaryPetals: PetalShape[];
  primaryParticles: BloomParticle[];
  secondaryParticles: BloomParticle[];
  primaryStamens: StamenStrand[];
  secondaryStamens: StamenStrand[];
  stemPaths: StemPath[];
  leafShapes: LeafShape[];
  stems: StemParticle[];
  ribbonStrands: RibbonStrand[];
  ribbons: RibbonParticle[];
  floaters: FloaterParticle[];
  stars: StarParticle[];
}

function createRng(initialSeed: number): () => number {
  let seed = initialSeed % 2147483647;
  if (seed <= 0) seed += 2147483646;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function primaryColors(p: FlowerPalette): BloomColors {
  return {
    throat: p.throat,
    mid: p.mid,
    spot: p.spot,
    rim: p.rim,
    stamen: p.stamen,
    anther: p.anther,
    glow: p.glow,
  };
}

function secondaryColors(p: FlowerPalette): BloomColors {
  return {
    throat: p.secondaryThroat,
    mid: p.secondaryMid,
    spot: p.secondarySpot,
    rim: p.secondaryRim,
    stamen: p.stamen,
    anther: p.anther,
    glow: p.secondaryGlow,
  };
}

function tracePetalPath(
  ctx: CanvasRenderingContext2D,
  length: number,
  width: number,
  curve = 0,
  notch = 0,
): void {
  const halfW = width * 0.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  if (notch > 0) {
    ctx.bezierCurveTo(
      length * 0.34,
      -halfW * 1.18 + curve,
      length * 0.88,
      -halfW * 0.92 + curve,
      length,
      -halfW * 0.34 + curve,
    );
    ctx.quadraticCurveTo(
      length * (1 - notch),
      curve * 0.9,
      length,
      halfW * 0.34 + curve,
    );
    ctx.bezierCurveTo(
      length * 0.88,
      halfW * 0.92 + curve,
      length * 0.34,
      halfW * 1.18 + curve,
      0,
      0,
    );
  } else {
    ctx.bezierCurveTo(
      length * 0.32,
      -halfW * 1.05 + curve * 0.5,
      length * 0.72,
      -halfW * 0.78 + curve,
      length,
      curve * 1.15,
    );
    ctx.bezierCurveTo(
      length * 0.72,
      halfW * 0.78 + curve,
      length * 0.32,
      halfW * 1.05 + curve * 0.5,
      0,
      0,
    );
  }
  ctx.closePath();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rOuter: number,
  rInner: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x, y - rOuter);
  ctx.lineTo(x + rInner, y - rInner);
  ctx.lineTo(x + rOuter, y);
  ctx.lineTo(x + rInner, y + rInner);
  ctx.lineTo(x, y + rOuter);
  ctx.lineTo(x - rInner, y + rInner);
  ctx.lineTo(x - rOuter, y);
  ctx.lineTo(x - rInner, y - rInner);
  ctx.closePath();
  ctx.fill();
}

function pushStamens(
  stamens: StamenStrand[],
  pts: BloomParticle[],
  rand: () => number,
  cx: number,
  cy: number,
  radius: number,
  count: number,
  rotOffset: number,
  colors: BloomColors,
  sizeScale: number,
  lenRatio = 0.48,
): void {
  for (let st = 0; st < count; st++) {
    const a = (st / count) * Math.PI * 2 + rotOffset;
    const len = radius * lenRatio * (0.9 + rand() * 0.18);
    const bend = (rand() - 0.5) * 14 * sizeScale;
    stamens.push({
      cx,
      cy,
      angle: a,
      length: len,
      bend,
      filamentColor: colors.stamen,
      antherColor: colors.anther,
      size: 1.45 * sizeScale,
      phase: rand() * Math.PI * 2,
    });

    // Subtle pollen shimmer around anther tip
    const tx = Math.cos(a) * len - Math.sin(a) * bend * 0.25;
    const ty = (Math.sin(a) * len + Math.cos(a) * bend * 0.25) * 0.9;
    pts.push({
      cx,
      cy,
      lx: tx,
      ly: ty,
      isRim: true,
      isGlint: st % 2 === 0,
      isAnther: true,
      depth: 1,
      size: (1.55 + rand() * 0.55) * sizeScale,
      color: colors.anther,
      alpha: 0.96,
      phase: rand() * Math.PI * 2,
      speed: 1.4 + rand() * 1.1,
    });
  }
}

interface BuiltBloom {
  petals: PetalShape[];
  particles: BloomParticle[];
  stamens: StamenStrand[];
}

function buildBloomBySilhouette(
  rand: () => number,
  flower: FlowerSpec,
  cx: number,
  cy: number,
  radius: number,
  colors: BloomColors,
  rotOffset: number,
  sizeScale: number,
  density: number,
): BuiltBloom {
  const petals: PetalShape[] = [];
  const pts: BloomParticle[] = [];
  const stamens: StamenStrand[] = [];
  const scaleCount = (n: number) => Math.max(10, Math.round(n * density));

  const addParticle = (
    lx: number,
    ly: number,
    opts: {
      isRim?: boolean;
      isGlint?: boolean;
      depth?: number;
      size: number;
      color: string;
      alpha: number;
      speed?: number;
    },
  ) => {
    pts.push({
      cx,
      cy,
      lx,
      ly,
      isRim: opts.isRim ?? false,
      isGlint: opts.isGlint ?? false,
      isAnther: false,
      depth: opts.depth ?? 0.6,
      size: opts.size * sizeScale,
      color: opts.color,
      alpha: opts.alpha,
      phase: rand() * Math.PI * 2,
      speed: opts.speed ?? 0.9 + rand() * 1.5,
    });
  };

  switch (flower.silhouette) {
    case 'lily': {
      // 3 outer tepals + 3 inner fuller tepals with recurved pointed tips & luminous mid-ribs
      for (let p = 0; p < 6; p++) {
        const isFront = p % 2 === 1;
        const baseAngle = (p / 6) * Math.PI * 2 + rotOffset;
        const len = radius * (isFront ? 1.04 : 0.96);
        const w = radius * (isFront ? 0.54 : 0.46);
        const curve = (p % 2 === 0 ? 1 : -1) * radius * 0.04;

        petals.push({
          cx,
          cy,
          angle: baseAngle,
          length: len,
          width: w,
          depth: isFront ? 1 : 0,
          curve,
          colorBase: colors.throat,
          colorMid: colors.mid,
          colorTip: colors.rim,
          rimColor: colors.rim,
          alpha: isFront ? 0.42 : 0.3,
        });

        const samples = scaleCount(185);
        for (let s = 0; s < samples; s++) {
          const isRim = s < samples * 0.3;
          const v = isRim ? 0.72 + rand() * 0.28 : Math.pow(rand(), 0.62);
          const u = rand() * 2 - 1;
          const widthFactor = Math.sin(v * Math.PI) * (1 - 0.18 * v);
          const r = len * (0.1 + 0.9 * v);
          const theta = baseAngle + u * (isFront ? 0.32 : 0.28) * widthFactor;
          const isMidRib = Math.abs(u) < 0.07 && v > 0.12 && v < 0.9;
          const isSpot = !isRim && v > 0.2 && v < 0.64 && rand() < 0.11;
          const isTipGlint = isRim && v > 0.95 && Math.abs(u) < 0.22 && rand() < 0.28;

          addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.9, {
            isRim: isRim || isMidRib,
            isGlint: isTipGlint,
            depth: isFront ? 1 : 0.35,
            size: isTipGlint
              ? 1.55
              : isRim
                ? 0.62 + rand() * 0.78
                : isSpot
                  ? 1.08
                  : 0.52 + rand() * 0.68,
            color: isRim || isMidRib
              ? colors.rim
              : isSpot
                ? colors.spot
                : v < 0.36
                  ? colors.throat
                  : colors.mid,
            alpha: isRim
              ? 0.68 + rand() * 0.32
              : isMidRib
                ? 0.85
                : isSpot
                  ? 0.9
                  : 0.38 + rand() * 0.44,
          });
        }
      }
      pushStamens(
        stamens,
        pts,
        rand,
        cx,
        cy,
        radius,
        6,
        rotOffset + Math.PI / 6,
        colors,
        sizeScale,
        0.52,
      );
      break;
    }

    case 'lotus': {
      const tiers = [
        { count: 10, rad: 1.06, width: 0.46, off: rotOffset, s: 105, depth: 0, alpha: 0.28 },
        { count: 8, rad: 0.82, width: 0.44, off: rotOffset + Math.PI / 8, s: 95, depth: 0.5, alpha: 0.36 },
        { count: 6, rad: 0.56, width: 0.42, off: rotOffset + 0.16, s: 80, depth: 1, alpha: 0.44 },
      ];
      for (let ti = 0; ti < tiers.length; ti++) {
        const tier = tiers[ti];
        const samples = scaleCount(tier.s);
        for (let p = 0; p < tier.count; p++) {
          const baseAngle = (p / tier.count) * Math.PI * 2 + tier.off;
          petals.push({
            cx,
            cy,
            angle: baseAngle,
            length: radius * tier.rad,
            width: radius * tier.width,
            depth: tier.depth,
            curve: 0,
            colorBase: ti === 2 ? colors.anther : colors.throat,
            colorMid: colors.mid,
            colorTip: colors.rim,
            rimColor: colors.rim,
            alpha: tier.alpha,
          });

          for (let s = 0; s < samples; s++) {
            const isRim = s < samples * 0.3;
            const v = isRim ? 0.78 + rand() * 0.22 : Math.pow(rand(), 0.7);
            const u = rand() * 2 - 1;
            const wf = Math.sin(Math.pow(v, 0.75) * Math.PI);
            const r = radius * tier.rad * (0.12 + 0.88 * v);
            const theta = baseAngle + u * 0.3 * wf;
            const isVein = Math.abs(u) < 0.05 && v > 0.2 && v < 0.88;
            addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.86, {
              isRim: isRim || isVein || (ti === 2 && v > 0.78),
              isGlint: isRim && v > 0.94 && rand() < 0.2,
              depth: tier.depth,
              size: isRim ? 0.68 + rand() * 0.68 : 0.52 + rand() * 0.62,
              color: isRim
                ? colors.rim
                : ti === 2 && v < 0.42
                  ? colors.anther
                  : v < 0.36
                    ? colors.throat
                    : colors.mid,
              alpha: isRim ? 0.74 + rand() * 0.26 : 0.35 + rand() * 0.42,
            });
          }
        }
      }
      const coreDots = scaleCount(68);
      for (let i = 0; i < coreDots; i++) {
        const a = i * 2.39996;
        const rr = Math.sqrt(i / coreDots) * radius * 0.17;
        addParticle(Math.cos(a) * rr, Math.sin(a) * rr * 0.84, {
          isRim: true,
          isGlint: i % 16 === 0,
          depth: 1,
          size: 0.9 + rand() * 0.7,
          color: colors.anther,
          alpha: 0.82 + rand() * 0.18,
          speed: 1.6 + rand(),
        });
      }
      break;
    }

    case 'sakura': {
      for (let p = 0; p < 5; p++) {
        const baseAngle = (p / 5) * Math.PI * 2 + rotOffset;
        petals.push({
          cx,
          cy,
          angle: baseAngle,
          length: radius * 1.02,
          width: radius * 0.76,
          depth: p % 2 === 0 ? 0.8 : 1,
          curve: 0,
          notch: 0.2,
          colorBase: colors.throat,
          colorMid: colors.mid,
          colorTip: colors.rim,
          rimColor: colors.rim,
          alpha: 0.36,
        });

        const samples = scaleCount(205);
        for (let s = 0; s < samples; s++) {
          const isRim = s < samples * 0.28;
          const u = rand() * 2 - 1;
          const notch = 1 - 0.18 * Math.exp(-Math.pow(u * 4.5, 2));
          const v = isRim ? notch * (0.85 + rand() * 0.15) : Math.pow(rand(), 0.62) * notch;
          const wf = Math.pow(Math.sin(Math.min(1, v / notch) * Math.PI * 0.92), 0.72);
          const r = radius * (0.1 + 0.92 * v);
          const theta = baseAngle + u * 0.46 * wf;
          const isVein = Math.abs(u) < 0.05 && v < 0.6 && rand() < 0.4;
          addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.92, {
            isRim: isRim || isVein,
            isGlint: isRim && Math.abs(u) > 0.28 && v > notch * 0.94 && rand() < 0.16,
            depth: p % 2 === 0 ? 0.7 : 1,
            size: isRim ? 0.64 + rand() * 0.72 : 0.52 + rand() * 0.65,
            color: isRim ? colors.rim : v < 0.3 ? colors.throat : isVein ? colors.spot : colors.mid,
            alpha: isRim ? 0.72 + rand() * 0.28 : 0.38 + rand() * 0.42,
          });
        }
      }
      pushStamens(stamens, pts, rand, cx, cy, radius, 14, rotOffset, colors, sizeScale, 0.36);
      break;
    }

    case 'dahlia': {
      const tiers = [
        { count: 16, rad: 1.06, width: 0.28, off: rotOffset, s: 56, depth: 0, alpha: 0.26 },
        { count: 14, rad: 0.82, width: 0.26, off: rotOffset + 0.22, s: 48, depth: 0.5, alpha: 0.34 },
        { count: 10, rad: 0.56, width: 0.24, off: rotOffset + 0.44, s: 40, depth: 1, alpha: 0.42 },
      ];
      for (let ti = 0; ti < tiers.length; ti++) {
        const tier = tiers[ti];
        const samples = scaleCount(tier.s);
        for (let p = 0; p < tier.count; p++) {
          const baseAngle = (p / tier.count) * Math.PI * 2 + tier.off;
          petals.push({
            cx,
            cy,
            angle: baseAngle,
            length: radius * tier.rad,
            width: radius * tier.width,
            depth: tier.depth,
            curve: 0,
            colorBase: colors.spot,
            colorMid: ti === 2 ? colors.throat : colors.mid,
            colorTip: colors.rim,
            rimColor: colors.rim,
            alpha: tier.alpha,
          });
          for (let s = 0; s < samples; s++) {
            const isRim = s < samples * 0.34;
            const v = isRim ? 0.8 + rand() * 0.2 : rand();
            const u = rand() * 2 - 1;
            const w = (1 - v) * 0.78 + 0.14;
            const r = radius * tier.rad * (0.14 + 0.86 * v);
            const theta = baseAngle + u * 0.16 * w;
            addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.94, {
              isRim,
              isGlint: isRim && v > 0.94 && rand() < 0.14,
              depth: tier.depth,
              size: isRim ? 0.68 + rand() * 0.64 : 0.52 + rand() * 0.58,
              color: isRim ? colors.rim : ti === 2 ? colors.throat : v < 0.42 ? colors.spot : colors.mid,
              alpha: isRim ? 0.75 + rand() * 0.25 : 0.34 + rand() * 0.4,
            });
          }
        }
      }
      const centerCount = scaleCount(55);
      for (let i = 0; i < centerCount; i++) {
        const a = i * 2.39996;
        const rr = Math.sqrt(i / centerCount) * radius * 0.18;
        addParticle(Math.cos(a) * rr, Math.sin(a) * rr * 0.92, {
          isRim: true,
          isGlint: i % 14 === 0,
          depth: 1,
          size: 0.85 + rand() * 0.65,
          color: colors.anther,
          alpha: 0.88,
          speed: 1.6 + rand(),
        });
      }
      break;
    }

    case 'rose': {
      const petalTotal = 26;
      const samples = scaleCount(42);
      const goldenAngle = 2.39996;
      for (let p = 0; p < petalTotal; p++) {
        const t = p / (petalTotal - 1);
        const baseAngle = p * goldenAngle + rotOffset;
        const outerR = radius * (0.24 + 0.82 * Math.pow(t, 0.72));
        petals.push({
          cx,
          cy,
          angle: baseAngle,
          length: outerR,
          width: outerR * (0.72 + t * 0.16),
          depth: t,
          curve: 0,
          notch: 0.06,
          colorBase: colors.spot,
          colorMid: t < 0.5 ? colors.throat : colors.mid,
          colorTip: colors.rim,
          rimColor: colors.rim,
          alpha: 0.28 + t * 0.16,
        });

        const arcSpan = 0.62 + t * 0.34;
        for (let s = 0; s < samples; s++) {
          const isRim = s < samples * 0.4;
          const u = rand() * 2 - 1;
          const radialFill = isRim ? 0.88 + rand() * 0.12 : 0.44 + rand() * 0.54;
          const cupCurve = 1 - 0.16 * u * u;
          const rr = outerR * radialFill * cupCurve;
          const theta = baseAngle + u * arcSpan * (0.5 + 0.5 * radialFill);
          addParticle(Math.cos(theta) * rr, Math.sin(theta) * rr * 0.9, {
            isRim: isRim && t > 0.18,
            isGlint: isRim && t > 0.65 && Math.abs(u) < 0.3 && rand() < 0.16,
            depth: t,
            size: isRim ? 0.68 + rand() * 0.72 : 0.54 + rand() * 0.6,
            color: isRim && t > 0.38 ? colors.rim : t < 0.34 ? colors.spot : t < 0.65 ? colors.throat : colors.mid,
            alpha: isRim ? 0.76 + rand() * 0.24 : 0.36 + rand() * 0.4,
          });
        }
      }
      break;
    }

    case 'orchid': {
      const sepals = [
        { angle: -Math.PI / 2, len: 0.96, width: 0.4, s: 120, isLip: false, depth: 0 },
        { angle: Math.PI * 0.82, len: 0.86, width: 0.38, s: 110, isLip: false, depth: 0 },
        { angle: Math.PI * 0.18, len: 0.86, width: 0.38, s: 110, isLip: false, depth: 0 },
        { angle: Math.PI * 1.06, len: 1.04, width: 0.74, s: 185, isLip: false, depth: 0.7 },
        { angle: -Math.PI * 0.06, len: 1.04, width: 0.74, s: 185, isLip: false, depth: 0.7 },
        { angle: Math.PI / 2, len: 0.72, width: 0.66, s: 165, isLip: true, depth: 1 },
      ];
      for (let i = 0; i < sepals.length; i++) {
        const sp = sepals[i];
        petals.push({
          cx,
          cy,
          angle: sp.angle,
          length: radius * sp.len,
          width: radius * sp.width,
          depth: sp.depth,
          curve: 0,
          notch: sp.isLip ? 0.12 : 0,
          colorBase: sp.isLip ? colors.spot : colors.throat,
          colorMid: sp.isLip ? colors.throat : colors.mid,
          colorTip: sp.isLip ? colors.anther : colors.rim,
          rimColor: sp.isLip ? colors.anther : colors.rim,
          alpha: sp.isLip ? 0.5 : sp.depth > 0 ? 0.4 : 0.28,
        });
        const samples = scaleCount(sp.s);
        for (let s = 0; s < samples; s++) {
          const isRim = s < samples * 0.28;
          const v = isRim ? 0.84 + rand() * 0.16 : Math.pow(rand(), 0.65);
          const u = rand() * 2 - 1;
          const wf = Math.sin(v * Math.PI) * (sp.isLip ? 1.15 : 1);
          const r = radius * sp.len * (0.08 + 0.92 * v);
          const theta = sp.angle + u * sp.width * 0.58 * wf;
          const isSpot = sp.isLip ? rand() < 0.3 : v < 0.48 && rand() < 0.12;
          addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.9, {
            isRim: isRim || (sp.isLip && v > 0.72),
            isGlint: isRim && v > 0.92 && rand() < 0.22,
            depth: sp.depth,
            size: isRim ? 0.7 + rand() * 0.7 : isSpot ? 1.05 : 0.54 + rand() * 0.68,
            color: sp.isLip
              ? isSpot
                ? colors.anther
                : v < 0.45
                  ? colors.spot
                  : colors.throat
              : isRim
                ? colors.rim
                : isSpot
                  ? colors.spot
                  : v < 0.35
                    ? colors.throat
                    : colors.mid,
            alpha: isRim ? 0.76 + rand() * 0.24 : 0.4 + rand() * 0.44,
          });
        }
      }
      addParticle(0, 0, {
        isRim: true,
        isGlint: true,
        depth: 1,
        size: 1.9,
        color: colors.anther,
        alpha: 0.98,
      });
      break;
    }

    case 'sunburst': {
      const rayCount = 18;
      for (let layer = 0; layer < 2; layer++) {
        const off = rotOffset + (layer * Math.PI) / rayCount;
        const rLen = layer === 0 ? 1.08 : 0.92;
        const samples = scaleCount(34);
        for (let p = 0; p < rayCount; p++) {
          const baseAngle = (p / rayCount) * Math.PI * 2 + off;
          petals.push({
            cx,
            cy,
            angle: baseAngle,
            length: radius * rLen,
            width: radius * 0.16,
            depth: layer === 0 ? 0.3 : 0.8,
            curve: 0,
            colorBase: colors.throat,
            colorMid: colors.mid,
            colorTip: colors.rim,
            rimColor: colors.rim,
            alpha: layer === 0 ? 0.3 : 0.38,
          });
          for (let s = 0; s < samples; s++) {
            const isRim = s < samples * 0.32;
            const v = isRim ? 0.76 + rand() * 0.24 : rand();
            const u = rand() * 2 - 1;
            const w = Math.sin(v * Math.PI) * 0.08;
            const r = radius * (0.28 + (rLen - 0.28) * v);
            const theta = baseAngle + u * w;
            addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.94, {
              isRim,
              isGlint: isRim && v > 0.95 && p % 3 === 0 && rand() < 0.25,
              depth: layer === 0 ? 0.3 : 0.8,
              size: isRim ? 0.68 + rand() * 0.62 : 0.5 + rand() * 0.6,
              color: isRim ? colors.rim : v < 0.32 ? colors.throat : colors.mid,
              alpha: isRim ? 0.78 + rand() * 0.22 : 0.38 + rand() * 0.42,
            });
          }
        }
      }
      const discCount = scaleCount(190);
      for (let i = 0; i < discCount; i++) {
        const frac = i / discCount;
        const rr = Math.sqrt(frac) * radius * 0.29;
        const a = i * 2.39996;
        addParticle(Math.cos(a) * rr, Math.sin(a) * rr * 0.92, {
          isRim: frac > 0.75 || rand() > 0.72,
          isGlint: frac > 0.82 && i % 19 === 0,
          depth: 1,
          size: 0.75 + (1 - frac) * 0.6,
          color: frac < 0.42 ? colors.spot : colors.anther,
          alpha: 0.78 + rand() * 0.22,
          speed: 1.4 + rand(),
        });
      }
      break;
    }

    case 'iris': {
      const standards = [-Math.PI / 2, -Math.PI / 2 + 0.58, -Math.PI / 2 - 0.58];
      const falls = [Math.PI / 2, Math.PI * 0.84, Math.PI * 0.16];
      for (let i = 0; i < standards.length; i++) {
        const a = standards[i];
        const len = radius * (i === 0 ? 1.02 : 0.84);
        petals.push({
          cx,
          cy,
          angle: a,
          length: len,
          width: radius * 0.52,
          depth: i === 0 ? 0.7 : 0.2,
          curve: 0,
          colorBase: colors.throat,
          colorMid: colors.mid,
          colorTip: colors.rim,
          rimColor: colors.rim,
          alpha: 0.38,
        });
        const samples = scaleCount(125);
        for (let s = 0; s < samples; s++) {
          const isRim = s < samples * 0.28;
          const v = isRim ? 0.84 + rand() * 0.16 : Math.pow(rand(), 0.7);
          const u = rand() * 2 - 1;
          const wf = Math.sin(Math.pow(v, 0.75) * Math.PI);
          const r = len * (0.08 + 0.92 * v);
          const theta = a + u * 0.28 * wf;
          addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.94, {
            isRim,
            isGlint: isRim && v > 0.94 && rand() < 0.2,
            depth: 0.4,
            size: isRim ? 0.7 + rand() * 0.68 : 0.52 + rand() * 0.62,
            color: isRim ? colors.rim : v < 0.35 ? colors.throat : colors.mid,
            alpha: isRim ? 0.72 + rand() * 0.28 : 0.36 + rand() * 0.42,
          });
        }
      }
      for (let i = 0; i < falls.length; i++) {
        const a = falls[i];
        const len = radius * (i === 0 ? 0.96 : 0.9);
        petals.push({
          cx,
          cy,
          angle: a,
          length: len,
          width: radius * 0.66,
          depth: 1,
          curve: 0,
          colorBase: colors.spot,
          colorMid: colors.throat,
          colorTip: colors.rim,
          rimColor: colors.rim,
          alpha: 0.44,
        });
        const samples = scaleCount(155);
        for (let s = 0; s < samples; s++) {
          const isRim = s < samples * 0.28;
          const v = isRim ? 0.86 + rand() * 0.14 : Math.pow(rand(), 0.65);
          const u = rand() * 2 - 1;
          const isCrest = Math.abs(u) < 0.12 && v > 0.14 && v < 0.6;
          const wf = Math.sin(v * Math.PI) * 1.12;
          const r = len * (0.08 + 0.92 * v);
          const theta = a + u * 0.36 * wf;
          addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.96, {
            isRim: isRim || isCrest,
            isGlint: isCrest && rand() < 0.25,
            depth: 1,
            size: isCrest ? 1.05 : isRim ? 0.7 + rand() * 0.68 : 0.54 + rand() * 0.65,
            color: isCrest ? colors.anther : isRim ? colors.rim : v < 0.38 ? colors.spot : colors.throat,
            alpha: isCrest ? 0.95 : isRim ? 0.74 + rand() * 0.26 : 0.4 + rand() * 0.42,
          });
        }
      }
      break;
    }

    case 'hibiscus': {
      for (let p = 0; p < 5; p++) {
        const baseAngle = (p / 5) * Math.PI * 2 + rotOffset;
        petals.push({
          cx,
          cy,
          angle: baseAngle,
          length: radius * 1.02,
          width: radius * 0.88,
          depth: p % 2 === 0 ? 0.5 : 1,
          curve: 0,
          notch: 0.05,
          colorBase: colors.spot,
          colorMid: colors.mid,
          colorTip: colors.rim,
          rimColor: colors.rim,
          alpha: 0.38,
        });
        const samples = scaleCount(205);
        for (let s = 0; s < samples; s++) {
          const isRim = s < samples * 0.26;
          const u = rand() * 2 - 1;
          const ruffle = 1 + 0.07 * Math.sin(u * Math.PI * 3);
          const v = isRim ? (0.87 + rand() * 0.13) * ruffle : Math.pow(rand(), 0.6) * ruffle;
          const wf = Math.pow(v, 0.65);
          const r = radius * (0.08 + 0.92 * v);
          const theta = baseAngle + u * 0.56 * wf;
          const isHeart = v < 0.34;
          const isVein = Math.abs(u) < 0.05 || (Math.abs(Math.abs(u) - 0.35) < 0.04 && v > 0.22 && v < 0.8);
          addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.9, {
            isRim: isRim || (isVein && rand() > 0.4),
            isGlint: isRim && v > 0.95 && rand() < 0.15,
            depth: p % 2 === 0 ? 0.5 : 1,
            size: isRim ? 0.68 + rand() * 0.68 : 0.54 + rand() * 0.66,
            color: isRim ? colors.rim : isHeart ? colors.spot : isVein ? colors.throat : colors.mid,
            alpha: isRim ? 0.72 + rand() * 0.28 : 0.38 + rand() * 0.44,
          });
        }
      }
      // Graceful curved staminal column
      const colSteps = scaleCount(44);
      for (let i = 0; i < colSteps; i++) {
        const t = i / colSteps;
        const isPollen = t > 0.52 && rand() > 0.25;
        const spread = isPollen ? (rand() - 0.5) * 14 : (rand() - 0.5) * 2.5;
        addParticle(
          t * radius * 0.32 + spread * 0.55 * sizeScale,
          -t * radius * 0.58 + spread * 0.4 * sizeScale,
          {
            isRim: isPollen || t > 0.9,
            isGlint: t > 0.92 && i % 2 === 0,
            depth: 1,
            size: isPollen ? 1.15 : 0.7,
            color: isPollen ? colors.anther : colors.rim,
            alpha: 0.92,
            speed: 1.5 + rand(),
          },
        );
      }
      break;
    }

    case 'tulip': {
      const lobes = [
        { angle: -Math.PI / 2 - 0.3, len: 0.98, width: 0.54, depth: 0.1, alpha: 0.32, ox: -0.14 },
        { angle: -Math.PI / 2 + 0.3, len: 0.98, width: 0.54, depth: 0.1, alpha: 0.32, ox: 0.14 },
        { angle: -Math.PI / 2, len: 1.06, width: 0.64, depth: 0.4, alpha: 0.36, ox: 0 },
        { angle: -Math.PI / 2 - 0.14, len: 0.94, width: 0.6, depth: 0.9, alpha: 0.42, ox: -0.06 },
        { angle: -Math.PI / 2 + 0.14, len: 0.94, width: 0.6, depth: 0.9, alpha: 0.42, ox: 0.06 },
      ];
      for (let li = 0; li < lobes.length; li++) {
        const lobe = lobes[li];
        petals.push({
          cx: cx + lobe.ox * radius,
          cy: cy + radius * 0.44,
          angle: lobe.angle,
          length: radius * lobe.len,
          width: radius * lobe.width,
          depth: lobe.depth,
          curve: 0,
          colorBase: colors.spot,
          colorMid: lobe.depth > 0.5 ? colors.mid : colors.throat,
          colorTip: colors.rim,
          rimColor: colors.rim,
          alpha: lobe.alpha,
        });
        const samples = scaleCount(180);
        for (let s = 0; s < samples; s++) {
          const isRim = s < samples * 0.3;
          const v = isRim ? 0.8 + rand() * 0.2 : Math.pow(rand(), 0.68);
          const u = rand() * 2 - 1;
          const cupWidth = Math.sin(Math.pow(v, 0.7) * Math.PI) * radius * lobe.width * 0.55;
          const lx =
            lobe.ox * radius * (1 + 0.7 * Math.sin(v * Math.PI * 0.75)) +
            u * cupWidth +
            Math.cos(lobe.angle) * radius * 0.7 * v;
          const ly = radius * (0.44 - v * lobe.len * 0.95);
          addParticle(lx, ly, {
            isRim: isRim || (Math.abs(u) > 0.88 && v > 0.25),
            isGlint: isRim && v > 0.94 && rand() < 0.2,
            depth: lobe.depth,
            size: isRim ? 0.7 + rand() * 0.7 : 0.54 + rand() * 0.64,
            color: isRim ? colors.rim : v < 0.28 ? colors.spot : lobe.depth > 0.5 ? colors.mid : colors.throat,
            alpha: isRim ? 0.76 + rand() * 0.24 : 0.36 + rand() * 0.42,
          });
        }
      }
      break;
    }

    case 'poppy': {
      for (let p = 0; p < 4; p++) {
        const baseAngle = (p / 4) * Math.PI * 2 + rotOffset;
        petals.push({
          cx,
          cy,
          angle: baseAngle,
          length: radius * 1.04,
          width: radius * 1.12,
          depth: p % 2 === 0 ? 0.4 : 1,
          curve: 0,
          notch: 0.05,
          colorBase: colors.spot,
          colorMid: colors.mid,
          colorTip: colors.rim,
          rimColor: colors.rim,
          alpha: 0.34,
        });
        const samples = scaleCount(235);
        for (let s = 0; s < samples; s++) {
          const isRim = s < samples * 0.24;
          const u = rand() * 2 - 1;
          const crinkle = 1 + 0.06 * Math.sin(u * 9 + p);
          const v = isRim ? (0.88 + rand() * 0.12) * crinkle : Math.pow(rand(), 0.58) * crinkle;
          const r = radius * (0.14 + 0.88 * v);
          const theta = baseAngle + u * 0.7 * (0.45 + 0.55 * v);
          const isDarkBlotch = v > 0.16 && v < 0.38;
          addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.9, {
            isRim,
            isGlint: isRim && v > 0.96 && rand() < 0.16,
            depth: p % 2 === 0 ? 0.4 : 1,
            size: isRim ? 0.72 + rand() * 0.68 : 0.56 + rand() * 0.66,
            color: isRim ? colors.rim : isDarkBlotch ? colors.spot : v < 0.5 ? colors.throat : colors.mid,
            alpha: isRim ? 0.74 + rand() * 0.26 : isDarkBlotch ? 0.72 : 0.36 + rand() * 0.42,
          });
        }
      }
      const crownCount = scaleCount(78);
      for (let i = 0; i < crownCount; i++) {
        const a = (i / crownCount) * Math.PI * 2;
        const rr = radius * (0.14 + rand() * 0.1);
        addParticle(Math.cos(a) * rr, Math.sin(a) * rr * 0.9, {
          isRim: true,
          isGlint: i % 10 === 0,
          depth: 1,
          size: 0.8 + rand() * 0.65,
          color: i % 3 === 0 ? colors.anther : colors.stamen,
          alpha: 0.9,
          speed: 1.5 + rand(),
        });
      }
      break;
    }

    case 'stargaze': {
      for (let layer = 0; layer < 2; layer++) {
        const off = rotOffset + (layer * Math.PI) / 8;
        const radMult = layer === 0 ? 1.06 : 0.78;
        const samples = scaleCount(110);
        for (let p = 0; p < 8; p++) {
          const baseAngle = (p / 8) * Math.PI * 2 + off;
          petals.push({
            cx,
            cy,
            angle: baseAngle,
            length: radius * radMult,
            width: radius * (layer === 0 ? 0.38 : 0.28),
            depth: layer === 0 ? 0.2 : 0.9,
            curve: 0,
            colorBase: colors.spot,
            colorMid: layer === 1 ? colors.throat : colors.mid,
            colorTip: colors.rim,
            rimColor: colors.rim,
            alpha: layer === 0 ? 0.3 : 0.42,
          });
          for (let s = 0; s < samples; s++) {
            const isRim = s < samples * 0.34;
            const v = isRim ? 0.8 + rand() * 0.2 : Math.pow(rand(), 0.72);
            const u = rand() * 2 - 1;
            const w = Math.pow(1 - v, 0.7) * 0.22 * (layer === 0 ? 1 : 0.85);
            const r = radius * radMult * (0.1 + 0.9 * v);
            const theta = baseAngle + u * w;
            addParticle(Math.cos(theta) * r, Math.sin(theta) * r * 0.92, {
              isRim,
              isGlint: isRim && v > 0.93 && rand() < 0.25,
              depth: layer === 0 ? 0.2 : 0.9,
              size: isRim ? 0.7 + rand() * 0.72 : 0.52 + rand() * 0.62,
              color: isRim ? colors.rim : layer === 1 ? colors.throat : v < 0.38 ? colors.spot : colors.mid,
              alpha: isRim ? 0.78 + rand() * 0.22 : 0.35 + rand() * 0.42,
            });
          }
        }
      }
      pushStamens(stamens, pts, rand, cx, cy, radius, 16, rotOffset + 0.1, colors, sizeScale, 0.44);
      break;
    }
  }

  petals.sort((a, b) => a.depth - b.depth);
  return { petals, particles: pts, stamens };
}

function buildStemParticles(
  rand: () => number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ctrlX: number,
  ctrlY: number,
  count: number,
  thickness: number,
  sizeScale: number,
  greens: [string, string, string, string],
): StemParticle[] {
  const pts: StemParticle[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const inv = 1 - t;
    const spread = thickness * (1 - t * 0.3);
    const x =
      inv * inv * x0 + 2 * inv * t * ctrlX + t * t * x1 + (rand() - 0.5) * spread;
    const y =
      inv * inv * y0 + 2 * inv * t * ctrlY + t * t * y1 + (rand() - 0.5) * spread;
    pts.push({
      x,
      y,
      size: (0.62 + rand() * 0.95) * sizeScale,
      color: greens[Math.floor(rand() * greens.length)],
      alpha: 0.38 + rand() * 0.5,
      phase: rand() * Math.PI * 2,
    });
  }
  return pts;
}

function buildLanceLeaf(
  rand: () => number,
  x0: number,
  y0: number,
  angle: number,
  length: number,
  count: number,
  sizeScale: number,
  greens: [string, string, string, string],
  highlight: string,
): { shape: LeafShape; particles: StemParticle[] } {
  const pts: StemParticle[] = [];
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const width = length * 0.42;

  for (let i = 0; i < count; i++) {
    const u = rand();
    const halfW = Math.sin(u * Math.PI) * length * 0.21;
    const v = (rand() * 2 - 1) * halfW;
    const lx = u * length;
    const ly = v;
    const isVein =
      Math.abs(v) < 1.05 * sizeScale || Math.abs(Math.abs(v) - halfW) < 1.15 * sizeScale;
    pts.push({
      x: x0 + lx * cosA - ly * sinA,
      y: y0 + lx * sinA + ly * cosA,
      size: (isVein ? 0.78 + rand() * 0.62 : 0.52 + rand() * 0.65) * sizeScale,
      color: isVein ? highlight : greens[Math.floor(rand() * greens.length)],
      alpha: isVein ? 0.66 + rand() * 0.34 : 0.28 + rand() * 0.42,
      phase: rand() * Math.PI * 2,
    });
  }

  return {
    shape: {
      x0,
      y0,
      angle,
      length,
      width,
      colorDark: greens[2],
      colorMid: greens[0],
      highlight,
    },
    particles: pts,
  };
}

function buildRibbonParticles(
  rand: () => number,
  width: number,
  height: number,
  count: number,
  sizeScale: number,
  palette: FlowerPalette,
): { strands: RibbonStrand[]; particles: RibbonParticle[] } {
  const strands: RibbonStrand[] = [
    { phaseOffset: 0, yRatio: 0.58, amp: 28 * sizeScale, color: palette.ribbonA, width: 14 * sizeScale },
    { phaseOffset: 1.15, yRatio: 0.63, amp: 24 * sizeScale, color: palette.ribbonB, width: 10 * sizeScale },
    { phaseOffset: 2.3, yRatio: 0.68, amp: 20 * sizeScale, color: '#FFFFFF', width: 4 * sizeScale },
  ];

  const pts: RibbonParticle[] = [];
  for (let i = 0; i < count; i++) {
    const strand = i % 3;
    const t = rand();
    const x = t * width;
    const wave = Math.sin(t * Math.PI * 2.3 + strands[strand].phaseOffset) * strands[strand].amp;
    const y =
      height * strands[strand].yRatio +
      (t - 0.5) * 48 * sizeScale +
      wave +
      (rand() - 0.5) * 14 * sizeScale;
    pts.push({
      baseX: x,
      baseY: y,
      size: (0.5 + rand() * 1.15) * sizeScale,
      color: strands[strand].color,
      alpha: 0.18 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
      driftSpeed: (9 + rand() * 15) * sizeScale,
    });
  }
  return { strands, particles: pts };
}

function buildFloatingPetals(
  rand: () => number,
  width: number,
  height: number,
  count: number,
  sizeScale: number,
): FloaterParticle[] {
  const pts: FloaterParticle[] = [];
  for (let i = 0; i < count; i++) {
    const roll = rand();
    const kind = roll > 0.58 ? 'sparkle' : roll > 0.25 ? 'petal' : 'mote';
    pts.push({
      x: rand() * width,
      y: rand() * height,
      vx: (rand() - 0.5) * 10,
      vy: -6 - rand() * 12,
      rot: rand() * Math.PI * 2,
      vRot: (rand() - 0.5) * 1.1,
      size: (kind === 'mote' ? 1.2 + rand() * 1.6 : 2.0 + rand() * 2.8) * sizeScale,
      useTint: rand() > 0.38,
      alpha: kind === 'mote' ? 0.32 + rand() * 0.35 : 0.45 + rand() * 0.45,
      kind,
      phase: rand() * Math.PI * 2,
    });
  }
  return pts;
}

function buildStarfield(
  rand: () => number,
  width: number,
  height: number,
  count: number,
  palette: FlowerPalette,
): StarParticle[] {
  const stars: StarParticle[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand() * width,
      y: rand() * height * 0.88,
      size: 0.55 + rand() * 1.15,
      alpha: 0.16 + rand() * 0.42,
      phase: rand() * Math.PI * 2,
      speed: 0.7 + rand() * 1.8,
      tint: i % 5 === 0 ? palette.rim : '#FFFFFF',
    });
  }
  return stars;
}

export function buildFlowerScene(
  width: number,
  height: number,
  flower: FlowerSpec,
): LilySceneData {
  const rand = createRng(flower.seed);
  const scale = Math.max(0.8, Math.min(width / 350, height / 380, 1.45));
  const sizeScale = 0.85 + (scale - 0.85) * 0.5;
  const midX = width * 0.5;
  const palette = flower.palette;

  const hasTwin = flower.hasTwin;
  const primaryCenter = hasTwin
    ? { x: midX - 31.5 * scale, y: height * 0.36 }
    : { x: midX, y: height * 0.41 };
  const secondaryCenter = hasTwin
    ? { x: midX + 59.5 * scale, y: height * 0.54 }
    : null;

  const primaryBuilt = buildBloomBySilhouette(
    rand,
    flower,
    primaryCenter.x,
    primaryCenter.y,
    (hasTwin ? 74 : 88) * scale,
    primaryColors(palette),
    flower.rotOffset,
    sizeScale,
    1,
  );

  const secondaryBuilt = secondaryCenter
    ? buildBloomBySilhouette(
        rand,
        flower,
        secondaryCenter.x,
        secondaryCenter.y,
        59 * scale,
        secondaryColors(palette),
        flower.rotOffset + 0.55,
        sizeScale,
        0.92,
      )
    : { petals: [], particles: [], stamens: [] };

  const stemPaths: StemPath[] = [];
  const leafShapes: LeafShape[] = [];
  const stems: StemParticle[] = [];

  if (hasTwin && secondaryCenter) {
    stemPaths.push(
      {
        x0: primaryCenter.x,
        y0: primaryCenter.y + 28 * scale,
        ctrlX: midX - 14 * scale,
        ctrlY: height * 0.7,
        x1: midX - 49 * scale,
        y1: height * 0.96,
        width: 3.2 * scale,
        color: palette.stemGreens[1],
      },
      {
        x0: secondaryCenter.x,
        y0: secondaryCenter.y + 24 * scale,
        ctrlX: midX + 42 * scale,
        ctrlY: height * 0.78,
        x1: midX + 84 * scale,
        y1: height * 0.96,
        width: 2.8 * scale,
        color: palette.stemGreens[1],
      },
    );

    stems.push(
      ...buildStemParticles(
        rand,
        primaryCenter.x,
        primaryCenter.y + 28 * scale,
        midX - 49 * scale,
        height * 0.96,
        midX - 14 * scale,
        height * 0.7,
        200,
        4.6 * scale,
        sizeScale,
        palette.stemGreens,
      ),
      ...buildStemParticles(
        rand,
        secondaryCenter.x,
        secondaryCenter.y + 24 * scale,
        midX + 84 * scale,
        height * 0.96,
        midX + 42 * scale,
        height * 0.78,
        165,
        4.2 * scale,
        sizeScale,
        palette.stemGreens,
      ),
    );

    const leaves = [
      buildLanceLeaf(rand, midX - 28 * scale, height * 0.66, -2.55, 62 * scale, 95, sizeScale, palette.stemGreens, palette.leafHighlight),
      buildLanceLeaf(rand, midX - 21 * scale, height * 0.74, -0.5, 54 * scale, 85, sizeScale, palette.stemGreens, palette.leafHighlight),
      buildLanceLeaf(rand, midX + 56 * scale, height * 0.74, -0.4, 52 * scale, 85, sizeScale, palette.stemGreens, palette.leafHighlight),
    ];
    for (const l of leaves) {
      leafShapes.push(l.shape);
      stems.push(...l.particles);
    }
  } else {
    stemPaths.push({
      x0: primaryCenter.x,
      y0: primaryCenter.y + 40 * scale,
      ctrlX: midX - 12 * scale,
      ctrlY: height * 0.72,
      x1: midX + 8 * scale,
      y1: height * 0.96,
      width: 3.4 * scale,
      color: palette.stemGreens[1],
    });

    stems.push(
      ...buildStemParticles(
        rand,
        primaryCenter.x,
        primaryCenter.y + 40 * scale,
        midX + 8 * scale,
        height * 0.96,
        midX - 12 * scale,
        height * 0.72,
        220,
        5.0 * scale,
        sizeScale,
        palette.stemGreens,
      ),
    );

    const leaves = [
      buildLanceLeaf(rand, midX - 4 * scale, height * 0.72, -2.45, 68 * scale, 105, sizeScale, palette.stemGreens, palette.leafHighlight),
      buildLanceLeaf(rand, midX + 2 * scale, height * 0.78, -0.62, 64 * scale, 100, sizeScale, palette.stemGreens, palette.leafHighlight),
    ];
    for (const l of leaves) {
      leafShapes.push(l.shape);
      stems.push(...l.particles);
    }
  }

  const ribbonData = buildRibbonParticles(rand, width, height, 440, sizeScale, palette);
  const floaters = buildFloatingPetals(rand, width, height, 64, sizeScale);
  const stars = buildStarfield(rand, width, height, 58, palette);

  return {
    width,
    height,
    scale,
    flower,
    primaryCenter,
    secondaryCenter,
    primaryPetals: primaryBuilt.petals,
    secondaryPetals: secondaryBuilt.petals,
    primaryParticles: primaryBuilt.particles,
    secondaryParticles: secondaryBuilt.particles,
    primaryStamens: primaryBuilt.stamens,
    secondaryStamens: secondaryBuilt.stamens,
    stemPaths,
    leafShapes,
    stems,
    ribbonStrands: ribbonData.strands,
    ribbons: ribbonData.particles,
    floaters,
    stars,
  };
}

function drawSilkyPetals(
  ctx: CanvasRenderingContext2D,
  petals: PetalShape[],
  expand: number,
  swirl: number,
): void {
  if (petals.length === 0) return;

  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < petals.length; i++) {
    const p = petals[i];
    const angle = p.angle + swirl;
    const len = p.length * expand;
    const w = p.width * expand;

    ctx.save();
    ctx.translate(p.cx, p.cy);
    ctx.rotate(angle);

    // Subtle foreshortening for natural botanical poise
    ctx.scale(1, 0.92);

    const grad = ctx.createLinearGradient(0, 0, len, 0);
    grad.addColorStop(0, p.colorBase);
    grad.addColorStop(0.55, p.colorMid);
    grad.addColorStop(1, p.colorTip);

    tracePetalPath(ctx, len, w, p.curve * expand, p.notch);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = grad;
    ctx.fill();

    // Soft glowing petal rim edge
    ctx.globalAlpha = Math.min(0.65, p.alpha * 1.15);
    ctx.strokeStyle = p.rimColor;
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Delicate luminous mid-rib vein
    ctx.beginPath();
    ctx.moveTo(len * 0.08, 0);
    ctx.quadraticCurveTo(len * 0.5, p.curve * 0.55 * expand, len * 0.88, p.curve * 0.95 * expand);
    ctx.globalAlpha = p.alpha * 0.72;
    ctx.strokeStyle = p.rimColor;
    ctx.lineWidth = 0.7;
    ctx.stroke();

    ctx.restore();
  }
}

function drawStamenStrands(
  ctx: CanvasRenderingContext2D,
  stamens: StamenStrand[],
  expand: number,
  swirl: number,
  nowSec: number,
  reducedMotion: boolean,
): void {
  if (stamens.length === 0) return;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < stamens.length; i++) {
    const s = stamens[i];
    const sway = reducedMotion ? 0 : Math.sin(nowSec * 1.6 + s.phase) * 0.035;
    const angle = s.angle + swirl + sway;
    const len = s.length * expand;
    const tx = s.cx + Math.cos(angle) * len;
    const ty = s.cy + Math.sin(angle) * len * 0.9;
    const mx = s.cx + Math.cos(angle) * len * 0.5 - Math.sin(angle) * s.bend * 0.6;
    const my = (s.cy + Math.sin(angle) * len * 0.5 * 0.9) + Math.cos(angle) * s.bend * 0.4;

    ctx.beginPath();
    ctx.moveTo(s.cx, s.cy);
    ctx.quadraticCurveTo(mx, my, tx, ty);
    ctx.strokeStyle = s.filamentColor;
    ctx.lineWidth = 0.75;
    ctx.globalAlpha = 0.48;
    ctx.stroke();
  }
}

export function renderFlowerScene(
  ctx: CanvasRenderingContext2D,
  scene: LilySceneData,
  bloom: number,
  nowSec: number,
  dt: number,
  reducedMotion: boolean,
): void {
  const { width: W, height: H, scale, primaryCenter, secondaryCenter, flower } = scene;
  const palette = flower.palette;
  const motionMult = reducedMotion ? 0.15 : 1;

  ctx.clearRect(0, 0, W, H);

  // 1. Distant twinkling celestial starfield
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < scene.stars.length; i++) {
    const s = scene.stars[i];
    const twinkle = reducedMotion
      ? 0.8
      : 0.45 + 0.55 * Math.sin(nowSec * s.speed + s.phase);
    ctx.globalAlpha = s.alpha * twinkle;
    ctx.fillStyle = s.tint;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Soft volumetric botanical glow + subtle breathing aura halo ring
  const glowScale = 0.88 + bloom * 0.48;
  const g1 = ctx.createRadialGradient(
    primaryCenter.x,
    primaryCenter.y,
    4 * scale,
    primaryCenter.x,
    primaryCenter.y,
    (secondaryCenter ? 132 : 158) * scale * glowScale,
  );
  g1.addColorStop(0, `rgba(${palette.glow}, ${0.38 + bloom * 0.2})`);
  g1.addColorStop(0.45, `rgba(${palette.glow}, ${0.14 + bloom * 0.08})`);
  g1.addColorStop(1, `rgba(${palette.glow}, 0)`);
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  if (secondaryCenter) {
    const g2 = ctx.createRadialGradient(
      secondaryCenter.x,
      secondaryCenter.y,
      4 * scale,
      secondaryCenter.x,
      secondaryCenter.y,
      104 * scale * glowScale,
    );
    g2.addColorStop(0, `rgba(${palette.secondaryGlow}, ${0.28 + bloom * 0.16})`);
    g2.addColorStop(0.5, `rgba(${palette.secondaryGlow}, ${0.09 + bloom * 0.06})`);
    g2.addColorStop(1, `rgba(${palette.secondaryGlow}, 0)`);
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  }

  // Barely-there breathing resonance halo ring around the primary bloom
  const haloR = (secondaryCenter ? 84 : 102) * scale * (0.85 + bloom * 0.34);
  ctx.strokeStyle = palette.rim;
  ctx.lineWidth = 0.75;
  ctx.globalAlpha = 0.06 + bloom * 0.12;
  ctx.beginPath();
  ctx.arc(primaryCenter.x, primaryCenter.y, haloR, 0, Math.PI * 2);
  ctx.stroke();

  // 3. Silky translucent flowing stardust ribbon mist trails
  ctx.globalCompositeOperation = 'lighter';
  for (let s = 0; s < scene.ribbonStrands.length; s++) {
    const st = scene.ribbonStrands[s];
    ctx.beginPath();
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t * W;
      const y =
        H * st.yRatio +
        (t - 0.5) * 48 * scale +
        Math.sin(t * Math.PI * 2.3 + st.phaseOffset + nowSec * 0.55 * motionMult) * st.amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = st.color;
    ctx.lineWidth = st.width;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.045 + bloom * 0.03;
    ctx.stroke();
  }

  const ribbonSpeedMult = (1 + bloom * 1.4) * motionMult;
  for (let i = 0; i < scene.ribbons.length; i++) {
    const p = scene.ribbons[i];
    const x = ((p.baseX + nowSec * p.driftSpeed * ribbonSpeedMult) % (W + 20)) - 10;
    const y =
      p.baseY +
      Math.sin(nowSec * 1.4 + p.phase) * (5 + bloom * 6) * scale * motionMult;
    const twinkle = reducedMotion
      ? 0.82
      : 0.55 + 0.45 * Math.sin(nowSec * 3.1 + p.phase);
    ctx.globalAlpha = p.alpha * twinkle;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Silky stems & translucent emerald lance leaves beneath stardust beads
  const stemSway =
    Math.sin(nowSec * 1.2) * (2.2 + bloom * 1.8) * scale * motionMult;
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < scene.stemPaths.length; i++) {
    const sp = scene.stemPaths[i];
    const topSway = stemSway * Math.max(0, 1 - sp.y0 / H);
    const midSway = stemSway * Math.max(0, 1 - sp.ctrlY / H);
    ctx.beginPath();
    ctx.moveTo(sp.x0 + topSway, sp.y0);
    ctx.quadraticCurveTo(sp.ctrlX + midSway, sp.ctrlY, sp.x1, sp.y1);
    ctx.strokeStyle = sp.color;
    ctx.lineWidth = sp.width;
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.28;
    ctx.stroke();
  }

  for (let i = 0; i < scene.leafShapes.length; i++) {
    const lf = scene.leafShapes[i];
    const leafSway = stemSway * Math.max(0, 1 - lf.y0 / H);
    ctx.save();
    ctx.translate(lf.x0 + leafSway, lf.y0);
    ctx.rotate(lf.angle + stemSway * 0.008);
    const grad = ctx.createLinearGradient(0, 0, lf.length, 0);
    grad.addColorStop(0, lf.colorDark);
    grad.addColorStop(0.6, lf.colorMid);
    grad.addColorStop(1, lf.highlight);
    tracePetalPath(ctx, lf.length, lf.width);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = lf.highlight;
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < scene.stems.length; i++) {
    const p = scene.stems[i];
    const swayFactor = Math.max(0, 1 - p.y / H);
    const x = p.x + stemSway * swayFactor;
    const y = p.y + Math.cos(nowSec * 1.5 + p.phase) * 0.7 * motionMult;
    ctx.globalAlpha =
      p.alpha *
      (reducedMotion ? 0.92 : 0.8 + 0.2 * Math.sin(nowSec * 2 + p.phase));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(x, y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Silky luminous flower petal bodies + stardust constellation + glints
  const expand = 0.78 + bloom * 0.36;
  const swirl = bloom * 0.16;

  drawSilkyPetals(ctx, scene.primaryPetals, expand, swirl);
  if (scene.secondaryPetals.length > 0) {
    drawSilkyPetals(ctx, scene.secondaryPetals, expand, swirl * 0.9);
  }

  const drawBloomParticles = (pts: BloomParticle[], phaseShift: number) => {
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.isRim) continue;
      const shimmer = reducedMotion
        ? 0
        : Math.sin(nowSec * p.speed + p.phase + phaseShift);
      const s = expand + shimmer * 0.025;
      const rot = swirl + (reducedMotion ? 0 : Math.sin(nowSec * 0.7 + p.phase) * 0.02);
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const rx = (p.lx * cosR - p.ly * sinR) * s;
      const ry = (p.lx * sinR + p.ly * cosR) * s;
      ctx.globalAlpha = p.alpha * (0.78 + 0.22 * shimmer);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.cx + rx, p.cy + ry, p.size * (0.9 + bloom * 0.16), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p.isRim) continue;
      const shimmer = reducedMotion
        ? 0
        : Math.sin(nowSec * p.speed + p.phase + phaseShift);
      const s = expand + shimmer * 0.03;
      const rot = swirl + (reducedMotion ? 0 : Math.sin(nowSec * 0.7 + p.phase) * 0.02);
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const x = p.cx + (p.lx * cosR - p.ly * sinR) * s;
      const y = p.cy + (p.lx * sinR + p.ly * cosR) * s;
      const r = p.size * (0.95 + bloom * 0.22);

      // Soft optical halo on brighter rim / anther particles
      if (p.isAnther || p.isGlint) {
        ctx.globalAlpha = (p.alpha * (0.28 + 0.18 * shimmer));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (p.isGlint) {
        ctx.globalAlpha = Math.min(1, p.alpha * (0.78 + 0.22 * shimmer));
        ctx.fillStyle = '#FFFFFF';
        drawFourPointStar(ctx, x, y, r * 2.5, r * 0.42);
      } else {
        ctx.globalAlpha = p.alpha * (0.72 + 0.28 * shimmer);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  drawStamenStrands(ctx, scene.primaryStamens, expand, swirl, nowSec, reducedMotion);
  drawBloomParticles(scene.primaryParticles, 0);

  if (scene.secondaryParticles.length > 0) {
    drawStamenStrands(ctx, scene.secondaryStamens, expand, swirl * 0.9, nowSec, reducedMotion);
    drawBloomParticles(scene.secondaryParticles, 1.3);
  }

  // Luminous soft nectar glow at each flower heart
  ctx.globalCompositeOperation = 'lighter';
  const heartGrad = ctx.createRadialGradient(
    primaryCenter.x,
    primaryCenter.y,
    1,
    primaryCenter.x,
    primaryCenter.y,
    24 * scale * (0.9 + bloom * 0.35),
  );
  heartGrad.addColorStop(0, '#FFFFFF');
  heartGrad.addColorStop(0.28, palette.anther);
  heartGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.28 + bloom * 0.2;
  ctx.fillStyle = heartGrad;
  ctx.beginPath();
  ctx.arc(primaryCenter.x, primaryCenter.y, 26 * scale * (0.9 + bloom * 0.35), 0, Math.PI * 2);
  ctx.fill();

  if (secondaryCenter) {
    const heart2 = ctx.createRadialGradient(
      secondaryCenter.x,
      secondaryCenter.y,
      1,
      secondaryCenter.x,
      secondaryCenter.y,
      19 * scale * (0.9 + bloom * 0.35),
    );
    heart2.addColorStop(0, '#FFFFFF');
    heart2.addColorStop(0.32, palette.anther);
    heart2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.24 + bloom * 0.16;
    ctx.fillStyle = heart2;
    ctx.beginPath();
    ctx.arc(secondaryCenter.x, secondaryCenter.y, 20 * scale * (0.9 + bloom * 0.35), 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Rising drifting petals, sparkling stars & golden pollen motes
  const floatBoost = (1 + bloom * 1.65) * motionMult;
  for (let i = 0; i < scene.floaters.length; i++) {
    const f = scene.floaters[i];
    if (!reducedMotion) {
      f.x += (f.vx + Math.sin(nowSec * 1.2 + i) * 6) * dt;
      f.y += f.vy * floatBoost * dt;
      f.rot += f.vRot * dt;
      if (f.y < -12) {
        f.y = H + 10;
        f.x = (f.x + W * 0.37) % W;
      }
      if (f.x < -10) f.x = W + 10;
      if (f.x > W + 10) f.x = -10;
    }

    const twinkle = reducedMotion
      ? 0.85
      : 0.65 + 0.35 * Math.sin(nowSec * 3.2 + f.phase);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.rot);
    ctx.globalAlpha = f.alpha * twinkle;
    ctx.fillStyle =
      f.kind === 'mote'
        ? palette.anther
        : f.useTint
          ? palette.floaterTint
          : '#FFFFFF';

    if (f.kind === 'sparkle') {
      drawFourPointStar(ctx, 0, 0, f.size * 1.35, f.size * 0.24);
    } else if (f.kind === 'mote') {
      ctx.beginPath();
      ctx.arc(0, 0, f.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size * 1.2, f.size * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

/**
 * Rich silky thumbnail renderer for the 120-flower picker grid.
 */
export function renderFlowerSwatch(
  canvas: HTMLCanvasElement,
  flower: FlowerSpec,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const size = 96;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.51;
  const r = size * 0.37;
  const palette = flower.palette;

  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 1.45);
  g.addColorStop(0, `rgba(${palette.glow}, 0.5)`);
  g.addColorStop(0.5, `rgba(${palette.glow}, 0.16)`);
  g.addColorStop(1, `rgba(${palette.glow}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const rand = createRng(flower.seed);
  const built = buildBloomBySilhouette(
    rand,
    flower,
    cx,
    cy,
    r,
    primaryColors(palette),
    flower.rotOffset,
    0.92,
    0.26,
  );

  drawSilkyPetals(ctx, built.petals, 1, 0);
  drawStamenStrands(ctx, built.stamens, 1, 0, 0, true);

  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < built.particles.length; i++) {
    const p = built.particles[i];
    if (p.isRim) continue;
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.cx + p.lx, p.cy + p.ly, Math.max(0.65, p.size), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < built.particles.length; i++) {
    const p = built.particles[i];
    if (!p.isRim) continue;
    const x = p.cx + p.lx;
    const y = p.cy + p.ly;
    const rr = Math.max(0.75, p.size);
    if (p.isGlint || p.isAnther) {
      ctx.globalAlpha = p.alpha * 0.4;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x, y, rr * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.isGlint ? '#FFFFFF' : p.color;
    if (p.isGlint) {
      drawFourPointStar(ctx, x, y, rr * 2.1, rr * 0.4);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Luminous heart glint
  const heart = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, r * 0.34);
  heart.addColorStop(0, '#FFFFFF');
  heart.addColorStop(0.35, palette.anther);
  heart.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.48;
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}
