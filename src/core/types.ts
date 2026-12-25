/** Core domain types for LITTLE BITES. Kept free of rendering and DOM concerns. */

export type StationId = 'grill' | 'fryer' | 'drink' | 'prep';

export type CookStation = 'grill' | 'fryer' | 'drink';

export type IngredientId =
  | 'bun'
  | 'patty'
  | 'cheese'
  | 'lettuce'
  | 'tomato'
  | 'sauce'
  | 'onion'
  | 'pickle'
  | 'bacon'
  | 'egg'
  | 'sausage'
  | 'slaw'
  | 'mustard'
  | 'icecream'
  | 'sprinkles'
  | 'waffle'
  | 'banana'
  | 'choco'
  | 'lemon'
  | 'mint'
  | 'strawberry'
  | 'tortilla'
  | 'beans'
  | 'rice'
  | 'pepper'
  | 'fries'
  | 'fish'
  | 'ketchup'
  | 'batter'
  | 'berry';

/** One cooked part of a recipe (a patty on the grill, fries in the fryer, ...). */
export interface ComponentSpec {
  item: string;
  label: string;
  station: CookStation;
  /** Seconds of cooking until the perfect window opens. */
  cookTime: number;
  /** Length of the perfect window in seconds. */
  window: number;
  /** Seconds from the end of the window until the food is fully burnt. */
  burnTime: number;
  /** Needs a flip during cooking for top quality. */
  flip?: boolean;
}

export interface UnlockReq {
  money?: number;
  day?: number;
  reputation?: number;
  recipe?: string;
}

export interface Recipe {
  id: string;
  name: string;
  price: number;
  cost: number;
  /** Expected service time in seconds, used for customer expectations. */
  prepTime: number;
  tier: number;
  components: ComponentSpec[];
  /** Ordered assembly steps performed at the prep counter. */
  assembly: IngredientId[];
  unlock: UnlockReq;
  blurb: string;
}

export interface CustomerArchetype {
  id: string;
  name: string;
  species: string;
  /** 0.7 = impatient, 1.3 = very patient. */
  patience: number;
  /** Tip generosity multiplier. */
  tip: number;
  /** Appetite: how many dishes in one order. */
  orderSize: [number, number];
  favorite?: string;
  /** Relative spawn weight. */
  weight: number;
  minDay: number;
  palette: {
    fur: number;
    belly: number;
    ear?: number;
    accent: number;
  };
  trait: string;
  /** Extra reaction flourish on perfect service. */
  cheer?: 'jump' | 'spin' | 'dance';
}

export interface LocationDef {
  id: string;
  name: string;
  subtitle: string;
  unlockDay: number;
  /** Multiplies customer patience demand and prices. */
  priceMult: number;
  patienceMult: number;
  crowdMult: number;
  palette: {
    sky: [number, number];
    ground: number;
    ground2: number;
    accent: number;
    fog: number;
  };
  props: 'park' | 'plaza' | 'beach' | 'mountain';
  blurb: string;
}

export type UpgradeId =
  | 'grill'
  | 'fryer'
  | 'prep'
  | 'drink'
  | 'warmer'
  | 'patio'
  | 'sign';

export interface UpgradeLevel {
  cost: number;
  label: string;
  desc: string;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  desc: string;
  icon: string;
  levels: UpgradeLevel[];
}

export type CosmeticId =
  | 'paint_sunny'
  | 'paint_mint'
  | 'paint_berry'
  | 'paint_sky'
  | 'paint_cream'
  | 'paint_night'
  | 'awning_coral'
  | 'awning_mint'
  | 'awning_butter'
  | 'awning_sky'
  | 'sign_classic'
  | 'sign_neon'
  | 'sign_star'
  | 'lights_warm'
  | 'lights_candy'
  | 'deco_plant'
  | 'deco_gnome'
  | 'deco_cat'
  | 'deco_flag';

export interface CosmeticDef {
  id: CosmeticId;
  name: string;
  group: 'paint' | 'awning' | 'sign' | 'lights' | 'deco';
  cost: number;
  unlockDay: number;
}

export type SpecialEventId =
  | 'rush'
  | 'critic'
  | 'rain'
  | 'festival'
  | 'heatwave'
  | 'shortage'
  | 'kids';

export interface SpecialEventDef {
  id: SpecialEventId;
  name: string;
  icon: string;
  desc: string;
  crowdMult: number;
  priceMult: number;
  tipMult: number;
  patienceMult: number;
  stationSpeed: number;
  critic?: boolean;
  /** Recipe tags pushed by this event. */
  pushRecipe?: string[];
}

export interface DayDef {
  day: number;
  location: string;
  title: string;
  /** Length of service in seconds. */
  duration: number;
  /** Total customers scheduled. */
  customers: number;
  events?: SpecialEventId[];
  goal: { money?: number; satisfaction?: number; served?: number };
  reward: number;
  unlockRecipe?: string;
  blurb: string;
}

export interface TruckTier {
  tier: number;
  name: string;
  cost: number;
  blurb: string;
  /** Extra station slots granted. */
  bonus: { grill?: number; fryer?: number; prep?: number; drink?: number };
}

export interface OrderComponent {
  spec: ComponentSpec;
  state: 'pending' | 'cooking' | 'done' | 'ruined';
  quality: number;
  flipped: boolean;
}

export interface Order {
  id: string;
  recipeId: string;
  customerId: string;
  components: OrderComponent[];
  assembly: IngredientId[];
  built: IngredientId[];
  assembled: boolean;
  mistakes: number;
  state: 'waiting' | 'cooking' | 'assembling' | 'ready' | 'served' | 'lost';
  placedAt: number;
  readyAt: number;
  /** Decays while waiting on the warmer. */
  freshness: number;
}

export interface Customer {
  id: string;
  archetypeId: string;
  name: string;
  orderId: string;
  patience: number;
  patienceMax: number;
  state: 'arriving' | 'waiting' | 'leaving' | 'served' | 'angry';
  satisfaction: number;
  slot: number;
  critic?: boolean;
}

export interface Progress {
  version: number;
  started: boolean;
  day: number;
  money: number;
  reputation: number;
  location: string;
  unlockedRecipes: string[];
  upgrades: Record<UpgradeId, number>;
  truckTier: number;
  cosmetics: CosmeticId[];
  activeCosmetics: Partial<Record<CosmeticDef['group'], CosmeticId>>;
  stats: {
    served: number;
    lost: number;
    earned: number;
    tips: number;
    perfect: number;
    burnt: number;
    daysCompleted: number;
    bestSatisfaction: number;
  };
  achievements: string[];
  daysCompleted: number[];
  bestDay: Record<number, number>;
  tutorialDone: boolean;
  endingSeen: boolean;
  settings: Settings;
}

export interface Settings {
  music: number;
  sfx: number;
  muted: boolean;
  quality: 'low' | 'high';
}

export interface DayResult {
  day: number;
  location: string;
  earned: number;
  tips: number;
  spent: number;
  served: number;
  lost: number;
  satisfaction: number;
  reputationDelta: number;
  bonus: number;
  goalMet: boolean;
  perfect: number;
  burnt: number;
  isFinal: boolean;
}
