import { beforeEach, describe, expect, it } from 'vitest';
import {
  SAVE_KEY,
  buyCosmetic,
  buyTruckTier,
  canUnlockRecipe,
  clearSave,
  defaultProgress,
  deriveStats,
  loadProgress,
  nextTruckTier,
  readAnySave,
  saveProgress,
  unlockRecipe,
} from '../../src/core/progress';
import { COSMETICS } from '../../src/data/upgrades';
import { RECIPE_BY_ID, STARTING_RECIPES } from '../../src/data/recipes';
import { TRUCK_TIERS } from '../../src/data/locations';
import { DAYS } from '../../src/data/days';
import { ACHIEVEMENTS } from '../../src/data/achievements';
import { ARCHETYPES } from '../../src/data/customers';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string) {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
}

beforeEach(() => {
  (globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();
});

describe('progress defaults', () => {
  it('starts with a small float, three recipes and the starter cosmetics', () => {
    const p = defaultProgress();
    expect(p.money).toBeGreaterThan(0);
    expect(p.day).toBe(1);
    expect(p.unlockedRecipes.sort()).toEqual([...STARTING_RECIPES].sort());
    expect(p.cosmetics.length).toBeGreaterThanOrEqual(3);
    expect(p.truckTier).toBe(1);
  });
});

describe('save and load', () => {
  it('round-trips a progress object', () => {
    const p = defaultProgress();
    p.started = true;
    p.money = 512;
    p.day = 6;
    p.stats.served = 42;
    saveProgress(p);
    const loaded = loadProgress();
    expect(loaded).not.toBeNull();
    expect(loaded!.money).toBe(512);
    expect(loaded!.day).toBe(6);
    expect(loaded!.stats.served).toBe(42);
  });

  it('ignores saves that were never started', () => {
    saveProgress(defaultProgress());
    expect(loadProgress()).toBeNull();
  });

  it('survives corrupted json', () => {
    localStorage.setItem(SAVE_KEY, '{not json');
    expect(loadProgress()).toBeNull();
    expect(readAnySave()).toBeNull();
  });

  it('repairs out-of-range and unknown values', () => {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        started: true,
        day: -5,
        money: -80,
        reputation: 900,
        truckTier: 99,
        location: 'atlantis',
        unlockedRecipes: [],
        cosmetics: ['paint_sunny', 'not_a_cosmetic'],
        upgrades: { grill: 2 },
        settings: { music: 0.2 },
      }),
    );
    const p = readAnySave()!;
    expect(p.day).toBe(1);
    expect(p.money).toBe(0);
    expect(p.reputation).toBe(100);
    expect(p.truckTier).toBe(TRUCK_TIERS.length);
    expect(p.location).toBe('park');
    expect(p.unlockedRecipes.length).toBeGreaterThan(0);
    expect(p.cosmetics).toContain('paint_sunny');
    expect(p.cosmetics).not.toContain('not_a_cosmetic');
    expect(p.upgrades.grill).toBe(2);
    expect(p.upgrades.fryer).toBe(0);
    expect(p.settings.music).toBe(0.2);
    expect(p.settings.sfx).toBeGreaterThan(0);
  });

  it('clears the save', () => {
    const p = defaultProgress();
    p.started = true;
    saveProgress(p);
    clearSave();
    expect(loadProgress()).toBeNull();
  });
});

describe('upgrades and derived stats', () => {
  it('improves cooking speed and windows with levels', () => {
    const p = defaultProgress();
    const base = deriveStats(p);
    p.upgrades.grill = 2;
    p.upgrades.fryer = 1;
    const better = deriveStats(p);
    expect(better.cookSpeed.grill).toBeGreaterThan(base.cookSpeed.grill);
    expect(better.windowMult.grill).toBeGreaterThan(base.windowMult.grill);
    expect(better.cookSpeed.fryer).toBeGreaterThan(base.cookSpeed.fryer);
  });

  it('adds prep slots and patience from upgrades and tiers', () => {
    const p = defaultProgress();
    const base = deriveStats(p);
    p.upgrades.prep = 1;
    p.upgrades.patio = 1;
    expect(deriveStats(p).prepSlots).toBe(base.prepSlots + 1);
    expect(deriveStats(p).patienceMult).toBeGreaterThan(1);
  });

  it('scales with truck tiers', () => {
    const p = defaultProgress();
    const base = deriveStats(p);
    p.truckTier = TRUCK_TIERS.length;
    const top = deriveStats(p);
    expect(top.grillSlots + top.fryerSlots + top.prepSlots).toBeGreaterThan(
      base.grillSlots + base.fryerSlots + base.prepSlots,
    );
  });

  it('buys tiers in order and refuses when broke', () => {
    const p = defaultProgress();
    const next = nextTruckTier(p)!;
    p.money = next.cost - 1;
    expect(buyTruckTier(p)).toBe(false);
    p.money = next.cost;
    expect(buyTruckTier(p)).toBe(true);
    expect(p.truckTier).toBe(2);
    expect(p.money).toBe(0);
    expect(nextTruckTier(p)!.tier).toBe(3);
  });
});

describe('recipes', () => {
  it('gates unlocks by day, money and reputation', () => {
    const p = defaultProgress();
    const locked = RECIPE_BY_ID['burger'];
    expect(canUnlockRecipe(p, 'burger').ok).toBe(false);
    p.day = locked.unlock.day ?? 1;
    p.money = (locked.unlock.money ?? 0) + 10;
    expect(canUnlockRecipe(p, 'burger').ok).toBe(true);
    expect(unlockRecipe(p, 'burger')).toBe(true);
    expect(p.unlockedRecipes).toContain('burger');
    expect(canUnlockRecipe(p, 'burger').ok).toBe(false);
  });

  it('never unlocks without enough money', () => {
    const p = defaultProgress();
    p.day = 30;
    p.money = 0;
    expect(unlockRecipe(p, 'burger')).toBe(false);
  });
});

describe('cosmetics', () => {
  it('charges once and keeps the cosmetic owned', () => {
    const p = defaultProgress();
    const def = COSMETICS.find((c) => c.cost > 0 && c.unlockDay <= 1)!;
    p.money = def.cost + 5;
    expect(buyCosmetic(p, def.id)).toBe(true);
    expect(p.money).toBe(5);
    expect(buyCosmetic(p, def.id)).toBe(false);
    expect(p.cosmetics).toContain(def.id);
  });

  it('refuses cosmetics locked by day', () => {
    const p = defaultProgress();
    const def = COSMETICS.find((c) => c.unlockDay > p.day)!;
    p.money = 99999;
    expect(buyCosmetic(p, def.id)).toBe(false);
  });
});

describe('content targets', () => {
  it('ships the promised amount of content', () => {
    expect(DAYS.length).toBeGreaterThanOrEqual(15);
    expect(Object.keys(RECIPE_BY_ID).length).toBeGreaterThanOrEqual(8);
    expect(ARCHETYPES.length).toBeGreaterThanOrEqual(8);
    expect(TRUCK_TIERS.length).toBeGreaterThanOrEqual(4);
    expect(COSMETICS.length).toBeGreaterThanOrEqual(10);
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(10);
  });

  it('gives every recipe a valid station and assembly plan', () => {
    for (const recipe of Object.values(RECIPE_BY_ID)) {
      expect(recipe.components.length).toBeGreaterThan(0);
      for (const c of recipe.components) {
        expect(['grill', 'fryer', 'drink']).toContain(c.station);
        expect(c.cookTime).toBeGreaterThan(0);
        expect(c.burnTime).toBeGreaterThan(0);
      }
      expect(recipe.assembly.length).toBeGreaterThan(0);
      expect(recipe.price).toBeGreaterThan(0);
    }
  });

  it('keeps every day goal reachable in principle', () => {
    for (const day of DAYS) {
      expect(day.duration).toBeGreaterThan(30);
      expect(day.customers).toBeGreaterThan(0);
      expect(day.reward).toBeGreaterThan(0);
      if (day.goal.money) expect(day.goal.money).toBeLessThan(day.customers * 60);
    }
  });
});
