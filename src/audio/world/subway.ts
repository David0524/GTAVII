/**
 * Subway trains under the 1974 lines that cross the play area, and the sidewalk ventilation
 * gratings above them. The lines follow the real routes (IND Eighth Ave, IRT Seventh Ave south of
 * Times Square, IND Sixth Ave, BMT Broadway, IRT Lexington under Park Ave South/Park Ave, and the
 * Flushing line and shuttle under 42nd St), with headways by time of day. Gratings respond to
 * where the trains actually are: rumble as a train passes below, the air push ahead of it.
 */
import type { CityMap } from './cityMap';
import type { StreetRec } from '../acoustics/geometry';
import { Rng } from '../worklets/dsp';
import { hyp } from '../core/hyp';

export interface Line { id: string; pts: [number, number][]; len: number; cum: number[]; roadW: number; /** station centres (arclength) and whether express trains stop */ stations: { s: number; express: boolean }[] }
export interface Grating { x: number; z: number; line: number; s: number; seed: number }
interface Train { line: number; dir: 1 | -1; s: number; v: number; screech: number; vmax: number; express: boolean; dwell: number; passed: number; brake: number }

const TRAIN_LEN = 155;
/** 1974 stations inside the map (street numbers), per line; '*' = express stop too. Locals stop everywhere. */
const STATIONS: Record<string, string[]> = {
  '8th Avenue': ['23', '34*', '42*'], '7th Avenue': ['23', '28', '34*'], '6th Avenue': ['23', '34*', '42*'],
  'Broadway': ['23', '28', '34*'], 'Park Avenue South': ['23', '28', '33'],
};
/** The sim's line keys (src/sim/subway.ts) to ours. */
const SIM_LINE: Record<string, string> = { eighth: '8th Avenue', seventh: '7th Avenue', sixth: '6th Avenue', broadway: 'Broadway', lexington: 'Park Avenue South' };
const DECEL = 1.1, ACCEL = 0.9; // m/s²: a 1970s R-type car braking into a station / pulling out

export class Subway {
  lines: Line[] = [];
  gratings: Grating[] = [];
  trains: Train[] = [];
  private spawnT: number[] = [];
  private rng = new Rng(1974);
  stats = { stops: 0, simArrivals: 0 };
  /** Lines whose stopping trains come from the sim (arrive()). */
  private simLines = new Set<number>();
  /** The sim's `trainArriving` {line: 'eighth'|'seventh'|'sixth'|'broadway'|'lexington', name: '23rd St', dir}: a local
   *  pulls into that station now, so its brakes and dwell are heard where the sim's riders surface 20-40 s later. */
  arrive(line: string, stationName: string, dir: 'uptown' | 'downtown', streetZ: (n: number) => number, z?: number) {
    // The station's own z when the sim sends it (sim 82e7b08e); else the street number in its name.
    const id = SIM_LINE[line], n = parseInt(/(\d+)/.exec(stationName ?? '')?.[1] ?? ''); if (!id || (!n && typeof z !== 'number')) return false;
    const li = this.lines.findIndex((l) => l.id === id); if (li < 0) return false; this.simLines.add(li); this.stats.simArrivals++;
    return this.spawnToward(id, typeof z === 'number' && isFinite(z) ? z : streetZ(n), 50, 7, dir);
  }
  /** Station stops (Madison Square slice; false: the A side, trains run straight through as before). */
  stations = true;
  /** A station's middle within `r` m. */
  nearStation(x: number, z: number, r = 130): boolean { return this.lines.some((l, i) => l.stations.some((s) => { const p = this.at(i, s.s); return (p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r; })); }

  constructor(map: CityMap, streets: StreetRec[], region: { minZ: number; maxZ: number }) {
    const zN = region.minZ - 150, zS = region.maxZ + 150;
    const av = (name: string, z0: number, z1: number, w = 20): void => { const x = map.x(name); if (x !== undefined) this.add(`${name}`, [[x, z0], [x, z1]], w); };
    av('8th Avenue', zS, zN);
    av('7th Avenue', zS, map.z(42));
    av('6th Avenue', zS, zN);
    av('Park Avenue South', zS, map.z(42));
    // Broadway: chain the real centreline segments north to south.
    const bw = streets.filter((s) => s.n === 'Broadway');
    const pts: [number, number][] = [];
    for (const s of bw) for (let k = 0; k < s.p.length; k += 2) pts.push([s.p[k], s.p[k + 1]]);
    pts.sort((a, b) => a[1] - b[1]);
    const thin: [number, number][] = []; for (const p of pts) if (!thin.length || hyp(p[0] - thin[thin.length - 1][0], p[1] - thin[thin.length - 1][1]) > 30) thin.push(p);
    if (thin.length > 1) this.add('Broadway', thin.filter((p) => p[1] > map.z(42) - 20), 15);
    const x7 = map.x('7th Avenue') ?? -605, xL = map.x('Park Avenue South') ?? 298;
    this.add('42nd St', [[x7, map.z(42)], [xL + 150, map.z(42)]], 18);
    // Gratings every ~24 m along each line, alternating sides of the roadway.
    this.lines.forEach((l, li) => {
      const r = new Rng(li * 31 + 7);
      for (let s = 12, side = 1; s < l.len; s += 18 + r.next() * 14, side = -side) {
        const [x, z, dx, dz] = this.at(li, s); const off = (l.roadW / 2 + 2.2) * side;
        this.gratings.push({ x: x - dz * off, z: z + dx * off, line: li, s, seed: (li * 1000 + s) | 0 });
      }
      this.spawnT.push(r.next() * 60);
    });
    // Stations: the point on each line nearest its street's centreline.
    this.lines.forEach((l, li) => {
      for (const st of STATIONS[l.id] ?? []) { const zz = map.z(parseInt(st)); let best = 0, bd = Infinity; for (let s = 0; s <= l.len; s += 5) { const d = Math.abs(this.at(li, s)[1] - zz); if (d < bd) { bd = d; best = s; } } if (bd < 40) l.stations.push({ s: best, express: st.endsWith('*') }); }
    });
  }

  private add(id: string, pts: [number, number][], roadW: number) {
    const cum = [0]; for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + hyp(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    this.lines.push({ id, pts, len: cum[cum.length - 1], cum, roadW, stations: [] });
  }

  /** Point and unit tangent at arclength s on line li. */
  at(li: number, s: number): [number, number, number, number] {
    const l = this.lines[li]; s = Math.max(0, Math.min(l.len, s));
    let k = 1; while (k < l.cum.length - 1 && l.cum[k] < s) k++;
    const a = l.pts[k - 1], b = l.pts[k], seg = l.cum[k] - l.cum[k - 1] || 1, t = (s - l.cum[k - 1]) / seg;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / seg, (b[1] - a[1]) / seg];
  }

  /** Minutes between trains per direction (1974 service, roughly). */
  headway(hour: number) { return hour < 1 ? 12 : hour < 5.5 ? 20 : hour < 7 ? 8 : hour < 9.5 ? 4 : hour < 16 ? 8 : hour < 19 ? 4.5 : hour < 22 ? 8 : 12; }

  update(dt: number, hour: number, powered: boolean) {
    for (let li = 0; li < this.lines.length; li++) {
      if ((this.spawnT[li] -= dt) > 0) continue;
      // A line the sim runs (its trains stop and riders surface on its schedule: arrive()): only the expresses running
      // through are ours, about two in five trains.
      const simRun = this.simLines.has(li);
      this.spawnT[li] = (this.headway(hour) * 60) / 2 * (0.7 + this.rng.next() * 0.6) * (simRun ? 2.5 : 1); // both directions share the timer
      const dir: 1 | -1 = this.rng.next() < 0.5 ? 1 : -1;
      const l = this.lines[li];
      const vmax = (powered ? 12 : 4) + this.rng.next() * 4;
      this.trains.push({ line: li, dir, s: dir > 0 ? -TRAIN_LEN - 100 : l.len + 100, v: vmax, vmax, screech: this.rng.next() < 0.3 ? this.rng.next() : 0, express: simRun || (l.stations.some((x) => !x.express) && this.rng.next() < 0.4), dwell: 0, passed: -1, brake: 0 });
    }
    for (let i = this.trains.length - 1; i >= 0; i--) {
      const t = this.trains[i]; const l = this.lines[t.line];
      // Station stops: the head stops at the far end of the platform (station centre + half a train), dwells 15-25 s.
      if (t.dwell > 0) { t.dwell -= dt; t.v = 0; t.brake = 0; if (t.dwell <= 0) t.dwell = 0; continue; }
      let stopAt = NaN; if (this.stations) for (const st of l.stations) { if (t.express && !st.express) continue; const p = st.s + t.dir * TRAIN_LEN / 2; if (p === t.passed) continue; const d = (p - t.s) * t.dir; if (d > -0.5 && (isNaN(stopAt) || d < (stopAt - t.s) * t.dir)) stopAt = p; }
      const dist = isNaN(stopAt) ? Infinity : (stopAt - t.s) * t.dir;
      if (dist < 0.6) { t.s = stopAt; t.v = 0; t.passed = stopAt; t.dwell = 15 + this.rng.next() * 10; t.brake = 0; this.stats.stops++; continue; }
      if (t.v * t.v / (2 * DECEL) + 1.5 >= dist) { t.v = Math.max(0.6, t.v - DECEL * dt); t.brake = t.v < 7 ? 1 - t.v / 7 : 0; } // the squeal comes in the last few metres per second
      else { t.v = Math.min(t.vmax, t.v + ACCEL * dt); t.brake = 0; }
      t.s += t.dir * t.v * dt;
      if (t.s < -TRAIN_LEN - 200 || t.s > l.len + TRAIN_LEN + 200) this.trains.splice(i, 1);
    }
  }

  /** Tests: a local on `lineId` arriving at the station nearest `stationZ`, its head `lead` m short of where it stops, at `v0` m/s. */
  spawnToward(lineId: string, stationZ: number, lead = 80, v0 = 9, want?: 'uptown' | 'downtown') {
    const li = this.lines.findIndex((l) => l.id === lineId); if (li < 0) return false; const l = this.lines[li];
    let best = 0, bd = Infinity; for (let s = 0; s <= l.len; s += 5) { const d = Math.abs(this.at(li, s)[1] - stationZ); if (d < bd) { bd = d; best = s; } }
    // Uptown is north (z falls): the direction of travel whose tangent has dz < 0 at the station.
    const dzds = this.at(li, best)[3], dir: 1 | -1 = want ? ((want === 'uptown') === (dzds < 0) ? 1 : -1) : best - lead > 0 ? 1 : -1, vmax = 13, stop = best + dir * TRAIN_LEN / 2; this.trains.push({ line: li, dir, s: stop - dir * lead, v: v0, vmax, screech: 0.2, express: false, dwell: 0, passed: -1, brake: 0 }); return true;
  }

  /** What one grating hears right now: rumble (train below), air (push ahead / pull behind), flange screech. */
  gratingState(g: Grating): [number, number, number] {
    let rumble = 0, air = 0, screech = 0;
    for (const t of this.trains) {
      if (t.line !== g.line) continue;
      const head = t.s, tail = t.s - t.dir * TRAIN_LEN;
      const lo = Math.min(head, tail), hi = Math.max(head, tail);
      const d = g.s < lo ? lo - g.s : g.s > hi ? g.s - hi : 0;
      rumble = Math.max(rumble, Math.exp(-d / 45) * (t.dwell > 0 ? 0.22 : 0.5 + 0.5 * Math.min(1, t.v / 12))); // standing: compressors and the motor-generator hum
      const ahead = (g.s - head) * t.dir; // >0: train approaching this grating
      if (ahead > 0 && ahead < 140) air = Math.max(air, (1 - ahead / 140) * Math.min(1, t.v / 10));
      if (d === 0) screech = Math.max(screech, t.screech, t.brake * 0.9); // brakes squeal under the whole train
    }
    return [rumble, air, screech];
  }
}
