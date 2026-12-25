import * as THREE from 'three';
import type { IngredientId, Recipe } from '../core/types';
import { add, capsule, cone, cylinder, roundedBox, sphere, torus } from './geometry';
import { toon, toonFresh } from './materials';

const C = {
  bun: 0xe8b071,
  bunLight: 0xf3c48c,
  patty: 0x7a4a2b,
  pattyRaw: 0xd98f8f,
  cheese: 0xffc94d,
  lettuce: 0x7fc25b,
  tomato: 0xe8503f,
  sauce: 0xff9e57,
  onion: 0xf4e3f7,
  pickle: 0x7ea83f,
  bacon: 0xb4553f,
  mustard: 0xffcf3f,
  ketchup: 0xe23b3b,
  fries: 0xf7cf5c,
  icecream: 0xfff6ef,
  waffle: 0xe0a552,
  lemon: 0xffe066,
  mint: 0x6fce9c,
  strawberry: 0xf0526b,
  tortilla: 0xf3dfae,
  beans: 0x9c5b3c,
  rice: 0xfffaf0,
  pepper: 0xe0523c,
  choco: 0x5a3a2b,
  berry: 0xd94f8a,
  plate: 0xfffaf2,
  cup: 0xfdf6ea,
  pink: 0xffb3c7,
};

/** Height each ingredient adds when stacked into a dish. */
const HEIGHT: Record<string, number> = {
  bun: 0.11,
  patty: 0.1,
  cheese: 0.03,
  lettuce: 0.06,
  tomato: 0.04,
  sauce: 0.02,
  onion: 0.03,
  pickle: 0.05,
  bacon: 0.06,
  mustard: 0.02,
  ketchup: 0.02,
  fries: 0.24,
  icecream: 0.18,
  sprinkles: 0.02,
  waffle: 0.1,
  banana: 0.05,
  choco: 0.04,
  lemon: 0.07,
  mint: 0.03,
  strawberry: 0.09,
  tortilla: 0.06,
  beans: 0.05,
  rice: 0.04,
  pepper: 0.03,
  batter: 0.05,
  berry: 0.05,
  sausage: 0.1,
  toast: 0.09,
  fish: 0.14,
};

export function ingredientHeight(id: IngredientId | string): number {
  return HEIGHT[id] ?? 0.06;
}

/** Build a single ingredient resting with its base at y = 0. */
export function ingredientMesh(id: IngredientId | string): THREE.Group {
  const g = new THREE.Group();
  switch (id) {
    case 'bun':
      add(g, cylinder(0.21, 0.235, 0.11, 18), toon(C.bun), [0, 0.055, 0]);
      break;
    case 'patty':
      add(g, cylinder(0.215, 0.215, 0.09, 18), toon(C.patty), [0, 0.045, 0]);
      break;
    case 'cheese':
      add(g, roundedBox(0.42, 0.025, 0.42, 0.01), toon(C.cheese), [0, 0.02, 0], [0, Math.PI / 4, 0]);
      break;
    case 'lettuce': {
      add(g, cylinder(0.225, 0.225, 0.04, 18), toon(C.lettuce), [0, 0.02, 0]);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        add(g, sphere(0.07, 8), toon(0x8fd06a), [Math.cos(a) * 0.19, 0.03, Math.sin(a) * 0.19], [0, 0, 0], [1.2, 0.4, 1.2]);
      }
      break;
    }
    case 'tomato':
      add(g, cylinder(0.2, 0.2, 0.05, 16), toon(C.tomato), [0, 0.025, 0]);
      break;
    case 'sauce':
      add(g, cylinder(0.2, 0.2, 0.025, 16), toon(C.sauce), [0, 0.015, 0]);
      break;
    case 'onion':
      add(g, torus(0.16, 0.032, 6), toon(C.onion), [0, 0.035, 0], [Math.PI / 2, 0, 0]);
      break;
    case 'pickle':
      for (let i = 0; i < 3; i++) {
        add(g, cylinder(0.06, 0.06, 0.02, 10), toon(C.pickle), [-0.12 + i * 0.12, 0.015, (i % 2) * 0.05 - 0.02]);
      }
      break;
    case 'bacon':
      for (let i = 0; i < 2; i++) {
        add(g, roundedBox(0.38, 0.03, 0.09, 0.015), toon(C.bacon), [0, 0.02 + i * 0.03, -0.06 + i * 0.12], [0, 0, i ? 0.12 : -0.12]);
      }
      break;
    case 'mustard':
      add(g, torus(0.11, 0.022, 5, Math.PI * 1.4), toon(C.mustard), [0, 0.03, 0], [Math.PI / 2, 0, 0.4]);
      break;
    case 'ketchup':
      add(g, torus(0.1, 0.02, 5, Math.PI * 1.5), toon(C.ketchup), [0, 0.03, 0], [Math.PI / 2, 0, -0.3]);
      break;
    case 'fries': {
      add(g, cylinder(0.13, 0.1, 0.16, 14), toon(C.cup), [0, 0.08, 0]);
      add(g, cylinder(0.115, 0.115, 0.02, 14), toon(0xf4f1e6), [0, 0.165, 0]);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const r = 0.02 + (i % 3) * 0.028;
        add(
          g,
          roundedBox(0.035, 0.24, 0.035, 0.012),
          toon(i % 2 ? C.fries : 0xffe08a),
          [Math.cos(a) * r, 0.24, Math.sin(a) * r],
          [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22],
        );
      }
      break;
    }
    case 'icecream':
      add(g, sphere(0.15, 14), toon(C.icecream), [0, 0.13, 0], [0, 0, 0], [1.1, 0.95, 1.1]);
      break;
    case 'sprinkles':
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        add(
          g,
          roundedBox(0.05, 0.018, 0.018, 0.008),
          toon([0xff6f91, 0x6ec6ff, 0xffd166, 0x8fd06a][i % 4]),
          [Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1],
          [0, a, 0],
        );
      }
      break;
    case 'waffle': {
      add(g, roundedBox(0.42, 0.09, 0.42, 0.04), toon(C.waffle), [0, 0.05, 0]);
      for (let i = -1; i <= 1; i++) {
        add(g, roundedBox(0.36, 0.012, 0.03, 0.006), toon(0xc98c40), [0, 0.1, i * 0.13]);
        add(g, roundedBox(0.03, 0.012, 0.36, 0.006), toon(0xc98c40), [i * 0.13, 0.1, 0]);
      }
      break;
    }
    case 'banana':
      add(g, torus(0.14, 0.035, 6, Math.PI), toon(0xffe066), [0, 0.04, 0], [Math.PI / 2, 0, 0]);
      break;
    case 'choco':
      add(g, cylinder(0.1, 0.1, 0.05, 12), toon(C.choco), [0, 0.03, 0]);
      break;
    case 'lemon':
      add(g, sphere(0.09, 12), toon(C.lemon), [0, 0.07, 0], [0, 0, 0], [1, 0.9, 1]);
      break;
    case 'mint':
      add(g, sphere(0.05, 8), toon(C.mint), [-0.03, 0.04, 0], [0, 0, 0], [1.4, 0.6, 1]);
      add(g, sphere(0.05, 8), toon(0x59bb87), [0.04, 0.05, 0.02], [0, 0.6, 0], [1.4, 0.6, 1]);
      break;
    case 'strawberry':
      add(g, cone(0.075, 0.14, 10), toon(C.strawberry), [0, 0.07, 0], [Math.PI, 0, 0]);
      add(g, sphere(0.05, 8), toon(0x6fce9c), [0, 0.15, 0], [0, 0, 0], [1.3, 0.5, 1.3]);
      break;
    case 'tortilla':
      add(g, cylinder(0.26, 0.26, 0.055, 20), toon(C.tortilla), [0, 0.03, 0]);
      break;
    case 'beans':
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        add(g, sphere(0.045, 8), toon(C.beans), [Math.cos(a) * 0.11, 0.03, Math.sin(a) * 0.11], [0, 0, 0], [1, 0.7, 1.2]);
      }
      break;
    case 'rice':
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        add(g, roundedBox(0.03, 0.025, 0.05, 0.01), toon(C.rice), [Math.cos(a) * 0.12, 0.02, Math.sin(a) * 0.12], [0, a, 0]);
      }
      break;
    case 'pepper':
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        add(g, roundedBox(0.08, 0.025, 0.05, 0.012), toon(C.pepper), [Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1], [0, a, 0]);
      }
      break;
    case 'batter':
      add(g, torus(0.13, 0.045, 8), toon(0xd99b4f), [0, 0.05, 0], [Math.PI / 2, 0, 0]);
      break;
    case 'berry':
      add(g, sphere(0.065, 10), toon(C.berry), [0, 0.06, 0], [0, 0, 0], [1, 1, 1]);
      break;
    case 'sausage':
      add(g, capsule(0.07, 0.28, 10), toon(0xb8573c), [0, 0.07, 0], [0, 0, Math.PI / 2]);
      break;
    case 'toast':
      add(g, roundedBox(0.36, 0.08, 0.36, 0.03), toon(0xd9a35c), [0, 0.04, 0]);
      break;
    case 'fish':
      add(g, capsule(0.09, 0.2, 10), toon(0xe0a95f), [0, 0.08, 0], [0, 0, Math.PI / 2], [1.4, 1, 0.7]);
      break;
    default:
      add(g, sphere(0.1, 10), toon(C.bun), [0, 0.1, 0]);
  }
  return g;
}

/** A plated dish, built by stacking the recipe's ingredients in order. */
export function dishMesh(recipe: Recipe, quality = 1): THREE.Group {
  const g = new THREE.Group();
  add(g, roundedBox(0.66, 0.045, 0.56, 0.08), toon(C.plate), [0, 0.022, 0]);
  add(g, roundedBox(0.6, 0.02, 0.5, 0.06), toon(0xf4ecdd), [0, 0.045, 0]);
  let y = 0.055;
  const isStack = recipe.assembly.some((a) => a === 'bun' || a === 'patty' || a === 'tortilla');
  for (let i = 0; i < recipe.assembly.length; i++) {
    const ing = recipe.assembly[i];
    const m = ingredientMesh(ing);
    if (isStack) {
      m.position.set((i % 2 === 0 ? 0.01 : -0.01), y, (i % 3 === 0 ? 0.01 : -0.01));
      m.rotation.y = (i * 0.7) % Math.PI;
      y += ingredientHeight(ing) * 0.92;
    } else {
      const a = (i / Math.max(1, recipe.assembly.length)) * Math.PI * 2;
      m.position.set(Math.cos(a) * 0.14, 0.055, Math.sin(a) * 0.1);
      m.scale.setScalar(0.8);
      m.rotation.y = a;
      y = Math.max(y, 0.12);
    }
    g.add(m);
  }
  if (quality < 0.6) {
    const burnt = toonFresh(0x4a3a2f);
    burnt.transparent = true;
    burnt.opacity = (0.6 - quality) * 0.9;
    g.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && mesh.material !== burnt) {
        const overlay = new THREE.Mesh(mesh.geometry, burnt);
        overlay.scale.setScalar(1.02);
        mesh.add(overlay);
      }
    });
  }
  return g;
}

export interface RawItem {
  group: THREE.Group;
  tint: THREE.MeshToonMaterial[];
  raw: THREE.Color;
  cooked: THREE.Color;
  burnt: THREE.Color;
}

const RAW_COLORS: Record<string, [number, number]> = {
  fries: [0xf2e3b0, 0xf7cf5c],
  patty: [0xd98f8f, 0x7a4a2b],
  sausage: [0xe0a0a0, 0xb8573c],
  toast: [0xf0e2c4, 0xd9a35c],
  waffle: [0xf2e3c0, 0xe0a552],
  rings: [0xf0e2c0, 0xd99b4f],
  fish: [0xf5ead2, 0xe0a95f],
  tortilla: [0xf6ecd2, 0xe0b878],
  beans: [0xc48a6a, 0x9c5b3c],
  lemonade: [0xfff4f8, 0xff8fb0],
  softserve: [0xffffff, 0xfff3e2],
  shake: [0xffffff, 0xffd9e6],
};

/** A raw component as it appears on a station, with tintable cook surfaces. */
export function rawItemMesh(item: string): RawItem {
  const group = new THREE.Group();
  const tint: THREE.MeshToonMaterial[] = [];
  const [rawHex, cookedHex] = RAW_COLORS[item] ?? [0xf0e2c4, 0xd9a35c];
  const mat = toonFresh(rawHex);
  tint.push(mat);

  if (item === 'fries') {
    const cup = add(group, cylinder(0.14, 0.1, 0.14, 12), toon(C.cup), [0, 0.07, 0]);
    cup.castShadow = false;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      add(group, roundedBox(0.035, 0.22, 0.035, 0.01), mat, [Math.cos(a) * 0.05, 0.2, Math.sin(a) * 0.05], [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2]);
    }
  } else if (item === 'patty' || item === 'beans') {
    add(group, cylinder(0.19, 0.19, 0.07, 16), mat, [0, 0.04, 0]);
  } else if (item === 'sausage') {
    add(group, capsule(0.065, 0.24, 10), mat, [0, 0.06, 0], [0, 0, Math.PI / 2]);
  } else if (item === 'rings') {
    for (let i = 0; i < 3; i++) {
      add(group, torus(0.09, 0.035, 8), mat, [i * 0.03 - 0.03, 0.05 + i * 0.05, (i % 2) * 0.04], [Math.PI / 2, 0, 0]);
    }
  } else if (item === 'fish') {
    add(group, capsule(0.08, 0.18, 10), mat, [0, 0.07, 0], [0, 0, Math.PI / 2], [1.3, 1, 0.7]);
  } else if (item === 'waffle') {
    add(group, roundedBox(0.36, 0.07, 0.36, 0.03), mat, [0, 0.04, 0]);
  } else if (item === 'tortilla') {
    add(group, cylinder(0.22, 0.22, 0.04, 16), mat, [0, 0.02, 0]);
  } else if (item === 'lemonade' || item === 'shake') {
    const cup = add(group, cylinder(0.1, 0.085, 0.24, 14), toon(C.cup, { opacity: 0.85 }), [0, 0.12, 0]);
    cup.castShadow = false;
    const liquid = add(group, cylinder(0.088, 0.075, 0.2, 14), mat, [0, 0.1, 0]);
    liquid.scale.y = 0.02;
    (liquid as THREE.Mesh & { userData: { fill: THREE.Mesh } }).userData.fill = liquid;
    group.userData.fillMesh = liquid;
    if (item === 'shake') {
      add(group, sphere(0.11, 12), toon(0xfff3e2), [0, 0.27, 0], [0, 0, 0], [1, 0.8, 1]);
    }
  } else if (item === 'softserve') {
    const swirl = add(group, cone(0.11, 0.2, 14), toon(0xe8c9a0), [0, 0.1, 0], [Math.PI, 0, 0]);
    swirl.castShadow = false;
    const cream = add(group, sphere(0.1, 12), mat, [0, 0.22, 0], [0, 0, 0], [1, 1.3, 1]);
    (cream as THREE.Mesh & { userData: { fill: THREE.Mesh } }).userData.fill = cream;
    group.userData.fillMesh = cream;
  } else {
    add(group, roundedBox(0.32, 0.07, 0.3, 0.03), mat, [0, 0.035, 0]);
  }

  return {
    group,
    tint,
    raw: new THREE.Color(rawHex),
    cooked: new THREE.Color(cookedHex),
    burnt: new THREE.Color(0x3d2b20),
  };
}
