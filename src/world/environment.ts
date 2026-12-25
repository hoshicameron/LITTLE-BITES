import * as THREE from 'three';
import type { LocationDef } from '../core/types';
import { add, cone, cylinder, disposeTree, makeRng, randRange, roundedBox, sphere, torus } from './geometry';
import { glow, toon } from './materials';

interface PropOpts {
  rain?: boolean;
  night?: boolean;
}

/** Builds the surroundings for each location. Everything is procedural. */
export class Environment {
  readonly group = new THREE.Group();
  private animated: ((dt: number, time: number) => void)[] = [];
  private rain: THREE.Points | null = null;
  private rainVel: Float32Array | null = null;

  build(location: LocationDef, opts: PropOpts = {}): void {
    this.clear();
    const rng = makeRng(location.id.length * 7919 + 13);
    this.buildGround(location, rng);
    switch (location.props) {
      case 'park':
        this.buildPark(rng);
        break;
      case 'plaza':
        this.buildPlaza(rng);
        break;
      case 'beach':
        this.buildBeach(rng);
        break;
      case 'mountain':
        this.buildMountain(rng);
        break;
    }
    this.buildQueueMarkers();
    this.buildCommon(location, rng, opts);
    if (opts.rain) this.buildRain();
  }

  private buildGround(location: LocationDef, rng: () => number): void {
    const g = new THREE.Group();
    add(g, cylinder(34, 34, 0.4, 56), toon(location.palette.ground), [0, -0.2, 0]);
    add(g, cylinder(11.5, 11.5, 0.1, 48), toon(location.palette.ground2), [1.2, 0.03, 1.6]);
    // stepping stones leading past the truck
    for (let i = 0; i < 9; i++) {
      const stone = add(g, cylinder(randRange(rng, 0.4, 0.62), randRange(rng, 0.42, 0.64), 0.07, 9), toon(0xe9dcc3), [2.0 + i * 1.1, 0.05, 4.15 + Math.sin(i * 1.3) * 0.35]);
      stone.rotation.y = rng() * Math.PI;
    }
    for (let i = 0; i < 22; i++) {
      const a = rng() * Math.PI * 2;
      const r = randRange(rng, 4, 16);
      add(g, sphere(randRange(rng, 0.08, 0.2), 8), toon(location.palette.accent, { opacity: 0.5 }), [Math.cos(a) * r, 0.06, Math.sin(a) * r], [0, 0, 0], [1, 0.3, 1]);
    }
    this.group.add(g);
  }

  /** Keep the stage in front of the truck clear of scenery. */
  private blocked(x: number, z: number): boolean {
    return x > -5.5 && x < 10.5 && z > -3.5 && z < 7.5;
  }

  private tree(x: number, z: number, scale: number, leaf: number, trunk = 0x9a6b4a): THREE.Group {
    const g = new THREE.Group();
    add(g, cylinder(0.12 * scale, 0.18 * scale, 1.5 * scale, 8), toon(trunk), [0, 0.75 * scale, 0]);
    for (let i = 0; i < 3; i++) {
      add(
        g,
        sphere(0.75 * scale, 12),
        toon(i === 1 ? leaf : new THREE.Color(leaf).offsetHSL(0, 0, i === 0 ? 0.04 : -0.05).getHex()),
        [Math.cos(i * 2.1) * 0.35 * scale, (1.6 + i * 0.35) * scale, Math.sin(i * 2.1) * 0.3 * scale],
        [0, 0, 0],
        [1, 0.9, 1],
      );
    }
    g.position.set(x, 0, z);
    this.group.add(g);
    return g;
  }

  private bush(x: number, z: number, scale: number, color: number): void {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      add(g, sphere(0.32 * scale, 10), toon(color), [i * 0.22 * scale - 0.2 * scale, 0.22 * scale + (i % 2) * 0.06, (i % 2) * 0.1], [0, 0, 0], [1, 0.85, 1]);
    }
    g.position.set(x, 0, z);
    this.group.add(g);
  }

  private bench(x: number, z: number, rot = 0): void {
    const g = new THREE.Group();
    add(g, roundedBox(1.3, 0.09, 0.42, 0.03), toon(0xc98c5a), [0, 0.45, 0]);
    add(g, roundedBox(1.3, 0.34, 0.08, 0.03), toon(0xc98c5a), [0, 0.66, -0.18], [-0.12, 0, 0]);
    for (const side of [-1, 1]) {
      add(g, roundedBox(0.08, 0.45, 0.4, 0.02), toon(0x6b4f3f), [side * 0.55, 0.22, 0]);
    }
    g.position.set(x, 0, z);
    g.rotation.y = rot;
    this.group.add(g);
  }

  private lamp(x: number, z: number, warm = 0xffe0a8): void {
    const g = new THREE.Group();
    add(g, cylinder(0.06, 0.08, 3.0, 8), toon(0x4a4048), [0, 1.5, 0]);
    add(g, torus(0.22, 0.04, 6, Math.PI), toon(0x4a4048), [0.16, 2.95, 0], [0, 0, 0]);
    const bulb = add(g, sphere(0.14, 10), glow(warm, 1.5), [0.32, 2.9, 0]);
    bulb.castShadow = false;
    const light = new THREE.PointLight(warm, 5, 7, 2);
    light.position.set(0.32, 2.85, 0);
    g.add(light);
    g.position.set(x, 0, z);
    this.group.add(g);
  }

  private buildPark(rng: () => number): void {
    for (let i = 0; i < 9; i++) {
      const a = rng() * Math.PI * 2;
      const r = randRange(rng, 8, 16);
      const tx = Math.cos(a) * r - 1;
      const tz = Math.sin(a) * r - 2;
      if (this.blocked(tx, tz)) continue;
      this.tree(tx, tz, randRange(rng, 0.8, 1.35), 0x7fc25b);
    }
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2;
      const r = randRange(rng, 4.5, 12);
      const bx = Math.cos(a) * r + 1;
      const bz = Math.sin(a) * r - 1.5;
      if (this.blocked(bx, bz)) continue;
      this.bush(bx, bz, randRange(rng, 0.8, 1.3), 0x8fd06a);
    }
    this.bench(-5.2, 3.4, 0.5);
    this.bench(7.4, -1.6, -0.6);
    this.lamp(-6.4, 2.2);
    this.lamp(8.6, 2.6);
    // pond
    const pond = new THREE.Group();
    add(pond, cylinder(3.1, 3.3, 0.1, 24), toon(0x8fd6e8, { opacity: 0.85 }), [0, 0.09, 0]);
    add(pond, torus(3.2, 0.12, 8), toon(0xd9c9a8), [0, 0.12, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++) {
      add(pond, cylinder(0.28, 0.28, 0.03, 12), toon(0x6fae5a), [-0.8 + i * 0.9, 0.14, 0.4 - i * 0.5]);
    }
    pond.position.set(-8.5, 0, -6.5);
    this.group.add(pond);
    // distant hills
    for (let i = 0; i < 5; i++) {
      add(this.group, sphere(4.5, 16), toon(0x9ed99a), [-16 + i * 9, -3.4, -18], [0, 0, 0], [1.4, 0.8, 1]);
    }
  }

  private buildPlaza(rng: () => number): void {
    for (let i = 0; i < 8; i++) {
      const w = randRange(rng, 2.6, 4.4);
      const h = randRange(rng, 4, 9);
      const x = -15 + i * 4.3 + randRange(rng, -0.6, 0.6);
      const z = randRange(rng, -19, -13);
      const b = new THREE.Group();
      add(b, roundedBox(w, h, 3.4, 0.2), toon([0xf2d5c4, 0xd9e4ee, 0xf7e9c8, 0xe6d4e8][i % 4]), [0, h / 2, 0]);
      for (let row = 0; row < Math.floor(h / 1.5); row++) {
        for (let col = 0; col < 3; col++) {
          add(b, roundedBox(0.55, 0.6, 0.06, 0.05), glow(0xfff0c4, 0.85), [-0.85 + col * 0.85, 1.1 + row * 1.5, 1.72]);
        }
      }
      b.position.set(x, 0, z);
      this.group.add(b);
    }
    // paving lines
    for (let i = 0; i < 9; i++) {
      add(this.group, roundedBox(0.06, 0.02, 12, 0.01), toon(0xa89f96), [-8 + i * 2.2, 0.06, 2]);
    }
    this.lamp(-6.2, 2.4);
    this.lamp(8.2, 3.4);
    this.bench(9.6, 0.2, -0.8);
    for (let i = 0; i < 4; i++) {
      const planter = new THREE.Group();
      add(planter, cylinder(0.42, 0.36, 0.5, 12), toon(0xc9b6a0), [0, 0.25, 0]);
      add(planter, sphere(0.34, 10), toon(0x7fc25b), [0, 0.62, 0], [0, 0, 0], [1, 0.8, 1]);
      planter.position.set(-6.8 + i * 1.6, 0, -0.6);
      this.group.add(planter);
    }
    // fountain
    const fountain = new THREE.Group();
    add(fountain, cylinder(1.5, 1.7, 0.5, 24), toon(0xd9cbb8), [0, 0.25, 0]);
    add(fountain, cylinder(1.35, 1.35, 0.06, 24), toon(0x8fd6e8, { opacity: 0.85 }), [0, 0.5, 0]);
    add(fountain, cylinder(0.18, 0.22, 1.1, 12), toon(0xd9cbb8), [0, 0.9, 0]);
    add(fountain, sphere(0.22, 10), toon(0x8fd6e8, { opacity: 0.8 }), [0, 1.5, 0]);
    fountain.position.set(11.5, 0, -4.5);
    this.group.add(fountain);
  }

  private palm(x: number, z: number, scale: number): void {
    const g = new THREE.Group();
    let prevY = 0;
    for (let i = 0; i < 5; i++) {
      const seg = add(g, cylinder(0.1 * scale, 0.13 * scale, 0.7 * scale, 7), toon(i % 2 ? 0xc9a06a : 0xb98f5c), [i * 0.06 * scale, prevY + 0.35 * scale, 0], [0, 0, i * 0.05]);
      seg.rotation.z = 0.06;
      prevY += 0.66 * scale;
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = add(g, cone(0.16 * scale, 1.3 * scale, 5), toon(0x6fae5a), [Math.cos(a) * 0.5 * scale, prevY + 0.1, Math.sin(a) * 0.5 * scale], [Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1]);
      leaf.scale.z = 0.35;
    }
    add(g, sphere(0.18 * scale, 8), toon(0x9a6b4a), [0, prevY, 0]);
    g.position.set(x, 0, z);
    this.group.add(g);
  }

  private buildBeach(rng: () => number): void {
    const sea = new THREE.Group();
    const water = add(sea, roundedBox(60, 0.2, 22, 0.4), toon(0x5fc6e0, { opacity: 0.9 }), [0, 0.1, -14]);
    add(sea, roundedBox(60, 0.16, 3, 0.3), toon(0xa8e6f2, { opacity: 0.8 }), [0, 0.14, -3.4]);
    this.group.add(sea);
    this.animated.push((_dt, time) => {
      water.position.y = 0.1 + Math.sin(time * 0.8) * 0.05;
      water.scale.z = 1 + Math.sin(time * 0.5) * 0.01;
    });
    for (let i = 0; i < 7; i++) {
      this.palm(-13 + i * 4.4 + randRange(rng, -0.8, 0.8), randRange(rng, -9, -5), randRange(rng, 0.9, 1.25));
    }
    for (let i = 0; i < 4; i++) {
      const umbrella = new THREE.Group();
      add(umbrella, cylinder(0.04, 0.04, 1.6, 6), toon(0xf4e3d0), [0, 0.8, 0]);
      const canopy = add(umbrella, cone(1.0, 0.5, 12), toon([0xff7a59, 0x6ec6a0, 0xffd166, 0xff9fb0][i % 4]), [0, 1.6, 0]);
      canopy.scale.y = 0.7;
      add(umbrella, roundedBox(1.1, 0.04, 1.5, 0.02), toon(0xfff6e9), [0.9, 0.03, 0.3]);
      umbrella.position.set(-5 + i * 4.6, 0, randRange(rng, 4.5, 6.5));
      this.group.add(umbrella);
    }
    for (let i = 0; i < 12; i++) {
      add(this.group, sphere(randRange(rng, 0.06, 0.14), 8), toon(0xf7ead2), [randRange(rng, -12, 12), 0.08, randRange(rng, -2.5, 6)]);
    }
    for (let i = 0; i < 6; i++) {
      add(this.group, roundedBox(2.4, 0.08, 0.3, 0.02), toon(0xd9b48a), [-10 + i * 4, 0.06, -2.6]);
    }
  }

  private pine(x: number, z: number, scale: number): void {
    const g = new THREE.Group();
    add(g, cylinder(0.1 * scale, 0.14 * scale, 0.8 * scale, 7), toon(0x6b4f3f), [0, 0.4 * scale, 0]);
    for (let i = 0; i < 3; i++) {
      add(g, cone((0.75 - i * 0.16) * scale, 1.1 * scale, 8), toon(i % 2 ? 0x2f6b4f : 0x3a7d5c), [0, (0.9 + i * 0.55) * scale, 0]);
    }
    g.position.set(x, 0, z);
    this.group.add(g);
  }

  private buildMountain(rng: () => number): void {
    for (let i = 0; i < 12; i++) {
      const a = rng() * Math.PI * 2;
      const r = randRange(rng, 9, 17);
      this.pine(Math.cos(a) * r - 1, Math.sin(a) * r - 2, randRange(rng, 0.9, 1.5));
    }
    for (let i = 0; i < 5; i++) {
      add(this.group, cone(randRange(rng, 5, 8), randRange(rng, 8, 13), 5), toon(0x35405a), [-20 + i * 10, 3, -22]);
    }
    // lanterns
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      add(g, cylinder(0.05, 0.05, 2.4, 6), toon(0x4a4048), [0, 1.2, 0]);
      const lantern = add(g, sphere(0.2, 10), glow(0xffb56b, 1.6), [0, 2.45, 0], [0, 0, 0], [1, 1.2, 1]);
      lantern.castShadow = false;
      const light = new THREE.PointLight(0xffb56b, 4, 6, 2);
      light.position.set(0, 2.4, 0);
      g.add(light);
      g.position.set(-7 + i * 2.9, 0, i % 2 ? 3.6 : 2.2);
      this.group.add(g);
    }
    // stars
    const starGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(220 * 3);
    for (let i = 0; i < 220; i++) {
      const a = rng() * Math.PI * 2;
      const r = randRange(rng, 30, 60);
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = randRange(rng, 8, 40);
      positions[i * 3 + 2] = Math.sin(a) * r;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff3c4, size: 0.5, transparent: true, opacity: 0.9, sizeAttenuation: true }));
    this.group.add(stars);
    this.animated.push((_dt, time) => {
      (stars.material as THREE.PointsMaterial).opacity = 0.65 + Math.sin(time * 0.9) * 0.25;
    });
    // tents
    for (let i = 0; i < 3; i++) {
      const tent = new THREE.Group();
      add(tent, cone(1.5, 1.5, 8), toon([0xd94f6a, 0x5f8fd0, 0xd9a35c][i], { opacity: 0.95 }), [0, 0.75, 0]);
      add(tent, roundedBox(1.5, 0.5, 0.1, 0.03), toon(0xfff6e9), [0, 0.35, 1.0]);
      tent.position.set(13 + i * 4, 0, -6 - i * 2);
      this.group.add(tent);
    }
  }

  /** Shared dressing: grass tufts, flowers, clouds, patio furniture. */
  private buildCommon(location: LocationDef, rng: () => number, opts: PropOpts): void {
    const grass = location.props === 'beach' ? 0xd9c48a : location.props === 'mountain' ? 0x3f6b58 : 0x8fd06a;
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const r = randRange(rng, 4, 18);
      const x = Math.cos(a) * r + 1;
      const z = Math.sin(a) * r + 1;
      if (this.blocked(x, z)) continue;
      if (location.props === 'plaza') continue;
      add(this.group, cone(randRange(rng, 0.05, 0.1), randRange(rng, 0.16, 0.3), 4), toon(grass), [x, 0.12, z], [0, rng() * 3, 0]);
    }
    if (location.props !== 'plaza' && location.props !== 'mountain') {
      for (let i = 0; i < 12; i++) {
        const a = rng() * Math.PI * 2;
        const r = randRange(rng, 5, 16);
        const x = Math.cos(a) * r + 1;
        const z = Math.sin(a) * r + 1;
        if (this.blocked(x, z)) continue;
        const petal = [0xff9fb0, 0xffe066, 0xffffff, 0xc9b4e8][i % 4];
        add(this.group, cylinder(0.012, 0.012, 0.2, 4), toon(0x6fae5a), [x, 0.1, z]);
        add(this.group, sphere(0.06, 6), toon(petal), [x, 0.22, z], [0, 0, 0], [1, 0.7, 1]);
      }
    }
    for (let i = 0; i < 2; i++) {
      const table = new THREE.Group();
      add(table, cylinder(0.42, 0.4, 0.06, 14), toon(0xfff6e9), [0, 0.72, 0]);
      add(table, cylinder(0.05, 0.06, 0.7, 8), toon(0x8a6a52), [0, 0.36, 0]);
      add(table, cylinder(0.24, 0.26, 0.04, 12), toon(0x8a6a52), [0, 0.03, 0]);
      for (let k = 0; k < 2; k++) {
        const a = k * Math.PI + i;
        add(table, cylinder(0.16, 0.18, 0.06, 10), toon(0xffd166), [Math.cos(a) * 0.66, 0.44, Math.sin(a) * 0.66]);
        add(table, cylinder(0.04, 0.05, 0.42, 6), toon(0x8a6a52), [Math.cos(a) * 0.66, 0.22, Math.sin(a) * 0.66]);
      }
      table.position.set(-5.4 - i * 1.7, 0, 2.0 + i * 1.7);
      this.group.add(table);
    }
    // A-frame chalkboard by the hatch
    const board = new THREE.Group();
    add(board, roundedBox(0.7, 0.9, 0.06, 0.04), toon(0x2f3a34), [0, 0.55, 0], [0.16, 0, 0]);
    add(board, roundedBox(0.62, 0.78, 0.02, 0.03), toon(0x3f5049), [0, 0.56, 0.04], [0.16, 0, 0]);
    add(board, roundedBox(0.06, 0.5, 0.05, 0.02), toon(0xb08e68), [-0.28, 0.3, -0.06], [0.16, 0, 0.16]);
    add(board, roundedBox(0.06, 0.5, 0.05, 0.02), toon(0xb08e68), [0.28, 0.3, -0.06], [0.16, 0, -0.16]);
    for (let i = 0; i < 3; i++) {
      add(board, roundedBox(0.4 - i * 0.08, 0.03, 0.01, 0.01), toon(0xffe6b8), [0, 0.72 - i * 0.14, 0.06], [0.16, 0, 0]);
    }
    board.position.set(-3.7, 0, 3.5);
    board.rotation.y = -0.5;
    this.group.add(board);

    const bin = new THREE.Group();
    add(bin, cylinder(0.24, 0.2, 0.6, 12), toon(0x6f7883), [0, 0.3, 0]);
    add(bin, cylinder(0.26, 0.26, 0.07, 12), toon(0x4a4048), [0, 0.62, 0]);
    bin.position.set(3.6, 0, 0.5);
    this.group.add(bin);

    if (!opts.night && location.props !== 'mountain') {
      for (let i = 0; i < 4; i++) {
        const cloud = new THREE.Group();
        for (let k = 0; k < 4; k++) {
          add(cloud, sphere(randRange(rng, 0.9, 1.5), 10), toon(0xffffff, { opacity: 0.92 }), [k * 1.1 - 1.6, (k % 2) * 0.3, (k % 2) * 0.4], [0, 0, 0], [1, 0.7, 1]);
        }
        cloud.position.set(-18 + i * 12 + rng() * 3, 13 + rng() * 4, -22 - rng() * 6);
        this.group.add(cloud);
        this.animated.push((_dt, time) => {
          cloud.position.x += Math.sin(time * 0.05 + i) * 0.002;
        });
      }
    }
  }

  private buildQueueMarkers(): void {
    // A soft rope line guides the queue without cluttering the scene.
    const post = (x: number, z: number) => {
      const g = new THREE.Group();
      add(g, cylinder(0.045, 0.055, 0.62, 8), toon(0xb08e68), [0, 0.31, 0]);
      add(g, sphere(0.07, 8), toon(0xffd166), [0, 0.64, 0]);
      g.position.set(x, 0, z);
      this.group.add(g);
    };
    for (let i = 0; i < 3; i++) post(2.5 + i * 1.75, 3.62);
    for (let i = 0; i < 2; i++) {
      const rope = add(this.group, cylinder(0.02, 0.02, 1.75, 5), toon(0xe85c7a), [3.37 + i * 1.75, 0.5, 3.62], [0, 0, Math.PI / 2]);
      rope.castShadow = false;
    }
  }

  private buildRain(): void {
    const count = 700;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = Math.random() * 16;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 24;
      vel[i] = 8 + Math.random() * 6;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainVel = vel;
    const mat = new THREE.PointsMaterial({ color: 0xbfe8ff, size: 0.09, transparent: true, opacity: 0.7 });
    this.rain = new THREE.Points(geo, mat);
    this.group.add(this.rain);
    this.animated.push((dt) => {
      if (!this.rain) return;
      const attr = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < count; i++) {
        arr[i * 3 + 1] -= (this.rainVel?.[i] ?? 10) * dt;
        if (arr[i * 3 + 1] < 0) {
          arr[i * 3 + 1] = 14 + Math.random() * 3;
          arr[i * 3] = (Math.random() - 0.5) * 30;
          arr[i * 3 + 2] = (Math.random() - 0.5) * 24;
        }
      }
      attr.needsUpdate = true;
    });
  }

  update(dt: number, time: number): void {
    for (const fn of this.animated) fn(dt, time);
  }

  clear(): void {
    this.animated = [];
    this.rain = null;
    this.rainVel = null;
    while (this.group.children.length) {
      const child = this.group.children[0];
      this.group.remove(child);
      disposeTree(child);
    }
  }

  /** Simple grounded shadow blob used for customers. */
  static shadowBlob(): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.02;
    return mesh;
  }
}
