import * as THREE from 'three';
import { coinSpriteTexture, heartSpriteTexture, softSpriteTexture, starSpriteTexture } from './materials';

export type ParticleKind = 'steam' | 'smoke' | 'heart' | 'star' | 'coin' | 'spark' | 'poof';

interface Particle {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  spin: number;
  startScale: number;
  endScale: number;
  gravity: number;
  active: boolean;
}

const TEX: Record<ParticleKind, () => THREE.Texture> = {
  steam: softSpriteTexture,
  smoke: softSpriteTexture,
  heart: heartSpriteTexture,
  star: starSpriteTexture,
  coin: coinSpriteTexture,
  spark: softSpriteTexture,
  poof: softSpriteTexture,
};

const COLOR: Record<ParticleKind, number> = {
  steam: 0xffffff,
  smoke: 0x5b5148,
  heart: 0xffffff,
  star: 0xffffff,
  coin: 0xffffff,
  spark: 0xfff0b3,
  poof: 0xfff6e9,
};

/** Pooled billboard particles. Nothing is allocated during play. */
export class Particles {
  readonly group = new THREE.Group();
  private items: Particle[] = [];
  private cursor = 0;

  constructor(private capacity = 160) {
    for (let i = 0; i < this.capacity; i++) {
      const mat = new THREE.SpriteMaterial({
        map: softSpriteTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.group.add(sprite);
      this.items.push({
        sprite,
        mat,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        spin: 0,
        startScale: 0.2,
        endScale: 0.5,
        gravity: 0,
        active: false,
      });
    }
  }

  spawn(
    kind: ParticleKind,
    pos: THREE.Vector3 | { x: number; y: number; z: number },
    count = 1,
    opts: { spread?: number; up?: number; life?: number; scale?: number; endScale?: number } = {},
  ): void {
    const spread = opts.spread ?? 0.16;
    const up = opts.up ?? 0.7;
    for (let i = 0; i < count; i++) {
      const p = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % this.capacity;
      p.active = true;
      p.mat.map = TEX[kind]();
      p.mat.color.setHex(COLOR[kind]);
      p.mat.opacity = kind === 'smoke' ? 0.55 : 0.9;
      p.sprite.visible = true;
      p.sprite.position.set(pos.x + (Math.random() - 0.5) * spread, pos.y + Math.random() * 0.05, pos.z + (Math.random() - 0.5) * spread);
      p.vel.set((Math.random() - 0.5) * 0.35, up * (0.7 + Math.random() * 0.6), (Math.random() - 0.5) * 0.35);
      p.maxLife = opts.life ?? (kind === 'heart' || kind === 'coin' || kind === 'star' ? 1.1 : 1.4);
      p.life = p.maxLife;
      p.startScale = (opts.scale ?? 0.22) * (kind === 'heart' || kind === 'coin' || kind === 'star' ? 1 : 1);
      p.endScale = opts.endScale ?? (kind === 'steam' || kind === 'smoke' ? p.startScale * 2.4 : p.startScale * 0.6);
      p.gravity = kind === 'coin' || kind === 'heart' || kind === 'star' ? -0.7 : 0.15;
      p.spin = kind === 'star' ? 2 : 0;
      p.sprite.scale.setScalar(p.startScale);
      p.sprite.material.rotation = Math.random() * Math.PI;
    }
  }

  update(dt: number): void {
    for (const p of this.items) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const k = 1 - p.life / p.maxLife;
      p.vel.y += p.gravity * dt;
      p.sprite.position.addScaledVector(p.vel, dt);
      p.sprite.scale.setScalar(p.startScale + (p.endScale - p.startScale) * k);
      p.mat.opacity = Math.max(0, 1 - k) * (p.mat.color.getHex() === 0x5b5148 ? 0.6 : 0.95);
      if (p.spin) p.mat.rotation += p.spin * dt;
    }
  }

  clear(): void {
    for (const p of this.items) {
      p.active = false;
      p.sprite.visible = false;
    }
  }
}
