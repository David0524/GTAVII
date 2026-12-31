/**
 * Cars that stand where people walk (playtest B43: more than twenty people piled up behind one on the sidewalk).
 *
 *  - The player's car, driven or left, isn't one of the sim's vehicles. The engine names those standing still
 *    (Simulation.setStandingCars: place, heading, size); without that, the car the player sits in is taken from the
 *    vehicle actor once it has stood for half a second, facing the way it last drove.
 *  - Its body is a row of circles among the walk obstacles, so people take the gap beside it, on whichever side has one.
 *  - Where it leaves no gap from the houses to the curb, people go round its end through the gutter, if nothing is
 *    parked there and the way stays close to the curb; otherwise they stop short, look, and turn back.
 */
import { hyp, projectOnPoly, sampleAt } from './geom';
import { WalkKind } from './laneFormat';
import type { Ped, SimCore } from './state';

export interface StandingCar { x: number; z: number; yaw: number; len: number; wid: number }
/** a stretch of sidewalk a car closes from the houses to the curb: s0..s1 along the edge; `out`: how far from the edge's line the way round by the gutter runs (NaN: none) */
export interface WalkBlock { edge: number; s0: number; s1: number; out: number; /** room for one stream beside the car, not for two: those with the curb on their right go round, the others take the gap */ tight: boolean }

const BODY = 0.3, o = [0, 0, 0, 0];
const eachPart = (c: StandingCar, f: (x: number, z: number, r: number) => void) => {
  const r = c.wid / 2 + 0.05, run = Math.max(0, c.len / 2 - r), n = Math.max(1, Math.ceil(run / 0.55)), fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw);
  for (let k = -n; k <= n; k++) f(c.x + fx * run * k / n, c.z + fz * run * k / n, r);
};
/** the car's body as walk obstacles */
export function carCircles(c: StandingCar): { x: number; z: number; r: number }[] { const a: { x: number; z: number; r: number }[] = []; eachPart(c, (x, z, r) => a.push({ x, z, r })); return a; }

/** Where they close a sidewalk, and the way round. */
export function walkBlocks(S: SimCore, cars: StandingCar[]): WalkBlock[] {
  const net = S.net, out: WalkBlock[] = [], near = new Set<number>();
  for (const c of cars) {
    near.clear(); net.sidewalksNear(c.x, c.z, c.len / 2 + 5, near); net.g.walkEdges.forEach((E, i) => { if (E.kind === WalkKind.Crosswalk && projectOnPoly(E.pts, c.x, c.z).d < c.len / 2 + 2) near.add(i); });
    for (const e of near) {
      const E = net.g.walkEdges[e]; const xing = E.kind === WalkKind.Crosswalk; if (!xing && E.kind !== WalkKind.Sidewalk) continue;
      const len = net.walkLen[e], at = projectOnPoly(E.pts, c.x, c.z).s, lo = net.walkLo[e], hi = net.walkHi[e]; sampleAt(E.pts, net.walkCum[e], at, o);
      const curb = xing ? ((c.x - o[0]) * -o[3] + (c.z - o[1]) * o[2] > 0 ? -1 : 1) : -E.side || 1; // (on a crosswalk: round the nearer end)
      let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity, room = Infinity, far = -Infinity;
      for (let s = Math.max(0, at - c.len / 2 - 2); s <= Math.min(len, at + c.len / 2 + 2); s += 0.25) {
        sampleAt(E.pts, net.walkCum[e], s, o); const nx = -o[3], nz = o[2]; const iv: number[] = [];
        const put = (x: number, z: number, r: number) => { const a = (x - o[0]) * o[2] + (z - o[1]) * o[3], R = r + BODY; if (Math.abs(a) >= R) return; const w = Math.sqrt(R * R - a * a), l = (x - o[0]) * nx + (z - o[1]) * nz; iv.push(l - w, l + w); far = Math.max(far, (l + (curb > 0 ? w : -w)) * curb); };
        eachPart(c, put); if (!iv.length) continue; for (const q of S.obsBase) if (q.r >= 0.3) { const f = far; put(q.x, q.z, q.r); far = f; } // (a post beside the car closes the gap too)
        let run = 0, wide = 0; for (let l = lo; l <= hi + 1e-6; l += 0.1) { let shut = false; for (let k = 0; k < iv.length && !shut; k += 2) shut = l > iv[k] && l < iv[k + 1]; run = shut ? 0 : run + 0.1; if (run > wide) wide = run; } // (the widest way past, for the middle of a body)
        const open = wide > 0; t0 = Math.min(t0, s); t1 = Math.max(t1, s); room = Math.min(room, wide);
        if (!open) { s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
      }
      const tight = s1 < s0 && !xing && room < 1.6; if (tight) { s0 = t0; s1 = t1; } if (s1 < s0) continue;
      const edge = curb > 0 ? hi : -lo; let way = xing ? far + 0.35 : Math.max(edge + 0.85, far + 0.3); // (a step off the curb at least; never deep into the traffic)
      if (way > edge + (xing ? 5 : 3.4) || s0 < (xing ? 0.6 : 1.5) || s1 > len - (xing ? 0.6 : 1.5)) way = NaN;
      if (way === way && !xing) for (let s = s0 - 1; s <= s1 + 1 && way === way; s += 1) {
        sampleAt(E.pts, net.walkCum[e], Math.max(0, Math.min(len, s)), o); const x = o[0] - o[3] * way * curb, z = o[1] + o[2] * way * curb;
        for (const q of S.parked?.near(x, z, 6) ?? []) { const fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw), a = (x - q.x) * fx + (z - q.z) * fz, b = (x - q.x) * -fz + (z - q.z) * fx; if (Math.abs(a) < q.len / 2 + 0.3 && Math.abs(b) < q.wid / 2 + 0.3) { way = NaN; break; } }
      }
      if (!tight || way === way) out.push({ edge: e, s0, s1, out: way * curb, tight });
    }
  }
  return out;
}

/** Someone walking up to a closed stretch: round it by the gutter, or stop and turn back. True if they do either now. */
export function roundOrBack(S: SimCore, p: Ped, goRound: (x: number, z: number, legs: number[], s: number) => void, back: () => void): boolean {
  for (let i = 0; i < S.shutWalks.length; i++) {
    const b = S.shutWalks[i]; if (b.edge !== p.edge || (b.tight && p.dir * b.out < 0)) continue;
    const gap = p.dir > 0 ? b.s0 - p.s : p.s - b.s1, keep = p.jamT > 0.4 ? 4 : 0.7 + (p.id * 0.37) % 1.6; /* (held up before it already: that's near enough) */ if (gap > keep || gap < -(b.s1 - b.s0) - 0.2) continue;
    const net = S.net, E = net.g.walkEdges[p.edge], len = net.walkLen[p.edge];
    if (b.out === b.out && (p.goal || b.tight || E.kind === WalkKind.Crosswalk || (p.id * 7) % 5)) { // (one in five would rather turn back)
      const v = (p.id * 0.61) % 0.5, out = b.out + Math.sign(b.out) * v, from = p.dir > 0 ? b.s0 - 0.3 : b.s1 + 0.3, to = p.dir > 0 ? b.s1 + 0.5 : b.s0 - 0.5, on = Math.max(0.5, Math.min(len - 0.5, to + p.dir * (1 + v))), legs: number[] = [];
      sampleAt(E.pts, net.walkCum[p.edge], Math.max(0, Math.min(len, to)), o); legs.push(o[0] - o[3] * out, o[1] + o[2] * out);
      sampleAt(E.pts, net.walkCum[p.edge], on, o); const l = E.kind === WalkKind.Crosswalk ? p.lat : (b.out > 0 ? net.walkHi[p.edge] - 0.3 - v : net.walkLo[p.edge] + 0.3 + v); legs.push(o[0] - o[3] * l, o[1] + o[2] * l);
      sampleAt(E.pts, net.walkCum[p.edge], Math.max(0, Math.min(len, from)), o); goRound(o[0] - o[3] * out, o[1] + o[2] * out, legs, on); return true;
    }
    if (p.goal || E.kind === WalkKind.Crosswalk) return false;
    back(); return true;
  }
  return false;
}

/** Whoever stands where a car has just come to a stop (a smoker, someone at a shop window) steps out from under it, by the nearest side with ground to stand on. */
export function stepOut(S: SimCore, dt: number, ok: (p: Ped, x: number, z: number) => boolean, nudge: (p: Ped, mx: number, mz: number) => void, go: (p: Ped, x: number, z: number, leaving: boolean) => boolean) {
  for (const c of S.standCars) {
    const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), hl = c.len / 2 + 0.12, hw = c.wid / 2 + 0.12;
    for (const p of S.peds) {
      if (!p.alive || p.castId || p.cop2 || p.state === 'dead' || p.state === 'external' || p.state === 'vendor' || p.state === 'down' || p.state === 'getUp' || p.state === 'stumble') continue;
      const rx = p.x - c.x, rz = p.z - c.z, a = rx * fx + rz * fz, b = rx * -fz + rz * fx; if (Math.abs(a) >= hl || Math.abs(b) >= hw) continue; const leaving = p.state === 'free' && p.then === 'attach' && p.legs === null && !p.onRoad; // (on the way out: the car's own circles held them where they stood)
      let best = Infinity, ta = 0, tb = 0; for (let k = 0; k < 4; k++) { const na = k === 0 ? hl + 0.35 : k === 1 ? -hl - 0.35 : a, nb = k === 2 ? hw + 0.35 : k === 3 ? -hw - 0.35 : b, d = Math.abs(na - a) + Math.abs(nb - b); if (d < best && (p.onRoad || ok(p, c.x + fx * na - fz * nb, c.z + fz * na + fx * nb))) { best = d; ta = na; tb = nb; } }
      if (best === Infinity) { ta = a; tb = b >= 0 ? hw + 0.35 : -hw - 0.35; }
      const x = c.x + fx * ta - fz * tb, z = c.z + fz * ta + fx * tb, d = hyp(x - p.x, z - p.z) || 1;
      if (!p.onRoad && go(p, x, z, leaving)) continue; if (leaving) { const m = Math.min(d, 1.4 * dt) / d; p.x += (x - p.x) * m; p.z += (z - p.z) * m; } else if (p.onRoad) nudge(p, (x - p.x) / d * Math.min(d, 2.2 * dt), (z - p.z) / d * Math.min(d, 2.2 * dt));
    }
  }
}

/** The player's car from the vehicle actor, once it stands (where the engine doesn't say). */
export class StandingFromActors {
  private x = NaN; private z = NaN; private yaw = NaN; private t = 0;
  read(S: SimCore, dt: number): StandingCar | null {
    for (const a of S.actors) {
      if (a.kind !== 'vehicle' || a.siren !== undefined) continue;
      const v = hyp(a.vx, a.vz); if (a.yaw !== undefined) this.yaw = a.yaw; else if (v > 0.8) this.yaw = Math.atan2(-a.vx, -a.vz);
      if (v > 0.25 || !(hyp(a.x - this.x, a.z - this.z) < 0.3)) { this.t = 0; this.x = a.x; this.z = a.z; return null; }
      this.t += dt; if (this.t < 0.5) return null;
      return { x: this.x, z: this.z, yaw: this.yaw === this.yaw ? this.yaw : 0, len: 5.2, wid: 1.95 };
    }
    this.t = 0; return null;
  }
}
