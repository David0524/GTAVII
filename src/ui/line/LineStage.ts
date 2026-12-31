/**
 * Draws the one line over whatever screen is in front, on a canvas above the menus (it takes no clicks). The screens know nothing of it:
 * it reads where their items stand (STOPS) and puts its stops there. A change starts from the shape the line has at that moment, so it can
 * be cut short at any time. It draws only in frames where something moved.
 */
import { LOOK, ease, leadColor } from './look';
import { N, arc, between, bezier, clamp, elbow, even, level, type Pt } from './pose';

export interface LineHost { /** the screen in front: 'title', 'hub:settings', … or null for none */ front(): string | null; lead(): string; calm(): boolean; /** the way on the map, in the window's pixels */ way?(): { pts: number[][]; at: [number, number]; yaw: number } | null; /** the map leaves its own way out while the line is it */ takesWay?(yes: boolean, along: number[][]): void; ring?(): { hp: number; breath: number } | null }
const foot0 = (H: number) => H - 100;
interface Mark { x: number; y: number; big: boolean; goal?: boolean }

/** the list whose rows are the stops of the upright, per page of the pause menu */
const STOPS: Record<string, string> = {
  'hub:settings': '.st-groups button', 'hub:record': '.rc-pages button', 'hub:paper': '.np-pages button', 'hub:saves': '.sv-profiles .sv-prof, .sv-me button',
  'hub:help': '.hp-nav button', 'hub:pockets': '.pk-zh', 'hub:cars': '.mc-row',
};
/** pages with a material: there the line is old paint and shows wear once it stands still */
const WORN = new Set(['hub:settings', 'hub:record', 'hub:saves', 'hub:paper']);
/** words over the picture of the street, beside a piece of line: [the rows, the whole block] */
const BESIDE: Record<string, [string, string]> = { answers: ['.u-choices .ch-btn', '.u-choices .ch-wrap'], cart: ['.u-vendor :is(.vc-row, .vc-leave)', '.u-vendor .vc-card'], travel: ['.u-travel :is(.tv-row, .tv-leave)', '.u-travel .tv-top'] };
/** a line down the middle: what you look at on the left, the choices as its stops on the right */
const MIDDLE: Record<string, string> = { clothes: '.u-clothes .cs-slots button', garage: '.u-garage .gr-job', carlot: '.u-carlot .lot-row', home: '.u-home .hm-card' };
/** where the line leaves the road in the title's picture (1920x1080), see tools/ui/design/titlerain.py */
const ROAD: [number, number][] = [[985, 880], [994, 880], [1002, 880], [1010, 880]];

export class LineStage {
  readonly canvas = document.createElement('canvas');
  private g = this.canvas.getContext('2d')!;
  private front: string | null = null; private from: Pt[] | null = null; private now: Pt[] | null = null;
  private since = 0; private go = 1; private shown = 0; private t = 0; private wear = 0; private drawn = '';
  private disc = { x: 0, y: 0, vx: 0, vy: 0, on: false };
  private worn: CanvasPattern | null = null;
  /** design unit in CSS pixels, and the sheet in units */
  u = 1; W = 1920; H = 1080;

  constructor(private host: LineHost, base: string) {
    this.canvas.className = 'ln-stage'; this.canvas.setAttribute('aria-hidden', 'true'); document.body.appendChild(this.canvas);
    const im = new Image(); im.onload = () => { this.worn = this.g.createPattern(im, 'repeat'); this.drawn = ''; }; im.src = `${base}ui/line/worn.webp`;
    addEventListener('resize', () => this.fit()); this.fit();
  }

  fit() {
    const w = innerWidth, h = innerHeight, r = document.documentElement; this.u = Math.min(w / 1920, h / 1080); this.W = w / this.u; this.H = h / this.u;
    const d = Math.min(devicePixelRatio || 1, 2); this.canvas.width = Math.round(w * d); this.canvas.height = Math.round(h * d);
    // phones keep their own layout: a 1080 sheet would be unreadable there
    const sheet = !document.body.classList.contains('touch') && h >= 480; r.classList.toggle('line', sheet); r.style.setProperty('--ln-zoom', this.u.toFixed(4)); r.style.setProperty('--ln-w', `${this.W.toFixed(1)}px`); r.style.setProperty('--ln-h', `${this.H.toFixed(1)}px`); r.style.setProperty('--ln-s', Math.max(this.W / 1920, this.H / 1080).toFixed(4));
    this.from = null; this.go = 1; this.drawn = '';
  }

  /** the middle of an element, in units */
  private at(e: Element) { const b = e.getBoundingClientRect(); return { x: (b.left + b.width / 2) / this.u, y: (b.top + b.height / 2) / this.u, l: b.left / this.u, seen: b.height > 0 && b.width > 0 }; }

  /** the player's arrow over the line on the map */
  private loop: { x: number; y: number; r: number; hp: number; breath: number } | null = null; private hp = 1;
  private lastCard = 0; private bars: CanvasPattern | null = null;
  private me: { x: number; y: number; yaw: number } | null = null;

  private pose(front: string): { p: Pt[]; marks: Mark[]; chosen: Mark | null; bare?: boolean } {
    const { W, H } = this, w = LOOK.width, marks: Mark[] = []; let chosen: Mark | null = null;
    const add = (m: Mark) => { marks.push(m); if (m.big) chosen = m; };
    this.me = null; this.loop = null;
    if (front === 'phone') { // the cord comes in from the left and lies round the dial (public/ui/line/phone.webp: middle 470, 560; the picture hangs on the left edge)
      const s = Math.max(W / 1920, H / 1080), cx = 470 * s, cy = 560 * s + (H - 1080 * s) / 2, r = 364 * s, w2 = 40 * s;
      return { p: even([[-w2, cy + r, w2], [cx, cy + r, w2], ...arc(cx, cy, r, 90, -246, w2, 120)]), marks, chosen };
    }
    if (front === 'shop') { // a stripe in the counter: along the foot of the row, and round the plate he is looking at
      const cards = [...document.querySelectorAll('.u-shop .sh-card')], c = (cards.find((e) => e.classList.contains('is-focus')) ?? cards[this.lastCard] ?? cards[0]) as HTMLElement | undefined, art = c?.querySelector('.art'); this.lastCard = Math.max(0, cards.indexOf(c!));
      const w2 = 34; if (!art) return { p: level(H - 330, W, w2), marks, chosen, bare: true };
      const b = art.getBoundingClientRect(), r = b.width / 2 / this.u + 26, D = this.disc, m = { x: (b.left + b.width / 2) / this.u, y: (b.top + b.height / 2) / this.u, big: true }, x = D.on ? D.x : m.x, y = D.on ? D.y : m.y, foot = y + r, turn = W - 60;
      return { p: even([[-w2, foot, w2], [x, foot, w2], ...arc(x, y, r, 90, -270, w2, 90), ...(x + r < turn - 130 ? [[turn - 120, foot, w2] as Pt, ...arc(turn - 120, foot - 120, 120, 90, 0, w2, 30), [turn, -w2, w2] as Pt] : [[W + w2, foot, w2] as Pt])]), marks, chosen: m, bare: true };
    }
    if (front === 'pass') { const y = H - 150, r = 118, x = W - 470; return { p: even([[-w, y, w], [x, y, w], ...arc(x, y - r, r, 90, -270, w, 120)]), marks: [{ x, y: y - r, big: true }], chosen: { x, y: y - r, big: true } }; }
    if (front === 'play') { // in from the left, and round the small map: what is there of the loop is what is left of him
      const e = document.querySelector('.u-hud .t74-minimap'), r = this.host.ring?.() ?? { hp: 1, breath: 1 }; if (!e) return { p: level(foot0(H), W, 22), marks, chosen };
      const b = e.getBoundingClientRect(), x = (b.left + b.width / 2) / this.u, y = (b.top + b.height / 2) / this.u, R = b.width / 2 / this.u + 10, d = r.hp - this.hp; this.hp = Math.abs(d) < .002 ? r.hp : this.hp + d * .16;
      this.loop = { x, y, r: R, hp: this.hp, breath: r.breath };
      return { p: even([[-22, y + R, 22], [x, y + R, 22], ...arc(x, y, R, 90, 90 - 360 * Math.max(.004, this.hp), 22, 110)]), marks, chosen };
    }
    if (front === 'wait') { // the evening as a road: he is at the near end, the hour he waits for is the far stop, and every whole hour between has one
      const e = document.querySelector('.u-wait.modal-open'), y = this.H * .6, h = Number((e as HTMLElement | null)?.dataset.hours ?? 0), a = 118, b = W - 320;
      chosen = { x: a, y, big: true }; marks.push(chosen); for (let i = 1; i < h - .2 && i < 24; i++) marks.push({ x: a + (b - a) * i / h, y, big: false }); marks.push({ x: b, y, big: false, goal: true });
      return { p: level(y, W, w), marks, chosen };
    }
    if (front === 'sleep') { const x = 150, y = H - 150, rows = [...document.querySelectorAll('.u-sleep .ts-opt')], on = rows.find((r) => r.classList.contains('is-focus') || r.querySelector('.is-focus')) ?? rows[0]; for (const r of rows) add({ x, y: this.at(r).y, big: r === on }); return { p: elbow(x, y, W, w, 110), marks, chosen }; }
    if (BESIDE[front]) { // up from the street, a stop for each
      const [sel, all] = BESIDE[front], x = 118, rows = [...document.querySelectorAll(sel)], top = document.querySelector(all), on = rows.find((r) => r.classList.contains('is-focus')) ?? rows[0]; for (const r of rows) add({ x, y: this.at(r).y, big: r === on });
      return { p: even([[x, H + 34, 34], [x, top ? top.getBoundingClientRect().top / this.u : front === 'travel' ? -34 : H * .5, 34]]), marks, chosen };
    }
    if (MIDDLE[front]) { // in the garage it turns off under the car
      const rows = [...document.querySelectorAll(MIDDLE[front])], x = (rows[0] ? this.at(rows[0]).l : W * .55) - 74, on = rows.find((r) => r.classList.contains('is-focus')) ?? rows.find((r) => r.matches('.on, .sel')); for (const r of rows) { const y = this.at(r).y; if (y > 40 && y < H - 60) add({ x, y, big: r === on }); }
      return { p: front === 'garage' ? even([[x, -w, w], ...arc(x - 110, H - 200, 110, 0, 90, w), [-w, H - 90, w]]) : even([[x, -w, w], [x, H + w, w]]), marks, chosen };
    }
    if (front === 'leads') { const y = H * .47; for (const c of document.querySelectorAll('.u-leads .ld-card')) add({ x: this.at(c).l + 32, y, big: c.classList.contains('sel') }); return { p: level(y, W, w), marks, chosen }; }
    if (front === 'weapons') { // the wheel: a stop where each thing hangs
      const e = document.querySelector('.u-weapons .ws-wheel'), s = [...document.querySelectorAll('.u-weapons .ws-slot')], n = document.querySelectorAll('.u-weapons .ws-seg').length || 1; if (!e) return { p: level(foot0(H), W, 34), marks, chosen };
      const c = this.at(e), r = e.getBoundingClientRect().width / 2 / this.u + 20; s.forEach((q, i) => { const a = i / n * Math.PI * 2; add({ x: c.x + Math.sin(a) * r, y: c.y - Math.cos(a) * r, big: q.classList.contains('is-focus') }); });
      return { p: even([[-34, c.y + r, 34], [c.x, c.y + r, 34], ...arc(c.x, c.y, r, 90, -270, 34, 150)]), marks, chosen };
    }
    if (front === 'slips') return { p: level(H - 170, W, w), marks, chosen };
    if (front === 'end') return { p: even([[150, -w, w], [150, H + w, w]]), marks, chosen };   // down the side of the page while the names go by
    if (front === 'reel') return { p: level(H - 190, W, w), marks, chosen };
    if (front === 'hospital') { const y = H - 330, x = W * .62; return { p: even([[-26, y, 26], [x, y, 26], [x + 42, y - 100, 26], [x + 96, y + 122, 26], [x + 142, y - 40, 26], [x + 166, y, 26], [W + 26, y, 26]]), marks, chosen }; }
    if (front === 'custody') { const y = 334; return { p: even([[-w, y, w], [W * .37, y, w]]), marks, chosen }; }
    if (front === 'fail') { const y = H - 150, g = W * .42; return { p: even([[-w, y, w], [g, y, w], [g + 60, y + 34, w], [W + w, y + 34 + (W - g) * .045, w]]), marks, chosen }; }
    if (front === 'title') {
      const s = Math.max(W / 1920, H / 1080), q = ([x, y]: number[]) => [(x - 960) * s + W / 2, (y - 540) * s + H / 2], x = W - 770, r = ROAD.map(q), a = r[3];
      const p = even([...bezier(r[0], r[1], r[2], r[3], w * s, w * s, 8), ...bezier(a, [a[0] + (x - a[0]) * .62, a[1]], [x, a[1] - 38], [x, a[1] - 210], w * s, w), [x, -w, w]]);
      document.querySelectorAll('.t74-menu button').forEach((b) => { const c = this.at(b); if (c.seen) add({ x, y: c.y, big: b.classList.contains('is-focus') }); });
      return { p, marks, chosen };
    }
    const foot = H - 190, x = 150, sel = STOPS[front], rows = sel ? [...document.querySelectorAll(`.u-hub ${sel}`)].map((e) => ({ e, c: this.at(e) })).filter((r) => r.c.seen) : [];
    let p = rows.length ? elbow(x, foot, W, w, 110) : level(foot, W, w);
    const weeks = front === 'hub:business' ? [...document.querySelectorAll<HTMLElement>('.bk-weeks i')] : [];
    if (weeks.length > 1) { // eight weeks of takings: the line goes up and down with them, then round and back along the pages
      const q = weeks.map((e) => [this.at(e).x, 0, parseFloat(e.style.height) || 0]), lo = Math.min(...q.map((z) => z[2])), hi = Math.max(...q.map((z) => z[2])); for (const z of q) z[1] = 436 - 96 * (z[2] - lo) / Math.max(1, hi - lo);
      const e = W - 56, r = 110, last = q[q.length - 1], wave: Pt[] = [[-w, q[0][1], w], [q[0][0], q[0][1], w]]; for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], m = (a[0] + b[0]) / 2; wave.push(...bezier([a[0], a[1]], [m, a[1]], [m, b[1]], [b[0], b[1]], w, w, 24)); }
      q.forEach((z, i) => marks.push({ x: z[0], y: z[1], big: false, goal: i === q.length - 1 })); p = even([...wave, ...arc(e - r, last[1] + r, r, -90, 0, w), ...arc(e - r, foot - r, r, 0, 90, w), [-w, foot, w]]);
    }
    if (front === 'hub:map') {
      const v = this.host.way?.(), last = [...document.querySelectorAll('.u-hub .hub-tabs button')].pop(), a = v && [v.at[0] / this.u, v.at[1] / this.u];
      const ok = !!(v && last && a![1] < foot - 70 && a![1] > 150 && a![0] > 40 && a![0] < W - 40); if (!ok) this.host.takesWay?.(false, []);
      if (ok) { // past the last page it leaves the row, bends up to where he stands, and is the way from there
        const lx = this.at(last!).x + 70, [ax, ay] = a!, out = Math.min(W - 60, Math.max(lx, ax) + 210), q = v!.pts.map((z) => [z[0] / this.u, z[1] / this.u, 20] as Pt), bend = bezier([lx, foot], [out, foot], [ax + (out - ax) * .75, ay + 40], [ax, ay], w, 20);
        p = even([[-w, foot, w], [lx, foot, w], ...bend, ...q]); this.host.takesWay?.(true, bend.filter((_, i) => i % 6 === 0).map((z) => [z[0] * this.u, z[1] * this.u, z[2] * this.u])); this.me = { x: ax, y: ay, yaw: v!.yaw };
        const e = q[q.length - 1]; marks.push({ x: e[0], y: e[1], big: false, goal: true });
      }
    }
    const at = front === 'hub:pockets' ? document.querySelector('.u-pockets .pk-item.is-focus, .u-pockets .pk-item.sel') : null;   // the pocket the chosen thing is in
    const focus = rows.find((r) => r.e.classList.contains('is-focus')) ?? rows.find((r) => r.e.classList.contains('on')) ?? (at ? rows.filter((r) => r.e.compareDocumentPosition(at) & 4 /* follows it */).pop() : undefined);
    for (const r of rows) if (r.c.y > 60 && r.c.y < foot - 120) add({ x, y: r.c.y, big: r === focus });
    document.querySelectorAll('.u-hub .hub-tabs button').forEach((b) => { const c = this.at(b); if (c.seen) { const a = b.classList.contains('active'); marks.push({ x: c.x, y: foot, big: false }); if (a) { marks.pop(); marks.push({ x: c.x, y: foot, big: true }); if (!rows.length) chosen = marks[marks.length - 1]; } } });
    return { p, marks, chosen };
  }

  update(dt: number) {
    this.t += dt; const f = document.documentElement.classList.contains('line') ? this.host.front() : null, calm = this.host.calm();
    if (f !== this.front) {
      const first = this.front === null || !this.now; this.front = f; this.since = this.t;
      if (f) { this.from = first ? null : this.now; this.go = first || calm ? 1 : 0; this.shown = first && !calm ? 0 : 1; this.wear = 0; this.disc.on = false; }
    }
    if (!f) { if (this.drawn !== 'none') { this.g.setTransform(1, 0, 0, 1, 0, 0); /* else a small screen is only wiped in part */ this.g.clearRect(0, 0, this.canvas.width, this.canvas.height); this.drawn = 'none'; this.now = null; } return; }
    const { p, marks, chosen, bare } = this.pose(f);
    this.go = calm ? 1 : Math.min(1, this.go + dt / LOOK.travel); this.shown = calm ? 1 : Math.min(1, this.shown + dt / .75);
    this.now = this.from && this.go < 1 ? between(this.from, p, this.go, LOOK.wave, ease) : p;
    const still = this.go >= 1 && this.shown >= 1; this.wear = WORN.has(f) && still ? (calm ? 1 : Math.min(1, this.wear + dt / .35)) : 0;
    // the disc runs along to the chosen stop on a spring
    const D = this.disc; if (chosen) { const c = chosen as Mark; if (!D.on || calm) { D.x = c.x; D.y = c.y; D.vx = D.vy = 0; D.on = true; } else { const [k, r] = LOOK.spring; for (let i = 0; i < 4; i++) { const h = Math.min(dt, .05) / 4; D.vx += ((c.x - D.x) * k - D.vx * r) * h; D.vy += ((c.y - D.y) * k - D.vy * r) * h; D.x += D.vx * h; D.y += D.vy * h; } } }
    const e = p[N - 1], lp = this.loop as { hp: number; breath: number } | null, sig = `${lp ? `${lp.hp.toFixed(3)},${lp.breath.toFixed(2)},${lp.hp < .3 && !calm ? this.t.toFixed(2) : ''}` : ''}${f}|${f === 'fail' ? Math.min(1.2, this.t - this.since).toFixed(2) : ''}|${this.me ? `${this.me.x.toFixed(1)},${this.me.y.toFixed(1)},${this.me.yaw.toFixed(2)},${e[0].toFixed(1)},${e[1].toFixed(1)}` : ''}|${this.go}|${this.shown}|${this.wear}|${this.host.lead()}|${D.x.toFixed(1)},${D.y.toFixed(1)}|${marks.map((m) => `${m.x.toFixed(0)},${m.y.toFixed(0)}${m.big ? '*' : ''}`).join()}`;
    if (sig === this.drawn) return; this.drawn = sig; this.draw(marks, !!chosen && !bare, still);
  }

  private draw(marks: Mark[], chosen: boolean, still: boolean) {
    const g = this.g, k = this.canvas.width / this.W, P = this.now!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height); g.setTransform(k, 0, 0, k, 0, 0);
    // as one shape, both edges: no seams between pieces
    const n = Math.max(2, Math.round(N * ease(this.shown))), L: number[][] = [], R: number[][] = [];
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / d, y = (b[0] - a[0]) / d, h = P[i][2] / 2; L.push([P[i][0] + x * h, P[i][1] + y * h]); R.push([P[i][0] - x * h, P[i][1] - y * h]); }
    const Q = this.loop, low = !!Q && Q.hp < .3; if (Q && this.go > .4) { // what is gone stays as a dark track; breath is the thin inner ring, only when it is short
      g.lineWidth = 22; g.strokeStyle = 'rgba(7,10,18,.66)'; g.globalAlpha = clamp((this.go - .4) / .3); g.beginPath(); g.arc(Q.x, Q.y, Q.r, 0, 7); g.stroke();
      if (Q.breath < .985) { g.lineWidth = 7; g.strokeStyle = LOOK.cream; g.beginPath(); g.arc(Q.x, Q.y, Q.r - 21, Math.PI / 2, Math.PI / 2 - Math.PI * 2 * Q.breath, true); g.stroke(); } g.globalAlpha = 1;
    }
    g.fillStyle = leadColor(this.host.lead()); g.beginPath(); L.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); for (let i = n - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath(); g.fill();
    if (this.wear > 0 && this.worn) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = this.wear; g.fillStyle = this.worn; g.fillRect(0, 0, this.W, this.H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (low && this.go >= 1) { // nearly gone: the rest of the loop comes apart into pieces, and they beat (they stand still with reduced motion)
      const w = this.host.calm() ? .5 : .5 + .5 * Math.sin(this.t * 7), n = 12, a = Math.PI * 2 / 60; g.globalCompositeOperation = 'destination-out'; g.lineWidth = 26; for (let i = 0; i < n; i++) { const q = Math.PI / 2 - (i + .7) * a * 2; g.beginPath(); g.arc(Q!.x, Q!.y, Q!.r, q, q - a * (.45 + .5 * w), true); if (q > Math.PI / 2 - Math.PI * 2 * Q!.hp) g.stroke(); } g.globalCompositeOperation = 'source-over';
    }
    if (this.front === 'custody' && this.shown >= 1) { // his line runs into theirs: the sawhorse, stripes and square stops
      const x = this.W * .37 + 12, y = 334; if (!this.bars) { const c = document.createElement('canvas'); c.width = c.height = 56; const q = c.getContext('2d')!; q.fillStyle = LOOK.cream; q.fillRect(0, 0, 56, 56); q.fillStyle = LOOK.police; for (const o of [-56, 0, 56]) { q.beginPath(); q.moveTo(o + 56, 0); q.lineTo(o + 86, 0); q.lineTo(o + 30, 56); q.lineTo(o, 56); q.fill(); } this.bars = g.createPattern(c, 'repeat'); }
      g.fillStyle = LOOK.ink; g.fillRect(x + 40, y - 26, this.W, 52); g.fillStyle = this.bars!; g.fillRect(x + 40, y - 21, this.W, 42); g.fillStyle = LOOK.ink; g.fillRect(x - 5, y - 53, 106, 106); g.fillStyle = LOOK.cream; g.fillRect(x, y - 48, 96, 96); g.fillStyle = LOOK.ink; g.fillRect(x + 26, y - 22, 44, 44);
    }
    if (this.front === 'fail') { // cut: a clean slanted gap, opened once the line is there
      const x = this.W * .42, o = 78 * ease(clamp(this.t - this.since - .7, 0, .25) * 4); if (o > 0) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(x + 30 - o + 60, 0); g.lineTo(x + 30 + o + 60, 0); g.lineTo(x + 30 + o - 60, this.H * 2); g.lineTo(x + 30 - o - 60, this.H * 2); g.fill(); g.globalCompositeOperation = 'source-over'; }
    }
    if (!still && this.go < .55) return;
    const o = this.go < 1 ? clamp((this.go - .55) / .45) : 1, dot = (x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); };
    if (this.shown < 1) return;
    for (const m of marks) if (m.goal) { dot(m.x, m.y, 27 * o, leadColor(this.host.lead())); dot(m.x, m.y, 15 * o, LOOK.ink); } else if (!m.big) dot(m.x, m.y, LOOK.stop * o, LOOK.ink);
    if (this.me) { const e = this.me; dot(e.x, e.y, 25 * o, LOOK.ink); g.save(); g.translate(e.x, e.y); g.rotate(-e.yaw); g.scale(o, o); g.fillStyle = LOOK.cream; g.beginPath(); g.moveTo(0, -16); g.lineTo(12, 12); g.lineTo(0, 5); g.lineTo(-12, 12); g.fill(); g.restore(); }
    const ring = (x: number, y: number, r = 1) => { dot(x, y, LOOK.disc * o * r, LOOK.cream); dot(x, y, LOOK.hole * o * r, LOOK.ink); };
    const row = marks.filter((m) => m.big); if (row.length > 1) ring(row[row.length - 1].x, row[row.length - 1].y, .8);   // the page you are on, while the choice is in its list
    if (chosen) ring(this.disc.x, this.disc.y);
  }
}
