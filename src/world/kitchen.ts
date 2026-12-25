import * as THREE from 'three';
import type { StationId } from '../core/types';
import { add, cylinder, disposeTree, roundedBox, sphere, torus } from './geometry';
import { glow, toon, toonFresh } from './materials';
import { rawItemMesh, type RawItem } from './food';
import { COUNTER_Y } from './truck';

interface SlotVisual {
  root: THREE.Group;
  item: RawItem | null;
  itemName: string;
  progress: number;
  ring?: THREE.Group;
  segments?: THREE.Mesh[];
}

interface StationVisual {
  id: StationId;
  group: THREE.Group;
  slots: SlotVisual[];
  baseX: number;
  glowMats: THREE.MeshToonMaterial[];
  bubbles: THREE.Object3D[];
  label: THREE.Sprite | null;
}

export const STATION_LABEL: Record<StationId, string> = {
  grill: 'Grill',
  fryer: 'Fryer',
  drink: 'Drinks',
  prep: 'Prep',
};

export const STATION_KEY: Record<StationId, string> = {
  grill: '1',
  fryer: '2',
  drink: '3',
  prep: '4',
};

/** Builds and animates the four cooking stations on the truck counter. */
export class Kitchen {
  readonly group = new THREE.Group();
  private stations: Record<StationId, StationVisual> = {} as Record<StationId, StationVisual>;
  private hitboxes: THREE.Mesh[] = [];
  private anchors: (id: StationId, slot: number, slots: number) => THREE.Vector3;
  private highlightUntil: Record<StationId, number> = { grill: 0, fryer: 0, drink: 0, prep: 0 };
  private shakeUntil: Record<StationId, number> = { grill: 0, fryer: 0, drink: 0, prep: 0 };
  private readyShelf = new THREE.Group();
  private shelfDishes: THREE.Object3D[] = [];
  private ringMats = {
    off: new THREE.MeshBasicMaterial({ color: 0x6a5b70, transparent: true, opacity: 0.45 }),
    target: new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.75 }),
    fill: new THREE.MeshBasicMaterial({ color: 0xfff3d0 }),
    hot: new THREE.MeshBasicMaterial({ color: 0xff7a5c }),
    done: new THREE.MeshBasicMaterial({ color: 0x9be8b8 }),
  };

  constructor(anchors: (id: StationId, slot: number, slots: number) => THREE.Vector3) {
    this.anchors = anchors;
    this.group.add(this.readyShelf);
    this.buildShelf();
  }

  private buildShelf(): void {
    const shelf = new THREE.Group();
    add(shelf, roundedBox(0.9, 0.06, 0.5, 0.03), toon(0xfff0d8), [0, 0, 0]);
    add(shelf, roundedBox(0.06, 0.26, 0.44, 0.02), toon(0xd9b48a), [-0.42, -0.16, 0]);
    add(shelf, roundedBox(0.06, 0.26, 0.44, 0.02), toon(0xd9b48a), [0.42, -0.16, 0]);
    shelf.position.set(2.34, COUNTER_Y + 0.16, 1.0);
    this.group.add(shelf);
  }

  build(slots: Record<StationId, number>): void {
    for (const hit of this.hitboxes) this.group.remove(hit);
    this.hitboxes = [];
    for (const id of ['grill', 'fryer', 'drink', 'prep'] as StationId[]) {
      const existing = this.stations[id];
      if (existing) {
        this.group.remove(existing.group);
        disposeTree(existing.group);
      }
      const station = this.buildStation(id, slots[id]);
      if (id !== 'prep') {
        station.slots.forEach((slotVisual, i) => {
          const { ring, segments } = this.makeRing((i - (slots[id] - 1) / 2) * 0.44);
          slotVisual.ring = ring;
          slotVisual.segments = segments;
          station.group.add(ring);
        });
      }
      this.stations[id] = station;
      this.group.add(station.group);
      for (let i = 0; i < slots[id]; i++) {
        const anchor = this.anchors(id, i, slots[id]);
        const hit = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.55, 0.52),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        hit.position.set(anchor.x, COUNTER_Y + 0.22, 0.9);
        hit.userData.station = id;
        hit.userData.slot = i;
        this.group.add(hit);
        this.hitboxes.push(hit);
      }
    }
  }

  /** Circular cook gauge that hovers over a station slot and faces the camera. */
  private makeRing(x: number): { ring: THREE.Group; segments: THREE.Mesh[] } {
    const ring = new THREE.Group();
    ring.position.set(x, 0.44, 0.48);
    ring.visible = false;
    const segments: THREE.Mesh[] = [];
    const geo = new THREE.BoxGeometry(0.028, 0.062, 0.016);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
      const seg = new THREE.Mesh(geo, this.ringMats.off);
      seg.position.set(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0);
      seg.rotation.z = a + Math.PI / 2;
      ring.add(seg);
      segments.push(seg);
    }
    return { ring, segments };
  }

  private buildStation(id: StationId, slotCount: number): StationVisual {
    const group = new THREE.Group();
    const base = this.anchors(id, 0, slotCount);
    group.position.set(base.x, COUNTER_Y, 0.92);
    group.scale.setScalar(1.12);
    const slots: SlotVisual[] = [];
    const glowMats: THREE.MeshToonMaterial[] = [];
    const bubbles: THREE.Object3D[] = [];
    const width = 0.4 + slotCount * 0.44;

    if (id === 'grill') {
      // flat-top griddle
      add(group, roundedBox(width, 0.12, 0.5, 0.03), toon(0x5a616b), [0, 0.06, 0]);
      add(group, roundedBox(width + 0.02, 0.04, 0.54, 0.02), toon(0x9aa3ad), [0, 0.13, 0]);
      const plate = toonFresh(0x3a333d);
      glowMats.push(plate);
      add(group, roundedBox(width - 0.1, 0.02, 0.4, 0.01), plate, [0, 0.155, 0]);
      add(group, roundedBox(width - 0.04, 0.06, 0.06, 0.02), toon(0x9aa3ad), [0, 0.05, 0.26]);
      for (let i = 0; i < slotCount + 1; i++) {
        add(group, cylinder(0.028, 0.028, 0.04, 8), toon(0x3a2b45), [-width / 2 + 0.12 + i * 0.18, 0.04, 0.29], [Math.PI / 2, 0, 0]);
      }
      add(group, roundedBox(0.1, 0.03, 0.02, 0.01), glow(0xff6b6b, 1.3), [width / 2 - 0.08, 0.12, 0.28]);
      // splash guard
      add(group, roundedBox(width, 0.16, 0.03, 0.02), toon(0x9aa3ad), [0, 0.2, -0.22]);
      for (let i = 0; i < slotCount; i++) {
        const root = new THREE.Group();
        root.position.set((i - (slotCount - 1) / 2) * 0.44, 0.16, 0);
        group.add(root);
        slots.push({ root, item: null, itemName: '', progress: 0 });
      }
    } else if (id === 'fryer') {
      // fryer with oil vat and basket
      add(group, roundedBox(width, 0.32, 0.5, 0.04), toon(0xc3ccd6), [0, 0.16, 0]);
      add(group, roundedBox(width - 0.06, 0.05, 0.44, 0.02), toon(0x3f4650), [0, 0.33, 0]);
      const oil = toonFresh(0xc9902f);
      oil.transparent = true;
      oil.opacity = 0.9;
      glowMats.push(oil);
      for (let i = 0; i < slotCount; i++) {
        const sx = (i - (slotCount - 1) / 2) * 0.44;
        add(group, roundedBox(0.36, 0.02, 0.36, 0.01), oil, [sx, 0.33, 0]);
        // basket frame
        add(group, torus(0.16, 0.014, 4), toon(0x9aa3ad), [sx, 0.35, 0], [Math.PI / 2, 0, 0]);
        for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
          add(group, roundedBox(0.02, 0.06, 0.02, 0.008), toon(0x9aa3ad), [sx + Math.cos(a) * 0.15, 0.32, Math.sin(a) * 0.15]);
        }
        add(group, roundedBox(0.02, 0.2, 0.02, 0.008), toon(0x9aa3ad), [sx + 0.14, 0.43, 0.14], [0.2, 0, 0.1]);
        add(group, roundedBox(0.13, 0.035, 0.035, 0.012), toon(0xe2604f), [sx + 0.2, 0.52, 0.19], [0.2, 0, 0.1]);
        const root = new THREE.Group();
        root.position.set(sx, 0.31, 0);
        group.add(root);
        slots.push({ root, item: null, itemName: '', progress: 0 });
        for (let b = 0; b < 5; b++) {
          const bubble = add(group, sphere(0.022, 6), toon(0xfff3c4, { opacity: 0.75 }), [sx + (Math.random() - 0.5) * 0.24, 0.35, (Math.random() - 0.5) * 0.22]);
          bubble.visible = false;
          bubble.userData.phase = Math.random() * Math.PI * 2;
          bubble.userData.baseY = 0.35;
          bubble.userData.station = id;
          bubbles.push(bubble);
        }
      }
      // control panel
      add(group, roundedBox(width - 0.1, 0.13, 0.04, 0.02), toon(0x3f4650), [0, 0.16, 0.25]);
      add(group, cylinder(0.035, 0.035, 0.03, 8), toon(0xffd166), [-width / 2 + 0.14, 0.16, 0.28], [Math.PI / 2, 0, 0]);
      add(group, sphere(0.026, 8), glow(0x6ec6a0, 1.4), [width / 2 - 0.14, 0.16, 0.28]);
      add(group, roundedBox(width - 0.16, 0.05, 0.02, 0.01), toon(0x2f3640), [0, 0.05, 0.26]);
    } else if (id === 'drink') {
      // soda fountain: low cabinet, mint back splash, tap tower
      add(group, roundedBox(width, 0.24, 0.44, 0.04), toon(0xd8ebe0), [0, 0.12, 0]);
      add(group, roundedBox(width + 0.02, 0.03, 0.46, 0.02), toon(0xc0a883), [0, 0.25, 0]);
      add(group, roundedBox(width - 0.06, 0.28, 0.05, 0.02), toon(0xbfe3d6), [0, 0.4, -0.2]);
      add(group, roundedBox(0.3, 0.09, 0.02, 0.02), toon(0x3a2b45), [0, 0.47, -0.17]);
      const cupColors = [0xff8fb0, 0x8fd06a, 0xffd166];
      for (let i = 0; i < slotCount; i++) {
        const sx = (i - (slotCount - 1) / 2) * 0.44;
        add(group, roundedBox(0.11, 0.17, 0.11, 0.02), toon(0x9aa3ad), [sx, 0.34, -0.11]);
        add(group, cylinder(0.018, 0.018, 0.09, 6), toon(0x3a2b45), [sx, 0.27, -0.07], [Math.PI / 2, 0, 0]);
        add(group, roundedBox(0.22, 0.02, 0.15, 0.01), toon(0x9aa3ad), [sx, 0.28, 0.04]);
        const root = new THREE.Group();
        root.position.set(sx, 0.29, 0.04);
        group.add(root);
        slots.push({ root, item: null, itemName: '', progress: 0 });
        add(group, cylinder(0.05, 0.04, 0.1, 8), toon(cupColors[i % 3]), [sx + 0.17, 0.32, -0.02]);
      }
    } else {
      // prep board
      add(group, roundedBox(width, 0.1, 0.5, 0.03), toon(0x9c6b45), [0, 0.05, 0]);
      add(group, roundedBox(width - 0.04, 0.03, 0.44, 0.01), toon(0xb98254), [0, 0.11, 0]);
      for (let i = 0; i < slotCount; i++) {
        const sx = (i - (slotCount - 1) / 2) * 0.44;
        add(group, cylinder(0.19, 0.19, 0.03, 18), toon(0xfffaf0), [sx, 0.13, 0]);
        add(group, cylinder(0.14, 0.14, 0.01, 18), toon(0xffe9d0), [sx, 0.15, 0]);
        const root = new THREE.Group();
        root.position.set(sx, 0.15, 0);
        group.add(root);
        slots.push({ root, item: null, itemName: '', progress: 0 });
      }
      for (let i = 0; i < 3; i++) {
        add(group, cylinder(0.05, 0.05, 0.16, 8), toon([0xffcf3f, 0xe23b3b, 0x7fc25b][i]), [-width / 2 + 0.08 + i * 0.09, 0.16, -0.19]);
      }
      add(group, roundedBox(0.2, 0.02, 0.04, 0.01), toon(0xdfe4ea), [width / 2 - 0.16, 0.13, 0.16], [0, 0.4, 0]);
    }

    const station: StationVisual = { id, group, slots, baseX: base.x, glowMats, bubbles, label: null };
    return station;
  }

  /** Place a cooking item on a station slot, replacing anything there. */
  spawnItem(id: StationId, slot: number, item: string): void {
    const station = this.stations[id];
    if (!station) return;
    const slotVisual = station.slots[slot];
    if (!slotVisual) return;
    this.clearSlot(id, slot);
    const raw = rawItemMesh(item);
    raw.group.position.y = id === 'fryer' ? -0.02 : 0;
    slotVisual.root.add(raw.group);
    slotVisual.item = raw;
    slotVisual.itemName = item;
    slotVisual.progress = 0;
    if (id === 'fryer') {
      for (const b of station.bubbles) b.visible = true;
    }
  }

  /** Put an arbitrary object (a plated dish) into a station slot. */
  setSlotObject(id: StationId, slot: number, obj: THREE.Object3D | null): void {
    const station = this.stations[id];
    if (!station) return;
    const slotVisual = station.slots[slot];
    if (!slotVisual) return;
    if (slotVisual.item) {
      slotVisual.root.remove(slotVisual.item.group);
      disposeTree(slotVisual.item.group);
      slotVisual.item = null;
    }
    for (const child of [...slotVisual.root.children]) slotVisual.root.remove(child);
    if (obj) slotVisual.root.add(obj);
  }

  clearSlot(id: StationId, slot: number): void {
    const station = this.stations[id];
    if (!station) return;
    const slotVisual = station.slots[slot];
    if (!slotVisual) return;
    if (slotVisual.item) {
      slotVisual.root.remove(slotVisual.item.group);
      disposeTree(slotVisual.item.group);
      slotVisual.item = null;
    }
    slotVisual.itemName = '';
    slotVisual.progress = 0;
    if (slotVisual.ring) slotVisual.ring.visible = false;
  }

  /** tint: 0 = raw, 1 = perfectly cooked, 1.6+ = burnt. */
  setCookTint(id: StationId, slot: number, tint: number): void {
    const slotVisual = this.stations[id]?.slots[slot];
    if (!slotVisual?.item) return;
    const { raw, cooked, burnt, tint: mats } = slotVisual.item;
    for (const mat of mats) {
      if (tint <= 1) {
        mat.color.copy(raw).lerp(cooked, Math.min(1, tint));
      } else {
        const k = Math.min(1, (tint - 1) / 0.8);
        mat.color.copy(cooked).lerp(burnt, k);
      }
    }
  }

  /** Show liquid rising in a cup (drinks). */
  setFill(id: StationId, slot: number, ratio: number): void {
    const slotVisual = this.stations[id]?.slots[slot];
    const group = slotVisual?.item?.group;
    const fill = group?.userData.fillMesh as THREE.Mesh | undefined;
    if (fill) {
      fill.scale.y = Math.max(0.02, ratio);
      fill.position.y = 0.02 + ratio * 0.09;
    }
  }

  /** Cook gauge: a ring of segments that fills up, gold in the perfect window, red after. */
  setCookRing(
    id: StationId,
    slot: number,
    elapsed: number,
    cookTime: number,
    window: number,
    total: number,
    state: string,
  ): void {
    const slotVisual = this.stations[id]?.slots[slot];
    if (!slotVisual?.ring || !slotVisual.segments) return;
    const ring = slotVisual.ring;
    if (state === 'empty') {
      ring.visible = false;
      return;
    }
    ring.visible = true;
    const segs = slotVisual.segments;
    const n = segs.length;
    const done = state === 'ready';
    const ratio = done ? 1 : Math.min(1, elapsed / Math.max(0.001, total));
    const filled = Math.round(ratio * n);
    const startWin = Math.round((cookTime / Math.max(0.001, total)) * n);
    const endWin = Math.round(((cookTime + window) / Math.max(0.001, total)) * n);
    const past = elapsed > cookTime + window;
    segs.forEach((seg, i) => {
      if (done) seg.material = this.ringMats.done;
      else if (i < filled) seg.material = past ? this.ringMats.hot : this.ringMats.fill;
      else if (i >= startWin && i <= endWin) seg.material = this.ringMats.target;
      else seg.material = this.ringMats.off;
    });
    const pulse = done ? 1 + Math.sin(performance.now() * 0.008) * 0.08 : 1;
    ring.scale.setScalar(pulse);
  }

  /** Point every cook gauge at the camera so the arcs stay readable. */
  faceCamera(quat: THREE.Quaternion): void {
    for (const id of ['grill', 'fryer', 'drink'] as StationId[]) {
      for (const slotVisual of this.stations[id]?.slots ?? []) {
        slotVisual.ring?.quaternion.copy(quat);
      }
    }
  }

  highlight(id: StationId): void {
    this.highlightUntil[id] = performance.now() + 320;
  }

  shake(id: StationId): void {
    this.shakeUntil[id] = performance.now() + 300;
  }

  get targets(): THREE.Mesh[] {
    return this.hitboxes;
  }

  setDishes(dishes: THREE.Object3D[]): void {
    for (const d of this.shelfDishes) {
      this.readyShelf.remove(d);
      disposeTree(d);
    }
    this.shelfDishes = [];
    dishes.forEach((dish, i) => {
      dish.position.set(2.34 + (i % 2) * 0.02, COUNTER_Y + 0.24 + i * 0.02, 1.0 - i * 0.06);
      dish.scale.setScalar(0.82);
      dish.rotation.y = i * 0.4;
      this.readyShelf.add(dish);
      this.shelfDishes.push(dish);
    });
  }

  update(dt: number, time: number): void {
    const now = performance.now();
    for (const id of ['grill', 'fryer', 'drink', 'prep'] as StationId[]) {
      const station = this.stations[id];
      if (!station) continue;
      const cooking = station.slots.some((s) => s.item !== null);
      for (const mat of station.glowMats) {
        if (id === 'grill') {
          mat.color.setHex(cooking ? 0x6b3a34 : 0x3a333d);
          mat.emissive?.setHex(cooking ? 0x3d1a12 : 0x000000);
        } else if (id === 'fryer') {
          mat.color.setHex(cooking ? 0xd9a441 : 0xb08a45);
        }
      }
      if (id === 'fryer') {
        for (const b of station.bubbles) {
          if (!b.visible) continue;
          const phase = b.userData.phase as number;
          b.position.y = (b.userData.baseY as number) + ((Math.sin(time * 5 + phase) + 1) / 2) * 0.05;
          const s = 0.6 + Math.abs(Math.sin(time * 4 + phase)) * 0.8;
          b.scale.setScalar(s);
        }
      }
      const highlighted = now < this.highlightUntil[id];
      const shaking = now < this.shakeUntil[id];
      const targetScale = highlighted ? 1.05 : 1;
      const s = station.group.scale.x + (targetScale - station.group.scale.x) * Math.min(1, dt * 12);
      station.group.scale.setScalar(s * 1.12);
      station.group.position.x = station.baseX + (shaking ? Math.sin(now * 0.06) * 0.03 : 0);
      station.group.position.y = COUNTER_Y;
    }
  }
}
