import { describe, expect, it } from 'vitest';
import {
  accuracyFromAssembly,
  clamp01,
  computePayment,
  cookQuality,
  dayBonus,
  evaluateService,
  freshnessAfter,
  reputationDelta,
  starRating,
} from '../../src/core/scoring';
import type { ComponentSpec } from '../../src/core/types';

const fries: ComponentSpec = {
  item: 'fries',
  label: 'Fries',
  station: 'fryer',
  cookTime: 4,
  window: 2,
  burnTime: 4,
};

const patty: ComponentSpec = { ...fries, item: 'patty', station: 'grill', flip: true };

describe('cookQuality', () => {
  it('is low when food is still raw', () => {
    const r = cookQuality(fries, 0.5, false);
    expect(r.state).toBe('undercooked');
    expect(r.quality).toBeLessThan(0.4);
  });

  it('peaks in the middle of the perfect window', () => {
    const middle = cookQuality(fries, 5, false);
    const edge = cookQuality(fries, 6, false);
    expect(middle.state).toBe('perfect');
    expect(middle.quality).toBeCloseTo(1, 2);
    expect(edge.quality).toBeGreaterThan(0.85);
    expect(edge.quality).toBeLessThan(middle.quality);
  });

  it('drops after the window and becomes ruined at the burn time', () => {
    const over = cookQuality(fries, 7, false);
    expect(over.state).toBe('overcooked');
    expect(over.quality).toBeLessThan(0.7);
    const burnt = cookQuality(fries, 10, false);
    expect(burnt.state).toBe('ruined');
    expect(burnt.quality).toBe(0);
  });

  it('penalises unflipped food', () => {
    const flipped = cookQuality(patty, 5, true);
    const notFlipped = cookQuality(patty, 5, false);
    expect(notFlipped.quality).toBeLessThan(flipped.quality);
  });

  it('never leaves the 0..1 range', () => {
    for (let t = 0; t < 20; t += 0.25) {
      const q = cookQuality(fries, t, false).quality;
      expect(q).toBeGreaterThanOrEqual(0);
      expect(q).toBeLessThanOrEqual(1);
    }
  });
});

describe('evaluateService', () => {
  const base = {
    waitSeconds: 0,
    patienceMax: 40,
    componentQuality: 1,
    accuracy: 1,
    mistakes: 0,
    favorite: false,
  };

  it('rewards fast, well made, accurate service', () => {
    const fast = evaluateService(base);
    expect(fast.stars).toBe(5);
    expect(fast.satisfaction).toBeGreaterThan(0.9);
  });

  it('does not let a fast sloppy order beat a slower careful one', () => {
    const sloppy = evaluateService({ ...base, waitSeconds: 1, componentQuality: 0.35, accuracy: 0.6, mistakes: 3 });
    const careful = evaluateService({ ...base, waitSeconds: 26, componentQuality: 1, accuracy: 1 });
    expect(careful.satisfaction).toBeGreaterThan(sloppy.satisfaction);
  });

  it('punishes mistakes and slow service', () => {
    const perfect = evaluateService({ ...base, waitSeconds: 4 });
    const mistakes = evaluateService({ ...base, waitSeconds: 4, mistakes: 2, accuracy: 0.8 });
    const slow = evaluateService({ ...base, waitSeconds: 34 });
    expect(mistakes.satisfaction).toBeLessThan(perfect.satisfaction);
    expect(slow.satisfaction).toBeLessThan(perfect.satisfaction);
  });

  it('gives a small bonus for a favourite dish', () => {
    const middling = { ...base, waitSeconds: 18, componentQuality: 0.7, accuracy: 0.8 };
    const plain = evaluateService(middling);
    const fav = evaluateService({ ...middling, favorite: true });
    expect(fav.satisfaction).toBeGreaterThan(plain.satisfaction);
    expect(fav.satisfaction - plain.satisfaction).toBeCloseTo(0.05, 2);
  });

  it('maps satisfaction to stars monotonically', () => {
    expect(starRating(0.2)).toBe(1);
    expect(starRating(0.6)).toBe(3);
    expect(starRating(0.75)).toBe(4);
    expect(starRating(0.95)).toBe(5);
  });
});

describe('computePayment', () => {
  const base = {
    price: 10,
    satisfaction: 1,
    stars: 5,
    tipMult: 1,
    eventTipMult: 1,
    marketingMult: 1,
    priceMult: 1,
  };

  it('pays the full price for a perfect dish and adds a tip', () => {
    const p = computePayment(base);
    expect(p.pay).toBe(10);
    expect(p.tip).toBeGreaterThan(0);
  });

  it('pays less and gives no tip for bad service', () => {
    const p = computePayment({ ...base, satisfaction: 0.3, stars: 1 });
    expect(p.pay).toBeLessThan(10);
    expect(p.tip).toBe(0);
  });

  it('applies multipliers', () => {
    const plain = computePayment(base);
    const boosted = computePayment({ ...base, priceMult: 1.5, marketingMult: 1.35, tipMult: 1.2 });
    expect(boosted.pay).toBeGreaterThan(plain.pay);
    expect(boosted.tip).toBeGreaterThan(plain.tip);
  });
});

describe('accuracy and reputation', () => {
  it('scores a correct assembly as perfect', () => {
    expect(accuracyFromAssembly(['bun', 'patty'], ['bun', 'patty'])).toBe(1);
  });

  it('scores a wrong order low but not negative', () => {
    const a = accuracyFromAssembly(['bun', 'patty', 'cheese'], ['patty', 'bun']);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(0.6);
  });

  it('raises reputation for great service and lowers it for bad service', () => {
    expect(reputationDelta(0.95, false)).toBeGreaterThan(0);
    expect(reputationDelta(0.2, false)).toBeLessThan(0);
    expect(Math.abs(reputationDelta(0.95, true))).toBeGreaterThan(reputationDelta(0.95, false));
  });

  it('keeps reputation deltas bounded', () => {
    expect(reputationDelta(1, true)).toBeLessThanOrEqual(3.2);
    expect(reputationDelta(0, true)).toBeGreaterThanOrEqual(-3.2);
  });
});

describe('helpers', () => {
  it('clamps and decays freshness', () => {
    expect(clamp01(-2)).toBe(0);
    expect(clamp01(2)).toBe(1);
    expect(freshnessAfter(0, 0.01)).toBe(1);
    expect(freshnessAfter(50, 0.01)).toBeLessThan(1);
    expect(freshnessAfter(1000, 0.01)).toBe(0);
  });

  it('only pays a bonus when the goal is met', () => {
    expect(dayBonus(false, 0.9, 50)).toBe(0);
    expect(dayBonus(true, 0.9, 50)).toBeGreaterThan(dayBonus(true, 0.5, 50));
  });
});
