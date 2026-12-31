/**
 * Every indoor scene of the story, staged by the game's own code (engine/CastStage) in the rooms the build really has, headless. The faults that
 * the pictures of M1 to M4 showed, looked for everywhere at once (oversight, 23 Dec):
 *   floor   somebody stands on another storey than the scene's place, or outside it
 *   inside  somebody stands in another person, in a wall or on the furniture
 *   apart   no spot on the floor from which everybody in the scene is within 3 m of the lead
 *   lens    from most of the spots where the lead would stand, the camera (engine/sceneFrame) has no side from which the speaker is in the
 *           picture with nothing before him
 *   nobody  somebody staged never gets a place
 * The walls of the neighbouring units that reach into a story room stand in it here too, as they do in play (tools/interiors/neighbors.ts).
 * What it does not see: scenes out of doors, crowds and moving people, what a body looks like, light. A pass here is no picture.
 *   run from a tree with the rooms and the content:  node --import tsx tools/gameplay/sceneCheck.ts [main|side|all] [json file] [known faults json]
 * With the known faults given (docs/scene_check/known.json) it ends with an error as soon as a scene that was clean has one: the standing check
 * for every story set.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three/webgpu';

const W = process.cwd(), imp = (f: string) => import(pathToFileURL(path.join(W, f)).href), read = (f: string) => JSON.parse(fs.readFileSync(path.join(W, f), 'utf8'));
const { decodeIndex } = await imp('src/interiors/indexFormat.ts'), { buildInterior } = await imp('src/interiors/build.ts'), { HERO_CHILDREN } = await imp('src/interiors/heroChildren.ts');
const { createCastStage } = await imp('src/engine/CastStage.ts'), { frameSide } = await imp('src/engine/sceneFrame.ts'), { talkShot } = await imp('src/engine/talkShot.ts'), { peopleFor, speakersOf } = await imp('src/mission/staging.ts');
type V = { x: number; y: number; z: number };
/** lines looked at, he and the lead in turn from every spot, and those with the speaker's face to be seen */
const FACES = { lines: 0, seen: 0 };
interface Cell { name: string; unit?: string; variant?: unknown; outdoor?: boolean; box: number[] }
interface Slot extends V { role: string; yaw: number; pose?: string; seat?: number; booth?: boolean }
interface Room { cells: Cell[]; slots: Slot[]; doors: V[]; ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number): number | null }
const idx = decodeIndex(read('public/data/interiors/index.json'), () => undefined), units = new Map<string, { b: unknown; u: { id: string } }>();
for (const b of idx.buildings) for (const u of b.units) if (u.id.startsWith('interior.')) units.set(u.id, { b, u });

const hasNear = fs.existsSync(path.join(W, 'tools/interiors/neighbors.ts')), standIn = hasNear ? (await imp('tools/interiors/neighbors.ts')).standIn : null, { readChunk } = await imp('src/shared/chunkFormat.ts');
type Box = { c: number[]; h: number[]; yaw: number; pitch?: number };
interface Unit { b: { i: number; j: number; id: unknown }; u: { id: string; ox: number; oz: number } }
const every = (idx.buildings as { units: Unit['u'][] }[]).flatMap((b) => b.units.map((u) => ({ b, u }) as unknown as Unit)), rings = new Map<string, { id: unknown; rings: ArrayLike<number>[] }[]>(), made = new Map<string, Box[]>();
/** the building's own outline, as the game gives it to the builder */
function ringOf(b: Unit['b']): number[] | null {
  const k = `${b.i}_${b.j}`, f = path.join(W, `public/data/chunks/${k}.bin`);
  if (!rings.has(k)) { const q = fs.existsSync(f) ? fs.readFileSync(f) : null; rings.set(k, q ? readChunk(q.buffer.slice(q.byteOffset, q.byteOffset + q.byteLength) as ArrayBuffer).buildings : []); }
  const rec = rings.get(k)!.find((x) => x.id === b.id); return rec ? Array.from(rec.rings[0], (v, q) => v + ((q % 2 ? b.j : b.i) + 0.5) * 200) : null;
}
const raw = (e: Unit) => buildInterior({ unit: e.u, building: e.b, quality: 'low', ring: ringOf(e.b), street: '', noBake: true });
let intruding = 0;
/** what the units round it put into this one's rooms, in its own frame */
function neighbours(e: Unit, B: { cells: Cell[]; colliders: Box[] }): Box[] {
  if (!standIn) return [];
  const reach = Math.max(...B.cells.filter((c) => !c.variant && !c.outdoor).map((c) => Math.hypot(Math.max(Math.abs(c.box[0]), Math.abs(c.box[3])), Math.max(Math.abs(c.box[2]), Math.abs(c.box[5]))))), out: Box[] = [];
  for (const o of every) { if (o.u.id === e.u.id || Math.hypot(o.u.ox - e.u.ox, o.u.oz - e.u.oz) > reach + 40) continue; const cols = made.get(o.u.id) ?? raw(o).colliders as Box[]; made.set(o.u.id, cols); const hit = standIn(e.u, B, o.u, cols) as { c: Box; cell: string }[]; if (hit.length) say(`${e.u.id}: ${hit.length} boxes of ${o.u.id} stand in ${[...new Set(hit.map((h) => h.cell))].join(', ')}`); out.push(...hit.map((h) => h.c)); }
  intruding += out.length; return out;
}
const say = console.error;
const rooms = new Map<string, Room | null>();
function build(id: string): Room | null {
  const had = rooms.get(id); if (had !== undefined) return had;
  const e = units.get(id); if (!e) { rooms.set(id, null); return null; }
  const B = raw(e as unknown as Unit), G = 2, grid = new Map<string, number[]>();
  const box = [...(B.colliders as Box[]), ...neighbours(e as unknown as Unit, B)].map((c) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-(c.pitch ?? 0), c.yaw, 0, 'YXZ')).setPosition(c.c[0], c.c[1], c.c[2]); return { inv: m.invert().elements.slice(), h: c.h, c: c.c, r: Math.hypot(c.h[0], c.h[2], c.pitch ? c.h[1] : 0) }; });
  box.forEach((q, i) => { for (let x = Math.floor((q.c[0] - q.r) / G); x <= Math.floor((q.c[0] + q.r) / G); x++) for (let z = Math.floor((q.c[2] - q.r) / G); z <= Math.floor((q.c[2] + q.r) / G); z++) { const k = `${x},${z}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); } });
  const ray: Room['ray'] = (x, y, z, dx, dy, dz, len) => {
    let best: number | null = null; const seen = new Set<number>(), x1 = x + dx * len, z1 = z + dz * len;
    for (let a = Math.floor(Math.min(x, x1) / G); a <= Math.floor(Math.max(x, x1) / G); a++) for (let b = Math.floor(Math.min(z, z1) / G); b <= Math.floor(Math.max(z, z1) / G); b++) for (const i of grid.get(`${a},${b}`) ?? []) {
      if (seen.has(i)) continue; seen.add(i); const { inv: m, h } = box[i];
      const o = [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]], d = [m[0] * dx + m[4] * dy + m[8] * dz, m[1] * dx + m[5] * dy + m[9] * dz, m[2] * dx + m[6] * dy + m[10] * dz];
      let t0 = 0, t1 = best ?? len, hit = true; for (let k = 0; k < 3 && hit; k++) { if (Math.abs(d[k]) < 1e-9) { if (Math.abs(o[k]) > h[k]) hit = false; continue; } let p = (-h[k] - o[k]) / d[k], q = (h[k] - o[k]) / d[k]; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) hit = false; }
      if (hit) best = t0;
    }
    return best;
  };
  const doors = B.doors.filter((d: { street: boolean }) => d.street).map((d: { hinge: number[]; w: number; yaw: number; cellA: number }) => { const mx = d.hinge[0] + Math.cos(d.yaw) * d.w / 2, mz = d.hinge[2] - Math.sin(d.yaw) * d.w / 2; let nx = Math.sin(d.yaw), nz = Math.cos(d.yaw); const c = B.cells[d.cellA]; if (c && ((c.box[0] + c.box[3]) / 2 - mx) * nx + ((c.box[2] + c.box[5]) / 2 - mz) * nz < 0) { nx = -nx; nz = -nz; } return { x: mx + nx * 0.6, y: d.hinge[1], z: mz + nz * 0.6 }; });
  const out = { cells: B.cells, slots: B.slots, doors, ray }; rooms.set(id, out); return out;
}
const cellAt = (R: Room, q: V) => R.cells.filter((c) => !c.variant && q.x >= c.box[0] - 0.1 && q.x <= c.box[3] + 0.1 && q.z >= c.box[2] - 0.1 && q.z <= c.box[5] + 0.1 && q.y >= c.box[1] - 0.6 && q.y <= c.box[4]).sort((a, b) => (a.box[3] - a.box[0]) * (a.box[5] - a.box[2]) - (b.box[3] - b.box[0]) * (b.box[5] - b.box[2]))[0] ?? null;

interface Fault { mission: string; step: string; text: string; room: string; kind: string; what: string }
const faults: Fault[] = []; let scenes = 0, clean = 0;
interface Obj { id: string; type: string; text?: string; script?: string; marker?: string; at?: string; to?: string; place?: string; room?: string; offstage?: string[]; seats?: Record<string, string>; voice?: string }

async function check(m: { id: string; number?: number; start: { type: string; who?: string }; objectives: Obj[] }, o: Obj, i: number, st: { place?: string; mode?: string; people?: { who: string; slot?: string; pose?: string; faces?: string }[] } | null, lead: string) {
  const place = o.marker ?? o.at ?? o.to ?? o.place ?? st?.place; if (!place?.startsWith('interior.')) return; const phone = !!o.voice || st?.mode === 'voice';
  const f = path.join(W, 'content/dialogue', `${o.script?.slice(4)}.json`), lines = o.script && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).lines : [];
  const every = { flags: new Proxy({}, { get: () => true }) } as never, people = phone ? [] : peopleFor(st, st?.people ? [] : speakersOf(lines, every), o.offstage ?? [], new Set([lead]), every).map((p: { who: string }) => (o.seats?.[p.who] ? { ...p, slot: o.seats[p.who] } : p)); const atDesk = /\bdesk\b/i.test(o.text ?? '') && !people.length; if (!people.length && !atDesk) return;
  scenes++; const mine: [string, string][] = [], bad = (kind: string, what: string) => { mine.push([kind, what]); }, parent = HERO_CHILDREN[place] ?? place, R = build(parent), n = (w: string) => w.replace(/^(char|npc)\./, '');
  const done = () => { for (const [kind, what] of mine) faults.push({ mission: m.number ? `M${m.number}` : m.id.replace('mission.', ''), step: o.id, text: o.text ?? '', room: place + (o.room ? ` / ${o.room}` : ''), kind, what }); if (!mine.length) clean++; };
  if (!R) { bad('nobody', 'the build has no such room'); return done(); }
  const own = (c: Cell | null) => !!c && !c.outdoor && (parent === place || c.unit === place || c.name === place), inRoom = (q: V) => own(cellAt(R, { ...q, y: q.y + 0.1 })), floor = (x: number, z: number, y0: number, len = 80) => { const t = R.ray(x, y0, z, 0, -1, 0, len); return t === null ? null : y0 - t; };
  const mid = (c: Cell): V => ({ x: (c.box[0] + c.box[3]) / 2, y: c.box[1], z: (c.box[2] + c.box[5]) / 2 }), area = (c: Cell) => (c.box[3] - c.box[0]) * (c.box[5] - c.box[2]);
  const free = (q: V) => { const y = floor(q.x, q.z, q.y + 1.6, 2.4); if (y === null || Math.abs(y - q.y) > 0.25) return null; for (const [a, b] of [[0.27, 0], [-0.27, 0], [0, 0.27], [0, -0.27]]) { const e = floor(q.x + a, q.z + b, y + 1.6, 2.4); if (e === null || Math.abs(e - y) > 0.25) return null; } return y; };
  const target = (o.room ? R.cells.filter((c) => !c.variant && (c.name === o.room || c.unit === o.room)) : R.cells.filter((c) => !c.variant && own(c))).sort((a, b) => area(b) - area(a))[0]; if (!target) { bad('nobody', `no cell ${o.room ?? place}`); return done(); }
  // as in play: he is at the street door when they are placed; for a room that waits for him, somewhere on its bare floor
  let here = false, pl: V = R.doors[0] ?? mid(target);
  const bodies = new Map<string, { object: THREE.Object3D; seat: boolean; yaw?: number }>(), stage = createCastStage({
    ready: () => true, player: () => pl, inside: () => here, road: () => -1e3, ground: (x: number, z: number, y0: number) => floor(x, z, y0),
    slots: (_r: string, cell?: string) => R.slots.filter((s) => (cell ? cellAt(R, { ...s, y: s.y + 0.1 })?.name === cell : inRoom(s))), cellSpot: (_r: string, cell: string) => { const c = R.cells.find((q) => !q.variant && q.name === cell); return c ? mid(c) : null; }, streetDoors: () => R.doors.filter(inRoom),
    clear: (a: V, b: V) => { const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1; return R.ray(a.x, a.y + 0.9, a.z, dx / L, 0, dz / L, L + 0.35) === null && R.ray(b.x, b.y + 1, b.z, 0, -1, 0, 1.4) !== null; },
    spawn: async (who: string) => { const b = { object: new THREE.Object3D(), seat: false }; bodies.set(who, b); return { object: b.object, setDowned() {}, setLocomotion() {}, teleport() {}, update() {}, dispose() {}, act() {}, lookAt() {}, setSeat: (q: THREE.Matrix4 | null) => { b.seat = !!q; (b as { yaw?: number }).yaw = q ? Math.atan2(q.elements[8], q.elements[10]) : undefined; } }; }, bind: () => ({ down: false, release() {} }),
  });
  const tick = async () => { for (let k = 0; k < 4; k++) { stage.update(0.1); await new Promise((r) => setImmediate(r)); } };
  if (atDesk) { here = true; const q = stage.deskSpot(place) as V | null; if (!q) bad('apart', 'no open floor in front of a desk'); else say(`${m.id} ${o.id}: at the desk ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); return done(); }
  const giver = i === 0 && m.start.type === 'talk' ? people.filter((p: { who: string }) => p.who === m.start.who) : [], rest = people.filter((p: { who: string }) => !giver.includes(p));
  if (giver.length) stage.stage(giver, pl, place, o.room); await tick(); if (rest.length) stage.stage(rest, pl, place, o.room); await tick();
  if (people.some((p: { who: string }) => !stage.where(p.who))) { // the room waits for him
    here = true; const c = mid(target); let spot: V | null = null; for (let r = 0; r < 6 && !spot; r += 0.5) for (let k = 0; k < 12 && !spot; k++) { const q = { x: c.x + Math.sin(k * 0.524) * r, y: c.y, z: c.z + Math.cos(k * 0.524) * r }; const y = free(q); if (y !== null && cellAt(R, { ...q, y: q.y + 0.1 }) === target) spot = { ...q, y }; } pl = spot ?? c; await tick();
  }
  const at: { who: string; q: V | null; seat: boolean }[] = people.map((p: { who: string }) => ({ who: p.who, q: stage.where(p.who) as V | null, seat: !!bodies.get(p.who)?.seat }));
  // in a ticket booth: behind its window, inside its solid part. Seen well enough in play, and nothing here can tell
  const booth = (q: V) => R.slots.some((s) => s.booth && Math.hypot(s.x - q.x, s.z - q.z) < 0.3 && Math.abs(s.y - q.y) < 1);
  for (const a of at) if (!a.q) bad('nobody', `${n(a.who)} gets no place`);
  const there = at.filter((a): a is { who: string; q: V; seat: boolean } => !!a.q);
  for (const a of there) {
    const c = cellAt(R, { ...a.q, y: a.q.y + 0.1 }); if (!own(c)) bad('floor', `${n(a.who)} stands in ${c?.name ?? 'no room at all'} at ${a.q.y.toFixed(1)} m`); else if (o.room && c!.name !== o.room && c!.unit !== o.room) bad('floor', `${n(a.who)} is in ${c!.name}, not ${o.room}`);
    if (!a.seat && !booth(a.q)) { const y = floor(a.q.x, a.q.z, a.q.y + 1.7, 2.6); if (y === null) bad('inside', `${n(a.who)} stands over nothing`); else if (y - a.q.y > 0.15) bad('inside', `${n(a.who)} stands in something ${(y - a.q.y).toFixed(2)} m high`); }
    for (const b of there) if (a.who < b.who && Math.hypot(a.q.x - b.q.x, a.q.z - b.q.z) < 0.55 && Math.abs(a.q.y - b.q.y) < 1.5) bad('inside', `${n(a.who)} and ${n(b.who)} are ${Math.hypot(a.q.x - b.q.x, a.q.z - b.q.z).toFixed(1)} m apart`);
  }
  // the spots the lead could talk from: bare floor, in the room, 0.9 to 3 m from the nearest of them and with him in sight
  const floorY = there.length ? Math.min(...there.map((a) => a.q.y)) : target.box[1], spots: { q: V; far: number; near: (typeof there)[number] }[] = [];
  // who stands off on purpose (staging's `aside`: Brannock by the turnstiles while she buys her token, M23) need not be near him, nor in every picture
  { const off = new Set(people.filter((p: { aside?: boolean }) => p.aside).map((p: { who: string }) => p.who)); if (off.size < there.length) for (let i = there.length - 1; i >= 0; i--) if (off.has(there[i].who)) there.splice(i, 1); }
  if (there.length) { const cx = there.reduce((s, a) => s + a.q.x, 0) / there.length, cz = there.reduce((s, a) => s + a.q.z, 0) / there.length;
    for (let x = -5; x <= 5; x += 0.5) for (let z = -5; z <= 5; z += 0.5) { const p = { x: cx + x, y: floorY, z: cz + z }, d = there.map((a) => Math.hypot(a.q.x - p.x, a.q.z - p.z)), lo = Math.min(...d); if (lo < 0.9 || lo > 3) continue; const y = free(p); if (y === null || !inRoom({ ...p, y })) continue; const near = there[d.indexOf(lo)], L = lo || 1; if (R.ray(p.x, y + 1.5, p.z, (near.q.x - p.x) / L, 0, (near.q.z - p.z) / L, Math.max(0.1, L - 0.45)) !== null && !booth(near.q)) continue; spots.push({ q: { ...p, y }, far: Math.max(...d), near }); } }
  if (there.length && !spots.length) bad('apart', `nowhere to stand within 3 m of ${n(there[0].who)}`);
  else if (spots.length) {
    const best = Math.min(...spots.map((s) => s.far)); if (best > 3.25) { const s = spots.find((q) => q.far === best)!; const w = there.reduce((a, b) => (Math.hypot(b.q.x - s.q.x, b.q.z - s.q.z) > Math.hypot(a.q.x - s.q.x, a.q.z - s.q.z) ? b : a)); bad('apart', `at best ${best.toFixed(1)} m from ${n(w.who)}`); }
    // (a short arm is a close-up of him, the lead left out of it: the camera's own shortest is 0.6 m)
    for (const a of there) { if (booth(a.q)) continue; const from = spots.filter((s) => Math.hypot(a.q.x - s.q.x, a.q.z - s.q.z) <= Math.max(3, best)); if (!from.length) continue; const ok = from.filter((s) => { const g = frameSide(R.ray, s.q, a.q, 0); return g.clear && g.arm >= 0.6; }).length; if (ok / from.length < 0.5) bad('lens', `${n(a.who)} is well in the picture from ${ok} of ${from.length} spots`); }
    // every line: who speaks, he or the lead, with his face to be seen (engine/talkShot)
    for (const a of there) { if (booth(a.q)) continue; const from = spots.filter((s) => Math.hypot(a.q.x - s.q.x, a.q.z - s.q.z) <= 3.2); if (!from.length) continue; const him = { ...a.q, head: a.seat ? 1.15 : 1.6, yaw: bodies.get(a.who)?.yaw }, rest = there.filter((b) => b !== a).map((b, i) => ({ ...b.q, id: -1 - i, head: b.seat ? 1.15 : 1.6 })); let ok = 0;
      for (const s of from) { const me = { ...s.q, head: 1.6 }, q = talkShot(R.ray, him, me, 1, rest), back = talkShot(R.ray, me, him, q ? -q.side : -1, rest); FACES.lines += 2; if (q) { ok++; FACES.seen++; } if (back) FACES.seen++; } if (ok / from.length < 0.8) bad('face', `${n(a.who)} speaks and his face is to be seen from ${ok} of ${from.length} spots`); }
  }
  done();
}
const what = process.argv[2] ?? 'main', staging = new Map<string, never>(read('content/scene_staging.json').scenes.map((s: { mission: string; objective: string }) => [`${s.mission}#${s.objective}`, s]));
const list = (d: string) => fs.readdirSync(path.join(W, 'content', d)).filter((f) => f.endsWith('.json')).map((f) => read(`content/${d}/${f}`)).filter((m) => m.objectives);
for (const m of [...(what !== 'side' ? list('missions') : []), ...(what !== 'main' ? list('side') : [])].sort((a, b) => (a.number ?? 99) - (b.number ?? 99))) {
  let lead: string = m.lead ?? m.start?.lead ?? 'char.teddy_arce'; for (const [i, o] of (m.objectives as (Obj & { character?: string; target?: string })[]).entries()) { if (o.type === 'switch_to') lead = o.character ?? o.target ?? lead; if (o.type === 'dialogue' || (o.type === 'wait' && /\bdesk\b/i.test(o.text ?? ''))) { const st = staging.get(`${m.id}#${o.id}`) as { lead?: string } | undefined; try { await check(m, o, i, (st ?? null) as never, st?.lead ?? lead); } catch (e) { say(`${m.id} ${o.id}:`, e); } } }
}
for (const f of faults) console.log(`${f.mission} ${f.step} [${f.kind}] ${f.room.replace(/interior\./g, '')}: ${f.what}`);
const kinds = new Map<string, number>(); for (const f of faults) kinds.set(f.kind, (kinds.get(f.kind) ?? 0) + 1);
console.log(`\n${scenes} indoor scenes with people, ${clean} without a fault, ${scenes - clean} with one. Faults: ${[...kinds].map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`); console.log(`The speaker's face is to be seen in ${(100 * FACES.seen / Math.max(1, FACES.lines)).toFixed(1)}% of ${FACES.lines} lines (every speaker and the lead, from every spot he could stand on)`);
console.log(standIn ? `with the neighbours' walls: ${intruding} of their boxes stand in the ${rooms.size} story rooms` : 'WITHOUT the neighbours: this tree has no tools/interiors/neighbors.ts');
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(faults, null, 1));
if (process.argv[4]) {
  const key = (f: Fault) => `${f.mission} ${f.step}`, known = new Set((JSON.parse(fs.readFileSync(process.argv[4], 'utf8')) as Fault[]).map(key)), now = new Set(faults.map(key)), worse = [...now].filter((k) => !known.has(k)), better = [...known].filter((k) => !now.has(k));
  if (better.length) console.log(`clean now, take them off the list: ${better.join(', ')}`); if (worse.length) { console.log(`WORSE: these were clean: ${worse.join(', ')}`); process.exit(1); } console.log('nothing that was clean went bad');
}
