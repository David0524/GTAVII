/**
 * Wrong-way runs in siren pursuits (oversight decision; 1974 NYPD radio cars did it): a pursuing car with its
 * siren on may take a one-block one-way against traffic when that is much shorter than the legal way round.
 *
 *  - Decided near the end of the car's lane, once per lane: a one-way group ending at the junction ahead, one
 *    block long, whose far end leads on (legally) to the target at least 80 m sooner than the legal route,
 *    with a clear lane at our end.
 *  - The car leaves the lane graph for a precomputed path: into that lane, up it against traffic, and round
 *    into a lane leaving the far junction, where it rejoins traffic. State `contraflow`; event `policeWrongWay`.
 *  - It runs at up to 12 m/s, 6 m/s through both junctions, and slows or stops for anything on its path.
 *    Civilians see it as an obstacle (lookAhead) and pull over for its siren as usual.
 *  - Outside siren pursuits police obey one-ways.
 */
import { hyp } from './geom';
import type { SimCore, Vehicle } from './state';
import { LinkKind } from './laneFormat';
import { routeCost, nearestLane } from './police';
import { chooseRouteFor, occInsertV, occRemoveV } from './traffic';

export interface Contra { pts: Float32Array; cum: Float32Array; len: number; slow: [number, number][]; exitLane: number; exitS: number; stuck: number; /** where on the path (negative: still in its lane) it stops keeping to the side it was on, and over how many metres it comes back to the line */ fade: number; over: number }

const tried = new WeakMap<Vehicle, { link: number; t: number }>();
/** when each car last went the wrong way: one run per car per 30 s (a run every block read as a car that ignores one-ways) */
const lastRun = new WeakMap<Vehicle, number>();
/** Why wrong-way runs were or weren't taken (sim.debugContraflow(); gameplay's pursuit harness). */
export const contraStats: Record<string, number> = {};
const why = (k: string) => { contraStats[k] = (contraStats[k] ?? 0) + 1; return false; };

function bez(out: number[], p0: [number, number], c1: [number, number], c2: [number, number], p1: [number, number]) {
  const n = Math.max(4, Math.ceil(hyp(p1[0] - p0[0], p1[1] - p0[1])));
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push(u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0], u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1]);
  }
}
function tangent(pts: Float32Array, atEnd: boolean): [number, number] {
  const n = pts.length;
  const dx = atEnd ? pts[n - 2] - pts[n - 4] : pts[2] - pts[0], dz = atEnd ? pts[n - 1] - pts[n - 3] : pts[3] - pts[1], d = hyp(dx, dz) || 1;
  return [dx / d, dz / d];
}

/** Called for a siren pursuer on a lane (police.ts). Starts a wrong-way run if one pays; returns true if it did. */
export function considerContraflow(S: SimCore, v: Vehicle, gx: number, gz: number): boolean {
  const net = S.net, L = net.g.links[v.link];
  if (L.kind !== LinkKind.Lane || net.len[v.link] - v.s > 22) return false;
  const tr = tried.get(v); if (tr && tr.link === v.link && S.t - tr.t < 1) return false; // (re-checked each second while in reach of the corner)
  tried.set(v, { link: v.link, t: S.t });
  contraStats.considered = (contraStats.considered ?? 0) + 1;
  if (S.t - (lastRun.get(v) ?? -1e9) < 30) return why('cooldown');
  const J = L.endJ; if (J < 0) return why('noEndJunction');
  // the run leaves the lane's queue: nobody may be ahead of us on the rest of our own lane, unless they've pulled
  // over for the siren far enough to drive past (the same clearance the run itself keeps once stuck: 0.1 m)
  if (S.occ[v.link].some((w) => w !== v && w.s > v.s - 1 && Math.abs(w.lat - v.lat) < (w.wid + v.wid) / 2 + 0.1)) return why('ownLaneAhead');
  const tl = nearestLane(S, gx, gz); if (tl.lane < 0) return why('targetOffLanes');
  const tg = net.g.links[tl.lane].group;
  const legal = routeCost(S, L.group, tg);
  const jx = net.g.junctions[J].x, jz = net.g.junctions[J].z, dJ = hyp(gx - jx, gz - jz);
  // close behind the suspect a smaller saving is worth it (gameplay's chases: the tail is 60-120 m back)
  // the tail (mode 'pursue': the car on his bumper, the one the player sees) takes a one-way for 25 m: the movie moment
  // (gameplay, 9 Dec: the other roles chase role targets ahead of him, where the legal way is already short)
  const need = v.cop?.mode === 'pursue' ? 25 : hyp(gx - v.x, gz - v.z) < 120 && v.cop?.mode !== 'goto' ? 40 : 80;
  let best: { lane: number; exit: number; cost: number } | null = null;
  let cand = 0, reason = 'noOneWayIntoThisCorner';
  for (const [g, lanes] of net.groups) {
    if (g === L.group) continue;
    const G0 = net.g.links[lanes[0]];
    if (G0.endJ !== J || net.g.roads[G0.owner].oneway === 0) continue;
    cand++;
    const glen = net.len[lanes[0]]; if (glen < 30 || glen > 260) { reason = 'blockLength'; continue; }
    const A = G0.startJ; if (A < 0) continue;
    const ax = net.g.junctions[A].x, az = net.g.junctions[A].z;
    if (hyp(gx - ax, gz - az) > dJ + 15) { reason = 'notCloser'; continue; } // a quick pre-filter only: the route cost below decides (it must save 40-80 m); a far end level with this corner can still be the short way round
    // a clear lane at our end (nobody queued at the line we drive into), the one nearest the middle of the road
    let lane = -1;
    for (let i = lanes.length - 1; i >= 0; i--) { const l = lanes[i]; if (!S.occ[l].some((w) => w.s > net.len[l] - 30)) { lane = l; break; } }
    if (lane < 0) { reason = 'laneQueued'; continue; }
    for (const [h, hl] of net.groups) {
      if (h === g) continue;
      const H0 = net.g.links[hl[0]]; if (H0.startJ !== A || net.len[hl[0]] < 15) continue;
      const cost = glen + routeCost(S, h, tg);
      if (cost + need < legal && (!best || cost < best.cost)) best = { lane, exit: hl[0], cost };
      else if (!best) reason = 'savingTooSmall';
    }
  }
  if (!best) return why(reason);
  contraStats.taken = (contraStats.taken ?? 0) + 1; void cand; lastRun.set(v, S.t);
  // the path: into the lane at our end, up it against traffic, round into the exit lane
  const G = net.g.links[best.lane].pts, X = net.g.links[best.exit].pts, P = L.pts;
  const out: number[] = [P[P.length - 2], P[P.length - 1]];
  const d0 = tangent(P, true), tG = tangent(G, true), tGs = tangent(G, false), tX = tangent(X, false);
  const p0: [number, number] = [P[P.length - 2], P[P.length - 1]], p1: [number, number] = [G[G.length - 2], G[G.length - 1]];
  let k = hyp(p1[0] - p0[0], p1[1] - p0[1]) / 2.5;
  bez(out, p0, [p0[0] + d0[0] * k, p0[1] + d0[1] * k], [p1[0] + tG[0] * k, p1[1] + tG[1] * k], p1);
  const sJ1 = out.length / 2;
  for (let i = G.length - 4; i >= 0; i -= 2) out.push(G[i], G[i + 1]);
  const q0: [number, number] = [G[0], G[1]], r0: [number, number] = [X[0], X[1]];
  k = hyp(r0[0] - q0[0], r0[1] - q0[1]) / 2.5;
  const sJ2i = out.length / 2;
  bez(out, q0, [q0[0] - tGs[0] * k, q0[1] - tGs[1] * k], [r0[0] - tX[0] * k, r0[1] - tX[1] * k], r0);
  out.push(r0[0] + tX[0] * 3, r0[1] + tX[1] * 3);
  const pts = Float32Array.from(out), cum = new Float32Array(pts.length / 2);
  for (let i = 1; i < cum.length; i++) cum[i] = cum[i - 1] + hyp(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]);
  const len = cum[cum.length - 1];
  const left = net.len[v.link] - v.s;
  const aside = Math.abs(v.lat) > 1; // (out beside the queue: it comes back only past the nose of the first at the line, or each stands waiting for the other)
  v.contra = { fade: aside ? 3 : left > 6 ? -6 : -left, over: aside ? 9 : left > 6 ? 6 : 8, pts, cum, len, slow: [[0, cum[sJ1 - 1] + 6], [cum[sJ2i - 1] - 15, len]], exitLane: best.exit, exitS: 3, stuck: 0 };
  occRemoveV(S, v);
  (v as any).clat = v.lat; // (out in the gutter beside the queue: it stays there until it swings out, not snapped onto the lane line beside a car)
  v.state = 'contraflow'; v.next = -1; v.want = -1; v.latTarget = 0; // (v.lat stays till it rejoins: the pose is worked out once more this step)
  (v as any).cs = -(net.len[v.link] - v.s); // negative: still on its own lane, catching up to the path start
  S.emit('policeWrongWay', { id: v.id, street: net.roadName(net.g.links[best.lane].owner), x: v.x, z: v.z, saved: Math.round(legal - best.cost) });
  return true;
}

/** Per-step motion along the wrong-way path (stepVehicles). */
export function stepContraflow(S: SimCore, v: Vehicle, dt: number) {
  const C = v.contra!, net = S.net;
  let s = (v as any).cs as number;
  // pose: before the path starts, still on its own lane
  const poseAt = (ss: number, o: number[]) => {
    if (ss < 0) { const L = net.g.links[v.link], len = net.len[v.link]; sampleLane(L.pts, net.cum[v.link], len + ss, o); }
    else sampleLane(C.pts, C.cum, Math.min(ss, C.len), o);
    // (swings out from where it is: started 2.6 m before the line it used to jump sideways, into the car it stood beside)
    const lat = ((v as any).clat ?? 0) * Math.max(0, Math.min(1, 1 - (ss - C.fade) / C.over)); o[0] -= o[3] * lat; o[1] += o[2] * lat;
  };
  const o = [0, 0, 0, 0];
  poseAt(s, o);
  const fx = o[2], fz = o[3];
  // what's on the path ahead (cars, people in the road, the player): gap to the nearest
  let gap = Infinity;
  const latTol = (C.stuck > 3 ? 0.1 : 0.6);
  S.vGrid.query(v.x + fx * 16, v.z + fz * 16, 20, (i) => {
    const w = S.vehicles[i]; if (!w || w === v || !w.alive) return;
    const rx = w.x - v.x, rz = w.z - v.z, ahead = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
    if (ahead > 0 && side < (w.wid + v.wid) / 2 + latTol) { const cl = Math.max(0, -(-Math.sin(w.yaw) * fx - Math.cos(w.yaw) * fz) * w.v); gap = Math.min(gap, ahead - (w.len + v.len) / 2 - cl * 1.2); } // (oncoming: its closing speed eats the gap)
  });
  // the path itself, 2-10 m on (it curves back toward the exit lane: a truck pulled in at the kerb beside a bend isn't
  // straight ahead of the bonnet, but the bend runs into it)
  // (from before the bend, and where a car moving along beside it will be by then: it swung into a cab keeping pace with it)
  if (s >= -14) for (let a = 2; a <= (v.v > 7 ? 16 : 10); a += 2) {
    const T = a / Math.max(3, v.v);
    const pp = [0, 0, 0, 0]; poseAt(s + a, pp);
    S.vGrid.query(pp[0], pp[1], 14, (i) => {
      const w = S.vehicles[i]; if (!w || w === v || !w.alive) return;
      const wx = -Math.sin(w.yaw) * w.v * T, wz = -Math.cos(w.yaw) * w.v * T; if (s < 0 && (w.x - v.x) * fx + (w.z - v.z) * fz < -v.len / 2) return; // (behind it on its own lane)
      const rx = w.x + wx - pp[0], rz = w.z + wz - pp[1], al = Math.abs(rx * pp[2] + rz * pp[3]), sd = Math.abs(rx * pp[3] - rz * pp[2]);
      if (al < (w.len + v.len) / 2 && sd < (w.wid + v.wid) / 2 + 0.2) gap = Math.min(gap, a - v.len / 2 - 0.5);
    });
  }
  S.pGrid.query(v.x + fx * 8, v.z + fz * 8, 10, (i) => {
    const p = S.peds[i]; if (!p || !p.onRoad) return;
    const rx = p.x - v.x, rz = p.z - v.z, ahead = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
    if (ahead > 0 && side < v.wid / 2 + 0.8) gap = Math.min(gap, ahead - v.len / 2 - 1);
  });
  for (const a of S.actors) {
    const rx = a.x - v.x, rz = a.z - v.z, ahead = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
    if (ahead > 0 && side < v.wid / 2 + a.radius + 0.4) gap = Math.min(gap, ahead - v.len / 2 - a.radius - 1);
  }
  const slow = C.slow.some(([a, b]) => s > a - 10 && s < b);
  const vmax = slow ? 6 : 12;
  const want = Math.min(vmax, Math.sqrt(Math.max(0, 2 * 3.5 * (gap - 2.5))));
  v.v = want > v.v ? Math.min(want, v.v + 3 * dt) : Math.max(want, v.v - 7 * dt);
  C.stuck = v.v < 0.3 ? C.stuck + dt : 0;
  s += v.v * dt; (v as any).cs = s;
  if (s < 0) v.s = net.len[v.link] + s; // (still in its own lane: its place there, for the occupancy lists)
  poseAt(s, o);
  v.x = o[0]; v.z = o[1]; v.yaw = Math.atan2(-o[2], -o[3]); v.acc = 0;
  if (s >= C.len - 3) {
    // rejoin traffic on the exit lane
    v.link = C.exitLane; v.s = C.exitS; v.prevLink = -1; v.lat = 0; v.state = 'drive'; v.contra = undefined; (v as any).cs = undefined; (v as any).clat = undefined;
    v.lcFrom = -1; v.lcT = 1; v.atLine = false;
    occInsertV(S, v); chooseRouteFor(S, v);
    S.emit('policeWrongWayEnd', { id: v.id, x: v.x, z: v.z });
  }
}

function sampleLane(pts: ArrayLike<number>, cum: ArrayLike<number>, s: number, out: number[]) {
  const n = cum.length;
  s = Math.max(0, Math.min(cum[n - 1], s));
  let i = 1; while (i < n - 1 && cum[i] < s) i++;
  const seg = cum[i] - cum[i - 1] || 1, t = Math.max(0, Math.min(1, (s - cum[i - 1]) / seg));
  const ax = pts[2 * i - 2], az = pts[2 * i - 1], bx = pts[2 * i], bz = pts[2 * i + 1];
  const dx = bx - ax, dz = bz - az, d = hyp(dx, dz) || 1;
  out[0] = ax + dx * t; out[1] = az + dz * t; out[2] = dx / d; out[3] = dz / d;
}

// ------------------------------------------------------------------ PIT ("ram" goal)
/**
 * A `ram` unit tails like `pursue`; when the target is fast (> 6 m/s), 5-22 m ahead on roughly the same line,
 * and nothing else is between, it leaves its lane and drives for the target's rear quarter (state `ramming`),
 * closing 3-7 m/s (by distance), angle 10-50 deg off his line. On contact: `policeRam {id, target, x, z, relSpeed, angleDeg, side}`
 * (gameplay classifies pit / tbone / shunt; the spin is physics); then it rejoins the nearest lane. Gives up after
 * 4 s, or if anything else gets in the way. One try per 10 s.
 */
export function considerRam(S: SimCore, v: Vehicle, target: string): boolean {
  const c = v.cop!;
  if ((c.ramCd ?? 0) > S.t || v.v < 5) return false;
  const a = S.actors.find((x) => x.id === target); if (!a) return false;
  const sp = hyp(a.vx, a.vz); if (sp < 6) return false;
  const tx = a.vx / sp, tz = a.vz / sp, fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
  if (tx * fx + tz * fz < 0.75) return false; // same way
  const rx = a.x - v.x, rz = a.z - v.z, ahead = rx * fx + rz * fz, side = rx * fz - rz * fx;
  if (ahead < 5 || ahead > 22 || Math.abs(side) > 4) return false; // (from 5 m: a unit right on his bumper goes for the quarter too)
  if (blocked(S, v, a.x, a.z, target)) { c.ramCd = S.t + 2; return false; }
  c.ramCd = S.t + 10;
  occRemoveV(S, v);
  v.state = 'ramming'; v.ram = { target, t: 0, side: side >= 0 ? 1 : -1 };
  S.emit('policeRamStart', { id: v.id, target, x: v.x, z: v.z });
  return true;
}
function blocked(S: SimCore, v: Vehicle, x: number, z: number, target: string): boolean {
  let hit = false;
  const dx = x - v.x, dz = z - v.z, L = hyp(dx, dz) || 1, ux = dx / L, uz = dz / L;
  S.vGrid.query((v.x + x) / 2, (v.z + z) / 2, L / 2 + 4, (i) => {
    const w = S.vehicles[i]; if (hit || !w || w === v || !w.alive) return;
    const rx = w.x - v.x, rz = w.z - v.z, al = rx * ux + rz * uz, side = Math.abs(rx * uz - rz * ux);
    if (al > 0 && al < L + 2 && side < (w.wid + v.wid) / 2 + 0.8) hit = true;
  });
  S.pGrid.query((v.x + x) / 2, (v.z + z) / 2, L / 2 + 3, (i) => { const p = S.peds[i]; if (p && p.onRoad) { const rx = p.x - v.x, rz = p.z - v.z, al = rx * ux + rz * uz, side = Math.abs(rx * uz - rz * ux); if (al > 0 && al < L && side < 2) hit = true; } });
  void target;
  return hit;
}
export function stepRam(S: SimCore, v: Vehicle, dt: number) {
  const R = v.ram!, net = S.net;
  R.t += dt;
  const a = S.actors.find((x) => x.id === R.target);
  const end = (why: string) => {
    // rejoin the nearest lane running our way (keeping the sideways offset, which eases out)
    let best = -1, bd = 3, bs = 0, blat = 0;
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    for (const l of net.lanesNear(v.x, v.z, 6, new Set())) {
      const L = net.g.links[l]; if (L.kind !== LinkKind.Lane) continue;
      const o = [0, 0, 0, 0];
      const pr = projectS(L.pts, net.cum[l], v.x, v.z, o);
      if (o[2] * fx + o[3] * fz < 0.7) continue;
      if (pr.d < bd) { bd = pr.d; best = l; bs = pr.s; blat = pr.lat; }
    }
    if (best < 0) { // no lane our way within 3 m yet: carry straight on (steering back to the road ahead) and try again
      R.t = Math.min(R.t, 3.9); R.giveUp = true;
      const fx2 = -Math.sin(v.yaw), fz2 = -Math.cos(v.yaw); v.x += fx2 * v.v * dt; v.z += fz2 * v.v * dt; v.v = Math.max(4, v.v - 4 * dt);
      return;
    }
    v.ram = undefined;
    v.link = best; v.s = Math.max(0.5, Math.min(net.len[best] - 0.5, bs)); v.lat = blat; v.latTarget = 0;
    v.state = 'drive'; v.lcFrom = -1; v.lcT = 1; v.prevLink = -1; v.atLine = false;
    occInsertV(S, v); chooseRouteFor(S, v);
    S.emit('policeRamEnd', { id: v.id, why, rejoined: true });
  };
  if (!a || R.t > 4 || R.giveUp) return end(R.giveUp ? 'rejoin' : a ? 'timeout' : 'lost');
  const sp = hyp(a.vx, a.vz) || 0.01, tx = a.vx / sp, tz = a.vz / sp, nx = -tz, nz = tx; // his right = (-tz, tx)
  // aim: his rear quarter on our side
  const ax = a.x - tx * (a.radius + 0.6) + nx * R.side * 0.9, az = a.z - tz * (a.radius + 0.6) + nz * R.side * 0.9;
  const dx = ax - v.x, dz = az - v.z, d = hyp(dx, dz);
  // steer (limited turn rate), keep 10-50 deg off his line
  const want = Math.atan2(-dx, -dz);
  let dy = want - v.yaw; if (dy > Math.PI || dy < -Math.PI) dy -= 2 * Math.PI * Math.round(dy / (2 * Math.PI));
  v.yaw += Math.max(-1.4 * dt, Math.min(1.4 * dt, dy));
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
  const close = Math.max(3, Math.min(7, d / 3)); // (closing 3-7 m/s by distance: from 22 m back it lands inside the 4 s try)
  v.v = Math.min(sp + close + 2, Math.max(v.v, sp + close));
  // anything else in the way: abort
  if (blocked(S, v, v.x + fx * 6, v.z + fz * 6, R.target)) return end('blocked');
  v.x += fx * v.v * dt; v.z += fz * v.v * dt;
  // contact: our nose reaches his rear quarter
  if (d < v.len / 2 + 0.4) {
    const ang = Math.acos(Math.max(-1, Math.min(1, fx * tx + fz * tz))) * 180 / Math.PI;
    S.emit('policeRam', { id: v.id, target: R.target, x: (v.x + a.x) / 2, z: (v.z + a.z) / 2, relSpeed: +(v.v - (fx * a.vx + fz * a.vz)).toFixed(1), angleDeg: Math.round(ang), side: R.side > 0 ? 'right' : 'left' });
    v.v = Math.max(0, sp - 2);
    return end('contact');
  }
}
function projectS(pts: Float32Array, cum: ArrayLike<number>, x: number, z: number, o: number[]) {
  let bd = Infinity, bs = 0, blat = 0;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], az = pts[i + 1], dx = pts[i + 2] - ax, dz = pts[i + 3] - az, L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    const px = ax + dx * t, pz = az + dz * t, d = hyp(x - px, z - pz);
    if (d < bd) { bd = d; const L = Math.sqrt(L2); bs = cum[i / 2] + t * L; o[2] = dx / L; o[3] = dz / L; blat = (x - px) * (-dz / L) + (z - pz) * (dx / L); }
  }
  return { d: bd, s: bs, lat: blat };
}
