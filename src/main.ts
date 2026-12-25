import * as THREE from 'three';
import './styles.css';
import type { DayDef, DayResult, IngredientId, LocationDef, Progress, StationId, UpgradeId } from './core/types';
import { DAY_BY_NUMBER, FINAL_DAY, endlessDay } from './data/days';
import { LOCATION_BY_ID, LOCATIONS } from './data/locations';
import { UPGRADE_BY_ID, COSMETIC_BY_ID } from './data/upgrades';
import { ARCHETYPE_BY_ID } from './data/customers';
import { ACHIEVEMENT_BY_ID } from './data/achievements';
import { RECIPE_BY_ID } from './data/recipes';
import {
  applyCosmetic,
  buyCosmetic,
  buyTruckTier,
  clearSave,
  defaultProgress,
  deriveStats,
  loadProgress,
  readAnySave,
  saveProgress,
  unlockRecipe,
} from './core/progress';
import { audio } from './core/audio';
import { World, QUEUE_SLOTS } from './world/world';
import { DaySession } from './gameplay/session';
import { Hud } from './ui/hud';
import { Screens } from './ui/screens';

type AppState = 'title' | 'hub' | 'intro' | 'play' | 'results' | 'ending';

const STATION_KEYS: Record<string, StationId> = { '1': 'grill', '2': 'fryer', '3': 'drink', '4': 'prep' };

class LittleBites {
  private world: World;
  private screens: Screens;
  private hud: Hud | null = null;
  private session: DaySession | null = null;
  private progress: Progress;
  private state: AppState = 'title';
  private paused = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private timeScale = 1;
  private accumulator = 0;
  private pendingResult: DayResult | null = null;
  private lastIntensityCheck = 0;
  private frameSamples = 0;
  private autoQualityDone = false;

  constructor(private canvas: HTMLCanvasElement, private ui: HTMLElement) {
    this.world = new World(canvas);
    this.progress = readAnySave() ?? defaultProgress();
    this.screens = new Screens({
      newGame: () => this.newGame(),
      continueGame: () => this.continueGame(),
      startDay: () => this.startDay(),
      selectLocation: (id) => this.selectLocation(id),
      previewLocation: (id) => this.previewLocation(id),
      buyUpgrade: (id) => this.buyUpgrade(id),
      unlockRecipe: (id) => this.buyRecipe(id),
      buyTruck: () => this.buyTruck(),
      buyCosmetic: (id) => this.buyCosmetic(id),
      applyCosmetic: (id) => this.applyCosmetic(id),
      nextDay: () => this.nextDay(),
      quitToHub: () => this.quitToHub(),
      resume: () => this.setPaused(false),
      restartDay: () => this.restartDay(),
      openSettings: () => this.openSettings(),
      closeModal: () => this.closeModal(),
      saveSettings: (s) => this.saveSettings(s),
      continueFreePlay: () => this.continueFreePlay(),
      backToTitle: () => this.backToTitle(),
      openAchievements: () => this.openAchievements(),
    });
    this.screens.mount(ui);
    this.world.applyProgress(this.progress);
    this.world.setLocation(LOCATION_BY_ID[this.progress.location] ?? LOCATIONS[0], {});
    this.world.setQuality(this.progress.settings.quality);
    this.bindEvents();
    this.resize();
    this.showTitle();
    this.loop();
  }

  // ------------------------------------------------------------- setup

  private bindEvents(): void {
    window.addEventListener('resize', () => this.resize());
    this.canvas.addEventListener('pointerdown', (e) => this.onCanvasClick(e));
    this.canvas.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      this.world.setCameraDrift(-nx * 0.6, -ny * 0.4);
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('lb-pause', () => this.setPaused(true));
    window.addEventListener('pointerdown', () => audio.resume(), { once: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'play' && !this.paused) this.setPaused(true);
    });
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.world.resize(w, h);
  }

  private onKey(e: KeyboardEvent): void {
    if (e.repeat) return;
    if (e.key === 'Escape') {
      if (this.screens.hasDismissableModal()) this.screens.closeTopModal();
      else if (this.state === 'play') this.setPaused(!this.paused);
      else if (this.state === 'hub') this.openSettings();
      return;
    }
    if (this.state !== 'play' || this.paused || !this.session) return;
    const station = STATION_KEYS[e.key];
    if (station) {
      e.preventDefault();
      this.session.interactStation(station);
    }
    if (e.key === ' ') {
      e.preventDefault();
      if (this.session.heldOrderId) this.session.dropHeld();
    }
  }

  private onCanvasClick(e: PointerEvent): void {
    audio.resume();
    if (this.state !== 'play' || this.paused || !this.session) return;
    const hit = this.world.pick(e.clientX, e.clientY);
    if (hit.customerId) {
      this.session.serveCustomer(hit.customerId);
    } else if (hit.orderId) {
      this.session.pickDish(hit.orderId);
    } else if (hit.station) {
      this.session.interactStation(hit.station, hit.slot);
    }
  }

  // ------------------------------------------------------------- flow

  private getDayDef(): DayDef {
    if (this.progress.day <= FINAL_DAY) return DAY_BY_NUMBER[this.progress.day] ?? DAY_BY_NUMBER[1];
    return endlessDay(this.progress.day);
  }

  private currentLocation(): LocationDef {
    const dayDef = this.getDayDef();
    const id = this.progress.day > FINAL_DAY ? this.progress.location : dayDef.location;
    return LOCATION_BY_ID[id] ?? LOCATIONS[0];
  }

  private showTitle(): void {
    this.state = 'title';
    this.screens.showTitle(Boolean(readAnySave()?.started));
    this.world.setLocation(LOCATION_BY_ID[this.progress.location] ?? LOCATIONS[0], {});
    this.world.truck.setOpen(false);
  }

  private newGame(): void {
    clearSave();
    this.progress = defaultProgress();
    this.progress.started = true;
    this.progress.money = 0;
    this.progress.location = 'park';
    saveProgress(this.progress);
    this.world.applyProgress(this.progress);
    this.world.truck.setOpen(true);
    audio.startMusic();
    this.showHub();
  }

  private continueGame(): void {
    const loaded = loadProgress();
    if (loaded) this.progress = loaded;
    this.progress.started = true;
    this.world.applyProgress(this.progress);
    this.world.truck.setOpen(true);
    audio.startMusic();
    this.showHub();
  }

  private stopSession(): void {
    const session = this.session;
    this.session = null;
    this.hud?.destroy();
    this.hud = null;
    if (session) session.finish();
    audio.stopAllSizzle();
    audio.setIntensity(1);
  }

  private showHub(): void {
    this.state = 'hub';
    this.paused = false;
    this.stopSession();
    const day = this.getDayDef();
    const location = this.currentLocation();
    this.world.applyProgress(this.progress);
    this.world.setLocation(location, {
      rain: (day.events ?? []).includes('rain'),
      night: location.id === 'mountain',
    });
    this.screens.showHub({
      progress: this.progress,
      day,
      location,
      freePlay: this.progress.day > FINAL_DAY,
    });
    saveProgress(this.progress);
  }

  private selectLocation(id: string): void {
    if (!LOCATION_BY_ID[id]) return;
    this.progress.location = id;
    saveProgress(this.progress);
    this.showHub();
  }

  private previewLocation(id: string): void {
    const loc = LOCATION_BY_ID[id];
    if (!loc) return;
    this.world.setLocation(loc, { night: loc.id === 'mountain' });
    audio.play('click');
  }

  private startDay(): void {
    this.state = 'intro';
    const day = this.getDayDef();
    const location = this.currentLocation();
    this.progress.location = location.id;
    this.screens.showDayIntro(
      { progress: this.progress, day, location, freePlay: this.progress.day > FINAL_DAY },
      () => this.beginDay(),
    );
  }

  private beginDay(): void {
    const day = this.getDayDef();
    const location = this.currentLocation();
    this.world.applyProgress(this.progress);
    this.world.setLocation(location, {
      rain: (day.events ?? []).includes('rain'),
      night: location.id === 'mountain',
    });
    this.world.playIntro();
    this.screens.clearAll();
    const session = new DaySession({
      world: this.world,
      progress: this.progress,
      day,
      location,
      stats: deriveStats(this.progress),
    });
    session.on((e) => {
      if (this.session !== session) return;
      if (e.type === 'dayDone' && e.result) this.finishDay(e.result);
      else if (e.type === 'sfx' && e.name) audio.play(e.name as never);
    });
    this.session = session;
    session.start();
    this.hud = new Hud(session, {
      onStation: (id, slot) => session.interactStation(id, slot),
      onTicket: (orderId) => this.onTicket(orderId),
      onDish: (orderId) => session.pickDish(orderId),
      onIngredient: (ing: IngredientId) => session.addIngredient(ing),
    });
    this.ui.appendChild(this.hud.root);
    this.state = 'play';
    this.paused = false;
    this.timeScale = 1;
    audio.startMusic();
    this.saveNow();
  }

  private onTicket(orderId: string): void {
    if (!this.session) return;
    const order = this.session.getOrder(orderId);
    if (!order) return;
    this.session.selectedOrderId = orderId;
    if (order.state === 'assembling') this.session.openAssembly(orderId);
    else if (order.state === 'ready') this.session.pickDish(orderId);
    else if (order.state === 'waiting' || order.state === 'cooking') {
      const station = order.components.find((c) => c.state === 'pending')?.spec.station;
      if (station) this.session.interactStation(station);
      else audio.play('click');
    }
  }

  private finishDay(result: DayResult): void {
    this.pendingResult = result;
    const p = this.progress;
    p.money = Math.max(0, this.session ? this.session.money + result.bonus : p.money + result.bonus);
    p.reputation = this.session ? Math.round(this.session.reputation) : p.reputation;
    p.stats.earned += result.earned;
    p.stats.tips += result.tips;
    p.stats.served += result.served;
    p.stats.lost += result.lost;
    p.stats.perfect += result.perfect;
    p.stats.burnt += result.burnt;
    p.stats.daysCompleted += 1;
    p.stats.bestSatisfaction = Math.max(p.stats.bestSatisfaction, result.satisfaction);
    if (!p.daysCompleted.includes(result.day)) p.daysCompleted.push(result.day);
    const best = p.bestDay[result.day] ?? 0;
    p.bestDay[result.day] = Math.max(best, Math.round(result.earned + result.tips + result.bonus));
    if (result.day === 1) p.tutorialDone = true;
    this.checkAchievements();
    saveProgress(p);

    this.state = 'results';
    this.paused = false;
    this.hud?.destroy();
    this.hud = null;
    audio.setIntensity(1);
    audio.stopAllSizzle();
    this.screens.showResults(
      result,
      p,
      () => this.nextDay(),
      () => this.showHub(),
    );
  }

  private nextDay(): void {
    if (!this.pendingResult) return;
    const wasFinal = this.pendingResult.isFinal && !this.progress.endingSeen;
    this.pendingResult = null;
    if (wasFinal) {
      this.progress.endingSeen = true;
      saveProgress(this.progress);
      this.state = 'ending';
      this.screens.showEnding(this.progress, () => this.continueFreePlay());
      return;
    }
    this.progress.day += 1;
    saveProgress(this.progress);
    this.showHub();
  }

  private continueFreePlay(): void {
    this.progress.endingSeen = true;
    this.progress.day = Math.max(this.progress.day, FINAL_DAY + 1);
    saveProgress(this.progress);
    audio.play('levelup');
    this.showHub();
  }

  private restartDay(): void {
    this.closeModal();
    this.stopSession();
    this.paused = false;
    this.beginDay();
  }

  private quitToHub(): void {
    this.paused = false;
    this.showHub();
  }

  private backToTitle(): void {
    saveProgress(this.progress);
    this.stopSession();
    this.screens.clearAll();
    this.showTitle();
  }

  private setPaused(v: boolean): void {
    if (this.state !== 'play' || !this.session) return;
    this.paused = v;
    if (v) {
      this.screens.showPause();
      audio.stopAllSizzle();
    } else {
      this.closeModal();
    }
  }

  private closeModal(): void {
    this.screens.closeTopModal();
    if (this.state === 'play') this.paused = false;
  }

  private openSettings(): void {
    this.screens.showSettings({ ...this.progress.settings });
  }

  private openAchievements(): void {
    this.screens.showAchievements(this.progress);
  }

  private saveSettings(s: Progress['settings']): void {
    this.progress.settings = { ...s };
    audio.setVolumes(s.music, s.sfx, s.muted);
    this.world.setQuality(s.quality);
    saveProgress(this.progress);
  }

  // ------------------------------------------------------------- shop actions

  private buyUpgrade(id: UpgradeId): void {
    const def = UPGRADE_BY_ID[id];
    const level = this.progress.upgrades[id] ?? 0;
    const next = def.levels[level];
    if (!next || this.progress.money < next.cost) return;
    this.progress.money -= next.cost;
    this.progress.upgrades[id] = level + 1;
    audio.play('levelup');
    saveProgress(this.progress);
    this.screens.refreshHub();
    this.screens.showUnlockToast(`${def.name} upgraded: ${next.label}`);
  }

  private buyRecipe(id: string): void {
    if (!unlockRecipe(this.progress, id)) return;
    audio.play('unlock');
    saveProgress(this.progress);
    this.screens.refreshHub();
    this.screens.showUnlockToast(`${RECIPE_BY_ID[id].name} added to the menu!`);
    this.checkAchievements();
  }

  private buyTruck(): void {
    if (!buyTruckTier(this.progress)) return;
    audio.play('levelup');
    this.world.applyProgress(this.progress);
    saveProgress(this.progress);
    this.screens.refreshHub();
    this.screens.showUnlockToast('The truck has been upgraded!');
    this.checkAchievements();
  }

  private buyCosmetic(id: string): void {
    const def = COSMETIC_BY_ID[id as keyof typeof COSMETIC_BY_ID];
    if (!def) return;
    if (!buyCosmetic(this.progress, id as never)) return;
    applyCosmetic(this.progress, id as never);
    this.world.applyProgress(this.progress);
    audio.play('cash');
    saveProgress(this.progress);
    this.screens.refreshHub();
  }

  private applyCosmetic(id: string): void {
    if (!applyCosmetic(this.progress, id as never)) return;
    this.world.applyProgress(this.progress);
    audio.play('click');
    saveProgress(this.progress);
    this.screens.refreshHub();
  }

  private checkAchievements(): void {
    const p = this.progress;
    const add = (id: string) => {
      if (p.achievements.includes(id)) return;
      p.achievements.push(id);
      const def = ACHIEVEMENT_BY_ID[id];
      if (def) {
        audio.play('levelup');
        this.screens.showUnlockToast(`Award unlocked — ${def.name}!`);
      }
    };
    if (p.stats.served >= 1) add('first_serve');
    if (p.stats.perfect >= 10) add('perfect_10');
    if (p.stats.perfect >= 50) add('perfect_50');
    if (p.stats.tips >= 50) add('tip_50');
    if (p.stats.daysCompleted >= 3) add('day_3');
    if (p.stats.daysCompleted >= 8) add('day_8');
    if (p.stats.daysCompleted >= 15) add('day_15');
    if (p.reputation >= 80) add('rep_80');
    if (p.truckTier >= 4) add('tier_4');
    if (p.unlockedRecipes.length >= 11) add('all_recipes');
    if (p.money >= 1000) add('rich');
    const s = this.session;
    if (s) {
      if (s.criticsHappy >= 1) add('critic_5');
      if (s.bestCombo >= 5) add('combo_5');
      if (s.burnt === 0 && s.served >= 12) add('no_burn');
    }
  }

  private saveNow(): void {
    saveProgress(this.progress);
  }

  // ------------------------------------------------------------- loop

  private loop = (): void => {
    requestAnimationFrame(this.loop);
    const raw = Math.min(0.25, this.clock.getDelta());
    this.elapsed += raw;
    // Fixed-step simulation so gameplay speed never depends on frame rate.
    this.accumulator += raw * this.timeScale;
    const step = 1 / 60;
    let steps = 0;
    while (this.accumulator >= step && steps < 40) {
      this.world.update(step, this.elapsed);
      if (this.state === 'play' && this.session && !this.paused) this.session.update(step);
      this.accumulator -= step;
      steps++;
    }
    if (this.accumulator > 0.6) this.accumulator = 0;
    if (this.state === 'play' && this.session && !this.paused) {
      this.hud?.update(raw);
      if (this.elapsed - this.lastIntensityCheck > 2) {
        this.lastIntensityCheck = this.elapsed;
        const active = this.session.customers.filter((c) => c.state === 'waiting').length;
        audio.setIntensity(1 + Math.min(0.6, active * 0.12));
      }
    }
    this.world.render();
    if (!this.autoQualityDone) {
      this.frameSamples++;
      if (this.frameSamples === 90 && raw > 0.045) {
        this.autoQualityDone = true;
        if (this.progress.settings.quality === 'high') {
          this.world.setQuality('low');
          this.progress.settings.quality = 'low';
        }
      } else if (this.frameSamples === 90) {
        this.autoQualityDone = true;
      }
    }
  };

  // ------------------------------------------------------------- debug API

  debugApi(): Record<string, unknown> {
    const self = this;
    return {
      version: '1.0.0',
      get state() {
        return self.state;
      },
      get paused() {
        return self.paused;
      },
      get progress() {
        return self.progress;
      },
      get session() {
        return self.session;
      },
      get result() {
        return self.pendingResult;
      },
      setTimeScale(v: number) {
        self.timeScale = v;
      },
      /** Advance the simulation without waiting for frames (used by automated tests). */
      advance(seconds: number) {
        const s = self.session;
        if (!s) return;
        const step = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / step));
        for (let i = 0; i < steps; i++) {
          self.world.update(step, self.elapsed + i * step);
          s.update(step);
        }
        self.elapsed += seconds;
        self.hud?.update(0.05);
      },
      getTimeScale() {
        return self.timeScale;
      },
      snapshot() {
        const s = self.session;
        return {
          state: self.state,
          paused: self.paused,
          day: self.progress.day,
          money: s ? s.money : self.progress.money,
          reputation: s ? s.reputation : self.progress.reputation,
          timeLeft: s?.timeLeft ?? 0,
          phase: s?.phase ?? 'none',
          served: s?.served ?? 0,
          lost: s?.lost ?? 0,
          customers: s ? s.customers.map((c) => ({ id: c.id, name: c.name, state: c.state, patience: c.patience, patienceMax: c.patienceMax, critic: !!c.critic })) : [],
          orders: s
            ? s.orders.map((o) => ({
                id: o.id,
                recipe: o.recipeId,
                state: o.state,
                customerId: o.customerId,
                built: o.built.length,
                builtList: [...o.built],
                assembly: [...o.assembly],
                freshness: o.freshness,
                mistakes: o.mistakes,
                components: o.components.map((c) => ({ state: c.state, quality: c.quality, station: c.spec.station })),
              }))
            : [],
          stations: s
            ? (['grill', 'fryer', 'drink', 'prep'] as StationId[]).map((id) => ({
                id,
                slots: s.stations[id].map((slot) => ({ status: slot.status, elapsed: slot.elapsed, label: slot.label, orderId: slot.orderId })),
              }))
            : [],
          held: s?.heldOrderId ?? null,
          assembly: s?.assembly ? { orderId: s.assembly.orderId, chips: s.assembly.chips } : null,
          tutorialStage: s?.tutorialStage ?? 0,
          spawnDone: s?.spawnDone ?? 0,
          spawnTotal: s?.spawnTotal ?? 0,
        };
      },
      projectCustomer(id: string) {
        const actor = self.world.getActor(id);
        if (!actor) return null;
        const pos = actor.headWorldPosition.clone();
        pos.y -= 0.35;
        return self.world.project(pos);
      },
      projectStation(id: StationId, slot: number) {
        const s = self.session;
        const anchor = self.world.truck.stationAnchor(id, slot, s ? s.slotCount(id) : 1);
        anchor.y += 0.15;
        return self.world.project(anchor);
      },
      projectDish(index: number) {
        return self.world.project(new THREE.Vector3(2.34, 1.7, 1.0 - index * 0.06));
      },
      giveMoney(n: number) {
        self.progress.money += n;
        if (self.session) self.session.money += n;
        saveProgress(self.progress);
      },
      setDay(n: number) {
        self.progress.day = Math.max(1, Math.floor(n));
        saveProgress(self.progress);
      },
      selectLocation(id: string) {
        self.selectLocation(id);
      },
      showHub() {
        self.showHub();
      },
      forceSpawn() {
        return self.session?.forceSpawn() ?? false;
      },
      endDay() {
        self.session?.finish();
      },
      unlockAll() {
        self.progress.money += 5000;
        for (const id of Object.keys(RECIPE_BY_ID)) {
          if (!self.progress.unlockedRecipes.includes(id)) self.progress.unlockedRecipes.push(id);
        }
        saveProgress(self.progress);
      },
      world: self.world,
      lockCamera(x: number, y: number, z: number, tx: number, ty: number, tz: number) {
        self.world.setCameraLock(new THREE.Vector3(x, y, z), new THREE.Vector3(tx, ty, tz));
      },
      unlockCamera() {
        self.world.setCameraLock(null);
      },
      queueSlots: QUEUE_SLOTS.map((v) => ({ x: v.x, y: v.y, z: v.z })),
      archetypes: Object.keys(ARCHETYPE_BY_ID),
      save() {
        saveProgress(self.progress);
      },
      buyUpgrade(id: UpgradeId) {
        self.buyUpgrade(id);
      },
      /** Effective cook time for an item, after station upgrades. */
      cookTimeFor(item: string) {
        const stats = deriveStats(self.progress);
        for (const recipe of Object.values(RECIPE_BY_ID)) {
          const comp = recipe.components.find((c) => c.item === item);
          if (comp) return comp.cookTime / (stats.cookSpeed[comp.station] ?? 1);
        }
        return 0;
      },
      /** Plays one order end to end through the session API (long-run testing). */
      autoServe(stopAtAssembly = false): boolean {
        const s = self.session;
        if (!s) return false;
        const step = 1 / 60;
        const tick = (n = 1) => {
          for (let i = 0; i < n; i++) {
            self.elapsed += step;
            self.world.update(step, self.elapsed);
            s.update(step);
          }
        };
        const order = s.orders.find((o) => o.state === 'waiting' || o.state === 'cooking');
        if (!order) return false;
        for (let guard = 0; guard < 600; guard++) {
          if (s.getCustomer(order.customerId)?.state === 'waiting') break;
          tick();
        }
        for (let ci = 0; ci < order.components.length; ci++) {
          const compState = order.components[ci].state;
          if (compState === 'done') continue;
          const station = order.components[ci].spec.station;
          const inProgress = s.stations[station].findIndex(
            (slot) => slot.orderId === order.id && slot.componentIndex === ci,
          );
          const index = compState === 'cooking' ? inProgress : s.stations[station].findIndex((slot) => slot.status === 'empty');
          if (index < 0) return false;
          const slot = () => s.stations[station][index];
          const live = () => slot().status === 'cooking' || slot().status === 'ready';
          if (compState === 'pending') s.interactStation(station, index);
          const spec = order.components[ci].spec;
          if (spec.flip) {
            let g = 0;
            while (live() && slot().elapsed < spec.cookTime * 0.45 && g++ < 4000) tick();
            if (live() && !slot().flipped) s.interactStation(station, index);
          }
          const ideal = spec.cookTime + spec.window * 0.5;
          let g = 0;
          while (live() && slot().elapsed < ideal && g++ < 4000) tick();
          if (live()) s.interactStation(station, index);
          if (order.components[ci].state === 'pending') return false;
        }
        if (order.state !== 'assembling') return false;
        s.openAssembly(order.id);
        if (stopAtAssembly) {
          tick(2);
          self.hud?.update(0.05);
          return true;
        }
        for (const ing of order.assembly) s.addIngredient(ing);
        s.pickDish(order.id);
        s.serveCustomer(order.customerId);
        tick(6);
        self.hud?.update(0.05);
        return true;
      },
      setQuality(q: 'high' | 'low') {
        self.progress.settings.quality = q;
        self.world.setQuality(q);
      },
    };
  }
}

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const ui = document.getElementById('ui') as HTMLElement;
const loading = document.getElementById('loading');

try {
  const game = new LittleBites(canvas, ui);
  const debugApi = game.debugApi();
  const globalWindow = window as unknown as Record<string, unknown>;
  globalWindow.__LB__ = debugApi;
  globalWindow.__LB = debugApi;
  window.setTimeout(() => {
    loading?.classList.add('hide');
    window.setTimeout(() => loading?.remove(), 700);
  }, 350);
} catch (err) {
  console.error(err);
  if (loading) {
    loading.innerHTML = `<div class="loading-pot">🍟</div><p>Oops — the truck would not start.</p><p style="font-size:13px;opacity:.8">${String(err)}</p>`;
  }
}
