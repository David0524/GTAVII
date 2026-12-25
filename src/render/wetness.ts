/**
 * Wet streets (weather, 2026-12-23): the uniforms and the shared ground-water function.
 *
 * `wetU.wet` (world/weather.ts) is one number for the city; where the water actually lies comes from the ground's own
 * relief: the roadway's crown sheds it to the gutters (WetMap: distance to the kerb, from the street centrelines), worn
 * patches and settled slabs hold it, the asphalt's grit breaks the puddle edge. High spots dry first, gutters last.
 *
 * Everything sits behind a branch on a uniform: a dry street runs the old ground shader plus one compare.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { FIELDS, ISLANDS } from '../world/streets/roadFields';
import { islandDistance } from '../world/streets/islands';
import * as THREE from 'three/webgpu';
import { Fn, If, abs, cameraPosition, clamp, dot, float, floor, fract, hash, max, mix, normalize, positionWorld, pow, select, smoothstep, step, texture, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { heightAt, CURB_HEIGHT } from '../shared/terrain';
import type { StreetRec } from '../ui/Minimap';
import { shelterAt } from './RainShelter';
import { lampUniforms, mercuryU } from './lampLight';

export const WET_N = 512, WET_CELL = 0.5, WET_SPAN = WET_N * WET_CELL;
/** kerb distance is stored for -6 m (on the sidewalk) .. 14 m (out on the roadway) */
const KERB_OUT = 6, KERB_SPAN = 20;
export const encodeKerb = (d: number) => Math.min(1, Math.max(0, (d + KERB_OUT) / KERB_SPAN));
export const decodeKerb = (r: any): any => r.mul(KERB_SPAN).sub(KERB_OUT);

const blank = new THREE.DataTexture(new Uint16Array(WET_N * WET_N * 4), WET_N, WET_N, THREE.RGBAFormat, THREE.HalfFloatType);
blank.name = 'wetMap'; blank.minFilter = blank.magFilter = THREE.LinearFilter; blank.generateMipmaps = false;

export const wetU = {
  /** 0 dry .. 1 soaked. Exactly 0 when the streets are dry: every wet path is skipped */
  wet: uniform(0),
  rain: uniform(0),
  /** what soaking leaves of the dry reflectance: asphalt 8% -> 4%, concrete 30% -> 16% (real wet streets: about 4-5%, 15-18% by
   *  baked lighting's figures, 23 Dec). A pale road under a lamp is the lamp. ?wetdark=asphalt,concrete to compare */
  dark: uniform(new THREE.Vector2(0.5, 0.48)),
  /** seconds, wrapped (ripples, streaks) */
  time: uniform(0),
  /** 1 while the reflection pass runs (High, Ultra); 0: the ground adds a plain sky sheen instead (Low, Medium) */
  ssr: uniform(0),
  /** without the pass: how strong the sky's and the lamps' own shine is drawn */
  sheen: uniform(0.9), glint: uniform(2.4), glintRough: uniform(0.36), lane: uniform(1), shops: uniform(0.12),
  /** the sky at the horizon, scene-linear: what an off-screen reflection falls back to */
  sky: uniform(new THREE.Color(0.2, 0.2, 0.22)),
  /** world xz of the wet map's corner */
  origin: uniform(new THREE.Vector2(1e6, 1e6)),
  /** height the map's G channel is relative to */
  baseY: uniform(0),
};
/** The street map around the camera, wet or dry. r: kerb distance (encodeKerb), g: ground height - baseY, b: how far the nearest street
 *  is turned from the grid (radians, -45..45 degrees; + 4 if it runs east and west: streetTurn), a: that street's lane width (m; the painted lanes start at the kerb), negative inside a crossing, where no lane runs on */
export const wetMap: any = texture(blank);

/** the map's third number: the street's turn against the grid, plus 4 where it runs east and west */
export const runsEast = (b: any): any => b.greaterThan(2);
export const streetTurn = (b: any): any => b.sub(select(runsEast(b), float(4), float(0)));

export const wetMapAt = (xz: any): any => wetMap.sample(xz.sub(wetU.origin).div(WET_SPAN)).level(0);

/**
 * Water on the ground at this fragment: x film (damp and shiny, 0..1), y puddle (standing water), z how thick the film is. n2, n3, n4: the ground material's own noise layers (3 m, 11 cm, 1.1 m), `fine` its near-detail fade.
 */
export function groundWater(o: { low: any; n2: any; n3: any; n4: any; fine: any; onRoad: any; /** 0..1 the wheel tracks as the dry asphalt draws them (streets): the same two lines dry first */ track: any; /** 0..1 joints and gutters, which dry last */ late: any }): any {
  return Fn(() => {
    const out: any = vec3(0, 0, 0).toVar();
    If(wetU.wet.greaterThan(0.001), () => {
      const xz: any = positionWorld.xz;
      // the ground's own relief (streets: crown, gutter, dips, joints, holes), in meters below the local waterline; ragged by a few mm
      const low: any = (o.low as any).add(o.n4.sub(0.5).mul(0.007)).add(o.n3.sub(0.5).mul(0.004).mul(o.fine)).toVar();
      // tyres squeeze the film thin along the wheel paths, spray it aside and dry the two lines long before the rest
      const track: any = o.track;
      // (as height for the film: 0 the gutter .. 1 the crown, which dries first)
      const h: any = clamp(float(0.3).sub(low.mul(5)).add(o.n2.sub(0.5).mul(0.5)).add(o.n4.sub(0.5).mul(0.35)).add(select(o.onRoad, track.mul(0.42), float(0))).sub(o.late.mul(0.4)), 0, 1.3).toVar();
      const w: any = wetU.wet;
      // dry under an awning, a marquee, a scaffold; the edge wanders with the drips and the splash
      const cover: any = shelterAt(xz.add(vec2(o.n4.sub(0.5), o.n2.sub(0.5)).mul(0.9)).add(o.n3.sub(0.5).mul(0.12)), positionWorld.y), open: any = float(1).sub(cover.mul(0.92));
      // while it rains the whole street is damp within seconds, high spots too; the relief decides only what stays wet after
      const falling: any = clamp(w.mul(4), 0, 1).mul(smoothstep(0, 0.25, wetU.rain)).mul(0.65);
      out.x.assign(open.mul(max(falling, clamp(w.mul(1.9).sub(h.mul(0.9)).div(0.52), 0, 1))));
      // z: how thick the film is (the mirror's strength), 0.35 .. 1: patches a metre or two across, thin in the wheel paths
      out.z.assign(clamp(float(1.12).sub(smoothstep(0.35, 0.72, o.n4.mul(0.55).add(o.n2.mul(0.45))).mul(0.86)).sub(select(o.onRoad, track.mul(0.4), float(0))), mix(float(0.16), float(0.6), smoothstep(0, 0.4, wetU.rain)), 1)); // (while it falls the film is whole)
      out.y.assign(step(cover, 0.5).mul(smoothstep(-0.01, 0.02, low.add(w.mul(0.061)).sub(0.0565))));
      // a puddle is its mirror image: without the pass (Low, Medium) it is a pale cut-out, so only a hint of it stays
      out.y.mulAssign(mix(float(0.18), float(1), wetU.ssr));
    });
    return out;
  })();
}

/** Schlick for water, cosine against straight up */
export const waterFresnel = (cosV: any, rough: any): any => float(0.02).add(max(float(0.98).sub(rough), 0.02).mul(pow(clamp(float(1).sub(cosV), 0, 1), 5)));

/** Low and Medium have no reflection pass. What makes a wet street look wet is still there: along the street the film mirrors the open sky, a pale
 *  lane down the middle that widens towards the feet; to both sides it mirrors the fronts and stays dark. `own`: the street map, `kerb`: its distance (m) */
export function skySheen(water: any, own: any, kerb: any): any {
  return Fn(() => {
    const c: any = vec3(0).toVar();
    If(wetU.wet.greaterThan(0.001).and(wetU.ssr.lessThan(0.5)), () => {
      const v: any = normalize(cameraPosition.sub(positionWorld)).toVar(), flat: any = max(v.xz.length(), 1e-3).toVar(), a: any = streetTurn(own.b), ca: any = a.cos(), sa: any = a.sin();
      const side: any = abs(dot(v.xz.div(flat), select(runsEast(own.b), vec2(sa.negate(), ca), vec2(ca, sa)))); // how squarely the mirrored ray runs at the fronts
      const height: any = v.y.div(flat).mul(15).div(max(side, 0.02)), open: any = max(smoothstep(7, 42, height), smoothstep(-5, -5.8, kerb)); // where it meets them, metres up
      const seen: any = vec3(wetU.sky as any).mul(open.mul(0.86).add(0.14)).mul(wetU.sheen).toVar();
      If(lampUniforms.on.greaterThan(0.01), () => {
        // the lamps stand in rows along the kerbs: where the mirrored ray passes their height over a kerb there is a lamp's long streak, the wider the farther
        const t: any = float(8.5).div(max(v.y, 0.03)).toVar(), q: any = positionWorld.xz.sub(v.xz.mul(t)), uv: any = q.sub(wetU.origin).div(WET_SPAN).toVar(), wide: any = t.mul(0.035).add(0.5);
        const off: any = decodeKerb(wetMap.sample(uv).level(0).r).add(0.6).div(wide), inside: any = smoothstep(0.5, 0.44, max(abs(uv.x.sub(0.5)), abs(uv.y.sub(0.5))));
        seen.addAssign(vec3(mercuryU as any).mul(off.mul(off).negate().exp()).div(wide).mul(inside).mul(wetU.lane)
          // and to the sides the lit shops, up to their signs
          .add(vec3(1, 0.72, 0.42).mul(smoothstep(5, 2.5, height)).mul(smoothstep(-5.8, -5, kerb)).mul(wetU.shops)).mul(lampUniforms.on));
      });
      c.assign(seen.mul(waterFresnel(v.y, mix(float(0.3), float(0.05), water.y))).mul(water.x.mul(water.z).add(water.y.mul(0.3))));
    });
    return c;
  })();
}

/** Rings from drops on standing water: the surface slope (x, z). Two layers of cells, one drop per cell and beat. */
export const rippleSlope = Fn(([xz, t, amount]: any[]) => {
  const s: any = vec2(0).toVar();
  for (const [cell, rate, off] of [[0.21, 1.7, 0], [0.33, 1.25, 37.7]] as const) {
    const q: any = xz.div(cell).add(off), id: any = floor(q), k: any = id.x.add(id.y.mul(157)).add(4096);
    const phase: any = t.mul(rate).add(hash(k)), beat: any = floor(phase), age: any = fract(phase);
    const j: any = vec2(hash(k.add(beat.mul(13.7))), hash(k.add(beat.mul(7.3)).add(91))).mul(0.5).add(0.25);
    const d: any = fract(q).sub(j).mul(cell), r: any = d.length();
    const front: any = age.mul(0.085), ring: any = smoothstep(0.016, 0.0, abs(r.sub(front)));
    const wave: any = r.sub(front).mul(420).sin().mul(ring).mul(float(1).sub(age).pow(2));
    const live: any = smoothstep(0, 0.02, amount.sub(hash(k.add(beat.mul(3.1)).add(17)).mul(0.9)));
    s.addAssign(d.div(max(r, 1e-3)).mul(wave).mul(live));
  }
  return s.mul(0.13);
});
void vec4; void dot;

/** The kerb-distance and height map around the camera, rebuilt in slices when it moves (the dry ground reads it too: gutters, lanes, flags). */
export class WetMap {
  readonly stats = { builds: 0, ms: 0 };
  private data = blank.image.data as unknown as Uint16Array;
  private next = new Uint16Array(WET_N * WET_N * 4);
  private kerb = new Float32Array(WET_N * WET_N);
  private cross = new Uint8Array(WET_N * WET_N); // inside two streets that run different ways
  private tall = new Float32Array(WET_N / 2);
  private near = new Uint16Array(WET_N * WET_N); // the segment that kerb distance came from
  private job: { ox: number; oz: number; base: number; segs: number[][]; seg: number; row: number } | null = null;
  private cx = 1e9; private cz = 1e9;
  constructor(private streets: StreetRec[]) {}
  /** whole: finish now (boot, a teleport) */
  update(x: number, z: number, whole = false) {
    const away = Math.max(Math.abs(x - this.cx), Math.abs(z - this.cz));
    if (!this.job && away > 56) this.start(x, z);
    if (!this.job) return;
    const t0 = performance.now(), all = whole || away > WET_SPAN / 2;
    do { if (this.step()) break; } while (all || performance.now() - t0 < (away > 85 ? 0.6 : 0.08)); // (a walk has half a minute for it; only a fast car is in a hurry)
    this.stats.ms += performance.now() - t0;
  }
  private start(x: number, z: number) {
    const ox = Math.round(x) - WET_SPAN / 2, oz = Math.round(z) - WET_SPAN / 2, segs: number[][] = [];
    for (const s of [...this.streets, ...(FIELDS as StreetRec[])]) {
      if ((s as StreetRec & { g?: number }).g) continue; // viaducts and tunnels
      // one direction a street record, end to end: flags laid along a bend segment by segment would fan out
      const a = Math.atan2(s.p[s.p.length - 1] - s.p[1], s.p[s.p.length - 2] - s.p[0]), quarter = Math.round(a / (Math.PI / 2)), turn = a - quarter * (Math.PI / 2) + (quarter % 2 ? 0 : 4);
      const h = s.w / 2, r = h + KERB_OUT, lane = s.w / Math.max(2, Math.round(s.w / 3.5));
      for (let k = 2; k < s.p.length; k += 2) {
        const [ax, az, bx, bz] = [s.p[k - 2], s.p[k - 1], s.p[k], s.p[k + 1]];
        if (Math.max(ax, bx) + r < ox || Math.min(ax, bx) - r > ox + WET_SPAN || Math.max(az, bz) + r < oz || Math.min(az, bz) - r > oz + WET_SPAN) continue;
        segs.push([ax, az, bx, bz, h, turn, lane, (s as { x?: number }).x ?? 0]);
      }
    }
    this.kerb.fill(-KERB_OUT); this.near.fill(0xffff); this.cross.fill(0); this.job = { ox, oz, base: heightAt(x, z), segs, seg: 0, row: 0 }; this.cx = Math.round(x); this.cz = Math.round(z);
  }
  /** one segment, or a row of heights; true when the map is live */
  private step(): boolean {
    const j = this.job!, N = WET_N, C = WET_CELL;
    if (j.seg < j.segs.length) {
      const me = j.seg, [ax, az, bx, bz, h] = j.segs[j.seg++], r = h + KERB_OUT, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - r - j.ox) / C)), i1 = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + r - j.ox) / C));
      const k0 = Math.max(0, Math.floor((Math.min(az, bz) - r - j.oz) / C)), k1 = Math.min(N - 1, Math.ceil((Math.max(az, bz) + r - j.oz) / C));
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
        const x = j.ox + (i + 0.5) * C, z = j.oz + (k + 0.5) * C, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L2));
        const d = h - Math.hypot(x - ax - dx * t, z - az - dz * t), o = k * N + i; const was = this.near[o];
        if (d > 0 && this.kerb[o] > 0 && was !== 0xffff) { const q = j.segs[was], L = Math.sqrt(L2 * ((q[2] - q[0]) ** 2 + (q[3] - q[1]) ** 2)) || 1; if (Math.abs(dx * (q[2] - q[0]) + dz * (q[3] - q[1])) < 0.8 * L) this.cross[o] = 1; }
        if (d > 0 && j.segs[me][7]) this.cross[o] = 1;
        if (d > this.kerb[o]) { this.kerb[o] = d; this.near[o] = me; }
      }
      return false;
    }
    const half = THREE.DataUtils.toHalfFloat, end = Math.min(N, j.row + 1);
    for (; j.row < end; j.row++) for (let i = 0; i < N; i++) {
      const o = j.row * N + i, d = Math.max(-KERB_OUT, Math.min(this.kerb[o], ISLANDS.length ? islandDistance(j.ox + (i + 0.5) * C, j.oz + (j.row + 0.5) * C, KERB_OUT + 8) : 99));
      this.next[o * 4] = half(encodeKerb(d));
      const sg = j.segs[this.near[o]]; this.next[o * 4 + 2] = sg ? half(sg[5]) : 0; this.next[o * 4 + 3] = half(sg ? (this.cross[o] ? -sg[6] : sg[6]) : 3.5);
      // the ground's height only every metre: drops and splashes ask for it, and half a metre of a city street is level to a centimetre
      if (!(j.row & 1) && !(i & 1)) this.tall[i >> 1] = heightAt(j.ox + (i + 1) * C, j.oz + (j.row + 1) * C);
      this.next[o * 4 + 1] = half(this.tall[i >> 1] + (d < 0 ? CURB_HEIGHT : 0) - j.base);
    }
    if (j.row < N) return false;
    this.data.set(this.next); blank.needsUpdate = true;
    wetU.origin.value.set(j.ox, j.oz); wetU.baseY.value = j.base; this.job = null; this.stats.builds++;
    return true;
  }
}
