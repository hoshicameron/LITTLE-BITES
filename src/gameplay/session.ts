import * as THREE from 'three';
import type {
  ComponentSpec,
  Customer,
  DayDef,
  DayResult,
  IngredientId,
  LocationDef,
  Order,
  OrderComponent,
  Progress,
  StationId,
  CookStation,
} from '../core/types';
import { RECIPE_BY_ID } from '../data/recipes';
import { ARCHETYPES, ARCHETYPE_BY_ID, CUSTOMER_LINES, CRITIC } from '../data/customers';
import { EVENT_BY_ID } from '../data/upgrades';
import {
  accuracyFromAssembly,
  computePayment,
  cookQuality,
  evaluateService,
  reputationDelta,
} from '../core/scoring';
import type { DerivedStats } from '../core/progress';
import { QUEUE_SLOTS, SPAWN_POINT, LEAVE_POINT, type World } from '../world/world';
import { dishMesh } from '../world/food';
import { audio } from '../core/audio';
import { clamp01 } from '../core/scoring';

export type SessionPhase = 'intro' | 'service' | 'closing' | 'done';

export interface StationSlotState {
  orderId: string | null;
  componentIndex: number;
  elapsed: number;
  flipped: boolean;
  status: 'empty' | 'cooking' | 'ready' | 'ruined';
  spec: ComponentSpec | null;
  label: string;
  recipeId: string | null;
  recipeName: string;
}

export interface SessionEvent {
  type: 'toast' | 'sfx' | 'float' | 'orderReady' | 'customerLeft' | 'customerArrived' | 'dayDone' | 'assemblyChanged' | 'shake';
  text?: string;
  kind?: 'info' | 'good' | 'bad' | 'hint' | 'critic';
  name?: string;
  value?: number;
  orderId?: string;
  customerId?: string;
  x?: number;
  y?: number;
  result?: DayResult;
}

export interface StationView {
  id: StationId;
  slots: StationSlotState[];
  hint: string;
}

export interface SessionOptions {
  world: World;
  progress: Progress;
  day: DayDef;
  location: LocationDef;
  stats: DerivedStats;
}

const EMPTY_SLOT = (): StationSlotState => ({
  orderId: null,
  componentIndex: -1,
  elapsed: 0,
  flipped: false,
  status: 'empty',
  spec: null,
  label: '',
  recipeId: null,
  recipeName: '',
});

export class DaySession {
  readonly world: World;
  readonly progress: Progress;
  readonly day: DayDef;
  readonly location: LocationDef;
  readonly stats: DerivedStats;

  phase: SessionPhase = 'intro';
  t = 0;
  timeLeft: number;
  money: number;
  reputation: number;

  customers: Customer[] = [];
  orders: Order[] = [];
  stations: Record<StationId, StationSlotState[]> = {
    grill: [],
    fryer: [],
    drink: [],
    prep: [],
  };
  assembly: { orderId: string; chips: IngredientId[] } | null = null;
  heldOrderId: string | null = null;
  selectedOrderId: string | null = null;
  tutorialStage = 0;
  toastLog: { id: number; text: string; kind: string }[] = [];

  earned = 0;
  tips = 0;
  spent = 0;
  served = 0;
  lost = 0;
  perfect = 0;
  burnt = 0;
  mistakeCount = 0;
  satisfactionSum = 0;
  satisfactionCount = 0;
  bestSatisfaction = 0;
  repDelta = 0;
  combo = 0;
  bestCombo = 0;
  criticsServed = 0;
  criticsHappy = 0;

  private listeners: ((e: SessionEvent) => void)[] = [];
  private spawnSchedule: number[] = [];
  private spawnIndex = 0;
  private nextId = 1;
  private prepSlotByOrder = new Map<string, number>();
  private usedPrepSlots = new Set<number>();
  private criticSpawned = false;
  private criticTime = 0;
  private closingTimer = 0;
  private hintCooldown = 0;
  private shelfDirty = true;
  private scheduled = new Map<string, { leaveAt: number; removeAt: number; left: boolean }>();

  constructor(opts: SessionOptions) {
    this.world = opts.world;
    this.progress = opts.progress;
    this.day = opts.day;
    this.location = opts.location;
    this.stats = opts.stats;
    this.timeLeft = opts.day.duration;
    this.money = opts.progress.money;
    this.reputation = opts.progress.reputation;

    for (const id of ['grill', 'fryer', 'drink', 'prep'] as StationId[]) {
      const count = this.slotCount(id);
      this.stations[id] = Array.from({ length: count }, () => EMPTY_SLOT());
    }
    this.buildSpawnSchedule();
  }

  slotCount(id: StationId): number {
    switch (id) {
      case 'grill':
        return this.stats.grillSlots;
      case 'fryer':
        return this.stats.fryerSlots;
      case 'drink':
        return this.stats.drinkSlots;
      default:
        return this.stats.prepSlots;
    }
  }

  on(fn: (e: SessionEvent) => void): void {
    this.listeners.push(fn);
  }

  private emit(e: SessionEvent): void {
    for (const fn of this.listeners) fn(e);
  }

  private toast(text: string, kind: 'info' | 'good' | 'bad' | 'hint' | 'critic' = 'info'): void {
    const id = Date.now() + Math.random();
    this.toastLog.push({ id, text, kind });
    if (this.toastLog.length > 4) this.toastLog.shift();
    this.emit({ type: 'toast', text, kind });
  }

  private sfx(name: string): void {
    this.emit({ type: 'sfx', name });
  }

  // ---------------------------------------------------------------- setup

  private buildSpawnSchedule(): void {
    const events = (this.day.events ?? []).map((e) => EVENT_BY_ID[e]).filter(Boolean);
    const crowd = events.reduce((acc, e) => acc * e.crowdMult, 1);
    const total = Math.max(
      3,
      Math.round(this.day.customers * this.location.crowdMult * crowd) + this.stats.extraCustomers,
    );
    const start = 4;
    const span = Math.max(20, this.day.duration - start - 6);
    this.spawnSchedule = [];
    for (let i = 0; i < total; i++) {
      const base = start + (i / total) * span;
      const jitter = (Math.random() - 0.5) * Math.min(4, span / total) * 0.9;
      this.spawnSchedule.push(Math.max(2, base + jitter));
    }
    this.spawnSchedule.sort((a, b) => a - b);
    this.criticTime = this.day.duration * 0.42;
  }

  start(): void {
    this.world.setSlots({
      grill: this.stats.grillSlots,
      fryer: this.stats.fryerSlots,
      drink: this.stats.drinkSlots,
      prep: this.stats.prepSlots,
    });
    this.phase = 'service';
    if (!this.progress.tutorialDone) {
      this.tutorialStage = 0;
      this.toast('Welcome to Little Bites! A customer is on the way.', 'hint');
    }
  }

  // ---------------------------------------------------------------- update

  update(dt: number): void {
    if (this.phase === 'done') return;
    this.t += dt;
    this.hintCooldown = Math.max(0, this.hintCooldown - dt);

    if (this.phase === 'service') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.phase = 'closing';
        this.closingTimer = 0;
        this.toast('Service over! Finish the last orders.', 'info');
      }
    } else if (this.phase === 'closing') {
      this.closingTimer += dt;
    }

    this.updateSpawns();
    this.updateStations(dt);
    this.updateCustomers(dt);
    this.updateScheduled();
    this.updateTutorial();
    if (this.shelfDirty) this.syncShelf();

    const noCustomersLeft = this.customers.length === 0 && this.spawnIndex >= this.spawnSchedule.length;
    if (this.phase === 'closing' && (noCustomersLeft || this.closingTimer > 22)) {
      this.finish();
    }
    if (this.phase === 'service' && noCustomersLeft && this.timeLeft < this.day.duration - 8) {
      this.phase = 'closing';
      this.closingTimer = 0;
    }
  }

  private updateSpawns(): void {
    if (this.phase !== 'service') return;
    while (this.spawnIndex < this.spawnSchedule.length && this.t >= this.spawnSchedule[this.spawnIndex]) {
      if (!this.spawnCustomer()) {
        this.spawnSchedule[this.spawnIndex] = this.t + 1.2;
        break;
      }
      this.spawnIndex++;
    }
    const criticEvent = (this.day.events ?? []).includes('critic');
    if (criticEvent && !this.criticSpawned && this.t >= this.criticTime) {
      this.criticSpawned = true;
      this.spawnCustomer(true);
    }
  }

  private freeSlot(): number {
    const taken = new Set(this.customers.filter((c) => c.state === 'arriving' || c.state === 'waiting').map((c) => c.slot));
    for (let i = 0; i < QUEUE_SLOTS.length; i++) if (!taken.has(i)) return i;
    return -1;
  }

  private pickRecipes(count: number): string[] {
    const pool = this.progress.unlockedRecipes.filter((id) => RECIPE_BY_ID[id]);
    if (!pool.length) return ['fries'];
    const pushed = (this.day.events ?? []).flatMap((e) => EVENT_BY_ID[e]?.pushRecipe ?? []);
    const result: string[] = [];
    for (let i = 0; i < count; i++) {
      const weighted: string[] = [];
      for (const id of pool) {
        let w = 1;
        if (id === result[0]) w = 0.15;
        if (pushed.includes(id)) w += 1.6;
        weighted.push(...Array(Math.max(1, Math.round(w * 3))).fill(id));
      }
      result.push(weighted[Math.floor(Math.random() * weighted.length)]);
    }
    return result;
  }

  private adjustedSpec(spec: ComponentSpec): ComponentSpec {
    const events = (this.day.events ?? []).map((e) => EVENT_BY_ID[e]).filter(Boolean);
    const stationSpeed = events.reduce((acc, e) => acc * e.stationSpeed, 1);
    const speed = this.stats.cookSpeed[spec.station] * stationSpeed;
    return {
      ...spec,
      cookTime: spec.cookTime / speed,
      window: spec.window * this.stats.windowMult[spec.station],
    };
  }

  private makeOrder(customerId: string, recipeId: string): Order {
    const recipe = RECIPE_BY_ID[recipeId];
    const components: OrderComponent[] = recipe.components.map((c) => ({
      spec: this.adjustedSpec(c),
      state: 'pending',
      quality: 0,
      flipped: false,
    }));
    return {
      id: `o${this.nextId++}`,
      recipeId,
      customerId,
      components,
      assembly: [...recipe.assembly],
      built: [],
      assembled: false,
      mistakes: 0,
      state: 'waiting',
      placedAt: this.t,
      readyAt: 0,
      freshness: 1,
    };
  }

  private spawnCustomer(critic = false): boolean {
    const slot = this.freeSlot();
    if (slot < 0) return false;
    const available = ARCHETYPES.filter((a) => a.minDay <= this.day.day);
    const archetype = critic
      ? ARCHETYPE_BY_ID.mochi
      : weightedPick(available);
    const maxOrders = this.day.day <= 2 ? 1 : archetype.orderSize[1];
    const orderCount = maxOrders <= 1 ? 1 : Math.random() < 0.55 ? 1 : maxOrders;
    const recipes = critic ? [this.bestRecipe()] : this.pickRecipes(orderCount);

    const customerId = `c${this.nextId++}`;
    const orders = recipes.map((r) => this.makeOrder(customerId, r));
    const totalPrep = recipes.reduce((acc, r) => acc + RECIPE_BY_ID[r].prepTime, 0);
    const events = (this.day.events ?? []).map((e) => EVENT_BY_ID[e]).filter(Boolean);
    const eventPatience = events.reduce((acc, e) => acc * e.patienceMult, 1);
    const base = 27 + totalPrep * 1.05;
    const grace = this.day.day <= 2 ? 1.22 : 1;
    const patienceMax =
      base * grace * archetype.patience * this.location.patienceMult * eventPatience * this.stats.patienceMult;
    const customer: Customer = {
      id: customerId,
      archetypeId: archetype.id,
      name: critic ? CRITIC.name : archetype.name,
      orderId: orders[0].id,
      patience: patienceMax,
      patienceMax,
      state: 'arriving',
      satisfaction: 0,
      slot,
      critic,
    };
    this.customers.push(customer);
    this.orders.push(...orders);
    const actor = this.world.spawnCustomer(customerId, archetype.id, recipes[0], critic);
    if (critic) {
      actor.setBubbleVisible(true);
    }
    actor.moveTo(QUEUE_SLOTS[slot], () => {
      customer.state = 'waiting';
      orders.forEach((o) => (o.placedAt = this.t));
      actor.setBubbleVisible(true);
      actor.setPatience(1);
      actor.faceTowards(1.8, 4.4);
      this.emit({ type: 'customerArrived', customerId });
      if (critic) {
        this.toast('Chef Marigold has arrived. Make this one count!', 'critic');
        this.sfx('star');
      } else if (Math.random() < 0.4) {
        const line = CUSTOMER_LINES.arrive[Math.floor(Math.random() * CUSTOMER_LINES.arrive.length)];
        this.toast(`${customer.name}: ${line}`, 'info');
      }
    }, 1.5);
    this.sfx('whoosh');
    return true;
  }

  private bestRecipe(): string {
    const pool = this.progress.unlockedRecipes
      .filter((id) => RECIPE_BY_ID[id])
      .sort((a, b) => RECIPE_BY_ID[b].price - RECIPE_BY_ID[a].price);
    return pool[0] ?? 'burger';
  }

  private updateStations(dt: number): void {
    for (const id of ['grill', 'fryer', 'drink'] as CookStation[]) {
      const slots = this.stations[id];
      slots.forEach((slot, index) => {
        if ((slot.status !== 'cooking' && slot.status !== 'ready') || !slot.spec) return;
        const spec = slot.spec;
        slot.elapsed += dt;
        const total = spec.cookTime + spec.window + spec.burnTime;
        const k = clamp01(slot.elapsed / total);
        this.world.kitchen.setCookTint(
          id,
          index,
          slot.elapsed <= spec.cookTime + spec.window
            ? Math.min(1, slot.elapsed / spec.cookTime)
            : 1 + ((slot.elapsed - spec.cookTime - spec.window) / Math.max(0.1, spec.burnTime)) * 0.8,
        );
        if (id === 'drink') this.world.kitchen.setFill(id, index, k);
        this.world.kitchen.setCookRing(
          id,
          index,
          slot.elapsed,
          spec.cookTime,
          spec.window,
          total,
          slot.status === 'ready' ? 'ready' : 'cooking',
        );
        if (slot.elapsed >= spec.cookTime + spec.window + spec.burnTime) {
          slot.status = 'ruined';
          this.burnt += 1;
          this.sfx('burn');
          this.world.particles.spawn('smoke', this.world.truck.stationAnchor(id, index, slots.length), 8, { scale: 0.25, life: 1.6 });
          this.toast('Something is burning!', 'bad');
          this.emit({ type: 'shake', name: id });
        } else if (slot.elapsed >= spec.cookTime) {
          slot.status = 'ready';
        }
      });
    }
  }

  private updateCustomers(dt: number): void {
    const closing = this.phase === 'closing';
    for (const customer of [...this.customers]) {
      if (customer.state !== 'waiting') continue;
      customer.patience -= dt * (closing ? 2 : 1);
      const ratio = customer.patience / customer.patienceMax;
      const actor = this.world.getActor(customer.id);
      actor?.setPatience(ratio);
      if (ratio < 0.3 && ratio > 0.02) {
        actor?.setMood('worried');
      }
      if (customer.patience <= 0) {
        this.customerLeavesAngry(customer);
      }
    }
    // freshness decay for ready dishes
    const warmer = this.stats.warmerDecay;
    for (const order of this.orders) {
      if (order.state === 'ready') {
        order.freshness = Math.max(0, order.freshness - dt * 0.012 * warmer);
        if (order.freshness <= 0) {
          // A cold dish is still servable, but it will score badly.
        }
      }
    }
  }

  /** Gains taper near 100 so reputation stays a long-term climb; losses always apply in full. */
  private addReputation(raw: number): void {
    const tapered = raw > 0 ? raw * (1 - Math.pow(this.reputation / 100, 2) * 0.9) : raw;
    this.reputation = Math.max(0, Math.min(100, this.reputation + tapered));
    this.repDelta += tapered;
  }

  private customerLeavesAngry(customer: Customer): void {
    customer.state = 'angry';
    const actor = this.world.getActor(customer.id);
    actor?.leave(LEAVE_POINT.clone(), () => this.world.removeCustomer(customer.id));
    for (const order of this.orders.filter((o) => o.customerId === customer.id)) {
      if (order.state !== 'served') {
        order.state = 'lost';
        this.releaseOrderStations(order.id);
        this.releasePrep(order.id);
      }
    }
    this.lost += 1;
    this.addReputation(-2.2);
    this.combo = 0;
    this.sfx('sad');
    this.toast(`${customer.name} left without food.`, 'bad');
    this.emit({ type: 'customerLeft', customerId: customer.id });
    this.scheduled.set(customer.id, { leaveAt: this.t, removeAt: this.t + 2.4, left: true });
    this.shelfDirty = true;
  }

  private updateScheduled(): void {
    for (const [customerId, entry] of [...this.scheduled]) {
      const actor = this.world.getActor(customerId);
      if (!entry.left && this.t >= entry.leaveAt) {
        entry.left = true;
        actor?.leave(LEAVE_POINT.clone(), () => this.world.removeCustomer(customerId));
      }
      if (this.t >= entry.removeAt) {
        this.world.removeCustomer(customerId);
        this.customers = this.customers.filter((c) => c.id !== customerId);
        this.scheduled.delete(customerId);
        this.shelfDirty = true;
      }
    }
  }

  private releaseOrderStations(orderId: string): void {
    for (const id of ['grill', 'fryer', 'drink'] as CookStation[]) {
      this.stations[id].forEach((slot, i) => {
        if (slot.orderId === orderId) {
          this.world.kitchen.clearSlot(id, i);
          this.stations[id][i] = EMPTY_SLOT();
        }
      });
    }
    if (this.assembly?.orderId === orderId) this.assembly = null;
    if (this.heldOrderId === orderId) this.heldOrderId = null;
  }

  private releasePrep(orderId: string): void {
    const slot = this.prepSlotByOrder.get(orderId);
    if (slot !== undefined) {
      this.world.kitchen.setSlotObject('prep', slot, null);
      this.usedPrepSlots.delete(slot);
      this.prepSlotByOrder.delete(orderId);
    }
  }

  // ---------------------------------------------------------------- actions

  getOrder(id: string | null): Order | undefined {
    return id ? this.orders.find((o) => o.id === id) : undefined;
  }

  getCustomer(id: string | null): Customer | undefined {
    return id ? this.customers.find((c) => c.id === id) : undefined;
  }

  customerOf(order: Order): Customer | undefined {
    return this.getCustomer(order.customerId);
  }

  ordersOf(customerId: string): Order[] {
    return this.orders.filter((o) => o.customerId === customerId && o.state !== 'lost' && o.state !== 'served');
  }

  /** The order that should be cooked next, favouring the selection and urgent customers. */
  private nextOrderFor(station: CookStation): Order | null {
    const candidates = this.orders.filter(
      (o) =>
        (o.state === 'waiting' || o.state === 'cooking') &&
        o.components.some((c) => c.state === 'pending' && c.spec.station === station),
    );
    if (!candidates.length) return null;
    const selected = candidates.find((o) => o.id === this.selectedOrderId);
    if (selected) return selected;
    candidates.sort((a, b) => {
      const ca = this.getCustomer(a.customerId);
      const cb = this.getCustomer(b.customerId);
      const ra = ca ? ca.patience / ca.patienceMax : 1;
      const rb = cb ? cb.patience / cb.patienceMax : 1;
      return ra - rb;
    });
    return candidates[0];
  }

  stationHint(id: StationId): string {
    if (id === 'prep') {
      const ready = this.orders.filter((o) => o.state === 'assembling');
      if (ready.length) return 'Build a dish';
      const readyDishes = this.orders.filter((o) => o.state === 'ready');
      if (readyDishes.length) return 'Serve from the shelf';
      return 'Assembly board';
    }
    const slots = this.stations[id];
    const busy = slots.filter((s) => s.status !== 'empty');
    if (busy.length === slots.length) {
      if (busy.some((s) => s.status === 'ready')) return 'Ready — take it off!';
      if (busy.some((s) => s.status === 'ruined')) return 'Burnt — bin it';
      return 'Cooking...';
    }
    const next = this.nextOrderFor(id as CookStation);
    if (next) {
      const recipe = RECIPE_BY_ID[next.recipeId];
      const comp = next.components.find((c) => c.state === 'pending' && c.spec.station === id);
      return comp ? `Cook ${comp.spec.label}` : `For ${recipe.name}`;
    }
    return 'Idle';
  }

  /** Context action on a station: place, flip, collect or bin. */
  interactStation(id: StationId, slotIndex?: number): void {
    if (this.phase === 'done') return;
    if (id === 'prep') {
      this.openAssembly();
      return;
    }
    const station = id as CookStation;
    const slots = this.stations[station];
    const idx = slotIndex ?? slots.findIndex((s) => s.status !== 'empty');
    if (idx >= 0 && slots[idx] && slots[idx].status !== 'empty') {
      this.handleOccupiedSlot(station, idx);
      return;
    }
    // place a new component
    const order = this.nextOrderFor(station);
    if (!order) {
      this.sfx('error');
      this.world.kitchen.shake(station);
      return;
    }
    const compIndex = order.components.findIndex((c) => c.state === 'pending' && c.spec.station === station);
    if (compIndex < 0) return;
    const free = slotIndex ?? slots.findIndex((s) => s.status === 'empty');
    if (free < 0) return;
    const comp = order.components[compIndex];
    comp.state = 'cooking';
    order.state = 'cooking';
    this.stations[station][free] = {
      orderId: order.id,
      componentIndex: compIndex,
      elapsed: 0,
      flipped: false,
      status: 'cooking',
      spec: comp.spec,
      label: comp.spec.label,
      recipeId: order.recipeId,
      recipeName: RECIPE_BY_ID[order.recipeId].name,
    };
    this.world.kitchen.spawnItem(station, free, comp.spec.item);
    this.world.kitchen.highlight(station);
    this.world.particles.spawn(station === 'fryer' ? 'steam' : 'spark', this.world.truck.stationAnchor(station, free, slots.length), 3, { scale: 0.16, life: 0.7 });
    this.sfx('place');
    audio.setSizzle(true);
    this.selectedOrderId = order.id;
    if (this.tutorialStage === 1) {
      this.tutorialStage = 2;
      this.toast('Nice! Now click again when the bar reaches the golden zone.', 'hint');
    }
  }

  private handleOccupiedSlot(station: CookStation, index: number): void {
    const slot = this.stations[station][index];
    const order = this.getOrder(slot.orderId);
    if (!order || !slot.spec) return;
    const comp = order.components[slot.componentIndex];
    if (!comp) return;
    const result = cookQuality(slot.spec, slot.elapsed, slot.flipped);

    if (slot.status === 'ruined' || result.state === 'ruined') {
      this.world.kitchen.clearSlot(station, index);
      this.world.particles.spawn('smoke', this.world.truck.stationAnchor(station, index, this.stations[station].length), 6, { scale: 0.22 });
      this.stations[station][index] = EMPTY_SLOT();
      comp.state = 'pending';
      comp.quality = 0;
      comp.flipped = false;
      order.state = 'cooking';
      this.sfx('error');
      this.world.kitchen.shake(station);
      this.toast('Burnt food binned — cook another.', 'bad');
      audio.setSizzle(false);
      return;
    }

    if (slot.status === 'cooking' && slot.spec.flip && !slot.flipped) {
      slot.flipped = true;
      comp.flipped = true;
      this.sfx('flip');
      this.world.particles.spawn('spark', this.world.truck.stationAnchor(station, index, this.stations[station].length), 4, { scale: 0.14, life: 0.6 });
      return;
    }

    // collect
    comp.state = 'done';
    comp.quality = result.quality;
    comp.flipped = slot.flipped;
    if (result.state === 'perfect') {
      this.perfect += 1;
      this.sfx('ding');
      this.emit({ type: 'float', text: 'Perfect!', x: 0, y: 0, kind: 'good' });
    } else if (result.state === 'undercooked') {
      this.sfx('click');
      this.toast(`${slot.label} is a bit underdone.`, 'bad');
    } else {
      this.sfx('click');
      this.toast(`${slot.label} is overcooked.`, 'bad');
    }
    this.world.kitchen.clearSlot(station, index);
    this.stations[station][index] = EMPTY_SLOT();
    audio.setSizzle(false);
    this.world.particles.spawn('steam', this.world.truck.stationAnchor(station, index, this.stations[station].length), 3, { scale: 0.18 });

    if (order.components.every((c) => c.state === 'done')) {
      order.state = 'assembling';
      this.sfx('ready');
      this.toast(`${RECIPE_BY_ID[order.recipeId].name} is cooked — build it!`, 'good');
      if (this.tutorialStage === 2) {
        this.tutorialStage = 3;
        this.toast('All cooked! Click the Prep board (4) to build the dish.', 'hint');
      }
    } else {
      order.state = 'cooking';
    }
  }

  openAssembly(orderId?: string): void {
    const target = orderId
      ? this.getOrder(orderId)
      : this.orders
          .filter((o) => o.state === 'assembling')
          .sort((a, b) => {
            const ca = this.getCustomer(a.customerId);
            const cb = this.getCustomer(b.customerId);
            return (ca?.patience ?? 0) - (cb?.patience ?? 0);
          })[0];
    if (!target || target.state !== 'assembling') {
      if (this.orders.some((o) => o.state === 'ready')) this.toast('Click a dish on the shelf to pick it up.', 'info');
      else this.sfx('error');
      return;
    }
    this.selectedOrderId = target.id;
    if (this.assembly?.orderId === target.id) return;
    const chips = shuffle([...target.assembly]);
    this.assembly = { orderId: target.id, chips };
    this.sfx('click');
    this.emit({ type: 'assemblyChanged' });
    if (this.tutorialStage === 3) {
      this.tutorialStage = 4;
      this.toast('Click the ingredients in the order shown on the ticket.', 'hint');
    }
  }

  addIngredient(ingredient: IngredientId): void {
    if (!this.assembly) return;
    const order = this.getOrder(this.assembly.orderId);
    if (!order || order.state !== 'assembling') return;
    const expected = order.assembly[order.built.length];
    if (ingredient === expected) {
      order.built.push(ingredient);
      this.sfx('place');
      if (order.built.length >= order.assembly.length) {
        this.completeAssembly(order);
      }
      this.emit({ type: 'assemblyChanged' });
    } else {
      order.mistakes += 1;
      this.mistakeCount += 1;
      this.sfx('error');
      this.emit({ type: 'shake' });
      this.toast('Wrong ingredient!', 'bad');
    }
  }

  private completeAssembly(order: Order): void {
    order.assembled = true;
    order.state = 'ready';
    order.readyAt = this.t;
    order.freshness = 1;
    this.assembly = null;
    this.sfx('ding');
    this.world.particles.spawn('star', this.world.truck.stationAnchor('prep', 0, 1), 4, { scale: 0.2, life: 1 });
    // put the plated dish on the prep counter
    const slot = this.assignPrepSlot(order.id);
    if (slot >= 0) {
      const recipe = RECIPE_BY_ID[order.recipeId];
      const quality = this.orderQuality(order);
      const dish = dishMesh(recipe, quality);
      dish.scale.setScalar(0.9);
      this.world.kitchen.setSlotObject('prep', slot, dish);
    }
    this.shelfDirty = true;
    this.toast(`${RECIPE_BY_ID[order.recipeId].name} is ready to serve!`, 'good');
    if (this.tutorialStage === 4) {
      this.tutorialStage = 5;
      this.toast('Pick up the dish, then click the customer to serve.', 'hint');
    }
  }

  private assignPrepSlot(orderId: string): number {
    const existing = this.prepSlotByOrder.get(orderId);
    if (existing !== undefined) return existing;
    for (let i = 0; i < this.slotCount('prep'); i++) {
      if (!this.usedPrepSlots.has(i)) {
        this.usedPrepSlots.add(i);
        this.prepSlotByOrder.set(orderId, i);
        return i;
      }
    }
    return -1;
  }

  pickDish(orderId: string): void {
    const order = this.getOrder(orderId);
    if (!order || order.state !== 'ready') return;
    this.heldOrderId = orderId;
    this.sfx('click');
    this.toast(`Carrying ${RECIPE_BY_ID[order.recipeId].name} — click the customer.`, 'info');
    this.emit({ type: 'assemblyChanged' });
  }

  dropHeld(): void {
    this.heldOrderId = null;
    this.emit({ type: 'assemblyChanged' });
  }

  serveCustomer(customerId: string): void {
    const customer = this.getCustomer(customerId);
    if (!customer) return;
    if (customer.state !== 'waiting') return;
    const held = this.getOrder(this.heldOrderId);
    if (!held) {
      this.selectedOrderId = this.ordersOf(customerId)[0]?.id ?? null;
      this.toast('Pick up a finished dish first.', 'info');
      this.sfx('click');
      return;
    }
    if (held.customerId !== customerId) {
      this.sfx('error');
      this.world.kitchen.shake('prep');
      const actor = this.world.getActor(customerId);
      actor?.setMood('angry');
      customer.patience = Math.max(1, customer.patience - 6);
      this.addReputation(-0.8);
      this.toast(`${customer.name}: ${CUSTOMER_LINES.wrong[0]}`, 'bad');
      this.heldOrderId = null;
      this.emit({ type: 'assemblyChanged' });
      return;
    }

    const recipe = RECIPE_BY_ID[held.recipeId];
    const wait = this.t - held.placedAt;
    const quality = this.orderQuality(held) * (0.72 + 0.28 * held.freshness);
    const accuracy = accuracyFromAssembly(held.assembly, held.built);
    const archetype = ARCHETYPE_BY_ID[customer.archetypeId];
    const favorite = archetype.favorite === held.recipeId;
    const evaluation = evaluateService({
      waitSeconds: wait,
      patienceMax: customer.patienceMax,
      componentQuality: quality,
      accuracy,
      mistakes: held.mistakes,
      favorite,
      critic: customer.critic,
    });

    const events = (this.day.events ?? []).map((e) => EVENT_BY_ID[e]).filter(Boolean);
    const priceMult = this.location.priceMult * events.reduce((acc, e) => acc * e.priceMult, 1);
    const tipMult = archetype.tip * events.reduce((acc, e) => acc * e.tipMult, 1);
    const payment = computePayment({
      price: recipe.price,
      satisfaction: evaluation.satisfaction,
      stars: evaluation.stars,
      tipMult,
      eventTipMult: 1,
      marketingMult: this.stats.tipMult,
      priceMult,
      critic: customer.critic,
    });
    this.money += payment.total - recipe.cost;
    this.earned += payment.pay;
    this.tips += payment.tip;
    this.spent += recipe.cost;
    this.served += 1;
    this.satisfactionSum += evaluation.satisfaction;
    this.satisfactionCount += 1;
    this.bestSatisfaction = Math.max(this.bestSatisfaction, evaluation.satisfaction);
    const delta = reputationDelta(evaluation.satisfaction, customer.critic === true);
    this.addReputation(delta);
    customer.satisfaction = Math.max(customer.satisfaction, evaluation.satisfaction);

    held.state = 'served';
    this.heldOrderId = null;
    this.releasePrep(held.id);
    this.shelfDirty = true;

    if (evaluation.stars >= 5) {
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
    } else {
      this.combo = 0;
    }

    const actor = this.world.getActor(customerId);
    const head = actor?.headWorldPosition ?? new THREE.Vector3(3, 1.8, 2);
    this.world.particles.spawn(evaluation.stars >= 4 ? 'heart' : evaluation.stars >= 3 ? 'star' : 'poof', head, 5, { scale: 0.24, life: 1.2 });
    this.world.particles.spawn('coin', head.clone().add(new THREE.Vector3(0.3, 0.2, 0)), 3, { scale: 0.2, life: 1 });
    const screen = this.world.project(head);
    this.emit({
      type: 'float',
      text: `+${payment.total}`,
      x: screen.x,
      y: screen.y,
      kind: evaluation.stars >= 4 ? 'good' : 'info',
    });

    if (evaluation.stars >= 4) {
      actor?.cheer();
      this.sfx('happy');
    } else if (evaluation.stars >= 3) {
      actor?.hop();
      this.sfx('serve');
    } else {
      actor?.setMood('angry');
      this.sfx('sad');
    }
    if (payment.tip > 0) this.sfx('cash');

    const line =
      evaluation.stars >= 4
        ? CUSTOMER_LINES.happy
        : evaluation.stars >= 3
          ? CUSTOMER_LINES.okay
          : CUSTOMER_LINES.unhappy;
    this.toast(`${customer.name}: ${line[Math.floor(Math.random() * line.length)]}`, evaluation.stars >= 4 ? 'good' : evaluation.stars >= 3 ? 'info' : 'bad');

    if (customer.critic) {
      this.criticsServed += 1;
      if (evaluation.stars >= 4) {
        this.criticsHappy += 1;
        const bonus = 60;
        this.money += bonus;
        this.tips += bonus;
        this.addReputation(5);
        this.toast(`Chef Marigold loved it! +${bonus} bonus`, 'critic');
        this.sfx('levelup');
      } else {
        this.addReputation(-3);
        this.toast('Chef Marigold was not impressed...', 'bad');
      }
    }

    if (this.tutorialStage === 5) {
      this.tutorialStage = 6;
      this.toast('Nicely done! Serve a few more and the day will wrap up.', 'hint');
    }

    const remaining = this.ordersOf(customerId).filter((o) => o.state !== 'served');
    if (remaining.length === 0) {
      customer.state = 'served';
      this.scheduled.set(customerId, { leaveAt: this.t + 1.1, removeAt: this.t + 3.2, left: false });
    } else {
      customer.patience = Math.min(customer.patienceMax, customer.patience + 7);
      actor?.hop();
    }
    this.emit({ type: 'assemblyChanged' });
  }

  orderQuality(order: Order): number {
    const done = order.components.filter((c) => c.state === 'done');
    if (!done.length) return 0;
    return done.reduce((acc, c) => acc + c.quality, 0) / done.length;
  }

  orderProgress(order: Order): { done: number; total: number } {
    return { done: order.components.filter((c) => c.state === 'done').length, total: order.components.length };
  }

  private syncShelf(): void {
    this.shelfDirty = false;
    const ready = this.orders.filter((o) => o.state === 'ready');
    this.world.setReadyDishes(
      ready.map((o) => ({ orderId: o.id, recipeId: o.recipeId, quality: this.orderQuality(o) })),
    );
  }

  // ---------------------------------------------------------------- tutorial

  private updateTutorial(): void {
    if (this.progress.tutorialDone) return;
    if (this.tutorialStage === 0 && this.customers.some((c) => c.state === 'waiting')) {
      this.tutorialStage = 1;
      this.toast('A customer! Click the Grill (1) or the Fryer (2) to start cooking.', 'hint');
    }
    if (this.tutorialStage === 2 && this.hintCooldown <= 0) {
      this.hintCooldown = 7;
      const anyCooking = [...this.stations.grill, ...this.stations.fryer].some((s) => s.status !== 'empty');
      if (anyCooking) this.toast('Watch the ring — click again in the golden zone!', 'hint');
    }
  }

  // ---------------------------------------------------------------- results

  goalMet(): boolean {
    const g = this.day.goal;
    if (g.money !== undefined && this.earned + this.tips < g.money) return false;
    if (g.served !== undefined && this.served < g.served) return false;
    if (g.satisfaction !== undefined && this.averageSatisfaction < g.satisfaction) return false;
    return true;
  }

  get averageSatisfaction(): number {
    return this.satisfactionCount ? this.satisfactionSum / this.satisfactionCount : 0;
  }

  summary(): DayResult {
    const met = this.goalMet();
    const bonus = met ? Math.round(this.day.reward * (this.averageSatisfaction >= 0.85 ? 1.5 : this.averageSatisfaction >= 0.72 ? 1.2 : 1)) : 0;
    const isFinal = this.day.day === 15;
    return {
      day: this.day.day,
      location: this.location.name,
      earned: this.earned,
      tips: this.tips,
      spent: this.spent,
      served: this.served,
      lost: this.lost,
      satisfaction: this.averageSatisfaction,
      reputationDelta: this.repDelta,
      bonus,
      goalMet: met,
      perfect: this.perfect,
      burnt: this.burnt,
      isFinal,
    };
  }

  finish(): void {
    if (this.phase === 'done') return;
    this.phase = 'done';
    audio.stopAllSizzle();
    for (const customer of [...this.customers]) {
      const actor = this.world.getActor(customer.id);
      actor?.leave(LEAVE_POINT.clone(), () => this.world.removeCustomer(customer.id));
    }
    this.customers = [];
    this.emit({ type: 'dayDone', result: this.summary() });
  }

  /** Only used by automated tests and the debug console. */
  forceSpawn(critic = false): boolean {
    return this.spawnCustomer(critic);
  }

  get spawnTotal(): number {
    return this.spawnSchedule.length;
  }

  get spawnDone(): number {
    return this.spawnIndex;
  }
}

function weightedPick<T extends { weight: number }>(items: T[]): T {
  const total = items.reduce((acc, i) => acc + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export { SPAWN_POINT };
