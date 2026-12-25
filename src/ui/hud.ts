import type { IngredientId, StationId } from '../core/types';
import { RECIPE_BY_ID, INGREDIENT_LABEL } from '../data/recipes';
import { ARCHETYPE_BY_ID } from '../data/customers';
import { EVENT_BY_ID } from '../data/upgrades';
import type { DaySession, SessionEvent } from '../gameplay/session';
import { STATION_KEY, STATION_LABEL } from '../world/kitchen';
import { icon, ingredientIcon, recipeIcon } from './icons';
import { el } from './ui';

export interface HudCallbacks {
  onStation: (id: StationId, slot: number) => void;
  onTicket: (orderId: string) => void;
  onDish: (orderId: string) => void;
  onIngredient: (ing: IngredientId, panel: HTMLElement) => void;
}

const STATION_ORDER: StationId[] = ['grill', 'fryer', 'drink', 'prep'];

/** The in-game HUD. Built once per day and updated in place. */
export class Hud {
  readonly root = el('div');
  private ordersCol = el('div', 'orders-col');
  private stationCards = new Map<StationId, { root: HTMLElement; hint: HTMLElement; slots: HTMLElement[]; bars: HTMLElement[]; labels: HTMLElement[]; zones: HTMLElement[] }>();
  private tickets = new Map<string, HTMLElement>();
  private dishCards = new Map<string, HTMLElement>();
  private shelf = el('div', 'hud-right');
  private hint = el('div', 'hint-banner');
  private held = el('div', 'held-banner');
  private toasts = el('div');
  private timerChip = el('div', 'hud-chip timer');
  private moneyChip = el('div', 'hud-chip money');
  private repBar: HTMLElement = el('div');
  private repChip = el('div', 'hud-chip');
  private dayChip = el('div', 'hud-chip');
  private lastUpdate = 0;
  private ticketSignature = '';
  private dishSignature = '';
  private unsub: (() => void) | null = null;
  private assemblyEl: HTMLElement | null = null;
  private assemblySignature = '';
  private lastToastAt = 0;

  constructor(private session: DaySession, private cb: HudCallbacks) {
    this.root.id = 'hud';
    this.root.appendChild(this.buildTop());
    const main = el('div', 'hud-main');
    const leftWrap = el('div');
    leftWrap.appendChild(el('div', 'orders-title', 'Orders'));
    leftWrap.appendChild(this.ordersCol);
    leftWrap.style.display = 'flex';
    leftWrap.style.flexDirection = 'column';
    leftWrap.style.gap = '8px';
    leftWrap.style.minHeight = '0';
    leftWrap.style.maxHeight = '100%';
    main.appendChild(leftWrap);
    const center = el('div', 'hud-center');
    center.appendChild(this.hint);
    center.appendChild(this.held);
    main.appendChild(center);
    main.appendChild(this.shelf);
    this.root.appendChild(main);
    this.root.appendChild(this.buildStations());

    this.toasts.id = 'toasts';
    this.root.appendChild(this.toasts);

    this.held.classList.add('hidden');
    this.held.innerHTML = '';
    this.held.addEventListener('click', () => this.session.dropHeld());

    this.unsub = this.subscribe();
  }

  private subscribe(): () => void {
    const handler = (e: SessionEvent) => this.onEvent(e);
    this.session.on(handler);
    return () => undefined;
  }

  private onEvent(e: SessionEvent): void {
    if (e.type === 'toast' && e.text) {
      const now = performance.now();
      if (now - this.lastToastAt < 900) this.toasts.lastElementChild?.remove();
      this.lastToastAt = now;
      const node = el('div', `toast ${e.kind ?? 'info'}`, e.text);
      this.toasts.appendChild(node);
      window.setTimeout(() => node.remove(), 3200);
      while (this.toasts.children.length > 2) this.toasts.firstChild?.remove();
    } else if (e.type === 'float' && e.text) {
      const node = el('div', `floater ${e.kind === 'bad' ? 'bad' : ''}`, e.text);
      node.style.left = `${e.x ?? 0}px`;
      node.style.top = `${e.y ?? 0}px`;
      this.root.appendChild(node);
      window.setTimeout(() => node.remove(), 1400);
    } else if (e.type === 'assemblyChanged') {
      this.renderAssembly();
    } else if (e.type === 'shake') {
      this.shakeAssembly();
    }
  }

  private buildTop(): HTMLElement {
    const top = el('div', 'hud-top');
    this.dayChip.innerHTML = `<div class="hud-day"><span class="label">Day ${this.session.day.day}</span><span>${this.session.location.name}</span></div>`;
    const left = el('div');
    left.style.display = 'flex';
    left.style.gap = '8px';
    left.appendChild(this.dayChip);

    const mid = el('div');
    mid.style.display = 'flex';
    mid.style.gap = '8px';
    mid.style.alignItems = 'center';
    this.timerChip.innerHTML = `${icon('clock')}<span class="big" data-testid="timer">0:00</span>`;
    this.timerChip.querySelector('svg')?.setAttribute('width', '20');
    this.timerChip.querySelector('svg')?.setAttribute('height', '20');
    mid.appendChild(this.timerChip);

    const events = (this.session.day.events ?? []).map((id) => EVENT_BY_ID[id]).filter(Boolean);
    for (const ev of events) {
      const badge = el('div', 'event-badge', `${icon(ev.icon)} ${ev.name}`);
      badge.querySelector('svg')?.setAttribute('width', '16');
      badge.querySelector('svg')?.setAttribute('height', '16');
      badge.title = ev.desc;
      mid.appendChild(badge);
    }

    const right = el('div');
    right.style.display = 'flex';
    right.style.gap = '8px';
    right.style.alignItems = 'center';
    this.moneyChip.innerHTML = `${icon('coin')}<span class="big" data-testid="money">0</span>`;
    this.moneyChip.querySelector('svg')?.setAttribute('width', '20');
    this.moneyChip.querySelector('svg')?.setAttribute('height', '20');
    this.repChip.innerHTML = `${icon('heart')}<div class="rep-bar">${this.repBar.outerHTML}</div>`;
    this.repChip.querySelector('svg')?.setAttribute('width', '18');
    this.repChip.querySelector('svg')?.setAttribute('height', '18');
    this.repChip.title = 'Reputation';
    this.repBar = this.repChip.querySelector('.rep-bar > div') as HTMLElement;
    const pause = el('button', 'btn btn-ghost btn-small', `${icon('pause')}<span>Pause</span>`) as HTMLButtonElement;
    pause.dataset.testid = 'pause';
    pause.querySelector('svg')?.setAttribute('width', '16');
    pause.querySelector('svg')?.setAttribute('height', '16');
    pause.addEventListener('click', () => window.dispatchEvent(new CustomEvent('lb-pause')));
    right.appendChild(this.moneyChip);
    right.appendChild(this.repChip);
    right.appendChild(pause);

    top.appendChild(left);
    top.appendChild(mid);
    top.appendChild(right);
    return top;
  }

  private buildStations(): HTMLElement {
    const bottom = el('div', 'hud-bottom');
    for (const id of STATION_ORDER) {
      const card = el('div', 'station');
      card.dataset.station = id;
      const head = el('div', 'station-head');
      head.innerHTML = `<span class="key">${STATION_KEY[id]}</span><span>${STATION_LABEL[id]}</span>`;
      const hint = el('span', 'station-hint');
      head.appendChild(hint);
      card.appendChild(head);
      const slots: HTMLElement[] = [];
      const bars: HTMLElement[] = [];
      const labels: HTMLElement[] = [];
      const zones: HTMLElement[] = [];
      const count = this.session.slotCount(id);
      for (let i = 0; i < count; i++) {
        const slot = el('div', 'slot empty');
        slot.dataset.testid = `slot-${id}-${i}`;
        const zone = el('div', 'slot-zone');
        const bar = el('div', 'slot-bar');
        const label = el('div', 'slot-label');
        slot.appendChild(zone);
        slot.appendChild(bar);
        slot.appendChild(label);
        slot.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.cb.onStation(id, i);
        });
        card.appendChild(slot);
        slots.push(slot);
        bars.push(bar);
        labels.push(label);
        zones.push(zone);
      }
      bottom.appendChild(card);
      this.stationCards.set(id, { root: card, hint, slots, bars, labels, zones });
    }
    return bottom;
  }

  update(dt: number): void {
    const now = performance.now();
    if (now - this.lastUpdate < 55) return;
    this.lastUpdate = now;
    const s = this.session;

    const mm = Math.floor(Math.max(0, s.timeLeft) / 60);
    const ss = Math.floor(Math.max(0, s.timeLeft) % 60);
    const timerEl = this.timerChip.querySelector('[data-testid="timer"]');
    if (timerEl) timerEl.textContent = `${mm}:${ss.toString().padStart(2, '0')}`;
    this.timerChip.classList.toggle('warning', s.timeLeft <= 15 && s.phase === 'service');
    const moneyEl = this.moneyChip.querySelector('[data-testid="money"]');
    if (moneyEl) moneyEl.textContent = `${Math.round(s.money)}`;
    this.repBar.style.width = `${Math.round(s.reputation)}%`;
    const dayLabel = this.dayChip.querySelector('.hud-day .label');
    if (dayLabel) dayLabel.textContent = s.phase === 'closing' ? 'Last call' : `Day ${s.day.day}`;

    this.renderTickets();
    this.renderStations();
    this.renderShelf();
    this.renderHint();
    this.renderAssembly();
    void dt;
  }

  private renderTickets(): void {
    const s = this.session;
    const active = s.orders.filter((o) => o.state !== 'served' && o.state !== 'lost');
    const signature = active.map((o) => `${o.id}:${o.state}:${o.components.map((c) => c.state).join('')}`).join('|');
    if (signature !== this.ticketSignature) {
      this.ticketSignature = signature;
      const existing = new Set(active.map((o) => o.id));
      for (const [id, node] of this.tickets) {
        if (!existing.has(id)) {
          node.remove();
          this.tickets.delete(id);
        }
      }
      active.forEach((order, index) => {
        let node = this.tickets.get(order.id);
        if (!node) {
          node = el('div', 'ticket');
          node.dataset.testid = `ticket-${order.id}`;
          node.addEventListener('click', () => this.cb.onTicket(order.id));
          this.tickets.set(order.id, node);
        }
        if (this.ordersCol.children[index] !== node) {
          this.ordersCol.insertBefore(node, this.ordersCol.children[index] ?? null);
        }
        const recipe = RECIPE_BY_ID[order.recipeId];
        const customer = s.customerOf(order);
        const archetype = customer ? ARCHETYPE_BY_ID[customer.archetypeId] : null;
        const comps = order.components
          .map((c) => {
            const cls = c.state === 'done' ? 'done' : c.state === 'cooking' ? 'cooking' : '';
            const mark = c.state === 'done' ? '✓' : c.state === 'cooking' ? '•••' : '';
            return `<span class="step-dot ${cls}">${c.spec.label} ${mark}</span>`;
          })
          .join('');
        const builtDots = order.assembly
          .map((ing, i) => `<span class="step-dot ${i < order.built.length ? 'done' : ''}">${INGREDIENT_LABEL[ing] ?? ing}</span>`)
          .join('');
        node.innerHTML = `
          <div class="ticket-icon">${recipeIcon(order.recipeId)}</div>
          <div style="min-width:0">
            <div class="ticket-name">${customer?.name ?? 'Guest'}${customer?.critic ? '<span class="ticket-critic">CRITIC</span>' : ''}</div>
            <div class="ticket-recipe">${recipe.name} · ${archetype?.species ?? ''}</div>
            <div class="ticket-steps">${comps}</div>
            ${order.state === 'assembling' || order.state === 'ready' ? `<div class="ticket-steps">${builtDots}</div>` : ''}
            <div class="patience"><div></div></div>
          </div>`;
      });
    }
    for (const order of active) {
      const node = this.tickets.get(order.id);
      if (!node) continue;
      const customer = s.customerOf(order);
      const ratio = customer ? Math.max(0, customer.patience / customer.patienceMax) : 1;
      const bar = node.querySelector('.patience > div') as HTMLElement | null;
      if (bar) {
        bar.style.width = `${ratio * 100}%`;
        bar.style.background =
          ratio > 0.55 ? 'linear-gradient(90deg,#7fdcb4,#4fc48f)' : ratio > 0.28 ? 'linear-gradient(90deg,#ffd166,#ffb703)' : 'linear-gradient(90deg,#ff8fa3,#e85c7a)';
      }
      node.classList.toggle('urgent', ratio < 0.3);
      node.classList.toggle('ready', order.state === 'ready');
      node.classList.toggle('assembling', order.state === 'assembling');
      node.classList.toggle('selected', s.selectedOrderId === order.id);
    }
  }

  private renderStations(): void {
    const s = this.session;
    for (const id of STATION_ORDER) {
      const card = this.stationCards.get(id);
      if (!card) continue;
      card.hint.textContent = s.stationHint(id);
      const slots = s.stations[id];
      const hasReady = slots.some((slot) => slot.status === 'ready' || slot.status === 'ruined');
      card.root.classList.toggle('attention', hasReady || (id === 'prep' && s.orders.some((o) => o.state === 'assembling')));
      slots.forEach((slot, i) => {
        const node = card.slots[i];
        if (!node) return;
        node.classList.toggle('empty', slot.status === 'empty');
        node.classList.toggle('ready', slot.status === 'ready');
        node.classList.toggle('ruined', slot.status === 'ruined');
        const label = card.labels[i];
        const bar = card.bars[i];
        const zone = card.zones[i];
        if (slot.status === 'empty') {
          label.innerHTML = `<span>${id === 'prep' ? 'Build here' : 'Empty'}</span><span class="state">${id === 'prep' ? '' : 'click to cook'}</span>`;
          bar.style.width = '0%';
          zone.style.display = 'none';
          return;
        }
        if (id === 'prep') {
          label.innerHTML = `<span>Dish ready</span><span class="state">serve it</span>`;
          bar.style.width = '100%';
          zone.style.display = 'none';
          return;
        }
        const spec = slot.spec;
        if (!spec) return;
        const total = spec.cookTime + spec.window + spec.burnTime;
        const k = Math.min(1, slot.elapsed / total);
        bar.style.width = `${k * 100}%`;
        zone.style.display = 'block';
        zone.style.left = `${(spec.cookTime / total) * 100}%`;
        zone.style.width = `${(spec.window / total) * 100}%`;
        const state =
          slot.status === 'ruined'
            ? 'burnt!'
            : slot.elapsed < spec.cookTime
              ? spec.flip && !slot.flipped
                ? 'flip?'
                : 'cooking'
              : slot.status === 'ready'
                ? slot.elapsed <= spec.cookTime + spec.window
                  ? 'take it!'
                  : 'overcooking'
                : 'cooking';
        label.innerHTML = `<span>${slot.label}</span><span class="state">${state}</span>`;
      });
    }
  }

  private renderShelf(): void {
    const s = this.session;
    const ready = s.orders.filter((o) => o.state === 'ready');
    const signature = ready.map((o) => o.id).join('|') + `#${s.heldOrderId ?? ''}`;
    if (signature === this.dishSignature) return;
    this.dishSignature = signature;
    this.shelf.innerHTML = `<div class="shelf-title">Ready to serve</div>`;
    if (!ready.length) {
      this.shelf.appendChild(el('div', 'empty-note', 'Nothing plated yet'));
    }
    for (const order of ready) {
      const recipe = RECIPE_BY_ID[order.recipeId];
      const customer = s.customerOf(order);
      const card = el('div', `dish-card ${s.heldOrderId === order.id ? 'held' : ''}`);
      card.dataset.testid = `dish-${order.id}`;
      const quality = s.orderQuality(order);
      card.innerHTML = `${recipeIcon(order.recipeId)}<div><div class="name">${recipe.name}</div><div class="q">${customer?.name ?? ''} · ${Math.round(quality * 100)}%</div></div>`;
      card.addEventListener('click', () => this.cb.onDish(order.id));
      this.shelf.appendChild(card);
      this.dishCards.set(order.id, card);
    }
  }

  private renderHint(): void {
    const s = this.session;
    if (s.heldOrderId) {
      const order = s.getOrder(s.heldOrderId);
      const recipe = order ? RECIPE_BY_ID[order.recipeId] : null;
      this.held.classList.remove('hidden');
      this.held.innerHTML = `${recipe ? recipeIcon(order!.recipeId) : ''}<span>Carrying ${recipe?.name ?? 'dish'} — click the customer</span>`;
      this.hint.textContent = 'Click the customer who ordered it';
      return;
    }
    this.held.classList.add('hidden');
    let text = '';
    if (s.orders.some((o) => o.state === 'assembling')) text = 'Cooked! Press 4 to build the dish at the Prep board';
    else if (s.orders.some((o) => o.state === 'ready')) text = 'Pick up the finished dish, then serve it';
    else if (s.customers.some((c) => c.state === 'waiting')) text = 'Click a station (1-4) to start cooking';
    else if (s.phase === 'closing') text = 'Last call — serving whoever is left';
    else text = 'Waiting for the next customer...';
    if (this.hint.textContent !== text) this.hint.textContent = text;
    this.hint.style.opacity = '1';
  }

  private renderAssembly(): void {
    const s = this.session;
    const sig = s.assembly ? `${s.assembly.orderId}:${s.getOrder(s.assembly.orderId)?.built.length}` : '';
    if (sig === this.assemblySignature) return;
    this.assemblySignature = sig;
    this.assemblyEl?.remove();
    this.assemblyEl = null;
    if (!s.assembly) return;
    const order = s.getOrder(s.assembly.orderId);
    if (!order) return;
    const recipe = RECIPE_BY_ID[order.recipeId];
    const panel = el('div', 'assembly-panel');
    panel.dataset.testid = 'assembly-panel';
    const head = el('div', 'assembly-head');
    head.innerHTML = `<h3>Build the ${recipe.name}</h3>`;
    const close = el('button', 'btn btn-ghost btn-small', 'Close') as HTMLButtonElement;
    close.addEventListener('click', () => {
      s.assembly = null;
      this.assemblySignature = '';
      this.renderAssembly();
    });
    head.appendChild(close);
    panel.appendChild(head);
    const seq = el('div', 'assembly-seq');
    order.assembly.forEach((ing, i) => {
      const cls = i < order.built.length ? 'done' : i === order.built.length ? 'next' : '';
      seq.innerHTML += `<span class="seq-item ${cls}">${ingredientIcon(ing)}${INGREDIENT_LABEL[ing] ?? ing}</span>`;
    });
    panel.appendChild(seq);
    const chips = el('div', 'chips');
    for (const ing of s.assembly.chips) {
      const chip = el('button', 'chip') as HTMLButtonElement;
      chip.dataset.testid = `ingredient-${ing}`;
      chip.innerHTML = `${ingredientIcon(ing)}<span>${INGREDIENT_LABEL[ing] ?? ing}</span>`;
      chip.addEventListener('click', () => this.cb.onIngredient(ing as IngredientId, panel));
      chips.appendChild(chip);
    }
    panel.appendChild(chips);
    this.root.appendChild(panel);
    this.assemblyEl = panel;
  }

  shakeAssembly(): void {
    if (!this.assemblyEl) return;
    this.assemblyEl.classList.remove('shake');
    void this.assemblyEl.offsetWidth;
    this.assemblyEl.classList.add('shake');
  }

  destroy(): void {
    this.unsub?.();
    this.root.remove();
  }
}

export type { IngredientId };
