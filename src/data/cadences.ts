export type CadenceKey = 'lily' | 'calm' | 'box';

export type BreathPhase = 'idle' | 'inhale' | 'hold' | 'exhale' | 'rest';

export interface Cadence {
  key: CadenceKey;
  shortLabel: string;
  in: number;
  hold: number;
  out: number;
  rest: number;
  label: string;
}

export const TOTAL_CYCLES = 6;
export const BASE_BLOOM = 0.24;

export const CADENCES: Record<CadenceKey, Cadence> = {
  lily: {
    key: 'lily',
    shortLabel: '4-4-6 Lily',
    in: 4,
    hold: 4,
    out: 6,
    rest: 0,
    label: '4s in · 4s hold · 6s out',
  },
  calm: {
    key: 'calm',
    shortLabel: '4-7-8 Calm',
    in: 4,
    hold: 7,
    out: 8,
    rest: 0,
    label: '4s in · 7s hold · 8s out',
  },
  box: {
    key: 'box',
    shortLabel: '4-4-4-4 Box',
    in: 4,
    hold: 4,
    out: 4,
    rest: 4,
    label: '4s in · 4s hold · 4s out · 4s rest',
  },
};

export const CADENCE_LIST: Cadence[] = [CADENCES.lily, CADENCES.calm, CADENCES.box];

export interface PhaseCopy {
  badge: string;
  title: string;
  subtitle: string;
  targetUnit: string;
  targetDuration: number;
}

export function getPhaseCopy(
  phase: BreathPhase,
  cadence: Cadence,
  sessionComplete: boolean,
  flowerName = 'Stargazer Lily',
): PhaseCopy {
  if (phase === 'inhale') {
    return {
      badge: 'Inhaling',
      title: 'Breathe in',
      subtitle: 'Keep holding as the bloom opens in starlight.',
      targetUnit: 'inhale',
      targetDuration: cadence.in,
    };
  }
  if (phase === 'hold') {
    return {
      badge: 'Full Bloom',
      title: 'Hold softly',
      subtitle: 'Rest in full bloom while the stardust hovers.',
      targetUnit: 'hold',
      targetDuration: cadence.hold,
    };
  }
  if (phase === 'exhale') {
    return {
      badge: 'Exhaling',
      title: 'Release & exhale',
      subtitle: 'Let go and watch the luminous petals drift upward.',
      targetUnit: 'exhale',
      targetDuration: cadence.out,
    };
  }
  if (phase === 'rest') {
    return {
      badge: 'Resting',
      title: 'Pause empty',
      subtitle: 'Wait calmly before drawing the next breath.',
      targetUnit: 'rest',
      targetDuration: cadence.rest,
    };
  }
  if (sessionComplete) {
    return {
      badge: 'Session Complete',
      title: 'Rest in stillness',
      subtitle: 'Six cycles complete. Hold the bloom anytime to continue, or reset for a fresh set.',
      targetUnit: 'inhale',
      targetDuration: cadence.in,
    };
  }
  return {
    badge: flowerName,
    title: 'Hold to bloom',
    subtitle: 'Press and hold to open the 3D petals, or drag to turn and inspect every angle.',
    targetUnit: 'inhale',
    targetDuration: cadence.in,
  };
}
