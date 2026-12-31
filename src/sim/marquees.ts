/**
 * 42nd Street in the evening (Seventh to Eighth, 18:00-02:00): under each movie house's marquee people stand about in
 * ones and twos (talking by the poster cases, smoking at the kerb, waiting for someone) and a short line runs along the
 * wall from the ticket booth. The line moves: whoever is first buys and goes in, the rest step up, and passers-by join
 * at the end. The way in stays clear (the line starts past the entrance; only its first stands at the booth).
 * People come from the street: walkers passing by turn aside, or, out of view, they're simply there.
 */
import { hyp, projectOnPoly, sampleAt } from './geom';
import { WalkKind } from './laneFormat';
import { roadway, BAND, bandAt, goFree, inCut, inSolid, ordinaryWalker, reproject, spawnPedNear } from './peds';
import { hiddenSpawn } from './state';
import type { Ped, SimCore } from './state';

/** One house, in the format of exteriors' content/exteriors/marquees.json (extra fields are ignored): the marquee over x0..x1 of the wall at wallZ; the line starts at the booth, or without one at line.x, and runs along the wall toward line.dir. */
export interface Marquee { id: string; x0: number; x1: number; wallZ: number; side: 'north' | 'south'; booth: { x: number } | null; doors: { x: number }[]; line: { x: number; dir: '+x' | '-x' };
  /** a line straight out from the wall (a ticket window on the street) and others at places of their own, instead of the marquee's; yaw 0 faces north */
  at?: { x: number; z: number; yaw: number; act: string; line: number }[];
  /** how busy at this minute (0: nobody); without it the movie houses' evening */ busy?: (minute: number) => number;
  /** the line at its longest, where that's more than a movie house's eight */ most?: number; /** out on an island: people come from any sidewalk near */ open?: boolean }
/** exteriors 4's file as of d532ede5 (setMarquees takes a newer one) */
export const MARQUEES: Marquee[] = [
  { id: 'house.ballyhoo', x0: -658.1, x1: -649.3, wallZ: -1568.16, side: 'north', booth: { x: -653.65 }, doors: [{ x: -655.62 }, { x: -653.65 }, { x: -651.68 }], line: { x: -653.65, dir: '+x' } },
  { id: 'house.little_valor', x0: -678.4, x1: -669.3, wallZ: -1564.24, side: 'north', booth: { x: -673.85 }, doors: [{ x: -675.82 }, { x: -673.85 }, { x: -671.88 }], line: { x: -673.85, dir: '+x' } },
  { id: 'house.madrigal', x0: -690.59, x1: -684.6, wallZ: -1564.28, side: 'north', booth: null, doors: [{ x: -688.57 }, { x: -686.6 }], line: { x: -690.24, dir: '-x' } },
  { id: 'house.daphne', x0: -710.17, x1: -700.67, wallZ: -1564.33, side: 'north', booth: { x: -705.42 }, doors: [{ x: -707.39 }, { x: -705.42 }, { x: -703.45 }], line: { x: -705.42, dir: '+x' } },
  { id: 'house.cormorant', x0: -722.37, x1: -714.22, wallZ: -1564.36, side: 'north', booth: { x: -718.39 }, doors: [{ x: -719.38 }, { x: -717.41 }], line: { x: -718.39, dir: '-x' } },
  { id: 'house.velvet_moon', x0: -735.43, x1: -726.63, wallZ: -1565.77, side: 'north', booth: null, doors: [{ x: -731.02 }], line: { x: -731.02, dir: '-x' } },
  { id: 'house.new_rotterdam', x0: -676.49, x1: -670.35, wallZ: -1534.77, side: 'south', booth: null, doors: [{ x: -672.32 }, { x: -674.29 }], line: { x: -670.7, dir: '+x' } },
  { id: 'house.pharaoh', x0: -739.44, x1: -728.24, wallZ: -1533.66, side: 'south', booth: { x: -733.84 }, doors: [{ x: -731.87 }, { x: -733.84 }, { x: -735.81 }], line: { x: -733.84, dir: '-x' } },
  { id: 'house.gilded_lyre', x0: -769.74, x1: -758.54, wallZ: -1533.61, side: 'south', booth: { x: -764.14 }, doors: [{ x: -762.17 }, { x: -764.14 }, { x: -766.11 }], line: { x: -764.14, dir: '-x' } },
  { id: 'house.palisade', x0: -819.42, x1: -809.12, wallZ: -1529.45, side: 'south', booth: { x: -814.37 }, doors: [{ x: -812.4 }, { x: -814.37 }, { x: -816.34 }], line: { x: -814.37, dir: '-x' } },
];
/** The Garden's street windows (exteriors 2): a customer at each, three to five behind them out toward the curb, a program
 *  seller, scalpers at the edges. Busiest before the bell, 18:30-20:15; after 22:00 nobody. */
const gardenBusy = (m: number) => (m < 17 * 60 || m >= 22 * 60 ? 0 : m < 18.5 * 60 ? 0.5 : m < 20.25 * 60 ? 1 : m < 21 * 60 ? 0.4 : 0.2);
const gardenSide = (n: string, windows: number[], z: number, out: 1 | -1, seller: [number, number], scalpZ: number): Marquee[] => {
  const toWall = out < 0 ? Math.PI : 0, away = out < 0 ? 0 : Math.PI, wallZ = z - out * 0.6; // (out -1: the line runs north, on W 33rd)
  return [...windows.map((x, k): Marquee => ({ id: `garden.${n}.${k}`, x0: x - 0.5, x1: x + 0.5, wallZ, side: out > 0 ? 'north' : 'south', booth: null, doors: [], line: { x, dir: '+x' }, busy: gardenBusy,
    at: Array.from({ length: 6 }, (_, i) => ({ x: x + (i ? (k % 2 ? -0.3 : 0.3) + ((i * 7 + k * 3) % 5 - 2) * 0.04 : 0), z: z + out * i * 0.84, yaw: toWall, act: 'queue', line: i })) })),
  { id: `garden.${n}.sellers`, x0: seller[0] - 0.5, x1: seller[0] + 0.5, wallZ, side: out > 0 ? 'north' : 'south', booth: null, doors: [], line: { x: seller[0], dir: '+x' }, busy: gardenBusy,
    at: [{ x: seller[0], z: seller[1], yaw: away, act: 'waitSomeone', line: -1 }, { x: -775, z: scalpZ, yaw: toWall, act: 'waitSomeone', line: -1 }, { x: -802, z: scalpZ, yaw: toWall, act: 'waitSomeone', line: -1 }] }];
};
export const GARDEN: Marquee[] = [...gardenSide('w33', [-781.7, -782.7, -794.9, -795.9], -810.4, -1, [-791.7, -813.3], -818), ...gardenSide('w31', [-781.7, -782.7, -794.9, -795.9], -678.4, 1, [-785.9, -675.5], -671)];
/** The half-price ticket booth on Duffy Square (exteriors 8's booths.ts; opened June 1973): sells from noon for the matinees and from three for the evening,
 *  shut at eight. Three windows on its south side, the lines straight out over the island. */
const boothBusy = (m: number) => (m < 11.5 * 60 || m >= 20 * 60 ? 0 : m < 14 * 60 ? 0.6 : m < 15 * 60 ? 0.8 : m < 17 * 60 ? 1 : m < 19 * 60 ? 0.75 : 0.45);
export const DUFFY: Marquee[] = [-632, -629.9, -627.8].map((x, k): Marquee => ({ id: `duffy.tickets.${'abc'.slice(0, k + 1)}`, x0: x - 1, x1: x + 1, wallZ: -1923.9, side: 'north', booth: null, doors: [], line: { x, dir: '+x' }, busy: boothBusy, most: 12, open: true,
  at: Array.from({ length: 12 }, (_, i) => ({ x: x + (i ? ((i * 7 + k * 3) % 5 - 2) * 0.07 : 0), z: -1923.2 + i * 0.86, yaw: 0, act: 'queue', line: i })) }));
const FROM = 18 * 60, TO = 2 * 60, R = 95, LINE = 0.8;
interface Spot { x: number; z: number; yaw: number; act: string; /** place in the line (0: at the booth), or -1 */ line: number; /** the one they talk to (spot index) */ pair: number; ped: number; until: number; /** nobody new before */ free: number }
interface House { m: Marquee; out: 1 | -1; edge: number; spots: Spot[]; want: number; serveT: number }
const tmp = [0, 0, 0, 0];

export class Marquees {
  private houses: House[] | null = null; private next = 0; served = 0;
  private held = new Set<number>();
  constructor(private S: SimCore, private list: Marquee[] = [...MARQUEES, ...GARDEN, ...DUFFY]) { S.standing = this.held; }
  set(list: Marquee[]) { this.clear(); this.list = [...list, ...GARDEN, ...DUFFY]; this.houses = null; }
  has(id: number): boolean { return this.held.has(id); }
  get standing(): { id: string; line: number; about: number }[] {
    return (this.houses ?? []).map((h) => { let line = 0, about = 0; for (const s of h.spots) if (this.there(s)) { if (s.line >= 0) line++; else about++; } return { id: h.m.id, line, about }; });
  }
  private ped(s: Spot): Ped | null { const p = s.ped >= 0 ? this.S.pedById.get(s.ped) : undefined; return p && p.alive ? p : null; }
  private there(s: Spot): boolean { const p = this.ped(s); return !!p && p.state === 'act' && p.actName === s.act; }

  /** who stopped short of their place, since when */ private tries = new Map<number, number>();
  private build(): House[] {
    const S = this.S, net = S.net, out: House[] = [], later: (() => void)[] = [];
    for (const m of this.list) {
      const o = m.side === 'north' ? 1 : -1, cx = (m.x0 + m.x1) / 2; let edge = -1, bd = m.open ? 30 : 9;
      for (const e of net.sidewalksNear(cx, m.wallZ + o * 2, m.open ? 40 : 20, new Set())) { const E = net.g.walkEdges[e]; if (E.kind !== WalkKind.Sidewalk) continue; const d = projectOnPoly(E.pts, cx, m.wallZ + o * 2).d; if (d < bd) { bd = d; edge = e; } }
      if (edge < 0) continue;
      const E = net.g.walkEdges[edge], wall = E.side > 0 ? 1 : -1, H: House = { m, out: o, edge, spots: [], want: 0, serveT: 0 };
      const put = (x: number, atWall: boolean, act: string, line: number, pair = -1, step = 0) => {
        const s = projectOnPoly(E.pts, x, m.wallZ).s; if (s < 6 || s > net.walkLen[edge] - 6) return -1;
        bandAt(S, edge, s); if (!atWall && BAND[1] - BAND[0] < 3.2) return -1;
        const b = wall > 0 ? BAND[1] : BAND[0], k = wall > 0 ? BAND[0] : BAND[1], lat = (atWall ? b : k) + (atWall ? -wall : wall) * step;
        sampleAt(E.pts, net.walkCum[edge], s, tmp);
        const px = tmp[0] - tmp[3] * lat, pz = tmp[1] + tmp[2] * lat; if (inSolid(S, px, pz)) return -1;
        for (const q of H.spots) if (hyp(q.x - px, q.z - pz) < 0.6) return -1; // (someone smoking in the middle of his own house's line)
        for (const h of out) if (h !== H) for (const q of h.spots) if (hyp(q.x - px, q.z - pz) < (line >= 0 ? 1.6 : 1)) return -1; // (the house next door's)
        H.spots.push({ x: px, z: pz, yaw: atWall === (o > 0) ? Math.PI : 0, act, line, pair, ped: -1, until: 0, free: 0 }); // (yaw pi faces +z: from the north wall to the street)
        return H.spots.length - 1;
      };
      if (m.at) {
        for (const q of m.at) if (!inSolid(S, q.x, q.z)) H.spots.push({ ...q, pair: -1, ped: -1, until: 0, free: 0 }); else if (q.line >= 0) break;
        if (H.spots.length) out.push(H); continue;
      }
      // the line: the first at the booth and the others past the way in; without a booth all of it from line.x on
      const dir = m.line.dir === '+x' ? 1 : -1, end = dir > 0 ? m.x1 : m.x0, x1 = m.booth ? end + dir * 0.4 : m.line.x + dir * 1.2;
      for (let i = 0; i < 8; i++) { const k = put(i === 0 && m.booth ? m.booth.x : x1 + dir * (m.booth ? i - 1 : i) * LINE, true, 'queue', i); if (k < 0) break; H.spots[k].yaw = i === 0 && m.booth ? (o > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
      // standing about: beside the way in on the other side, and at the kerb (after every house's line has its place)
      later.push(() => { this.group(put, H, dir > 0 ? m.x0 - 1.2 : m.x1 + 1.2, true); this.group(put, H, m.x0 + 1, false); this.group(put, H, m.x1 - 1.5, false); });
      out.push(H);
    }
    for (const f of later) f();
    return out;
  }
  /** two people talking, or one alone */
  private group(put: (x: number, w: boolean, a: string, l: number, p?: number, s?: number) => number, H: House, x: number, wall: boolean) {
    const n = H.spots.length + H.m.id.length;
    if (n % 3 === 0) { put(x, wall, n % 2 ? 'smoke' : 'waitSomeone', -1); return; }
    const a = put(x - 0.42, wall, 'talk', -1), b = put(x + 0.42, wall, 'talk', -1);
    if (a >= 0 && b >= 0) { H.spots[a].pair = b; H.spots[b].pair = a; H.spots[a].yaw = -Math.PI / 2; H.spots[b].yaw = Math.PI / 2; } // (yaw -pi/2 faces +x)
    else if (a >= 0) H.spots[a].act = 'smoke'; else if (b >= 0) H.spots[b].act = 'smoke';
  }

  step() {
    const S = this.S; if (S.t < this.next) return; this.next = S.t + 0.25;
    const open = S.minute >= 11 * 60 || S.minute < TO;
    if (!open && !this.held.size) return;
    if (!this.houses) { if (!this.list.some((m) => hyp((m.x0 + m.x1) / 2 - S.focus.x, m.wallZ - S.focus.z) < R + 60)) return; this.houses = this.build(); }
    const scale = Math.min(1, S.maxPeds / 400), first = S.t < 3, h = S.minute < TO ? S.minute + 1440 : S.minute;
    const evening = h < 19 * 60 ? 0.65 : h < 23.5 * 60 ? 1 : h < 25 * 60 ? 0.75 : 0.5; let hires = first ? 200 : 2;
    for (const H of this.houses) {
      const d = hyp((H.m.x0 + H.m.x1) / 2 - S.focus.x, H.m.wallZ - S.focus.z), busy = H.m.busy ? H.m.busy(S.minute) : S.minute >= FROM || S.minute < TO ? evening : 0, on = busy > 0 && d < R;
      // how long the line is just now: 4 to 8, another every ten minutes
      const len = Math.round((H.m.most ? H.m.most - ((Math.floor(h / 10) * 7 + H.m.id.length * 3) % 4) : 4 + ((Math.floor(h / 10) * 7 + H.m.id.length * 3) % 5)) * busy * Math.max(0.6, scale));
      let k = -1;
      for (const s of H.spots) {
        k++; let p = this.ped(s);
        if (s.ped >= 0 && !p) { this.held.delete(s.ped); s.ped = -1; }
        if (p) {
          if (p.state === 'free' && p.then === '') { reproject(S, p, 3); if (this.full(H, s, p)) { this.off(p, s); p.state = 'walk'; p.faceYaw = undefined; p = null; } else this.stand(p, s); } // (just arrived; no room to stand: they think better of it and walk on)
          else if (!(p.state === 'act' && p.actName === s.act) && !(p.state === 'free' && p.then === 'marquee')) { this.held.delete(p.id); s.ped = -1; s.free = S.t + 5; p = null; } // (ran, bumped off, sent elsewhere)
          else if (!on || (s.line < 0 && S.t > s.until)) { this.off(p, s); p = null; }
          else if (p.state === 'act' && S.t > s.free && hyp(p.x - s.x, p.z - s.z) > (s.line >= 0 ? 0.16 : 0.3)) { if (S.t - (this.tries.get(p.id) ?? S.t) > 12) { this.tries.delete(p.id); this.off(p, s); p = null; } else { if (!this.tries.has(p.id)) this.tries.set(p.id, S.t); s.free = S.t + 0.7; goFree(p, s.x, s.z, 'marquee'); } } // (stopped short in the crush: on to the place itself, and on their way if there's no getting to it)
          else if (p.state === 'act') this.tries.delete(p.id);
        }
        if (p || !on || S.t < s.free || hires <= 0) continue;
        if (s.line >= 0 ? s.line >= len : (k * 7 + H.m.id.length) % 10 >= 10 * busy * Math.max(0.5, scale)) continue;
        if (s.line > 0 && !H.spots.some((q) => q.line === s.line - 1 && q.ped >= 0)) continue; // (the end of the line, not a gap in it)
        if (s.pair >= 0 && H.spots[s.pair].ped < 0 && s.pair < k) continue; // (nobody talks to themselves: the first of a pair comes first)
        if (this.hire(H, s, first)) hires--; else s.free = S.t + 1.5;
      }
      if (on) this.serve(H);
    }
  }
  /** someone of this house already stands where they've come to a stop */
  private full(H: House, s: Spot, p: Ped): boolean { for (const q of H.spots) if (q !== s && q.ped >= 0) { const o = this.ped(q); if (o && o.state === 'act' && hyp(o.x - p.x, o.z - p.z) < 0.5) return true; } return false; }
  private stand(p: Ped, s: Spot) { const lone = s.pair >= 0; p.state = 'act'; p.actName = s.act; p.actPrev = 'walk'; p.timer = Infinity; p.v = 0; p.faceYaw = s.yaw + (lone ? 0 : ((p.id % 7) - 3) * 0.05); }
  private off(p: Ped, s: Spot) { this.held.delete(p.id); s.ped = -1; s.free = this.S.t + 4 + (p.id % 11); if (p.state === 'act') { p.actName = ''; p.state = 'walk'; p.faceYaw = undefined; } else if (p.then === 'marquee') { reproject(this.S, p, 3); p.state = 'walk'; p.then = ''; } }
  private take(H: House, s: Spot, p: Ped, there: boolean) {
    const S = this.S; s.ped = p.id; s.until = S.t + S.rng.range(45, 240); this.held.add(p.id);
    if (there) { p.x = p.px = s.x; p.z = p.pz = s.z; p.edge = H.edge; reproject(S, p, 1e9); this.stand(p, s); p.yaw = p.pyaw = p.faceYaw!; p.faceYaw = undefined; }
    else goFree(p, s.x, s.z, 'marquee');
  }
  private hire(H: House, s: Spot, first: boolean): boolean {
    const S = this.S; if (inCut(S, s.x, s.z, 1)) return false;
    for (const a of S.actors) if (hyp(a.x - s.x, a.z - s.z) < 1.4) return false;
    let taken = false; S.pGrid.query(s.x, s.z, 0.6, (i) => { const q = S.peds[i]; if (q && q.alive && hyp(q.x - s.x, q.z - s.z) < 0.6) taken = true; }); if (taken) return false;
    if (first || hiddenSpawn(S, s.x, s.z, 25)) {
      const arch = S.reg.list.find((a) => a.def.id === (Math.abs(Math.round(s.x * 10)) % 3 ? 'npc.deuce_crowd' : 'npc.commuter')) ?? S.reg.list.find((a) => a.def.id === 'npc.commuter'); if (!arch) return false;
      const p = spawnPedNear(S, s.x, s.z, arch, 12); if (!p) return false; this.take(H, s, p, true); return true;
    }
    let best: Ped | null = null, bd = 24;
    S.pGrid.query(s.x, s.z, 24, (i) => { const q = S.peds[i]; if (!q || !q.alive || (q.edge !== H.edge && !H.m.open) || q.onRoad || !ordinaryWalker(q) || this.held.has(q.id) || q.goalSpot >= 0) return; const d = hyp(q.x - s.x, q.z - s.z); if (d < bd && !(H.m.open && [0.2, 0.4, 0.6, 0.8].some((f) => roadway(S, s.x + (q.x - s.x) * f, s.z + (q.z - s.z) * f)))) { bd = d; best = q; } }); // (nobody comes to it across the traffic)
    if (!best) return false; this.take(H, s, best, false); return true;
  }
  /** the first in line buys and goes in; everybody steps up */
  private serve(H: House) {
    const S = this.S, L = H.spots.filter((s) => s.line >= 0); if (!L.length) return;
    for (let i = 0; i + 1 < L.length; i++) if (L[i].ped < 0 && L[i + 1].ped >= 0 && this.there(L[i + 1])) { const p = this.ped(L[i + 1])!; L[i].ped = p.id; L[i].free = 0; L[i + 1].ped = -1; L[i + 1].free = S.t + 3; goFree(p, L[i].x, L[i].z, 'marquee'); return; } // (one steps up at a time)
    if (!this.there(L[0])) { H.serveT = S.t + (H.m.open ? 45 : 14) + (H.m.id.length * 5 + Math.floor(S.t)) % 26; return; }
    if (S.t < H.serveT || L[1]?.ped < 0) return;
    const p = this.ped(L[0])!; this.held.delete(p.id); L[0].ped = -1; this.served++; H.serveT = S.t + (H.m.open ? 45 : 14) + (H.m.id.length * 5 + Math.floor(S.t)) % 26; // (the next one takes as long: a short line steps up faster than that)
    S.emit('ticketSold', { id: p.id, house: H.m.id, x: p.x, z: p.z });
    if (!H.m.doors.length) { reproject(S, p, 3); p.state = 'walk'; p.actName = ''; p.faceYaw = undefined; return; } // (a window on the street: off with the ticket)
    let door = H.m.doors[0]; for (const d of H.m.doors) if (Math.abs(d.x - p.x) < Math.abs(door.x - p.x)) door = d;
    goFree(p, door.x, H.m.wallZ + H.out * 0.3, 'enterDoor');
  }
  private clear() { for (const H of this.houses ?? []) for (const s of H.spots) { const p = this.ped(s); if (p) this.off(p, s); } this.held.clear(); this.tries.clear(); }
}
