import * as THREE from 'three';
import type { CustomerArchetype } from '../core/types';
import { add, capsule, cone, cylinder, damp, roundedBox, sphere, torus } from './geometry';
import { toon, toonFresh } from './materials';
import { dishMesh } from './food';
import { RECIPE_BY_ID } from '../data/recipes';

export type Mood = 'neutral' | 'happy' | 'angry' | 'worried';

interface Parts {
  head: THREE.Group;
  eyes: THREE.Group[];
  pupils: THREE.Mesh[];
  brows: THREE.Mesh[];
  mouth: THREE.Mesh;
  cheeks: THREE.Mesh[];
  ears: THREE.Object3D[];
  tail: THREE.Object3D | null;
  arms: THREE.Object3D[];
  legs: THREE.Object3D[];
  body: THREE.Group;
  sweat: THREE.Mesh;
}

export class CustomerActor {
  readonly root = new THREE.Group();
  readonly bodyGroup = new THREE.Group();
  readonly bubble = new THREE.Group();
  private parts!: Parts;
  private mood: Mood = 'neutral';
  private moodBlend = 0;
  private phase = Math.random() * Math.PI * 2;
  private blinkTimer = 1 + Math.random() * 2;
  private blink = 0;
  private walkPhase = 0;
  private walking = false;
  private walkSpeed = 1.4;
  private target: THREE.Vector3 | null = null;
  private onArrive: (() => void) | null = null;
  private cheerTimer = 0;
  private stompTimer = 0;
  private readonly ringSegments: THREE.Mesh[] = [];
  private readonly dishHolder = new THREE.Group();
  private readonly bubblePlate: THREE.Group;
  private readonly baseY = 0;
  private hopTimer = 0;

  constructor(
    readonly archetype: CustomerArchetype,
    readonly recipeId: string,
    opts: { critic?: boolean } = {},
  ) {
    this.root.add(this.bodyGroup);
    this.parts = this.buildBody(opts.critic === true);
    this.bubblePlate = this.buildBubble();
    this.bubble.add(this.bubblePlate);
    this.bubble.position.set(0, 1.8, 0.12);
    this.bubble.rotation.x = -0.42;
    this.bubble.scale.setScalar(1);
    this.root.add(this.bubble);
    this.bubble.visible = false;
  }

  private buildBody(critic: boolean): Parts {
    const p = this.archetype.palette;
    const fur = toon(p.fur);
    const belly = toon(p.belly);
    const accent = toon(p.accent);
    const dark = toon(0x2c2431);
    const eyeWhite = toon(0xffffff);
    const pink = toon(0xff9fb0);

    const body = new THREE.Group();
    body.position.y = 0;
    this.bodyGroup.add(body);

    const legs: THREE.Object3D[] = [];
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.13, 0.16, 0);
      add(leg, capsule(0.075, 0.12, 8), fur, [0, 0.02, 0]);
      add(leg, roundedBox(0.16, 0.07, 0.22, 0.05), toon(0x6b4f3f), [0, -0.1, 0.02]);
      body.add(leg);
      legs.push(leg);
    }

    const torso = new THREE.Group();
    torso.position.y = 0.44;
    body.add(torso);
    add(torso, sphere(0.28, 18), fur, [0, 0, 0], [0, 0, 0], [1, 1.08, 0.92]);
    add(torso, sphere(0.2, 16), belly, [0, -0.02, 0.16], [0, 0, 0], [1, 1.05, 0.5]);
    add(torso, torus(0.19, 0.045, 8), accent, [0, 0.16, 0], [Math.PI / 2, 0, 0], [1.05, 1, 1]);

    const arms: THREE.Object3D[] = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.26, 0.06, 0);
      arm.rotation.z = side * 0.5;
      add(arm, capsule(0.065, 0.14, 8), fur, [0, -0.1, 0]);
      add(arm, sphere(0.075, 10), fur, [0, -0.2, 0]);
      torso.add(arm);
      arms.push(arm);
    }

    const head = new THREE.Group();
    head.position.set(0, 0.82, 0);
    body.add(head);
    add(head, sphere(0.33, 22), fur, [0, 0, 0], [0, 0, 0], [1, 0.98, 0.96]);
    add(head, sphere(0.15, 14), belly, [0, -0.09, 0.24], [0, 0, 0], [1.15, 0.8, 0.7]);

    const eyes: THREE.Group[] = [];
    const pupils: THREE.Mesh[] = [];
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(side * 0.125, 0.055, 0.27);
      add(eye, sphere(0.075, 14), eyeWhite, [0, 0, 0], [0, 0, 0], [1, 1.05, 0.6]);
      const pupil = add(eye, sphere(0.042, 12), dark, [side * 0.006, -0.004, 0.045], [0, 0, 0], [1, 1.1, 0.6]);
      add(eye, sphere(0.014, 8), eyeWhite, [side * 0.012, 0.02, 0.072]);
      head.add(eye);
      eyes.push(eye);
      pupils.push(pupil);
    }

    const brows: THREE.Mesh[] = [];
    for (const side of [-1, 1]) {
      const brow = add(head, roundedBox(0.1, 0.022, 0.03, 0.01), toon(0x4a3a45), [side * 0.125, 0.15, 0.29]);
      brows.push(brow);
    }

    const mouth = add(head, torus(0.055, 0.014, 6, Math.PI), toon(0x6b3a45), [0, -0.06, 0.31], [0, 0, Math.PI]);
    const cheeks: THREE.Mesh[] = [];
    for (const side of [-1, 1]) {
      cheeks.push(add(head, sphere(0.055, 10), toon(0xff9fb0, { opacity: 0.65 }), [side * 0.21, -0.03, 0.24], [0, 0, 0], [1.2, 0.8, 0.35]));
    }

    const sweat = add(head, sphere(0.035, 8), toon(0x8fd6ff, { opacity: 0.9 }), [0.3, 0.18, 0.1], [0, 0, 0], [1, 1.4, 1]);
    sweat.visible = false;

    const ears: THREE.Object3D[] = [];
    const tail = this.buildSpecies(head, ears, fur, belly, accent, pink, dark, torso);

    if (critic) {
      add(head, cylinder(0.16, 0.16, 0.22, 16), toon(0xffffff), [0, 0.33, 0]);
      add(head, cylinder(0.2, 0.18, 0.1, 16), toon(0xf4f1ec), [0, 0.22, 0]);
      add(head, sphere(0.1, 10), toon(0xffffff), [0.06, 0.44, 0]);
      add(head, sphere(0.085, 10), toon(0xffffff), [-0.07, 0.42, 0.04]);
    }

    return { head, eyes, pupils, brows, mouth, cheeks, ears, tail, arms, legs, body, sweat };
  }

  private buildSpecies(
    head: THREE.Group,
    ears: THREE.Object3D[],
    fur: THREE.Material,
    belly: THREE.Material,
    accent: THREE.Material,
    pink: THREE.Material,
    dark: THREE.Material,
    torso: THREE.Group,
  ): THREE.Object3D | null {
    const species = this.archetype.species;
    let tail: THREE.Object3D | null = null;

    const earPair = (make: (side: number) => THREE.Object3D) => {
      for (const side of [-1, 1]) {
        const ear = make(side);
        head.add(ear);
        ears.push(ear);
      }
    };

    switch (species) {
      case 'Cat':
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.19, 0.27, 0);
          e.rotation.z = side * -0.25;
          add(e, cone(0.1, 0.2, 4), fur, [0, 0.08, 0], [0, Math.PI / 4, 0], [1, 1, 0.6]);
          add(e, cone(0.055, 0.12, 4), pink, [0, 0.06, 0.03], [0, Math.PI / 4, 0], [1, 1, 0.5]);
          return e;
        });
        for (const side of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            add(head, roundedBox(0.16, 0.008, 0.008, 0.004), dark, [side * 0.26, -0.02 + i * 0.03, 0.2], [0, 0, side * (0.15 + i * 0.1)]);
          }
        }
        tail = new THREE.Group();
        tail.position.set(0, 0.3, -0.24);
        add(tail, torus(0.18, 0.045, 8, Math.PI * 0.9), fur, [0, 0.1, 0], [0, 0, 0.4]);
        break;
      case 'Rabbit':
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.12, 0.28, 0);
          e.rotation.z = side * -0.18;
          add(e, capsule(0.07, 0.26, 10), fur, [0, 0.15, 0], [0, 0, 0], [1, 1, 0.55]);
          add(e, capsule(0.04, 0.2, 8), pink, [0, 0.15, 0.025], [0, 0, 0], [1, 1, 0.4]);
          return e;
        });
        add(head, roundedBox(0.06, 0.07, 0.03, 0.01), toon(0xffffff), [0, -0.075, 0.32]);
        tail = new THREE.Group();
        tail.position.set(0, 0.36, -0.26);
        add(tail, sphere(0.1, 10), toon(0xffffff));
        break;
      case 'Bear':
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.22, 0.25, -0.02);
          add(e, sphere(0.09, 12), fur, [0, 0, 0], [0, 0, 0], [1, 1, 0.6]);
          add(e, sphere(0.05, 10), pink, [0, 0, 0.04], [0, 0, 0], [1, 1, 0.5]);
          return e;
        });
        tail = new THREE.Group();
        tail.position.set(0, 0.32, -0.26);
        add(tail, sphere(0.07, 10), fur);
        break;
      case 'Fox':
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.2, 0.28, -0.02);
          e.rotation.z = side * -0.2;
          add(e, cone(0.115, 0.26, 4), fur, [0, 0.1, 0], [0, Math.PI / 4, 0], [1, 1, 0.55]);
          add(e, cone(0.06, 0.16, 4), accent, [0, 0.08, 0.03], [0, Math.PI / 4, 0], [1, 1, 0.4]);
          return e;
        });
        tail = new THREE.Group();
        tail.position.set(0, 0.34, -0.25);
        tail.rotation.x = -0.5;
        add(tail, capsule(0.1, 0.2, 10), fur, [0, 0.12, -0.08], [0.5, 0, 0]);
        add(tail, sphere(0.1, 10), toon(0xfff3e2), [0, 0.24, -0.16]);
        break;
      case 'Raccoon':
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.21, 0.24, -0.01);
          add(e, sphere(0.085, 12), fur, [0, 0, 0], [0, 0, 0], [1, 1, 0.55]);
          add(e, sphere(0.05, 10), dark, [0, 0, 0.04], [0, 0, 0], [1, 1, 0.5]);
          return e;
        });
        add(head, roundedBox(0.3, 0.1, 0.06, 0.03), dark, [0, 0.06, 0.26]);
        tail = new THREE.Group();
        tail.position.set(0, 0.34, -0.24);
        tail.rotation.x = -0.4;
        for (let i = 0; i < 4; i++) {
          add(tail, sphere(0.09, 10), i % 2 ? dark : fur, [0, i * 0.11, -i * 0.03], [0, 0, 0], [1, 1, 1]);
        }
        break;
      case 'Panda':
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.22, 0.25, -0.02);
          add(e, sphere(0.09, 12), dark, [0, 0, 0], [0, 0, 0], [1, 1, 0.6]);
          return e;
        });
        for (const side of [-1, 1]) {
          add(head, sphere(0.11, 12), dark, [side * 0.13, 0.05, 0.22], [0, 0, 0], [1, 1.2, 0.35]);
        }
        for (const side of [-1, 1]) {
          add(torso, sphere(0.1, 10), dark, [side * 0.26, 0.06, 0], [0, 0, 0], [1, 1, 0.8]);
        }
        break;
      case 'Mouse':
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.23, 0.24, -0.01);
          add(e, sphere(0.13, 14), fur, [0, 0, 0], [0, 0, 0], [1, 1, 0.35]);
          add(e, sphere(0.09, 12), pink, [0, 0, 0.03], [0, 0, 0], [1, 1, 0.3]);
          return e;
        });
        tail = new THREE.Group();
        tail.position.set(0, 0.28, -0.24);
        for (let i = 0; i < 5; i++) {
          add(tail, capsule(0.022, 0.1, 6), pink, [i * 0.03, -i * 0.03, -i * 0.07], [0.4 + i * 0.2, 0, 0]);
        }
        break;
      case 'Penguin':
        add(head, cone(0.06, 0.14, 8), toon(0xffb347), [0, -0.06, 0.32], [Math.PI / 2, 0, 0]);
        add(torso, sphere(0.22, 16), belly, [0, -0.02, 0.12], [0, 0, 0], [0.85, 1.1, 0.55]);
        for (const side of [-1, 1]) {
          add(torso, sphere(0.1, 10), fur, [side * 0.27, 0.02, -0.02], [0, 0, side * 0.3], [0.5, 1.4, 0.9]);
        }
        break;
      case 'Owl':
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.19, 0.29, -0.02);
          e.rotation.z = side * -0.35;
          add(e, cone(0.075, 0.18, 6), fur, [0, 0.06, 0]);
          return e;
        });
        add(head, cone(0.055, 0.12, 8), toon(0xffb347), [0, -0.05, 0.31], [Math.PI / 2, 0, 0]);
        for (const side of [-1, 1]) {
          add(torso, sphere(0.14, 12), fur, [side * 0.25, 0.02, -0.04], [0, 0, side * 0.25], [0.55, 1.5, 0.85]);
        }
        break;
      case 'Hedgehog':
        for (let i = 0; i < 11; i++) {
          const a = -0.9 + (i / 10) * 1.8;
          add(head, cone(0.055, 0.16, 5), toon(0x7d573c), [Math.sin(a) * 0.26, 0.12 + Math.cos(a) * 0.12, -0.12], [0, 0, -a]);
        }
        for (let i = 0; i < 9; i++) {
          const a = -1 + (i / 8) * 2;
          add(torso, cone(0.06, 0.18, 5), toon(0x7d573c), [Math.sin(a) * 0.25, 0.16, -0.16], [0.9, 0, -a]);
        }
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.22, 0.2, 0.02);
          add(e, sphere(0.06, 10), fur, [0, 0, 0], [0, 0, 0], [1, 1, 0.5]);
          return e;
        });
        break;
      default:
        earPair((side) => {
          const e = new THREE.Group();
          e.position.set(side * 0.21, 0.25, 0);
          add(e, sphere(0.09, 12), fur, [0, 0, 0], [0, 0, 0], [1, 1, 0.6]);
          return e;
        });
    }

    if (tail) {
      torso.add(tail);
      (tail as THREE.Group).userData.baseRot = (tail as THREE.Group).rotation.z;
    }
    return tail;
  }

  private buildBubble(): THREE.Group {
    const g = new THREE.Group();
    const outline = add(g, roundedBox(0.62, 0.54, 0.08, 0.14), toon(0x4a3a52), [0, 0, 0]);
    outline.castShadow = false;
    const panel = add(g, roundedBox(0.56, 0.48, 0.07, 0.12), toon(0xfff6e9), [0, 0, 0.03]);
    panel.castShadow = false;
    add(g, roundedBox(0.44, 0.36, 0.02, 0.1), toon(0xffe9d0), [0, -0.02, 0.08]);
    const recipe = RECIPE_BY_ID[this.recipeId];
    if (recipe) {
      const dish = dishMesh(recipe, 1);
      dish.scale.setScalar(0.72);
      dish.position.set(0, -0.05, 0.14);
      dish.rotation.x = -0.1;
      this.dishHolder.add(dish);
    }
    g.add(this.dishHolder);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const seg = add(g, roundedBox(0.075, 0.05, 0.03, 0.018), toon(0x6ec6a0), [Math.cos(a) * 0.34, Math.sin(a) * 0.32 + 0.03, 0.02], [0, 0, a]);
      seg.castShadow = false;
      this.ringSegments.push(seg);
    }
    // little speech-bubble tail
    const tail = add(g, cone(0.1, 0.18, 4), toon(0x4a3a52), [0.02, -0.33, 0.02], [0, 0, Math.PI]);
    tail.castShadow = false;
    return g;
  }

  setBubbleVisible(v: boolean): void {
    this.bubble.visible = v;
  }

  setPatience(ratio: number): void {
    const clamped = Math.max(0, Math.min(1, ratio));
    const shown = Math.ceil(clamped * 12);
    const color = clamped > 0.55 ? 0x6ec6a0 : clamped > 0.28 ? 0xffd166 : 0xff6b6b;
    for (let i = 0; i < this.ringSegments.length; i++) {
      this.ringSegments[i].visible = i < shown;
      (this.ringSegments[i].material as THREE.MeshToonMaterial).color.setHex(color);
    }
    if (clamped < 0.3 && this.mood !== 'angry') this.setMood('worried');
    if (clamped >= 0.3 && this.mood === 'worried') this.setMood('neutral');
  }

  setMood(mood: Mood): void {
    if (this.mood === mood) return;
    this.mood = mood;
    this.moodBlend = 0;
    if (mood === 'angry') this.stompTimer = 0.7;
  }

  cheer(): void {
    this.cheerTimer = 1.1;
    this.setMood('happy');
  }

  hop(): void {
    this.hopTimer = 0.42;
  }

  /** Walk to a world position; onArrive fires once. */
  moveTo(target: THREE.Vector3, onArrive?: () => void, speed = 1.5): void {
    this.target = target.clone();
    this.onArrive = onArrive ?? null;
    this.walkSpeed = speed;
    this.walking = true;
  }

  leave(destination: THREE.Vector3, onDone?: () => void): void {
    this.setBubbleVisible(false);
    this.setMood('angry');
    this.moveTo(destination, onDone, 1.7);
  }

  faceTowards(x: number, z: number): void {
    const dx = x - this.root.position.x;
    const dz = z - this.root.position.z;
    this.root.rotation.y = Math.atan2(dx, dz);
  }

  update(dt: number, time: number): void {
    const parts = this.parts;
    this.phase += dt;

    if (this.walking && this.target) {
      const pos = this.root.position;
      const dx = this.target.x - pos.x;
      const dz = this.target.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.06) {
        this.walking = false;
        this.target = null;
        const cb = this.onArrive;
        this.onArrive = null;
        cb?.();
      } else {
        const step = Math.min(dist, this.walkSpeed * dt);
        pos.x += (dx / dist) * step;
        pos.z += (dz / dist) * step;
        const targetRot = Math.atan2(dx, dz);
        let diff = targetRot - this.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.root.rotation.y += diff * Math.min(1, dt * 10);
        this.walkPhase += dt * 9;
      }
    } else {
      this.walkPhase = damp(this.walkPhase % (Math.PI * 2), 0, 8, dt);
    }

    const swing = this.walking ? Math.sin(this.walkPhase) : 0;
    parts.legs.forEach((leg, i) => {
      leg.rotation.x = swing * 0.6 * (i === 0 ? 1 : -1);
    });
    parts.arms.forEach((arm, i) => {
      arm.rotation.x = this.walking ? -swing * 0.5 * (i === 0 ? 1 : -1) : Math.sin(this.phase * 1.6 + i) * 0.08;
    });

    const bob = Math.sin(this.phase * 3.2) * 0.02 + (this.walking ? Math.abs(Math.sin(this.walkPhase)) * 0.045 : 0);
    this.bodyGroup.position.y = this.baseY + bob;

    if (this.cheerTimer > 0) {
      this.cheerTimer -= dt;
      const t = 1.1 - this.cheerTimer;
      this.bodyGroup.position.y += Math.abs(Math.sin(t * 9)) * 0.14;
      this.bodyGroup.rotation.y = Math.sin(t * 7) * 0.14;
    } else {
      this.bodyGroup.rotation.y = damp(this.bodyGroup.rotation.y, 0, 6, dt);
    }

    if (this.hopTimer > 0) {
      this.hopTimer -= dt;
      this.bodyGroup.position.y += Math.sin((1 - this.hopTimer / 0.42) * Math.PI) * 0.22;
    }

    if (this.stompTimer > 0) {
      this.stompTimer -= dt;
      this.bodyGroup.position.x = Math.sin(this.stompTimer * 40) * 0.035;
    } else {
      this.bodyGroup.position.x = damp(this.bodyGroup.position.x, 0, 8, dt);
    }

    if (parts.tail) {
      const t = parts.tail;
      t.rotation.z = Math.sin(this.phase * 2.4) * 0.22 + (this.mood === 'happy' ? Math.sin(this.phase * 8) * 0.2 : 0);
    }

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blink = 0.12;
      this.blinkTimer = 2.2 + Math.random() * 2.6;
    }
    if (this.blink > 0) this.blink -= dt;

    this.applyMood(dt, time);

    const bubbleBob = Math.sin(time * 2 + this.phase) * 0.03;
    this.bubble.position.y = 1.74 + bubbleBob;
    this.bubble.rotation.z = Math.sin(time * 1.5 + this.phase) * 0.04;
    this.dishHolder.rotation.y = Math.sin(time * 0.8 + this.phase) * 0.3;
  }

  private applyMood(dt: number, time: number): void {
    const p = this.parts;
    this.moodBlend = Math.min(1, this.moodBlend + dt * 4);
    const target: Record<Mood, { brow: number; eyeY: number; mouth: number; mouthY: number }> = {
      neutral: { brow: 0, eyeY: 1, mouth: 1, mouthY: -0.06 },
      happy: { brow: 0.18, eyeY: 0.45, mouth: 1.5, mouthY: -0.055 },
      angry: { brow: -0.42, eyeY: 0.55, mouth: -0.9, mouthY: -0.075 },
      worried: { brow: 0.32, eyeY: 0.85, mouth: 0.5, mouthY: -0.05 },
    };
    const t = target[this.mood];
    const k = this.moodBlend;
    const blinkScale = this.blink > 0 ? 0.12 : 1;
    for (let i = 0; i < p.eyes.length; i++) {
      const side = i === 0 ? -1 : 1;
      const base = t.eyeY * blinkScale;
      p.eyes[i].scale.y = damp(p.eyes[i].scale.y, base, 12, dt);
      p.pupils[i].position.x = side * 0.006 + (this.mood === 'angry' ? -side * 0.008 : 0);
    }
    for (let i = 0; i < p.brows.length; i++) {
      const side = i === 0 ? -1 : 1;
      const rot = this.mood === 'angry' ? side * 0.5 : this.mood === 'worried' ? side * -0.4 : 0;
      p.brows[i].rotation.z = damp(p.brows[i].rotation.z, rot, 10, dt);
      p.brows[i].position.y = damp(p.brows[i].position.y, 0.15 + t.brow * 0.25, 10, dt);
      p.brows[i].visible = this.mood !== 'happy';
    }
    p.mouth.rotation.z = damp(p.mouth.rotation.z, this.mood === 'angry' ? 0 : Math.PI, 10, dt);
    p.mouth.scale.x = damp(p.mouth.scale.x, t.mouth, 10, dt);
    p.mouth.scale.y = damp(p.mouth.scale.y, this.mood === 'angry' ? 0.7 : 1, 10, dt);
    p.mouth.position.y = damp(p.mouth.position.y, t.mouthY, 10, dt);
    for (const cheek of p.cheeks) {
      cheek.scale.set(1.2, 0.8, 0.35);
      (cheek.material as THREE.MeshToonMaterial).opacity = this.mood === 'happy' ? 0.9 : 0.55;
    }
    p.sweat.visible = this.mood === 'worried' || this.mood === 'angry';
    if (p.sweat.visible) {
      p.sweat.position.y = 0.16 + Math.sin(time * 4) * 0.03;
    }
    void k;
  }

  /** Height used to place name tags and floating numbers. */
  get headWorldPosition(): THREE.Vector3 {
    return new THREE.Vector3(this.root.position.x, this.root.position.y + 1.85, this.root.position.z);
  }

  dispose(): void {
    this.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
    });
  }
}

/** A little wooden stool / counter marker for the queue. */
export function queueMarker(): THREE.Group {
  const g = new THREE.Group();
  add(g, cylinder(0.24, 0.26, 0.03, 14), toon(0xe8d3b0), [0, 0.015, 0]);
  return g;
}

export function criticGlow(): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), toonFresh(0xffe08a));
  mesh.material.transparent = true;
  mesh.material.opacity = 0.12;
  mesh.position.y = 0.7;
  return mesh;
}
