/**
 * Teaching on touch (gameplay's onboarding audit, docs/gameplay_onboarding_audit.md): a phone has no prompt strip, so
 * the verbs have to be taught where they're needed. Three pieces, all Design A, all quiet:
 *  - TeachCards: one short card at a time, at the moment of need (gameplay `teach {verb}`, narrative objective
 *    `teach` fields through the engine), held until the verb is done or 12 s pass (then it may come back next time),
 *    never while someone is talking, at most two lines. A verb is taught at most 3 times per profile.
 *  - GhostThumbs: the first 10 s of play on touch, a ghost thumb circles where the floating stick lives and a ghost
 *    swipe crosses the look side, each gone as soon as that side is touched. Once per profile.
 *  - WitnessMarks: a witness running for a call box (gameplay `witness heading`), marked over his head with a thin
 *    red tick and a line of travel to the box, which gets its own mark; "calling" pulses the box; filed clears both.
 * GTA V's prologue and RDR2's chapter 1 teach the same way: one verb, at the moment, then out of the way.
 */
import type { UiHost } from '../../shared/uiHost';
import type { UiEvents } from '../../shared/uiEvents';
import { esc } from '../util';

/** Default copy (gameplay's suggestions); a `teach` event's own text wins. Touch wording; pads/keys get their own. */
// narrative's copy (2026-12-02): line 1 the plain instruction, line 2 (after \n) a dry period aside; each <= 45 chars
const TOUCH_COPY: Record<string, string> = {
  move: 'Drag on the left to walk.',
  look: 'Drag on the right to look around.',
  sprint: 'Push to the rim to run.',
  talk: 'Tap the button to talk.',
  alt_talk: 'Hold to mouth off.\nNew Yorkers mouth back.',
  wait: 'Tap Wait to let the clock run.\nShops close. Streets change.',
  melee: 'Tap to punch.',
  heavy: 'Hold for a heavy blow.\nIt staggers a man. Then he\'s open.',
  disarm: 'Stagger a gunman, then hold:\na heavy blow knocks the gun loose.',
  pick_up: 'Pick it up before he does.',
  lock_on: 'Tap a man to lock on. Then Fire.',
  cover: 'Tap Cover by a wall or a car.\nBrick stops bullets. Glass doesn\'t.',
  enter_car: 'Tap the button by the door to get in.',
  drive: 'Slide up the pedal for more gas.\nHold Brake at a stop to reverse.',
  exit: 'Hold Exit to bail out at speed.',
  follow: 'Keep him in sight. Not too close.\nLet the crowd hide you.',
  witness: 'He\'s running for the call box.\nStop him, pay him, or let him call.',
  heat: 'Get out of their sight. Stay out.\nCorners, doorways, the subway.',
  crouch: 'Tap Crouch to stay out of sight.\nHang back. Let him lead.',
  photo: 'Frame him, then hold the shutter.\nCloser is clearer. Too close is caught.',
};
/** Pads and keys: the same beats, the control named by its prompt glyph where it helps. */
const PAD_COPY: Record<string, string> = {
  move: '{move} to walk.',
  look: '{look} to look around.',
  sprint: 'Hold {sprint} to run.',
  talk: 'Press {use} to talk.',
  alt_talk: 'Hold {use} to mouth off.',
  melee: 'Press {melee} to punch.',
  heavy: 'Hold {melee} for a heavy blow.',
  lock_on: 'Aim to lock on. Then Fire.',
  cover: 'Press {cover} by a wall or a car.',
  enter_car: 'Press {vehicle} by the door to get in.',
  drive: '{drive} to drive.',
  crouch: 'Press {crouch} to stay out of sight.',
  photo: 'Free camera to frame him, then hold the shutter.',
};
/** narrative's own words (content/ui/lessons.json): they win over the ones above */
interface Lesson { verb: string; keys?: string; pad?: string; touch?: string; second?: string; off?: string }
const LESSONS = new Map(((Object.values(import.meta.glob('/content/ui/lessons.json', { eager: true, import: 'default' }))[0] as { lessons?: Lesson[] } | undefined)?.lessons ?? []).map((l) => [l.verb, l]));
/** Earlier names for the same verbs (UI d96c056f), kept so either spelling works. */
const ALIAS: Record<string, string> = { mouthOff: 'alt_talk', armed: 'lock_on', lock: 'lock_on' };
const MAX_TIMES = 3, HOLD_S = 8, /** the same card does not come straight back (GTA: once, then out of the way) */ AGAIN_S = 90;

function store<T>(key: string, init: T): { get(): T; set(v: T): void } {
  return {
    get() { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) as T : init; } catch { return init; } },
    set(v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode: teach again next session */ } },
  };
}

export class TeachCards {
  readonly el = document.createElement('div');
  private cur: { verb: string; t: number; hold: number; step?: boolean } | null = null;
  private queue: UiEvents['teach'][] = [];
  private talkT = 0;
  private last = new Map<string, number>();
  private seen = store<Record<string, number>>('t74.teach', {});
  constructor(private host: UiHost) {
    this.el.className = 'u-teach';
    host.on('teach', (e) => this.teach(e));
    host.on('subtitle', (e) => { if (e.channel === 'scene') this.talkT = Math.max(this.talkT, (e.seconds ?? 3) + 0.4); });
    host.on('choices', () => { this.talkT = Math.max(this.talkT, 4); });
  }

  /** The step has changed: what the last one taught is dropped, not kept (the card about waiting stood there while a man held up the desk) */
  stepOver(next: readonly string[]) {
    const old = (e: { verb: string }) => (e as { step?: boolean }).step === true && !next.includes(e.verb);
    this.queue = this.queue.filter((q) => !old(q)); if (this.cur?.step && !next.includes(this.cur.verb)) this.close();
  }
  /** Queue a verb (also the objective's `teach` field, through GameHud). */
  push(e: UiEvents['teach']) { this.teach(e); }
  /** A plain line in the help box (the objective's period hint): queued like a verb, never counted. */
  say(text: string, seconds = 9) { this.queue.push({ verb: `say:${text}`, text, seconds } as UiEvents['teach'] & { seconds: number }); }
  private teach(e: UiEvents['teach']) {
    if (e.done) { // the verb was performed: retire the card (and count it learned)
      if (this.cur?.verb === e.verb) this.close(true);
      this.queue = this.queue.filter((q) => q.verb !== e.verb);
      return;
    }
    if (e.verb.startsWith('say:')) { if (!this.queue.some((q) => q.verb === e.verb)) this.queue.push(e); return; }
    if (performance.now() - (this.last.get(e.verb) ?? -1e9) < AGAIN_S * 1000) return;
    const n = this.seen.get()[e.verb] ?? 0;
    if (n >= MAX_TIMES || this.cur?.verb === e.verb || this.queue.some((q) => q.verb === e.verb)) return;
    this.queue.push(e);
  }

  /** "{use}" → the key or button the player has for it now, so the card never names a control he can't find. */
  private named(text: string) {
    const inp = this.host.input, pad = inp.activeDevice !== 'kbm';
    return text.replace(/\{(\w+)\}/g, (_m, a: string) => a === 'move' ? (pad ? 'Left stick' : 'W A S D') : a === 'look' ? (pad ? 'Right stick' : 'Move the mouse') : a === 'drive' ? (pad ? 'Squeeze the right trigger' : 'Hold W')
      : inp.glyph(a as Parameters<typeof inp.glyph>[0], pad ? 'pad' : 'mouse')?.replace(/^(Shift|Control|Alt)(Left|Right)$/, (_k, m: string) => (m === 'Control' ? 'Ctrl' : m)) ?? a.charAt(0).toUpperCase() + a.slice(1));
  }

  private open(e: UiEvents['teach']) {
    const touch = this.host.input.activeDevice === 'touch';
    const v = ALIAS[e.verb] ?? e.verb;
    const aside = TOUCH_COPY[v]?.split('\n')[1], L = LESSONS.get(v), own = L && (touch ? L.touch : this.host.input.activeDevice === 'kbm' ? L.keys : L.pad);
    const copy = own ? `${own}${L.second ? `\n${L.second}` : ''}` : e.text ?? (touch ? TOUCH_COPY[v] : PAD_COPY[v] ? `${PAD_COPY[v]}${aside ? `\n${aside}` : ''}` : TOUCH_COPY[v]);
    const text = copy && this.named(copy);
    if (!text) return;
    this.last.set(e.verb, performance.now());
    if (!e.verb.startsWith('say:')) { const s = this.seen.get(); s[e.verb] = (s[e.verb] ?? 0) + 1; this.seen.set(s); }
    this.cur = { verb: e.verb, t: 0, hold: (e as { seconds?: number }).seconds ?? HOLD_S, step: (e as { step?: boolean }).step };
    const [l1, l2] = text.split('\n');
    this.el.innerHTML = `<p>${esc(l1)}${l2 ? `<small>${esc(l2)}</small>` : ''}</p>`;
    this.el.classList.add('on');
  }
  private close(learned = false) {
    if (learned && this.cur) { const s = this.seen.get(); s[this.cur.verb] = MAX_TIMES; this.seen.set(s); }
    this.cur = null; this.el.classList.remove('on');
  }

  update(dt: number) {
    this.talkT = Math.max(0, this.talkT - dt);
    // never over dialogue: hide while a line plays, keep the clock stopped
    this.el.classList.toggle('hush', this.talkT > 0);
    if (this.talkT > 0) return;
    if (this.cur) { this.cur.t += dt; if (this.cur.t > this.cur.hold) this.close(); return; }
    const next = this.queue.shift(); if (next) this.open(next);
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
  constructor(private host: UiHost) { this.el.className = 'u-witness'; }

  update() {
    const ws = this.host.witnesses?.() ?? [];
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
