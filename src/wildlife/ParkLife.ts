/**
 * Squirrels and sparrows of the squares (vegetation stream, 2026-12-30). The sim has none, so they live here, on the screen only: they never
 * touch the sim or its random numbers. Each works out of one tree. Views have the shape of the sim's animals and go to Beasts and Pigeons.
 *
 *   TreeField plants it (parkLife.plant); each frame parkLife.update(dt, camera, people), then draw parkLife.squirrels and parkLife.sparrows.
 *
 * Squirrel: bounds a few meters, stops, noses the grass, sits up with something in its paws; from people nearer than 4 m it runs for its trunk,
 * climbs the far side and waits, then comes down head first. Sparrows: six to ten hopping and pecking on the walk, up into a crown together at 3 m.
 */
import type { Trunk } from './trunks';
import type { BeastView } from './Beasts';
import type { AnimalView } from './Pigeons';

export interface Person { x: number; z: number; alive?: boolean }
interface Squirrel extends BeastView { /** who frightens it, looked for every eighth frame */ fear: Person | null; climb: number; spin: number; home: Trunk; /** on the trunk: angle round it, height */ a: number; h: number; tx: number; tz: number; toH: number; t: number; pause: number }
interface Sparrow extends AnimalView { group: Group; tx: number; tz: number; t: number; hop: number; fx: number; fy: number; fz: number; gx: number; gy: number; gz: number; u: number; dur: number }
interface Group { scared: boolean; tree: Trunk; x: number; z: number; mode: 'ground' | 'up' | 'crown' | 'down'; t: number; birds: Sparrow[] }
type Ground = (x: number, z: number) => boolean;
const OFF = typeof location !== 'undefined' && location.search.includes('vegnew=0');
const AWAKE = 95, TAU = Math.PI * 2;
/** hours a day animals are about: squirrels and sparrows both sleep at night */
export const awake = (hour: number) => hour > 5.2 && hour < 20.3;

export class ParkLife {
  squirrels: Squirrel[] = []; sparrows: Sparrow[] = []; private all: Squirrel[] = []; private groups: Group[] = []; private trees: Trunk[] = [];
  private lawn: Ground = () => true; private y: (x: number, z: number) => number = () => 0; private seed = 74; private near: Person[] = []; private tick = 0;
  private rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  private span(a: number, b: number) { return a + (b - a) * this.rnd(); }

  /** trees: trunks of the parks · lawn: grass here? · y: height of the ground */
  plant(trees: Trunk[], lawn: Ground, y: (x: number, z: number) => number) {
    this.trees = trees; this.lawn = lawn; this.y = y; this.all = []; this.groups = []; const homes: Trunk[] = [], walks: Trunk[] = []; let id = 1;
    // from the big plane in the middle of Madison Square's west lawn outward, so that it surely has its squirrel
    for (const t of [...trees].sort((a, b) => Math.hypot(a.x - 53, a.z + 152) - Math.hypot(b.x - 53, b.z + 152))) {
      if (t.top > 3 && this.grassy(t) && homes.every((h) => Math.hypot(h.x - t.x, h.z - t.z) > 17)) {
        homes.push(t); const a = this.span(0, TAU), n = this.rnd() < 0.3 ? 2 : 1; for (let k = 0; k < n; k++) this.all.push({ id: id++, species: 'squirrel', x: t.x + Math.cos(a + k * 2) * 2, y: 0, z: t.z + Math.sin(a + k * 2) * 2, yaw: this.span(0, TAU), speed: 0, state: 'forage', variant: this.rnd() < 0.06 ? 2 : Math.floor(this.rnd() * 2), climb: 0, spin: 0, home: t, a, h: 0, tx: 0, tz: 0, toH: 0, t: this.span(0, 4), pause: 0, fear: null });
      }
      const p = this.paved(t); if (p && walks.every((h) => Math.hypot(h.x - t.x, h.z - t.z) > 34)) {
        walks.push(t); const g: Group = { scared: false, tree: t, x: p[0], z: p[1], mode: 'ground', t: this.span(20, 70), birds: [] }, n = 6 + Math.floor(this.rnd() * 5); this.groups.push(g);
        for (let k = 0; k < n; k++) { const x = g.x + this.span(-1.2, 1.2), z = g.z + this.span(-1.2, 1.2); g.birds.push({ id: 1e6 + id++, species: 'sparrow', x, y: y(x, z), z, yaw: this.span(0, TAU), speed: 0, state: 'peck', variant: Math.floor(this.rnd() * 2), group: g, tx: x, tz: z, t: this.span(0, 2), hop: 0, fx: x, fy: 0, fz: z, gx: x, gy: 0, gz: z, u: 0, dur: 1 }); }
      }
    }
    for (const s of this.all) s.y = y(s.x, s.z);
  }
  private list: unknown[] = [];
  /** the sim's animals and these in one list (the same array every frame) */
  with(sim: readonly unknown[]): readonly unknown[] { const L = this.list; L.length = 0; for (const a of sim) L.push(a); for (const s of this.squirrels) L.push(s); for (const s of this.sparrows) L.push(s); return L; }
  get counts() { return { squirrels: this.all.length, flocks: this.groups.length, sparrows: this.groups.reduce((n, g) => n + g.birds.length, 0) }; }
  private grassy(t: Trunk) { let n = 0; for (let k = 0; k < 8; k++) if (this.lawn(t.x + Math.cos(k * 0.785) * 5, t.z + Math.sin(k * 0.785) * 5)) n++; return n >= 5; }
  /** a spot of pavement beside the tree, a meter and a half clear of the grass all round */
  private paved(t: Trunk): [number, number] | null { for (let k = 0; k < 16; k++) { const r = 3 + (k % 4) * 1.2, x = t.x + Math.cos(k * 2.4) * r, z = t.z + Math.sin(k * 2.4) * r; if (![[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(([a, b]) => this.lawn(x + a, z + b)) && this.clear(x, z, 1.2)) return [x, z]; } return null; }
  private clear(x: number, z: number, d: number) { return this.trees.every((t) => Math.abs(t.x - x) > d + 1 || Math.abs(t.z - z) > d + 1 || Math.hypot(t.x - x, t.z - z) > d + 0.35); }
  private threat(x: number, z: number, r: number): Person | null { let b: Person | null = null, d = r; for (const p of this.near) { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; b = p; } } return b; }

  update(dt: number, cam: { x: number; z: number }, people: readonly Person[], hour = 12, rain = 0) {
    const h = Math.min(dt, 0.1), out = awake(hour) && rain < 0.4; this.squirrels.length = 0; this.sparrows.length = 0; if (OFF || !out || !this.trees.length) return;
    // five hundred people times fifty squirrels was a millisecond a frame: who is about is gathered every eighth frame, and each animal looks up on its own turn
    if (this.tick++ % 8 === 0) { this.near.length = 0; for (const p of people) if (p.alive !== false && Math.abs(p.x - cam.x) < AWAKE + 8 && Math.abs(p.z - cam.z) < AWAKE + 8) this.near.push(p); }
    for (const s of this.all) if (Math.hypot(s.home.x - cam.x, s.home.z - cam.z) < AWAKE) { if (h > 0) { if ((this.tick + s.id) % 8 === 0) s.fear = this.threat(s.x, s.z, 6); this.squirrel(s, h); } this.squirrels.push(s); }
    for (const g of this.groups) if (Math.hypot(g.x - cam.x, g.z - cam.z) < AWAKE) { if (h > 0) { if ((this.tick + g.birds[0].id) % 8 === 0) g.scared = g.mode === 'ground' && !!this.threat(g.x, g.z, 6) && g.birds.some((b) => this.threat(b.x, b.z, 3)); this.flock(g, h); } if (g.mode !== 'crown') for (const b of g.birds) if (b.state !== 'gone') this.sparrows.push(b); }
  }

  private squirrel(s: Squirrel, h: number) {
    s.t -= h; const T = s.home;
    if (s.state === 'climb' || s.state === 'cling') { // on the bark: belly to the trunk
      const p = s.fear; if (p) { const away = Math.atan2(T.z - p.z, T.x - p.x), d = Math.atan2(Math.sin(away - s.a), Math.cos(away - s.a)); s.a += Math.sign(d) * Math.min(Math.abs(d), 1.6 * h); if (s.toH < 1) { s.toH = this.span(2.4, Math.min(4.4, T.top)); s.state = 'climb'; } }
      const up = s.toH - s.h; s.spin += ((up < -0.05 ? Math.PI : up > 0.05 ? 0 : s.spin > 1.6 ? Math.PI : 0) - s.spin) * Math.min(1, 7 * h);
      if (s.state === 'cling') { s.speed = 0; if (s.t <= 0 && !p) { s.toH = 0; s.state = 'climb'; } }
      else { const v = up > 0 ? 2.6 : 1.1, turned = up > 0 ? s.spin < 0.8 : s.spin > 2.3; s.speed = turned ? v : 0.3; if (turned) s.h += Math.sign(up) * Math.min(Math.abs(up), v * h); if (Math.abs(up) < 0.02) { if (s.toH > 0) { s.state = 'cling'; s.t = this.span(5, 16); } } }
      const [x, z, r] = T.at(Math.max(0.1, s.h)); s.x = x + Math.cos(s.a) * (r + 0.012); s.z = z + Math.sin(s.a) * (r + 0.012); s.y = T.y + s.h; s.yaw = Math.atan2(Math.cos(s.a), Math.sin(s.a)); s.climb = Math.PI / 2;
      if (s.toH === 0 && s.h < 0.16) { // off the foot of the trunk
        s.state = 'forage'; s.climb = 0; s.spin = 0; s.h = 0; s.yaw = Math.atan2(-Math.cos(s.a), -Math.sin(s.a)); s.x += Math.cos(s.a) * 0.12; s.z += Math.sin(s.a) * 0.12; s.y = this.y(s.x, s.z); s.speed = 0; s.t = this.span(0.3, 1); }
      return;
    }
    const p = s.fear && Math.hypot(s.fear.x - s.x, s.fear.z - s.z) < 4; if (p && s.state !== 'flee') { s.state = 'flee'; s.a = Math.atan2(s.z - T.z, s.x - T.x); }
    if (s.state === 'flee' || s.state === 'home') { const [x, z, r] = T.at(0.1); s.tx = x + Math.cos(s.a) * r; s.tz = z + Math.sin(s.a) * r; if (this.go(s, s.state === 'flee' ? 5 : 1.6, h, 0.12)) { s.state = 'climb'; s.h = 0.1; s.spin = 0; s.toH = this.span(2.2, Math.min(4.6, T.top)); } return; }
    if (s.state === 'run') { if (s.pause > 0) { s.pause -= h; s.speed = 0; } else { if (this.go(s, 1.9, h, 0.05)) { s.state = this.rnd() < 0.4 ? 'sit' : 'forage'; s.speed = 0; s.t = s.state === 'sit' ? this.span(3, 9) : this.span(1.5, 5); } else if (this.rnd() < h * 0.7) s.pause = this.span(0.25, 1.1); } return; }
    s.speed = 0; if (s.t > 0) return; if (this.rnd() < 0.1) { s.a = Math.atan2(s.z - T.z, s.x - T.x); s.state = 'home'; return; }
    for (let k = 0; k < 6; k++) { const a = this.span(0, TAU), r = this.span(1.6, 9), x = T.x + Math.cos(a) * r, z = T.z + Math.sin(a) * r; if (this.lawn(x, z) && Math.hypot(x - s.x, z - s.z) < 7 && this.free(s.x, s.z, x, z)) { s.tx = x; s.tz = z; s.state = 'run'; s.pause = 0; return; } }
    s.t = 1; s.state = this.rnd() < 0.5 ? 'sit' : 'forage';
  }
  /** no trunk stands on the way */
  private free(ax: number, az: number, bx: number, bz: number) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1; return this.trees.every((t) => { const u = Math.max(0, Math.min(1, ((t.x - ax) * dx + (t.z - az) * dz) / L)); return Math.hypot(ax + dx * u - t.x, az + dz * u - t.z) > 0.8 || Math.hypot(ax - t.x, az - t.z) < 0.8; }); }
  private go(s: { x: number; y: number; z: number; yaw: number; speed: number; tx: number; tz: number }, v: number, h: number, stop: number) { const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz); if (d < stop) return true; const m = Math.min(d, v * h); s.x += (dx / d) * m; s.z += (dz / d) * m; s.y = this.y(s.x, s.z); s.yaw = Math.atan2(-dx, -dz); s.speed = v; return d - m < stop; }

  private flock(g: Group, h: number) {
    g.t -= h;
    if (g.mode === 'crown') { if (g.t <= 0) { if (this.threat(g.x, g.z, 7)) g.t = 4; else { g.mode = 'down'; for (const b of g.birds) { const x = g.x + this.span(-1.2, 1.2), z = g.z + this.span(-1.2, 1.2); this.launch(b, x, this.y(x, z), z, this.span(0, 1.6)); } } } return; }
    if (g.mode === 'ground' && (g.t <= 0 || g.scared)) { g.mode = 'up'; for (const b of g.birds) { const a = this.span(0, TAU), r = this.span(0.4, 2.2); this.launch(b, g.tree.x + Math.cos(a) * r, g.tree.y + this.span(6, 9), g.tree.z + Math.sin(a) * r, this.span(0, 0.45)); } }
    let flying = 0;
    for (const b of g.birds) {
      if (b.state === 'gone' || b.state === 'wait') { if (b.state === 'wait') { flying++; if ((b.t -= h) <= 0) b.state = 'fly'; } continue; }
      if (b.state === 'fly') { // an arc, quick away and braking in
        flying++; b.u = Math.min(1, b.u + h / b.dur); const e = b.u * (1.35 - 0.35 * b.u), lift = Math.sin(Math.PI * b.u) * (g.mode === 'up' ? 0.5 : 0.9), nx = b.fx + (b.gx - b.fx) * e, nz = b.fz + (b.gz - b.fz) * e, ny = b.fy + (b.gy - b.fy) * (g.mode === 'up' ? Math.pow(e, 0.8) : 1 - Math.pow(1 - e, 1.3)) + lift;
        const d = Math.hypot(nx - b.x, nz - b.z); if (d > 1e-4) b.yaw = Math.atan2(-(nx - b.x), -(nz - b.z)); b.speed = Math.max(0.1, Math.hypot(d, ny - b.y) / h); b.x = nx; b.y = ny; b.z = nz;
        if (b.u >= 1) { b.speed = 0; b.state = g.mode === 'up' ? 'gone' : 'peck'; b.t = this.span(0.2, 2); } continue;
      }
      // hops: both feet together, 9 cm in a tenth of a second, a few at a time
      if (b.state === 'walk') { const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz); if (d < 0.03) { b.state = 'peck'; b.speed = 0; b.t = this.span(0.4, 2.6); } else { b.hop = (b.hop + h / 0.19) % 1; b.yaw = Math.atan2(-dx, -dz); b.speed = 0.47; const air = b.hop < 0.55; if (air) { const m = Math.min(d, 0.86 * h); b.x += (dx / d) * m; b.z += (dz / d) * m; } b.y = this.y(b.x, b.z) + (air ? 0.022 * Math.sin((b.hop / 0.55) * Math.PI) : 0); } }
      else if ((b.t -= h) <= 0) { b.y = this.y(b.x, b.z); for (let k = 0; k < 4; k++) { const x = g.x + this.span(-1.5, 1.5), z = g.z + this.span(-1.5, 1.5), d = Math.hypot(x - b.x, z - b.z); if (d < 1.1 && g.birds.every((o) => o === b || Math.hypot(o.tx - x, o.tz - z) > 0.16)) { b.tx = x; b.tz = z; b.state = 'walk'; b.hop = 0; break; } } b.t = 0.5; }
    }
    if (!flying) { if (g.mode === 'up') { g.mode = 'crown'; g.t = this.span(9, 30); } else if (g.mode === 'down') { g.mode = 'ground'; g.t = this.span(35, 110); } }
  }
  private launch(b: Sparrow, x: number, y: number, z: number, wait: number) { if (b.state === 'gone') { const t = b.group.tree; b.x = t.x + this.span(-2, 2); b.z = t.z + this.span(-2, 2); b.y = t.y + this.span(6, 9); } b.fx = b.x; b.fy = b.y; b.fz = b.z; b.gx = b.tx = x; b.gy = y; b.gz = b.tz = z; b.u = 0; b.dur = Math.max(0.8, Math.hypot(x - b.x, y - b.y, z - b.z) / 7); b.t = wait; b.state = 'wait'; b.speed = 0; }
}
export const parkLife = new ParkLife();
if (typeof window !== 'undefined') (window as unknown as { __parkLife: ParkLife }).__parkLife = parkLife; // tools/vegetation/animals.ts
