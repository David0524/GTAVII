/**
 * Driving in a chase (oversight: "make chases exciting"). A mission car that's fleeing, hunting or racing leaves the
 * lane rules and drives the whole width of the street:
 *
 *  - Ten times a second it looks 2.6 s ahead: for each line it could take across the road (its lanes, between lanes,
 *    the oncoming side of a two-way street, an empty kerb lane) it predicts where every car and person will be, and
 *    takes the line with the most room and speed. Then it steers there within its grip.
 *  - Red lights: it lifts off, looks, and goes. Corners: cut on the inside, over the kerb where nobody stands.
 *  - Nerve and skill come from `level` (easy, normal, hard) and `temper`: top speed, how close it shaves the oncoming
 *    cars, and how often it gets something wrong the player can use (runs wide, stalls, misses a gap).
 *  - Never through anyone: it brakes for people, and stops rather than enter another car. It never takes a one-way
 *    street the wrong way (that is for police siren pursuits only).
 *
 * The car is off the lane lists while it does this (state 'contraflow', as in police wrong-way runs), so everyone else
 * sees an obstacle: they brake, lean on the horn and swerve. No random numbers are drawn: same seed, same chase.
 */
import { hyp } from './geom';
import { dodge } from './peds';
import type { SimCore, Vehicle } from './state';
import { LinkFlag, LinkKind, Turn } from './laneFormat';
import { Sig } from './network';
import { chooseRouteFor, honk, occInsertV, occRemoveV } from './traffic';

export type ChaseLevel = 'easy' | 'normal' | 'hard';
interface Skill { top: number; corner: number; shave: number; every: number; accel: number }
const SKILL: Record<ChaseLevel, Skill> = {
  easy: { top: 13, corner: 6.5, shave: 0.7, every: 8, accel: 3.4 },
  normal: { top: 15.5, corner: 7.5, shave: 0.5, every: 19, accel: 4 },
  hard: { top: 18.5, corner: 9, shave: 0.35, every: 38, accel: 4.8 },
};
export interface ChaseDrive {
  links: number[]; pts: number[]; cum: number[]; at: number[];
  s: number; lat: number; latT: number; vl: number; planT: number; vWant: number;
  skill: Skill; temper: number; salt: number; n: number;
  mistake: '' | 'wide' | 'stall' | 'late'; mT: number; nextM: number;
  leaving: boolean; stuck: number; onc: boolean; kerb: boolean; redLink: number; hornT: number;
  /** backing up: metres left */ back: number; scareT: number; /** where it last got anywhere, and how long ago */ hx: number; hz: number; hT: number; jumpT: number; hitT: number; why: string;
  /** 0..1.4: how hard it's trying (agents.ts sets it by the distance) */ pace: number;
  /** nothing to prove: waits at a red like anyone else */ calm: boolean;
  /** hold this far behind this point, matching its speed (a pursuer on someone's tail) */ tail: { x: number; z: number; v: number } | null;
}
const HORIZON = 2.6, DT = 0.2, LOOK = 80, BRAKE = 7;
const o = [0, 0, 0, 0];
const u01 = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x3c6ef372, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

function push(S: SimCore, D: ChaseDrive, link: number) {
  const P = S.net.g.links[link].pts; let i = 0;
  if (D.pts.length && hyp(D.pts[D.pts.length - 2] - P[0], D.pts[D.pts.length - 1] - P[1]) < 0.05) i = 2;
  D.links.push(link); D.at.push(D.cum.length ? D.cum[D.cum.length - 1] : 0);
  for (; i < P.length; i += 2) { const n = D.pts.length; D.cum.push(n ? D.cum[D.cum.length - 1] + hyp(P[i] - D.pts[n - 2], P[i + 1] - D.pts[n - 1]) : 0); D.pts.push(P[i], P[i + 1]); }
}
function poseAt(D: ChaseDrive, s: number, out: number[]) {
  const n = D.cum.length; s = Math.max(0, Math.min(D.cum[n - 1], s)); let i = 1; while (i < n - 1 && D.cum[i] < s) i++;
  const ax = D.pts[2 * i - 2], az = D.pts[2 * i - 1], dx = D.pts[2 * i] - ax, dz = D.pts[2 * i + 1] - az, d = hyp(dx, dz) || 1, t = (s - D.cum[i - 1]) / d;
  out[0] = ax + dx * t; out[1] = az + dz * t; out[2] = dx / d; out[3] = dz / d;
}
/** (x, z) in the path's frame: how far along, how far to the right. Behind the path's start is behind it (s < 0): the car on
 *  its tail as it takes a new block isn't an obstacle in front (one stood still for a minute like that). */
function project(D: ChaseDrive, x: number, z: number, from: number, to: number, out: number[]): boolean {
  let bd = Infinity;
  for (let i = 1; i < D.cum.length; i++) {
    if (D.cum[i] < from || D.cum[i - 1] > to) continue;
    const ax = D.pts[2 * i - 2], az = D.pts[2 * i - 1], dx = D.pts[2 * i] - ax, dz = D.pts[2 * i + 1] - az, L = hyp(dx, dz) || 1, ux = dx / L, uz = dz / L;
    const t = Math.max(i === 1 ? -20 : 0, Math.min(L, (x - ax) * ux + (z - az) * uz)), d = hyp(x - ax - ux * t, z - az - uz * t);
    if (d < bd) { bd = d; out[0] = D.cum[i - 1] + t; out[1] = (x - ax) * -uz + (z - az) * ux; out[2] = ux; out[3] = uz; }
  }
  return bd < Infinity;
}
const linkIndex = (D: ChaseDrive, s: number) => { let i = D.links.length - 1; while (i > 0 && D.at[i] > s) i--; return i; };

/** Take the wheel. */
export function startChase(S: SimCore, v: Vehicle, level: ChaseLevel, temper: number, salt: number) {
  const D: ChaseDrive = { links: [], pts: [], cum: [], at: [], s: v.s, lat: v.lat, latT: v.lat, vl: 0, planT: 0, vWant: 0, skill: SKILL[level], temper, salt, n: 0,
    mistake: '', mT: 0, nextM: 0, leaving: false, stuck: 0, onc: false, kerb: false, redLink: -1, hornT: 0, back: 0, scareT: 0, hx: 0, hz: 0, hT: 0, jumpT: 0, hitT: 0, why: '', pace: 1, calm: false, tail: null };
  D.nextM = SKILL[level].every * (0.7 + 0.6 * u01(salt, 1));
  push(S, D, v.link); if (S.net.g.links[v.link].kind !== LinkKind.Lane) push(S, D, S.net.g.links[v.link].next[0]);
  occRemoveV(S, v); v.lcFrom = -1; v.lcT = 1; v.state = 'contraflow'; v.chase = D; v.want = v.next = -1;
}
/** Room at the end of the current lane to change its mind about the corner? */
export function chaseCanTurn(S: SimCore, v: Vehicle): boolean {
  const D = v.chase!; return S.net.g.links[v.link].kind === LinkKind.Lane && S.net.len[v.link] - v.s > 3 + Math.max(0, v.v) * 0.75 && !D.leaving;
}
/** A new path only if the car stands on it where it stood: in the middle of a junction there may be no such place, and it jumped 2-3 m to and fro. */
const old = { links: [] as number[], pts: [] as number[], cum: [] as number[], at: [] as number[], s: 0, lat: 0, latT: 0 };
const copy = (a: number[], b: number[]) => { a.length = b.length; for (let k = 0; k < b.length; k++) a[k] = b[k]; };
function keep(D: ChaseDrive) { copy(old.links, D.links); copy(old.pts, D.pts); copy(old.cum, D.cum); copy(old.at, D.at); old.s = D.s; old.lat = D.lat; old.latT = D.latT; }
function moved(D: ChaseDrive, x: number, z: number): boolean {
  poseAt(D, D.s, o); if (hyp(o[0] - o[3] * D.lat - x, o[1] + o[2] * D.lat - z) < 0.35) return false;
  copy(D.links, old.links); copy(D.pts, old.pts); copy(D.cum, old.cum); copy(D.at, old.at); D.s = old.s; D.lat = old.lat; D.latT = old.latT; return true;
}
/** The way out of this block (a connector from any of its lanes). */
export function chaseTurn(S: SimCore, v: Vehicle, conn: number) {
  const D = v.chase!, net = S.net; if (conn < 0 || net.g.links[v.link].kind !== LinkKind.Lane) return;
  const src = S.srcLane[conn]; if (D.links[linkIndex(D, D.s) + 1] === conn && src === v.link) return;
  poseAt(D, D.s, o); const x = o[0] - o[3] * D.lat, z = o[1] + o[2] * D.lat, off = D.latT - D.lat;
  keep(D); D.links.length = D.pts.length = D.cum.length = D.at.length = 0; push(S, D, src);
  project(D, x, z, -1, Infinity, o); D.s = o[0]; D.lat = o[1]; D.latT = D.lat + off; if (moved(D, x, z)) return;
  push(S, D, conn); push(S, D, net.g.links[conn].next[0]); v.link = src; v.s = D.s;
}
/** The corner the one it's after just took: the way through this junction that passes nearest them. Even a few metres into
 *  the junction it can still swing after them. Whether it did. */
export function chaseFollow(S: SimCore, v: Vehicle, tx: number, tz: number): boolean {
  const D = v.chase!, net = S.net, i = linkIndex(D, D.s), on = net.g.links[v.link].kind !== LinkKind.Lane, src = on ? D.links[i - 1] : v.link;
  if (D.leaving || src === undefined || (on ? v.s > 7 : net.len[src] - v.s > 45)) return false;
  let best = -1, bd = 4; for (const l of net.groups.get(net.g.links[src].group) ?? []) for (const c of net.g.links[l].next) { const P = net.g.links[c].pts; for (let k = 2; k < P.length; k += 2) { const d = hyp(P[k] - tx, P[k + 1] - tz); if (d < bd) { bd = d; best = c; } } }
  if (best < 0) return false; if (net.g.links[D.links[on ? i : i + 1] ?? best]?.next[0] === net.g.links[best].next[0]) return true;
  const L = S.srcLane[best], off = D.latT - D.lat; poseAt(D, D.s, o); const x = o[0] - o[3] * D.lat, z = o[1] + o[2] * D.lat;
  keep(D); D.links.length = D.pts.length = D.cum.length = D.at.length = 0; push(S, D, L); push(S, D, best); push(S, D, net.g.links[best].next[0]);
  project(D, x, z, -1, Infinity, o); D.s = o[0]; D.lat = o[1]; D.latT = D.lat + off; if (moved(D, x, z)) return true; const j = linkIndex(D, D.s); v.link = D.links[j]; v.s = D.s - D.at[j]; D.planT = 0;
  return true;
}
/** Back to ordinary driving, as soon as it's in a lane with room. */
export function endChase(v: Vehicle) { if (v.chase) v.chase.leaving = true; }

/** How far right (+) and left (-) of the path it may go at path position s. own: the left edge of its own side. */
const EX = { l: 0, r: 0, own: 0 };
/** kerb: up over the kerb too (the parking lane and 2 m of sidewalk), where there's no parked car */
function extent(S: SimCore, D: ChaseDrive, s: number, wid: number, kerb = false) {
  const i = linkIndex(D, s), L = S.net.g.links[D.links[i]], W = L.width, h = wid / 2 + 0.25;
  if (L.kind !== LinkKind.Lane && L.turn === Turn.Straight && i > 0) { // straight over: the road's own width
    extent(S, D, D.at[i] - 0.1, wid, kerb && s < D.at[i] + 6); EX.l = Math.max(EX.l, EX.own); return;
  }
  if (L.kind !== LinkKind.Lane) { // through a junction: near the line, more on the inside of a bend
    EX.l = L.turn === Turn.Left ? -3.5 : -5;  EX.r = L.turn === Turn.Right ? (kerb ? 3.6 : 1.5) : 2.5; EX.own = EX.l; return;
  }
  const left = (L.laneCount - 1 - L.laneIndex) * W + W / 2; EX.r = L.laneIndex * W + W / 2 - h; EX.own = -left + h; EX.l = EX.own;
  if (S.net.g.roads[L.owner].oneway === 0) EX.l = -left - Math.max(1, L.laneCount) * W + h;
  // (an empty kerb lane)
  const s0 = s - D.at[i], len = S.net.len[D.links[i]];
  if (kerb) { const k = L.laneIndex === 0 ? D.links[i] : (S.net.groups.get(L.group) ?? [])[0]; if (k !== undefined && s0 > 12 && !S.parked?.occupied(k, s0 - 4, Math.min(len, s0 + 16), 1)) EX.r += 4.2; return; }
  if ((L.flags & LinkFlag.RightKerbRoom) && s0 > 10 && s0 < len - 34) { const k = L.laneIndex === 0 ? D.links[i] : (S.net.groups.get(L.group) ?? [])[0]; if (k !== undefined && !S.parked?.occupied(k, s0 - 5, s0 + 30, 1)) EX.r += 2; }
}

// everything that could be in the way, in the path's frame, refilled at each look
interface Thing { s: number; l: number; vs: number; vl: number; hs: number; hl: number; ped: boolean; v: Vehicle | null }
const pool: Thing[] = []; let nT = 0;
function add(s: number, l: number, vs: number, vl: number, hs: number, hl: number, ped: boolean, v: Vehicle | null) {
  const t = pool[nT] ?? (pool[nT] = { s: 0, l: 0, vs: 0, vl: 0, hs: 0, hl: 0, ped: false, v: null }); nT++;
  t.s = s; t.l = l; t.vs = vs; t.vl = vl; t.hs = hs; t.hl = hl; t.ped = ped; t.v = v;
}
function look(S: SimCore, v: Vehicle, D: ChaseDrive, targetId: string, kerb: boolean) {
  nT = 0; poseAt(D, D.s + 28, o); const qx = o[0], qz = o[1], p = [0, 0, 0, 0], from = D.s - 14, to = D.s + LOOK;
  S.vGrid.query(qx, qz, 62, (i) => {
    const w = S.vehicles[i]; if (!w || w === v || !w.alive) return;
    if (!project(D, w.x, w.z, from, to, p) || Math.abs(p[1]) > 16) return;
    const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), al = Math.abs(fx * p[2] + fz * p[3]), ac = Math.abs(fx * -p[3] + fz * p[2]);
    add(p[0], p[1], w.v * (fx * p[2] + fz * p[3]), w.v * (fx * -p[3] + fz * p[2]), al * w.len / 2 + ac * w.wid / 2, ac * w.len / 2 + al * w.wid / 2, false, w);
  });
  S.pGrid.query(qx, qz, 45, (i) => {
    const q = S.peds[i]; if (!q || !q.alive || !(q.onRoad || S.net.g.walkEdges[q.edge]?.kind === 1 || kerb)) return;
    if (!project(D, q.x, q.z, from, to, p) || Math.abs(p[1]) > 9) return;
    const fx = -Math.sin(q.yaw), fz = -Math.cos(q.yaw); add(p[0], p[1], q.v * (fx * p[2] + fz * p[3]), q.v * (fx * -p[3] + fz * p[2]), 0.5, 0.75, true, null);
  });
  if (kerb) S.obsGrid.query(o[0], o[1], 45, (i) => { const b = S.obstacles[i]; if (b && project(D, b.x, b.z, from, to, p) && Math.abs(p[1]) < 14) add(p[0], p[1], 0, 0, b.r, b.r, false, null); });
  for (const a of S.actors) {
    if (!project(D, a.x, a.z, from, to, p) || Math.abs(p[1]) > 16) continue;
    if (a.id === targetId && D.tail) continue; // (the one it's after: it closes up by speed, below)
    add(p[0], p[1], a.vx * p[2] + a.vz * p[3], a.vx * -p[3] + a.vz * p[2], a.radius > 1.2 ? 2.6 : a.radius + 0.4, a.radius > 1.2 ? 1.1 : a.radius + 0.5, a.radius <= 1.2, null);
  }
}
const emit = (S: SimCore, v: Vehicle, what: string) => S.emit('chaseMoment', { id: v.id, what, x: v.x, z: v.z });

/** A corner it'll take within the 7 s a mistake at one lasts (with none coming, taking it wide or late showed nothing at all). */
function turnSoon(S: SimCore, v: Vehicle, D: ChaseDrive): boolean {
  const reach = Math.max(25, v.v * 6); for (let i = 0; i < D.links.length; i++) { const L = S.net.g.links[D.links[i]], d = D.at[i] - D.s; if (d > -2 && d < reach && L.kind !== LinkKind.Lane && L.turn !== Turn.Straight) return true; } return false;
}
/** Choose the line and the speed. */
function plan(S: SimCore, v: Vehicle, D: ChaseDrive, targetId: string) {
  const b = Math.max(0, D.back), sv = v.v; if (b > 0) { D.s -= b; v.v = 0; } // (backing up: the way on from where that ends)
  const i = linkIndex(D, D.s), c = D.links[i + (S.net.g.links[D.links[i]].kind === LinkKind.Lane ? 1 : 0)];
  // a right turn with an empty corner: often enough (by temper) it cuts it over the kerb
  const cut = c !== undefined && S.net.g.links[c].turn === Turn.Right && D.at[D.links.indexOf(c)] - D.s < 12 && u01(D.salt, c) < 0.3 + D.temper * 0.6 && !D.mistake && !D.calm;
  if ((!choose(S, v, D, targetId, false, false) && v.v < 9 && !D.leaving) || (cut && !D.leaving)) choose(S, v, D, targetId, true, cut);
  D.s += b; v.v = sv;
}
/** kerb: a second try with the kerb and the sidewalk as well. Whether it found a way on. */
function choose(S: SimCore, v: Vehicle, D: ChaseDrive, targetId: string, kerb: boolean, cut: boolean): boolean {
  const net = S.net, K = D.skill, was = D.latT, wasV = D.vWant; look(S, v, D, targetId, kerb || D.kerb);
  // the speed the road allows: corners, a red light, the end of the path
  let top = D.leaving ? 9 : K.top * Math.min(1.25, D.pace);
  const li = linkIndex(D, D.s);
  for (let i = li; i < D.links.length; i++) {
    const L = net.g.links[D.links[i]], d = Math.max(0, D.at[i] - D.s - v.len / 2);
    if (L.kind === LinkKind.Lane) continue;
    let vc = L.turn === Turn.Straight ? 99 : (L.turn === Turn.Right ? K.corner : K.corner * 1.2) * (D.mistake === 'late' ? 1.25 : D.mistake === 'wide' ? 0.75 : 1);
    if (i > li && net.laneSignalAt(D.links[i - 1], S) === Sig.Red) vc = D.calm ? 0 : Math.min(vc, D.temper > 0.7 ? 10 : 8); // (lifts off and looks)
    top = Math.min(top, Math.sqrt(vc * vc + 2 * 5 * d));
  }
  const endD = D.cum[D.cum.length - 1] - D.s - 4; top = Math.min(top, Math.sqrt(Math.max(0, 2 * 5 * endD)));
  if (D.tail && project(D, D.tail.x, D.tail.z, D.s - 14, D.s + LOOK, o) && Math.abs(o[1]) < 9) { const g = o[0] - D.s - 9; top = Math.min(top, g < 0 ? Math.max(0, D.tail.v * 0.6) : D.tail.v + Math.sqrt(2 * 4 * g)); }
  // where it may be: here, and by the next junction
  extent(S, D, D.s, v.wid, kerb || D.kerb); let l0 = EX.l, r0 = EX.r; const own = EX.own, road = kerb || D.kerb ? EX.r - (EX.r === 3.6 ? 2.1 : 4.2) : EX.r + 9;
  const ahead = extentAhead(S, D, v, kerb || D.kerb); if (ahead) { l0 = Math.max(l0, Math.min(ahead[0], D.lat)); r0 = Math.min(r0, Math.max(ahead[1], D.lat)); }
  if (ahead && (D.lat < ahead[0] - 1 || D.lat > ahead[1] + 1) || D.lat < EX.l - 6 || D.lat > EX.r + 6) top = Math.min(top, 5); // (over too far for this corner: slow enough to get across)
  if (D.leaving) { l0 = r0 = 0; }
  const margin = 0.2 + K.shave * 0.5 * (1.3 - D.temper * 0.6), h = v.len / 2, w = v.wid / 2;
  let best = D.lat, bs = -Infinity, bLim = 0, vAt = 0, crawl = false;
  const N = Math.max(1, Math.ceil((r0 - l0) / 0.9));
  for (let c = -1; c <= N; c++) {
    const lat = c < 0 ? Math.max(l0, Math.min(r0, D.lat)) : l0 + (r0 - l0) * c / N, side = Math.max(1.2, Math.min(3.6, v.v * 0.3));
    let slow = false, sc = -Infinity, lm = 0, tt = 0; const oncoming = lat < own - 0.5;
    for (let pass = 0; pass < 2; pass++) { // at speed; and, where that's no good, easing through at a crawl
    const cap = pass ? Math.min(top, 3.2) : top, sd = pass ? 1.5 : side; let tc = HORIZON, lim = cap, pen = pass ? 1.5 : 0;
    for (let k = 0; k < nT; k++) {
      const q = pool[k], ms = h + q.hs + (q.ped ? 0.8 : pass ? 0.15 : 0.4), ml = w + q.hl + (q.ped ? 0.5 : margin);
      if (q.ped ? q.s < D.s + h && v.v < 4 : q.s < D.s + 1 && Math.abs(q.l - D.lat) < ml && Math.abs(q.s - D.s) < ms) continue; // (already against it: pulling away is all there is)
      let hit = Infinity, s = D.s, vv = v.v;
      for (let t = DT; t <= HORIZON; t += DT) {
        vv = vv < cap ? Math.min(cap, vv + K.accel * DT) : Math.max(cap, vv - BRAKE * DT); s += vv * DT;
        const l = D.lat + Math.sign(lat - D.lat) * Math.min(Math.abs(lat - D.lat), sd * t);
        if (Math.abs(q.l + q.vl * t - l) < ml && Math.abs(q.s + q.vs * t - s) < ms) { hit = t; break; }
      }
      if (hit < Infinity && q.s > D.s - 1) { tc = Math.min(tc, hit); const gap = q.s - D.s - ms - 0.6; if (gap < 3) D.why = q.ped ? 'ped' : q.v ? 'car' : 'thing'; lim = Math.min(lim, Math.max(0, Math.max(0, q.vs) + Math.sqrt(2 * BRAKE * 0.7 * Math.max(0, gap)))); if (q.vs < -1) lim = Math.min(lim, Math.sqrt(Math.max(0, 2 * 3 * (gap + q.vs * 1.2)))); }
      else if (hit < Infinity) tc = Math.min(tc, hit); // (someone alongside or coming up behind on that line)
      if (Math.abs(q.l - lat) < ml) { // further up that line
        if (q.vs < -1 && q.s > D.s) { const meet = (q.s - D.s) / (v.v - q.vs + 1); if (meet < 4 - D.temper * 1.3) pen += 5; }
        else if (q.s > D.s && q.s - D.s < 75 && q.vs < v.v) pen += (1 - (q.s - D.s) / 75) * Math.min(1, (top - q.vs) / 8) * (q.vs < 2 ? 5 : 2.5);
      }
    }
    if (oncoming) pen += 1.1 - D.temper * 0.7; if (lat > road) pen += cut ? -0.8 : 1.2;
    pen += Math.abs(lat - D.lat) * 0.14 + Math.abs(lat - D.latT) * 0.1;
    if (D.mistake === 'wide' && net.g.links[D.links[li]].kind !== LinkKind.Lane) pen += net.g.links[D.links[li]].turn === Turn.Right ? (lat + 1.6) * 2 : (1.6 - lat) * 2;
    else if (net.g.links[D.links[li]].kind !== LinkKind.Lane) pen += net.g.links[D.links[li]].turn === Turn.Right ? -lat * 0.3 : net.g.links[D.links[li]].turn === Turn.Left ? lat * 0.3 : 0;
    const q = tc * 3 + Math.min(lim, cap) * 0.22 - pen; if (q > sc) { sc = q; lm = lim; tt = tc; slow = pass > 0; }
    if (tc >= HORIZON || v.v > 5) break;
    }
    if (sc > bs) { bs = sc; best = lat; bLim = lm; vAt = tt; crawl = slow; }
  }
  const go = vAt >= HORIZON ? (crawl ? Math.min(top, 3.2) : top) : bLim;
  if (kerb && (go <= wasV + (cut ? -1 : 0.5) || best <= road)) { D.latT = was; D.vWant = wasV; return false; } // (no better up there)
  if (go > 3) D.why = ''; D.latT = best; D.vWant = go; const up = D.lat > road + 0.4; if (up && !D.kerb) emit(S, v, 'kerb'); D.kerb = kerb || up;
  if (v.v > 6 && D.hitT <= 0 && net.g.links[D.links[li]].kind === LinkKind.Lane) { // so close along the parked cars that it takes a mirror off
    const L = net.g.links[D.links[li]]; extent(S, D, D.s, v.wid); if ((D.lat > EX.r - 0.12 && L.laneIndex === 0 && S.parked?.occupied(D.links[li], v.s - 1, v.s + 1, 1)) || (D.lat < EX.l + 0.12 && L.laneIndex === L.laneCount - 1 && S.parked?.occupied(D.links[li], v.s - 1, v.s + 1, -1))) { D.hitT = 3; emit(S, v, 'scrape'); }
  }
  const onc = D.lat < own - 1.2; if (onc && !D.onc) emit(S, v, 'oncoming'); D.onc = onc;
  return go > 2.5 || top < 3;
}
const AH = [0, 0];
/** within reach of the junction: the way through it bounds where it can be by then */
function extentAhead(S: SimCore, D: ChaseDrive, v: Vehicle, kerb: boolean): number[] | null {
  const i = linkIndex(D, D.s); if (S.net.g.links[D.links[i]].kind !== LinkKind.Lane || i + 1 >= D.links.length) return null;
  const d = D.at[i + 1] - D.s; if (d > 10 + v.v * 1.4) return null;
  extent(S, D, D.at[i + 1] + 0.5, v.wid, kerb); AH[0] = EX.l; AH[1] = EX.r; return AH;
}

const MTV = [0, 0];
/** How far two bodies overlap (negative: the gap between them). */
function depth(x: number, z: number, yaw: number, len: number, wid: number, w: Vehicle): number {
  const dx = w.x - x, dz = w.z - z; let pen = Infinity;
  for (let k = 0; k < 4; k++) {
    const y = (k < 2 ? yaw : w.yaw) + (k & 1) * Math.PI / 2, ax = -Math.sin(y), az = -Math.cos(y);
    const a = Math.abs(-Math.sin(yaw) * ax - Math.cos(yaw) * az) * len / 2 + Math.abs(Math.cos(yaw) * ax - Math.sin(yaw) * az) * wid / 2;
    const b = Math.abs(-Math.sin(w.yaw) * ax - Math.cos(w.yaw) * az) * w.len / 2 + Math.abs(Math.cos(w.yaw) * ax - Math.sin(w.yaw) * az) * w.wid / 2;
    const p = a + b - Math.abs(dx * ax + dz * az); if (p < pen) { pen = p; MTV[0] = ax; MTV[1] = az; }
  }
  return pen;
}

/** One step (stepVehicles). */
export function stepChase(S: SimCore, v: Vehicle, dt: number) {
  const D = v.chase!, net = S.net, K = D.skill, target = v.cop?.chaseId ?? '';
  // its mistakes, one at a time: what kind and when is its own (seeded) luck
  if (!D.leaving && (D.nextM -= dt) <= 0) {
    if (D.mistake) { D.mistake = ''; D.nextM = K.every * (0.7 + 0.6 * u01(D.salt, ++D.n)); }
    else { const r = u01(D.salt, 1000 + ++D.n); D.mistake = r < 0.3 || !turnSoon(S, v, D) ? 'stall' : r < 0.7 ? 'wide' : 'late'; D.nextM = D.mistake === 'stall' ? 1.3 + 0.9 * u01(D.salt, 2000 + D.n) : 7; if (D.mistake === 'stall') emit(S, v, 'stall'); }
  }
  if ((D.planT -= dt) <= 0) { D.planT = 0.1; plan(S, v, D, target); }
  const want = D.mistake === 'stall' ? 0 : D.vWant;
  let nv = want > v.v ? Math.min(want, v.v + K.accel * dt) : Math.max(want, v.v - (D.mistake === 'stall' ? 3 : BRAKE) * dt);
  // shut in: back up a few metres (if nobody's there) to swing out
  // to and fro behind a wall of cars at a light, getting nowhere: on the horn till they let it out
  if (hyp(v.x - D.hx, v.z - D.hz) > 5) { D.hx = v.x; D.hz = v.z; D.hT = 0; } else if (!D.leaving && D.pace > 0 && D.why !== 'ped' && (D.hT += dt) > 4) { D.hT = 1.5; D.scareT = 1; }
  if (D.back <= 0 && D.stuck > 0.9 && !D.leaving && D.pace > 0) { const room = D.why === 'ped' ? 0 : clearBehind(S, v, 6) - 0.8; D.back = room > 0.8 ? room : 0; D.stuck = 0; if (D.back) emit(S, v, 'reverse'); else D.scareT = 1; }
  if (D.back > 0) { nv = Math.max(-3.5, Math.min(0, v.v) - 4 * dt); D.back += nv * dt; if (D.back <= 0 || clearBehind(S, v, 1) < 0.7) { D.back = 0; nv = 0; } D.scareT = 1; }
  // steer: sideways speed within what the tyres hold
  const sm = Math.min(3.6, Math.max(0, nv) * (nv < 5 ? 0.6 : 0.3)), vlw = Math.max(-sm, Math.min(sm, (D.latT - D.lat) * 2.4)); D.vl += Math.max(-9 * dt, Math.min(9 * dt, vlw - D.vl));
  if (nv < 0.3) D.vl = 0;
  let s = D.s + nv * dt, lat = D.lat + D.vl * dt; poseAt(D, s, o);
  const face = (l: number) => { const y = Math.atan2(-o[2], -o[3]) - (nv < -0.2 ? Math.max(-0.4, Math.min(0.4, (D.latT - D.lat) * 0.3)) : Math.max(-0.38, Math.min(0.38, Math.atan2(D.vl, Math.max(3, nv))))); let d = y - v.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); void l; return v.yaw + Math.max(-2.4 * dt, Math.min(2.4 * dt, d)); };
  let x = o[0] - o[3] * lat, z = o[1] + o[2] * lat, yaw = face(lat), blocked = false;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  S.vGrid.query(x, z, 13, (i) => { const w = S.vehicles[i]; if (blocked || !w || w === v || !w.alive) return; const d = depth(x, z, yaw, v.len + 0.2, v.wid + 0.1, w); if (d > 0 && d > depth(v.x, v.z, v.yaw, v.len + 0.2, v.wid + 0.1, w) + 1e-4) blocked = true; });
  if (!blocked) S.pGrid.query(x + fx * (v.len / 2), z + fz * (v.len / 2), 3.5, (i) => { const q = S.peds[i]; if (!q || !q.alive || blocked) return; const rx = q.x - x, rz = q.z - z, al = rx * fx + rz * fz, sd = Math.abs(rx * fz - rz * fx); if (al > 0 && al < v.len / 2 + 0.7 && sd < v.wid / 2 + 0.35) blocked = true; });
  if (blocked) { // (its tail against someone: straight on, or straight back, without turning)
    const y0 = v.yaw, s1 = D.s + nv * dt; blocked = Math.abs(nv) < 0.05; poseAt(D, s1, o); const x1 = o[0] - o[3] * D.lat, z1 = o[1] + o[2] * D.lat;
    S.vGrid.query(x1, z1, 13, (i) => { const w = S.vehicles[i]; if (blocked || !w || w === v || !w.alive) return; const al = (w.x - v.x) * -Math.sin(y0) + (w.z - v.z) * -Math.cos(y0); if (al * nv < 0 && Math.abs(al) > 0.8) return; const d = depth(x1, z1, y0, v.len + 0.2, v.wid + 0.1, w); if (d > 0 && d > depth(v.x, v.z, y0, v.len + 0.2, v.wid + 0.1, w) + 1e-4) blocked = true; });
    if (!blocked) S.pGrid.query(x1 + fx * (v.len / 2), z1 + fz * (v.len / 2), 3.5, (i) => { const q = S.peds[i]; if (!q || !q.alive || blocked) return; const rx = q.x - x1, rz = q.z - z1, al = rx * fx + rz * fz, sd = Math.abs(rx * fz - rz * fx); if (al > 0 && al < v.len / 2 + 0.7 && sd < v.wid / 2 + 0.35) blocked = true; });
    if (!blocked) { D.vl = 0; s = s1; lat = D.lat; x = x1; z = z1; yaw = y0; }
  }
  if (blocked) { // (never into anyone: it stands on the brakes)
    if (v.v > 6) emit(S, v, 'brakes');
    if (D.back > 0) { D.back = 0; D.stuck = -2; } // (can't back up after all: forward again as soon as there's room)
    nv = 0; s = D.s; lat = D.lat; D.vl = 0; poseAt(D, s, o); x = o[0] - o[3] * lat; z = o[1] + o[2] * lat; yaw = v.yaw; D.planT = 0;
  }
  D.stuck = Math.abs(nv) < 0.4 && D.mistake !== 'stall' ? D.stuck + dt : 0;
  // hit: the other one stops dead and this one's knocked clear of it
  S.vGrid.query(x, z, 13, (i) => {
    const w = S.vehicles[i]; if (!w || w === v || !w.alive) return; const d = depth(x, z, yaw, v.len, v.wid, w); if (d < 0.03) return;
    const hard = hyp(-Math.sin(w.yaw) * w.v + Math.sin(yaw) * nv, -Math.cos(w.yaw) * w.v + Math.cos(yaw) * nv); if (hard > 2.5 && D.hitT <= 0) { D.hitT = 2; emit(S, v, 'crash'); w.honkCd = 0; honk(S, w, 'collision', 1); }
    if (w.state === 'drive') w.v *= 0.3; const m = Math.min(0.2, d) * (MTV[0] * (x - w.x) + MTV[1] * (z - w.z) < 0 ? -1 : 1), mx = MTV[0] * m, mz = MTV[1] * m;
    x += mx; z += mz; s += mx * o[2] + mz * o[3]; lat += mx * -o[3] + mz * o[2];
  });
  D.hitT -= dt; v.acc = (nv - v.v) / dt; v.v = nv; if (D.s < D.at[0] + 0.5) D.back = 0; D.s = s; D.lat = lat; v.x = x; v.z = z; v.yaw = yaw;
  // which link that is
  const i = linkIndex(D, s), was = v.link; v.link = D.links[i]; v.s = s - D.at[i]; v.lat = 0; v.latTarget = 0;
  if (was !== v.link) {
    const L = net.g.links[v.link];
    if (L.kind !== LinkKind.Lane && net.laneSignalAt(was, S) === Sig.Red) emit(S, v, 'red');
    if (L.kind === LinkKind.Lane && i === D.links.length - 1) { // a new block: the old one is behind
      const l = D.lat; D.links.length = D.pts.length = D.cum.length = D.at.length = 0; const at = v.s; push(S, D, v.link); D.s = at; D.lat = l;
    }
  }
  if ((D.mistake === 'wide' || D.mistake === 'late') && net.g.links[v.link].kind !== LinkKind.Lane && net.g.links[v.link].turn !== Turn.Straight && D.redLink !== v.link) { D.redLink = v.link; emit(S, v, D.mistake); }
  react(S, v, D, dt);
  if (D.leaving && Math.abs(D.lat) < 0.35 && net.g.links[v.link].kind === LinkKind.Lane && v.s > 3 && v.s < net.len[v.link] - 10
    && !S.occ[v.link].some((w) => Math.abs(w.s - v.s) < (w.len + v.len) / 2 + 2)) {
    v.lat = D.lat; v.chase = undefined; v.state = 'drive'; v.prevLink = -1; v.atLine = false; occInsertV(S, v); chooseRouteFor(S, v);
  }
}
/** Room behind its back bumper, up to `m` metres. */
function clearBehind(S: SimCore, v: Vehicle, m: number): number {
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), h = v.len / 2; let room = m;
  const near = (x: number, z: number, r: number) => { const rx = x - v.x, rz = z - v.z, al = rx * fx + rz * fz; if (al > 0 && al - h - r < room && Math.abs(rx * fz - rz * fx) < v.wid / 2 + Math.min(r, 1.1) + 0.3) room = Math.max(0, al - h - r); };
  S.vGrid.query(v.x + fx * 6, v.z + fz * 6, 12, (i) => { const w = S.vehicles[i]; if (w && w !== v && w.alive) near(w.x, w.z, w.len / 2); });
  S.pGrid.query(v.x + fx * 5, v.z + fz * 5, 8, (i) => { const q = S.peds[i]; if (q?.alive) near(q.x, q.z, 0.4); });
  for (const a of S.actors) near(a.x, a.z, a.radius);
  return room;
}
/** Drivers it bears down on: horn, and a swerve away from it. */
function react(S: SimCore, v: Vehicle, D: ChaseDrive, dt: number) {
  D.jumpT -= dt; const push = D.scareT > 0 && v.v < 3; if (D.jumpT <= 0 && (push || v.v > 3)) { D.jumpT = 0.2; const e = push ? 1 : v.v; dodge(S, v.x, v.z, -Math.sin(v.yaw) * e, -Math.cos(v.yaw) * e, 1.1, `contra${v.id}`, push); }
  if ((D.scareT -= dt) > 0 && (D.hornT -= dt) <= 0) { // leaning on the horn at the cars that shut it in: whoever has a clear way out takes it, red light or not
    D.hornT = 0.5; const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw); honk(S, v, 'chase', 1);
    S.vGrid.query(v.x + fx * 6, v.z + fz * 6, 14, (i) => { const w = S.vehicles[i]; if (!w || w === v || !w.alive || w.cop || w.state !== 'drive' || w.v > 1) return; const rx = w.x - v.x, rz = w.z - v.z, al = rx * fx + rz * fz; if (al > 1 && al < 18 && Math.abs(rx * fz - rz * fx) < 2.6) w.scaredT = S.t + 3; });
    return;
  }
  if ((D.hornT -= dt) > 0 || v.v < 5) return; D.hornT = 0.2;
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
  S.vGrid.query(v.x + fx * 14, v.z + fz * 14, 20, (i) => {
    const w = S.vehicles[i]; if (!w || w === v || !w.alive || w.cop || w.state !== 'drive') return;
    const rx = w.x - v.x, rz = w.z - v.z, ahead = rx * fx + rz * fz, side = rx * -fz + rz * fx, gx = -Math.sin(w.yaw), gz = -Math.cos(w.yaw), close = v.v - w.v * (gx * fx + gz * fz);
    if (ahead < -2 || Math.abs(side) > 3.4 || close < 4 || ahead / close > 2) return;
    if (w.honkCd <= 0) { honk(S, w, 'nearMiss', 1); if (ahead < 9) emit(S, v, w.kind === 'bus' ? 'nearMissBus' : 'nearMiss'); }
    const L = S.net.g.links[w.link]; if (L.kind === LinkKind.Lane && Math.abs(w.latTarget) < 0.3) { const rel = -(rx * -gz + rz * gx); w.latTarget = (rel > 0 ? -1 : 1) * Math.max(0, Math.min(0.55, (L.width - w.wid) / 2 + 0.1)); w.pullT = Math.max(w.pullT, 1); } // (and back when it's past)
  });
}
