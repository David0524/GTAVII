/**
 * People react (oversight, 24 Dec: "the city does not answer you").
 *
 *  - A shot: everyone who hears it starts at once. Close by they freeze with their hands up, duck, or run, by nerve;
 *    farther off they look, then leave. The block stays empty of walkers for a minute or two (`Scare`), then a few
 *    curious people stop at a distance. Drivers near it brake or put their foot down.
 *  - A punch: the person hit holds the face, then shouts, backs off, runs, or squares up; shaken for minutes, tells
 *    someone, remembers the player. People round about step back, stop and stare; one shouts.
 *  - A gun in the player's hand, or in anyone else's: whoever sees it backs off and goes; whoever it is pointed at puts their hands up.
 *  - A car on the sidewalk: they jump aside, stare after it, and one yells.
 *  - Someone lying on the ground: passers-by gather, one kneels.
 *
 * One reaction at a time per person: `p.rk` says which, `p.rp` how far along; each beat is an 'act' (PedView.state
 * 'act:<name>') and stepAct calls `reactNext` when it runs out. No draws from S.rng outside an event, so a street where
 * nothing happens is the same street as before.
 *
 * Events: `driverReacts {vehicle, act: duck | bail, seconds, x, z, speed}` (speed at the moment he brakes),
 * `pedReacts {id, act, cause, x, z, archetype, indoors, to}` with act scream | shout | gasp | callHelp | tell (`to`: whom they tell); all
 * but `tell` also come as a `pedGreets` line with context shot | punch | gun | bad_driving | body.
 */
import { hyp, sampleAt, projectOnPoly } from './geom';
import { LinkKind, SpotKind, WalkKind } from './laneFormat';
import type { SimCore, Ped, Vehicle } from './state';
import { goFree, reproject, placeOnEdge, spawnPedNear, despawnPed, setPedGoal, inSolid, fleeGain, roadway } from './peds';

/** somewhere people keep away from: walkers turn back at its edge, nobody new appears inside */
export interface Scare { x: number; z: number; r: number; t0: number; until: number; heads: number;
  /** r as it was at the shot (it closes in again after half a minute); in hiding, into a shop, looking back from a corner; drivers who left their car */
  r0: number; hid: number; shops: number; corners: number; bails: number; ranSaid: number; sayT: number }
/** a car its driver ran from */
interface Left { v: Vehicle; ped: number; t: number; back: boolean }
/** someone lying on the ground */
/** a gun in someone's hand who isn't the player */
export interface OtherGun { ped: number; aiming: boolean; yaw: number; x: number; y?: number; z: number; until: number }
/** ways round to a place by someone on the ground */
const ROUND = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1];
export interface Lying { id: number; x: number; z: number; t0: number; until: number; n: number; kneeler: number; asked: number; /** when the one who is to kneel set off, and who didn't get through */ kt: number; tried: number }
interface Startled { v: Vehicle; until: number; mul: number | undefined }

/** how far past the walking strip a jump may end (m): against the shop front, on the curb stone */
const EDGE_ROOM = 0.28;
/** cause -> the context of narrative's lines for it (content/barks) */
const WORDS: Record<string, string> = { shot: 'shot', punch: 'punch', gun: 'gun', car: 'bad_driving', down: 'body' };
/** a jump aside, as movement's clip has it: up again after 1.3 s; how much of the way is done at `t` */
const DIVE_T = 1.3;
const diveAt = (t: number) => t < 0.12 ? 0 : t < 0.52 ? ((t - 0.12) / 0.4) * 0.94 : t < 0.72 ? 0.94 + ((t - 0.52) / 0.2) * 0.06 : 1;
const o4 = [0, 0, 0, 0];
const NONE: readonly number[] = [];
const h01 = (id: number, k: number) => { const s = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const yawTo = (p: { x: number; z: number }, x: number, z: number) => Math.atan2(-(x - p.x), -(z - p.z));
/** other modules decide what these people do: police, a mission's cast, bodies, gameplay's own */
const owned = (p: Ped) => !p.alive || !!p.cop2 || p.state === 'dead' || p.state === 'external' || !!p.castId || !!p.scriptId || p.deliverV !== undefined;
const stallKeeper = (p: Ped) => !!p.vendor && (p.state === 'vendor' || p.state === 'cower');

export class Reactions {
  readonly scares: Scare[] = [];
  readonly lying: Lying[] = [];
  private cars: Startled[] = [];
  private left: Left[] = [];
  /** cars braking for a shot: when they have come to a stand their driver may get out and run */
  private braked: { v: Vehicle; until: number }[] = [];
  private gun = { drawn: false, aiming: false, yaw: 0, t: -1e9 };
  private next = 0;
  readonly stats = { flinched: 0, froze: 0, ducked: 0, ran: 0, looked: 0, turnedBack: 0, curious: 0, hit: 0, stared: 0, handsUp: 0, dived: 0, gathered: 0, knelt: 0, told: 0, helped: 0, cars: 0, hid: 0, shops: 0, corners: 0, bailed: 0, boxedIn: 0 };
  constructor(private S: SimCore) {}

  private say(p: Ped, act: string, cause: string, to = -1) { this.tellAll(p.id, act, cause, p.x, p.z, p.arch.def.id, false, to); }
  /** `pedReacts` (the voice), and the words that go with it, narrative's contexts, as a `pedGreets` line (audio speaks those) */
  tellAll(id: number, act: string, cause: string, x: number, z: number, archetype: string, indoors: boolean, to = -1) {
    const S = this.S; S.emit('pedReacts', { id, act, cause, x, z, archetype, indoors, to });
    const context = WORDS[cause]; if (!context || act === 'tell' || indoors) return; // (indoors they have words of their own: occupancy.ts onSay)
    const own = S.reg.list.find((a) => a.def.id === archetype)?.def.barks ?? `barks.${archetype.replace(/^npc\./, '')}`;
    S.emit('pedGreets', { id, pool: context === 'bad_driving' && own === 'barks.service' ? 'barks.passerby' : own, context, mood: act === 'shout' ? 'angry' : 'afraid', recall: null, archetype, x, z, react: true });
  }

  /** Off whatever they were at (a bench, a line, a cab hail, a bus stop), standing where they are. */
  private breakOff(p: Ped) {
    const S = this.S;
    if (p.hail) { const k = S.hails.indexOf(p.hail); if (k >= 0 && p.hail.claimedBy < 0) S.hails.splice(k, 1); p.hail = null; }
    if (p.spot >= 0 && S.spotOwner[p.spot] === p.id) S.spotOwner[p.spot] = -1;
    if (p.state === 'bench') S.emit('benchLeave', { id: p.id, x: p.x, z: p.z });
    p.spot = -1; p.goalSpot = -1; p.crossNext = -1; p.turnNode = -1;
    if (p.vendor && !stallKeeper(p)) p.vendor = undefined;
    if (p.mate !== undefined) { const L = S.pedById.get(p.mate); if (L) L.mates = Math.max(0, (L.mates ?? 1) - 1); p.mate = undefined; }
  }
  /** One beat: stand (or move, `act:back_off` / `act:dive`) for `t` seconds, facing (x, z) if given. */
  private beat(p: Ped, act: string, t: number, x?: number, z?: number) {
    if (p.state !== 'act') this.breakOff(p);
    p.goal = null; p.path = []; p.state = 'act'; p.actPrev = 'walk'; p.actName = act; p.timer = t; p.v = 0; p.cutTurn = undefined;
    p.faceYaw = x === undefined ? undefined : yawTo(p, x, z!);
  }
  /** Away from (x, z) along the sidewalk (from off it: to it first). */
  run(p: Ped, x: number, z: number, speed: number, secs: number) {
    const S = this.S, net = S.net, E = net.g.walkEdges[p.edge]; if (!E) return;
    if (p.state !== 'act') this.breakOff(p);
    p.goal = null; p.path = []; p.actName = ''; p.faceYaw = undefined; p.cutTurn = undefined; p.jaywalking = false;
    p.fleeX = x; p.fleeZ = z; p.fleeSpeed = speed; p.timer = secs;
    sampleAt(E.pts, net.walkCum[p.edge], p.s, o4);
    const a = this.wayOut(p, 1), b = this.wayOut(p, -1); if (Math.abs(a - b) > 1.5 || p.onRoad) p.dir = a >= b ? 1 : -1; // (level with it: on the way they were going)
    sampleAt(E.pts, net.walkCum[p.edge], p.s, o4);
    // still on the walking strip: straight off; from a doorway, a bench, a line: back to the strip first
    reproject(S, p, 20); sampleAt(E.pts, net.walkCum[p.edge], p.s, o4); // (from a line at a stall or a doorway they may be some way along from where they left the strip)
    if (p.onRoad) { /* out in the road: over to the nearest of it */ o4[0] -= o4[3] * p.lat; o4[1] += o4[2] * p.lat; }
    const off = hyp(p.x - o4[0], p.z - o4[1]), lim = p.onRoad ? 0.3 : Math.max(Math.abs(net.walkLo[p.edge]), Math.abs(net.walkHi[p.edge])) + 0.5;
    if (off < lim + 0.3) { reproject(S, p, 3); p.state = 'flee'; }
    else { p.toEdge = p.edge; p.toS = p.s; goFree(p, o4[0], o4[1], 'flee'); }
  }
  /** how much farther from what they run from this way takes them, 12 m on (at the corner: along the best street from there) */
  private wayOut(p: Ped, dir: number): number {
    const S = this.S, net = S.net, E = net.g.walkEdges[p.edge], len = net.walkLen[p.edge], rest = dir > 0 ? len - p.s : p.s, d0 = hyp(p.x - p.fleeX, p.z - p.fleeZ);
    sampleAt(E.pts, net.walkCum[p.edge], Math.max(0, Math.min(len, p.s + dir * Math.min(12, rest))), o4); let g = hyp(o4[0] - p.fleeX, o4[1] - p.fleeZ) - d0;
    { const wx = o4[0] - p.x, wz = o4[1] - p.z, l2 = wx * wx + wz * wz, k = l2 > 1 ? Math.max(0, Math.min(1, ((p.fleeX - p.x) * wx + (p.fleeZ - p.z) * wz) / l2)) : 0, by = d0 - hyp(p.x + wx * k - p.fleeX, p.z + wz * k - p.fleeZ); if (by > 1.5) g -= by * 2; } // (never past the shooter to get away from him)
    if (rest < 10) { let m = -9; const node = dir > 0 ? E.b : E.a; for (const [e] of net.walkAdj[node]) if (e !== p.edge) m = Math.max(m, fleeGain(S, p, e, node)); g += m * (1 - rest / 10); }
    return g;
  }
  /** Whichever way along their sidewalk leads away from what they run from. */
  away(p: Ped) { p.dir = this.wayOut(p, 1) >= this.wayOut(p, -1) ? 1 : -1; }
  /** At a corner with every way on leading back toward the shot: down where they are, or a look round the corner. */
  /** how many crouch right here */
  crouching(x: number, z: number): number { const S = this.S; let n = 0; S.pGrid.query(x, z, 2.5, (i) => { const q = S.peds[i]; if (q && q.alive && q.state === 'act' && q.actName === 'cower' && hyp(q.x - x, q.z - z) < 2.5) n++; }); return n; }
  boxedIn(p: Ped) {
    const S = this.S, d = hyp(p.x - p.fleeX, p.z - p.fleeZ); this.stats.boxedIn++;
    p.srcX = p.fleeX; p.srcZ = p.fleeZ; p.rk = 'shot'; p.rp = 7; this.beat(p, d < 28 ? 'cower' : 'gawk', S.rng.range(6, 20), p.srcX, p.srcZ);
  }
  /** Out of breath, or round the corner (walk(): the run is over). True: something else has begun. */
  ranOut(p: Ped): boolean {
    if (p.rk !== 'shot' || p.onRoad || p.goal) return false;
    const S = this.S, d = hyp(p.x - p.srcX, p.z - p.srcZ), s = this.scareAt(p.srcX, p.srcZ); if (!s || d > 75) return false;
    if (p.rp === 8 || h01(p.id, 21) < 0.3) { p.rp = 7; this.beat(p, 'gawk', p.rp === 8 ? S.rng.range(9, 28) : S.rng.range(1.5, 4), p.srcX, p.srcZ); return true; }
    return false;
  }
  /** Running, and just round a corner: some stop there and look back round it. */
  corner(p: Ped) {
    if (p.rk !== 'shot' || p.rp === 8) return; const d = hyp(p.x - p.srcX, p.z - p.srcZ); if (d < 16 || d > 70) return;
    const s = this.scareAt(p.srcX, p.srcZ); if (!s || s.corners >= 7 || h01(p.id, 22) > 0.45) return;
    s.corners++; this.stats.corners++; p.rp = 8; p.timer = Math.min(p.timer, this.S.rng.range(0.5, 1.1));
  }
  private scareAt(x: number, z: number) { return this.scares.find((s) => hyp(s.x - x, s.z - z) < 30); }
  /** Something to get behind within a few steps: a parked car between them and the shot, or a shop's doorway farther along. */
  private cover(p: Ped, x: number, z: number): [number, number, boolean] | null {
    const S = this.S, net = S.net, E = net.g.walkEdges[p.edge]; if (E.kind !== WalkKind.Sidewalk) return null;
    const d0 = hyp(p.x - x, p.z - z), cars = S.parked?.near(p.x, p.z, 13) ?? [];
    const inBox = (c: { x: number; z: number; yaw: number; len: number; wid?: number }, qx: number, qz: number, m: number) => { const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), rx = qx - c.x, rz = qz - c.z; return Math.abs(-sn * rx - cs * rz) < c.len / 2 + m && Math.abs(cs * rx - sn * rz) < 0.95 + m; };
    const cuts = (ax: number, az: number, bx: number, bz: number, m: number) => { const n = Math.ceil(hyp(bx - ax, bz - az) / 0.5); for (const c of cars) for (let k = 1; k <= n; k++) if (inBox(c, ax + (bx - ax) * k / n, az + (bz - az) * k / n, m)) return true; return false; };
    let best: [number, number, boolean] | null = null, bc = 11;
    const tryAt = (qx: number, qz: number, plus: number, behind: boolean, road = false) => {
      const d = hyp(qx - p.x, qz - p.z), c = d + plus; if (c >= bc || hyp(qx - x, qz - z) < Math.max(5, d0 - 2.5)) return;
      if (behind && !cuts(qx + (x - qx) * Math.min(1, 6 / Math.max(6, hyp(x - qx, z - qz))), qz + (z - qz) * Math.min(1, 6 / Math.max(6, hyp(x - qx, z - qz))), qx, qz, 0)) return;
      const pr = projectOnPoly(E.pts, qx, qz); if (pr.s < 1 || pr.s > net.walkLen[p.edge] - 1 || pr.d > 6 || inSolid(S, qx, qz) || cuts(p.x, p.z, qx, qz, 0.2)) return;
      if (!road) { sampleAt(E.pts, net.walkCum[p.edge], pr.s, o4); const l = (qx - o4[0]) * -o4[3] + (qz - o4[1]) * o4[2]; if (l < net.walkLo[p.edge] - 0.4 || l > net.walkHi[p.edge] + 0.4) return; }
      for (const q of S.peds) if (q !== p && q.alive && hyp((q.state === 'free' ? q.tx : q.x) - qx, (q.state === 'free' ? q.tz : q.z) - qz) < 0.7 && (q.state === 'free' || q.state === 'act' || hyp(q.x - qx, q.z - qz) < 0.5)) return;
      best = [qx, qz, road]; bc = c;
    };
    for (const c of cars) {
      const sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), e = c.len / 2 + 0.42;
      const pr = projectOnPoly(E.pts, c.x, c.z); sampleAt(E.pts, net.walkCum[p.edge], pr.s, o4); if (c.kerbX * (o4[0] - c.x) + c.kerbZ * (o4[1] - c.z) < 0) continue; // (parked at this sidewalk)
      const w = net.walkHi[p.edge], sd = (c.x - o4[0]) * -o4[3] + (c.z - o4[1]) * o4[2] > 0 ? w : -net.walkLo[p.edge], out = hyp(c.x - o4[0], c.z - o4[1]);
      const on = Math.max(c.kerbOff + 0.3, out - sd - 0.2), off = c.kerbOff - 0.75; // on the curb beside it; in the gutter between two bumpers
      for (const al of [-0.3, 0.3]) tryAt(c.x - sn * c.len * al + c.kerbX * on, c.z - cs * c.len * al + c.kerbZ * on, 0, true);
      for (const a of [e, -e]) tryAt(c.x - sn * a + c.kerbX * off, c.z - cs * a + c.kerbZ * off, 1, true, true);
    }
    for (const i of this.shops(p.edge)) { const q = net.g.spots[i]; if (q.kind === SpotKind.Storefront) tryAt(q.x + Math.sin(q.heading) * -0.35, q.z + Math.cos(q.heading) * -0.35, d0 < 14 ? 5 : 2, false); }
    return best;
  }
  private byEdge: Map<number, number[]> | null = null;
  private shops(edge: number): readonly number[] {
    if (!this.byEdge) { const m = this.byEdge = new Map(); this.S.net.g.spots.forEach((q, i) => { if (q.kind === SpotKind.Storefront && q.edge >= 0) (m.get(q.edge) ?? m.set(q.edge, []).get(q.edge)!).push(i); }); }
    return this.byEdge.get(edge) ?? NONE;
  }
  /** Into the nearest open shop or lobby, two or three of them. */
  private intoShop(p: Ped, s: Scare, x: number, z: number): boolean {
    const S = this.S; if (s.shops >= 3 || p.onRoad) return false; const d0 = hyp(p.x - x, p.z - z);
    const id = S.doorFor?.(p.x, p.z, 14, (dx, dz) => hyp(dx - x, dz - z) > Math.max(6, d0 - 3)); if (!id) return false;
    this.breakOff(p); p.rk = ''; p.state = 'walk'; p.actName = ''; if (!S.throughDoor?.(p, id, S.rng.range(3.4, 4.4))) return false;
    s.shops++; this.stats.shops++; return true;
  }
  private shake(p: Ped, secs: number, why: string) { p.why = why; p.shakenT = Math.max(p.shakenT, this.S.t + secs); }

  // ------------------------------------------------------------------ a shot
  shot(x: number, z: number, loud: number, indoors = false) {
    const S = this.S; loud = Math.max(20, Math.min(220, loud)); const near = indoors ? 14 : 25, mid = indoors ? 30 : 60;
    S.onThreat?.(x, z, near); // (the stalls' own people)
    const old = this.scares.find((s) => hyp(s.x - x, s.z - z) < 30);
    if (old) { old.x = x; old.z = z; old.t0 = S.t; old.until = S.t + S.rng.range(95, 140); old.heads = 0; old.r = old.r0; }
    else this.scares.push({ x, z, r: indoors ? 25 : 45, r0: indoors ? 25 : 45, t0: S.t, until: S.t + S.rng.range(95, 140), heads: 0, hid: 0, shops: 0, corners: 0, bails: 0, ranSaid: 0, sayT: S.t + 1 });
    let screams = 0;
    for (const p of S.peds) {
      const d = hyp(p.x - x, p.z - z); if (d > loud || !p.alive) continue;
      if (S.t - p.startT > 0.8) { p.startT = S.t; this.stats.flinched++; }
      if (owned(p) || stallKeeper(p) || (p.goal && !S.pushers?.has(p.id) && p.goal.kind !== 'act')) continue;
      p.srcX = x; p.srcZ = z; this.shake(p, d < mid ? 240 : 90, 'shot');
      if (d < near * 1.6 && screams < 3 && p.nerve < 0.5 && h01(p.id, Math.floor(S.t)) < 0.4) { screams++; this.say(p, 'scream', 'shot'); }
      if (p.state === 'flee' || (p.state === 'free' && p.then === 'flee')) { p.fleeSpeed = Math.min(5.8, p.fleeSpeed * 1.12); p.timer = Math.max(p.timer, S.rng.range(6, 10)); continue; }
      if (p.rk === 'shot' && p.rp === 5) continue; // (on the way behind something)
      if (p.rk === 'shot' && p.state === 'act') { // (another one: lower, and for longer; some have had enough and run)
        if (p.rp === 7) { p.rp = 2; this.beat(p, 'flinch', 0.4); }
        else if (p.actName === 'cower' || p.actName === 'hands_up') { p.timer += S.rng.range(1.5, 3); if (p.actName === 'hands_up' && S.rng.chance(0.5)) p.actName = 'cower'; }
        continue;
      }
      if (p.onRoad) { this.run(p, x, z, S.rng.range(3.6, 5), S.rng.range(7, 12)); p.rk = 'shot'; p.rp = 2; continue; } // (nobody stops in front of the cars)
      p.rk = 'shot'; p.rp = d < near ? 0 : d < mid ? 1 : 3;
      if (p.rp === 3) this.beat(p, 'stare', S.rng.range(1, 2.6), x, z); // far: a look first
      else this.beat(p, 'flinch', S.rng.range(0.35, 0.75));
    }
    this.startleCars(x, z, indoors ? 0 : Math.min(55, loud * 0.4));
  }
  /** What someone does once the start is over. */
  private afterShot(p: Ped) {
    const S = this.S, x = p.srcX, z = p.srcZ, n = p.nerve, u = S.rng.next(), d = hyp(p.x - x, p.z - z), s = this.scareAt(x, z);
    if (p.rp === 6) { // still down behind it: up when it's been quiet a while, and a look over the top first
      if (s && S.t - s.t0 < 12 + n * 10) { p.timer = S.rng.range(3, 8); return; }
      p.rp = 7; this.beat(p, 'gawk', n > 0.55 ? S.rng.range(8, 30) : S.rng.range(2, 5), x, z); if (s && n > 0.45) this.word(p, 'return', s, 4); return;
    }
    if (p.rp === 7) { // off, on foot and in a hurry, not at a run (it's been quiet; a new shot starts them again)
      if (s && S.t - s.t0 < 6) { p.timer = S.rng.range(2, 5); return; }
      p.rp = 4; p.rk = ''; p.state = 'walk'; p.actName = ''; p.faceYaw = undefined; if (d < 45) { p.fleeX = x; p.fleeZ = z; this.away(p); }
      const net = S.net; sampleAt(net.g.walkEdges[p.edge].pts, net.walkCum[p.edge], p.s, o4); const bx = o4[0] - o4[3] * p.lat, bz = o4[1] + o4[2] * p.lat; // (out from behind the car or the doorway on their feet, not in one frame)
      if (hyp(bx - p.x, bz - p.z) > 0.25) { p.toEdge = p.edge; p.toS = p.s; goFree(p, bx, bz, 'attach'); } return;
    }
    if (s && (p.rp === 0 || p.rp === 1 || p.rp === 2) && !p.onRoad && d < 48) {
      if (h01(p.id, 23) < 0.22 && this.intoShop(p, s, x, z)) return;
      const at = s.hid < 11 && h01(p.id, 24) < 0.5 ? this.cover(p, x, z) : null;
      if (at) { this.breakOff(p); s.hid++; this.stats.hid++; p.rp = 5; p.actName = ''; p.faceYaw = undefined; p.toEdge = p.edge; p.toS = p.s; p.fleeX = x; p.fleeZ = z; p.fleeSpeed = S.rng.range(3, 4.2); p.rq = at[2] ? 1 : 0; goFree(p, at[0], at[1], 'react'); return; }
    }
    switch (p.rp) {
      case 0:
        if (n < 0.35 && u < 0.45 && d < 14) { p.rp = 2; this.stats.froze++; this.beat(p, 'hands_up', S.rng.range(3, 7), x, z); return; }
        if (u < (n < 0.55 ? 0.6 : 0.25)) { p.rp = 2; this.stats.ducked++; this.beat(p, 'cower', S.rng.range(3, 9)); return; }
        break;
      case 1:
        if (u < 0.15) { p.rp = 2; this.stats.ducked++; this.beat(p, 'cower', S.rng.range(2, 6)); return; }
        break;
      case 3: // far off: they saw where it came from, and go
        this.stats.looked++; p.rp = 4; this.run(p, x, z, u < 0.35 ? S.rng.range(2.6, 3.4) : S.rng.range(1.9, 2.3), S.rng.range(6, 14)); return;
    }
    this.stats.ran++; p.rp = 4;
    this.run(p, x, z, (d < 25 ? S.rng.range(4.2, 5.6) : S.rng.range(3.2, 4.6)), S.rng.range(9, 16));
  }

  /** narrative's lines for the street after a shot (content/barks/shot_street.json), as its `how` has them */
  private word(p: Ped, context: string, s: Scare, gap: number) {
    const S = this.S; if (S.t < s.sayT) return; s.sayT = S.t + gap;
    S.emit('pedGreets', { id: p.id, pool: 'barks.shot_street', context, mood: 'afraid', recall: null, archetype: p.arch.def.id, x: p.x, z: p.z, react: true });
  }
  /** behind the car, in the doorway (stepFree) */
  private covered(p: Ped) {
    const S = this.S; p.rp = 6; if (p.rq === 1) { p.onRoad = true; p.y = 0; } p.rq = -1; p.state = 'act'; p.actPrev = 'walk'; p.actName = 'cower'; p.v = 0; p.timer = S.rng.range(12, 38); p.faceYaw = yawTo(p, p.srcX, p.srcZ);
  }

  // ------------------------------------------------------------------ the cars
  private startleCars(x: number, z: number, r: number) {
    const S = this.S; if (r <= 0) return;
    for (const v of S.vehicles) {
      if (!v.alive || v.cop || v.chase || v.state !== 'drive' || v.link < 0) continue;
      const dx = x - v.x, dz = z - v.z, d = hyp(dx, dz); if (d > r) continue;
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), ahead = fx * dx + fz * dz, right = -fz * dx + fx * dz;
      const old = this.cars.find((c) => c.v === v), b = this.braked.find((q) => q.v === v); if (b) { b.until = Math.max(b.until, S.t + S.rng.range(4, 9)); for (const k of S.blocks) if (k.owner === v.id) k.until = b.until; continue; }
      if (old) continue; this.stats.cars++;
      // away from it within the lane, for a moment (traffic.ts)
      if (v.v > 1.5 && d < 40) { v.jink = right > 0 ? -1 : 1; v.jinkT = S.t + S.rng.range(1.2, 2.4); }
      if (ahead > (v.v < 2 ? 0 : 3) && h01(v.id, 31) < 0.93) { // it's in front of him: he stands on the brake, gets down behind the wheel, then goes
        const until = S.t + S.rng.range(6, 16); const at = v.s + v.len / 2 + 1.5 + (v.v * v.v) / 9, over = at - S.net.len[v.link]; // (over the line: he stops in the crossing)
        S.blocks.push(over > 0 && v.next >= 0 ? { link: v.next, s: over, until, owner: v.id } : { link: v.link, s: at, until, owner: v.id }); this.braked.push({ v, until });
        S.emit('driverReacts', { vehicle: v.id, act: 'duck', seconds: until - S.t, x: v.x, z: v.z, speed: v.v });
      } else { this.cars.push({ v, until: S.t + S.rng.range(8, 14), mul: v.speedMul }); v.speedMul = 1.35; } // past it, or nearly: his foot down (fast, not blind: they still stop for a red)
    }
  }
  /** Of those who stopped dead, one leaves the car where it stands and runs; he comes back for it when it has been quiet a while. */
  private carStep() {
    const S = this.S;
    for (let i = this.braked.length - 1; i >= 0; i--) {
      const { v, until } = this.braked[i]; if (!v.alive || S.t > until) { this.braked.splice(i, 1); if (v.alive && v.state === 'drive') { this.cars.push({ v, until: S.t + S.rng.range(6, 10), mul: v.speedMul }); v.speedMul = 1.35; } continue; }
      if (v.v > 0.2 || v.state !== 'drive' || v.ride || v.kind === 'bus' || v.kind === 'service' || v.kind === 'truck' || S.net.g.links[v.link].kind !== LinkKind.Lane || S.net.len[v.link] - v.s < 9 || v.s < 9) continue;
      const s = this.scares.find((q) => hyp(q.x - v.x, q.z - v.z) < 32); if (!s || s.bails >= 1 || S.t - s.t0 < 1.2 || h01(v.id, 32) > 0.5) continue;
      if (this.bail(v, s)) { s.bails++; this.braked.splice(i, 1); }
    }
    for (let i = this.left.length - 1; i >= 0; i--) {
      const L = this.left[i], v = L.v, p = S.pedById.get(L.ped); if (!v.alive || v.state !== 'incident') { this.left.splice(i, 1); continue; }
      const seen = hyp(v.x - S.focus.x, v.z - S.focus.z) < 70;
      if (!p || !p.alive) { if (!seen && S.t - L.t > 40) { v.dwell = 0; this.left.splice(i, 1); } continue; } // (never drives itself off in sight)
      const s = this.scares.find((q) => hyp(q.x - v.x, q.z - v.z) < 50); if (S.t - L.t < 30 || (s && S.t - s.t0 < 45)) continue;
      const side = this.doorSide(v, p.x, p.z), dx = v.x + side[0], dz = v.z + side[1], d = hyp(p.x - dx, p.z - dz);
      if (d < 0.5) { S.emit('carDoor', { vehicle: v.id, door: side[2] > 0 ? 'front_r' : 'front_l', ped: p.id, act: 'enter', duration: 1.2, x: dx, z: dz }); despawnPed(S, p); v.dwell = 2; this.left.splice(i, 1); continue; }
      if (!L.back) { L.back = true; p.rk = ''; p.actName = ''; if (p.state === 'act') p.state = 'walk'; setPedGoal(S, p, { kind: 'goto', x: v.x, z: v.z, speed: 1.6 }); }
      else if (d < 14 && !p.onRoad && (p.state === 'hold' || p.state === 'walk') && this.roadClear(p, dx, dz)) { setPedGoal(S, p, null); goFree(p, dx, dz, 'meet'); }
      else if (p.state === 'walk' && !p.goal && !p.onRoad) setPedGoal(S, p, { kind: 'goto', x: v.x, z: v.z, speed: 1.6 });
    }
  }
  /** two who had stopped to argue over a dent, and ran */
  leftCar(v: Vehicle, ped: number) { this.left.push({ v, ped, t: this.S.t, back: false }); }
  /** nothing coming along between the curb and the car's door */
  private roadClear(p: Ped, x: number, z: number): boolean {
    for (const w of this.S.vehicles) { if (!w.alive || w.v < 0.5) continue; const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw), mx = (p.x + x) / 2 - w.x, mz = (p.z + z) / 2 - w.z, al = mx * fx + mz * fz; if (al > -3 && al < 6 + w.v * 5 && Math.abs(mx * -fz + mz * fx) < 5) return false; }
    return true;
  }
  private doorSide(v: Vehicle, x: number, z: number): [number, number, number] {
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), k = (x - v.x) * -fz + (z - v.z) * fx >= 0 ? 1 : -1, off = v.wid / 2 + 0.4; return [-fz * off * k + fx * 0.4, fx * off * k + fz * 0.4, k];
  }
  private bail(v: Vehicle, s: Scare): boolean {
    const S = this.S, arch = S.reg.pick((q) => q.behaviour === 'walker' || q.behaviour === 'commuter', v.x, v.z, S.minute, S.rng.next()); if (!arch) return false;
    const p = spawnPedNear(S, v.x, v.z, arch, 14); if (!p) return false; const wx = p.x, wz = p.z, [ox, oz, k] = this.doorSide(v, wx, wz);
    if (inSolid(S, wx, wz) || !this.roadClear(p, v.x + ox, v.z + oz)) { despawnPed(S, p); return false; }
    v.state = 'incident'; v.v = 0; v.acc = 0; v.dwell = Infinity; v.passable = false; v.latTarget = v.lat; v.jinkT = -1;
    p.x = p.px = v.x + ox; p.z = p.pz = v.z + oz; p.yaw = p.pyaw = v.yaw - k * Math.PI / 2; p.onRoad = true; p.startT = S.t; this.shake(p, 200, 'shot');
    p.srcX = p.fleeX = s.x; p.srcZ = p.fleeZ = s.z; p.fleeSpeed = S.rng.range(4, 5); p.timer = S.rng.range(6, 10); p.rk = 'shot'; p.rp = 4; p.toEdge = p.edge; p.toS = p.s; this.away(p); goFree(p, wx, wz, 'flee');
    this.left.push({ v, ped: p.id, t: S.t, back: false }); this.stats.bailed++;
    S.emit('driverReacts', { vehicle: v.id, act: 'bail', ped: p.id, seconds: 0, x: v.x, z: v.z }); S.emit('carDoor', { vehicle: v.id, door: k > 0 ? 'front_r' : 'front_l', ped: p.id, act: 'exit', duration: 0.8, x: p.x, z: p.z });
    return true;
  }

  // ------------------------------------------------------------------ a punch
  /** `ped` was hit by someone at (x, z). `down`: the blow put them on the ground (gameplay's knock-down plays; this follows it). */
  punch(ped: number, x: number, z: number, byPlayer: boolean): boolean {
    const S = this.S, p = S.pedById.get(ped); if (!p || owned(p)) return false;
    this.stats.hit++; p.srcX = x; p.srcZ = z; this.shake(p, 300, 'punch'); p.startT = S.t;
    if (!stallKeeper(p)) {
      const again = p.rk === 'hit'; p.rk = 'hit'; p.rp = again && p.rp > 0 ? 4 : 0; // (hit twice: no more talking)
      this.beat(p, 'hit', 0.9, x, z); this.say(p, 'gasp', 'punch');
    }
    this.fight(x, z, p); void byPlayer; // (they'd stop for any two people fighting)
    return true;
  }
  /** a blow has landed at (x, z), on `p` if it's one of ours (else a mission's person, or two of them): whoever is near stops, backs off, shouts; one steps in */
  fight(x: number, z: number, p: Ped | null = null) {
    const S = this.S;
    let shouted = false, help: Ped | null = null, hb = 98;
    S.pGrid.query(x, z, 13, (i) => {
      const q = S.peds[i]; if (!q || q === p || owned(q) || stallKeeper(q) || q.onRoad || q.goal || q.rk || q.state === 'flee' || q.state === 'act' || q.state === 'free') return;
      const d = hyp(q.x - x, q.z - z); if (d > 13) return;
      const facing = (-Math.sin(q.yaw) * (x - q.x) - Math.cos(q.yaw) * (z - q.z)) / Math.max(d, 0.1); if (d > 5 && facing < -0.2) return;
      this.stats.stared++; q.srcX = x; q.srcZ = z; q.rk = 'saw'; q.rp = 0; this.shake(q, 60, 'punch');
      const by = d > 1.2 && d < 10 && q.nerve > 0.45 && !q.vendor && S.net.g.walkEdges[q.edge].kind === WalkKind.Sidewalk ? d - q.nerve * 6 : 99; if (by < hb) { hb = by; help = q; }
      if (!shouted && q.nerve > 0.55 && d > 2.5) { shouted = true; q.rp = 1; }
      if (d < 3) { q.startT = S.t; this.beat(q, 'back_off', S.rng.range(0.9, 1.6), x, z); } else this.beat(q, 'stare', S.rng.range(2.5, 7), x, z);
    });
    if (p) this.stepIn(help, p, x, z);
  }
  /** one of the bystanders goes up to the two of them, a hand out, and talks (nine in ten real assaults: docs/refs/behavior.md) */
  private stepIn(q: Ped | null, p: Ped, x: number, z: number) {
    const S = this.S; if (!q || h01(q.id, 13) > 0.9 || S.peds.some((o) => o.rk === 'help' && hyp(o.x - x, o.z - z) < 12)) return;
    const net = S.net, E = net.g.walkEdges[q.edge], mx = (p.x + x) / 2, mz = (p.z + z) / 2, L = hyp(p.x - x, p.z - z) || 1, nx = -(p.z - z) / L, nz = (p.x - x) / L, near = (q.x - mx) * nx + (q.z - mz) * nz >= 0 ? 1 : -1;
    for (const k of [near, -near]) {
      const tx = mx + nx * k * 1.05, tz = mz + nz * k * 1.05, pr = projectOnPoly(E.pts, tx, tz); sampleAt(E.pts, net.walkCum[q.edge], pr.s, o4);
      const lat = (tx - o4[0]) * -o4[3] + (tz - o4[1]) * o4[2]; if (lat < net.walkLo[q.edge] || lat > net.walkHi[q.edge] || pr.s < 0.5 || pr.s > net.walkLen[q.edge] - 0.5 || inSolid(S, tx, tz)) continue;
      this.breakOff(q); q.rk = 'help'; q.rp = 0; q.rq = p.id; q.srcX = x; q.srcZ = z; q.toEdge = q.edge; q.toS = q.s; this.stats.helped++; goFree(q, tx, tz, 'react'); return;
    }
  }
  private afterHit(p: Ped) {
    const S = this.S, x = p.srcX, z = p.srcZ, u = S.rng.next(), bold = p.nerve * 0.6 + p.arch.aggression * 0.6;
    switch (p.rp) {
      case 0: p.rp = 1; this.beat(p, 'hold_face', S.rng.range(1.2, 2.4), x, z); return;
      case 1:
        if (bold > 0.62 && u < 0.6) { p.rp = 3; this.beat(p, 'argue', S.rng.range(1.2, 2), x, z); S.emit('pedConfronts', { id: p.id, act: 'swing', target: 'player', x: p.x, z: p.z, archetype: p.arch.def.id }); return; }
        if (bold > 0.4 && u < 0.7) { p.rp = 3; this.beat(p, 'shout', S.rng.range(1.6, 3), x, z); this.say(p, 'shout', 'punch'); return; }
        p.rp = 3; this.beat(p, 'back_off', S.rng.range(1, 2), x, z); return;
      case 3: p.rp = 5; this.run(p, x, z, bold > 0.5 ? S.rng.range(1.8, 2.2) : S.rng.range(3, 4.2), S.rng.range(5, 10)); return;
      default: p.rp = 5; this.say(p, 'scream', 'punch'); this.run(p, x, z, S.rng.range(4, 5), S.rng.range(8, 13)); return;
    }
  }

  // ------------------------------------------------------------------ a gun in the player's hand
  /** Gameplay, whenever it changes and while aiming: is a gun in his hand, is it up, and where does it point. */
  setGun(g: { drawn: boolean; aiming?: boolean; yaw?: number } | null) { this.gun.drawn = !!g?.drawn; this.gun.aiming = !!g?.aiming; if (Number.isFinite(g?.yaw)) this.gun.yaw = g!.yaw!; }
  /** guns in other people's hands (a mission's man, a robber, a policeman off his beat), by who holds them; occupancy.ts reads the same list */
  readonly others = new Map<string, OtherGun>();
  setOtherGun(by: string, g: { drawn: boolean; aiming?: boolean; yaw?: number; x: number; y?: number; z: number }) {
    if (!g.drawn) { this.others.delete(by); return; } if (!Number.isFinite(g.x) || !Number.isFinite(g.z)) return;
    const o = this.others.get(by), yaw = Number.isFinite(g.yaw) ? g.yaw! : o?.yaw ?? 0;
    this.others.set(by, { ped: /^ped:\d+$/.test(by) ? +by.slice(4) : -1, aiming: !!g.aiming, yaw, x: g.x, y: g.y, z: g.z, until: this.S.t + 60 });
  }
  private gunStep() {
    const S = this.S, pl = this.gun.drawn ? S.actors.find((a) => a.kind === 'player') : undefined;
    if (pl && pl.radius <= 1.2) this.gunSeen(this.gun, pl, -1);
    for (const [by, o] of this.others) {
      const h = o.ped >= 0 ? S.pedById.get(o.ped) : undefined; if (h) { if (!h.alive) { this.others.delete(by); continue; } o.x = h.x; o.z = h.z; if (!o.aiming) o.yaw = h.yaw; }
      if (S.t > o.until) this.others.delete(by); else this.gunSeen(o, o, o.ped);
    }
  }
  private gunSeen(g: { aiming: boolean; yaw: number }, pl: { x: number; z: number }, holder: number) {
    const S = this.S;
    const fx = -Math.sin(g.yaw), fz = -Math.cos(g.yaw);
    S.pGrid.query(pl.x, pl.z, 24, (i) => {
      const p = S.peds[i]; if (!p || p.id === holder || owned(p) || stallKeeper(p) || (p.goal && p.goal.kind !== 'act') || p.onRoad) return;
      const dx = pl.x - p.x, dz = pl.z - p.z, d = hyp(dx, dz); if (d > 24 || d < 0.2) return;
      const aimed = g.aiming && d < 18 && (-dx * fx - dz * fz) / d > (d < 4 ? 0.9 : 0.985);
      if (aimed) {
        if (p.state === 'act' && p.actName === 'hands_up') { p.timer = Math.max(p.timer, 1.4); return; } // (up for as long as it points at them)
        if (p.state === 'flee' && h01(p.id, 5) < 0.6) return; // (already running: most keep running)
        if (p.rk === 'gun' && p.rp === 9) return;
        p.rk = 'gun'; p.rp = 1; p.srcX = pl.x; p.srcZ = pl.z; p.startT = S.t; this.shake(p, 240, 'gun'); this.stats.handsUp++;
        this.beat(p, 'hands_up', S.rng.range(2, 3.5), pl.x, pl.z); this.say(p, 'gasp', 'gun'); return;
      }
      if (p.rk || p.state === 'flee' || p.state === 'act' || S.t < p.gunT) return;
      const sees = (-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d; if (sees < 0.35 && d > (g.aiming ? 9 : 2)) return; // (once it's up and people cry out, whoever is near turns round)
      if (h01(p.id, Math.floor(S.t * 2)) > (d < 8 ? 0.8 : 0.35)) return; // (it takes a moment to see what he's holding)
      p.gunT = S.t + 25; p.srcX = pl.x; p.srcZ = pl.z; p.startT = S.t; p.rk = 'gun'; this.shake(p, 120, 'gun');
      if (d < 9) { p.rp = 2; if (h01(p.id, 3) < 0.35) this.say(p, p.nerve < 0.4 ? 'scream' : 'shout', 'gun'); this.beat(p, d < 5 && p.nerve < 0.35 ? 'hands_up' : 'back_off', S.rng.range(1.2, 2.4), pl.x, pl.z); }
      else { p.rp = 3; this.beat(p, 'stare', S.rng.range(0.7, 1.6), pl.x, pl.z); }
    });
  }

  // ------------------------------------------------------------------ a car on the sidewalk
  /** (vx, vz) at p's heels: out of its way sideways, whichever side is nearer clear. */
  dive(p: Ped, x: number, z: number, ux: number, uz: number, radius: number) {
    const S = this.S, net = S.net; if (p.state === 'act' && p.actName === 'dive' && p.timer > DIVE_T - 0.75) return;
    if (owned(p) || stallKeeper(p) || (p.goal && p.goal.kind !== 'act')) return;
    if (p.state !== 'act' || p.rk !== 'car') { sampleAt(net.g.walkEdges[p.edge].pts, net.walkCum[p.edge], p.s, o4); if (hyp(p.x - o4[0], p.z - o4[1]) > 6) return; reproject(S, p, 6); }
    sampleAt(net.g.walkEdges[p.edge].pts, net.walkCum[p.edge], p.s, o4);
    const rx = p.x - x, rz = p.z - z, side = rx * -uz + rz * ux; // + = to the car's right
    const ex = -o4[3], ez = o4[2]; // (right of the edge)
    const want = (side >= 0 ? 1 : -1) * (-uz * ex + ux * ez), need = radius + 0.7 - Math.abs(side);
    // across the sidewalk, not along it (someone at the corner, a car up over the curb from the other street): aside is along the sidewalk
    if (Math.abs(ux * o4[2] + uz * o4[3]) < 0.6) {
      const al = (side >= 0 ? 1 : -1) * (-uz * o4[2] + ux * o4[3]), len = net.walkLen[p.edge], by = Math.max(0.8, need); let ds = Math.sign(al || 1) * by;
      if (p.s + ds < 0.2 || p.s + ds > len - 0.2) { const other = -Math.sign(ds) * (radius + 0.7 + Math.abs(side)); ds = Math.abs(other) < 2.4 && p.s + other > 0.2 && p.s + other < len - 0.2 ? other : Math.max(0.2, Math.min(len - 0.2, p.s + ds)) - p.s; }
      this.stats.dived++; p.srcX = x; p.srcZ = z; p.startT = S.t; this.shake(p, 180, 'car'); p.rk = 'car'; p.rp = 0; this.beat(p, 'dive', DIVE_T); p.diveV = 0; p.diveS = ds; return;
    }
    let dl = Math.sign(want || 1) * Math.max(0.8, need);
    const lo = net.walkLo[p.edge] - EDGE_ROOM, hi = net.walkHi[p.edge] + EDGE_ROOM;
    if (p.lat + dl < lo || p.lat + dl > hi) { const other = -Math.sign(dl) * (radius + 0.7 + Math.abs(side)); if (p.lat + other >= lo && p.lat + other <= hi && Math.abs(other) < 2.4) dl = other; else dl = Math.max(lo, Math.min(hi, p.lat + dl)) - p.lat; }
    this.stats.dived++; p.srcX = x; p.srcZ = z; p.startT = S.t; this.shake(p, 180, 'car'); p.rk = 'car'; p.rp = 0;
    this.beat(p, 'dive', DIVE_T); p.diveV = dl; p.diveS = 0; p.wideT = S.t + 8; // (flat against the wall, or on the curb's edge: back into the strip a step at a time)
  }
  /** someone who saw it go by, not in its way */
  sawCar(x: number, z: number) {
    const S = this.S;
    S.pGrid.query(x, z, 14, (i) => {
      const p = S.peds[i]; if (!p || owned(p) || stallKeeper(p) || p.goal || p.rk || p.onRoad || p.state !== 'walk' || S.t < p.gunT) return;
      if (hyp(p.x - x, p.z - z) > 14) return;
      p.gunT = S.t + 15; p.startT = S.t; p.rk = 'saw'; p.rp = 0; p.srcX = x; p.srcZ = z; this.beat(p, 'stare', S.rng.range(1.5, 4), x, z);
    });
  }

  // ------------------------------------------------------------------ someone on the ground
  /** Someone is lying at (x, z) for `secs` (a body, a knocked-out man, the player). The same id again moves or renews it. */
  down(id: number, x: number, z: number, secs = 180) {
    const S = this.S, L = this.lying.find((l) => l.id === id);
    if (L) { L.x = x; L.z = z; L.until = S.t + secs; return; }
    this.lying.push({ id, x, z, t0: S.t, until: S.t + secs, n: 0, kneeler: -1, asked: 0, kt: 0, tried: -1 });
  }
  up(id: number) { const k = this.lying.findIndex((l) => l.id === id); if (k >= 0) this.lying.splice(k, 1); }
  private gatherStep(L: Lying) {
    const S = this.S;
    if (S.t - L.t0 < 2.5) return;
    for (const s of this.scares) if (hyp(s.x - L.x, s.z - L.z) < s.r && S.t < s.until - 45) return; // (not while the shooting's fresh)
    let n = 0; for (const p of S.peds) if (p.rk === 'gather' && p.rq === L.id) n++;
    L.n = n;
    // nobody down beside them after ten seconds (all too timid, or the one who was on the way got scared off): the boldest of those standing there
    if (L.kneeler >= 0) { const k = S.pedById.get(L.kneeler); if (!k || !k.alive || k.rk !== 'gather' || k.rq !== L.id) L.kneeler = -1;
      else if (k.state === 'free' && S.t - L.kt > 5) { L.tried = k.id; k.tx = k.x; k.tz = k.z; } } // (can't get round to them: stands where he's got to, someone else goes)
    if (L.kneeler < 0 && n > 0 && S.t - L.t0 > 10) {
      let b: Ped | null = null; for (const q of S.peds) if (q.rk === 'gather' && q.rq === L.id && q.rp === 0 && q.id !== L.tried && q.state === 'act' && (!b || q.nerve - hyp(q.x - L.x, q.z - L.z) * 0.3 > b.nerve - hyp(b.x - L.x, b.z - L.z) * 0.3)) b = q;
      const at = b && this.ringSpot(b, L, true); if (b && at) { b.rp = 1; L.kneeler = b.id; L.kt = S.t; b.actName = ''; goFree(b, at[0], at[1], 'react'); return; }
    }
    if (n >= 7) return;
    let best: Ped | null = null, bd = 14;
    S.pGrid.query(L.x, L.z, 14, (i) => {
      const p = S.peds[i]; if (!p || owned(p) || p.id === L.id || p.goal || p.rk || p.vendor || p.onRoad || p.state !== 'walk' || S.t < p.gunT || p.shakenT > S.t + 200) return;
      const d = hyp(p.x - L.x, p.z - L.z); if (d < bd) { bd = d; best = p; }
    });
    const p = best as Ped | null; if (!p) return;
    if (h01(p.id, 11) > 0.7) { p.gunT = S.t + 60; p.eyesT = -1; p.rk = 'saw'; p.rp = 0; p.srcX = L.x; p.srcZ = L.z; this.beat(p, 'stare', S.rng.range(1, 2.5), L.x, L.z); return; } // (not everyone stops: this is New York)
    const kneel = L.kneeler < 0 && p.nerve > 0.4, at = this.ringSpot(p, L, kneel); if (!at) { p.gunT = S.t + 20; return; }
    this.breakOff(p); p.rk = 'gather'; p.rp = kneel ? 1 : 0; p.rq = L.id; p.srcX = L.x; p.srcZ = L.z; p.toEdge = p.edge; p.toS = p.s; this.stats.gathered++;
    if (kneel) { L.kneeler = p.id; L.kt = S.t; }
    goFree(p, at[0], at[1], 'react');
  }
  /** a free place in the ring, on the sidewalk they're on */
  private ringSpot(p: Ped, L: Lying, kneel: boolean): [number, number] | null {
    const S = this.S, net = S.net, E = net.g.walkEdges[p.edge]; if (E.kind !== WalkKind.Sidewalk) return null;
    const a0 = Math.atan2(p.x - L.x, p.z - L.z);
    for (const r of kneel ? [0.75, 0.95, 1.15] : [1.7, 2.2, 2.8, 3.4]) for (const da of ROUND) {
      const x = L.x + Math.sin(a0 + da) * r, z = L.z + Math.cos(a0 + da) * r, pr = projectOnPoly(E.pts, x, z);
      sampleAt(E.pts, net.walkCum[p.edge], pr.s, o4);
      const lat = (x - o4[0]) * -o4[3] + (z - o4[1]) * o4[2];
      if (lat < net.walkLo[p.edge] - 0.1 || lat > net.walkHi[p.edge] + 0.1 || ((pr.s < 1 || pr.s > net.walkLen[p.edge] - 1) && (pr.d > 2 || roadway(S, x, z))) || inSolid(S, x, z)) continue; // (someone down right at the corner: on its pavement, never in the road)
      let ok = true;
      for (const q of S.peds) if (q !== p && q.alive && q.id !== L.id && ((q.rk === 'gather' && q.rq === L.id && hyp((q.state === 'free' ? q.tx : q.x) - x, (q.state === 'free' ? q.tz : q.z) - z) < 0.75) || hyp(q.x - x, q.z - z) < 0.5 && q.state !== 'walk')) { ok = false; break; }
      if (ok) return [x, z];
    }
    return null;
  }
  /** at their place in the ring (stepFree) */
  arrived(p: Ped) {
    const S = this.S; reproject(S, p, 3);
    if (p.rk === 'shot') { reproject(S, p, 20); this.covered(p); return; } // (some way along from where they set off)
    if (p.rk === 'help') { this.beat(p, 'argue', S.rng.range(2.5, 4.5), p.srcX, p.srcZ); this.say(p, 'shout', 'punch'); return; }
    if (p.rk !== 'gather') { p.state = 'walk'; return; }
    const L = this.lying.find((l) => l.id === p.rq); if (!L) { p.rk = ''; p.state = 'walk'; return; }
    if (p.rp === 1 && hyp(p.x - L.x, p.z - L.z) > 1.4) { p.rp = 0; if (L.kneeler === p.id) L.kneeler = -1; } // (couldn't get through to them: stands there; someone nearer goes down)
    if (p.rp === 1) { this.stats.knelt++; this.beat(p, 'kneel', S.rng.range(45, 90), L.x, L.z); this.say(p, 'callHelp', 'down'); }
    else { this.beat(p, L.n % 4 === 2 ? 'point' : 'gawk', S.rng.range(14, 45), L.x, L.z); if (L.asked++ === 1) this.say(p, 'callHelp', 'down'); }
  }

  // ------------------------------------------------------------------ beats
  /** stepAct: this beat is over. True: another one (or a run) has begun. */
  next_(p: Ped): boolean {
    const S = this.S, k = p.rk; if (!k) return false;
    p.diveV = 0; p.diveS = 0; if (k !== 'car') reproject(S, p, 3);
    if (k === 'shot') { if (p.rp < 4 || p.rp === 6 || p.rp === 7) { this.afterShot(p); return true; } }
    else if (k === 'hit') { if (p.rp < 5) { this.afterHit(p); return true; } }
    else if (k === 'gun') { if (p.rp < 9) { const d = p.rp; p.rp = 9; this.run(p, p.srcX, p.srcZ, d === 3 ? S.rng.range(1.9, 2.5) : S.rng.range(3, 4.4), S.rng.range(6, 11)); return true; } }
    else if (k === 'car') {
      if (p.rp === 0) { p.rp = 1; const yell = p.nerve > 0.4 && h01(p.id, 2) < 0.6; if (yell) this.say(p, 'shout', 'car'); const pl = S.actors.find((a) => a.kind === 'vehicle' && hyp(a.x - p.srcX, a.z - p.srcZ) < 60); this.beat(p, yell ? 'shout' : 'stare', S.rng.range(1.8, 3.6), pl?.x ?? p.srcX, pl?.z ?? p.srcZ); return true; }
    } else if (k === 'saw') {
      if (p.rp === 1) { p.rp = 2; this.say(p, 'shout', 'punch'); this.beat(p, 'shout', S.rng.range(1.5, 2.6), p.srcX, p.srcZ); return true; }
      if (p.rp === 0 && p.actName === 'back_off') { p.rp = 2; this.beat(p, 'stare', S.rng.range(2, 5), p.srcX, p.srcZ); return true; }
    } else if (k === 'help') { // then a word with the one who was hit, if they're still there
      const v = p.rp === 0 ? S.pedById.get(p.rq) : undefined; p.rp = 1; if (v && v.alive && hyp(v.x - p.x, v.z - p.z) < 3.5) { this.beat(p, 'tell', 4.2, v.x, v.z); return true; }
    } else if (k === 'turn') { p.rk = ''; p.state = 'walk'; return true; }
    else if (k === 'gather') { p.gunT = S.t + 120; const L = this.lying.find((l) => l.id === p.rq); if (L && L.kneeler === p.id) L.kneeler = -1; }
    else if (k === 'tell' && p.rp === 0) p.rp = 1;
    p.rk = ''; p.rq = -1; p.actName = ''; p.faceYaw = undefined; p.state = 'walk'; p.goal = null; return true;
  }
  /** `act:back_off` and `act:dive`: the feet move while the eyes stay on it. */
  moveAct(p: Ped, dt: number) {
    const S = this.S, net = S.net; if (p.actName !== 'dive' && p.actName !== 'back_off') return;
    const yaw = p.yaw;
    if (p.actName === 'dive') { const t = DIVE_T - p.timer, u = diveAt(t) - diveAt(t - dt), d = p.diveV * u, ds = p.diveS * u; if (ds !== 0) p.s = Math.max(0, Math.min(net.walkLen[p.edge], p.s + ds)); p.lat = Math.max(net.walkLo[p.edge] - EDGE_ROOM, Math.min(net.walkHi[p.edge] + EDGE_ROOM, p.lat + d)); p.v = (Math.abs(d) + Math.abs(ds)) / dt; }
    else {
      reproject(S, p, 3); sampleAt(net.g.walkEdges[p.edge].pts, net.walkCum[p.edge], p.s, o4);
      const dir = (p.x - p.srcX) * o4[2] + (p.z - p.srcZ) * o4[3] >= 0 ? 1 : -1, s = p.s + dir * 0.8 * dt;
      let clear = s > 0.5 && s < net.walkLen[p.edge] - 0.5; // (not off the end into the street, nor into whoever stands behind)
      const nx = p.x + o4[2] * dir * 0.5, nz = p.z + o4[3] * dir * 0.5;
      if (clear) S.pGrid.query(nx, nz, 0.45, (i) => { const q = S.peds[i]; if (q && q !== p && q.alive && hyp(q.x - nx, q.z - nz) < 0.42) clear = false; });
      if (clear) { p.s = s; p.v = 0.8; }
    }
    placeOnEdge(S, p); p.yaw = yaw;
  }

  /** A walker about to come to a place people keep away from: a look, and back the way they came. Later, a few stop and watch. */
  keepOff(p: Ped) {
    const S = this.S;
    if (!this.scares.length || p.goal || p.rk || p.onRoad || owned(p) || p.vendor) return;
    for (const s of this.scares) {
      const dx = s.x - p.x, dz = s.z - p.z, d = hyp(dx, dz); if (d > s.r + 8 || d < 1) continue;
      const E = S.net.g.walkEdges[p.edge], L = S.net.walkLen[p.edge], in_ = 2 + h01(p.id, 9) * 6; if (E.kind !== WalkKind.Sidewalk) continue;
      if (L > 20 && (p.s < in_ || p.s > L - in_)) continue; // (not all on the corner itself, where the crosswalk lets them off one behind the other)
      sampleAt(E.pts, S.net.walkCum[p.edge], p.s, o4);
      const toward = (o4[2] * dx + o4[3] * dz) * p.dir / d; if (toward < 0.25) continue;
      p.srcX = s.x; p.srcZ = s.z;
      if (S.t - s.t0 > 25 && s.heads < 6 && d > 13 && p.nerve > 0.35 && h01(p.id, 7) < 0.5) { s.heads++; this.stats.curious++; p.rk = 'saw'; p.rp = 0; p.gunT = S.t + 60; this.beat(p, h01(p.id, 8) < 0.3 ? 'point' : 'stare', S.rng.range(12, 35), s.x, s.z); p.dir = -p.dir; p.turnNode = -1; return; }
      this.stats.turnedBack++; p.rk = 'saw'; p.rp = 0; this.beat(p, 'stare', S.rng.range(0.8, 2), s.x, s.z); p.dir = -p.dir; p.turnNode = -1; return;
    }
  }
  /** `edge` from corner `node` leads to where shots were, or past it */
  leadsTo(edge: number, node: number): boolean {
    const net = this.S.net, E = net.g.walkEdges[edge], len = net.walkLen[edge], N = net.g.walkNodes[node];
    for (const s of this.scares) { const d0 = hyp(s.x - N.x, s.z - N.z); if (d0 > s.r + 25) continue; for (let d = 6; d <= 30; d += 8) { const q = Math.min(d, len); sampleAt(E.pts, net.walkCum[edge], E.a === node ? q : len - q, o4); if (hyp(s.x - o4[0], s.z - o4[1]) < d0 - q * 0.45) return true; if (q === len) break; } }
    return false;
  }
  /** within 45 m of shots of the last minute and a half */
  closeBy(p: Ped): boolean { for (const s of this.scares) if (this.S.t - s.t0 < 90 && hyp(s.x - p.x, s.z - p.z) < 45) return true; return false; }
  keptClear(x: number, z: number): boolean { for (const s of this.scares) if (hyp(s.x - x, s.z - z) < s.r) return true; return false; }

  /** Someone who ran out of a building onto the street at (x, z), away from (fx, fz). */
  outOf(x: number, z: number, fx: number, fz: number, arch: Ped['arch'] | null) {
    const S = this.S; if (!arch || S.peds.length >= S.maxPeds + 12) return;
    const p = spawnPedNear(S, x, z, arch, 12); if (!p) return;
    p.srcX = fx; p.srcZ = fz; p.rk = 'shot'; p.rp = 4; p.startT = S.t; this.shake(p, 240, 'shot'); this.run(p, fx, fz, S.rng.range(3.8, 5), S.rng.range(9, 15));
  }

  /** the shaken tell someone about it, once they've stopped running */
  private tellStep() {
    const S = this.S;
    for (const p of S.peds) {
      if (p.shakenT < S.t + 60 || p.state !== 'walk' || p.rk || p.goal || p.onRoad || owned(p) || p.toldT > S.t) continue;
      const dSrc = hyp(p.x - p.srcX, p.z - p.srcZ); if (dSrc < 25) continue;
      let who: Ped | null = null;
      S.pGrid.query(p.x, p.z, 2.2, (i) => { const q = S.peds[i]; if (q && q !== p && !who && !owned(q) && !q.goal && !q.rk && !q.vendor && !q.onRoad && (q.state === 'walk' || q.state === 'loiter') && q.shakenT < S.t && hyp(q.x - p.x, q.z - p.z) < 2.2) who = q; });
      const q = who as Ped | null; if (!q) continue;
      p.toldT = S.t + 1e6; q.toldT = S.t + 60; this.stats.told++;
      const t = S.rng.range(4, 7); p.rk = 'tell'; p.rp = 0; q.rk = 'tell'; q.rp = 1; q.srcX = p.srcX; q.srcZ = p.srcZ;
      this.beat(p, 'tell', t, q.x, q.z); this.beat(q, 'listen', t, p.x, p.z); this.say(p, 'tell', p.why || 'shot', q.id);
      if (p.memKind && !q.memKind) { q.memKind = p.memKind; q.memT = S.t; }
      return; // (one at a time)
    }
  }

  /** Running, and the way has bent back toward the shot: about, if that's better; else down. */
  private turnRound() {
    const S = this.S;
    for (const p of S.peds) {
      if (p.state !== 'flee' || p.rk !== 'shot' || p.onRoad) continue; const dx = p.fleeX - p.x, dz = p.fleeZ - p.z, d = hyp(dx, dz); if (d > 70 || d < 1) continue;
      if ((-Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / d < 0.3) continue;
      const on = this.wayOut(p, p.dir), back = this.wayOut(p, -p.dir); if (on > -2) continue; if (back > on + 3) p.dir = -p.dir; else if (on < -3) this.boxedIn(p);
    }
  }

  step() {
    const S = this.S;
    for (let i = this.cars.length - 1; i >= 0; i--) { const c = this.cars[i]; if (S.t > c.until || !c.v.alive) { c.v.speedMul = c.mul; this.cars.splice(i, 1); } }
    if (S.t < this.next) return; this.next = S.t + 0.25;
    for (let i = this.scares.length - 1; i >= 0; i--) if (S.t > this.scares[i].until) this.scares.splice(i, 1);
    for (let i = this.lying.length - 1; i >= 0; i--) if (S.t > this.lying[i].until) this.lying.splice(i, 1);
    for (const s of this.scares) { // the ring closes in again; and the voices: those who run, those who hide
      const a = S.t - s.t0; s.r = s.r0 * (a < 35 ? 1 : Math.max(0.36, 1 - (a - 35) / 60));
      if (S.t < s.sayT || a > 40 || (a > 9 && a < 11)) continue; let who: Ped | null = null, bd = a < 9 ? 45 : 60; if (a < 9 && s.ranSaid >= 3) continue;
      const pl = S.actors.find((q) => q.kind === 'player') ?? s;
      for (const p of S.peds) if (p.alive && p.rk === 'shot' && S.t - (p.wordT) > 20 && (a < 9 ? p.state === 'flee' : p.rp === 6)) { const d = hyp(p.x - pl.x, p.z - pl.z); if (d < bd) { bd = d; who = p; } }
      if (who) { (who as Ped).wordT = S.t; if (a < 9) s.ranSaid++; this.word(who, a < 9 ? 'run' : 'hide', s, a < 9 ? 0.9 : 5.5); }
    }
    this.carStep(); this.turnRound();
    this.gunStep();
    if (((S.t * 4) | 0) % 6 === 0) for (const L of this.lying) this.gatherStep(L);
    if (((S.t * 4) | 0) % 24 === 3) this.tellStep();
  }
}
