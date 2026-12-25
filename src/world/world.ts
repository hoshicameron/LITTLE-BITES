import * as THREE from 'three';
import type { LocationDef, Progress, StationId } from '../core/types';
import { Truck, COUNTER_Y } from './truck';
import { Kitchen } from './kitchen';
import { Environment } from './environment';
import { Particles } from './particles';
import { CustomerActor } from './character';
import { makeSkyMaterial } from './materials';
import { damp } from './geometry';
import { dishMesh } from './food';
import { RECIPE_BY_ID } from '../data/recipes';
import { ARCHETYPE_BY_ID } from '../data/customers';

export interface WorldCallbacks {
  onStationClick?: (id: StationId) => void;
  onCustomerClick?: (id: string) => void;
  onDishClick?: (orderId: string) => void;
}

/** Queue slots in front of the service window, drifting right and towards the camera. */
export const QUEUE_SLOTS: THREE.Vector3[] = Array.from({ length: 6 }, (_, i) => new THREE.Vector3(2.15 + i * 0.88, 0, 2.5 + i * 0.2));
export const SPAWN_POINT = new THREE.Vector3(9.4, 0, 5.2);
export const LEAVE_POINT = new THREE.Vector3(12.5, 0, 7.6);

export class World {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly truck = new Truck();
  readonly kitchen: Kitchen;
  readonly env = new Environment();
  readonly particles = new Particles(180);
  readonly callbacks: WorldCallbacks = {};
  private sky: THREE.Mesh | null = null;
  private sun: THREE.DirectionalLight;
  private fill: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private windowLight: THREE.PointLight;
  private actors = new Map<string, CustomerActor>();
  private proxies = new Map<string, THREE.Mesh>();
  private dishProxies = new Map<string, THREE.Mesh>();
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private camTarget = new THREE.Vector3(0.75, 1.45, 1.05);
  private camBase = new THREE.Vector3(2.55, 5.15, 11.3);
  private camDrift = new THREE.Vector2();
  private camShake = 0;
  private introT = -1;
  private introFrom = new THREE.Vector3();
  private introTo = new THREE.Vector3();
  private quality: 'low' | 'high' = 'high';
  private cameraLock: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    this.camera.position.copy(this.camBase);
    this.camera.lookAt(this.camTarget);

    this.hemi = new THREE.HemisphereLight(0xffeeda, 0x7f9a6e, 0.5);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff2d8, 1.35);
    this.sun.position.set(9, 12, 11);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -15;
    this.sun.shadow.camera.right = 15;
    this.sun.shadow.camera.top = 15;
    this.sun.shadow.camera.bottom = -15;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 45;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.sun.target.position.set(0.8, 0.6, 1);

    this.fill = new THREE.DirectionalLight(0xbfd8ff, 0.65);
    this.fill.position.set(-8, 7, -9);
    this.scene.add(this.fill);

    this.windowLight = new THREE.PointLight(0xffd9a0, 5.5, 9, 2);
    this.windowLight.position.set(0.6, 2.15, 2.35);
    this.scene.add(this.windowLight);

    const galleyLight = new THREE.PointLight(0xffe6c4, 2.4, 5.2, 2);
    galleyLight.position.set(0.5, 2.05, 0.45);
    this.scene.add(galleyLight);

    this.scene.add(this.truck.group);
    this.kitchen = new Kitchen((id, slot, slots) => this.truck.stationAnchor(id, slot, slots));
    this.scene.add(this.kitchen.group);
    this.scene.add(this.env.group);
    this.scene.add(this.particles.group);
    this.truck.group.position.set(0, 0, 0);
  }

  setQuality(q: 'low' | 'high'): void {
    this.quality = q;
    this.renderer.setPixelRatio(q === 'low' ? 1 : Math.min(window.devicePixelRatio, 2));
    this.sun.shadow.mapSize.set(q === 'low' ? 1024 : 2048, q === 'low' ? 1024 : 2048);
    this.sun.castShadow = q === 'high';
    if (this.sun.shadow.map) {
      this.sun.shadow.map.dispose();
      this.sun.shadow.map = null as unknown as THREE.WebGLRenderTarget;
    }
  }

  get isLowQuality(): boolean {
    return this.quality === 'low';
  }

  applyProgress(p: Progress): void {
    this.truck.applyProgress(p);
    this.truck.applyDecor(p);
    const stats = p.upgrades;
    void stats;
  }

  setLocation(location: LocationDef, opts: { rain?: boolean; night?: boolean } = {}): void {
    if (this.sky) {
      this.scene.remove(this.sky);
      (this.sky.material as THREE.Material).dispose();
      this.sky.geometry.dispose();
    }
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), makeSkyMaterial(location.palette.sky[0], location.palette.sky[1]));
    this.scene.add(this.sky);
    this.scene.fog = new THREE.Fog(location.palette.fog, 26, 72);
    this.hemi.color.setHex(location.palette.sky[1]);
    this.hemi.groundColor.setHex(location.palette.ground);
    const night = opts.night ?? false;
    this.sun.intensity = night ? 0.8 : 1.35;
    this.sun.color.setHex(night ? 0xbfd0ff : 0xfff4e0);
    this.fill.intensity = night ? 0.9 : 0.65;
    this.renderer.toneMappingExposure = night ? 1.08 : 0.98;
    this.env.build(location, opts);
  }

  setSlots(slots: Record<StationId, number>): void {
    this.kitchen.build(slots);
  }

  spawnCustomer(customerId: string, archetypeId: string, recipeId: string, critic = false): CustomerActor {
    const archetype = ARCHETYPE_BY_ID[archetypeId];
    const actor = new CustomerActor(archetype, recipeId, { critic });
    actor.root.scale.setScalar(1.32);
    actor.root.position.copy(SPAWN_POINT);
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.32, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.14, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    actor.root.add(shadow);
    const proxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.7, 8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    proxy.position.y = 0.85;
    proxy.userData.customerId = customerId;
    actor.root.add(proxy);
    this.proxies.set(customerId, proxy);
    this.actors.set(customerId, actor);
    this.scene.add(actor.root);
    return actor;
  }

  getActor(customerId: string): CustomerActor | undefined {
    return this.actors.get(customerId);
  }

  removeCustomer(customerId: string): void {
    const actor = this.actors.get(customerId);
    if (!actor) return;
    this.scene.remove(actor.root);
    actor.dispose();
    this.actors.delete(customerId);
    this.proxies.delete(customerId);
  }

  setReadyDishes(orders: { orderId: string; recipeId: string; quality: number }[]): void {
    for (const proxy of this.dishProxies.values()) {
      this.scene.remove(proxy);
    }
    this.dishProxies.clear();
    const dishes = orders.slice(0, 3).map((o) => {
      const recipe = RECIPE_BY_ID[o.recipeId];
      return recipe ? dishMesh(recipe, o.quality) : new THREE.Group();
    });
    this.kitchen.setDishes(dishes);
    orders.slice(0, 3).forEach((o, i) => {
      const proxy = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.56), new THREE.MeshBasicMaterial({ visible: false }));
      proxy.position.set(2.34, COUNTER_Y + 0.4, 1.0 - i * 0.06);
      proxy.userData.orderId = o.orderId;
      this.scene.add(proxy);
      this.dishProxies.set(o.orderId, proxy);
    });
  }

  playIntro(): void {
    this.truck.driveIn();
    this.introFrom.set(8.5, 8.2, 16.5);
    this.introTo.copy(this.camBase);
    this.camera.position.copy(this.introFrom);
    this.introT = 0;
  }

  shakeCamera(amount = 0.14): void {
    this.camShake = Math.max(this.camShake, amount);
  }

  setCameraDrift(x: number, y: number): void {
    this.camDrift.set(x, y);
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  /** Convert a world position into CSS pixels inside the canvas. */
  project(pos: THREE.Vector3): { x: number; y: number; visible: boolean } {
    const v = pos.clone().project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (v.x * 0.5 + 0.5) * rect.width,
      y: (-v.y * 0.5 + 0.5) * rect.height,
      visible: v.z < 1 && v.z > -1,
    };
  }

  private setPointer(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
  }

  pick(clientX: number, clientY: number): { station?: StationId; slot?: number; customerId?: string; orderId?: string } {
    this.setPointer(clientX, clientY);
    const customerHits = this.raycaster.intersectObjects([...this.proxies.values()], false);
    if (customerHits.length) return { customerId: customerHits[0].object.userData.customerId as string };
    const dishHits = this.raycaster.intersectObjects([...this.dishProxies.values()], false);
    if (dishHits.length) return { orderId: dishHits[0].object.userData.orderId as string };
    const stationHits = this.raycaster.intersectObjects(this.kitchen.targets, false);
    if (stationHits.length) {
      return {
        station: stationHits[0].object.userData.station as StationId,
        slot: stationHits[0].object.userData.slot as number,
      };
    }
    return {};
  }

  update(dt: number, time: number): void {
    this.truck.update(dt, time);
    this.kitchen.update(dt, time);
    this.kitchen.faceCamera(this.camera.quaternion);
    this.env.update(dt, time);
    this.particles.update(dt);
    for (const actor of this.actors.values()) actor.update(dt, time);

    if (this.cameraLock) {
      this.camera.position.copy(this.cameraLock.pos);
      this.camera.lookAt(this.cameraLock.target);
      return;
    }
    if (this.introT >= 0) {
      this.introT = Math.min(1, this.introT + dt * 1.1);
      const k = 1 - Math.pow(1 - this.introT, 3);
      this.camera.position.lerpVectors(this.introFrom, this.introTo, k);
      if (this.introT >= 1) this.introT = -1;
    } else {
      const targetX = this.camBase.x + this.camDrift.x * 0.6;
      const targetY = this.camBase.y + this.camDrift.y * 0.35;
      this.camera.position.x = damp(this.camera.position.x, targetX, 3, dt);
      this.camera.position.y = damp(this.camera.position.y, targetY, 3, dt);
      this.camera.position.z = damp(this.camera.position.z, this.camBase.z, 3, dt);
    }
    if (this.camShake > 0.001) {
      this.camShake *= Math.pow(0.02, dt);
      this.camera.position.x += (Math.random() - 0.5) * this.camShake;
      this.camera.position.y += (Math.random() - 0.5) * this.camShake;
    }
    this.camera.lookAt(this.camTarget);
  }

  /** Debug/QA helper: pin the camera to inspect the scene. */
  setCameraLock(pos: THREE.Vector3 | null, target?: THREE.Vector3): void {
    this.cameraLock = pos && target ? { pos, target } : null;
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
