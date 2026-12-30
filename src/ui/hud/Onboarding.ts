/**
 * Teaching on touch (gameplay's onboarding audit, docs/gameplay_onboarding_audit.md): a phone has no prompt strip, so
 * the verbs have to be taught where they're needed. Three pieces, all Design A, all quiet:
 *  - TeachCards: the help cards (rules in ui/lessons.ts, words in content/ui/lessons.json).
 *  - GhostThumbs: the first 10 s of play on touch, a ghost thumb circles where the floating stick lives and a ghost
 *    swipe crosses the look side, each gone as soon as that side is touched. Once per profile.
 *  - WitnessMarks: a witness running for a call box (gameplay `witness heading`), marked over his head with a thin
 *    red tick and a line of travel to the box, which gets its own mark; "calling" pulses the box; filed clears both.
 * GTA V's prologue and RDR2's chapter 1 teach the same way: one verb, at the moment, then out of the way.
 */
import type { UiHost } from '../../shared/uiHost';
import type { UiEvents } from '../../shared/uiEvents';
import { esc } from '../util';
import { contextPromptFor } from './ContextPrompt';
import { Judge, LESSON, keyName, wordsOf, type Met, type Sense } from '../lessons';

function store<T>(key: string, init: T): { get(): T; set(v: T): void } {
  return {
    get() { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) as T : init; } catch { return init; } },
    set(v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode: teach again next session */ } },
  };
}

/** The help card on screen. Which card, and when, is lessons.ts's business; this looks at the game for it and shows the words. */
export class TeachCards {
  readonly el = document.createElement('div');
  private kept = store<Record<string, Met>>('t74.lessons', {});
  readonly judge = new Judge(this.kept.get(), (m) => this.kept.set(m));
  private talkT = 0; private shown = ''; private slow = 0; private busyNow = false;
  private inHand = 0; private still = 0; private moved = false; private yaw = 0; private calm = 99; private jobs = 0; private wasIn = false;
  private near = { key: '', d: Infinity, t: 0 };
  /** set by the HUD: the radio, a job's card or its title is on screen */
  busy: () => boolean = () => false;
  constructor(private host: UiHost) {
    this.el.className = 'u-teach';
    host.on('teach', (e) => this.push(e));
    // anybody speaking: a scene, the street, the police radio, a voice on the phone
    host.on('subtitle', (e) => { this.talkT = Math.max(this.talkT, (e.seconds ?? 3) + 0.4); });
    host.on('choices', () => { this.talkT = Math.max(this.talkT, 4); });
    host.on('hit', (e) => { if (e.onPlayer || e.byPlayer) this.calm = 0; });
    host.on('missionEnd', (e) => { if (e.result === 'passed') this.jobs++; });
  }
  push(e: UiEvents['teach']) { if (e.done) this.judge.did(e.verb); else if (e.text) this.judge.say(e.text); else this.judge.need(e.verb); }
  /** The step has changed: a card only the last one asked for goes (the card about waiting stood there while a man held up the desk) */
  stepOver(next: readonly string[]) { this.judge.step(next); }
  /** A plain line in the help box (the objective's period hint), never counted. */
  say(text: string, seconds = 9) { this.judge.say(this.named(text), seconds); }

  private glyph = (a: string) => { const inp = this.host.input; return keyName(inp.glyph(a as Parameters<typeof inp.glyph>[0], inp.activeDevice === 'kbm' ? 'mouse' : 'pad')); };
  private named(text: string) { return text.replace(/\{(\w+)\}/g, (_m, a: string) => (a === 'move' ? (this.host.input.activeDevice === 'kbm' ? 'W A S D' : 'Left stick') : this.glyph(a) ?? a)); }

  /** What he does with his hands: a control used is a control known. */
  private watch(dt: number) {
    const inp = this.host.input, p = this.host.player(), c = contextPromptFor(this.host, inp.promptStyle), v = c?.kind ?? '';
    this.inHand += dt; this.calm += dt; this.still += dt; if (Math.abs(Math.atan2(Math.sin(p.yaw - this.yaw), Math.cos(p.yaw - this.yaw))) > 0.02) { this.still = 0; this.yaw = p.yaw; if (this.inHand > 1) this.judge.did('look'); }
    if (!p.inVehicle && p.speed > 0.6 && this.inHand > 0.5) { this.moved = true; this.judge.did('move'); }
    if (inp.sees('use')) { const did = ({ talk: 'talk', answerPhone: 'phone', usePhone: 'phone', payOff: 'bribe', surrender: 'surrender', subway: 'subway', cabIn: 'cab', pickUp: 'pick_up', photo: 'photo' } as Record<string, string>)[v] ?? (v === 'use' ? (/elevator/i.test(c!.label) ? 'elevator' : /^(shop|go in)/i.test(c!.label) ? 'shop' : /^(sleep|rest)/i.test(c!.label) ? 'sleep' : '') : ''); if (did) this.judge.did(did); }
    for (const [a, verb] of [['map', 'map'], ['reload', 'reload'], ['crouch', 'crouch'], ['cover', 'cover'], ['melee', 'melee'], ['weaponSelect', 'weapons']] as const) if (inp.sees(a)) this.judge.did(verb);
    if (inp.isHeld('aim') && this.host.touch?.armed?.() !== false && !p.inVehicle) this.judge.did('lock_on');
    if (inp.isHeld('sprint') && p.speed > 3 && !p.inVehicle) this.judge.did('sprint');
    if (p.inVehicle !== this.wasIn) { this.judge.did(p.inVehicle ? 'enter_car' : 'exit'); this.wasIn = p.inVehicle; }
    return { p, v, label: c?.label, alt: c?.alt?.kind };
  }
  private sense(w: ReturnType<TeachCards['watch']>): Sense {
    const h = this.host, inv = h.inventory(), o = h.objective(), guns = inv.items.filter((i) => i.kind === 'weapon'), held = guns.find((i) => i.equipped), T = o?.target, d = T ? Math.hypot(T.x - w.p.x, T.z - w.p.z) : Infinity, key = `${o?.mission}|${T?.x.toFixed(0)},${T?.z.toFixed(0)}`;
    if (key !== this.near.key || d < this.near.d - 3 || !T) this.near = { key, d, t: this.judge.t };
    return { busy: this.busyNow, inCar: w.p.inVehicle, inHand: this.inHand, stillView: this.still, hasMoved: this.moved, verb: w.v, label: w.label, alt: w.alt, jobNear: d < 60, bleeding: h.health().injuries.some((q) => q.kind === 'wound' && !q.bandaged), calm: this.calm,
      weapons: guns.length, gun: !!held?.ammo, empty: !!held?.ammo && held.ammo.loaded === 0 && held.ammo.spare > 0, cash: inv.cash, jobDone: this.jobs > 0, otherLead: this.jobs > 0 && h.party().filter((q) => q.available).length > 1, canTravel: !!h.travel, lost: d > 60 ? this.judge.t - this.near.t : 0 };
  }

  private at = 0;
  /** by the clock on the wall: the game's own step is cut to a tenth of a second, and on a slow machine an eight-second card stood for minutes */
  update(step: number) {
    const now = performance.now() / 1000, dt = this.at ? Math.min(1, Math.max(step, now - this.at)) : step; this.at = now;
    this.talkT = Math.max(0, this.talkT - dt); const w = this.watch(dt);
    this.busyNow = this.talkT > 0 || this.busy(); if ((this.slow += dt) < 0.25) return;
    const on = this.judge.tick(this.slow, this.sense(w)), c = this.judge.cur; this.slow = 0;
    this.el.classList.toggle('hush', !on); this.el.classList.toggle('on', !!c);
    const dev = this.host.input.activeDevice, key = c ? `${c.verb}|${c.said ?? ''}|${dev}` : ''; if (key === this.shown) return; this.shown = key; if (!c) return;
    const [a, b] = c.said ? c.said.split('\n') : wordsOf(LESSON.get(c.verb)!, dev === 'touch' ? 'touch' : dev === 'kbm' ? 'keys' : 'pad', this.glyph);
    this.el.innerHTML = `<p>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</p>`;
  }
}

export class GhostThumbs {
  readonly el = document.createElement('div');
  private t = 0; private live = false;
  private done = store<boolean>('t74.ghost', false);
  constructor(private host: UiHost) {
    this.el.className = 'u-ghost';
    this.el.innerHTML = '<div class="gh-move"><i></i><span>Move</span></div><div class="gh-look"><i></i><span>Look</span></div>';
    addEventListener('pointerdown', (e: PointerEvent) => {
      if (!this.live) return;
      const side = e.clientX < innerWidth / 2 ? 'move' : 'look';
      this.el.querySelector(`.gh-${side}`)!.classList.add('gone');
      if (this.el.querySelectorAll('.gone').length === 2) this.finish();
    }, { capture: true });
  }
  private finish() { this.live = false; this.el.classList.remove('on'); this.done.set(true); }
  /** playing: the player has control (not a cutscene, menu or the title). */
  update(dt: number, playing: boolean) {
    if (this.done.get() || this.host.input.activeDevice !== 'touch') { if (this.live) this.finish(); return; }
    if (!playing) { this.el.classList.remove('on'); return; }
    this.t += dt;
    if (!this.live && this.t > 1.2) { this.live = true; this.el.classList.add('on'); }
    if (this.live && this.t > 7.2) this.finish();   /* GTA and RDR2 never label the sticks: a few seconds on the first run, then gone */
  }
}

export class WitnessMarks {
  readonly el = document.createElement('div');
  private marks = new Map<string, { who: HTMLElement; box: HTMLElement | null }>();
  /** over whoever the job sends him to talk to */
  private goal: HTMLElement | null = null;
  constructor(private host: UiHost) { this.el.className = 'u-witness'; }

  update() {
    const ws = this.host.witnesses?.() ?? [], goal = this.host.talkMark?.() ?? null;
    if (goal && !this.goal) { this.goal = document.createElement('div'); this.goal.className = 'wt-who wt-goal'; this.goal.innerHTML = '<i></i>'; this.el.append(this.goal); } else if (!goal && this.goal) { this.goal.remove(); this.goal = null; }
    if (goal && this.goal) this.place(this.goal, goal.x, goal.y + 2.05, goal.z);
    const seen = new Set<string>();
    // where they are running to: one mark for each phone or radio car, the three nearest, a word only where it has room (eight
    // witnesses wrote PAYPHONE over PAYPHONE), and nothing at the frame's edge: the minimap has those (a lone red square sat
    // under the subtitles and said nothing)
    const me = this.host.player(), taken = new Set<string>(), words: { x: number; y: number }[] = [], marked = new Set<string>();
    for (const w of ws.filter((q) => q.to).sort((p, q) => Math.hypot(p.to!.x - me.x, p.to!.z - me.z) - Math.hypot(q.to!.x - me.x, q.to!.z - me.z))) {
      const k = `${Math.round(w.to!.x)},${Math.round(w.to!.z)}`; if (taken.has(k) || taken.size >= 3) continue; taken.add(k); marked.add(w.id);
    }
    for (const w of ws) {
      seen.add(w.id);
      let m = this.marks.get(w.id);
      if (!m) {
        const who = document.createElement('div'); who.className = 'wt-who'; who.innerHTML = '<i></i>';
        const box = w.to ? document.createElement('div') : null; if (box) { box.className = `wt-box ${w.to!.kind}`; box.innerHTML = `<i></i><span>${w.to!.kind === 'unit' ? 'Radio car' : w.to!.kind === 'payphone' ? 'Payphone' : 'Call box'}</span>`; }
        this.el.append(who, ...(box ? [box] : [])); m = { who, box }; this.marks.set(w.id, m);
      }
      this.place(m.who, w.x, w.y + 2.05, w.z);
      if (m.box && w.to) {
        const at = marked.has(w.id) ? this.place(m.box, w.to.x, (w.to.y ?? w.y) + 1.6, w.to.z) : null;
        m.box.classList.toggle('hid', !at); if (at) { const room = !words.some((q) => Math.abs(q.x - at.x) < 110 && Math.abs(q.y - at.y) < 18); m.box.classList.toggle('mute', !room); if (room) words.push(at); }
         m.box.classList.toggle('calling', w.state === 'calling'); }
    }
    for (const [id, m] of this.marks) if (!seen.has(id)) { m.who.remove(); m.box?.remove(); this.marks.delete(id); }
  }
  /** Over the point when it is on screen; else out of sight. */
  private place(el: HTMLElement, x: number, y: number, z: number) {
    const p = this.host.project?.(x, y, z) ?? null, pad = 28;
    if (!p || p.x < pad || p.x > innerWidth - pad || p.y < pad || p.y > innerHeight - pad) { el.style.transform = 'translate(-100px,-100px)'; return null; }
    el.style.transform = `translate(${p.x}px, ${p.y}px)`; return p;
  }
}

/**
 * A dropped or disarmed gun on the ground (oversight, from gameplay's visual smoke): a small dark shape in the road is easy
 * to miss on a phone. Within 8 m of the player a thin cream diamond sits over it, fading with distance; inside 3 m the gun's
 * name shows in caps under it. The context button carries the verb ("Pick up .22"); this only says where.
 */
export class PickupMarks {
  readonly el = document.createElement('div');
  private marks = new Map<string, HTMLElement>();
  constructor(private host: UiHost) { this.el.className = 'u-pickups'; }
  update() {
    const list = this.host.pickups?.() ?? [], me = this.host.player(), seen = new Set<string>();
    for (const g of list) {
      const d = Math.hypot(g.x - me.x, g.z - me.z); if (d > 8 || me.inVehicle) continue;
      const p = this.host.project?.(g.x, g.y + 0.15, g.z); if (!p) continue; // on the item (engine 6d9bbe81: y is the surface + 5 cm)
      seen.add(g.id);
      let m = this.marks.get(g.id);
      if (!m) { m = document.createElement('div'); m.className = 'pk'; m.innerHTML = `<i></i><span>${esc(g.label)}</span>`; this.el.appendChild(m); this.marks.set(g.id, m); }
      m.style.transform = `translate(${p.x}px, ${p.y}px)`; m.style.opacity = (1 - Math.max(0, d - 3) / 5).toFixed(2); m.classList.toggle('near', d < 3);
    }
    for (const [id, m] of this.marks) if (!seen.has(id)) { m.remove(); this.marks.delete(id); }
  }
}
