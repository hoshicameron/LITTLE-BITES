import type { LocationDef, TruckTier } from '../core/types';

export const LOCATIONS: LocationDef[] = [
  {
    id: 'park',
    name: 'Riverside Park',
    subtitle: 'Day 1-3',
    unlockDay: 1,
    priceMult: 1,
    patienceMult: 1,
    crowdMult: 1,
    palette: { sky: [0x8fd0ff, 0xfff0d4], ground: 0x9ed99a, ground2: 0x8ccf88, accent: 0xffb703, fog: 0xe6f4e6 },
    props: 'park',
    blurb: 'Ducks, dappled shade, and a bench with your name on it.',
  },
  {
    id: 'plaza',
    name: 'Downtown Plaza',
    subtitle: 'Day 4-7',
    unlockDay: 4,
    priceMult: 1.12,
    patienceMult: 0.92,
    crowdMult: 1.1,
    palette: { sky: [0x7fc6ff, 0xffe9c7], ground: 0xc9c2b8, ground2: 0xb3aba1, accent: 0xff6b6b, fog: 0xe4ecf5 },
    props: 'plaza',
    blurb: 'Busy sidewalks and office lunches. They are hungry and they are late.',
  },
  {
    id: 'beach',
    name: 'Beach Boardwalk',
    subtitle: 'Day 8-11',
    unlockDay: 8,
    priceMult: 1.25,
    patienceMult: 0.95,
    crowdMult: 1.15,
    palette: { sky: [0x8fd3ff, 0xfff0c9], ground: 0xf2dfb4, ground2: 0xe8d0a0, accent: 0x2ec4b6, fog: 0xe8f6ff },
    props: 'beach',
    blurb: 'Salt in the air, sand in the fries. Worth it.',
  },
  {
    id: 'mountain',
    name: 'Mountain Night Market',
    subtitle: 'Day 12-15',
    unlockDay: 12,
    priceMult: 1.4,
    patienceMult: 0.9,
    crowdMult: 1.25,
    palette: { sky: [0x2b3a67, 0x7f6bb0], ground: 0x4a5568, ground2: 0x3c4556, accent: 0xffd166, fog: 0x2a3350 },
    props: 'mountain',
    blurb: 'Lanterns, cold air, and the biggest crowds of the season.',
  },
];

export const LOCATION_BY_ID: Record<string, LocationDef> = Object.fromEntries(
  LOCATIONS.map((l) => [l.id, l]),
);

export const TRUCK_TIERS: TruckTier[] = [
  { tier: 1, name: 'Rusty Roller', cost: 0, blurb: 'A humble start with a squeaky wheel.', bonus: {} },
  { tier: 2, name: 'Cozy Cruiser', cost: 450, blurb: 'Fresh paint, bigger grill, happier cook.', bonus: { grill: 1 } },
  { tier: 3, name: 'Sunny Sprinter', cost: 1200, blurb: 'A proper little kitchen on wheels.', bonus: { grill: 1, fryer: 1, prep: 1 } },
  { tier: 4, name: 'Star Bistro', cost: 2600, blurb: 'People queue around the block for this one.', bonus: { grill: 1, fryer: 1, prep: 1, drink: 1 } },
];
