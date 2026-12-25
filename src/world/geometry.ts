import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Deterministic pseudo random so a location looks the same on every visit. */
export function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const randRange = (rng: () => number, a: number, b: number) => a + rng() * (b - a);

export function roundedBox(w: number, h: number, d: number, r = 0.12): THREE.BufferGeometry {
  return new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) / 2.05));
}

export function sphere(r: number, seg = 16): THREE.SphereGeometry {
  return new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7)));
}

export function capsule(r: number, len: number, seg = 10): THREE.CapsuleGeometry {
  return new THREE.CapsuleGeometry(r, len, 4, seg);
}

export function cylinder(rTop: number, rBottom: number, h: number, seg = 16): THREE.CylinderGeometry {
  return new THREE.CylinderGeometry(rTop, rBottom, h, seg);
}

export function cone(r: number, h: number, seg = 12): THREE.ConeGeometry {
  return new THREE.ConeGeometry(r, h, seg);
}

export function torus(r: number, tube: number, seg = 12, arc = Math.PI * 2): THREE.TorusGeometry {
  return new THREE.TorusGeometry(r, tube, seg, Math.max(8, seg * 2), arc);
}

/** Add a mesh to a parent with position/rotation/scale convenience. */
export function add(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material | THREE.Material[],
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  scale: [number, number, number] | number = 1,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  if (typeof scale === 'number') mesh.scale.setScalar(scale);
  else mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function disposeTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else if (mat) mat.dispose();
  });
}

/** Simple tween helper driven by the game loop. */
export class Tween {
  private t = 0;
  constructor(
    private dur: number,
    private onUpdate: (k: number) => void,
    private onDone?: () => void,
    private ease: (k: number) => number = (k) => 1 - Math.pow(1 - k, 3),
  ) {}

  get done(): boolean {
    return this.t >= this.dur;
  }

  update(dt: number): void {
    if (this.done) return;
    this.t = Math.min(this.dur, this.t + dt);
    this.onUpdate(this.ease(this.t / this.dur));
    if (this.done) this.onDone?.();
  }
}

export class Tweens {
  private list: Tween[] = [];
  add(t: Tween): Tween {
    this.list.push(t);
    return t;
  }
  update(dt: number): void {
    for (let i = this.list.length - 1; i >= 0; i--) {
      this.list[i].update(dt);
      if (this.list[i].done) this.list.splice(i, 1);
    }
  }
  clear(): void {
    this.list.length = 0;
  }
}

export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export const easeOutBack = (k: number): number => {
  const c = 1.70158 + 1;
  return 1 + c * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2);
};
