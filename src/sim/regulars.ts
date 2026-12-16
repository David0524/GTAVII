/**
 * Named regulars of the Madison Square slice: the same people every day, on a routine.
 *
 *  - reg.news_23rd: the newsstand at the 23rd St BMT entrance (vendors.ts pins the stand). Bundles first thing,
 *    a sandwich at the stand 12:45-13:05 when nobody's buying, the afternoon paper read behind the counter in the lull.
 *  - reg.shine_prow: the shoeshine at the Flatiron's prow, by the cigar store (vendors.ts pins him too). Calls out
 *    to passers-by when idle, shines when serving, reads the paper in the slow hours.
 *  - reg.cop_23rd_{0,1,2}: the patrolman on the 23rd St post, three shifts (00-08, 08-16, 16-24). Walks the post
 *    (the park side from the newsstand to Madison, back along the south side past the prow, west to 6th Ave's
 *    approach and back), rings in at the call box at the prow every couple of game hours, stops at the newsstand for a word, takes
 *    lunch at the stand, tries shop doors on the overnight. At the change of shift the relief meets him at the call
 *    box and the old man goes down the subway.
 *
 * The regulars are flagged on their ped (`regular`, PedView.regular) and listed in `views` with their name and
 * what they're doing (`activity`: the clip to play). Events: regularGreet {from, to, x, z} (nods between regulars,
 * once per pair per 2 min), regularActivity {id, pedId, activity} (each change), regularShift {out, in}.
 * Decisions use hashes of the id and the clock (no draws from S.rng), so the rest of the sim is unchanged by them
 * except where the cop's body is spawned.
 */
import type { Ped, SimCore } from './state';
import type { Vendors, VendorView } from './vendors';
import { despawnPed, setPedGoal } from './peds';
import { spawnPolice } from './police';
import { Rng } from './geom';
function hash(a: number, b: number) { let h = (Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; }

export interface RegularView { id: string; name: string; role: 'newsstand' | 'shoeshine' | 'beat_cop'; pedId: number; activity: string; x: number; z: number; shift?: string }

/** the post's waypoints (world x, z; on the sidewalks): park side east, cross, south side west past the prow, cross back */
const BEAT: { x: number; z: number; tag?: 'news' | 'box' }[] = [
  { x: 37.3, z: -42.6, tag: 'news' }, // the newsstand, Broadway / 23rd, park side (at its west end: the BMT well is beside it, 40.4, -43.6)
  { x: 126.9, z: -43.5 }, // Madison Ave corner
  { x: 126.8, z: -20.7 },
  { x: 47.4, z: -19.6 },
  { x: -7.1, z: -19.8, tag: 'box' }, // the call box at the prow
  { x: -89.1, z: -19.8 },
  { x: -89.1, z: -42.6 },
];
const BOX = BEAT[4], NEWS = BEAT[0];
const COPS = [
  { id: 'reg.cop_23rd_0', name: 'Ptl. Stan Wojcik', shift: '00-08' },
  { id: 'reg.cop_23rd_1', name: 'Ptl. Dennis Garrity', shift: '08-16' },
  { id: 'reg.cop_23rd_2', name: 'Ptl. Ray Ortiz', shift: '16-24' },
];
const NEWSIE = { id: 'reg.news_23rd', name: 'Sal Ferrante' };
const SHINE = { id: 'reg.shine_prow', name: 'Earl Tibbs' };
/** the post comes alive within this of the focus; gone (despawned) beyond OFF */
const ON = 400, OFF = 520;
/** sim seconds between rings at the call box (the clock runs 0.5 game min a second: two game hours, every four real minutes) */
const RING_EVERY = 240;
/** the shift change: seconds of talk */
const HANDOVER = 18;

interface Beat { def: typeof COPS[number]; ped: Ped; wp: number; activity: string; rangT: number; chatLoop: number; loop: number; lunch: boolean; leaving: boolean; /** overnight: 1 = heading for the next shop doors along this leg (mx, mz), 2 = tried them; stop k of n, the leg from (sx, sz) */ mid: number; mx: number; mz: number; k: number; n: number; sx: number; sz: number }

export class Regulars {
  private cop: Beat | null = null;
  private leaving: Beat[] = [];
  private acts = new Map<string, string>();
  private greetT = new Map<string, number>();
  views: RegularView[] = [];
  private nv = 0;
  /** the next view slot, reused in place (every field up front: one shape) */
  private slot(): RegularView {
    const vw = this.views;
    return vw[this.nv++] ?? (vw[this.nv - 1] = { id: '', name: '', role: 'newsstand', pedId: 0, activity: '', x: 0, z: 0, shift: undefined });
  }
  private pushView(id: string, name: string, role: RegularView['role'], pedId: number, activity: string, x: number, z: number, shift: string | undefined) {
    const o = this.slot();
    o.id = id; o.name = name; o.role = role; o.pedId = pedId; o.activity = activity; o.x = x; o.z = z; o.shift = shift;
  }
  /** one vendor-backed regular (the newsstand / shoeshine): the shared body of step's two passes */
  private vendorReg(def: { id: string; name: string }, v: VendorView | undefined, role: 'newsstand' | 'shoeshine', m: number, hr: number) {
    const S = this.S;
    if (!v) { this.acts.delete(def.id); return; }
    const p = S.pedById.get(v.pedId); if (!p || !p.alive) return;
    p.regular = def.id;
    let a: string;
    if (v.state === 'serving') a = role === 'shoeshine' ? 'shine' : 'sell';
    else if (this.cop && !this.cop.leaving && this.acts.get(this.cop.def.id) === 'chat' && role === 'newsstand') a = 'chat';
    else if (v.queue > 0) a = 'sell';
    else if (role === 'newsstand' && m < (6 * 60 + 15)) a = 'bundles'; // cutting the twine on the morning bundles
    else if (hr >= 12.75 && hr < 13.08) a = 'eat';
    else if (hr >= 14.5 && hr < 16) a = 'read_paper';
    else if (role === 'shoeshine') a = (Math.floor(S.t / 30) + hash(p.id, 31)) % 3 === 0 ? 'call_out' : 'idle'; // "Shine, mister?"
    else a = 'idle';
    this.setAct(def.id, p.id, a);
    this.pushView(def.id, def.name, role, p.id, a, p.x, p.z, undefined);
  }
  stats = { rings: 0, chats: 0, lunches: 0, doorChecks: 0, handovers: 0, greets: 0, loops: 0 };

  private rng = new Rng(0x23d5);
  constructor(private S: SimCore, private vendors: Vendors) {}

  private hourOf() { return Math.floor(this.S.minute / 60) % 24; }
  private shiftNow() { return Math.floor(this.hourOf() / 8); }
  private setAct(id: string, pedId: number, a: string) {
    if (this.acts.get(id) === a) return;
    this.acts.set(id, a); this.S.emit('regularActivity', { id, pedId, activity: a });
  }

  step(_dt: number) {
    const S = this.S, f = S.focus, dPost = Math.hypot(f.x - BOX.x, f.z - BOX.z);
    this.nv = 0;
    // ---- the vendors (their bodies are the vendors system's; here they get a name and an activity)
    const vs = this.vendors.views;
    let news: VendorView | undefined, shine: VendorView | undefined;
    for (let i = 0; i < vs.length && !news; i++) { const v = vs[i]; if (v.kind === 'newsstand' && Math.hypot(v.cartX - NEWS.x, v.cartZ - NEWS.z) < 8) news = v; }
    for (let i = 0; i < vs.length && !shine; i++) { const v = vs[i]; if (v.kind === 'shoeshine' && Math.hypot(v.cartX - 1.3, v.cartZ + 17.8) < 8) shine = v; }
    const m = S.minute % 1440, hr = m / 60;
    this.vendorReg(NEWSIE, news, 'newsstand', m, hr);
    this.vendorReg(SHINE, shine, 'shoeshine', m, hr);
    // ---- the patrolman
    if (this.cop && (!this.cop.ped.alive || this.cop.ped.state === 'dead')) this.cop = null;
    const lv = this.leaving; let ln = 0;
    for (let i = 0; i < lv.length; i++) { const b = lv[i]; if (b.ped.alive && S.pedById.get(b.ped.id) === b.ped) lv[ln++] = b; }
    lv.length = ln;
    if (dPost > OFF) {
      if (this.cop) despawnPed(S, this.cop.ped);
      for (let i = 0; i < lv.length; i++) despawnPed(S, lv[i].ped);
      this.cop = null; lv.length = 0;
    } else if (dPost < ON || this.cop) {
      const sh = this.shiftNow();
      if (this.cop && COPS.indexOf(this.cop.def) !== sh && !this.cop.leaving) this.handover(sh);
      if (!this.cop && dPost < ON) this.cop = this.spawnCop(sh, null);
      if (this.cop) this.tickCop(this.cop);
      for (let i = 0; i < lv.length; i++) this.tickCop(lv[i]);
    }
    if (this.cop) { const b = this.cop; this.pushView(b.def.id, b.def.name, 'beat_cop', b.ped.id, this.acts.get(b.def.id) ?? 'walk', b.ped.x, b.ped.z, b.def.shift); }
    for (let i = 0; i < lv.length; i++) { const b = lv[i]; this.pushView(b.def.id, b.def.name, 'beat_cop', b.ped.id, this.acts.get(b.def.id) ?? 'walk', b.ped.x, b.ped.z, b.def.shift); }
    while (this.views.length > this.nv) this.views.pop();
    // ---- nods between regulars passing close
    for (let i = 0; i < this.views.length; i++) for (let j = i + 1; j < this.views.length; j++) {
      const a = this.views[i], b = this.views[j];
      if (Math.hypot(a.x - b.x, a.z - b.z) > 4) continue;
      const k = a.id + '|' + b.id, t = this.greetT.get(k) ?? -1e9;
      if (S.t - t < 120) continue;
      this.greetT.set(k, S.t); this.stats.greets++;
      S.emit('regularGreet', { from: a.id, to: b.id, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
    }
  }

  /** a cop for shift `sh`: beside the old man (the relief) or, coming on the post fresh, at the point of the beat the clock says */
  private spawnCop(sh: number, at: { x: number; z: number } | null): Beat | null {
    const S = this.S, def = COPS[sh];
    const wp = at ? 4 : Math.floor(S.minute / 9) % BEAT.length; // (~9 min a leg: where he'd be by now)
    const P = at ?? BEAT[wp];
    // (his own rng for the spawn: the street's stream, and every random choice after it, stays as it would be without him)
    const keep = S.rng; S.rng = this.rng; let r: ReturnType<typeof spawnPolice>;
    try { r = spawnPolice(S, { kind: 'foot', x: P.x, z: P.z, precinct: '13' }); } finally { S.rng = keep; }
    if (!r) return null;
    const p = S.pedById.get(r.agentId)!;
    p.regular = def.id; r.cop.mode = 'idle'; // (idle: policePedTick leaves him to the post; a gameplay goal takes him off it)
    p.variant = hash(sh + 1, 7411) % 1000; // the same face every shift
    const b: Beat = { def, ped: p, wp, activity: 'walk', rangT: at ? -1e9 : S.t - (hash(sh, 5) % 200), chatLoop: -1, loop: 0, lunch: false, leaving: false, mid: 0, mx: 0, mz: 0, k: 0, n: 0, sx: 0, sz: 0 };
    if (at) { this.act(b, 'chat', HANDOVER); b.wp = 4; } // (the relief: a word with the old man where they meet, then the box to ring in)
    else this.goNext(b, (wp + 1) % BEAT.length); // (he's standing on this one already)
    return b;
  }

  private handover(sh: number) {
    const old = this.cop!, S = this.S;
    old.leaving = true; this.leaving.push(old);
    // the relief comes up the block to him (spawned out of view nearby, walking in), they have a word, the old man
    // goes down the subway and the relief takes the post
    const p0 = old.ped;
    this.cop = this.spawnCop(sh, { x: p0.x, z: p0.z });
    if (this.cop) {
      const q = this.cop.ped, dx = q.x - p0.x, dz = q.z - p0.z, d = Math.hypot(dx, dz) || 1;
      if (d > 1.6) { q.x = q.px = p0.x + (dx / d) * 1.2; q.z = q.pz = p0.z + (dz / d) * 1.2; } // (face to face)
      q.yaw = q.pyaw = Math.atan2(dx / d, dz / d); p0.yaw = p0.pyaw = Math.atan2(-dx / d, -dz / d);
    }
    this.stats.handovers++;
    S.emit('regularShift', { out: old.def.id, in: this.cop?.def.id ?? '', x: p0.x, z: p0.z });
    this.act(old, 'chat', HANDOVER); old.wp = -3;
  }

  private goNext(b: Beat, wp: number) {
    b.wp = wp; const P = BEAT[wp], p = b.ped;
    // overnight, a long leg along the shopfronts: first to the doors midway along it (the crossings and the cut
    // across to the box have none)
    const dx = Math.abs(P.x - p.x);
    b.mid = COPS.indexOf(b.def) === 0 && dx > 40 && Math.abs(P.z - p.z) < 5 ? 1 : 0; // (along one block: a diagonal cut's midpoint is out in the junction)
    if (b.mid) { b.n = dx > 75 ? 2 : 1; b.k = 1; b.sx = p.x; b.sz = p.z; this.nextDoors(b); } // (a long block: two sets of doors, at its thirds)
    else this.walkTo(b, P.x, P.z);
  }
  private nextDoors(b: Beat) {
    const P = BEAT[b.wp], f = b.k / (b.n + 1);
    b.mid = 1; b.mx = b.sx + (P.x - b.sx) * f; b.mz = b.sz + (P.z - b.sz) * f;
    this.walkTo(b, b.mx, b.mz);
  }
  private walkTo(b: Beat, x: number, z: number) {
    setPedGoal(this.S, b.ped, { kind: 'goto', x, z, speed: 1.05 + (hash(b.ped.id, 77) % 20) / 100, urgent: true }); // (an amble: a patrolman's pace; his own post, so he crosses on his own judgement when the road's clear)
    this.setAct(b.def.id, b.ped.id, 'walk');
  }
  private act(b: Beat, name: string, sec: number) {
    setPedGoal(this.S, b.ped, { kind: 'act', name, duration: sec });
    this.setAct(b.def.id, b.ped.id, name);
  }

  private tickCop(b: Beat) {
    const S = this.S, p = b.ped, c = p.cop2;
    if (!c || c.mode !== 'idle') { this.setAct(b.def.id, p.id, 'duty'); return; } // (on a call: gameplay has him)
    if (p.state === 'act') return; // (ringing in, chatting, eating, trying a door: the act's own timer)
    if (p.goal && p.state !== 'hold') return; // (walking a leg)
    const hrNow = this.hourOf(), m = S.minute % 1440;
    // leaving: at the box, a word with the relief, then the subway
    if (b.leaving) {
      if (b.wp === -3) { b.wp = -4; setPedGoal(S, p, { kind: 'goto', x: NEWS.x, z: NEWS.z, speed: 1.3, then: 'subway' }); this.setAct(b.def.id, p.id, 'walk'); return; }
      return;
    }
    // overnight: at the shop doors midway along the leg, tries them; then on to the waypoint
    if (b.mid === 1 && Math.hypot(p.x - b.mx, p.z - b.mz) < 6) { b.mid = 2; this.stats.doorChecks++; this.act(b, 'check_door', 6); return; } // (rattles the shop doors)
    if (b.mid === 2 && b.wp >= 0) { if (b.k < b.n) { b.k++; this.nextDoors(b); } else { b.mid = 0; this.walkTo(b, BEAT[b.wp].x, BEAT[b.wp].z); } return; }
    if (b.mid === 1 && b.wp >= 0) { this.walkTo(b, b.mx, b.mz); return; } // (a goal that ended short of the doors)
    // arrived at a waypoint (or just back from an act there)
    const P = b.wp >= 0 ? BEAT[b.wp] : null;
    if (P && Math.hypot(p.x - P.x, p.z - P.z) < 6) {
      if (P.tag === 'box' && S.t - b.rangT >= RING_EVERY) { b.rangT = S.t; this.stats.rings++; S.emit('callBox', { id: b.def.id, x: p.x, z: p.z, hour: hrNow }); this.act(b, 'use_callbox', 20); return; }
      if (P.tag === 'news') {
        const lunchHr = COPS.indexOf(b.def) * 8 + 4.5; // (12:30 days, 20:30 evenings, 04:30 overnight)
        if (!b.lunch && m / 60 >= lunchHr && m / 60 < lunchHr + 3) { b.lunch = true; this.stats.lunches++; this.act(b, 'eat', 75); return; } // (a sandwich and a coffee at the stand)
        if (b.chatLoop !== b.loop) { b.chatLoop = b.loop; this.stats.chats++; this.act(b, 'chat', 25 + (hash(b.loop, p.id) % 25)); return; }
      }
      // the box is due: cut across to it; else the next leg
      let next = (b.wp + 1) % BEAT.length;
      if (S.t - b.rangT >= RING_EVERY) next = 4;
      else if (!b.lunch && m / 60 >= COPS.indexOf(b.def) * 8 + 4.5 && m / 60 < COPS.indexOf(b.def) * 8 + 7.5) next = 0;
      if (next === 0) { b.loop++; this.stats.loops++; }
      this.goNext(b, next);
      return;
    }
    // no goal (spawned, or a goal ended away from the waypoint): carry on to it
    this.goNext(b, b.wp >= 0 ? b.wp : 0);
  }
}
