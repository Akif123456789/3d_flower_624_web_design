import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FlowerSpec } from '../data/flowers';
import {
  buildFlower3D,
  disposeFlower3D,
  type BuiltFlower3D,
} from '../utils/flower3d';

export interface AnimationSettings {
  flip: boolean;
  parallax: boolean;
  rotate3d: boolean;
  aurora: boolean;
}

interface LilyCanvasProps {
  flower: FlowerSpec;
  bloomRef: React.MutableRefObject<number>;
  isHolding: boolean;
  flipKey: number;
  flipDirection: 'next' | 'prev';
  animations: AnimationSettings;
  onHoldStart: () => void;
  onHoldEnd: () => void;
  onFrame: (dt: number, nowSec: number) => void;
}

const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();

export function LilyCanvas({
  flower,
  bloomRef,
  isHolding,
  flipKey,
  flipDirection,
  animations,
  onHoldStart,
  onHoldEnd,
  onFrame,
}: LilyCanvasProps) {
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const auraLayerRef = useRef<HTMLDivElement | null>(null);

  const flowerRef = useRef<FlowerSpec>(flower);
  const onFrameRef = useRef(onFrame);
  const animationsRef = useRef(animations);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const builtRef = useRef<BuiltFlower3D | null>(null);
  const stageGroupRef = useRef<THREE.Group | null>(null);
  const maxAnisoRef = useRef(4);

  // Smooth flip spin state (in radians, decays exponentially to 0)
  const flipOffsetRef = useRef(0);
  const prevFlipKeyRef = useRef(flipKey);

  // Smooth pointer/gyro parallax state (-1..1)
  const targetParallaxRef = useRef({ x: 0, y: 0 });
  const currentParallaxRef = useRef({ x: 0, y: 0 });

  // Interactive horizontal drag offset so users can inspect the 3D flower
  const dragOrbitRef = useRef({ active: false, lastX: 0, lastY: 0, yaw: 0, pitch: 0 });

  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    animationsRef.current = animations;
  }, [animations]);

  // Swap 3D flower model cleanly without tearing down WebGL context
  useEffect(() => {
    flowerRef.current = flower;
    const stageGroup = stageGroupRef.current;
    if (!stageGroup) return;

    if (builtRef.current) {
      stageGroup.remove(builtRef.current.root);
      disposeFlower3D(builtRef.current);
      builtRef.current = null;
    }

    const built = buildFlower3D(flower, maxAnisoRef.current);
    stageGroup.add(built.root);
    builtRef.current = built;

    if (rimLightRef.current) {
      rimLightRef.current.color.set(flower.palette.rim);
    }
  }, [flower]);

  // Trigger real 3D Y-axis Flip Animation on flower switch
  useEffect(() => {
    if (flipKey === prevFlipKeyRef.current) return;
    prevFlipKeyRef.current = flipKey;

    if (!animationsRef.current.flip) return;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    flipOffsetRef.current = flipDirection === 'next' ? Math.PI * 1.15 : -Math.PI * 1.15;
  }, [flipKey, flipDirection]);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const mount = mountRef.current;
    const trigger = triggerRef.current;
    if (!mount || !trigger) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionQuery.addEventListener('change', handleMotionChange);

    const width = Math.max(260, trigger.clientWidth || 360);
    const height = Math.max(280, trigger.clientHeight || 380);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(0, 0.35, 6.2);
    camera.lookAt(0, -0.05, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    maxAnisoRef.current = renderer.capabilities.getMaxAnisotropy();

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    // Studio environment reflections (curved petals & golden anthers shimmer softly)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Balanced warm/cool 3-point lighting rig
    const hemi = new THREE.HemisphereLight('#DCE7FF', '#141B14', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF2E2', 1.85);
    keyLight.position.set(3.8, 5.2, 4.6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#9AC6FF', 0.65);
    fillLight.position.set(-4.2, -1.5, 3.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(
      new THREE.Color(flowerRef.current.palette.rim),
      1.35,
    );
    rimLight.position.set(-2.5, 3.4, -4.5);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    // Master stage group holding the active 3D flower
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);
    stageGroupRef.current = stageGroup;

    const initialBuilt = buildFlower3D(flowerRef.current, maxAnisoRef.current);
    stageGroup.add(initialBuilt.root);
    builtRef.current = initialBuilt;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Subtle phone gyroscope parallax
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (!animationsRef.current.parallax || reducedMotion) return;
      const gamma = typeof e.gamma === 'number' ? e.gamma : 0;
      const beta = typeof e.beta === 'number' ? e.beta - 45 : 0;
      targetParallaxRef.current.x = Math.max(-1, Math.min(1, gamma / 28));
      targetParallaxRef.current.y = Math.max(-1, Math.min(1, beta / 28));
    };
    window.addEventListener('deviceorientation', handleOrientation, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(260, trigger.clientWidth || 360);
      const h = Math.max(280, trigger.clientHeight || 380);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(trigger);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const nowSec = now / 1000;

      onFrameRef.current(dt, nowSec);

      const bloom = bloomRef.current; // ~0.24 resting -> 1.0 full bloom
      const openFactor = THREE.MathUtils.clamp((bloom - 0.24) / 0.76, 0, 1);
      const anim = animationsRef.current;
      const built = builtRef.current;

      // Exponentially damp Flip spin offset to 0
      flipOffsetRef.current = THREE.MathUtils.damp(flipOffsetRef.current, 0, 6.2, dt);

      // Exponentially damp Parallax pointer/gyro target
      const cur = currentParallaxRef.current;
      const tgt = anim.parallax && !reducedMotion ? targetParallaxRef.current : { x: 0, y: 0 };
      cur.x = THREE.MathUtils.damp(cur.x, tgt.x, 5.5, dt);
      cur.y = THREE.MathUtils.damp(cur.y, tgt.y, 5.5, dt);

      // Gently decay drag orbit back toward poised front view when not dragging
      if (!dragOrbitRef.current.active) {
        dragOrbitRef.current.yaw = THREE.MathUtils.damp(dragOrbitRef.current.yaw, 0, 2.2, dt);
        dragOrbitRef.current.pitch = THREE.MathUtils.damp(dragOrbitRef.current.pitch, 0, 2.2, dt);
      }

      // 3D Rotation + Parallax + Flip on master stage group
      const autoY =
        anim.rotate3d && !reducedMotion ? Math.sin(nowSec * 0.42) * 0.46 : 0;
      const autoX =
        anim.rotate3d && !reducedMotion ? Math.sin(nowSec * 0.31) * 0.14 : 0;
      const pYaw = anim.parallax ? cur.x * 0.36 : 0;
      const pPitch = anim.parallax ? cur.y * 0.24 : 0;

      stageGroup.rotation.y = autoY + pYaw + dragOrbitRef.current.yaw + flipOffsetRef.current;
      stageGroup.rotation.x = autoX + pPitch + dragOrbitRef.current.pitch;
      stageGroup.position.y = reducedMotion ? 0 : Math.sin(nowSec * 0.9) * 0.08;

      // Animate 3D petals opening & closing, stamen sway, heart glow, halo ring & stardust
      if (built) {
        for (let i = 0; i < built.petals.length; i++) {
          const p = built.petals[i];
          const breeze = reducedMotion
            ? 0
            : Math.sin(nowSec * 1.15 + p.phase) * 0.025;
          const targetTilt = p.closedTilt + (p.openTilt - p.closedTilt) * openFactor + breeze;
          p.pivot.rotation.x = THREE.MathUtils.damp(p.pivot.rotation.x, targetTilt, 6.5, dt);
        }

        for (let i = 0; i < built.stamens.length; i++) {
          const s = built.stamens[i];
          const sway = reducedMotion ? 0 : Math.sin(nowSec * 1.6 + s.phase) * 0.05;
          s.pivot.rotation.x = s.baseRx + openFactor * 0.12 + sway;
          s.pivot.rotation.z = s.baseRz + sway * 0.5;
        }

        for (let i = 0; i < built.heartLights.length; i++) {
          built.heartLights[i].intensity = 1.1 + openFactor * 2.4;
        }

        built.haloRing.rotation.z = reducedMotion ? 0.18 : nowSec * 0.16;
        built.haloRing.scale.setScalar(0.92 + openFactor * 0.18);
        const haloMat = built.haloRing.material as THREE.MeshBasicMaterial;
        haloMat.opacity = 0.14 + openFactor * 0.22;

        built.stardust.rotation.y = reducedMotion ? 0 : nowSec * (0.08 + openFactor * 0.1);
        built.stardust.rotation.x = reducedMotion ? 0 : Math.sin(nowSec * 0.25) * 0.08;
      }

      // Counter-parallax aurora veil behind transparent WebGL
      if (auraLayerRef.current && !reducedMotion) {
        const ax = anim.parallax ? -cur.x * 20 : 0;
        const ay = anim.parallax ? -cur.y * 16 : 0;
        auraLayerRef.current.style.transform = `translate3d(${ax.toFixed(2)}px, ${ay.toFixed(2)}px, 0)`;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(() => tick(performance.now()));
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      motionQuery.removeEventListener('change', handleMotionChange);
      window.removeEventListener('deviceorientation', handleOrientation);
      if (builtRef.current) {
        disposeFlower3D(builtRef.current);
        builtRef.current = null;
      }
      envTex.dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [bloomRef]);

  const updatePointerParallax = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!animationsRef.current.parallax) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetParallaxRef.current.x = Math.max(-1, Math.min(1, nx));
    targetParallaxRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  return (
    <div
      ref={triggerRef}
      role="button"
      tabIndex={0}
      aria-label={`Press and hold to bloom the 3D ${flower.name}`}
      aria-pressed={isHolding}
      onPointerDown={(e) => {
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore synthetic pointer errors
        }
        dragOrbitRef.current.active = true;
        dragOrbitRef.current.lastX = e.clientX;
        dragOrbitRef.current.lastY = e.clientY;
        updatePointerParallax(e);
        onHoldStart();
      }}
      onPointerMove={(e) => {
        updatePointerParallax(e);
        if (dragOrbitRef.current.active) {
          const dx = e.clientX - dragOrbitRef.current.lastX;
          const dy = e.clientY - dragOrbitRef.current.lastY;
          dragOrbitRef.current.lastX = e.clientX;
          dragOrbitRef.current.lastY = e.clientY;
          dragOrbitRef.current.yaw += dx * 0.008;
          dragOrbitRef.current.pitch = THREE.MathUtils.clamp(
            dragOrbitRef.current.pitch + dy * 0.006,
            -0.65,
            0.65,
          );
        }
      }}
      onPointerUp={() => {
        dragOrbitRef.current.active = false;
        onHoldEnd();
      }}
      onPointerLeave={() => {
        dragOrbitRef.current.active = false;
        targetParallaxRef.current.x = 0;
        targetParallaxRef.current.y = 0;
      }}
      onPointerCancel={() => {
        dragOrbitRef.current.active = false;
        targetParallaxRef.current.x = 0;
        targetParallaxRef.current.y = 0;
        onHoldEnd();
      }}
      onLostPointerCapture={() => {
        dragOrbitRef.current.active = false;
        onHoldEnd();
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
          e.preventDefault();
          onHoldStart();
        }
      }}
      onKeyUp={(e) => {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          onHoldEnd();
        }
      }}
      className="no-select stardust-stage relative w-full h-[340px] sm:h-[420px] lg:h-full lg:min-h-[490px] overflow-hidden cursor-grab active:cursor-grabbing touch-none rounded-2xl border border-dark-outline-variant/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
    >
      {/* Aurora Gradient background layer (behind transparent WebGL canvas — zero backdrop-filter over WebGL) */}
      <div
        ref={auraLayerRef}
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-10 transition-opacity duration-500 ${
          animations.aurora ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="aurora-layer w-full h-full" />
      </div>

      {/* Isolated Three.js WebGL canvas mount (never unmounted on flower switch) */}
      <div ref={mountRef} className="relative w-full h-full" />
    </div>
  );
}
