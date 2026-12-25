import type { CosmeticDef, SpecialEventDef, UpgradeDef } from '../core/types';

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'grill',
    name: 'Grill',
    icon: 'grill',
    desc: 'Cooks faster and forgives a little more.',
    levels: [
      { cost: 120, label: 'Non-stick plates', desc: 'Cook 12% faster, wider perfect window.' },
      { cost: 260, label: 'Even-heat burners', desc: 'Cook 24% faster, wider window.' },
      { cost: 520, label: 'Pro griddle', desc: 'Cook 36% faster, huge window.' },
    ],
  },
  {
    id: 'fryer',
    name: 'Fryer',
    icon: 'fryer',
    desc: 'Hotter oil, crispier everything.',
    levels: [
      { cost: 110, label: 'Fresh oil', desc: 'Fry 12% faster, wider window.' },
      { cost: 240, label: 'Double basket', desc: 'Fry 24% faster, wider window.' },
      { cost: 480, label: 'Turbo fryer', desc: 'Fry 36% faster, huge window.' },
    ],
  },
  {
    id: 'drink',
    name: 'Drink Fountain',
    icon: 'drink',
    desc: 'Smoother pours, fewer spills.',
    levels: [
      { cost: 90, label: 'New nozzles', desc: 'Pour 15% faster, wider window.' },
      { cost: 210, label: 'Chilled lines', desc: 'Pour 30% faster, wider window.' },
    ],
  },
  {
    id: 'prep',
    name: 'Prep Counter',
    icon: 'prep',
    desc: 'More room to build and plate.',
    levels: [
      { cost: 150, label: 'Extra board', desc: '+1 prep slot, assembly mistakes cost less.' },
      { cost: 330, label: 'Mise en place', desc: '+1 prep slot, wrong ingredients cost almost nothing.' },
    ],
  },
  {
    id: 'warmer',
    name: 'Order Warmer',
    icon: 'warmer',
    desc: 'Keeps finished dishes toasty.',
    levels: [
      { cost: 140, label: 'Warm shelf', desc: 'Ready dishes stay fresh twice as long.' },
      { cost: 300, label: 'Heat lamps', desc: 'Ready dishes barely cool at all.' },
    ],
  },
  {
    id: 'patio',
    name: 'Cozy Patio',
    icon: 'patio',
    desc: 'Somewhere nice to wait.',
    levels: [
      { cost: 160, label: 'Bunting & benches', desc: 'Customers wait 18% longer.' },
      { cost: 340, label: 'Shade umbrellas', desc: 'Customers wait 32% longer.' },
      { cost: 620, label: 'Little fire pit', desc: 'Customers wait 45% longer.' },
    ],
  },
  {
    id: 'sign',
    name: 'Marketing',
    icon: 'sign',
    desc: 'Tell the neighbourhood you exist.',
    levels: [
      { cost: 130, label: 'Chalkboard sign', desc: '+10% tips.' },
      { cost: 280, label: 'String lights', desc: '+20% tips, +1 customer per day.' },
      { cost: 560, label: 'Neon marquee', desc: '+35% tips, +2 customers per day.' },
    ],
  },
];

export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u])) as Record<
  UpgradeDef['id'],
  UpgradeDef
>;

export const COSMETICS: CosmeticDef[] = [
  { id: 'paint_sunny', name: 'Sunny Cream', group: 'paint', cost: 0, unlockDay: 0 },
  { id: 'paint_mint', name: 'Mint Soda', group: 'paint', cost: 60, unlockDay: 1 },
  { id: 'paint_berry', name: 'Berry Pop', group: 'paint', cost: 90, unlockDay: 2 },
  { id: 'paint_sky', name: 'Sky Blue', group: 'paint', cost: 90, unlockDay: 3 },
  { id: 'paint_night', name: 'Midnight Cocoa', group: 'paint', cost: 150, unlockDay: 6 },
  { id: 'awning_coral', name: 'Coral Stripes', group: 'awning', cost: 0, unlockDay: 0 },
  { id: 'awning_mint', name: 'Mint Stripes', group: 'awning', cost: 70, unlockDay: 2 },
  { id: 'awning_butter', name: 'Butter Stripes', group: 'awning', cost: 70, unlockDay: 3 },
  { id: 'awning_sky', name: 'Sky Stripes', group: 'awning', cost: 110, unlockDay: 5 },
  { id: 'sign_classic', name: 'Classic Sign', group: 'sign', cost: 0, unlockDay: 0 },
  { id: 'sign_neon', name: 'Neon Heart', group: 'sign', cost: 180, unlockDay: 5 },
  { id: 'sign_star', name: 'Star Burst', group: 'sign', cost: 240, unlockDay: 9 },
  { id: 'lights_warm', name: 'Warm Bulbs', group: 'lights', cost: 80, unlockDay: 2 },
  { id: 'lights_candy', name: 'Candy Bulbs', group: 'lights', cost: 130, unlockDay: 7 },
  { id: 'deco_plant', name: 'Potted Fern', group: 'deco', cost: 60, unlockDay: 1 },
  { id: 'deco_gnome', name: 'Truck Gnome', group: 'deco', cost: 100, unlockDay: 4 },
  { id: 'deco_cat', name: 'Lucky Cat', group: 'deco', cost: 170, unlockDay: 6 },
  { id: 'deco_flag', name: 'Tiny Flag', group: 'deco', cost: 90, unlockDay: 8 },
];

export const COSMETIC_BY_ID = Object.fromEntries(COSMETICS.map((c) => [c.id, c])) as Record<
  CosmeticDef['id'],
  CosmeticDef
>;

export const EVENTS: SpecialEventDef[] = [
  {
    id: 'rush',
    name: 'Lunch Rush',
    icon: 'rush',
    desc: 'A wave of hungry customers. Tips are better, patience is thinner.',
    crowdMult: 1.45,
    priceMult: 1,
    tipMult: 1.2,
    patienceMult: 0.85,
    stationSpeed: 1,
  },
  {
    id: 'critic',
    name: 'Food Critic',
    icon: 'critic',
    desc: 'Chef Marigold is visiting. Everything must be perfect.',
    crowdMult: 0.9,
    priceMult: 1,
    tipMult: 1,
    patienceMult: 1,
    stationSpeed: 1,
    critic: true,
  },
  {
    id: 'rain',
    name: 'Rainy Day',
    icon: 'rain',
    desc: 'Fewer customers, but wet walkers tip generously.',
    crowdMult: 0.7,
    priceMult: 1,
    tipMult: 1.45,
    patienceMult: 1.15,
    stationSpeed: 1,
  },
  {
    id: 'festival',
    name: 'Festival Night',
    icon: 'festival',
    desc: 'The whole town is out. Everything sells for more.',
    crowdMult: 1.3,
    priceMult: 1.3,
    tipMult: 1.15,
    patienceMult: 1,
    stationSpeed: 1,
  },
  {
    id: 'heatwave',
    name: 'Heat Wave',
    icon: 'heatwave',
    desc: 'Everyone wants a cold drink, and nobody wants to wait.',
    crowdMult: 1.15,
    priceMult: 1.05,
    tipMult: 1,
    patienceMult: 0.82,
    stationSpeed: 1,
    pushRecipe: ['lemonade', 'sundae', 'shake'],
  },
  {
    id: 'shortage',
    name: 'Ingredient Shortage',
    icon: 'shortage',
    desc: 'A delivery is late. Stations run a little slower today.',
    crowdMult: 0.9,
    priceMult: 1.1,
    tipMult: 1,
    patienceMult: 1.1,
    stationSpeed: 0.85,
  },
  {
    id: 'kids',
    name: 'School Outing',
    icon: 'kids',
    desc: 'Lots of little customers. Small orders, big smiles.',
    crowdMult: 1.25,
    priceMult: 0.95,
    tipMult: 1.1,
    patienceMult: 1.25,
    stationSpeed: 1.05,
  },
];

export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e])) as Record<
  SpecialEventDef['id'],
  SpecialEventDef
>;
