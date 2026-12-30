/**
 * People react (src/sim/react.ts, occupancy.ts): shots, a punch, a drawn gun, a car on the sidewalk, a man on the ground, on Herald Square's
 * sidewalks at 17:30 and in a hero's rooms. headless.ts runs it. Alone: npx tsx tools/sim/reactions.ts [--seed N]
 */
import fs from 'node:fs';
import path from 'node:path';
import { Simulation } from '../../src/sim/index';
import { InteriorOccupancy, type OccSlot } from '../../src/sim/occupancy';

const ROOT = path.resolve(import.meta.dirname, '../..'), DATA = path.join(ROOT, 'public/data');
const bytes = (p: string) => { const b = fs.readFileSync(path.join(DATA, p)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const DT = 1 / 30;

export async function runReactionsTest(seed = 1974): Promise<{ fail: string[]; report: Record<string, unknown> }> {
  const fail: string[] = [], report: Record<string, unknown> = {}, check = (ok: boolean, m: string) => { if (!ok) fail.push(m); };
  const dir = path.join(ROOT, 'content/npc_archetypes'), archetypes = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const start = async () => {
    const s = new Simulation({ archetypes, simHz: 30, seed, maxVehicles: 120, maxPeds: 350, fetchBinary: async (p: string) => bytes(p) } as never); await s.load(); s.setClock(17.5 * 60);
    const C = (s as any).core, at = { x: -330, z: -860 }, cars: any[] = [], events: Record<string, number> = {};
    s.on('pedReacts', (e: any) => { const k = `${e.cause}:${e.act}`; events[k] = (events[k] ?? 0) + 1; });
    const run = (secs: number, each?: (t: number) => void) => { for (let k = 0; k < Math.round(secs / DT); k++) { each?.(k * DT); s.setView(at.x, at.z, 0, -1, 70); C.actors = [{ id: 'player', x: at.x, z: at.z, vx: 0, vz: 0, radius: 0.35, kind: 'player' }, ...cars]; s.update(DT, at); } };
    run(25);
    // the busiest stretch of sidewalk near, and someone walking there
    let who: any = null, most = -1;
    for (const p of C.peds) { if (p.state !== 'walk' || p.onRoad || p.goal || p.vendor || p.castId || p.cop2 || Math.hypot(p.x - at.x, p.z - at.z) > 60) continue; let n = 0; for (const q of C.peds) if (Math.hypot(p.x - q.x, p.z - q.z) < 15) n++; if (n > most) { most = n; who = p; } }
    at.x = who.x + 1.2; at.z = who.z;
    const near = (r: number, r0 = 0) => C.peds.filter((p: any) => { const d = Math.hypot(p.x - at.x, p.z - at.z); return d < r && d >= r0; });
    return { s, C, at, cars, run, who, near, events };
  };
  const doing = (p: any) => (p.state === 'act' ? p.actName : p.state === 'free' ? p.then : p.state);

  { // three shots
    const { s, C, at, run, near } = await start(); const own = (p: any) => !p.vendor && !p.cop2 && !p.onRoad && !p.goal && p.deliverV === undefined;
    const close = near(25).filter(own); s.emit({ type: 'gunfire', x: at.x, z: at.z, byPlayer: true }); run(0.3);
    const still = close.filter((p: any) => p.alive && C.t - p.startT > 0.5); run(0.4); s.emit({ type: 'gunfire', x: at.x, z: at.z, byPlayer: true }); run(0.7); s.emit({ type: 'gunfire', x: at.x, z: at.z, byPlayer: true }); run(1.6);
    const kinds: Record<string, number> = {}; for (const p of close) if (p.alive) kinds[doing(p)] = (kinds[doing(p)] ?? 0) + 1;
    const calm = close.filter((p: any) => p.alive && ['walk', 'waitCross', 'loiter', 'talk', 'smoke', 'windowShop', 'queue'].includes(doing(p)));
    const about = (p: any) => own(p) && p.state !== 'bench' && !(p.rk === 'shot' && p.state === 'act'); // (not those down behind a car or in a doorway: some are meant to stay)
    run(27); const left30 = near(30).filter(about).length; run(30); const left60 = near(30).filter(about).length; run(150); const back = near(30).length;
    report.shot = { close: close.length, still: still.length, kinds, calm: calm.length, left30, left60, back };
    check(close.length > 10, `reactions: only ${close.length} people within 25 m to scare`);
    check(still.length === 0, `reactions: ${still.length} of ${close.length} within 25 m did not start at a shot`);
    check(calm.length === 0, `reactions: ${calm.length} of ${close.length} strolled on 3 s after three shots`);
    check(Object.keys(kinds).length >= 2, `reactions: everyone did the same after a shot ${JSON.stringify(kinds)}`);
    check(left30 <= Math.max(3, close.length * 0.12) && left60 <= Math.max(3, close.length * 0.12), `reactions: the block is not empty after shots: ${left30} people at 30 s, ${left60} at 60 s of ${close.length}`);
    check(back > left60 + 3, `reactions: the block never came back to life (${back} people after 3.5 min)`);
  }
  { // what they do after it (oversight, 25 Dec): away from it, never toward it; some hide, two or three into a shop, some look back from the corner; the cars brake, one driver runs
    const { s, C, at, run } = await start(); const g = C.net.g;
    s.setDoors(g.spots.filter((q: any) => q.kind === 0 && Math.hypot(q.x - at.x, q.z - at.z) < 40).slice(0, 12).map((q: any, i: number) => ({ id: `shop${i}`, x: q.x, z: q.z, yaw: q.heading + Math.PI })));
    let into = 0; s.on('pedEnteredDoor', () => into++); const says: Record<string, number> = {}; s.on('pedGreets', (e: any) => { if (e.pool === 'barks.shot_street') says[e.context] = (says[e.context] ?? 0) + 1; });
    const coming = C.vehicles.filter((v: any) => { const dx = at.x - v.x, dz = at.z - v.z, d = Math.hypot(dx, dz); return v.state === 'drive' && !v.cop && v.v > 1.5 && d < 40 && -Math.sin(v.yaw) * dx - Math.cos(v.yaw) * dz > 6; });
    into = 0; for (let k = 0; k < 3; k++) { s.emit({ type: 'gunfire', x: at.x, z: at.z, byPlayer: true }); run(0.7); }
    run(1.2); const braked = coming.filter((v: any) => v.v < 1.5 || !v.alive).length;
    const last = new Map<number, number>(), toward = new Map<number, number>(); let hidden12 = 0, jumps = 0, ran = new Set<number>(); const seenAt = new Map<number, [number, number]>();
    const watch = () => { for (const p of C.peds) { const d = Math.hypot(p.x - at.x, p.z - at.z), l = last.get(p.id); last.set(p.id, d); if (seenAt.has(p.id) && p.rk === 'shot' && d < 60 && Math.hypot(p.x - seenAt.get(p.id)![0], p.z - seenAt.get(p.id)![1]) > 1.5) jumps++; seenAt.set(p.id, [p.x, p.z]); if (p.state !== 'flee' || d > 60) continue; ran.add(p.id); if (l !== undefined && l - d > 1.5 * DT) toward.set(p.id, (toward.get(p.id) ?? 0) + DT); } };
    run(10, watch); hidden12 = C.peds.filter((p: any) => p.rk === 'shot' && p.state === 'act' && Math.hypot(p.x - at.x, p.z - at.z) < 50).length;
    const ranIn = into; let eyes = 0; run(40, watch); for (let k = 0; k < 8; k++) { run(5, watch); eyes = Math.max(eyes, C.peds.filter((p: any) => p.state === 'act' && (p.rk === 'saw' || p.rk === 'shot') && Math.hypot(p.x - at.x, p.z - at.z) < 60).length); }
    const st = C.react.stats, wrong = [...toward.values()].filter((t) => t > 1.5).length;
    report.after = { ran: ran.size, wrong, hid: st.hid, hidden12, corners: st.corners, shops: st.shops, into: ranIn, eyes, coming: coming.length, braked, bailed: st.bailed, says };
    check(wrong <= Math.max(1, ran.size * 0.03), `reactions: ${wrong} of ${ran.size} ran toward the shots`);
    check(jumps === 0, `reactions: ${jumps} people jumped from one place to another after shots`); check(st.hid >= 2 && hidden12 >= 3, `reactions: ${st.hid} got behind something, ${hidden12} still down 12 s after`); check(ranIn >= 1 && ranIn <= 4, `reactions: ${ranIn} ran into a shop`);
    check(eyes >= 1, 'reactions: nobody came back to look within a minute and a half'); check(coming.length < 3 || braked >= coming.length * 0.6, `reactions: ${braked} of ${coming.length} cars coming toward the shots braked`);
  }
  { // a punch
    const { s, C, at, who, run, near } = await start(); s.emit({ type: 'punch', pedId: who.id, x: at.x, z: at.z, byPlayer: true });
    const seen: string[] = []; let stared = 0, stepped = false; run(12, () => { stepped ||= C.peds.some((p: any) => p.rk === 'help' && p.state === 'act'); const d = doing(who); if (seen.at(-1) !== d) seen.push(d); stared = Math.max(stared, near(13).filter((p: any) => p !== who && ['stare', 'back_off', 'shout'].includes(doing(p))).length); });
    report.punch = { seen, stared, stepped, shaken: Math.round(who.shakenT - C.t), memory: who.memKind, grudge: who.grudge };
    check(seen[0] === 'hit' && seen.includes('hold_face') && seen.length >= 4, `reactions: someone punched did ${seen.join(', ')}`);
    check(stared >= 2, `reactions: ${stared} people looked at a punch`); check(who.shakenT - C.t > 120 && who.memKind === 'assault', 'reactions: someone punched forgot it at once');
  }
  { // a gun pointed at someone
    const { s, C, at, who, run } = await start(); let up = 0, away = 0; const yaw = () => Math.atan2(-(who.x - at.x), -(who.z - at.z));
    run(6, (t) => { s.emit({ type: 'gun', x: 0, z: 0, drawn: true, aiming: true, yaw: yaw() }); if (t > 0.8 && doing(who) === 'hands_up') up += DT; }); s.emit({ type: 'gun', x: 0, z: 0, drawn: false }); run(1); const d1 = Math.hypot(who.x - at.x, who.z - at.z); run(9); away = Math.hypot(who.x - at.x, who.z - at.z) - d1;
    report.gun = { up: +up.toFixed(1), away: +away.toFixed(1), handsUp: C.react.stats.handsUp }; check(up > 4, `reactions: hands up ${up.toFixed(1)} s of 5 with a gun on them`); check(away > 5 || !who.alive, `reactions: only ${away.toFixed(1)} m away 10 s after a gun was on them`);
  }
  { // a car along the sidewalk, 10 m/s
    const { C, cars, who, run } = await start(), E = C.net.g.walkEdges[who.edge], n = E.pts.length, l = Math.hypot(E.pts[n - 2] - E.pts[0], E.pts[n - 1] - E.pts[1]), ux = (E.pts[n - 2] - E.pts[0]) / l, uz = (E.pts[n - 1] - E.pts[1]) / l;
    let x = who.x - ux * 25, z = who.z - uz * 25; const /** ahead of it once: not those it was set down on */ before = new Set<number>(), under = new Set<number>(), inWay = new Set<number>();
    for (let k = 0; k < 30 * 5; k++) { x += ux * 10 * DT; z += uz * 10 * DT; cars.length = 0; cars.push({ id: 'player:car', x, z, vx: ux * 10, vz: uz * 10, radius: 1.1, kind: 'vehicle' }); run(DT); for (const p of C.peds) { if (p.onRoad || p.vendor) continue; const a = (p.x - x) * ux + (p.z - z) * uz, c = Math.abs((p.x - x) * -uz + (p.z - z) * ux); if (a > 0 && a < 15 && c < 1.2) inWay.add(p.id); if (a > 2.3) before.add(p.id); if (Math.abs(a) < 2.3 && c < 0.9 && before.has(p.id)) under.add(p.id); } }
    report.car = { inWay: inWay.size, under: under.size, dived: C.react.stats.dived }; check(C.react.stats.dived >= 2 && under.size <= Math.max(1, inWay.size * 0.35), `reactions: a car on the sidewalk: ${C.react.stats.dived} jumped, ${under.size} of ${inWay.size} in its way went under`);
  }
  { // a man on the ground
    const { s, C, who, run } = await start(); s.kill(who.id, 200); let most = 0, knelt = false, in_ = 0;
    run(40, () => { let n = 0; for (const p of C.peds) if (p.rk === 'gather' && p.state === 'act') { n++; if (p.actName === 'kneel') knelt = true; if (Math.hypot(p.x - who.x, p.z - who.z) < 0.45) in_++; } most = Math.max(most, n); });
    report.down = { most, knelt, onTop: in_ }; check(most >= 3 && knelt, `reactions: ${most} gathered round a man on the ground${knelt ? '' : ', nobody knelt'}`); check(in_ === 0, `reactions: someone stood on the man on the ground`);
  }
  { // two of a mission's people box on the sidewalk, then one has a gun on somebody
    const { s, C, at, who, run } = await start(), yaw = () => Math.atan2(-(who.x - at.x), -(who.z - at.z)); const x = who.x + 1.5, z = who.z + 1.5; for (let k = 0; k < 4; k++) { s.emit({ type: 'punch', x, z, byPlayer: false }); run(1.2); }
    const stared = C.react.stats.stared; let up = 0; run(8, () => { s.emit({ type: 'gun', by: 'gunman', x: at.x, z: at.z, drawn: true, aiming: true, yaw: yaw() }); if (doing(who) === 'hands_up') up += DT; }); s.emit({ type: 'gun', by: 'gunman', x: 0, z: 0, drawn: false });
    report.others = { stared, up: +up.toFixed(1) }; check(stared >= 3, `reactions: ${stared} looked while two others boxed`); check(up > 0.8 || who.state === 'flee', `reactions: someone else's gun on them: ${who.state}`);
  }
  { // three shots in every hero's rooms
    const FIX = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/hero_slots.json'), 'utf8')) as Record<string, { exits: { x: number; z: number }[]; slots: OccSlot[] }>, rooms: Record<string, unknown> = {};
    for (const [id, F] of Object.entries(FIX)) {
      const O = new InteriorOccupancy(seed); O.tier = 'high'; O.show(id, F.slots, F.exits); let out = 0; O.onFled = () => out++; let tt = 0; const said: [number, string, string, number][] = []; O.onSay = (pid, ctx, who) => said.push([tt, ctx, who, pid]); const min = 5 * 1440 + 13 * 60;
      O.update(0.1, min, 5, null); const v0 = O.views.filter((v) => v.pose !== 'lie'); if (v0.length < 3) continue;
      const c = v0[0], cam = { x: c.x, y: c.y + 1.6, z: c.z, dx: 0, dz: -1 }; for (let k = 0; k < 3; k++) { O.shot(c.x, c.z, c.y, true); for (let j = 0; j < 7; j++) { tt += 0.1; O.update(0.1, min, 5, cam); } }
      const near = O.views.filter((v) => v.pose !== 'lie' && Math.hypot(v.x - c.x, v.z - c.z) + Math.abs(v.y - c.y) * 2 < 40), calm = near.filter((v) => !/^act:(flinch|cower|hands_up|stare)$|^flee$/.test(v.state));
      for (let j = 0; j < 900; j++) { tt += 0.1; O.update(0.1, min, 5, cam); } rooms[id.replace('interior.', '')] = { near: near.length, calm: calm.length, out, said: said.map((q) => `${q[0].toFixed(1)} ${q[1]} ${q[2]}`) };
      { const on = said.filter((q) => !q[1].endsWith('.after')), off = said.filter((q) => q[1].endsWith('.after')); check(on.length <= 2 && off.length <= 1 && !(on[1] && (on[1][0] - on[0][0] < 1 || on[1][3] === on[0][3])) && !(off[0] && off[0][0] < 8), `reactions: ${id}: who speaks: ${JSON.stringify(said)}`); if (/bank|arden|corwin/.test(id)) check(on.length >= 1, `reactions: ${id}: nobody says a word after three shots`); }
      check(calm.length === 0, `reactions: ${id}: ${calm.length} of ${near.length} people went on as before after three shots (${calm[0]?.state})`);
    }
    report.rooms = rooms;
    // two others box in the room, then one of them pulls a gun: nobody goes on as before (playtest's Corwin lobby)
    const fights: Record<string, unknown> = {}; let helped = 0, called = 0, ran = 0;
    for (const [id, F] of Object.entries(FIX)) {
      const min = 5 * 1440 + 13 * 60, setup = () => { const O = new InteriorOccupancy(seed); O.tier = 'high'; O.show(id, F.slots, F.exits); O.update(0.1, min, 5, null); return O; };
      let O = setup(); const v = O.views.filter((q) => q.pose !== 'lie'); if (v.length < 3) continue; const c = v[0], cam = { x: c.x + 3, y: c.y + 1.6, z: c.z, dx: -1, dz: 0 }, x = c.x + 1.8, z = c.z + 0.6;
      const near = (P: InteriorOccupancy, r: number) => P.views.filter((q) => q.pose !== 'lie' && Math.hypot(q.x - x, q.z - z) < r && Math.abs(q.y - c.y) < 1.9), calmOf = (l: ReturnType<typeof near>) => l.filter((q) => !/^act:/.test(q.state) && q.state !== 'flee' && q.state !== 'walk'), before = near(O, 10).length;
      O.fight(x, z, c.y, x + 1, z); O.update(0.1, min, 5, cam); const first = calmOf(near(O, 10));
      for (let k = 0; k < 6; k++) { for (let j = 0; j < 14; j++) O.update(0.1, min, 5, cam); O.fight(x, z, c.y, x + 1, z); }
      helped += O.reacted.helped; called += O.reacted.called; ran += O.reacted.ran; check(first.length === 0, `reactions: ${id}: ${first.length} of ${before} went on as before while two others boxed (${first[0]?.state})`);
      for (let j = 0; j < 900; j++) O.update(0.1, min, 5, cam); const still = O.views.filter((q) => /^act:(argue|stare)$/.test(q.state)); check(still.length === 0, `reactions: ${id}: ${still.length} still stare a minute and a half after the fight`);
      O = setup(); O.others = new Map([['gunman', { ped: -1, aiming: false, yaw: Math.PI / 2, x, y: c.y, z, until: 1e9 }]]); let up = 0; const seen = new Set(near(O, 10).filter((q) => (-Math.sin(q.yaw) * (x - q.x) - Math.cos(q.yaw) * (z - q.z)) / Math.hypot(x - q.x, z - q.z) > 0.05 && Math.hypot(x - q.x, z - q.z) > 0.3).map((q) => q.id)), did = new Set<number>();
      for (let j = 0; j < 60; j++) { O.update(0.1, min, 5, cam); for (const q of O.views) if (/^act:(hands_up|cower)$|^flee$/.test(q.state)) did.add(q.id); } for (const q of seen) if (did.has(q)) up++;
      check(up === seen.size, `reactions: ${id}: a man waves a gun and ${seen.size - up} of ${seen.size} who look at him go on as before`);
      fights[id.replace('interior.', '')] = { before, helped: O.reacted.helped, saw: seen.size, up };
    }
    report.fights = { helped, called, ran, rooms: fights }; check(helped >= 2 && called >= 3, `reactions: in all the rooms ${helped} stepped in and ${called} called for help while two boxed`);
  }
  return { fail, report };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const k = process.argv.indexOf('--seed'), r = await runReactionsTest(k > 0 ? +process.argv[k + 1] : 1974);
  console.log(JSON.stringify(r.report, null, 1)); console.log(r.fail.length ? 'FAIL\n  ' + r.fail.join('\n  ') : 'PASS'); process.exit(r.fail.length ? 1 : 0);
}
