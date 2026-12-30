/**
 * Heroes pinned to a building id stand where their content says (Penn Station was pinned to a slab 577 m away for three
 * weeks and nothing noticed). A pin names its block: the street the door is on and the two cross streets it stands
 * between. Checked against the street centrelines, so a wrong id or a renumbering of the buildings fails here.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeIndex, type WireIndex } from '../src/interiors/indexFormat';
import { HERO_PLACEMENT } from '../src/interiors/gen/heroes/index';
import { SLICE, sliceUnit, STORY_BAY_UNITS } from '../src/interiors/slice';
import liveBays from '../src/interiors/liveBays.json';
import { readChunk } from '../src/shared/chunkFormat';
import { edgeOpenings, setOpeningsIndex } from '../src/world/openings';

const idx = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as WireIndex, () => undefined);
const streets = (JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')) as { n: string; p: number[] }[]);
/** a named street's centreline, block gaps bridged (W 33rd St has no roadway in the data between 7th and 8th Aves) */
function line(name: string) {
  const P = streets.filter((s) => s.n === name).map((s) => s.p), out: number[][] = [], ends = P.map((p) => [p[0], p[1], p[p.length - 2], p[p.length - 1]]);
  for (const p of P) for (let k = 2; k < p.length; k += 2) out.push([p[k - 2], p[k - 1], p[k], p[k + 1]]);
  for (const a of ends) for (const b of ends) if (a !== b) { const s = [a[2], a[3], b[0], b[1]]; if (Math.hypot(s[2] - s[0], s[3] - s[1]) < 300) out.push(s); const e = [a[0], a[1], b[0], b[1]]; if (Math.hypot(e[2] - e[0], e[3] - e[1]) < 300) out.push(e); const g = [a[2], a[3], b[2], b[3]]; if (Math.hypot(g[2] - g[0], g[3] - g[1]) < 300) out.push(g); }
  return out;
}
const lines = new Map<string, number[][]>();
/** nearest point of a named street's centreline */
function near(name: string, x: number, z: number) {
  let best = { d: Infinity, x: 0, z: 0 };
  if (!lines.has(name)) lines.set(name, line(name));
  for (const [ax, az, bx, bz] of lines.get(name)!) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z); if (d < best.d) best = { d, x: px, z: pz };
  }
  assert.ok(best.d < Infinity, `no street called ${name}`);
  return best;
}
/** farther than 24 m from the centreline: the terminal behind its viaduct, the tower beside the arena behind its plaza */
const SETBACK: Record<string, number> = { 'interior.grand_central_concourse': 36, 'interior.garden_lobby': 28 };

for (const [id, p] of Object.entries(HERO_PLACEMENT)) if (p.building !== undefined) test(`${id} is pinned to the right building`, (t) => {
  assert.ok(p.block, `${id}: a pinned building needs its block (street, cross street, cross street)`);
  const b = idx.buildings.find((q) => q.units.some((u) => u.id === id)); const wf = HERO_PLACEMENT[id].withFronts; if (!b && wf && (typeof wf === 'string' ? !fs.existsSync(wf) : !Object.keys(liveBays).length)) return t.skip('comes with the fronts'); assert.ok(b, `${id} is not in the index`);
  assert.equal(b!.id, p.building);
  const u = b!.units.find((q) => q.id === id)!, x = u.ox + u.ux * u.door.t, z = u.oz + u.uz * u.door.t;
  const [on, a, c] = p.block!, f = near(on, x, z), A = near(a, x, z), C = near(c, x, z);
  assert.ok(f.d < (SETBACK[id] ?? 24), `${id}: the door is ${f.d.toFixed(0)} m from ${on}`);
  assert.ok((A.x - x) * (C.x - x) + (A.z - z) * (C.z - z) < 0, `${id}: the door is not between ${a} and ${c}`);
  assert.ok((f.x - x) * -u.nx + (f.z - z) * -u.nz > 0, `${id}: the door faces away from ${on}`);
});

for (const [name, h] of Object.entries(SLICE)) test(`slice building ${name} is pinned to the right building`, () => {
  const b = idx.buildings.find((q) => q.id === h.building); assert.ok(b, `building ${h.building}`);
  const buf = fs.readFileSync(`public/data/chunks/${b!.i}_${b!.j}.bin`), rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).buildings.find((q) => q.id === h.building)!;
  const r = Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b!.j : b!.i) + 0.5) * 200), n = r.length / 2;
  const toRing = (x: number, z: number) => { let d = Infinity; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = r[2 * i], az = r[2 * i + 1], dx = r[2 * j] - ax, dz = r[2 * j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return d; };
  for (const f of Object.values(h.faces)) {
    for (const [x, z] of [f.a, f.b]) assert.ok(toRing(x, z) < 6, `${name}: a corner of its ${f.street} front is ${toRing(x, z).toFixed(1)} m off building ${h.building}`);
    const m = near(f.street, (f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2); assert.ok(m.d < 30, `${name}: its ${f.street} front is ${m.d.toFixed(0)} m from the street`);
  }
});

test("Penn Station's 7th Ave stair comes up beside 7th Avenue", () => {
  const cuts = (JSON.parse(fs.readFileSync('public/data/interiors/below.json', 'utf8')) as { cutouts: { interior: string; kind: string; poly: [number, number][] }[] }).cutouts.filter((c) => c.interior === 'interior.penn_station_concourse' && c.kind === 'subway_stair');
  assert.equal(cuts.length, 1);
  for (const [x, z] of cuts[0].poly) { const s = near('7th Avenue', x, z); assert.ok(s.d > 9 && s.d < 16 && x < s.x, `(${x}, ${z}) is ${s.d.toFixed(1)} m from 7th Avenue`); }
});

test('no locked decorative door stands in a hero room\'s entrance', () => {
  for (const b of idx.buildings) for (const u of b.units) if (u.kind === 'hero') for (const f of b.facadeDoors) if (f.style !== 'internal') {
    const x = u.ox + u.ux * u.door.t, z = u.oz + u.uz * u.door.t; assert.ok(Math.hypot(f.x - x, f.z - z) > (f.w + u.door.w) / 2, `${u.id}: a ${f.style} door on building ${b.id} covers its entrance`);
  }
});

// (the Madison Square slice buildings are drawn by exteriors' own kits, which cut their doors themselves)
test("every hero room's street door is cut through its building's wall", () => {
  setOpeningsIndex(idx.buildings);
  for (const b of idx.buildings) { const heroes = b.units.filter((u) => u.kind === 'hero' && !sliceUnit(u)); if (!heroes.length) continue;
    const buf = fs.readFileSync(`public/data/chunks/${b.i}_${b.j}.bin`), rec = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)).buildings.find((q) => q.id === b.id)!;
    const r = Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200), n = r.length / 2, cut = new Map<string, number>();
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const s of edgeOpenings(b.id, r[2 * i], r[2 * i + 1], r[2 * j], r[2 * j + 1])) if (s.kind === 'door') cut.set(s.unit, Math.max(cut.get(s.unit) ?? 0, s.s1 - s.s0)); }
    for (const u of heroes) assert.ok((cut.get(u.id) ?? 0) > u.door.w - 0.1 || STORY_BAY_UNITS.has(u.id), `${u.id}: the wall of building ${b.id} has no opening at its door (${(cut.get(u.id) ?? 0).toFixed(2)} m of ${u.door.w})`);
  }
});

test('every unit runs into its own building, not out into the street', async () => {
  const { decodeIndex } = await import('../src/interiors/indexFormat'), { readChunk } = await import('../src/shared/chunkFormat'), fsm = await import('node:fs'), D = new URL('../public/data/', import.meta.url).pathname;
  const idx = decodeIndex(JSON.parse(fsm.readFileSync(D + 'interiors/index.json', 'utf8')), () => undefined), rings = new Map<number, number[]>();
  for (const f of fsm.readdirSync(D + 'chunks')) { const m = f.match(/^(-?\d+)_(-?\d+)\.bin$/); if (!m) continue; const b = fsm.readFileSync(D + 'chunks/' + f); for (const q of readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) rings.set(q.id, Array.from(q.rings[0], (v, k) => v + ((k % 2 ? +m[2] : +m[1]) + 0.5) * 200)); }
  const inside = (r: number[], x: number, z: number) => { let c = false; const n = r.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) if ((r[2 * i + 1] > z) !== (r[2 * j + 1] > z) && x < ((r[2 * j] - r[2 * i]) * (z - r[2 * i + 1])) / (r[2 * j + 1] - r[2 * i + 1]) + r[2 * i]) c = !c; return c; };
  const out: string[] = []; for (const b of idx.buildings) { const r = rings.get(b.id); if (r) for (const u of b.units) { const at = (t: number) => inside(r, u.ox + u.ux * u.w / 2 + u.nx * t, u.oz + u.uz * u.w / 2 + u.nz * t); if (!at(0.6) && at(-0.6)) out.push(u.id); } }
  assert.deepEqual(out, []);
});
