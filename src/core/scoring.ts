import type { ComponentSpec, CustomerArchetype } from './types';

export type CookState = 'undercooked' | 'perfect' | 'overcooked' | 'ruined';

export interface CookResult {
  quality: number;
  state: CookState;
  /** Signed distance from the middle of the perfect window, in seconds. */
  offset: number;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Quality of a cooked component at a given moment. The perfect window is
 * generous but never free: the closer to its middle, the better the score.
 */
export function cookQuality(spec: ComponentSpec, elapsed: number, flipped: boolean): CookResult {
  const start = spec.cookTime;
  const end = start + spec.window;
  let quality: number;
  let state: CookState;
  let offset = 0;

  if (elapsed < start) {
    const p = clamp01(elapsed / start);
    quality = 0.18 + 0.72 * Math.pow(p, 1.7);
    state = 'undercooked';
  } else if (elapsed <= end) {
    const t = (elapsed - start) / Math.max(0.001, spec.window);
    offset = elapsed - (start + spec.window / 2);
    quality = 0.9 + 0.1 * (1 - Math.abs(2 * t - 1));
    state = 'perfect';
  } else {
    const p = clamp01((elapsed - end) / Math.max(0.001, spec.burnTime));
    quality = 0.82 - 0.82 * Math.pow(p, 0.9);
    state = p >= 1 ? 'ruined' : 'overcooked';
    offset = elapsed - end;
  }

  if (spec.flip && !flipped) quality *= 0.72;
  return { quality: clamp01(quality), state, offset };
}

export function starRating(satisfaction: number): number {
  if (satisfaction >= 0.88) return 5;
  if (satisfaction >= 0.72) return 4;
  if (satisfaction >= 0.55) return 3;
  if (satisfaction >= 0.35) return 2;
  return 1;
}

export interface ServiceInput {
  waitSeconds: number;
  patienceMax: number;
  componentQuality: number;
  /** 1 = flawless assembly, 0 = everything wrong. */
  accuracy: number;
  mistakes: number;
  favorite: boolean;
  critic?: boolean;
}

export interface ServiceResult {
  satisfaction: number;
  speedScore: number;
  qualityScore: number;
  accuracyScore: number;
  stars: number;
}

/**
 * Satisfaction blends speed, food quality and accuracy. Speed has a soft
 * ceiling so that fast-but-sloppy service cannot beat careful cooking.
 */
export function evaluateService(input: ServiceInput): ServiceResult {
  const speedScore = Math.pow(clamp01(1 - input.waitSeconds / Math.max(1, input.patienceMax)), 0.6);
  const qualityScore = clamp01(input.componentQuality);
  const accuracyScore = clamp01(input.accuracy - input.mistakes * 0.08);
  let satisfaction =
    0.28 * speedScore + 0.46 * qualityScore + 0.26 * accuracyScore;
  if (input.favorite) satisfaction += 0.05;
  if (input.critic) satisfaction -= 0.05;
  satisfaction = clamp01(satisfaction);
  return {
    satisfaction,
    speedScore,
    qualityScore,
    accuracyScore,
    stars: starRating(satisfaction),
  };
}

export interface PaymentInput {
  price: number;
  satisfaction: number;
  stars: number;
  tipMult: number;
  eventTipMult: number;
  marketingMult: number;
  priceMult: number;
  critic?: boolean;
}

export interface PaymentResult {
  pay: number;
  tip: number;
  total: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computePayment(input: PaymentInput): PaymentResult {
  const base = input.price * input.priceMult;
  const pay = Math.round(base * (0.55 + 0.45 * input.satisfaction));
  let tip = 0;
  if (input.satisfaction >= 0.45) {
    const generosity = Math.pow(input.satisfaction, 2.1);
    tip = Math.round(
      base * 0.2 * input.tipMult * input.eventTipMult * input.marketingMult * generosity,
    );
  }
  if (input.critic) {
    tip += input.stars >= 4 ? Math.round(base * 0.5) : 0;
  }
  return { pay, tip, total: pay + tip };
}

export function reputationDelta(satisfaction: number, critic: boolean): number {
  const raw = (satisfaction - 0.58) * 2.4;
  const scaled = critic ? raw * 2.2 : raw;
  return round2(Math.max(-3.2, Math.min(3.2, scaled)));
}

/** Freshness of a plated dish, 1 = just cooked. */
export function freshnessAfter(secondsOnShelf: number, decayPerSecond: number): number {
  return clamp01(1 - secondsOnShelf * decayPerSecond);
}

export function patienceFor(archetype: CustomerArchetype, baseSeconds: number, multipliers: number[]): number {
  return baseSeconds * archetype.patience * multipliers.reduce((a, b) => a * b, 1);
}

export function accuracyFromAssembly(expected: string[], built: string[]): number {
  if (expected.length === 0) return 1;
  let score = 0;
  for (let i = 0; i < expected.length; i++) {
    if (built[i] === expected[i]) score += 1;
    else if (built.includes(expected[i])) score += 0.35;
  }
  return clamp01(score / expected.length);
}

export function dayBonus(goalMet: boolean, satisfaction: number, reward: number): number {
  if (!goalMet) return 0;
  const quality = satisfaction >= 0.85 ? 1.5 : satisfaction >= 0.72 ? 1.2 : 1;
  return Math.round(reward * quality);
}
