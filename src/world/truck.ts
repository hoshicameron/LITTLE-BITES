import * as THREE from 'three';
import type { Progress, StationId } from '../core/types';
import { add, capsule, cone, cylinder, damp, disposeTree, roundedBox, sphere, torus } from './geometry';
import { glow, makeSignTexture, toon } from './materials';

const PAINT: Record<string, number> = {
  paint_sunny: 0xffd08a,
  paint_mint: 0xa8e6cf,
  paint_berry: 0xffa8bd,
  paint_sky: 0x9fd8ff,
  paint_night: 0x5d5a80,
};

const AWNING: Record<string, number> = {
  awning_coral: 0xff7a59,
  awning_mint: 0x59b98f,
  awning_butter: 0xffc94d,
  awning_sky: 0x5fb4e8,
};

const LIGHTS: Record<string, number[]> = {
  lights_warm: [0xffd9a0, 0xffc07a],
  lights_candy: [0xff9fb0, 0x9fd8ff, 0xffe08a],
};

export const COUNTER_Y = 1.24;
export const WINDOW_Z = 1.12;

export class Truck {
  readonly group = new THREE.Group();
  readonly decoGroup = new THREE.Group();
  private paintColor = PAINT.paint_sunny;
  private awningColor = AWNING.awning_coral;
  private lightColors: number[] | null = null;
  private signStyle = 'sign_classic';
  private bulbs: { mesh: THREE.Mesh; phase: number }[] = [];
  private awningMesh: THREE.Group | null = null;
  private signMesh: THREE.Group | null = null;
  private exhaustPoint = new THREE.Vector3(-2.6, 2.4, -0.8);
  private driveT = -1;
  private sway = 0;
  private tier = 1;
  private open = true;
  private wheelSpin = 0;
  private wheels: THREE.Object3D[] = [];

  constructor() {
    this.group.add(this.decoGroup);
    this.build();
  }

  applyProgress(p: Progress): void {
    this.paintColor = PAINT[p.activeCosmetics.paint ?? 'paint_sunny'] ?? PAINT.paint_sunny;
    this.awningColor = AWNING[p.activeCosmetics.awning ?? 'awning_coral'] ?? AWNING.awning_coral;
    this.signStyle = p.activeCosmetics.sign ?? 'sign_classic';
    const lights = p.activeCosmetics.lights;
    this.lightColors = lights ? LIGHTS[lights] ?? null : null;
    this.tier = p.truckTier;
    this.build();
  }

  private clearBuilt(): void {
    for (let i = this.group.children.length - 1; i >= 0; i--) {
      const child = this.group.children[i];
      if (child === this.decoGroup) continue;
      this.group.remove(child);
      disposeTree(child);
    }
    this.bulbs = [];
    this.wheels = [];
  }

  private build(): void {
    this.clearBuilt();
    this.buildChassis();
    this.buildShell();
    this.buildCab();
    this.buildInterior();
    this.buildWheels();
    this.buildAwning();
    this.buildSign();
    this.buildLights();
    this.buildMenuBoard();
    this.buildDetails();
  }

  private buildChassis(): void {
    const body = toon(this.paintColor);
    const trim = toon(0x6b4f3f);
    const cream = toon(0xfff6e9);

    // lower body
    add(this.group, roundedBox(6.24, 0.8, 2.3, 0.22), body, [0, 0.82, 0]);
    add(this.group, roundedBox(6.3, 0.2, 2.34, 0.08), cream, [0, 1.2, 0]);
    add(this.group, roundedBox(6.36, 0.12, 2.4, 0.04), trim, [-0.1, 0.5, 0]);
    add(this.group, roundedBox(6.3, 0.26, 2.34, 0.1), trim, [0, 0.42, 0]);
    // painted stripe along the body
    add(this.group, roundedBox(6.26, 0.12, 2.32, 0.05), toon(0xfff6e9), [0, 1.04, 0]);
    // scalloped skirt
    for (let i = 0; i < 13; i++) {
      add(this.group, cylinder(0.1, 0.1, 0.06, 8), toon(i % 2 ? 0xfff6e9 : this.paintColor), [-3.0 + i * 0.5, 0.68, 1.16], [Math.PI / 2, 0, 0]);
      add(this.group, cylinder(0.1, 0.1, 0.06, 8), toon(i % 2 ? 0xfff6e9 : this.paintColor), [-3.0 + i * 0.5, 0.68, -1.16], [Math.PI / 2, 0, 0]);
    }
    // bumpers
    add(this.group, roundedBox(0.16, 0.24, 2.1, 0.06), toon(0x8d8d94), [-3.16, 0.62, 0]);
    add(this.group, roundedBox(0.16, 0.24, 2.1, 0.06), toon(0x8d8d94), [3.16, 0.62, 0]);
  }

  /** Upper body built as a shell so the service window is a real opening. */
  private buildShell(): void {
    const body = toon(this.paintColor);
    const inner = toon(0xf3d9b6);
    const wood = toon(0xbb8a5e);
    const cream = toon(0xfff6e9);
    const frontZ = 1.1;

    // roof
    add(this.group, roundedBox(6.24, 0.16, 2.32, 0.08), toon(this.paintColor), [0, 2.56, 0]);
    add(this.group, roundedBox(6.1, 0.06, 2.2, 0.03), cream, [0, 2.65, 0]);
    // back + sides
    add(this.group, roundedBox(6.2, 1.36, 0.1, 0.04), body, [0, 1.86, -1.1]);
    add(this.group, roundedBox(0.1, 1.36, 2.2, 0.04), body, [-3.1, 1.86, 0]);
    add(this.group, roundedBox(0.1, 1.36, 2.2, 0.04), body, [3.1, 1.86, 0]);
    // interior walls (slightly darker so the inside reads as depth)
    add(this.group, roundedBox(6.0, 1.3, 0.06, 0.02), inner, [0, 1.86, -1.04]);
    // ceiling panel: unlit-ish so the galley never falls into shadow
    add(this.group, roundedBox(6.0, 0.02, 2.08, 0.01), toon(0xfff1da, { emissive: 0x2a1c10 }), [0, 2.46, 0]);
    add(this.group, roundedBox(0.06, 1.3, 2.1, 0.02), inner, [-3.03, 1.86, 0]);
    add(this.group, roundedBox(0.06, 1.3, 2.1, 0.02), inner, [3.03, 1.86, 0]);
    // interior floor / work surface
    add(this.group, roundedBox(6.0, 0.1, 2.14, 0.03), wood, [0, 1.19, 0]);

    // tiled splashback behind the counter
    add(this.group, roundedBox(4.7, 0.68, 0.03, 0.01), toon(0xbfe3d6), [0.63, 1.6, -1.0]);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 13; col++) {
        const light = (row + col) % 2 === 0;
        add(
          this.group,
          roundedBox(0.32, 0.28, 0.02, 0.008),
          toon(light ? 0xe6f6ee : 0xd2ece0),
          [-1.42 + col * 0.34, 1.42 + row * 0.32, -0.985],
        );
      }
    }

    // back-wall dressing: shelf with jars, utensil rail, warm string lights
    add(this.group, roundedBox(2.4, 0.06, 0.24, 0.02), toon(0xc98f5e), [0.1, 2.16, -0.9]);
    const jars = [0xe2b45a, 0xd46a4f, 0x8fbf6a, 0xf0d9a8, 0xb98ab0];
    for (let i = 0; i < 5; i++) {
      add(this.group, cylinder(0.06, 0.06, 0.17, 10), toon(jars[i]), [-0.72 + i * 0.3, 2.28, -0.9]);
      add(this.group, cylinder(0.045, 0.05, 0.03, 10), toon(0xfff6e9), [-0.72 + i * 0.3, 2.38, -0.9]);
    }
    add(this.group, cylinder(0.015, 0.015, 1.9, 6), toon(0x9aa3ad), [0.1, 1.98, -0.96], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 4; i++) {
      const x = -0.6 + i * 0.45;
      add(this.group, roundedBox(0.05, 0.22, 0.02, 0.02), toon(0x8d8d94), [x, 1.86, -0.94]);
      add(this.group, roundedBox(0.09, 0.05, 0.03, 0.02), toon(0x6f7a86), [x, 1.76, -0.93]);
    }
    const bulbColors = [0xffd166, 0xffb3c1, 0xffd166, 0xa8e0c0, 0xffd166, 0xffb3c1, 0xffd166];
    for (let i = 0; i < 7; i++) {
      const x = -1.7 + i * 0.58;
      const drop = Math.sin((i / 6) * Math.PI) * 0.08;
      add(this.group, sphere(0.035, 8), glow(bulbColors[i], 1.2), [x, 2.44 - drop, -0.72]);
    }

    // front wall around the window opening
    add(this.group, roundedBox(1.66, 1.36, 0.1, 0.04), body, [-2.27, 1.86, frontZ]);
    add(this.group, roundedBox(0.38, 1.36, 0.1, 0.04), body, [2.91, 1.86, frontZ]);
    add(this.group, roundedBox(4.18, 0.2, 0.1, 0.04), body, [0.63, 2.42, frontZ]);
    // window frame
    add(this.group, roundedBox(4.3, 0.1, 0.14, 0.04), cream, [0.63, 2.33, 1.13]);
    add(this.group, roundedBox(4.3, 0.08, 0.14, 0.04), cream, [0.63, 1.2, 1.13]);
    add(this.group, roundedBox(0.1, 1.2, 0.14, 0.04), cream, [-1.5, 1.77, 1.13]);
    add(this.group, roundedBox(0.1, 1.2, 0.14, 0.04), cream, [2.76, 1.77, 1.13]);

    // serving counter that juts out
    add(this.group, roundedBox(4.4, 0.1, 0.62, 0.04), toon(0xffe3b8), [0.63, COUNTER_Y - 0.05, 1.3]);
    add(this.group, roundedBox(4.4, 0.08, 0.1, 0.03), toon(0xd9b48a), [0.63, COUNTER_Y - 0.12, 1.58]);
    // folded-up hatch above the window
    add(this.group, roundedBox(4.3, 0.1, 0.6, 0.04), body, [0.63, 2.52, 1.28], [-0.5, 0, 0]);
    add(this.group, roundedBox(4.3, 0.06, 0.1, 0.03), cream, [0.63, 2.68, 1.54], [-0.5, 0, 0]);
  }

  private buildCab(): void {
    const glass = toon(0x9fd8e8, { opacity: 0.55 });
    // windscreen on the front face of the cab
    add(this.group, roundedBox(0.1, 0.78, 1.5, 0.12), glass, [-3.11, 1.92, 0]);
    add(this.group, roundedBox(0.1, 0.86, 1.6, 0.14), toon(0x3a2b45), [-3.14, 1.9, 0]);
    // driver side window on the service side
    add(this.group, roundedBox(1.1, 0.66, 0.1, 0.12), glass, [-2.3, 1.92, 1.11]);
    add(this.group, roundedBox(1.2, 0.76, 0.08, 0.12), toon(0x3a2b45), [-2.3, 1.92, 1.06]);
    // door line
    add(this.group, roundedBox(0.06, 1.2, 0.06, 0.02), toon(0x8a6a52), [-1.66, 1.8, 1.14]);
    add(this.group, sphere(0.05, 8), toon(0xfff6e9), [-1.75, 1.72, 1.16]);
    // headlights
    add(this.group, sphere(0.12, 10), glow(0xfff3c4, 1.3), [-3.16, 0.86, 0.72]);
    add(this.group, sphere(0.12, 10), glow(0xfff3c4, 1.3), [-3.16, 0.86, -0.72]);
    add(this.group, cylinder(0.16, 0.16, 0.06, 12), toon(0x4a4048), [-3.14, 0.86, 0.72], [0, 0, Math.PI / 2]);
    add(this.group, cylinder(0.16, 0.16, 0.06, 12), toon(0x4a4048), [-3.14, 0.86, -0.72], [0, 0, Math.PI / 2]);
    // side mirror
    add(this.group, cylinder(0.02, 0.02, 0.26, 6), toon(0x6b4f3f), [-3.05, 2.2, 1.16], [0.5, 0, 0]);
    add(this.group, roundedBox(0.06, 0.2, 0.14, 0.04), toon(0x4a4048), [-3.05, 2.32, 1.26]);
  }

  private buildInterior(): void {
    const shelf = toon(0xd9b48a);
    add(this.group, roundedBox(4.4, 0.06, 0.42, 0.02), shelf, [0.4, 2.16, -0.8]);
    for (let i = 0; i < 6; i++) {
      const colors = [0xff9f43, 0xffe066, 0xff6b6b, 0x8fd06a, 0xf3e9dd, 0xd9a35c];
      add(this.group, cylinder(0.07, 0.07, 0.18, 10), toon(colors[i]), [-1.2 + i * 0.42, 2.28, -0.8]);
    }
    for (let i = 0; i < 3; i++) {
      add(this.group, cylinder(0.14, 0.14, 0.04, 12), toon(0x4a4048), [1.5 + i * 0.34, 2.24, -0.8], [Math.PI / 2, 0, 0]);
    }
    const light = new THREE.PointLight(0xffd9a0, 1.4, 4.2, 2);
    light.position.set(0.6, 2.1, 0.2);
    this.group.add(light);
  }

  private buildWheels(): void {
    const tyre = toon(0x39323c);
    const hub = toon(0xf4e3d0);
    for (const x of [-2.15, 1.85]) {
      for (const z of [-1.12, 1.12]) {
        const wheel = new THREE.Group();
        wheel.position.set(x, 0.42, z);
        add(wheel, cylinder(0.42, 0.42, 0.28, 18), tyre, [0, 0, 0], [Math.PI / 2, 0, 0]);
        add(wheel, cylinder(0.2, 0.2, 0.3, 12), hub, [0, 0, 0], [Math.PI / 2, 0, 0]);
        add(wheel, sphere(0.07, 8), toon(0xbfa88f), [0, 0, z > 0 ? 0.16 : -0.16]);
        this.group.add(wheel);
        this.wheels.push(wheel);
      }
    }
  }

  private buildAwning(): void {
    const g = new THREE.Group();
    const stripes = 8;
    const width = 4.9;
    const depth = 1.18;
    const angle = 0.3;
    const stripeW = width / stripes;
    for (let i = 0; i < stripes; i++) {
      const color = i % 2 === 0 ? this.awningColor : 0xfffaf0;
      const stripe = add(
        g,
        roundedBox(stripeW, 0.07, depth, 0.03),
        toon(color),
        [-width / 2 + stripeW / 2 + i * stripeW, 0, 0],
      );
      stripe.castShadow = true;
    }
    // scalloped edge
    for (let i = 0; i < stripes * 2; i++) {
      add(g, sphere(stripeW / 2.6, 10), toon(i % 2 === 0 ? this.awningColor : 0xfffaf0), [-width / 2 + stripeW / 2 + (i * stripeW) / 2, -0.03, depth / 2], [0, 0, 0], [1, 0.5, 0.6]);
    }
    g.position.set(0.63, 2.92, 0.96);
    g.rotation.x = angle;
    this.awningMesh = g;
    this.group.add(g);
    // slim support struts tucked at the ends of the awning
    add(this.group, cylinder(0.028, 0.028, 0.8, 6), toon(0xbfa88f), [-1.98, 2.56, 1.4], [0.5, 0, 0]);
    add(this.group, cylinder(0.028, 0.028, 0.8, 6), toon(0xbfa88f), [2.62, 2.56, 1.4], [0.5, 0, 0]);
  }

  private buildSign(): void {
    const g = new THREE.Group();
    const isNeon = this.signStyle === 'sign_neon';
    const isStar = this.signStyle === 'sign_star';
    const bg = isNeon ? '#2b2233' : isStar ? '#ffc94d' : '#3a2b45';
    const fg = isNeon ? '#ff8fb0' : isStar ? '#5a3a2b' : '#fff6e9';
    const tex = makeSignTexture('LITTLE BITES', {
      bg,
      fg,
      border: isNeon ? '#ff6f91' : '#ffe6b8',
      sub: 'fresh • cozy • tiny',
      width: 640,
      height: 256,
    });
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const board = add(g, roundedBox(2.5, 1.0, 0.12, 0.1), toon(0x3a2b45), [0, 0, 0]);
    board.castShadow = false;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 0.92), mat);
    face.position.z = 0.07;
    g.add(face);
    if (isNeon) {
      add(g, torus(0.34, 0.045, 8), glow(0xff6f91, 1.4), [0, 0, 0.1], [0, 0, 0]);
      add(g, sphere(0.2, 12), glow(0xff8fb0, 1.2), [0, 0, 0.1]);
    }
    if (isStar) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        add(g, cone(0.09, 0.2, 4), glow(0xffe08a, 1.2), [Math.cos(a) * 1.35, Math.sin(a) * 0.55, 0.1], [0, 0, a]);
      }
    }
    g.position.set(0.63, 3.24, 0.35);
    this.signMesh = g;
    this.group.add(g);
    add(this.group, roundedBox(0.1, 0.5, 0.1, 0.04), toon(0x8a6a52), [-0.45, 2.74, 0.35]);
    add(this.group, roundedBox(0.1, 0.5, 0.1, 0.04), toon(0x8a6a52), [1.75, 2.74, 0.35]);
  }

  private buildLights(): void {
    if (!this.lightColors) return;
    const colors = this.lightColors;
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const x = -2.15 + t * 5.0;
      const y = 2.52 + Math.sin(t * Math.PI) * 0.12;
      const z = 1.5 + Math.sin(t * Math.PI) * 0.06;
      const color = colors[i % colors.length];
      const mat = (glow(color, 1.6) as THREE.MeshBasicMaterial).clone();
      const bulb = add(this.group, sphere(0.055, 8), mat, [x, y, z]);
      bulb.castShadow = false;
      bulb.userData.baseColor = mat.color.clone();
      this.bulbs.push({ mesh: bulb, phase: i * 0.6 });
      if (i < 15) {
        const nx = -2.15 + ((i + 1) / 15) * 5.0;
        add(this.group, cylinder(0.008, 0.008, Math.abs(nx - x) + 0.01, 4), toon(0x6b4f3f), [(x + nx) / 2, y + 0.02, z], [0, 0, Math.PI / 2]);
      }
    }
    const lamp = new THREE.PointLight(colors[0], 6, 6, 2);
    lamp.position.set(0.63, 2.6, 1.5);
    this.group.add(lamp);
  }

  private buildMenuBoard(): void {
    const tex = makeSignTexture('MENU', { bg: '#3a2b45', fg: '#ffe6b8', width: 256, height: 320 });
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const g = new THREE.Group();
    add(g, roundedBox(0.58, 0.8, 0.07, 0.05), toon(0x3a2b45));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.53, 0.74), mat);
    face.position.z = 0.045;
    g.add(face);
    g.position.set(-2.33, 1.78, 1.19);
    g.rotation.y = 0;
    this.group.add(g);
  }

  private buildDetails(): void {
    // exhaust pipe
    add(this.group, cylinder(0.08, 0.08, 0.55, 10), toon(0x8d8d94), [-2.6, 1.0, -1.18], [0, 0, 0.1]);
    add(this.group, cylinder(0.1, 0.1, 0.06, 10), toon(0x6f6f78), [-2.65, 1.3, -1.18], [0, 0, 0.1]);
    this.exhaustPoint.set(-2.65, 1.36, -1.18);
    // bumper sticker & headlight glow
    add(this.group, roundedBox(0.5, 0.3, 0.03, 0.05), toon(0xfff6e9), [2.55, 0.9, 1.17], [0, 0, 0.05]);
    // roof rack for higher tiers
    if (this.tier >= 3) {
      add(this.group, roundedBox(1.6, 0.08, 1.4, 0.04), toon(0x6b4f3f), [-1.2, 2.58, 0]);
      for (let i = 0; i < 3; i++) {
        add(this.group, cylinder(0.1, 0.1, 0.3, 8), toon(0x8fd06a), [-1.7 + i * 0.5, 2.76, 0]);
      }
    }
    if (this.tier >= 4) {
      add(this.group, sphere(0.18, 12), glow(0xffe08a, 1.4), [1.9, 2.7, 0.2]);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        add(this.group, cone(0.07, 0.16, 4), glow(0xffd166, 1.2), [1.9 + Math.cos(a) * 0.3, 2.7 + Math.sin(a) * 0.3, 0.2], [0, 0, a]);
      }
    }
    if (this.tier >= 2) {
      add(this.group, roundedBox(2.0, 0.06, 0.06, 0.02), toon(0xf4e3d0), [1.2, 1.02, 1.14]);
    }
  }

  /** Rebuild decorative items from the cosmetics the player owns. */
  applyDecor(p: Progress): void {
    while (this.decoGroup.children.length) {
      const child = this.decoGroup.children[0];
      this.decoGroup.remove(child);
      disposeTree(child);
    }
    const deco = p.activeCosmetics.deco;
    if (deco === 'deco_plant') {
      const g = new THREE.Group();
      add(g, cylinder(0.13, 0.1, 0.2, 12), toon(0xd9755b), [0, 0.1, 0]);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        add(g, sphere(0.09, 8), toon(0x6fae5a), [Math.cos(a) * 0.07, 0.24 + (i % 3) * 0.07, Math.sin(a) * 0.07], [0, 0, 0], [1, 0.8, 1]);
      }
      g.position.set(2.65, COUNTER_Y, 1.2);
      this.decoGroup.add(g);
    } else if (deco === 'deco_gnome') {
      const g = new THREE.Group();
      add(g, cone(0.14, 0.22, 10), toon(0x5f9ea0), [0, 0.11, 0]);
      add(g, sphere(0.08, 10), toon(0xffd9b8), [0, 0.25, 0]);
      add(g, cone(0.1, 0.18, 10), toon(0xd94f4f), [0, 0.35, 0]);
      add(g, sphere(0.05, 8), toon(0xfff6e9), [0, 0.22, 0.06], [0, 0, 0], [1.6, 0.9, 0.8]);
      g.position.set(2.7, COUNTER_Y, 1.25);
      this.decoGroup.add(g);
    } else if (deco === 'deco_cat') {
      const g = new THREE.Group();
      add(g, sphere(0.13, 12), toon(0xfff6e9), [0, 0.13, 0]);
      add(g, sphere(0.11, 12), toon(0xfff6e9), [0, 0.28, 0]);
      add(g, cone(0.05, 0.09, 4), toon(0xfff6e9), [-0.06, 0.36, 0]);
      add(g, cone(0.05, 0.09, 4), toon(0xfff6e9), [0.06, 0.36, 0]);
      add(g, sphere(0.018, 6), toon(0x3a2b45), [-0.04, 0.29, 0.1]);
      add(g, sphere(0.018, 6), toon(0x3a2b45), [0.04, 0.29, 0.1]);
      add(g, capsule(0.03, 0.1, 6), toon(0xfff6e9), [0.11, 0.3, 0], [0, 0, -0.5]);
      g.position.set(2.72, COUNTER_Y, 1.18);
      this.decoGroup.add(g);
    } else if (deco === 'deco_flag') {
      const g = new THREE.Group();
      add(g, cylinder(0.015, 0.015, 0.9, 6), toon(0xbfa88f), [0, 0.45, 0]);
      const flag = add(g, roundedBox(0.4, 0.26, 0.02, 0.03), toon(0xff7a59), [0.21, 0.76, 0]);
      flag.rotation.y = 0.3;
      g.position.set(-2.0, COUNTER_Y, 1.35);
      this.decoGroup.add(g);
    }
  }

  stationAnchor(id: StationId, slot: number, slots: number): THREE.Vector3 {
    const centers: Record<StationId, number> = { grill: -1.05, fryer: -0.02, drink: 1.0, prep: 2.02 };
    const base = centers[id];
    const spacing = 0.42;
    const offset = slots > 1 ? (slot - (slots - 1) / 2) * spacing : 0;
    return new THREE.Vector3(base + offset, COUNTER_Y, 0.92);
  }

  driveIn(): void {
    this.driveT = 0;
    this.group.position.x = -16;
  }

  get exhaust(): THREE.Vector3 {
    return this.exhaustPoint.clone().add(this.group.position);
  }

  setOpen(open: boolean): void {
    this.open = open;
  }

  update(dt: number, time: number): void {
    if (this.driveT >= 0) {
      this.driveT = Math.min(1, this.driveT + dt * 0.85);
      const k = 1 - Math.pow(1 - this.driveT, 3);
      this.group.position.x = -16 * (1 - k);
      this.wheelSpin += dt * 10 * (1 - k);
      if (this.driveT >= 1) {
        this.group.position.x = 0;
        this.driveT = -1;
      }
    }
    for (const w of this.wheels) w.rotation.z = -this.wheelSpin;
    this.group.position.y = Math.sin(time * 1.6) * 0.012;

    if (this.awningMesh) {
      this.sway = damp(this.sway, Math.sin(time * 1.2) * 0.025, 2, dt);
      this.awningMesh.rotation.z = this.sway;
    }
    for (const b of this.bulbs) {
      const pulse = 0.82 + Math.sin(time * 2 + b.phase) * 0.18;
      const base = b.mesh.userData.baseColor as THREE.Color | undefined;
      if (base) (b.mesh.material as THREE.MeshBasicMaterial).color.copy(base).multiplyScalar(pulse);
    }
    if (this.signMesh) {
      const target = this.open ? 1 : 0.55;
      const s = damp(this.signMesh.scale.x, target, 4, dt);
      this.signMesh.scale.setScalar(s);
    }
  }
}
