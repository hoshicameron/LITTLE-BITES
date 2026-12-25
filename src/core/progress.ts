import { STARTING_RECIPES, RECIPE_BY_ID } from '../data/recipes';
import { TRUCK_TIERS, LOCATION_BY_ID } from '../data/locations';
import { COSMETIC_BY_ID } from '../data/upgrades';
import type { CosmeticId, CosmeticDef, Progress } from './types';

export const SAVE_KEY = 'little-bites.save.v1';

export function defaultProgress(): Progress {
  return {
    version: 1,
    started: false,
    day: 1,
    money: 30,
    reputation: 40,
    location: 'park',
    unlockedRecipes: [...STARTING_RECIPES],
    upgrades: { grill: 0, fryer: 0, prep: 0, drink: 0, warmer: 0, patio: 0, sign: 0 },
    truckTier: 1,
    cosmetics: ['paint_sunny', 'awning_coral', 'sign_classic'],
    activeCosmetics: { paint: 'paint_sunny', awning: 'awning_coral', sign: 'sign_classic' },
    stats: {
      served: 0,
      lost: 0,
      earned: 0,
      tips: 0,
      perfect: 0,
      burnt: 0,
      daysCompleted: 0,
      bestSatisfaction: 0,
    },
    achievements: [],
    daysCompleted: [],
    bestDay: {},
    tutorialDone: false,
    endingSeen: false,
    settings: { music: 0.5, sfx: 0.7, muted: false, quality: 'high' },
  };
}

function coerce(raw: unknown): Progress {
  const base = defaultProgress();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<Progress>;
  const merged: Progress = {
    ...base,
    ...src,
    upgrades: { ...base.upgrades, ...(src.upgrades ?? {}) },
    stats: { ...base.stats, ...(src.stats ?? {}) },
    settings: { ...base.settings, ...(src.settings ?? {}) },
    activeCosmetics: { ...base.activeCosmetics, ...(src.activeCosmetics ?? {}) },
  };
  if (!Array.isArray(merged.unlockedRecipes) || merged.unlockedRecipes.length === 0) {
    merged.unlockedRecipes = [...STARTING_RECIPES];
  }
  if (!Array.isArray(merged.cosmetics) || merged.cosmetics.length === 0) {
    merged.cosmetics = [...base.cosmetics];
  }
  if (!Array.isArray(merged.daysCompleted)) merged.daysCompleted = [];
  if (!Array.isArray(merged.achievements)) merged.achievements = [];
  if (typeof merged.bestDay !== 'object' || merged.bestDay === null) merged.bestDay = {};
  merged.day = Math.max(1, Math.floor(Number(merged.day) || 1));
  merged.money = Math.max(0, Number(merged.money) || 0);
  merged.reputation = Math.max(0, Math.min(100, Number(merged.reputation) || 0));
  merged.truckTier = Math.max(1, Math.min(TRUCK_TIERS.length, Math.floor(Number(merged.truckTier) || 1)));
  if (!LOCATION_BY_ID[merged.location]) merged.location = 'park';
  for (const id of merged.cosmetics) {
    if (!COSMETIC_BY_ID[id]) merged.cosmetics = merged.cosmetics.filter((c) => c !== id);
  }
  return merged;
}

export function loadProgress(): Progress | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.started) return null;
    return coerce(parsed);
  } catch {
    return null;
  }
}

export function readAnySave(): Progress | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return coerce(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(p));
  } catch {
    /* storage may be unavailable (private mode); the game stays playable */
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export interface DerivedStats {
  grillSlots: number;
  fryerSlots: number;
  prepSlots: number;
  drinkSlots: number;
  cookSpeed: Record<'grill' | 'fryer' | 'drink', number>;
  windowMult: Record<'grill' | 'fryer' | 'drink', number>;
  patienceMult: number;
  tipMult: number;
  warmerDecay: number;
  extraCustomers: number;
  mistakeDiscount: number;
  tier: number;
}

export function deriveStats(p: Progress): DerivedStats {
  const tier = TRUCK_TIERS[Math.min(p.truckTier, TRUCK_TIERS.length) - 1];
  const g = p.upgrades.grill;
  const f = p.upgrades.fryer;
  const d = p.upgrades.drink;
  const prep = p.upgrades.prep;
  return {
    grillSlots: 1 + (tier.bonus.grill ?? 0),
    fryerSlots: 1 + (tier.bonus.fryer ?? 0),
    prepSlots: 1 + (tier.bonus.prep ?? 0) + prep,
    drinkSlots: 1 + (tier.bonus.drink ?? 0),
    cookSpeed: {
      grill: 1 + 0.12 * g,
      fryer: 1 + 0.12 * f,
      drink: 1 + 0.15 * d,
    },
    windowMult: {
      grill: 1 + 0.14 * g,
      fryer: 1 + 0.14 * f,
      drink: 1 + 0.18 * d,
    },
    patienceMult: 1 + 0.18 * p.upgrades.patio,
    tipMult: 1 + 0.1 * p.upgrades.sign,
    warmerDecay: p.upgrades.warmer >= 2 ? 0.25 : p.upgrades.warmer >= 1 ? 0.5 : 1,
    extraCustomers: p.upgrades.sign >= 3 ? 2 : p.upgrades.sign >= 2 ? 1 : 0,
    mistakeDiscount: prep >= 2 ? 0.15 : prep >= 1 ? 0.5 : 1,
    tier: p.truckTier,
  };
}

export function canUnlockRecipe(p: Progress, recipeId: string): { ok: boolean; reason: string } {
  const recipe = RECIPE_BY_ID[recipeId];
  if (!recipe) return { ok: false, reason: 'Unknown recipe' };
  if (p.unlockedRecipes.includes(recipeId)) return { ok: false, reason: 'Already on the menu' };
  if (recipe.unlock.day && p.day < recipe.unlock.day) {
    return { ok: false, reason: `Opens on day ${recipe.unlock.day}` };
  }
  if (recipe.unlock.reputation && p.reputation < recipe.unlock.reputation) {
    return { ok: false, reason: `Needs ${recipe.unlock.reputation} reputation` };
  }
  if ((recipe.unlock.money ?? 0) > p.money) return { ok: false, reason: 'Not enough coins' };
  return { ok: true, reason: '' };
}

export function unlockRecipe(p: Progress, recipeId: string): boolean {
  const check = canUnlockRecipe(p, recipeId);
  if (!check.ok) return false;
  const recipe = RECIPE_BY_ID[recipeId];
  p.money -= recipe.unlock.money ?? 0;
  p.unlockedRecipes.push(recipeId);
  return true;
}

export function cosmeticUnlocked(p: Progress, id: CosmeticId): boolean {
  const def = COSMETIC_BY_ID[id];
  if (!def) return false;
  if (def.cost === 0) return true;
  return p.cosmetics.includes(id);
}

export function buyCosmetic(p: Progress, id: CosmeticId): boolean {
  const def = COSMETIC_BY_ID[id];
  if (!def || p.cosmetics.includes(id)) return false;
  if (def.unlockDay > p.day) return false;
  if (p.money < def.cost) return false;
  p.money -= def.cost;
  p.cosmetics.push(id);
  return true;
}

export function applyCosmetic(p: Progress, id: CosmeticId): boolean {
  const def = COSMETIC_BY_ID[id];
  if (!def) return false;
  if (!cosmeticUnlocked(p, id)) return false;
  p.activeCosmetics[def.group as CosmeticDef['group']] = id;
  return true;
}

export function nextTruckTier(p: Progress) {
  return TRUCK_TIERS[p.truckTier] ?? null;
}

export function buyTruckTier(p: Progress): boolean {
  const next = nextTruckTier(p);
  if (!next || p.money < next.cost) return false;
  p.money -= next.cost;
  p.truckTier += 1;
  return true;
}
