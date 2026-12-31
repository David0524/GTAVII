/**
 * Draws the one line over whatever screen is in front, on a canvas above the menus (it takes no clicks). The screens know nothing of it:
 * it reads where their items stand (STOPS) and puts its stops there. A change starts from the shape the line has at that moment, so it can
 * be cut short at any time. It draws only in frames where something moved.
 */
import { LOOK, ease, leadColor } from './look';
import { N, between, bezier, clamp, elbow, even, level, type Pt } from './pose';

export interface LineHost { /** the screen in front: 'title', 'hub:settings', … or null for none */ front(): string | null; lead(): string; calm(): boolean }
interface Mark { x: number; y: number; big: boolean }

/** the list whose rows are the stops of the upright, per page of the pause menu */
const STOPS: Record<string, string> = {
  'hub:settings': '.st-groups button', 'hub:record': '.rc-pages button', 'hub:paper': '.np-pages button', 'hub:saves': '.sv-profiles .sv-prof, .sv-me button',
  'hub:help': '.hp-nav button', 'hub:pockets': '.pk-zh',
};
/** pages with a material: there the line is old paint and shows wear once it stands still */
const WORN = new Set(['hub:settings', 'hub:record', 'hub:saves', 'hub:paper']);
/** where the line leaves the road in the title's picture (1920x1080), see tools/ui/design/titlerain.py */
const ROAD: [number, number][] = [[985, 880], [994, 880], [1002, 880], [1010, 880]];

export class LineStage {
  readonly canvas = document.createElement('canvas');
  private g = this.canvas.getContext('2d')!;
  private front: string | null = null; private from: Pt[] | null = null; private now: Pt[] | null = null;
  private go = 1; private shown = 0; private t = 0; private wear = 0; private drawn = '';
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
    const sheet = !document.body.classList.contains('touch') && h >= 480; r.classList.toggle('line', sheet); r.style.setProperty('--ln-zoom', this.u.toFixed(4)); r.style.setProperty('--ln-w', `${this.W.toFixed(1)}px`); r.style.setProperty('--ln-h', `${this.H.toFixed(1)}px`);
    this.from = null; this.go = 1; this.drawn = '';
  }

  /** the middle of an element, in units */
  private at(e: Element) { const b = e.getBoundingClientRect(); return { x: (b.left + b.width / 2) / this.u, y: (b.top + b.height / 2) / this.u, l: b.left / this.u, seen: b.height > 0 && b.width > 0 }; }

  private pose(front: string): { p: Pt[]; marks: Mark[]; chosen: Mark | null } {
    const { W, H } = this, w = LOOK.width, marks: Mark[] = []; let chosen: Mark | null = null;
    const add = (m: Mark) => { marks.push(m); if (m.big) chosen = m; };
    if (front === 'title') {
      const s = Math.max(W / 1920, H / 1080), q = ([x, y]: number[]) => [(x - 960) * s + W / 2, (y - 540) * s + H / 2], x = W - 770, r = ROAD.map(q), a = r[3];
      const p = even([...bezier(r[0], r[1], r[2], r[3], w * s, w * s, 8), ...bezier(a, [a[0] + (x - a[0]) * .62, a[1]], [x, a[1] - 38], [x, a[1] - 210], w * s, w), [x, -w, w]]);
      document.querySelectorAll('.t74-menu button').forEach((b) => { const c = this.at(b); if (c.seen) add({ x, y: c.y, big: b.classList.contains('is-focus') }); });
      return { p, marks, chosen };
    }
    const foot = H - 190, x = 150, sel = STOPS[front], rows = sel ? [...document.querySelectorAll(`.u-hub ${sel}`)].map((e) => ({ e, c: this.at(e) })).filter((r) => r.c.seen) : [];
    const p = rows.length ? elbow(x, foot, W, w, 110) : level(foot, W, w);
    const focus = rows.find((r) => r.e.classList.contains('is-focus')) ?? rows.find((r) => r.e.classList.contains('on'));
    for (const r of rows) if (r.c.y > 60 && r.c.y < foot - 120) add({ x, y: r.c.y, big: r === focus });
    document.querySelectorAll('.u-hub .hub-tabs button').forEach((b) => { const c = this.at(b); if (c.seen) { const a = b.classList.contains('active'); marks.push({ x: c.x, y: foot, big: false }); if (a) { marks.pop(); marks.push({ x: c.x, y: foot, big: true }); if (!rows.length) chosen = marks[marks.length - 1]; } } });
    return { p, marks, chosen };
  }

  update(dt: number) {
    this.t += dt; const f = document.documentElement.classList.contains('line') ? this.host.front() : null, calm = this.host.calm();
    if (f !== this.front) {
      const first = this.front === null || !this.now; this.front = f;
      if (f) { this.from = first ? null : this.now; this.go = first || calm ? 1 : 0; this.shown = first && !calm ? 0 : 1; this.wear = 0; this.disc.on = false; }
    }
    if (!f) { if (this.drawn !== 'none') { this.g.clearRect(0, 0, this.canvas.width, this.canvas.height); this.drawn = 'none'; this.now = null; } return; }
    const { p, marks, chosen } = this.pose(f);
    this.go = calm ? 1 : Math.min(1, this.go + dt / LOOK.travel); this.shown = calm ? 1 : Math.min(1, this.shown + dt / .75);
    this.now = this.from && this.go < 1 ? between(this.from, p, this.go, LOOK.wave, ease) : p;
    const still = this.go >= 1 && this.shown >= 1; this.wear = WORN.has(f) && still ? (calm ? 1 : Math.min(1, this.wear + dt / .35)) : 0;
    // the disc runs along to the chosen stop on a spring
    const D = this.disc; if (chosen) { const c = chosen as Mark; if (!D.on || calm) { D.x = c.x; D.y = c.y; D.vx = D.vy = 0; D.on = true; } else { const [k, r] = LOOK.spring; for (let i = 0; i < 4; i++) { const h = Math.min(dt, .05) / 4; D.vx += ((c.x - D.x) * k - D.vx * r) * h; D.vy += ((c.y - D.y) * k - D.vy * r) * h; D.x += D.vx * h; D.y += D.vy * h; } } }
    const sig = `${f}|${this.go}|${this.shown}|${this.wear}|${this.host.lead()}|${D.x.toFixed(1)},${D.y.toFixed(1)}|${marks.map((m) => `${m.x.toFixed(0)},${m.y.toFixed(0)}${m.big ? '*' : ''}`).join()}`;
    if (sig === this.drawn) return; this.drawn = sig; this.draw(marks, !!chosen, still);
  }

  private draw(marks: Mark[], chosen: boolean, still: boolean) {
    const g = this.g, k = this.canvas.width / this.W, P = this.now!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.canvas.width, this.canvas.height); g.setTransform(k, 0, 0, k, 0, 0);
    // as one shape, both edges: no seams between pieces
    const n = Math.max(2, Math.round(N * ease(this.shown))), L: number[][] = [], R: number[][] = [];
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / d, y = (b[0] - a[0]) / d, h = P[i][2] / 2; L.push([P[i][0] + x * h, P[i][1] + y * h]); R.push([P[i][0] - x * h, P[i][1] - y * h]); }
    g.fillStyle = leadColor(this.host.lead()); g.beginPath(); L.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); for (let i = n - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath(); g.fill();
    if (this.wear > 0 && this.worn) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = this.wear; g.fillStyle = this.worn; g.fillRect(0, 0, this.W, this.H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (!still && this.go < .55) return;
    const o = this.go < 1 ? clamp((this.go - .55) / .45) : 1, dot = (x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); };
    if (this.shown < 1) return;
    for (const m of marks) if (!m.big) dot(m.x, m.y, LOOK.stop * o, LOOK.ink);
    const ring = (x: number, y: number, r = 1) => { dot(x, y, LOOK.disc * o * r, LOOK.cream); dot(x, y, LOOK.hole * o * r, LOOK.ink); };
    const row = marks.filter((m) => m.big); if (row.length > 1) ring(row[row.length - 1].x, row[row.length - 1].y, .8);   // the page you are on, while the choice is in its list
    if (chosen) ring(this.disc.x, this.disc.y);
  }
}
