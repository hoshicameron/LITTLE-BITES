import type {
  CosmeticDef,
  DayDef,
  DayResult,
  LocationDef,
  Progress,
  UpgradeId,
} from '../core/types';
import { RECIPES, RECIPE_BY_ID } from '../data/recipes';
import { LOCATIONS, TRUCK_TIERS } from '../data/locations';
import { COSMETICS, UPGRADES, EVENT_BY_ID } from '../data/upgrades';
import { ARCHETYPES } from '../data/customers';
import { ACHIEVEMENTS } from '../data/achievements';
import { deriveStats } from '../core/progress';
import { avatar, icon, recipeIcon } from './icons';
import { clear, el, money, pct } from './ui';

export interface UiCallbacks {
  newGame: () => void;
  continueGame: () => void;
  startDay: () => void;
  selectLocation: (id: string) => void;
  previewLocation: (id: string) => void;
  buyUpgrade: (id: UpgradeId) => void;
  unlockRecipe: (id: string) => void;
  buyTruck: () => void;
  buyCosmetic: (id: CosmeticDef['id']) => void;
  applyCosmetic: (id: CosmeticDef['id']) => void;
  nextDay: () => void;
  quitToHub: () => void;
  resume: () => void;
  restartDay: () => void;
  openSettings: () => void;
  closeModal: () => void;
  saveSettings: (settings: Progress['settings']) => void;
  continueFreePlay: () => void;
  backToTitle: () => void;
  openAchievements: () => void;
}

export interface HubData {
  progress: Progress;
  day: DayDef;
  location: LocationDef;
  freePlay: boolean;
}

const TAB_NAMES = ['Map', 'Menu', 'Upgrades', 'Truck', 'Records'] as const;
type Tab = (typeof TAB_NAMES)[number];

/** Owns every full-screen menu: title, hub, day intro, results, ending, modals. */
export class Screens {
  private layer = el('div');
  private tab: Tab = 'Map';
  private hubData: HubData | null = null;
  private settingsDraft: Progress['settings'] | null = null;

  constructor(private cb: UiCallbacks) {
    this.layer.style.position = 'absolute';
    this.layer.style.inset = '0';
    this.layer.style.pointerEvents = 'none';
  }

  mount(container: HTMLElement): void {
    container.appendChild(this.layer);
  }

  clearAll(): void {
    clear(this.layer);
  }

  private addScreen(node: HTMLElement): void {
    this.layer.appendChild(node);
  }

  // -------------------------------------------------------------- title

  showTitle(hasSave: boolean): void {
    this.clearAll();
    const screen = el('div', 'screen title-screen');
    const logo = el('div', 'logo');
    logo.innerHTML = `<h1>LITTLE BITES</h1><div class="sub">a tiny food truck story</div>`;
    screen.appendChild(logo);

    const actions = el('div', 'title-actions');
    if (hasSave) {
      const cont = el('button', 'btn btn-primary', `${icon('play')} Continue`);
      cont.dataset.testid = 'title-continue';
      cont.addEventListener('click', () => this.cb.continueGame());
      actions.appendChild(cont);
    }
    const newGame = el('button', `btn ${hasSave ? '' : 'btn-primary'}`, `${icon('truck')} ${hasSave ? 'New Game' : 'Start Cooking'}`);
    newGame.dataset.testid = 'title-new';
    newGame.addEventListener('click', () => this.cb.newGame());
    actions.appendChild(newGame);
    const how = el('button', 'btn btn-ghost', `${icon('menu')} How to Play`);
    how.dataset.testid = 'title-how';
    how.addEventListener('click', () => this.showHowToPlay());
    actions.appendChild(how);
    screen.appendChild(actions);

    const foot = el('div', 'title-foot', 'Click stations to cook · Build orders · Serve the right customer · Grow your truck');
    screen.appendChild(foot);
    this.addScreen(screen);
  }

  showHowToPlay(): void {
    const backdrop = el('div', 'modal-backdrop');
    backdrop.dataset.testid = 'how-to-modal';
    backdrop.dataset.dismiss = 'escape';
    const modal = el('div', 'modal');
    modal.innerHTML = `
      <h2>How to Play</h2>
      <div class="modal-sub">Everything you need to run the cutest truck in town.</div>
      <div class="tutorial-card">
        <b>1 · Take the order</b>
        <ul><li>Customers arrive and order from your menu. Their patience ring drains while you cook.</li>
        <li>Tickets on the left show what each customer wants and what is left to do.</li></ul>
      </div>
      <div class="tutorial-card">
        <b>2 · Cook</b>
        <ul><li>Click a station (or press 1-4) to put food on. Click again when the bar is in the green zone.</li>
        <li>Patties and waffles need a flip: click while cooking, before the green zone.</li>
        <li>Leave food too long and it burns. Binned food has to be cooked again.</li></ul>
      </div>
      <div class="tutorial-card">
        <b>3 · Build & serve</b>
        <ul><li>When everything is cooked, press 4 to build the dish. Click ingredients in the order shown.</li>
        <li>Click the finished dish, then click the customer who ordered it.</li>
        <li>Speed, cooking quality and accuracy all decide your stars, pay and tips.</li></ul>
      </div>
      <div class="tutorial-card">
        <b>4 · Grow</b>
        <ul><li>Spend coins on upgrades, recipes, truck tiers and decorations between days.</li>
        <li>Fifteen days, four locations, and a very important food critic.</li></ul>
      </div>
      <div class="modal-actions"><button class="btn btn-primary" data-testid="close-how">Got it!</button></div>`;
    modal.querySelector('[data-testid="close-how"]')?.addEventListener('click', () => backdrop.remove());
    backdrop.appendChild(modal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });
    this.addScreen(backdrop);
  }

  // -------------------------------------------------------------- hub

  showHub(data: HubData): void {
    this.hubData = data;
    this.clearAll();
    const p = data.progress;
    const screen = el('div', 'screen dim');
    const hub = el('div', 'hub panel');

    // sidebar
    const side = el('div', 'hub-side');
    const logo = el('div');
    logo.innerHTML = `<div style="font-family:var(--font-head);font-size:30px;line-height:1;color:var(--coral-dark)">LITTLE<br/>BITES</div>`;
    side.appendChild(logo);

    const dayCard = el('div', 'hub-day-card');
    const events = (data.day.events ?? []).map((id) => EVENT_BY_ID[id]).filter(Boolean);
    dayCard.innerHTML = `
      <div class="where">${data.location.name}</div>
      <h3>${data.freePlay ? 'Free Play' : `Day ${data.day.day}`} · ${data.day.title}</h3>
      <p>${data.day.blurb}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
        ${events.map((e) => `<span class="event-badge">${icon(e.icon)}${e.name}</span>`).join('')}
      </div>
      <div class="goal-list">
        ${this.goalRow('Earn', data.day.goal.money ? `${data.day.goal.money} coins` : null, false)}
        ${this.goalRow('Serve', data.day.goal.served ? `${data.day.goal.served} customers` : null, false)}
        ${this.goalRow('Satisfaction', data.day.goal.satisfaction ? pct(data.day.goal.satisfaction) : null, false)}
        <div class="goal-item" style="color:#8a6100"><span class="tick">★</span><span>Goal bonus ${data.day.reward} coins</span></div>
      </div>`;
    dayCard.querySelectorAll('svg').forEach((svg) => {
      svg.setAttribute('width', '14');
      svg.setAttribute('height', '14');
    });
    side.appendChild(dayCard);

    const stats = el('div', 'hub-stats');
    stats.innerHTML = `<span class="pill money">${icon('coin')} ${money(p.money)}</span><span class="pill berry">${icon('heart')} ${Math.round(p.reputation)}</span><span class="pill sky">${icon('people')} ${p.stats.served}</span>`;
    side.appendChild(stats);

    const start = el('button', 'btn btn-primary btn-wide', `${icon('play')} Open for Business`);
    start.dataset.testid = 'start-day';
    start.style.fontSize = '19px';
    start.style.padding = '16px';
    start.addEventListener('click', () => this.cb.startDay());
    const startWrap = el('div', 'hub-start');
    startWrap.appendChild(start);

    const row = el('div', 'hub-mini-row');
    const settingsBtn = el('button', 'btn btn-ghost', `${icon('gear')}<span>Audio</span>`);
    settingsBtn.dataset.testid = 'hub-settings';
    settingsBtn.title = 'Settings';
    settingsBtn.addEventListener('click', () => this.cb.openSettings());
    const achBtn = el('button', 'btn btn-ghost', `${icon('crown')}<span>Awards</span>`);
    achBtn.dataset.testid = 'hub-achievements';
    achBtn.title = 'Awards';
    achBtn.addEventListener('click', () => this.cb.openAchievements());
    const howBtn = el('button', 'btn btn-ghost', `${icon('menu')}<span>Help</span>`);
    howBtn.dataset.testid = 'hub-help';
    howBtn.addEventListener('click', () => this.showHowToPlay());
    const titleBtn = el('button', 'btn btn-ghost', `<span>Save</span>`);
    titleBtn.dataset.testid = 'hub-quit';
    titleBtn.title = 'Save and quit to the title screen';
    titleBtn.addEventListener('click', () => this.cb.backToTitle());
    row.appendChild(settingsBtn);
    row.appendChild(achBtn);
    row.appendChild(howBtn);
    row.appendChild(titleBtn);
    startWrap.appendChild(row);
    side.appendChild(startWrap);
    hub.appendChild(side);

    // main
    const main = el('div', 'hub-main');
    const head = el('div', 'hub-head');
    const headInfo = el('div');
    headInfo.innerHTML = `<h2>${data.freePlay ? 'Free Play' : `Day ${data.day.day}`}</h2><div style="font-size:12.5px;color:var(--ink-soft);font-weight:700">${data.location.name} · ${data.location.blurb}</div>`;
    head.appendChild(headInfo);
    const tierInfo = el('div', 'pill mint', `${icon('truck')} ${TRUCK_TIERS[p.truckTier - 1].name}`);
    head.appendChild(tierInfo);
    main.appendChild(head);

    const tabs = el('div', 'hub-tabs');
    for (const name of TAB_NAMES) {
      const t = el('button', `tab ${this.tab === name ? 'active' : ''}`, name);
      t.dataset.testid = `tab-${name.toLowerCase()}`;
      t.addEventListener('click', () => {
        this.tab = name;
        this.showHub(data);
      });
      tabs.appendChild(t);
    }
    main.appendChild(tabs);

    const body = el('div', 'hub-body');
    if (this.tab === 'Map') this.renderMap(body, data);
    else if (this.tab === 'Menu') this.renderMenu(body, data);
    else if (this.tab === 'Upgrades') this.renderUpgrades(body, data);
    else if (this.tab === 'Truck') this.renderTruck(body, data);
    else this.renderRecords(body, data);
    main.appendChild(body);
    hub.appendChild(main);
    screen.appendChild(hub);
    this.addScreen(screen);
  }

  private goalRow(label: string, value: string | null, met: boolean): string {
    if (!value) return '';
    return `<div class="goal-item ${met ? 'met' : ''}"><span class="tick">${met ? '✓' : '•'}</span><span>${label} ${value}</span></div>`;
  }

  private renderMap(body: HTMLElement, data: HubData): void {
    const p = data.progress;
    const grid = el('div', 'map-grid');
    for (const loc of LOCATIONS) {
      const unlocked = p.day >= loc.unlockDay;
      const current = data.day.location === loc.id;
      const card = el('div', `location-card ${current ? 'current' : ''} ${unlocked ? '' : 'locked'}`);
      card.dataset.testid = `location-${loc.id}`;
      const [a, b] = loc.palette.sky;
      card.style.background = `linear-gradient(160deg, #${a.toString(16).padStart(6, '0')}, #${b.toString(16).padStart(6, '0')})`;
      card.style.color = loc.id === 'mountain' ? '#fff6e9' : '#3a2b45';
      card.innerHTML = `
        <div class="pill ${unlocked ? 'mint' : ''}" style="align-self:flex-start">${unlocked ? (current ? 'Current spot' : 'Unlocked') : `${icon('lock')} Day ${loc.unlockDay}`}</div>
        <h4>${loc.name}</h4>
        <p>${loc.blurb}</p>
        <p style="opacity:.8">Prices x${loc.priceMult.toFixed(2)} · Crowd x${loc.crowdMult.toFixed(2)}</p>`;
      card.querySelectorAll('svg').forEach((svg) => {
        svg.setAttribute('width', '13');
        svg.setAttribute('height', '13');
      });
      card.addEventListener('click', () => {
        if (!unlocked) return;
        if (data.freePlay) this.cb.selectLocation(loc.id);
        else this.cb.previewLocation(loc.id);
      });
      grid.appendChild(card);
    }
    body.appendChild(grid);

    const info = el('div', 'card');
    info.style.marginTop = '12px';
    info.innerHTML = `
      <div class="card-title">${icon('people')} The regulars</div>
      <div class="card-desc">Different customers want different things. Regulars who get their favourite dish tip extra.</div>
      <div class="grid-cards" style="margin-top:6px">
        ${ARCHETYPES.filter((a) => a.minDay <= p.day)
          .map(
            (a) => `<div class="card" style="padding:9px">
              <div class="card-row"><span class="avatar-chip">${avatar(a)}</span>
              <div><div class="card-title" style="font-size:14px">${a.name} <span style="font-weight:600;color:var(--ink-soft);font-size:11px">${a.species}</span></div>
              <div class="card-desc" style="font-size:11.5px">${a.trait}${a.favorite ? ` · loves ${RECIPE_BY_ID[a.favorite]?.name ?? a.favorite}` : ''}</div></div></div>
            </div>`,
          )
          .join('')}
      </div>`;
    body.appendChild(info);
  }

  private renderMenu(body: HTMLElement, data: HubData): void {
    const p = data.progress;
    const grid = el('div', 'grid-cards');
    for (const recipe of RECIPES) {
      const owned = p.unlockedRecipes.includes(recipe.id);
      const dayOk = !recipe.unlock.day || p.day >= recipe.unlock.day;
      const affordable = p.money >= (recipe.unlock.money ?? 0);
      const card = el('div', `card ${owned ? '' : 'locked'}`);
      card.dataset.testid = `recipe-card-${recipe.id}`;
      card.innerHTML = `
        <div class="card-row">
          <span style="width:44px;height:44px;border-radius:12px;background:#fff0d8;display:flex;align-items:center;justify-content:center">${recipeIcon(recipe.id)}</span>
          <div><div class="card-title">${recipe.name}</div>
          <div class="card-desc">${recipe.blurb}</div></div>
        </div>
        <div class="card-row" style="gap:6px;flex-wrap:wrap">
          <span class="pill money">${icon('coin')} ${recipe.price}</span>
          <span class="pill">cost ${recipe.cost}</span>
          <span class="pill sky">${recipe.components.length} station${recipe.components.length > 1 ? 's' : ''}</span>
        </div>`;
      const action = el('button', 'btn btn-small btn-wide');
      if (owned) {
        action.textContent = 'On the menu';
        action.disabled = true;
      } else if (!dayOk) {
        action.textContent = `Opens day ${recipe.unlock.day}`;
        action.disabled = true;
      } else {
        action.innerHTML = `${icon('coin')} Add for ${recipe.unlock.money ?? 0}`;
        action.disabled = !affordable;
        action.dataset.testid = `buy-recipe-${recipe.id}`;
        action.addEventListener('click', () => this.cb.unlockRecipe(recipe.id));
      }
      action.querySelectorAll('svg').forEach((svg) => {
        svg.setAttribute('width', '14');
        svg.setAttribute('height', '14');
      });
      card.appendChild(action);
      grid.appendChild(card);
    }
    body.appendChild(grid);
  }

  private renderUpgrades(body: HTMLElement, data: HubData): void {
    const p = data.progress;
    const stats = deriveStats(p);
    const grid = el('div', 'grid-cards');
    for (const up of UPGRADES) {
      const level = p.upgrades[up.id] ?? 0;
      const max = up.levels.length;
      const card = el('div', 'card');
      card.dataset.testid = `upgrade-card-${up.id}`;
      const next = level < max ? up.levels[level] : null;
      card.innerHTML = `
        <div class="card-row">
          <span style="width:40px;height:40px;border-radius:12px;background:#e8f7ef;display:flex;align-items:center;justify-content:center">${icon(up.icon)}</span>
          <div><div class="card-title">${up.name}</div><div class="card-desc">${up.desc}</div></div>
        </div>
        <div class="pips">${Array.from({ length: max }, (_, i) => `<span class="pip ${i < level ? 'on' : ''}"></span>`).join('')}</div>
        <div class="card-desc">${next ? next.desc : 'Fully upgraded — the best in town.'}</div>`;
      if (next) {
        const b = el('button', 'btn btn-small btn-wide btn-mint', `${icon('coin')} ${next.cost}`);
        b.dataset.testid = `buy-upgrade-${up.id}`;
        b.disabled = p.money < next.cost;
        b.addEventListener('click', () => this.cb.buyUpgrade(up.id));
        b.querySelectorAll('svg').forEach((svg) => {
          svg.setAttribute('width', '14');
          svg.setAttribute('height', '14');
        });
        card.appendChild(b);
      }
      grid.appendChild(card);
    }
    const summary = el('div', 'card');
    summary.style.marginTop = '12px';
    summary.innerHTML = `<div class="card-title">Today's kitchen</div>
      <div class="card-row" style="flex-wrap:wrap;gap:6px;margin-top:6px">
        <span class="pill">Grill ${stats.grillSlots} slots</span>
        <span class="pill">Fryer ${stats.fryerSlots}</span>
        <span class="pill">Drinks ${stats.drinkSlots}</span>
        <span class="pill">Prep ${stats.prepSlots}</span>
        <span class="pill mint">Patience +${Math.round((stats.patienceMult - 1) * 100)}%</span>
        <span class="pill mint">Tips +${Math.round((stats.tipMult - 1) * 100)}%</span>
      </div>`;
    body.appendChild(grid);
    body.appendChild(summary);
  }

  private renderTruck(body: HTMLElement, data: HubData): void {
    const p = data.progress;
    const tierCard = el('div', 'card');
    tierCard.dataset.testid = 'truck-tier';
    const current = TRUCK_TIERS[p.truckTier - 1];
    const next = TRUCK_TIERS[p.truckTier];
    tierCard.innerHTML = `
      <div class="card-row">
        <span style="width:48px;height:48px;border-radius:14px;background:#fff0d8;display:flex;align-items:center;justify-content:center">${icon('truck')}</span>
        <div><div class="card-title">${current.name}</div><div class="card-desc">${current.blurb}</div></div>
      </div>
      ${next ? `<div class="card-desc">Next: <b>${next.name}</b> — ${next.blurb}</div>` : '<div class="card-desc">This is the top tier. Look at you!</div>'}`;
    if (next) {
      const b = el('button', 'btn btn-small btn-wide btn-mint', `${icon('coin')} Upgrade — ${next.cost}`);
      b.dataset.testid = 'buy-tier';
      b.disabled = p.money < next.cost;
      b.addEventListener('click', () => this.cb.buyTruck());
      b.querySelectorAll('svg').forEach((svg) => {
        svg.setAttribute('width', '14');
        svg.setAttribute('height', '14');
      });
      tierCard.appendChild(b);
    }
    body.appendChild(tierCard);

    const groups: { key: CosmeticDef['group']; title: string }[] = [
      { key: 'paint', title: 'Paint' },
      { key: 'awning', title: 'Awning' },
      { key: 'sign', title: 'Sign' },
      { key: 'lights', title: 'Lights' },
      { key: 'deco', title: 'Decorations' },
    ];
    for (const group of groups) {
      const title = el('div', 'card-title');
      title.style.margin = '14px 0 8px';
      title.textContent = group.title;
      body.appendChild(title);
      const grid = el('div', 'grid-cards');
      for (const cos of COSMETICS.filter((c) => c.group === group.key)) {
        const owned = p.cosmetics.includes(cos.id) || cos.cost === 0;
        const active = p.activeCosmetics[cos.group] === cos.id;
        const dayOk = p.day >= cos.unlockDay;
        const card = el('div', `card ${owned ? '' : 'locked'}`);
        card.dataset.testid = `cosmetic-${cos.id}`;
        card.innerHTML = `<div class="card-title" style="font-size:15px">${cos.name}</div>
          <div class="card-desc">${active ? 'Applied' : owned ? 'Owned' : dayOk ? `Unlock for ${cos.cost}` : `Day ${cos.unlockDay}`}</div>`;
        const b = el('button', 'btn btn-small btn-wide');
        if (active) {
          b.textContent = 'Applied';
          b.disabled = true;
        } else if (owned) {
          b.textContent = 'Apply';
          b.dataset.testid = `apply-cosmetic-${cos.id}`;
          b.addEventListener('click', () => this.cb.applyCosmetic(cos.id));
        } else {
          b.innerHTML = `${icon('coin')} ${cos.cost}`;
          b.disabled = !dayOk || p.money < cos.cost;
          b.dataset.testid = `buy-cosmetic-${cos.id}`;
          b.addEventListener('click', () => this.cb.buyCosmetic(cos.id));
        }
        b.querySelectorAll('svg').forEach((svg) => {
          svg.setAttribute('width', '14');
          svg.setAttribute('height', '14');
        });
        card.appendChild(b);
        grid.appendChild(card);
      }
      body.appendChild(grid);
    }
  }

  private renderRecords(body: HTMLElement, data: HubData): void {
    const p = data.progress;
    const grid = el('div', 'results-grid');
    const items: [string, string][] = [
      ['Customers served', `${p.stats.served}`],
      ['Customers lost', `${p.stats.lost}`],
      ['Coins earned', money(p.stats.earned)],
      ['Tips earned', money(p.stats.tips)],
      ['Perfect cooks', `${p.stats.perfect}`],
      ['Burnt food', `${p.stats.burnt}`],
      ['Days worked', `${p.stats.daysCompleted}`],
      ['Reputation', `${Math.round(p.reputation)}`],
    ];
    grid.innerHTML = items
      .map(([label, value]) => `<div class="result-stat"><span>${label}</span><span class="value">${value}</span></div>`)
      .join('');
    body.appendChild(grid);

    const title = el('div', 'card-title');
    title.style.margin = '10px 0 8px';
    title.textContent = `Awards (${p.achievements.length}/${ACHIEVEMENTS.length})`;
    body.appendChild(title);
    const ach = el('div', 'ach-grid');
    for (const a of ACHIEVEMENTS) {
      const got = p.achievements.includes(a.id);
      const card = el('div', `ach ${got ? '' : 'locked'}`);
      card.innerHTML = `${icon(a.icon)}<div><div class="name">${a.name}</div><div class="desc">${a.desc}</div></div>`;
      ach.appendChild(card);
    }
    body.appendChild(ach);
  }

  // -------------------------------------------------------------- day flow

  showDayIntro(data: HubData, onStart: () => void): void {
    this.clearAll();
    const screen = el('div', 'screen');
    const card = el('div', 'day-intro-card');
    const events = (data.day.events ?? []).map((id) => EVENT_BY_ID[id]).filter(Boolean);
    card.innerHTML = `
      <div class="where">${data.location.name}</div>
      <h2>${data.freePlay ? 'Free Play' : `Day ${data.day.day}`}</h2>
      <div style="font-family:var(--font-head);font-size:19px;color:#5f4a2c">${data.day.title}</div>
      <p>${data.day.blurb}</p>
      <div class="intro-events">${events.map((e) => `<span class="event-badge">${icon(e.icon)}${e.name}</span>`).join('')}</div>
      <div class="tutorial-card" style="text-align:left">
        ${events.map((e) => `<div style="margin-bottom:4px"><b>${e.name}:</b> ${e.desc}</div>`).join('') || '<div>No special events today. A nice calm service.</div>'}
      </div>
      <div class="goal-list" style="text-align:left">
        ${data.day.goal.money ? `<div class="goal-item"><span class="tick">•</span><span>Earn ${data.day.goal.money} coins</span></div>` : ''}
        ${data.day.goal.served ? `<div class="goal-item"><span class="tick">•</span><span>Serve ${data.day.goal.served} customers</span></div>` : ''}
        ${data.day.goal.satisfaction ? `<div class="goal-item"><span class="tick">•</span><span>Keep satisfaction above ${pct(data.day.goal.satisfaction)}</span></div>` : ''}
        <div class="goal-item"><span class="tick">•</span><span>Bonus for a perfect day: ${data.day.reward} coins</span></div>
      </div>
      <div class="modal-actions" style="justify-content:center;margin-top:18px">
        <button class="btn btn-primary" data-testid="day-start" style="font-size:20px;padding:15px 34px">${icon('play')} Start Service</button>
      </div>`;
    card.querySelectorAll('svg').forEach((svg) => {
      svg.setAttribute('width', '18');
      svg.setAttribute('height', '18');
    });
    card.querySelector('[data-testid="day-start"]')?.addEventListener('click', onStart);
    const backdrop = el('div', 'modal-backdrop');
    backdrop.appendChild(card);
    screen.appendChild(backdrop);
    this.addScreen(screen);
  }

  showResults(result: DayResult, p: Progress, onNext: () => void, onHub: () => void): void {
    this.clearAll();
    const screen = el('div', 'screen');
    const modal = el('div', 'modal');
    const stars = Math.max(1, Math.min(5, Math.round(result.satisfaction * 5 + (result.goalMet ? 0 : -0.9))));
    modal.dataset.testid = 'results-modal';
    modal.innerHTML = `
      <h2>Day ${result.day} complete</h2>
      <div class="modal-sub">${result.location} · ${result.served} served · ${result.lost} lost</div>
      <div class="stars">${Array.from({ length: 5 }, (_, i) => `<span style="animation-delay:${i * 0.08}s">${icon(i < stars ? 'star' : 'starEmpty')}</span>`).join('')}</div>
      <div style="text-align:center;font-family:var(--font-head);font-weight:700;color:var(--ink-soft);font-size:14px">
        ${stars >= 5 ? 'A perfect service! The whole street is talking.' : stars >= 4 ? 'Lovely work. Regulars are coming back.' : stars >= 3 ? 'Solid day. A little smoother next time?' : 'Rough service — check the tickets earlier.'}
      </div>
      <div class="results-grid">
        <div class="result-stat"><span>Sales</span><span class="value">${money(result.earned)}</span></div>
        <div class="result-stat ${result.tips ? 'good' : ''}"><span>Tips</span><span class="value">${result.tips ? `+${money(result.tips)}` : '—'}</span></div>
        <div class="result-stat"><span>Ingredients</span><span class="value">${result.spent ? `-${money(result.spent)}` : '—'}</span></div>
        <div class="result-stat ${result.bonus ? 'good' : ''}"><span>Goal bonus</span><span class="value">${result.bonus ? `+${money(result.bonus)}` : '—'}</span></div>
        <div class="result-stat"><span>Perfect cooks</span><span class="value">${result.perfect}</span></div>
        <div class="result-stat ${result.burnt ? 'bad' : ''}"><span>Burnt</span><span class="value">${result.burnt}</span></div>
        <div class="result-stat ${result.reputationDelta >= 0 ? 'good' : 'bad'}"><span>Reputation</span><span class="value">${result.reputationDelta >= 0 ? '+' : ''}${result.reputationDelta.toFixed(1)}</span></div>
        <div class="result-stat"><span>Satisfaction</span><span class="value">${pct(result.satisfaction)}</span></div>
      </div>
      <div class="goal-list">
        <div class="goal-item ${result.goalMet ? 'met' : ''}"><span class="tick">${result.goalMet ? '✓' : '✕'}</span><span>${result.goalMet ? 'Daily goals complete' : 'Daily goals missed'}</span></div>
        <div class="goal-item"><span class="tick">•</span><span>New balance: ${money(p.money)} coins</span></div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-testid="results-hub">Back to hub</button>
        <button class="btn btn-primary" data-testid="next-day">${icon('arrowRight')} ${result.isFinal ? 'See the finale' : 'Next day'}</button>
      </div>`;
    modal.querySelectorAll('svg').forEach((svg) => {
      svg.setAttribute('width', '20');
      svg.setAttribute('height', '20');
    });
    modal.querySelector('[data-testid="next-day"]')?.addEventListener('click', onNext);
    modal.querySelector('[data-testid="results-hub"]')?.addEventListener('click', onHub);
    const backdrop = el('div', 'modal-backdrop');
    backdrop.appendChild(modal);
    screen.appendChild(backdrop);
    this.addScreen(screen);
  }

  showEnding(p: Progress, onContinue: () => void): void {
    this.clearAll();
    const screen = el('div', 'screen');
    const card = el('div', 'ending-card');
    card.dataset.testid = 'ending-modal';
    card.innerHTML = `
      <div style="font-size:52px">🎉</div>
      <h2>Little Bites, Big Heart</h2>
      <p style="font-size:15px;color:#5f4a2c;font-weight:600;line-height:1.5">
        Fifteen days, four locations and a very full tip jar. Chef Marigold has written
        a whole page about your truck, and the regulars are already asking when you
        open tomorrow.
      </p>
      <div class="ending-stats">
        <div><div class="n">${p.stats.served}</div><div class="l">Served</div></div>
        <div><div class="n">${money(p.stats.earned + p.stats.tips)}</div><div class="l">Coins earned</div></div>
        <div><div class="n">${Math.round(p.reputation)}</div><div class="l">Reputation</div></div>
      </div>
      <p style="font-size:14px;color:#5f4a2c;font-weight:700">Free Play is open: keep the truck rolling, pick any location, and chase a perfect five-star night.</p>
      <div class="modal-actions" style="justify-content:center">
        <button class="btn btn-primary" data-testid="continue-freeplay">Keep cooking</button>
      </div>`;
    card.querySelector('[data-testid="continue-freeplay"]')?.addEventListener('click', onContinue);
    const backdrop = el('div', 'modal-backdrop');
    backdrop.appendChild(card);
    screen.appendChild(backdrop);
    this.addScreen(screen);
  }

  // -------------------------------------------------------------- modals

  showPause(): void {
    const backdrop = el('div', 'modal-backdrop');
    backdrop.dataset.testid = 'pause-modal';
    const menu = el('div', 'modal pause-menu');
    menu.innerHTML = `<h2 style="text-align:center">Paused</h2><div class="modal-sub" style="text-align:center">Take a breath. The fries will wait.</div>`;
    const resume = el('button', 'btn btn-primary btn-wide', `${icon('play')} Resume`);
    resume.dataset.testid = 'resume';
    resume.addEventListener('click', () => this.cb.resume());
    const settings = el('button', 'btn btn-wide', `${icon('gear')} Settings`);
    settings.dataset.testid = 'pause-settings';
    settings.addEventListener('click', () => this.cb.openSettings());
    const restart = el('button', 'btn btn-wide', 'Restart Day');
    restart.dataset.testid = 'restart-day';
    restart.addEventListener('click', () => this.cb.restartDay());
    const quit = el('button', 'btn btn-wide', 'Quit to Hub');
    quit.dataset.testid = 'quit-hub';
    quit.addEventListener('click', () => this.cb.quitToHub());
    [resume, settings, restart, quit].forEach((b) => {
      b.querySelectorAll('svg').forEach((svg) => {
        svg.setAttribute('width', '18');
        svg.setAttribute('height', '18');
      });
      menu.appendChild(b);
    });
    backdrop.appendChild(menu);
    this.addScreen(backdrop);
  }

  showSettings(settings: Progress['settings']): void {
    this.settingsDraft = { ...settings };
    const backdrop = el('div', 'modal-backdrop');
    backdrop.dataset.testid = 'settings-modal';
    backdrop.dataset.dismiss = 'escape';
    const modal = el('div', 'modal');
    modal.innerHTML = `<h2>Settings</h2><div class="modal-sub">Make it sound and look just right.</div>`;
    const musicRow = el('div', 'setting-row');
    musicRow.innerHTML = `<label>${icon('music')} Music</label><input type="range" min="0" max="100" value="${Math.round(settings.music * 100)}" data-testid="music-volume">`;
    const sfxRow = el('div', 'setting-row');
    sfxRow.innerHTML = `<label>${icon('speaker')} Sound effects</label><input type="range" min="0" max="100" value="${Math.round(settings.sfx * 100)}" data-testid="sfx-volume">`;
    const muteRow = el('div', 'setting-row');
    const muteBtn = el('button', `btn btn-small ${settings.muted ? 'btn-primary' : ''}`, settings.muted ? 'Muted' : 'Sound on');
    muteBtn.dataset.testid = 'mute-toggle';
    muteBtn.addEventListener('click', () => {
      if (!this.settingsDraft) return;
      this.settingsDraft.muted = !this.settingsDraft.muted;
      muteBtn.textContent = this.settingsDraft.muted ? 'Muted' : 'Sound on';
      muteBtn.className = `btn btn-small ${this.settingsDraft.muted ? 'btn-primary' : ''}`;
      this.cb.saveSettings(this.settingsDraft);
    });
    muteRow.innerHTML = '<label>Audio</label>';
    muteRow.appendChild(muteBtn);

    const qualityRow = el('div', 'setting-row');
    const seg = el('div', 'segmented');
    for (const q of ['high', 'low'] as const) {
      const b = el('button', settings.quality === q ? 'active' : '', q === 'high' ? 'Pretty' : 'Fast');
      b.dataset.testid = `quality-${q}`;
      b.addEventListener('click', () => {
        if (!this.settingsDraft) return;
        this.settingsDraft.quality = q;
        seg.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
        b.classList.add('active');
        this.cb.saveSettings(this.settingsDraft);
      });
      seg.appendChild(b);
    }
    qualityRow.innerHTML = '<label>Graphics</label>';
    qualityRow.appendChild(seg);

    modal.appendChild(musicRow);
    modal.appendChild(sfxRow);
    modal.appendChild(muteRow);
    modal.appendChild(qualityRow);

    const actions = el('div', 'modal-actions');
    const close = el('button', 'btn btn-primary', 'Done');
    close.dataset.testid = 'close-settings';
    close.addEventListener('click', () => {
      if (this.settingsDraft) this.cb.saveSettings(this.settingsDraft);
      this.closeTopModal();
      this.cb.closeModal();
    });
    actions.appendChild(close);
    modal.appendChild(actions);
    backdrop.appendChild(modal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.closeTopModal();
        this.cb.closeModal();
      }
    });

    const musicInput = musicRow.querySelector('input') as HTMLInputElement;
    const sfxInput = sfxRow.querySelector('input') as HTMLInputElement;
    musicInput.addEventListener('input', () => {
      if (!this.settingsDraft) return;
      this.settingsDraft.music = Number(musicInput.value) / 100;
      this.cb.saveSettings(this.settingsDraft);
    });
    sfxInput.addEventListener('input', () => {
      if (!this.settingsDraft) return;
      this.settingsDraft.sfx = Number(sfxInput.value) / 100;
      this.cb.saveSettings(this.settingsDraft);
    });
    modal.querySelectorAll('svg').forEach((svg) => {
      svg.setAttribute('width', '18');
      svg.setAttribute('height', '18');
    });
    this.addScreen(backdrop);
  }

  showAchievements(p: Progress): void {
    const backdrop = el('div', 'modal-backdrop');
    backdrop.dataset.testid = 'achievements-modal';
    backdrop.dataset.dismiss = 'escape';
    const modal = el('div', 'modal');
    modal.innerHTML = `<h2>Awards</h2><div class="modal-sub">${p.achievements.length} of ${ACHIEVEMENTS.length} collected</div>`;
    const grid = el('div', 'ach-grid');
    for (const a of ACHIEVEMENTS) {
      const got = p.achievements.includes(a.id);
      const card = el('div', `ach ${got ? '' : 'locked'}`);
      card.innerHTML = `${icon(a.icon)}<div><div class="name">${a.name}</div><div class="desc">${a.desc}</div></div>`;
      grid.appendChild(card);
    }
    modal.appendChild(grid);
    const actions = el('div', 'modal-actions');
    const close = el('button', 'btn btn-primary', 'Close');
    close.dataset.testid = 'close-achievements';
    close.addEventListener('click', () => {
      this.closeTopModal();
      this.cb.closeModal();
    });
    actions.appendChild(close);
    modal.appendChild(actions);
    backdrop.appendChild(modal);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.closeTopModal();
        this.cb.closeModal();
      }
    });
    this.addScreen(backdrop);
  }

  showUnlockToast(text: string): void {
    const node = el('div', 'toast good', text);
    node.style.position = 'absolute';
    node.style.left = '50%';
    node.style.top = '120px';
    node.style.transform = 'translateX(-50%)';
    node.style.zIndex = '40';
    this.layer.appendChild(node);
    window.setTimeout(() => node.remove(), 2600);
  }

  hasDismissableModal(): boolean {
    return this.layer.querySelector('.modal-backdrop[data-dismiss="escape"]') !== null;
  }

  closeTopModal(): void {
    const modals = this.layer.querySelectorAll('.modal-backdrop');
    const last = modals[modals.length - 1];
    if (last) last.remove();
  }

  get currentHub(): HubData | null {
    return this.hubData;
  }

  refreshHub(): void {
    if (this.hubData) this.showHub(this.hubData);
  }
}
