/**
 * Every scene of the story that is staged in the street, placed by the game's own code (engine/CastStage) on the real blocks, headless: the
 * chunks' own meshes as colliders, the lamp posts, the street furniture and the cars the sim has parked there. Companion of sceneCheck.ts.
 *   nobody  no sidewalk for the scene, or somebody gets no place
 *   road    somebody stands in the roadway
 *   thing   somebody stands in a hydrant, a meter, a newsstand, a lamp post
 *   car     somebody stands in a parked car
 *   inside  somebody stands in a wall or in another person
 *   far     the scene is more than 20 m from the place the story names (32 m from the middle of a crossing: 'on the corner' is a few steps down the block)
 *   apart   nowhere to stand within 3 m of the first of them
 *   lens    from most of the spots where the lead would stand, the camera has no side that shows him
 *   seat    he is to sit, and out of doors nobody is given anything to sit on: he stands
 *   lean    he is to lean, and there is nothing behind him
 * Each scene is tried with the lead coming from four sides, because the people are placed facing him; a fault says from how many.
 * What it does not see: people and cars that move, what a body looks like, light. A pass here is no picture.
 *   run from a tree with the rooms and the content:  node --import tsx tools/gameplay/outdoorCheck.ts [main|side|all] [json file] [known faults json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three/webgpu';

const W = process.cwd(), imp = (f: string) => import(pathToFileURL(path.join(W, f)).href), read = (f: string) => JSON.parse(fs.readFileSync(path.join(W, f), 'utf8'));
const bin = (f: string) => { const b = fs.readFileSync(path.join(W, 'public/data', f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const { Physics } = await imp('src/physics/Physics.ts'), { readChunk } = await imp('src/shared/chunkFormat.ts'), { buildChunk } = await imp('src/world/meshBuilder.ts'), { setTerrainData, heightAt } = await imp('src/shared/terrain.ts');
const { setOpeningsIndex, edgeOpenings, unitDoorNear, unitFloorsIn } = await imp('src/world/openings.ts'), { decodeIndex, unitDoor } = await imp('src/interiors/indexFormat.ts'), { HERO_CHILDREN } = await imp('src/interiors/heroChildren.ts');
const { createCastStage } = await imp('src/engine/CastStage.ts'), { frameSide } = await imp('src/engine/sceneFrame.ts'), { talkShot } = await imp('src/engine/talkShot.ts'), { peopleFor, speakersOf } = await imp('src/mission/staging.ts'), { placeStreetLights, lampsOf } = await imp('src/world/StreetLights.ts');
const { Places } = await imp('src/mission/places.ts'), { MissionRuntime, leadAt } = await imp('src/mission/MissionRuntime.ts'), { Simulation } = await imp('src/sim/index.ts'), { subwayStairBoxes } = await imp('src/world/StreetFurniture.ts');
type V = { x: number; y: number; z: number };
const FACES = { lines: 0, seen: 0 };
interface Person { who: string; pose?: string; spot?: string }
interface Obj { id: string; type: string; text?: string; script?: string; marker?: string; at?: string; to?: string; place?: string; voice?: string; offstage?: string[]; target?: string; character?: string }
interface Def { id: string; number?: number; lead?: string; objectives: Obj[] }

const world = read('public/data/world.json'), SIZE: number = world.chunkSize, streets = read('public/data/streets.json');
setTerrainData(bin('terrain.bin')); const idx = decodeIndex(read('public/data/interiors/index.json'), () => undefined); setOpeningsIndex(idx.buildings);
const physics = await Physics.create(); physics.radius = 90; physics.addPosts(placeStreetLights(streets).map((p: V) => ({ x: p.x, y: p.y, z: p.z, r: 0.12, h: 8 }))); physics.addStatic(subwayStairBoxes());
const ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number): number | null => physics.ray(x, y, z, dx, dy, dz, len);
const geo = (m: { position: Float32Array; index: Uint32Array }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.position, 3)); g.setIndex(new THREE.BufferAttribute(m.index, 1)); return g; };
const have = new Set<string>();
function street(x: number, z: number) {
  for (let i = Math.floor((x - 90) / SIZE); i <= Math.floor((x + 90) / SIZE); i++) for (let j = Math.floor((z - 90) / SIZE); j <= Math.floor((z + 90) / SIZE); j++) {
    const key = `${i}_${j}`; if (have.has(key) || !fs.existsSync(path.join(W, `public/data/chunks/${key}.bin`))) continue; have.add(key);
    const ox = (i + 0.5) * SIZE, oz = (j + 0.5) * SIZE, m = buildChunk(readChunk(bin(`chunks/${key}.bin`)), SIZE, (a: number, b: number) => heightAt(ox + a, oz + b), ox, { oz, openings: edgeOpenings, doorNear: unitDoorNear, floors: unitFloorsIn });
    physics.addChunk({ key, ox, oz, parts: [m.buildings, m.ground, m.props].filter((p) => p.index.length).map(geo) });
  }
  physics.sync(x, z, SIZE, 1e3); for (let k = 0; k < 5000 && !physics.readyAround(x, z, SIZE, 85); k++) physics.pump(1000);
  physics.world.step(); // the rays look things up in what the step has built
}
const sim = new Simulation({ seed: 1974, maxVehicles: 40, maxPeds: 40, fetchBinary: async (p: string) => bin(p) }); await sim.load(); sim.setClock(14 * 60);

const recs = new Map(read('content/places.json').places.map((p: { id: string }) => [p.id, p])), interiors = read('content/interiors.json').interiors, places = new Places(streets, recs, new Map(world.heroes.map((h: { id: string }) => [h.id, h])));
const doors = new Map<string, { x: number; z: number }>(); for (const b of idx.buildings) for (const u of b.units) if (u.id.startsWith('interior.')) { const d = unitDoor(u, b); doors.set(u.id, { x: d.x - u.nx * 1.5, z: d.z - u.nz * 1.5 }); }
const home = { x: 0, z: 0, lead: 'char.teddy_arce', inCar: false, vehicleId: null, interior: null };
const rt = new MissionRuntime({ player: () => home, state: () => ({ act: 1, flags: {}, missions: {}, relationships: {} }), clock: () => ({ minutes: 840, date: '1974-06-26' }), room: (id: string) => { const d = doors.get(HERO_CHILDREN[id] ?? id); return d ? { ...d, exact: true } : null; } } as never, places, new Map(), interiors, recs) as { where(r?: string): { x: number; z: number; name: string } | null; placeBefore(m: Def, i: number): string | undefined };

const parks = read('public/data/parks.json'), at2 = (q: number[]) => ({ x: q[0], z: q[1] }), benches = parks.benches.map(at2), lamps = [...lampsOf(placeStreetLights(streets)), ...parks.lamps.map(at2)];
/** how much room each kind of thing takes on the sidewalk, from its middle (m): the game's own figures (world/StreetFurniture obstacles) */
const SIZE_OF: Record<string, number> = { hydrant: 0.22, meter: 0.15, callbox: 0.25, trash: 0.35, mailbox: 0.4, payphone: 0.7, newsstand: 1.5, busstop: 0.15 }, BODY = 0.25;
const items = read('public/data/furniture.json'), furniture: [string, number, number, number][] = [...items.items.filter((q: [string]) => SIZE_OF[q[0]]), ...items.signals.map((q: number[]) => ['signal pole', q[0], q[1], 0])]; SIZE_OF['signal pole'] = 0.2;
const spots = fs.existsSync(path.join(W, 'src/engine/streetSpot.ts')) ? (await imp('src/engine/streetSpot.ts')).streetSpots(ray, () => furniture.map(([k, x, z]) => ({ x, z, r: SIZE_OF[k] }))) : null;
const thingAt = (q: V) => furniture.find(([k, x, z]) => Math.hypot(x - q.x, z - q.z) < SIZE_OF[k] + BODY)?.[0] ?? null;
interface Car { x: number; z: number; yaw: number; len: number; wid: number }
const carAt = (q: V, cars: Car[]) => cars.some((c) => { const dx = q.x - c.x, dz = q.z - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw), along = Math.abs(dx * s + dz * k), across = Math.abs(dx * k - dz * s); return along < c.len / 2 + BODY && across < c.wid / 2 + BODY; });

interface Fault { mission: string; step: string; place: string; kind: string; what: string }
const faults: Fault[] = [], say = console.error; let scenes = 0, clean = 0;
const n = (w: string) => w.replace(/^(char|npc)\./, '');

async function check(m: Def, o: Obj, i: number, st: { place?: string; mode?: string; people?: Person[] } | null, lead: string) {
  if (o.voice || st?.mode === 'voice') return;
  const place = [o.at, o.marker, o.place, st?.place].find((r) => rt.where(r)) ?? (o.place === 'here' ? undefined : rt.placeBefore(m, i)); if (!place || place.startsWith('interior.')) return;
  const f = path.join(W, 'content/dialogue', `${o.script?.slice(4)}.json`), lines = o.script && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).lines : [], every = { flags: new Proxy({}, { get: () => true }) } as never;
  const people: Person[] = peopleFor(st, st?.people ? [] : speakersOf(lines, every), o.offstage ?? [], new Set([lead]), every); if (!people.length) return;
  const at = rt.where(place)!; scenes++; street(at.x, at.z); const cars = sim.parkedCars(at.x, at.z, 60) as Car[], mine = new Map<string, number>(), bad = new Set<string>();
  const ground = (x: number, z: number, y0: number) => { const t = ray(x, y0, z, 0, -1, 0, 80); return t === null ? null : y0 - t; };
  const SIDES = 4; for (let side = 0; side < SIDES; side++) {
    bad.clear(); const a0 = (side + 0.5) * Math.PI / 2, px = at.x + Math.sin(a0) * 40, pz = at.z + Math.cos(a0) * 40, pl: V = { x: px, y: heightAt(px, pz) + 0.15, z: pz };
    const turned = new Map<string, THREE.Object3D>(), acts = new Map<string, string>(), stage = createCastStage({ ready: () => true, player: () => pl, inside: () => false, road: (x: number, z: number) => heightAt(x, z), ground, slots: () => [], cellSpot: () => null, streetDoors: () => [], clear: () => true,
      spawn: async (who: string) => ({ object: turned.set(who, new THREE.Object3D()).get(who)!, setDowned() {}, setLocomotion() {}, teleport() {}, update() {}, dispose() {}, act(name: string) { acts.set(who, name); }, lookAt() {}, setSeat() {} }), bind: () => ({ down: false, release() {} }),
      ...(spots ? { street: spots } : {}), benches: () => benches, lamps: () => lamps, crossing: (x: number, z: number) => !!sim.nearestIntersections(x, z, 6, 1).length } as never);
    stage.stage(people, at, null); for (let k = 0; k < 3; k++) { stage.update(0.1); await new Promise((r) => setImmediate(r)); }
    const all = people.map((p) => ({ p, q: stage.where(p.who) as V | null })); for (const a of all) if (!a.q) bad.add(`nobody|${n(a.p.who)} gets no place`);
    const there = all.filter((a): a is { p: Person; q: V } => !!a.q);
    for (const { p, q } of there) {
      const w = n(p.who), up = q.y - heightAt(q.x, q.z), y = ground(q.x, q.z, q.y + 1.8); if (up < 0.08) bad.add(`road|${w} stands in the roadway`);
      const t = thingAt(q); if (t) bad.add(`thing|${w} stands in a ${t}`); if (carAt(q, cars)) bad.add(`car|${w} stands in a parked car`);
      if (y === null || Math.abs(y - q.y) > 0.2) bad.add(`inside|${w} stands ${y === null ? 'over nothing' : `in something ${(y - q.y).toFixed(1)} m high`}`);
      else for (let k = 0; k < 8; k++) if (ray(q.x, q.y + 1.1, q.z, Math.sin(k * Math.PI / 4), 0, Math.cos(k * Math.PI / 4), 0.22) !== null) { bad.add(`inside|${w} stands in a wall or a post`); break; }
      for (const b of there) if (p.who < b.p.who && Math.hypot(q.x - b.q.x, q.z - b.q.z) < 0.55) bad.add(`inside|${w} and ${n(b.p.who)} are in each other`);
      if (p.pose === 'sit') bad.add(`seat|${w} is to sit (${p.spot ?? 'no word where'}) and stands`);
      if (p.pose === 'lean' && acts.get(p.who) !== 'lean_wall') say(`  ${w} is to lean (${p.spot ?? 'no word where'}): no wall near, he stands`); else if (p.pose === 'lean') { const yaw = turned.get(p.who)!.rotation.y, bx = -Math.sin(yaw), bz = -Math.cos(yaw); if (ray(q.x, q.y + 1.1, q.z, bx, 0, bz, 0.6) === null && !carAt({ ...q, x: q.x + bx * 0.4, z: q.z + bz * 0.4 }, cars)) bad.add(`lean|${w} leans on nothing (${p.spot ?? 'no word where'})`); }
    }
    if (there.length) {
      if (process.env.WHERE) say(`  ${m.id} ${o.id}: ${there.map((a) => `${a.p?.who ?? ''} ${a.q.x.toFixed(1)}, ${a.q.z.toFixed(1)}, ${Math.min(...lamps.map((l) => Math.hypot(l.x - a.q.x, l.z - a.q.z))).toFixed(1)} m from a lamp's light`).join('; ')}`);
      const far = Math.min(...there.map((a) => Math.hypot(a.q.x - at.x, a.q.z - at.z))); if (far > (people.some((p) => /\bbench\b/i.test(p.spot ?? '')) ? 38 : sim.nearestIntersections(at.x, at.z, 6, 1).length ? 32 : 20)) bad.add(`far|${Math.round(far)} m from ${at.name}`);
      const from: V[] = []; for (const a of there.slice(0, 1)) for (const r of [1.4, 2, 2.6]) for (let k = 0; k < 16; k++) { const x = a.q.x + Math.sin(k * Math.PI / 8) * r, z = a.q.z + Math.cos(k * Math.PI / 8) * r, y = ground(x, z, a.q.y + 1.8), s = { x, y: y ?? 0, z }; if (y === null || Math.abs(y - a.q.y) > 0.35 || thingAt(s) || carAt(s, cars) || there.some((b) => Math.hypot(b.q.x - x, b.q.z - z) < 0.6)) continue; from.push(s); }
      if (!from.length) bad.add(`apart|nowhere to stand within 3 m of ${n(there[0].p.who)}`);
      else for (const a of there) { const near = from.filter((s) => Math.hypot(s.x - a.q.x, s.z - a.q.z) <= 3.5); if (!near.length) continue; const ok = near.filter((s) => { const g = frameSide(ray, s, a.q, 0); return g.clear && g.arm >= 0.6; }).length; if (ok / near.length < 0.5) bad.add(`lens|${n(a.p.who)} is mostly out of the picture`);
        const rest = there.filter((b) => b !== a).map((b, i) => ({ ...b.q, id: -1 - i })); let seen = 0; for (const s of near) { const him = { ...a.q, head: 1.6 }, me = { ...s, head: 1.6 }, q = talkShot(ray, him, me, 1, rest), back = talkShot(ray, me, him, q ? -q.side : -1, rest); FACES.lines += 2; if (q) { seen++; FACES.seen++; } if (back) FACES.seen++; } if (seen / near.length < 0.8) bad.add(`face|${n(a.p.who)} speaks and his face is to be seen from ${Math.round(100 * seen / near.length)}% of the spots`); }
    }
    for (const b of bad) mine.set(b, (mine.get(b) ?? 0) + 1);
  }
  for (const [b, k] of mine) { const [kind, what] = b.split('|'); faults.push({ mission: m.number ? `M${m.number}` : m.id.replace('mission.', ''), step: o.id, place, kind, what: k === SIDES ? what : `${what} (coming from ${k} of ${SIDES} sides)` }); }
  if (!mine.size) clean++; say(`${m.id} ${o.id} ${place}: ${mine.size ? [...mine.keys()].join('; ') : 'clean'}`);
}
const what = process.argv[2] ?? 'main', staging = new Map<string, never>(read('content/scene_staging.json').scenes.map((s: { mission: string; objective: string }) => [`${s.mission}#${s.objective}`, s]));
const list = (d: string): Def[] => fs.readdirSync(path.join(W, 'content', d)).filter((f) => f.endsWith('.json')).map((f) => read(`content/${d}/${f}`)).filter((m) => m.objectives);
for (const m of [...(what !== 'side' ? list('missions') : []), ...(what !== 'main' ? list('side') : [])].sort((a, b) => (a.number ?? 99) - (b.number ?? 99))) for (const [i, o] of m.objectives.entries()) if (o.type === 'dialogue') await check(m, o, i, staging.get(`${m.id}#${o.id}`) ?? null, leadAt(m, i) ?? m.lead ?? 'char.teddy_arce');
for (const f of faults) console.log(`${f.mission} ${f.step} [${f.kind}] ${f.place}: ${f.what}`);
const kinds = new Map<string, number>(); for (const f of faults) kinds.set(f.kind, (kinds.get(f.kind) ?? 0) + 1);
console.log(`\n${scenes} scenes in the street, ${clean} without a fault, ${scenes - clean} with one. Faults: ${[...kinds].map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`); console.log(`The speaker's face is to be seen in ${(100 * FACES.seen / Math.max(1, FACES.lines)).toFixed(1)}% of ${FACES.lines} lines (passers-by not in it)`);
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(faults, null, 1));
if (process.argv[4]) {
  const key = (f: Fault) => `${f.mission} ${f.step} ${f.kind}`, known = new Set((JSON.parse(fs.readFileSync(process.argv[4], 'utf8')) as Fault[]).map(key)), now = new Set(faults.map(key)), worse = [...now].filter((k) => !known.has(k)), better = [...known].filter((k) => !now.has(k));
  if (better.length) console.log(`clean now, take them off the list: ${better.join(', ')}`); if (worse.length) { console.log(`WORSE: these were clean: ${worse.join(', ')}`); process.exit(1); } console.log('nothing that was clean went bad');
}
process.exit(0);
