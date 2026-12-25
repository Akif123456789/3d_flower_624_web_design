import * as THREE from 'three';
import type { FlowerPalette, FlowerSpec } from '../data/flowers';

export interface AnimatedPetal {
  pivot: THREE.Group;
  closedTilt: number;
  openTilt: number;
  phase: number;
  layerIndex: number;
}

export interface AnimatedStamen {
  pivot: THREE.Group;
  baseRx: number;
  baseRz: number;
  phase: number;
}

export interface BuiltFlower3D {
  root: THREE.Group;
  headGroups: THREE.Group[];
  petals: AnimatedPetal[];
  stamens: AnimatedStamen[];
  heartLights: THREE.PointLight[];
  haloRing: THREE.Mesh;
  stardust: THREE.Points;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
}

interface PetalGeoOptions {
  length: number;
  width: number;
  cup: number;
  arch: number;
  tipCurl: number;
  notch?: number;
  ruffle?: number;
  shapeMode?: 'pointed' | 'rounded' | 'broad' | 'quill' | 'tulip';
  segU?: number;
  segV?: number;
}

function createRng(initialSeed: number): () => number {
  let seed = initialSeed % 2147483647;
  if (seed <= 0) seed += 2147483646;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/**
 * Generates a real curved, cupped 3D botanical petal BufferGeometry with UVs and smooth normals.
 * Base sits at (0, 0, 0) and extends along +Y, curving gracefully toward +Z / -Z.
 */
function createCurvedPetalGeometry(opts: PetalGeoOptions): THREE.BufferGeometry {
  const {
    length,
    width,
    cup,
    arch,
    tipCurl,
    notch = 0,
    ruffle = 0,
    shapeMode = 'pointed',
    segU = 10,
    segV = 16,
  } = opts;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = base/throat, 1 = tip

    let halfW = 0;
    if (shapeMode === 'rounded') {
      halfW = Math.pow(Math.sin(Math.pow(v, 0.72) * Math.PI), 0.78) * (width * 0.52);
    } else if (shapeMode === 'broad') {
      halfW = Math.pow(v, 0.52) * Math.sin(Math.pow(v, 0.65) * Math.PI * 0.96) * (width * 0.62);
    } else if (shapeMode === 'quill') {
      halfW = Math.sin(Math.pow(v, 0.65) * Math.PI) * (1 - 0.35 * v) * (width * 0.36);
    } else if (shapeMode === 'tulip') {
      halfW = Math.sin(Math.pow(v, 0.62) * Math.PI * 0.94) * (width * 0.56);
    } else {
      // Classic graceful pointed lily/lotus petal
      halfW = Math.sin(Math.pow(v, 0.75) * Math.PI) * (1 - 0.16 * v) * (width * 0.52);
    }

    // Pinch very base slightly so it meets receptacle cleanly
    halfW = Math.max(width * 0.04 * (1 - v), halfW);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0..1 across width
      const su = u * 2 - 1; // -1..1

      // Optional cherry-blossom / rose tip notch
      const notchDip =
        notch > 0 ? notch * Math.exp(-Math.pow(su * 3.8, 2)) * Math.pow(v, 3) : 0;
      const pv = Math.max(0, v - notchDip);

      const x = su * halfW;
      const y = pv * length;

      // Transverse cupping + subtle longitudinal arch + recurved tip curl
      const cupOffset = (1 - su * su) * cup * Math.sin(pv * Math.PI);
      const archOffset = Math.sin(pv * Math.PI * 0.85) * arch;
      const curlOffset = -Math.pow(Math.max(0, pv - 0.55) / 0.45, 2.1) * tipCurl;
      const ruffleOffset =
        ruffle > 0 ? Math.sin(su * Math.PI * 3) * ruffle * Math.pow(pv, 1.4) : 0;

      // Center crease / mid-rib depth for authentic 3D light catch
      const ribDepth = -Math.exp(-Math.pow(su * 5.2, 2)) * Math.abs(cup) * 0.22 * Math.sin(pv * Math.PI);

      const z = cupOffset + archOffset + curlOffset + ruffleOffset + ribDepth;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a curved 3D lance-shaped botanical leaf with central mid-rib fold.
 */
function createLeafGeometry(length: number, width: number): THREE.BufferGeometry {
  const segU = 6;
  const segV = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const halfW = Math.sin(Math.pow(v, 0.72) * Math.PI) * (width * 0.5);
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const su = u * 2 - 1;
      const x = su * halfW;
      const y = v * length;
      const fold = -Math.abs(su) * width * 0.14 * Math.sin(v * Math.PI);
      const droop = -Math.pow(v, 1.8) * length * 0.24;
      positions.push(x, y, fold + droop);
      uvs.push(u, v);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Procedural SRGB CanvasTexture painting rich velvet gradient, veins, speckles, and rim highlight onto petals.
 */
function createPetalTexture(
  throat: string,
  mid: string,
  rim: string,
  spot: string,
  withSpots: boolean,
  withDarkBlotch: boolean,
  seed: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Base longitudinal gradient (throat at bottom v=0 -> rim at top v=1)
    const grad = ctx.createLinearGradient(0, size, 0, 0);
    grad.addColorStop(0, throat);
    grad.addColorStop(0.28, throat);
    grad.addColorStop(0.62, mid);
    grad.addColorStop(0.92, rim);
    grad.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle edge rim glow
    const edgeGrad = ctx.createLinearGradient(0, 0, size, 0);
    edgeGrad.addColorStop(0, 'rgba(255,255,255,0.52)');
    edgeGrad.addColorStop(0.14, 'rgba(255,255,255,0)');
    edgeGrad.addColorStop(0.86, 'rgba(255,255,255,0)');
    edgeGrad.addColorStop(1, 'rgba(255,255,255,0.52)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, size, size);

    // Optional dark velvety basal blotch (poppy / hibiscus)
    if (withDarkBlotch) {
      const blotch = ctx.createRadialGradient(
        size * 0.5,
        size * 0.82,
        6,
        size * 0.5,
        size * 0.82,
        size * 0.34,
      );
      blotch.addColorStop(0, spot);
      blotch.addColorStop(0.65, spot);
      blotch.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = blotch;
      ctx.fillRect(0, 0, size, size);
      ctx.globalAlpha = 1;
    }

    // Delicate fan veins
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.6;
    for (let i = -5; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size);
      ctx.quadraticCurveTo(
        size * (0.5 + i * 0.055),
        size * 0.55,
        size * (0.5 + i * 0.088),
        size * 0.08,
      );
      ctx.stroke();
    }

    // Glowing central mid-rib vein
    ctx.strokeStyle = 'rgba(255,255,255,0.62)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size);
    ctx.lineTo(size * 0.5, size * 0.06);
    ctx.stroke();

    // Optional Stargazer / Orchid speckles
    if (withSpots) {
      const rand = createRng(seed);
      ctx.fillStyle = spot;
      for (let i = 0; i < 42; i++) {
        const sx = size * (0.22 + rand() * 0.56);
        const sy = size * (0.32 + rand() * 0.54);
        const sr = 2.0 + rand() * 3.8;
        ctx.globalAlpha = 0.5 + rand() * 0.4;
        ctx.beginPath();
        ctx.ellipse(sx, sy, sr * 0.85, sr * 1.25, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural soft glowing sparkle sprite texture for 3D stardust points.
 */
function createSparkleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = size * 0.5;
    const g = ctx.createRadialGradient(c, c, 0.5, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.24, 'rgba(255,255,255,0.82)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface HeadBuildContext {
  flower: FlowerSpec;
  isSecondary: boolean;
  scale: number;
  rand: () => number;
  maxAnisotropy: number;
  petals: AnimatedPetal[];
  stamens: AnimatedStamen[];
  heartLights: THREE.PointLight[];
  disposables: BuiltFlower3D['disposables'];
}

function buildFlowerHead(ctx: HeadBuildContext): THREE.Group {
  const { flower, isSecondary, scale, rand, maxAnisotropy, disposables } = ctx;
  const palette: FlowerPalette = flower.palette;
  const head = new THREE.Group();
  head.scale.setScalar(scale);

  const throat = isSecondary ? palette.secondaryThroat : palette.throat;
  const mid = isSecondary ? palette.secondaryMid : palette.mid;
  const rim = isSecondary ? palette.secondaryRim : palette.rim;
  const spot = isSecondary ? palette.secondarySpot : palette.spot;

  const hasSpots =
    flower.silhouette === 'lily' ||
    flower.silhouette === 'orchid' ||
    flower.silhouette === 'stargaze';
  const hasBlotch = flower.silhouette === 'poppy' || flower.silhouette === 'hibiscus';

  const petalTex = createPetalTexture(
    throat,
    mid,
    rim,
    spot,
    hasSpots,
    hasBlotch,
    flower.seed + (isSecondary ? 77 : 0),
    maxAnisotropy,
  );
  disposables.textures.push(petalTex);

  const petalMat = new THREE.MeshPhysicalMaterial({
    map: petalTex,
    color: new THREE.Color('#FFFFFF'),
    emissive: new THREE.Color(throat),
    emissiveIntensity: 0.24,
    roughness: 0.42,
    metalness: 0.04,
    sheen: 0.85,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(rim),
    side: THREE.DoubleSide,
  });
  disposables.materials.push(petalMat);

  // Subtle green receptacle/calyx anchoring petals seamlessly to the stem
  const calyxPts = [
    new THREE.Vector2(0.06, -0.34),
    new THREE.Vector2(0.11, -0.18),
    new THREE.Vector2(0.24, -0.02),
    new THREE.Vector2(0.18, 0.04),
    new THREE.Vector2(0.0, 0.02),
  ];
  const calyxGeo = new THREE.LatheGeometry(calyxPts, 16);
  const calyxMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.stemGreens[2]),
    emissive: new THREE.Color(palette.stemGreens[3]),
    emissiveIntensity: 0.08,
    roughness: 0.65,
    metalness: 0.0,
  });
  disposables.geometries.push(calyxGeo);
  disposables.materials.push(calyxMat);
  const calyxMesh = new THREE.Mesh(calyxGeo, calyxMat);
  head.add(calyxMesh);

  // Soft interior nectar point light that illuminates petals from within as they bloom
  const heartLight = new THREE.PointLight(new THREE.Color(mid), 1.6, 5.2, 1.8);
  heartLight.position.set(0, 0.28, 0.1);
  head.add(heartLight);
  ctx.heartLights.push(heartLight);

  // Helper to mount a ring of curved 3D petals anchored at pivots for live breathing animation
  const addRing = (
    count: number,
    geo: THREE.BufferGeometry,
    closedTilt: number,
    openTilt: number,
    rotOffset: number,
    yOff: number,
    radialOff: number,
    layerIndex: number,
    mat: THREE.Material = petalMat,
  ) => {
    disposables.geometries.push(geo);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rotOffset;
      const radialWrap = new THREE.Group();
      radialWrap.rotation.y = a;
      radialWrap.position.y = yOff;

      const pivot = new THREE.Group();
      pivot.position.z = radialOff;
      pivot.rotation.x = closedTilt;

      const mesh = new THREE.Mesh(geo, mat);
      pivot.add(mesh);
      radialWrap.add(pivot);
      head.add(radialWrap);

      ctx.petals.push({
        pivot,
        closedTilt,
        openTilt,
        phase: rand() * Math.PI * 2,
        layerIndex,
      });
    }
  };

  // Filament & anther shared materials
  const filMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.stamen),
    emissive: new THREE.Color(palette.stamen),
    emissiveIntensity: 0.28,
    roughness: 0.45,
    metalness: 0.05,
  });
  const antherMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.anther),
    emissive: new THREE.Color(palette.anther),
    emissiveIntensity: 0.95,
    roughness: 0.32,
    metalness: 0.18,
  });
  disposables.materials.push(filMat, antherMat);

  const addStamenRing = (count: number, length: number, tilt: number, rotOff: number) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, length * 0.5, length * 0.12),
      new THREE.Vector3(0, length, length * 0.04),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 10, 0.016, 6, false);
    const antherGeo = new THREE.CapsuleGeometry(0.036, 0.09, 5, 8);
    disposables.geometries.push(tubeGeo, antherGeo);

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rotOff;
      const wrap = new THREE.Group();
      wrap.rotation.y = a;

      const pivot = new THREE.Group();
      pivot.rotation.x = tilt;

      const fil = new THREE.Mesh(tubeGeo, filMat);
      const anther = new THREE.Mesh(antherGeo, antherMat);
      anther.position.set(0, length, length * 0.04);
      anther.rotation.z = Math.PI * 0.46;

      pivot.add(fil, anther);
      wrap.add(pivot);
      head.add(wrap);

      ctx.stamens.push({
        pivot,
        baseRx: tilt,
        baseRz: (rand() - 0.5) * 0.06,
        phase: rand() * Math.PI * 2,
      });
    }
  };

  // Build silhouette-specific real 3D petal architecture
  switch (flower.silhouette) {
    case 'lily': {
      const outerGeo = createCurvedPetalGeometry({
        length: 1.52,
        width: 0.72,
        cup: 0.16,
        arch: 0.18,
        tipCurl: 0.34,
        shapeMode: 'pointed',
      });
      const innerGeo = createCurvedPetalGeometry({
        length: 1.58,
        width: 0.84,
        cup: 0.18,
        arch: 0.16,
        tipCurl: 0.32,
        shapeMode: 'pointed',
      });
      addRing(3, outerGeo, 0.55, 1.24, flower.rotOffset, 0.02, 0.08, 0);
      addRing(3, innerGeo, 0.42, 1.06, flower.rotOffset + Math.PI / 3, 0.05, 0.07, 1);
      addStamenRing(6, 0.92, 0.34, flower.rotOffset + Math.PI / 6);

      // Central pearl pistil
      const pistilGeo = new THREE.CylinderGeometry(0.024, 0.032, 1.05, 8);
      const tipGeo = new THREE.SphereGeometry(0.055, 12, 10);
      disposables.geometries.push(pistilGeo, tipGeo);
      const pStem = new THREE.Mesh(pistilGeo, filMat);
      pStem.position.y = 0.52;
      const pTip = new THREE.Mesh(tipGeo, antherMat);
      pTip.position.y = 1.05;
      head.add(pStem, pTip);
      break;
    }

    case 'lotus': {
      const outerGeo = createCurvedPetalGeometry({
        length: 1.48,
        width: 0.76,
        cup: 0.24,
        arch: 0.22,
        tipCurl: 0.08,
        shapeMode: 'pointed',
      });
      const midGeo = createCurvedPetalGeometry({
        length: 1.26,
        width: 0.68,
        cup: 0.26,
        arch: 0.2,
        tipCurl: 0.04,
        shapeMode: 'pointed',
      });
      const innerGeo = createCurvedPetalGeometry({
        length: 0.94,
        width: 0.54,
        cup: 0.26,
        arch: 0.16,
        tipCurl: -0.02,
        shapeMode: 'pointed',
      });
      addRing(9, outerGeo, 0.76, 1.38, flower.rotOffset, 0.0, 0.18, 0);
      addRing(7, midGeo, 0.52, 1.08, flower.rotOffset + 0.36, 0.05, 0.15, 1);
      addRing(6, innerGeo, 0.28, 0.72, flower.rotOffset + 0.18, 0.08, 0.12, 2);

      // Golden lotus seed pod
      const podPts = [
        new THREE.Vector2(0.08, 0),
        new THREE.Vector2(0.18, 0.22),
        new THREE.Vector2(0.28, 0.34),
        new THREE.Vector2(0.24, 0.37),
        new THREE.Vector2(0, 0.36),
      ];
      const podGeo = new THREE.LatheGeometry(podPts, 18);
      disposables.geometries.push(podGeo);
      head.add(new THREE.Mesh(podGeo, antherMat));
      addStamenRing(14, 0.56, 0.48, 0.1);
      break;
    }

    case 'sakura': {
      const geo = createCurvedPetalGeometry({
        length: 1.36,
        width: 1.08,
        cup: 0.14,
        arch: 0.12,
        tipCurl: 0.1,
        notch: 0.16,
        shapeMode: 'rounded',
      });
      addRing(5, geo, 0.62, 1.34, flower.rotOffset, 0.03, 0.08, 0);
      addStamenRing(16, 0.62, 0.42, 0.05);
      break;
    }

    case 'dahlia': {
      const g1 = createCurvedPetalGeometry({
        length: 1.48,
        width: 0.48,
        cup: 0.14,
        arch: 0.12,
        tipCurl: 0.12,
        shapeMode: 'quill',
      });
      const g2 = createCurvedPetalGeometry({
        length: 1.18,
        width: 0.42,
        cup: 0.16,
        arch: 0.12,
        tipCurl: 0.06,
        shapeMode: 'quill',
      });
      const g3 = createCurvedPetalGeometry({
        length: 0.84,
        width: 0.34,
        cup: 0.16,
        arch: 0.1,
        tipCurl: 0.0,
        shapeMode: 'quill',
      });
      addRing(14, g1, 0.88, 1.42, 0, 0.0, 0.14, 0);
      addRing(11, g2, 0.6, 1.14, 0.24, 0.04, 0.11, 1);
      addRing(9, g3, 0.34, 0.78, 0.48, 0.08, 0.08, 2);

      const coreGeo = new THREE.SphereGeometry(0.2, 16, 12);
      coreGeo.scale(1, 0.55, 1);
      disposables.geometries.push(coreGeo);
      const core = new THREE.Mesh(coreGeo, antherMat);
      core.position.y = 0.14;
      head.add(core);
      break;
    }

    case 'rose': {
      const gOuter = createCurvedPetalGeometry({
        length: 1.32,
        width: 1.16,
        cup: 0.28,
        arch: 0.1,
        tipCurl: 0.28,
        notch: 0.04,
        shapeMode: 'rounded',
      });
      const gMid = createCurvedPetalGeometry({
        length: 1.06,
        width: 0.96,
        cup: 0.3,
        arch: 0.08,
        tipCurl: 0.18,
        shapeMode: 'rounded',
      });
      const gInner = createCurvedPetalGeometry({
        length: 0.76,
        width: 0.72,
        cup: 0.28,
        arch: 0.06,
        tipCurl: 0.06,
        shapeMode: 'rounded',
      });
      addRing(7, gOuter, 0.72, 1.28, 0, 0.0, 0.14, 0);
      addRing(6, gMid, 0.46, 0.92, 0.52, 0.05, 0.11, 1);
      addRing(5, gInner, 0.2, 0.52, 1.05, 0.1, 0.07, 2);
      break;
    }

    case 'orchid': {
      const sepalGeo = createCurvedPetalGeometry({
        length: 1.34,
        width: 0.56,
        cup: 0.12,
        arch: 0.1,
        tipCurl: 0.16,
        shapeMode: 'pointed',
      });
      const wingGeo = createCurvedPetalGeometry({
        length: 1.44,
        width: 1.12,
        cup: 0.16,
        arch: 0.14,
        tipCurl: 0.18,
        shapeMode: 'rounded',
      });
      const lipGeo = createCurvedPetalGeometry({
        length: 1.02,
        width: 0.92,
        cup: 0.28,
        arch: 0.16,
        tipCurl: 0.28,
        notch: 0.1,
        ruffle: 0.08,
        shapeMode: 'broad',
      });
      const lipMat = petalMat.clone();
      lipMat.emissive = new THREE.Color(spot);
      lipMat.emissiveIntensity = 0.34;
      disposables.materials.push(lipMat);

      addRing(3, sepalGeo, 0.85, 1.34, Math.PI, 0.0, 0.06, 0);
      addRing(2, wingGeo, 0.92, 1.32, Math.PI / 2, 0.05, 0.07, 1);
      addRing(1, lipGeo, 0.88, 1.24, 0, 0.08, 0.08, 2, lipMat);

      const colGeo = new THREE.SphereGeometry(0.14, 14, 12);
      colGeo.scale(0.85, 1.25, 0.85);
      disposables.geometries.push(colGeo);
      const col = new THREE.Mesh(colGeo, antherMat);
      col.position.y = 0.16;
      head.add(col);
      break;
    }

    case 'sunburst': {
      const rayGeo = createCurvedPetalGeometry({
        length: 1.56,
        width: 0.34,
        cup: 0.08,
        arch: 0.06,
        tipCurl: 0.1,
        shapeMode: 'quill',
      });
      addRing(16, rayGeo, 0.98, 1.48, 0, 0.0, 0.28, 0);
      addRing(12, rayGeo, 0.86, 1.34, Math.PI / 16, 0.03, 0.26, 1);

      const domeGeo = new THREE.SphereGeometry(0.38, 22, 14);
      domeGeo.scale(1, 0.45, 1);
      const domeMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spot),
        emissive: new THREE.Color(palette.anther),
        emissiveIntensity: 0.32,
        roughness: 0.72,
        metalness: 0.05,
      });
      disposables.geometries.push(domeGeo);
      disposables.materials.push(domeMat);
      const dome = new THREE.Mesh(domeGeo, domeMat);
      dome.position.y = 0.08;
      head.add(dome);

      // Fibonacci instanced golden seeds
      const seedCount = 48;
      const seedGeo = new THREE.SphereGeometry(0.032, 6, 5);
      const seeds = new THREE.InstancedMesh(seedGeo, antherMat, seedCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < seedCount; i++) {
        const f = i / seedCount;
        const r = Math.sqrt(f) * 0.35;
        const a = i * 2.39996;
        dummy.position.set(
          Math.cos(a) * r,
          0.18 + (1 - f) * 0.1,
          Math.sin(a) * r,
        );
        dummy.scale.setScalar(0.8 + (1 - f) * 0.5);
        dummy.updateMatrix();
        seeds.setMatrixAt(i, dummy.matrix);
      }
      seeds.instanceMatrix.needsUpdate = true;
      seeds.computeBoundingSphere();
      disposables.geometries.push(seedGeo);
      head.add(seeds);
      break;
    }

    case 'iris': {
      const stdGeo = createCurvedPetalGeometry({
        length: 1.38,
        width: 0.78,
        cup: 0.24,
        arch: 0.12,
        tipCurl: -0.14,
        ruffle: 0.06,
        shapeMode: 'rounded',
      });
      const fallGeo = createCurvedPetalGeometry({
        length: 1.48,
        width: 0.88,
        cup: 0.16,
        arch: 0.18,
        tipCurl: 0.58,
        ruffle: 0.08,
        shapeMode: 'broad',
      });
      addRing(3, stdGeo, 0.22, 0.58, flower.rotOffset, 0.06, 0.08, 1);
      addRing(3, fallGeo, 0.96, 1.56, flower.rotOffset + Math.PI / 3, 0.02, 0.1, 0);
      addStamenRing(3, 0.58, 0.52, flower.rotOffset + Math.PI / 3);
      break;
    }

    case 'hibiscus': {
      const geo = createCurvedPetalGeometry({
        length: 1.48,
        width: 1.24,
        cup: 0.18,
        arch: 0.14,
        tipCurl: 0.22,
        ruffle: 0.1,
        shapeMode: 'broad',
      });
      addRing(5, geo, 0.7, 1.32, flower.rotOffset, 0.03, 0.08, 0);

      // Iconic long protruding staminal column
      const colGeo = new THREE.CylinderGeometry(0.024, 0.046, 1.32, 10);
      disposables.geometries.push(colGeo);
      const column = new THREE.Mesh(colGeo, filMat);
      column.position.y = 0.66;
      head.add(column);

      const dotGeo = new THREE.SphereGeometry(0.038, 7, 6);
      const dots = new THREE.InstancedMesh(dotGeo, antherMat, 18);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 18; i++) {
        const a = i * 2.1;
        const h = 0.72 + (i / 18) * 0.52;
        dummy.position.set(Math.cos(a) * 0.09, h, Math.sin(a) * 0.09);
        dummy.updateMatrix();
        dots.setMatrixAt(i, dummy.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
      dots.computeBoundingSphere();
      disposables.geometries.push(dotGeo);
      head.add(dots);
      break;
    }

    case 'tulip': {
      const geo = createCurvedPetalGeometry({
        length: 1.56,
        width: 0.96,
        cup: 0.34,
        arch: 0.12,
        tipCurl: -0.22,
        shapeMode: 'tulip',
      });
      addRing(3, geo, 0.22, 0.56, flower.rotOffset, 0.0, 0.1, 0);
      addRing(3, geo, 0.14, 0.44, flower.rotOffset + Math.PI / 3, 0.04, 0.09, 1);
      addStamenRing(6, 0.72, 0.2, 0);
      break;
    }

    case 'poppy': {
      const geo = createCurvedPetalGeometry({
        length: 1.48,
        width: 1.56,
        cup: 0.26,
        arch: 0.14,
        tipCurl: 0.08,
        ruffle: 0.12,
        shapeMode: 'broad',
      });
      addRing(4, geo, 0.58, 1.22, flower.rotOffset, 0.02, 0.08, 0);
      addStamenRing(20, 0.46, 0.52, 0);

      const capGeo = new THREE.SphereGeometry(0.18, 14, 12);
      capGeo.scale(1, 0.7, 1);
      disposables.geometries.push(capGeo);
      const cap = new THREE.Mesh(capGeo, calyxMat);
      cap.position.y = 0.14;
      head.add(cap);
      break;
    }

    case 'stargaze': {
      const outerGeo = createCurvedPetalGeometry({
        length: 1.54,
        width: 0.62,
        cup: 0.12,
        arch: 0.1,
        tipCurl: 0.18,
        shapeMode: 'pointed',
      });
      const innerGeo = createCurvedPetalGeometry({
        length: 1.16,
        width: 0.46,
        cup: 0.14,
        arch: 0.08,
        tipCurl: 0.1,
        shapeMode: 'pointed',
      });
      addRing(8, outerGeo, 0.82, 1.42, flower.rotOffset, 0.02, 0.1, 0);
      addRing(8, innerGeo, 0.62, 1.16, flower.rotOffset + Math.PI / 8, 0.05, 0.08, 1);
      addStamenRing(16, 0.68, 0.64, 0.12);
      break;
    }
  }

  return head;
}

function addStemAndLeaves(
  root: THREE.Group,
  start: THREE.Vector3,
  ctrl: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  palette: FlowerPalette,
  leafSide: number,
  disposables: BuiltFlower3D['disposables'],
): void {
  const curve = new THREE.CatmullRomCurve3([start, ctrl, end]);
  const stemGeo = new THREE.TubeGeometry(curve, 22, radius, 8, false);
  const stemMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.stemGreens[1]),
    emissive: new THREE.Color(palette.stemGreens[2]),
    emissiveIntensity: 0.12,
    roughness: 0.62,
    metalness: 0.0,
  });
  disposables.geometries.push(stemGeo);
  disposables.materials.push(stemMat);
  root.add(new THREE.Mesh(stemGeo, stemMat));

  const leafMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(palette.stemGreens[0]),
    emissive: new THREE.Color(palette.stemGreens[3]),
    emissiveIntensity: 0.14,
    roughness: 0.48,
    metalness: 0.02,
    sheen: 0.5,
    sheenColor: new THREE.Color(palette.leafHighlight),
    side: THREE.DoubleSide,
  });
  disposables.materials.push(leafMat);

  const leafPositions = [0.45, 0.66];
  for (let i = 0; i < leafPositions.length; i++) {
    const t = leafPositions[i];
    const p = curve.getPoint(t);
    const leafGeo = createLeafGeometry(1.15 - i * 0.15, 0.42 - i * 0.05);
    disposables.geometries.push(leafGeo);

    const wrap = new THREE.Group();
    wrap.position.copy(p);
    wrap.rotation.set(0.55 + i * 0.18, leafSide * (1.2 + i * 0.9), leafSide * (0.68 - i * 0.18));
    wrap.add(new THREE.Mesh(leafGeo, leafMat));
    root.add(wrap);
  }
}

export function buildFlower3D(
  flower: FlowerSpec,
  maxAnisotropy = 4,
): BuiltFlower3D {
  const root = new THREE.Group();
  const rand = createRng(flower.seed);
  const disposables: BuiltFlower3D['disposables'] = {
    geometries: [],
    materials: [],
    textures: [],
  };
  const petals: AnimatedPetal[] = [];
  const stamens: AnimatedStamen[] = [];
  const headGroups: THREE.Group[] = [];
  const heartLights: THREE.PointLight[] = [];

  const palette = flower.palette;

  if (flower.hasTwin) {
    // Primary tilted gracefully forward-left (classic Stargazer Lily poise)
    const primary = buildFlowerHead({
      flower,
      isSecondary: false,
      scale: 0.96,
      rand,
      maxAnisotropy,
      petals,
      stamens,
      heartLights,
      disposables,
    });
    primary.position.set(-0.56, 0.58, 0.18);
    primary.rotation.set(0.95, 0.18, -0.22);
    root.add(primary);
    headGroups.push(primary);

    // Secondary companion bloom slightly lower-right
    const secondary = buildFlowerHead({
      flower,
      isSecondary: true,
      scale: 0.78,
      rand,
      maxAnisotropy,
      petals,
      stamens,
      heartLights,
      disposables,
    });
    secondary.position.set(0.84, -0.14, 0.28);
    secondary.rotation.set(1.06, -0.26, 0.24);
    root.add(secondary);
    headGroups.push(secondary);

    addStemAndLeaves(
      root,
      new THREE.Vector3(-0.56, 0.42, -0.02),
      new THREE.Vector3(-0.28, -0.95, -0.22),
      new THREE.Vector3(-0.78, -2.5, -0.35),
      0.055,
      palette,
      -1,
      disposables,
    );
    addStemAndLeaves(
      root,
      new THREE.Vector3(0.84, -0.28, 0.08),
      new THREE.Vector3(0.55, -1.25, -0.15),
      new THREE.Vector3(0.98, -2.55, -0.32),
      0.048,
      palette,
      1,
      disposables,
    );
  } else {
    const solo = buildFlowerHead({
      flower,
      isSecondary: false,
      scale: 1.15,
      rand,
      maxAnisotropy,
      petals,
      stamens,
      heartLights,
      disposables,
    });
    solo.position.set(0, 0.44, 0.14);
    solo.rotation.set(0.88, 0.06, -0.05);
    root.add(solo);
    headGroups.push(solo);

    addStemAndLeaves(
      root,
      new THREE.Vector3(0, 0.25, -0.08),
      new THREE.Vector3(-0.22, -1.05, -0.22),
      new THREE.Vector3(0.14, -2.55, -0.35),
      0.062,
      palette,
      1,
      disposables,
    );
  }

  // Luminous breathing 3D halo ring floating gracefully around the blooms
  const haloGeo = new THREE.TorusGeometry(2.05, 0.012, 12, 96);
  const haloMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(palette.rim),
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.geometries.push(haloGeo);
  disposables.materials.push(haloMat);
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  haloRing.position.set(0, 0.25, -0.12);
  haloRing.rotation.set(0.45, -0.2, 0.18);
  root.add(haloRing);

  // Orbiting 3D stardust particle cloud
  const count = 260;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cMain = new THREE.Color(palette.mid);
  const cRim = new THREE.Color('#FFFFFF');
  const cGold = new THREE.Color(palette.anther);

  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const radius = 1.25 + rand() * 2.55;
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    positions[i * 3 + 1] = Math.cos(phi) * radius * 0.92 + 0.15;
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius;

    const pick = i % 5 === 0 ? cGold : i % 2 === 0 ? cMain : cRim;
    colors[i * 3] = pick.r;
    colors[i * 3 + 1] = pick.g;
    colors[i * 3 + 2] = pick.b;
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const sparkleTex = createSparkleTexture();
  const dustMat = new THREE.PointsMaterial({
    size: 0.13,
    map: sparkleTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposables.geometries.push(dustGeo);
  disposables.materials.push(dustMat);
  disposables.textures.push(sparkleTex);
  const stardust = new THREE.Points(dustGeo, dustMat);
  root.add(stardust);

  return {
    root,
    headGroups,
    petals,
    stamens,
    heartLights,
    haloRing,
    stardust,
    disposables,
  };
}

export function disposeFlower3D(built: BuiltFlower3D | null): void {
  if (!built) return;
  built.disposables.geometries.forEach((g) => g.dispose());
  built.disposables.materials.forEach((m) => m.dispose());
  built.disposables.textures.forEach((t) => t.dispose());
}
