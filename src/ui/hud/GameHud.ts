/**
 * The gameplay HUD. Minimal, period and contextual; each element is On / Dynamic / Off (settings).
 *  - Objective line (≤ 40 chars, narrative mobile rule) with distance in blocks.
 *  - Cash on hand (dynamic: appears on change), the equipped weapon with rounds and its
 *    concealment state (always shown when the gun is printing or visible: that's what witnesses see).
 *  - Health is diegetic: a red edge vignette and bandage tags, no bar. Summer heat exhaustion warms
 *    the frame edge. Stamina is a thin strip under the minimap, only while it's below full.
 *  - Police heat: dispatch-radio lines printed and voiced, plus minimap cones. No stars, no meter.
 *  - Clock (wristwatch-small, dynamic), location reveals, pencilled turn call-outs, discovery notes,
 *    subtitles (scene + ambient channels, N3), help text.
 * Budget: HUD + minimap ≤ 0.5 ms/frame on mobile Low. DOM writes happen only when a value changes.
 */
import type { UiHost, HeatView, ObjectiveView } from '../host/types';
import type { MapModel } from '../map/MapModel';
import { MiniMap } from '../map/MiniMap';
import { CATEGORIES, type RevealVia } from '../map/places';
import { icon, type IconName } from '../icons';
import { hydrateItemArt } from '../itemArt';
import { MissionCard } from './MissionCard';
import { MissionTitle } from './MissionTitle';
import { TeachCards, GhostThumbs, WitnessMarks, PickupMarks } from './Onboarding';
import { CombatFeedback } from './CombatFeedback';
import { uiSettings, type Mode3, type UiSettingsData } from '../settings/uiSettings';
import { radioLine } from './radio';
import { callout, wayBack, voicedCallout, routeVoice, RoutePreload, type CallLine } from '../map/Route';
const CALLS = Object.values(import.meta.glob<{ lines: CallLine[]; voiceByPassenger?: Record<string, string> }>('/content/barks/route_calls.json', { eager: true, import: 'default' }))[0];
const CALL_POOL = CALLS?.lines ?? [];
const VOICES = CALLS?.voiceByPassenger ?? {};
import { esc, money, blocks, distance, setClass } from '../util';
import { itemName } from '../itemName';
import { promptStrip, glyph } from '../Prompts';
import { ContextPrompt } from './ContextPrompt';
import { speakerColour } from '../speakerColour';
import { TRAVERSAL_VERB } from '../../shared/uiHost';

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const VIA_SHORT: Partial<Record<RevealVia, string>> = { sight: '', enter: 'been inside', tip: 'a tip', overheard: 'overheard', news: 'the paper', call: 'a call', card: 'a card', mission: '' };

export class GameHud {
  readonly el = document.createElement('div');
  readonly minimap: MiniMap;
  private cache = new Map<string, HTMLElement>();
  /** Cached element lookup (no querySelector in the frame loop). */
  private q = <T extends HTMLElement = HTMLElement>(s: string) => { let e = this.cache.get(s); if (!e) { e = this.el.querySelector(s) as HTMLElement; this.cache.set(s, e); } return e as T; };
  private styleCache = new Map<string, string>();
  private css(sel: string, prop: 'opacity' | 'width', v: string) { const k = `${sel}|${prop}`; if (this.styleCache.get(k) !== v) { this.styleCache.set(k, v); this.q(sel).style[prop] = v; } }
  private shown = new Map<string, number>(); // element -> seconds left for dynamic visibility
  private last: Record<string, string> = {};
  private routePre = new RoutePreload();
  private notes: HTMLElement;
  private sub: HTMLElement;
  private subT = 0;
  private radioT = 0;
  /** a voiced ambient line (audio's dispatch scanner) is up: the printed radio line stays down (one police caption at a time) */
  private ambT = 0;
  private heatPhase: HeatView['phase'] = 'none';
  private idleT = 0;
  private lastPos = { x: NaN, z: NaN };
  private t = 0;
  private lastCash = NaN;
  private pollT = 0; private dirtyPoll = true;
  private inv: ReturnType<UiHost['inventory']> | null = null;
  private hp: ReturnType<UiHost['health']> | null = null;
  private locT = 0;
  private loc = { district: '', crossing: '' };
  visible = true;
  /** what the line round the small map shows: health and breath, 0..1; null while the small map is away */
  get ring() { const h = this.hp; return h && this.visible && !this.minimap.el.classList.contains('dim') ? { hp: Math.max(0, Math.min(1, h.hp / h.max)), breath: Math.max(0, Math.min(1, h.stamina / h.staminaMax)) } : null; }
  readonly cost = { frame: 0 };

  private mcard = new MissionCard(() => this.host ? { input: this.host.input, retry: this.host.retryCheckpoint ? () => { this.mtitle.retry(this.lastJob); this.host.retryCheckpoint!(); } : undefined, skip: this.host.skipObjective ? () => this.host.skipObjective!() : undefined } : null);
  private lastJob: string | null = null;
  private mtitle = new MissionTitle(() => this.host?.missionMarkers?.() ?? []);
  private combat!: CombatFeedback;
  private teachCards!: TeachCards;
  private ghost!: GhostThumbs;
  private witness!: WitnessMarks;
  private pickupMarks!: PickupMarks;
  private ctx!: ContextPrompt;
  private bars = document.createElement('div');
  private objT = 0; private starsKey = ''; private coolMax = 0;
  private hintKey = ''; private hintT = 0;
  private discoverHints = new Map<string, { notify?: 'silent' | 'toast'; mission?: string }>();
  private addQ: { name: string; cat: string; why?: string; how: string; mission?: string }[] = [];
  private addT = 0;
  /** One "Added to map" note at a time; a burst becomes one merged note; nothing off-mission while a mission runs. */
  private flushAdded(dt: number) {
    this.addT -= dt;
    if (this.addT > 0 || !this.addQ.length) return;
    const m = this.host.objective()?.mission;
    const ready = m ? this.addQ.filter((q) => q.mission === m) : this.addQ.slice();
    if (!ready.length) return;
    this.addQ = this.addQ.filter((q) => !ready.includes(q));
    if (ready.length === 1) { const q = ready[0]; this.note('ADDED TO MAP', `${icon(q.cat as IconName, 18)}<span class="nm">${esc(q.name)}</span><span class="how">${esc(q.why || q.how || (CATEGORIES as Record<string, { label: string }>)[q.cat]?.label || '')}</span>`, 4.5); }
    else this.note('ADDED TO MAP', `${icon('pin', 18)}<span class="nm">${ready.length} places</span><span class="how">${esc(ready.slice(0, 3).map((q) => q.name).join(' · '))}${ready.length > 3 ? ' …' : ''}</span>`, 5);
    this.addT = 5.5;
  }

  constructor(private host: UiHost, private model: MapModel) {
    this.el.className = 'u-hud';
    this.el.innerHTML = `
      <div class="u-hurt"></div><div class="u-heat"></div>
      <div class="u-objective fade"><div class="lbl">OBJECTIVE</div><div class="txt"></div><div class="dist"></div><div class="hint"></div></div>
      <div class="t74-clock fade u-clockel"><div class="time"></div><div class="date"></div></div>
      <div class="u-cash fade"><div class="amt"></div><div class="delta"></div></div>
      <div class="u-weapon fade"><div class="art"></div><div class="info"><div class="ct"><b class="ld a-num"></b><span class="sp a-num"></span></div><div class="nm"></div><div class="u-conceal"></div></div></div>
      <div class="u-injuries fade"></div>
      <div class="u-radio off"><svg class="ico" viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="14" rx="2" fill="none" stroke="#ff8a7a" stroke-width="1.6"/><path d="M8 7L16 2" stroke="#ff8a7a" stroke-width="1.6"/><circle cx="12" cy="15" r="3" fill="none" stroke="#ff8a7a" stroke-width="1.4"/></svg><div><div class="src">PRECINCT RADIO</div><div class="line"></div></div></div>
      <div class="t74-reveal u-loc"><div class="name"></div><div class="rule"></div><div class="street"></div></div>
      <div class="u-stamina fade off"><i></i></div>
      <div class="u-turn fade off"></div>
      <div class="u-notes"></div>
      <div class="u-trav"></div>
      <div class="t74-sub u-sub" style="opacity:0"></div>
      <div class="t74-prompts u-prompts"></div>
      <div class="u-stars" aria-label="wanted"></div>`;
    this.minimap = new MiniMap(model, host.streets);
    this.el.appendChild(this.minimap.el);
    // GTA's two bars sit under the minimap: health (left, wide) and stamina (right) in place of armor
    this.bars.className = 'u-bars'; this.bars.innerHTML = '<i class="hp"><b></b></i><i class="st"><b></b></i>'; this.minimap.el.appendChild(this.bars); this.why.className = 'u-why'; this.minimap.el.appendChild(this.why);
    this.el.appendChild(this.mtitle.el);
    this.ctx = new ContextPrompt(host); this.el.appendChild(this.ctx.el);
    this.combat = new CombatFeedback(host); this.el.appendChild(this.combat.el);
    // teaching on touch (gameplay onboarding audit): help cards, the first-10-s ghost thumbs, the witness marks
    this.teachCards = new TeachCards(host); this.teachCards.busy = () => this.radioT > 0 || this.mcard.open || this.mtitle.el.classList.contains('on'); this.ghost = new GhostThumbs(host); this.witness = new WitnessMarks(host); this.pickupMarks = new PickupMarks(host);
    this.el.append(this.teachCards.el, this.ghost.el, this.witness.el, this.pickupMarks.el);
    this.notes = this.q('.u-notes'); this.sub = this.q('.u-sub');
    // touch: the weapon chip opens the wheel (index.ts listens; a long-press on the Weapon button still works)
    this.q('.u-weapon').addEventListener('click', () => { if (document.body.classList.contains('touch')) dispatchEvent(new CustomEvent('t74-wheel')); });
    document.body.appendChild(this.el);
    // the bottom line keeps clear of the minimap (gta.css --mm-r): read when its size changes, never per frame
    new ResizeObserver(() => document.documentElement.style.setProperty('--mm-r', `${Math.round(this.minimap.el.getBoundingClientRect().right)}px`)).observe(this.minimap.el);

    host.on('money', (e) => { this.dirtyPoll = true; if (e.lead === host.player().lead) this.cashDelta(e.delta); });
    host.on('lead', () => { this.dirtyPoll = true; });
    host.on('subtitle', (e) => this.subtitle(e.speaker, e.text, e.channel, e.seconds));
    host.on('notify', (e) => this.note(e.kind === 'help' ? 'NOTE' : '', esc(e.text)));
    host.on('inventory', () => { this.dirtyPoll = true; this.ping('weapon', 6); });
    host.on('damage', (e) => { this.dirtyPoll = true; this.ping('injuries', 8); if (e?.why) { this.ping('minimap', 4); this.why.textContent = e.why; this.why.classList.add('on'); this.whyT = 3; } });
    host.on('heat', (e) => { if (e.radio) this.radio(e.radio); });
    window.addEventListener('t74-retry', () => this.mtitle.retry(this.lastJob)); // the hospital card's Retry
    host.on('missionEnd', (e) => { this.lastJob = host.objective()?.mission ?? this.lastJob; this.mtitle.ended(); this.mcard.show(e); });
    host.on('achievement', (e) => { const a = host.achievements().find((x) => x.id === e.id); if (a) this.note('ACHIEVEMENT', `<i>${esc(a.name)}</i> · ${esc(a.text)}`, 6); });
    host.on('discover', (e) => { this.discoverHints.set(e.placeId, { notify: e.notify, mission: e.mission }); model.discovery.reveal(e.placeId, e.via); });
    // Discoveries are SILENT by default (user, 2026-11-27: "I shouldn't be notified unless it's like a story/character that's
    // worth coming back to"). Routine places just appear on the map; only content tagged notify:'toast' queues one
    // "Added to map" note, merged when several land together, held during missions (unless it's that mission's) and cutscenes.
    model.discovery.on((e) => {
      const h = this.discoverHints.get(e.place.id); this.discoverHints.delete(e.place.id);
      this.ping('minimap', 4);
      const wants = h?.notify ? h.notify === 'toast' : e.place.notify === 'toast' && e.via !== 'mission';
      if (!wants || uiSettings.get('hudDiscovery') === 'off') return;
      this.addQ.push({ name: e.place.name, cat: e.place.cat, why: e.place.notifyLine, how: VIA_SHORT[e.via] ?? '', mission: h?.mission });
    });
    uiSettings.subscribe((_s, k) => this.applySetting(k));
    for (const k of ['minimapSize', 'subtitleBackground', 'textScale'] as const) this.applySetting(k);
  }

  private applySetting(k: keyof UiSettingsData) {
    if (k === 'minimapSize') { const w = { small: 'clamp(120px, 15vw, 180px)', medium: '', large: 'clamp(190px, 25vw, 300px)' }[uiSettings.get('minimapSize')]; this.minimap.el.style.width = w; }
    if (k === 'subtitleBackground') this.sub.dataset.bg = uiSettings.get('subtitleBackground');
  }

  /** Keep a dynamic element visible for `s` seconds. */
  ping(name: string, s = 5) { this.shown.set(name, Math.max(this.shown.get(name) ?? 0, s)); }
  private mode(k: keyof UiSettingsData): Mode3 { return uiSettings.get(k) as Mode3; }
  private vis(name: string, k: keyof UiSettingsData, always = false): boolean {
    const m = this.mode(k);
    return m === 'on' || (m === 'dynamic' && (always || (this.shown.get(name) ?? 0) > 0));
  }
  private text(sel: string, t: string) { if (this.last[sel] !== t) { this.last[sel] = t; this.q(sel).textContent = t; } }
  private set(sel: string, html: string) { if (this.last[sel] !== html) { this.last[sel] = html; this.q(sel).innerHTML = html; } }
  private show(sel: string, on: boolean) { const e = this.q(sel); if (e.classList.contains('off') === on) e.classList.toggle('off', !on); }

  setVisible(v: boolean) { this.visible = v; this.el.style.visibility = v ? '' : 'hidden'; this.mcard.el.style.visibility = v ? '' : 'hidden'; }   /* the end card waits under a pause, never over it */

  /** One small prompt at the edge you'd climb or vault (pad/keyboard; touch shows it on the jump button). */
  private trav(dt: number) {
    const el = this.el.querySelector('.u-trav') as HTMLElement, h = this.host;
    const tr = h.input.activeDevice === 'touch' ? null : h.traversal?.() ?? null;
    if (!tr) { setClass(el, 'on', false); return; }
    const p = h.project?.(tr.x, tr.y, tr.z) ?? null;
    const W = innerWidth, H = innerHeight;
    const x = p ? Math.max(70, Math.min(W - 70, p.x)) : W / 2, y = p ? Math.max(60, Math.min(H - 90, p.y - 34)) : H * 0.62;
    const verb = TRAVERSAL_VERB[tr.kind];
    if (el.dataset.k !== tr.kind + h.input.promptStyle) { el.dataset.k = tr.kind + h.input.promptStyle; el.innerHTML = `${glyph('jump', h.input.promptStyle)}<b>${verb}</b>`; }
    const tt = `translate(${x}px, ${y}px) translate(-50%, -50%)`; if (el.style.transform !== tt) el.style.transform = tt; setClass(el, 'on', true);
    void dt;
  }

  /** a failed job's card is waiting on Retry / Carry on */
  /** a job's end card is on screen */
  get cardUp() { return this.mcard.open; }
  get asking() { return this.mcard.asking; }
  /** the help cards met so far (pause menu, System, Help) */
  get lessonsMet() { return this.teachCards.judge.met; }

  update(dt: number) {
    if (!this.visible) return;
    const t0 = performance.now();
    this.trav(dt);
    this.mcard.update(dt); this.mtitle.update(dt);
    this.combat.update(dt);
    this.ctx.update(); this.objT = Math.max(0, this.objT - dt);
    // GTA keeps the radar up while it prompts you: the map and the place name stay with an interaction prompt
    // …and with a help box up ('Press Use to talk.'), which can show before the person is in reach of the prompt (9.1 check)
    if (this.ctx.el.classList.contains('on') || (this.teachCards.el.classList.contains('on') && !this.teachCards.el.classList.contains('hush'))) { this.ping('minimap', 2); if (this.loc?.district) { this.shown.set('loc', Math.max(this.shown.get('loc') ?? 0, 1)); setClass(this.q('.u-loc'), 'show', true); } }
    this.teachCards.update(dt); this.ghost.update(dt, true); this.witness.update(); this.pickupMarks.update(); this.hintT = Math.max(0, this.hintT - dt);
    this.flushAdded(dt);
    this.t += dt;
    for (const [k, v] of this.shown) this.shown.set(k, v - dt);
    const h = this.host, p = h.player(), heat = h.heat(), obj = h.objective();
    const moved = Math.hypot(p.x - this.lastPos.x, p.z - this.lastPos.z) > 0.05;
    this.lastPos = { x: p.x, z: p.z };
    this.idleT = moved ? 0 : this.idleT + dt;
    // GTA VI's default: the HUD fades when it isn't needed. Holding the HUD key brings the map, cash, bars and clock back.
    if (h.input.isHeld('hud')) { for (const k of ['minimap', 'cash']) this.ping(k, 5); }
    // one transient at a time up top on a phone: help, then the radio, then the route
    const helpOn = this.teachCards.el.classList.contains('on') && !this.teachCards.el.classList.contains('hush');
    setClass(this.el, 't-help', helpOn); setClass(this.el, 't-radio', this.radioT > 0);

    // heat: radio line on phase change, minimap stays up while there's any heat
    if (heat.phase !== this.heatPhase) { this.heatPhase = heat.phase; const l = radioLine(heat, /delphine/i.test(String(p.lead))); if (l) this.radio(l); }
    if (heat.phase !== 'none') this.ping('minimap', 3);
    if (this.radioT > 0 && (this.radioT -= dt) <= 0) this.show('.u-radio', false);
    this.ambT = Math.max(0, this.ambT - dt);
    if (this.whyT > 0 && (this.whyT -= dt) <= 0) this.why.classList.remove('on');

    // DOM elements (clock, cash, weapon, health, location, route call-outs) update at 30 Hz; the
    // minimap below stays at full rate so the map never judders against the camera.
    this.slowDt += dt;
    if ((++this.frameN & 1) === 0) { this.slowUpdate(this.slowDt, h, p, heat, obj, moved); this.slowDt = 0; }

    // minimap
    // up while there's a route, a chase, a car or a wound; Classic (on) keeps it; it carries the health bars
    const hurt = (this.hp?.hp ?? 100) < (this.hp?.max ?? 100) * 0.6;
    const mmOn = this.vis('minimap', 'hudMinimap', !!this.model.waypoint || heat.phase !== 'none' || p.inVehicle || hurt || h.input.activeDevice === 'touch'); // a phone has no HUD key to call it back
    if (this.minimap.el.classList.contains('dim') === mmOn) this.minimap.el.classList.toggle('dim', !mmOn);
    if (mmOn) this.minimap.draw({ x: p.x, z: p.z, yaw: uiSettings.get('minimapOrientation') === 'north' ? 0 : p.yaw, heading: p.heading ?? p.yaw, speed: p.speed, inVehicle: p.inVehicle, heat, objective: obj, starts: this.starts(obj), t: this.t }, dt);
    this.model.discovery.tick(p.x, p.z);
    this.model.followObjective(obj?.target, { x: p.x, z: p.z, inVehicle: p.inVehicle }); // a job's destination pencils its route
    this.model.update(dt, p.x, p.z, p.inVehicle);

    if (this.subT > 0 && (this.subT -= dt) <= 0) { this.sub.style.opacity = '0'; document.body.classList.remove('u-subon'); }
    // context button prompts (never on touch: the buttons are on screen)
    const pm = this.mode('hudPrompts'), items = h.prompts?.() ?? [];
    const pk = `${h.input.promptStyle}|${items.map((i) => i.join(':')).join(',')}`;
    if (pk !== this.last.prompts) { this.last.prompts = pk; this.q('.u-prompts').innerHTML = h.input.promptStyle === 'touch' ? '' : promptStrip(h.input, items); }
    this.css('.u-prompts', 'opacity', pm === 'on' ? '1' : '0'); // the full strip only if asked for in Settings; the context prompt is always on
    const ms = performance.now() - t0;
    this.cost.frame = this.cost.frame ? this.cost.frame * 0.95 + ms * 0.05 : ms;
  }

  /** beside the health bar: what has just cost him some, when it was no fight */
  private why = document.createElement('div'); private whyT = 0;
  private frameN = 0; private slowDt = 0;
  private slowUpdate(dt: number, h: UiHost, p: ReturnType<UiHost['player']>, heat: HeatView, obj: ObjectiveView | null, moved: boolean) {
    void moved; void heat;
    // objective
    this.objective(obj, p.x, p.z);
    // clock (dynamic: when standing still, when the hour turns, or when the objective is time-gated)
    const c = h.clock(), hr = Math.floor(c.minutes / 60), mn = c.minutes % 60;
    const timeStr = uiSettings.get('clock24') ? `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}` : `${((hr + 11) % 12) + 1}:${String(mn).padStart(2, '0')} <span style="font-size:.55em">${hr < 12 ? 'AM' : 'PM'}</span>`;
    // the time shows on the map, in the phone, or when an objective is timed; not on the hour
    const d = new Date(`${c.date}T12:00:00Z`);
    this.set('.u-clockel .time', timeStr);
    this.set('.u-clockel .date', `${DAYS[d.getUTCDay()]} · ${MON[d.getUTCMonth()]} ${d.getUTCDate()}${c.tempF ? ` · ${c.tempF}°` : ''}`);
    this.show('.u-clockel', this.vis('clock', 'hudClock', /\d{1,2}(:\d\d)? ?(a\.?m|p\.?m)/i.test(obj?.text ?? ''))); // the hour turning, a timed objective, the HUD key

    // cash
    if ((this.pollT -= dt) <= 0 || this.dirtyPoll) { this.pollT = 0.25; this.dirtyPoll = false; this.inv = h.inventory(); this.hp = h.health(); }
    const inv = this.inv!;
    if (inv.cash !== this.lastCash) { this.lastCash = inv.cash; this.set('.u-cash .amt', esc(money(inv.cash))); }
    this.show('.u-cash', this.vis('cash', 'hudCash'));
    this.level(heat);

    // weapon + concealment
    const w = inv.items.find((i) => i.equipped && i.kind === 'weapon');
    if (w) {
      // GTA VI's readout: the gun itself (engine itemThumb; the drawn icon until it lands), rounds in it / rounds on you
      const art = this.q('.u-weapon .art');
      if (art.dataset.item !== w.id) { art.innerHTML = icon('weapon', 40); hydrateItemArt(this.host, art, w.id); }
      this.set('.u-weapon .nm', esc(itemName(w.name).replace(/\s*["“][^"”]*["”]/, '')));
      this.set('.u-weapon .ld', w.ammo ? String(w.ammo.loaded) : '');
      this.set('.u-weapon .sp', w.ammo ? `/ ${w.ammo.spare}` : '');
      const cs = this.q('.u-conceal'); const lbl = { hidden: 'Hidden', printing: 'Printing', visible: 'In plain sight' }[w.state];
      if (cs.textContent !== lbl) { cs.textContent = lbl; cs.className = `u-conceal ${w.state}`; }
    }
    this.show('.u-weapon', !!w && (this.vis('weapon', 'hudWeapon', heat.phase !== 'none') || (this.mode('hudWeapon') !== 'off' && w.state !== 'hidden')));

    // health: vignette + injuries; heat exhaustion glow
    const hp = this.hp!;
    const hurt = Math.max(0, 1 - hp.hp / (hp.max * 0.6));
    const breathe = hurt > 0 && !uiSettings.get('reduceFlashing') ? 0.85 + 0.15 * Math.sin(this.t * (2 + hurt * 4)) : 1;
    this.css('.u-hurt', 'opacity', (hurt * breathe).toFixed(2));
    this.css('.u-heat', 'opacity', Math.max(0, hp.heatExhaustion - 0.2).toFixed(2));
    this.set('.u-injuries', hp.injuries.map((i) => `<span class="${i.bandaged ? '' : 'raw'}">${esc(i.region)} · ${i.bandaged ? 'bandaged' : i.kind}</span>`).join(''));
    this.show('.u-injuries', hp.injuries.length > 0 && this.vis('injuries', 'hudInjuries', hp.hp < 60));
    this.css('.u-bars .hp b', 'width', `${Math.max(0, Math.min(100, (hp.hp / hp.max) * 100)).toFixed(0)}%`);
    setClass(this.bars, 'low', hp.hp / hp.max < 0.3);
    // stamina
    const st = hp.stamina / hp.staminaMax;
    this.css('.u-bars .st b', 'width', `${(st * 100).toFixed(0)}%`);
    this.css('.u-stamina i', 'width', `${(st * 100).toFixed(0)}%`);
    if (this.q('.u-stamina').classList.contains('low') !== st < 0.25) this.q('.u-stamina').classList.toggle('low', st < 0.25);
    this.show('.u-stamina', this.mode('hudStamina') === 'on' || (this.mode('hudStamina') === 'dynamic' && st < 0.98));

    // location reveal on district change
    if (this.mode('hudLocation') !== 'off') {
      if ((this.locT -= dt) <= 0) { this.locT = 0.5; this.loc = h.location(); }
      const loc = this.loc;
      // the words follow the player even when nothing new is announced: a prompt or a help box shows the label too
      this.text('.u-loc .name', loc.district); this.text('.u-loc .street', loc.crossing);
      if (loc.district && loc.district !== this.last.district) {
        this.last.district = loc.district;
        setClass(this.q('.u-loc'), 'show', true); this.shown.set('loc', 5);
      }
      if ((this.shown.get('loc') ?? 0) <= 0) setClass(this.q('.u-loc'), 'show', false);
    }

    // the route: next turn
    // a fare boards (or the voice changes): audio loads that voice now, so the driver's first turn isn't the placeholder
    { const pv = this.host.player(), v = p.inVehicle ? routeVoice(VOICES, pv.companion, pv.quest) : null, pre = this.routePre.tick(v);
      if (pre) this.host.commit?.('audio:route_preload', { voice: pre }); }
    this.turnCallout(p.x, p.z, p.inVehicle);

  }

  private objective(o: ObjectiveView | null, x: number, z: number) {
    // GTA gives an objective once, at the bottom of the screen where the subtitles live, then gets out of the way (the
    // route on the minimap carries it after that); 'on' in Settings keeps it up
    // one line at the bottom at a time: a subtitle takes the slot and the objective waits (its clock runs on)
    // a job's first objective waits under its title card (MissionTitle), as GTA's line follows the mission name
    if (this.mtitle.feed(o?.mission)) { this.show('.u-objective', false); return; }
    const on = !!o && this.mode('hudObjective') !== 'off' && (this.mode('hudObjective') === 'on' || this.objT > 0) && this.subT <= 0;
    this.show('.u-objective', on);
    setClass(this.q('.u-objective'), 'under-sub', this.subT > 0);
    if (!o) return;
    let txt = o.text;
    if (txt.length > 40) { if (import.meta.env.DEV) console.warn(`objective over 40 chars: "${txt}"`); txt = `${txt.slice(0, 39)}…`; }
    const tl = o.target?.label; // the place in the line goes yellow, as GTA marks its destinations
    this.set('.u-objective .txt', tl && txt.includes(tl) ? esc(txt).replace(esc(tl), `<b>${esc(tl)}</b>`) : esc(txt));
    // a new objective: its period-voice hint for 8 s under the line, and any verbs it introduces to the help cards
    const key = `${o.mission ?? ''}|${o.text}`;
    if (key !== this.hintKey) { this.hintKey = key; this.objT = 7; this.hintT = 0; this.teachCards.stepOver(o.teach ?? []); if (o.hint) this.teachCards.say(o.hint, 9); for (const v of o.teach ?? []) this.teachCards.push({ verb: v, step: true } as never); }
    setClass(this.q('.u-objective'), 'with-hint', this.hintT > 0);
    this.set('.u-objective .dist', o.target ? `${blocks(Math.hypot(o.target.x - x, o.target.z - z))}${o.target.label ? ` · ${esc(o.target.label)}` : ''}` : '');
  }

  /** How hard the police are looking, top right, in our own motif (no stars: the gameplay brief's witness-based police
   *  has none, and we don't copy Rockstar's): a five-step dispatch meter driven by gameplay's tier, the tier in words
   *  under it ("radio cars", "roadblocks"), red while they're on you, grey and slow while they search. */
  private level(heat: HeatView) {
    const seeing = heat.units.filter((u) => u.seeing).length;
    const n = heat.phase === 'none' ? 0 : heat.tier ?? (heat.phase === 'spotted' ? 1 : Math.min(5, 2 + Math.max(0, seeing - 1) + (heat.units.length > 3 ? 1 : 0)));
    const lost = heat.phase === 'lost' || heat.phase === 'searching' || heat.phase === 'cooling';
    const word = heat.tierName ?? (heat.phase === 'spotted' ? 'spotted' : lost ? 'searching' : n ? 'pursuit' : '');
    // the report going cold (gameplay coolingS): a small ring that empties beside the meter while they search
    const cs = heat.coolingS ?? null;
    if (cs !== null && cs > 0) { if (cs > this.coolMax) this.coolMax = cs; } else this.coolMax = 0;
    const frac = cs && this.coolMax ? Math.max(0, Math.min(1, cs / this.coolMax)) : 0;
    const el = this.q('.u-stars'); setClass(el, 'hush', !!this.host.talkShot?.()); // faces and words have the picture while a talk is cut like a film's; the radio and the map still tell
    const k = `${n}|${lost}|${word}|${frac.toFixed(2)}`; if (k === this.starsKey) return; this.starsKey = k;
    const ring = frac > 0 ? `<svg class="cool" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" pathLength="100" stroke-dasharray="${(frac * 100).toFixed(1)} 100"/></svg>` : '';
    el.innerHTML = n ? `${ring}<span class="mtr">${Array.from({ length: 5 }, (_, i) => `<i class="${i >= 5 - n ? 'on' : ''}" style="height:${40 + (4 - i) * 15}%"></i>`).join('')}</span><span class="wd">${esc(word)}</span>` : '';
    setClass(el, 'lost', lost);
  }

  private startsAt = -9; private startList: { x: number; z: number }[] = [];
  /** where the story can go on, for the small map; nothing while a job runs. Asked once a second */
  private starts(obj: ObjectiveView | null) { if (obj) return []; if (this.t - this.startsAt > 1) { this.startsAt = this.t; this.startList = this.host.missionMarkers?.() ?? []; } return this.startList; }
  private strayed = { key: '', near: Infinity };
  private turnCallout(x: number, z: number, inVehicle: boolean) {
    const m = this.model;
    let html = '';
    if (m.route && m.turns.length && this.mode('hudTurns') !== 'off') {
      // next turn ahead: the first one closer to the waypoint than we are, within 160 m
      const w = m.waypoint!; const dw = Math.hypot(w.x - x, w.z - z);
      const next = m.turns.find((t) => Math.hypot(w.x - t.x, w.z - t.z) < dw - 5);
      if (next) {
        const dd = Math.hypot(next.x - x, next.z - z);
        if (dd < 160) {
          const pv = this.host.player(), voice = inVehicle ? routeVoice(VOICES, pv.companion, pv.quest) : null;
          html = `<small>${voice === 'cabbie' ? 'THE CABBIE' : voice ? 'YOUR PASSENGER' : 'YOUR ROUTE'}</small>${esc(callout(next))} · ${distance(dd, uiSettings.get('units') === 'metric')}`;
          // the companion voices it once per turn (audio stream speaks it; the HUD line above always shows it)
          const key = `${next.x | 0},${next.z | 0}`;
          if (voice && this.last.called !== key) {
            this.last.called = key;
            const line = voicedCallout(next, voice, CALL_POOL, (next.x * 7 + next.z) | 0);
            if (line) this.host.commit?.('audio:route_call', { voice, text: line });
          }
        }
      }
    }
    // gone the wrong way, or a long straight: the box stays and says which way (it vanished just when it was needed: playtest, 25 Dec)
    if (!html && m.route && m.waypoint && this.mode('hudTurns') !== 'off') {
      const w = m.waypoint, d = Math.hypot(w.x - x, w.z - z), key = `${w.x | 0},${w.z | 0}`; if (this.strayed.key !== key || d < this.strayed.near) this.strayed = { key, near: this.strayed.key === key ? Math.min(d, this.strayed.near) : d };
      if (d > this.strayed.near + 25) html = `<small>YOUR ROUTE</small>${esc(wayBack(m.route.pts, x, z))} · ${distance(d, uiSettings.get('units') === 'metric')}`;
    }
    this.set('.u-turn', html); this.show('.u-turn', !!html);
    if (html && !this.last.mmh) { this.last.mmh = '1'; document.documentElement.style.setProperty('--mm-h', `${this.minimap.el.getBoundingClientRect().height}px`); }
  }

  private cashDelta(d: number) {
    const e = this.q('.u-cash .delta');
    e.textContent = `${d < 0 ? '−' : '+'}${money(Math.abs(d))}`; e.className = `delta show ${d < 0 ? 'neg' : 'pos'}`;
    this.ping('cash', 5);
    setTimeout(() => e.classList.remove('show'), 2600);
  }

  /** Dispatch on the air: printed like a caption for as long as it's spoken (no information audio-only), then gone. */
  radio(line: string, seconds?: number) {
    if (this.mode('hudRadio') === 'off' || this.ambT > 0) return;
    const said = seconds ?? Math.min(9, Math.max(3, line.split(/\s+/).length * 0.32 + 1.4));
    this.set('.u-radio .line', `<b class="who">Dispatch:</b> ${esc(line)}`); this.show('.u-radio', true); this.radioT = said;
  }

  note(label: string, html: string, seconds = 4) {
    const n = document.createElement('div'); n.className = 'u-note';
    n.innerHTML = `${label ? `<b>${label}</b>` : ''}${html}`;
    this.notes.appendChild(n);
    while (this.notes.children.length > 3) this.notes.firstElementChild!.remove();
    requestAnimationFrame(() => n.classList.add('show'));
    setTimeout(() => { n.classList.remove('show'); setTimeout(() => n.remove(), 450); }, seconds * 1000);
  }

  /** Subtitle (N3 channels). Respects mode (off / scene only / all), names, colours, background, size. */
  subtitle(speaker: string, text: string, channel: 'scene' | 'ambient' = 'scene', seconds = Math.max(2.2, text.length / 14)) {
    const mode = uiSettings.get('subtitleMode');
    if (!uiSettings.get('subtitles') || mode === 'off' || (mode === 'scene' && channel === 'ambient')) return;
    // only a line that is actually printed takes the radio line's place (captions off: the radio line still prints)
    if (channel === 'ambient') { this.ambT = seconds; if (this.radioT > 0) { this.radioT = 0; this.show('.u-radio', false); } }
    const lead = this.host.party().find((l) => l.short === speaker || l.name === speaker || l.id === speaker);
    const name = lead?.short ?? speaker;
    const col = uiSettings.get('subtitleSpeakerColours') && !(channel === 'ambient' && /^(car|unit|sector|central|dispatch|radio|precinct)\b/i.test(speaker ?? '')) ? ` style="color:${speakerColour(lead?.id ?? name)}"` : '';
    const who = uiSettings.get('subtitleSpeakerNames') && speaker ? `<span class="who"${col}>${esc(name)}:</span> ` : '';
    // a police radio voice (a car, Central, the dispatcher) reads as a call sign on a log, not a person's colored name
    const radio = channel === 'ambient' && /^(car|unit|sector|central|dispatch|radio|precinct)\b/i.test(speaker ?? '');
    this.sub.className = `t74-sub u-sub${channel === 'ambient' ? ' ambient' : ''}${radio ? ' radio' : ''}`;
    this.sub.innerHTML = `${who}${esc(text)}${channel === 'ambient' ? '' : ''}`;
    this.sub.style.opacity = '1'; this.subT = seconds;
    document.body.classList.add('u-subon'); document.documentElement.style.setProperty('--sub-h', `${this.sub.offsetHeight}px`); // one read a line
  }
}
void CATEGORIES;
