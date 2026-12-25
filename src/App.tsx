import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FlowerPicker } from './components/FlowerPicker';
import { GardenSection } from './components/GardenSection';
import { LilyCanvas, type AnimationSettings } from './components/LilyCanvas';
import {
  BASE_BLOOM,
  CADENCES,
  CADENCE_LIST,
  TOTAL_CYCLES,
  getPhaseCopy,
  type BreathPhase,
  type CadenceKey,
} from './data/cadences';
import {
  DEFAULT_FLOWER_ID,
  FLOWERS,
  getFlowerById,
  type FlowerSpec,
} from './data/flowers';
import { breathAudio, triggerSubtleHaptic } from './utils/sound';

const STORAGE_KEY_CADENCE = 'stardust-lily-cadence';
const STORAGE_KEY_SOUND = 'stardust-lily-sound';
const STORAGE_KEY_FLOWER = 'stardust-lily-flower';
const STORAGE_KEY_FAVORITES = 'stardust-lily-favorites';
const STORAGE_KEY_ANIMATIONS = 'stardust-lily-animations';

const DEFAULT_ANIMATIONS: AnimationSettings = {
  flip: true,
  parallax: true,
  rotate3d: true,
  aurora: true,
};

const ANIMATION_CARDS: {
  key: keyof AnimationSettings;
  indexLabel: string;
  title: string;
  description: string;
  meta: string;
}[] = [
  {
    key: 'flip',
    indexLabel: '01',
    title: 'Flip Animation',
    description:
      'Smooth WebGL Y-axis spin-flip transition whenever you cycle forward, backward, or select another bloom from the garden.',
    meta: 'Damped spring · 3D Y-axis',
  },
  {
    key: 'parallax',
    indexLabel: '02',
    title: '3D Parallax',
    description:
      'Depth-separated tilt between the 3D flower sculpture and counter-moving aurora veil responding to pointer movement, drag, and phone tilt.',
    meta: 'Multi-layer · Gyro & touch',
  },
  {
    key: 'rotate3d',
    indexLabel: '03',
    title: '3D Rotation',
    description:
      'Gentle continuous orbital sway exposing curved petals, sculpted undersides, arched stems, and glowing golden anthers from shifting angles.',
    meta: 'Orbital sway · Drag to orbit',
  },
  {
    key: 'aurora',
    indexLabel: '04',
    title: 'Aurora Gradient',
    description:
      'Slow-drifting celestial aurora backdrop painted behind the transparent 3D scene and harmonized automatically with each flower palette.',
    meta: 'Dynamic tint · 26 palettes',
  },
];

const CADENCE_EDITORIAL: {
  key: CadenceKey;
  indexLabel: string;
  title: string;
  description: string;
  timing: string;
}[] = [
  {
    key: 'lily',
    indexLabel: '01',
    title: '4-4-6 Lily',
    description:
      'Balanced evening rhythm extending the exhale slightly past the inhale to ease tension without strain.',
    timing: '14s cycle · Evening reset',
  },
  {
    key: 'calm',
    indexLabel: '02',
    title: '4-7-8 Calm',
    description:
      'Deep restorative hold and slow release designed for winding down before sleep or pausing after busy hours.',
    timing: '19s cycle · Deep rest',
  },
  {
    key: 'box',
    indexLabel: '03',
    title: '4-4-4-4 Box',
    description:
      'Four equal phases including an empty pause to settle focus, steady heart rate, and sharpen presence.',
    timing: '16s cycle · Steady focus',
  },
];

function loadStoredCadence(): CadenceKey {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_CADENCE);
    if (saved === 'lily' || saved === 'calm' || saved === 'box') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'lily';
}

function loadStoredSound(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY_SOUND) === 'true';
  } catch {
    return false;
  }
}

function loadStoredFlowerId(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_FLOWER);
    if (saved && FLOWERS.some((f) => f.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_FLOWER_ID;
}

function loadStoredFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_FAVORITES);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function loadStoredAnimations(): AnimationSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ANIMATIONS);
    if (!raw) return DEFAULT_ANIMATIONS;
    const parsed = JSON.parse(raw) as Partial<AnimationSettings>;
    return {
      flip: typeof parsed.flip === 'boolean' ? parsed.flip : true,
      parallax: typeof parsed.parallax === 'boolean' ? parsed.parallax : true,
      rotate3d: typeof parsed.rotate3d === 'boolean' ? parsed.rotate3d : true,
      aurora: typeof parsed.aurora === 'boolean' ? parsed.aurora : true,
    };
  } catch {
    return DEFAULT_ANIMATIONS;
  }
}

export default function App() {
  const [activeCadenceKey, setActiveCadenceKey] = useState<CadenceKey>(loadStoredCadence);
  const [selectedFlowerId, setSelectedFlowerId] = useState<string>(loadStoredFlowerId);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(loadStoredFavorites);
  const [animations, setAnimations] = useState<AnimationSettings>(loadStoredAnimations);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [flipKey, setFlipKey] = useState(0);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next');

  const [phase, setPhase] = useState<BreathPhase>('idle');
  const [cycles, setCycles] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(loadStoredSound);

  const phaseRef = useRef<BreathPhase>('idle');
  const phaseElapsedRef = useRef(0);
  const bloomRef = useRef(BASE_BLOOM);
  const isHoldingRef = useRef(false);
  const cyclesRef = useRef(0);
  const soundEnabledRef = useRef(soundEnabled);
  const cadenceKeyRef = useRef<CadenceKey>(activeCadenceKey);

  const timerDisplayRef = useRef<HTMLSpanElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const selectedFlower = getFlowerById(selectedFlowerId);
  const cadence = CADENCES[activeCadenceKey];
  const sessionComplete = cycles >= TOTAL_CYCLES && phase === 'idle';
  const copy = getPhaseCopy(phase, cadence, sessionComplete, selectedFlower.name);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--flower-glow',
      selectedFlower.palette.glow,
    );
    document.documentElement.style.setProperty(
      '--flower-glow-2',
      selectedFlower.palette.secondaryGlow,
    );
  }, [selectedFlower.palette.glow, selectedFlower.palette.secondaryGlow]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    try {
      localStorage.setItem(STORAGE_KEY_SOUND, String(soundEnabled));
    } catch {
      // Ignore storage errors
    }
  }, [soundEnabled]);

  useEffect(() => {
    cadenceKeyRef.current = activeCadenceKey;
    try {
      localStorage.setItem(STORAGE_KEY_CADENCE, activeCadenceKey);
    } catch {
      // Ignore storage errors
    }
  }, [activeCadenceKey]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FLOWER, selectedFlowerId);
    } catch {
      // Ignore storage errors
    }
  }, [selectedFlowerId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ANIMATIONS, JSON.stringify(animations));
    } catch {
      // Ignore storage errors
    }
  }, [animations]);

  const setTimerText = useCallback((seconds: number) => {
    if (timerDisplayRef.current) {
      timerDisplayRef.current.textContent = `${seconds.toFixed(1)}s`;
    }
  }, []);

  const setProgressScale = useCallback((ratio: number) => {
    if (progressBarRef.current) {
      const clamped = Math.max(0, Math.min(1, ratio));
      progressBarRef.current.style.transform = `scaleX(${clamped})`;
    }
  }, []);

  const transitionPhase = useCallback(
    (next: BreathPhase, playCue = true) => {
      phaseRef.current = next;
      phaseElapsedRef.current = 0;
      setPhase(next);
      setTimerText(0);
      setProgressScale(0);

      if (!playCue) return;

      if (next === 'inhale') {
        triggerSubtleHaptic(10);
        if (soundEnabledRef.current) breathAudio.playTone(293.66, 0.8);
      } else if (next === 'hold') {
        triggerSubtleHaptic(14);
        if (soundEnabledRef.current) breathAudio.playTone(392.0, 0.7);
      } else if (next === 'exhale') {
        triggerSubtleHaptic(8);
        if (soundEnabledRef.current) breathAudio.playTone(220.0, 1.0);
      } else if (next === 'rest') {
        if (soundEnabledRef.current) breathAudio.playTone(196.0, 0.9, 0.02);
      }
    },
    [setProgressScale, setTimerText],
  );

  const handleCompleteCycle = useCallback(() => {
    const nextCycles = Math.min(TOTAL_CYCLES, cyclesRef.current + 1);
    cyclesRef.current = nextCycles;
    setCycles(nextCycles);
    if (nextCycles === TOTAL_CYCLES && soundEnabledRef.current) {
      breathAudio.playCompletionChord();
    }
  }, []);

  const handleHoldStart = useCallback(() => {
    if (isHoldingRef.current) return;
    isHoldingRef.current = true;
    setIsHolding(true);

    const current = phaseRef.current;
    if (current === 'idle' || current === 'exhale' || current === 'rest') {
      if (current === 'idle' && cyclesRef.current >= TOTAL_CYCLES) {
        cyclesRef.current = 0;
        setCycles(0);
      }
      transitionPhase('inhale');
    }
  }, [transitionPhase]);

  const handleHoldEnd = useCallback(() => {
    if (!isHoldingRef.current) return;
    isHoldingRef.current = false;
    setIsHolding(false);

    const current = phaseRef.current;
    if (current === 'inhale' || current === 'hold') {
      transitionPhase('exhale');
    }
  }, [transitionPhase]);

  const handleFrame = useCallback(
    (dt: number, nowSec: number) => {
      const activeCadence = CADENCES[cadenceKeyRef.current];
      const current = phaseRef.current;

      if (current === 'inhale') {
        phaseElapsedRef.current += dt;
        const progress = Math.min(1, phaseElapsedRef.current / activeCadence.in);
        bloomRef.current =
          BASE_BLOOM + (1 - BASE_BLOOM) * (1 - Math.pow(1 - progress, 2.2));
        setTimerText(Math.min(phaseElapsedRef.current, activeCadence.in));
        setProgressScale(progress);
        if (progress >= 1) {
          transitionPhase('hold');
        }
      } else if (current === 'hold') {
        phaseElapsedRef.current += dt;
        const progress = Math.min(1, phaseElapsedRef.current / activeCadence.hold);
        bloomRef.current = 1.0;
        setTimerText(Math.min(phaseElapsedRef.current, activeCadence.hold));
        setProgressScale(progress);
        if (phaseElapsedRef.current >= activeCadence.hold) {
          transitionPhase('exhale');
        }
      } else if (current === 'exhale') {
        phaseElapsedRef.current += dt;
        const progress = Math.min(1, phaseElapsedRef.current / activeCadence.out);
        bloomRef.current = 1.0 - (1 - BASE_BLOOM) * Math.pow(progress, 1.4);
        setTimerText(Math.min(phaseElapsedRef.current, activeCadence.out));
        setProgressScale(progress);
        if (progress >= 1) {
          handleCompleteCycle();
          if (activeCadence.rest > 0) {
            transitionPhase('rest');
          } else if (isHoldingRef.current) {
            transitionPhase('inhale');
          } else {
            transitionPhase('idle', false);
          }
        }
      } else if (current === 'rest') {
        phaseElapsedRef.current += dt;
        const progress = Math.min(1, phaseElapsedRef.current / activeCadence.rest);
        bloomRef.current = BASE_BLOOM;
        setTimerText(Math.min(phaseElapsedRef.current, activeCadence.rest));
        setProgressScale(progress);
        if (phaseElapsedRef.current >= activeCadence.rest) {
          transitionPhase(isHoldingRef.current ? 'inhale' : 'idle', isHoldingRef.current);
        }
      } else {
        bloomRef.current = BASE_BLOOM + Math.sin(nowSec * 1.1) * 0.05;
      }
    },
    [handleCompleteCycle, setProgressScale, setTimerText, transitionPhase],
  );

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEnabledRef.current = next;
      if (next) {
        breathAudio.playTone(329.63, 0.5);
      }
      return next;
    });
  };

  const handleReset = () => {
    isHoldingRef.current = false;
    setIsHolding(false);
    cyclesRef.current = 0;
    setCycles(0);
    bloomRef.current = BASE_BLOOM;
    transitionPhase('idle', false);
  };

  const scrollToSanctuary = () => {
    document.getElementById('sanctuary')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectCadence = (key: CadenceKey, shouldScroll = false) => {
    setActiveCadenceKey(key);
    cadenceKeyRef.current = key;
    isHoldingRef.current = false;
    setIsHolding(false);
    bloomRef.current = BASE_BLOOM;
    transitionPhase('idle', false);
    if (shouldScroll) scrollToSanctuary();
  };

  const applyFlowerSelection = useCallback(
    (
      flower: FlowerSpec,
      direction: 'next' | 'prev' = 'next',
      options?: { closePicker?: boolean; scrollTop?: boolean },
    ) => {
      setSelectedFlowerId(flower.id);
      setFlipDirection(direction);
      setFlipKey((k) => k + 1);
      triggerSubtleHaptic(8);
      if (soundEnabledRef.current) {
        breathAudio.playTone(329.63, 0.45, 0.018);
      }
      if (options?.closePicker) {
        setPickerOpen(false);
      }
      if (options?.scrollTop) {
        document.getElementById('sanctuary')?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [],
  );

  const handleStepFlower = (delta: number) => {
    const nextIndex = (selectedFlower.index + delta + FLOWERS.length) % FLOWERS.length;
    applyFlowerSelection(FLOWERS[nextIndex], delta >= 0 ? 'next' : 'prev');
  };

  const handleShuffleFlower = () => {
    let nextIndex = selectedFlower.index;
    while (nextIndex === selectedFlower.index && FLOWERS.length > 1) {
      nextIndex = Math.floor(Math.random() * FLOWERS.length);
    }
    applyFlowerSelection(FLOWERS[nextIndex], 'next');
  };

  const handleToggleFavorite = (id: string) => {
    triggerSubtleHaptic(6);
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleAnimation = (key: keyof AnimationSettings) => {
    triggerSubtleHaptic(5);
    setAnimations((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="min-h-dvh w-full bg-dark-surface-container-lowest stardust-backdrop text-dark-on-surface flex flex-col">
      {/* 3-Zone Top Navigation Header (no backdrop-blur over WebGL) */}
      <header className="sticky top-0 z-40 w-full bg-dark-surface-container-lowest/95 border-b border-dark-outline-variant/60">
        <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#sanctuary"
            className="font-headline text-[21px] leading-6 font-medium text-dark-on-surface whitespace-nowrap shrink-0"
          >
            Stardust Lily
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 font-label text-[14px] text-dark-on-surface-variant"
          >
            <a
              href="#sanctuary"
              className="hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Sanctuary
            </a>
            <a
              href="#garden"
              className="hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Garden
            </a>
            <a
              href="#breathwork"
              className="hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Breathwork
            </a>
            <a
              href="#motion"
              className="hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Motion
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-dark-tertiary-container border border-dark-tertiary font-label text-[13px] font-medium text-dark-on-tertiary-container hover:bg-dark-tertiary/20 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
          >
            Open Garden
          </button>
        </div>
      </header>

      <main className="flex-1 w-full">
        {/* Section 1: Interactive 3D Hero Sanctuary */}
        <section
          id="sanctuary"
          className="w-full max-w-7xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-12 sm:pb-16"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Editorial & Live Breathing Column */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-8 py-2">
              <div className="flex flex-col gap-4">
                <p className="font-mono text-[12px] leading-4 text-dark-on-surface-variant">
                  Evening reset · {selectedFlower.name}
                </p>

                <h1 className="font-display text-[36px] leading-[42px] sm:text-[48px] sm:leading-[54px] tracking-[-0.5px] font-normal text-dark-on-surface text-balance">
                  Breathe with {FLOWERS.length} living 3D flowers.
                </h1>

                <p className="font-body text-[15px] leading-[24px] text-dark-on-surface-variant max-w-md text-pretty">
                  Press and hold the sculpted 3D bloom to draw each petal open on your inhale, or drag gently to inspect every angle in soft starlight.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-dark-primary-container border border-dark-primary/50 font-label text-[14px] font-medium text-dark-on-primary-container hover:border-dark-primary transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
                  >
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                    Browse {FLOWERS.length} Blooms
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleSound}
                    aria-label={soundEnabled ? 'Mute ambient sound' : 'Enable ambient sound'}
                    aria-pressed={soundEnabled}
                    className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-[18px] h-[18px] text-dark-tertiary" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-[18px] h-[18px]" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset session"
                    className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
                  >
                    <RotateCcw className="w-[18px] h-[18px]" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Live Breathing Cue Block */}
              <div
                aria-live="polite"
                className="p-5 rounded-2xl bg-dark-surface-container-low border border-dark-outline-variant flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-label text-[12px] leading-4 text-dark-on-surface-variant">
                    {copy.badge}
                  </span>
                  <span className="font-mono text-[12px] leading-4 text-dark-on-surface tabular-nums">
                    {cycles} / {TOTAL_CYCLES} cycles
                  </span>
                </div>

                <h2 className="font-display text-[28px] leading-[34px] font-medium text-dark-on-surface">
                  {copy.title}
                </h2>

                <div className="flex items-baseline gap-2">
                  <span
                    ref={timerDisplayRef}
                    className="font-mono text-[26px] leading-[30px] tracking-[-0.5px] font-medium text-dark-tertiary tabular-nums"
                  >
                    0.0s
                  </span>
                  <span className="font-mono text-[12px] leading-4 text-dark-on-surface-variant tabular-nums">
                    / {copy.targetDuration.toFixed(1)}s {copy.targetUnit}
                  </span>
                </div>

                <p className="font-body text-[14px] leading-[20px] text-dark-on-surface-variant text-pretty">
                  {copy.subtitle}
                </p>
              </div>
            </div>

            {/* Right Interactive 3D WebGL Flower Stage */}
            <div className="lg:col-span-7 flex">
              <LilyCanvas
                flower={selectedFlower}
                bloomRef={bloomRef}
                isHolding={isHolding}
                flipKey={flipKey}
                flipDirection={flipDirection}
                animations={animations}
                onHoldStart={handleHoldStart}
                onHoldEnd={handleHoldEnd}
                onFrame={handleFrame}
              />
            </div>
          </div>

          {/* Full-Width Interactive Control Bar below Hero Split */}
          <div className="relative overflow-hidden mt-6 p-4 sm:p-5 rounded-2xl bg-dark-surface-container-low border border-dark-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div
              ref={progressBarRef}
              aria-hidden="true"
              className="absolute top-0 left-0 right-0 h-[2px] bg-dark-tertiary/85 origin-left scale-x-0 will-change-transform"
            />

            {/* Quick Bloom Switcher */}
            <div className="lg:col-span-4 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStepFlower(-1)}
                aria-label="Previous flower"
                className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
              >
                <ChevronLeft className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                aria-label={`Choose from ${FLOWERS.length} flowers. Current: ${selectedFlower.name}`}
                className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-lg bg-dark-surface-container border border-dark-outline-variant hover:border-dark-outline transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
              >
                <span className="font-label text-[13px] font-medium text-dark-on-surface truncate">
                  {selectedFlower.name}
                </span>
                <span className="font-mono text-[11px] text-dark-on-surface-variant tabular-nums whitespace-nowrap shrink-0">
                  {selectedFlower.index + 1}/{FLOWERS.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleStepFlower(1)}
                aria-label="Next flower"
                className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
              >
                <ChevronRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handleShuffleFlower}
                aria-label="Random flower"
                className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
              >
                <Shuffle className="w-[16px] h-[16px]" aria-hidden="true" />
              </button>
            </div>

            {/* Cadence Segmented Switch */}
            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-dark-on-surface-variant tabular-nums">
                <span>Cadence</span>
                <span>{cadence.label}</span>
              </div>
              <div
                className="grid grid-cols-3 gap-1.5"
                role="radiogroup"
                aria-label="Breathing cadence"
              >
                {CADENCE_LIST.map((item) => {
                  const active = item.key === activeCadenceKey;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelectCadence(item.key)}
                      className={`min-h-[40px] px-2 py-1.5 rounded-lg font-label text-[12px] font-medium text-center transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary ${
                        active
                          ? 'bg-dark-tertiary-container text-dark-on-tertiary-container border border-dark-tertiary'
                          : 'bg-dark-surface-container text-dark-on-surface-variant border border-dark-outline-variant hover:text-dark-on-surface'
                      }`}
                    >
                      {item.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Motion Effect Toggles */}
            <div className="lg:col-span-4 flex flex-col gap-1.5">
              <span className="text-[11px] font-mono text-dark-on-surface-variant">
                3D Motion Effects
              </span>
              <div
                className="grid grid-cols-4 gap-1.5"
                role="group"
                aria-label="3D animation effects"
              >
                {ANIMATION_CARDS.map((item) => {
                  const active = animations[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleToggleAnimation(item.key)}
                      className={`min-h-[40px] px-1.5 py-1.5 rounded-lg font-label text-[11px] font-medium text-center transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary ${
                        active
                          ? 'bg-dark-primary-container/75 text-dark-on-primary-container border border-dark-primary/60'
                          : 'bg-dark-surface-container text-dark-on-surface-variant/75 border border-dark-outline-variant hover:text-dark-on-surface'
                      }`}
                    >
                      {item.key === 'rotate3d' ? '3D' : item.title.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Full On-Page 624-Flower Garden */}
        <GardenSection
          selectedId={selectedFlower.id}
          favoriteIds={favoriteIds}
          onSelect={(flower) =>
            applyFlowerSelection(
              flower,
              flower.index >= selectedFlower.index ? 'next' : 'prev',
              { scrollTop: true },
            )
          }
          onToggleFavorite={handleToggleFavorite}
          onShuffle={() => {
            handleShuffleFlower();
            scrollToSanctuary();
          }}
        />

        {/* Section 3: Guided Breathing Cadences */}
        <section
          id="breathwork"
          className="w-full max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24 border-t border-dark-outline-variant/60"
        >
          <div className="max-w-2xl mb-12">
            <p className="font-mono text-[12px] leading-4 text-dark-on-surface-variant mb-2">
              Guided Breathwork · 6 Cycles per Session
            </p>
            <h2 className="font-display text-[30px] leading-[36px] sm:text-[40px] sm:leading-[46px] tracking-[-0.3px] font-medium text-dark-on-surface text-balance">
              Three cadences tuned to the petals
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CADENCE_EDITORIAL.map((item) => {
              const active = item.key === activeCadenceKey;
              return (
                <article
                  key={item.key}
                  className={`p-6 rounded-2xl border flex flex-col justify-between gap-6 transition-colors ${
                    active
                      ? 'bg-dark-surface-container-high border-dark-tertiary'
                      : 'bg-dark-surface-container-low border-dark-outline-variant'
                  }`}
                >
                  <div className="flex flex-col gap-3">
                    <p className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
                      {item.indexLabel}. {item.timing}
                    </p>
                    <h3 className="font-headline text-[24px] leading-[30px] font-medium text-dark-on-surface">
                      {item.title}
                    </h3>
                    <p className="font-body text-[14px] leading-[22px] text-dark-on-surface-variant">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectCadence(item.key, true)}
                    className={`self-start min-h-[42px] px-4 py-2 rounded-lg font-label text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary ${
                      active
                        ? 'bg-dark-tertiary-container text-dark-on-tertiary-container border border-dark-tertiary'
                        : 'bg-dark-surface-container text-dark-on-surface border border-dark-outline-variant hover:border-dark-outline'
                    }`}
                  >
                    {active ? 'Active Cadence' : 'Use Cadence'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* Section 4: Interactive 3D Motion System */}
        <section
          id="motion"
          className="w-full max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24 border-t border-dark-outline-variant/60"
        >
          <div className="max-w-2xl mb-12">
            <p className="font-mono text-[12px] leading-4 text-dark-on-surface-variant mb-2">
              Real-Time WebGL · Three.js &amp; Procedural Geometry
            </p>
            <h2 className="font-display text-[30px] leading-[36px] sm:text-[40px] sm:leading-[46px] tracking-[-0.3px] font-medium text-dark-on-surface text-balance">
              Four motion layers you control live
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ANIMATION_CARDS.map((item) => {
              const active = animations[item.key];
              return (
                <article
                  key={item.key}
                  className="p-6 rounded-2xl bg-dark-surface-container-low border border-dark-outline-variant flex flex-col justify-between gap-5"
                >
                  <div className="flex flex-col gap-2.5">
                    <p className="font-mono text-[12px] text-dark-on-surface-variant">
                      {item.indexLabel}. {item.meta}
                    </p>
                    <h3 className="font-headline text-[22px] leading-[28px] font-medium text-dark-on-surface">
                      {item.title}
                    </h3>
                    <p className="font-body text-[14px] leading-[22px] text-dark-on-surface-variant">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleAnimation(item.key)}
                    className={`self-start min-h-[40px] px-4 py-2 rounded-lg font-label text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary ${
                      active
                        ? 'bg-dark-primary-container/80 text-dark-on-primary-container border border-dark-primary/60'
                        : 'bg-dark-surface-container text-dark-on-surface-variant border border-dark-outline-variant hover:text-dark-on-surface'
                    }`}
                  >
                    {active ? 'Enabled on Stage' : 'Turn On'}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="w-full border-t border-dark-outline-variant/60 bg-dark-surface-container-lowest">
        <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <span className="font-headline text-[18px] text-dark-on-surface">
              Stardust Lily
            </span>
            <p className="font-mono text-[12px] text-dark-on-surface-variant tabular-nums">
              {FLOWERS.length} 3D blooms · 12 silhouettes · 26 palettes
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-6 font-label text-[13px] text-dark-on-surface-variant"
          >
            <a href="#sanctuary" className="hover:text-dark-on-surface transition-colors">
              Sanctuary
            </a>
            <a href="#garden" className="hover:text-dark-on-surface transition-colors">
              Garden
            </a>
            <a href="#breathwork" className="hover:text-dark-on-surface transition-colors">
              Breathwork
            </a>
            <a href="#motion" className="hover:text-dark-on-surface transition-colors">
              Motion
            </a>
          </nav>

          <p className="font-mono text-[12px] text-dark-on-surface-variant">
            © 2026 Stardust Lily
          </p>
        </div>
      </footer>

      <FlowerPicker
        open={pickerOpen}
        selectedId={selectedFlower.id}
        favoriteIds={favoriteIds}
        onClose={() => setPickerOpen(false)}
        onSelect={(flower) =>
          applyFlowerSelection(
            flower,
            flower.index >= selectedFlower.index ? 'next' : 'prev',
            { closePicker: true, scrollTop: true },
          )
        }
        onToggleFavorite={handleToggleFavorite}
        onShuffle={handleShuffleFlower}
      />
    </div>
  );
}
