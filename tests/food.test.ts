import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from 'three/webgpu'; import { RoomFood } from '../src/food/RoomFood';
import { mergeDishes, readDish } from '../src/food/dish'; import { shapeLight, sideLight } from '../src/food/light'; import { FOOD_BUDGET, FOOD_PLACES, ROOM_BUDGET } from '../src/food/places'; import { BUDGET, STEPS_HIGH, chooseSteps, reachOf } from '../src/food/FoodSet';
import { CART_FOOD, underUmbrella } from '../src/food/CartFood';
const load = (n: string) => { const b = fs.readFileSync(`public/food/${n}.bin`); return readDish(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };
const names = [...new Set(Object.values(FOOD_PLACES).flat().map((p) => p.dish))];

test('every dish that stands in a room is baked, sits on its table and gets lighter with distance', () => {
  assert.ok(names.length);
  // Hanyang's table is six dishes in one file: 20,000 / 4,500 / 1,100
  for (const n of names) {
    const d = load(n); assert.equal(d.steps.length, 3, n); assert.ok(d.sheet === '*' || fs.existsSync(`public/food/${d.sheet}.webp`) && fs.existsSync(`public/food/${d.sheet}_low.webp`));
    assert.ok(d.min[1] > -0.002 && d.min[1] < 0.004, `${n} floats or sinks: ${d.min[1]}`);
    d.steps.forEach((s, i) => { assert.ok(s.index.length / 3 <= (n.startsWith('hanyang') ? [20000, 4500, 1100] : [14000, 1850, 340])[i], `${n} step ${i}: ${s.index.length / 3}`); assert.ok(Math.max(...s.index) < s.n); });
  }
});
test('every baked dish keeps to its size, on a table or not', () => {
  for (const f of fs.readdirSync('public/food').filter((q) => q.endsWith('.bin'))) { const n = f.slice(0, -4), d = load(n); assert.equal(d.name, n); assert.ok(d.sheet === '*' || fs.existsSync(`public/food/${d.sheet}.webp`), n); d.steps.forEach((q, i) => assert.ok(q.index.length / 3 <= (n.startsWith('hanyang') ? [20000, 4500, 1100] : [14000, 1850, 340])[i], `${n} step ${i}`)); }
});
test('a scene can put a plate down before its room exists, change its stage, and clear it', () => {
  const warn = console.warn; console.warn = () => undefined; const parent = new THREE.Group(), f = new RoomFood(parent, () => false, () => ({ fillUp: [], fillDown: [], key: [], dir: [0, 1, 0] })), eye = new THREE.Vector3(1, 1.5, 1), at = { x: 1, y: 0.75, z: 1, yaw: 0 };
  f.place('interior.none', 'm9', [{ dish: 'pie', ...at }]); assert.equal(f.stats.length, 0); f.shown('interior.none', { ox: 0, oy: 0, oz: 0, ux: 1, uz: 0, nx: 0, nz: 1 }); assert.deepEqual(f.stats.map((s) => s.name), ['m9']);
  f.update(0.016, eye); assert.equal(parent.children.length, 1); f.place('interior.none', 'm9', [{ dish: 'pie_end', ...at }]); f.update(0.016, eye); assert.equal(parent.children.length, 2, 'the old plate waits for the new one'); f.update(6, eye); assert.equal(parent.children.length, 1);
  const ma = 'interior.carmen_apartment', fr = { ox: 0, oy: 0, oz: 0, ux: 1, uz: 0, nx: 0, nz: 1 }; f.shown(ma, fr); const own = f.stats.length; f.place(ma, '#table', [{ dish: 'pernil', ...at }]); assert.equal(f.stats.length, own, 'the dinner takes the place of the clean plates'); f.place(ma, '#table', null); assert.equal(f.stats.length, own, 'and they come back'); f.hidden(ma);
  f.place('interior.none', 'm9', null); assert.equal(f.stats.length, 0); f.hidden('interior.none'); assert.equal(parent.children.length, 0); setTimeout(() => { console.warn = warn; }, 50);
});
test('one picture sheet per place', () => {
  for (const [room, list] of Object.entries(FOOD_PLACES)) {
    const d = list.map((p) => load(p.dish)), sheets = new Set(d.map((q) => q.sheet).filter((s) => s !== '*')); assert.equal(sheets.size, 1, room);
  }
});
test('a turned dish keeps its shape and its shadows turn with it', () => {
  const d = load(names[0]), a = mergeDishes([{ d, p: { dish: '', x: 0, y: 0, z: 0, yaw: 0 }, step: 2 }]), b = mergeDishes([{ d, p: { dish: '', x: 0, y: 0, z: 0, yaw: Math.PI / 2 }, step: 2 }]);
  for (let i = 0; i < 40; i++) {
    assert.ok(Math.abs(b.pos[i * 3] - a.pos[i * 3 + 2]) < 1e-5 && Math.abs(b.pos[i * 3 + 2] + a.pos[i * 3]) < 1e-5);
    assert.equal(b.b[i * 4], a.b[i * 4 + 1], 'what the room has at +x is what the dish has at +z'); assert.equal(b.b[i * 4 + 3], a.b[i * 4]);
  }
});
test('near dishes are drawn in full while the budget lasts, the nearest first; none beyond the last band', () => {
  const T = [12000, 1500, 200], small = [2000, 500, 300]; assert.deepEqual(chooseSteps([0.9, 0.5, 3, 9, 40, 1.0], [-1, -1, -1, -1, -1, -1], STEPS_HIGH, [T, T, T, T, T, small]), [1, 0, 1, 2, -1, 0]);
  for (const [key, list] of Object.entries(FOOD_PLACES)) for (let k = 0; k < 40; k++) { const t = list.map((p) => load(p.dish).steps.map((s) => s.index.length / 3)), s = chooseSteps(list.map((_, i) => ((i * 7 + k * 3) % 11) / 4), list.map(() => -1), STEPS_HIGH, t, FOOD_BUDGET[key]); assert.ok(s.reduce((n, q, i) => n + (q < 0 ? 0 : t[i][q]), 0) <= (FOOD_BUDGET[key] ?? BUDGET), key); }
});
test('measured light passes unchanged; a room without a direction gets lamps from above', () => {
  const m = { fillUp: [0.3, 0.3, 0.3], fillDown: [0.2, 0.2, 0.2], key: [0.5, 0.5, 0.5], dir: [1, 0, 0] }; assert.equal(shapeLight(m), m); const q = shapeLight({ ...m, key: [0, 0, 0] }); assert.ok(q.dir[1] > 0.7 && q.key[0] > 0.1);
});

test('whoever sits down in front of a plate sees that plate in full', () => {
  for (const [room, list] of Object.entries(FOOD_PLACES)) list.forEach((p, i) => {
    const d = list.map((q) => load(q.dish)), t = d.map((q) => q.steps.map((s) => s.index.length / 3)); if (t[i][0] < 6000 || /^(case|steam)_/.test(p.dish)) return;   // cups, forks and scraps may give way; nobody sits before a tray in the glass case
    const x = p.x + Math.sin(p.yaw) * 0.56, z = p.z + Math.cos(p.yaw) * 0.56, y = p.y + 0.33, s = chooseSteps(list.map((q, k) => reachOf(q, d[k], x, y, z)), list.map(() => -1), STEPS_HIGH, t, FOOD_BUDGET[room] ?? ROOM_BUDGET[room.split('#')[0]]);
    assert.equal(s[i], 0, `${room} ${p.dish}: ${s.join(' ')}`);
  });
});

test('a street cart: one picture sheet, everything on its top and inside its case, light through the umbrella worked out', () => {
  const top: Record<string, [number, number]> = { cart_hot_dog: [0.4, 0.75], cart_pretzel: [0.325, 0.6], cart_coffee: [0.4, 0.7] };
  for (const [cart, list] of Object.entries(CART_FOOD)) {
    const d = list.map((p) => load(p.dish)); assert.equal(new Set(d.map((q) => q.sheet).filter((s) => s !== '*')).size, 1, cart); assert.ok(list.length <= 64);
    // a piece of paper may hang a little over its own footprint; nothing may stand in the air beside the cart
    list.forEach((p, i) => { const r = Math.min(d[i].max[0] - d[i].min[0], d[i].max[2] - d[i].min[2]) / 2; assert.ok(Math.abs(p.x) + r * 0.8 <= top[cart][0] && Math.abs(p.z) + r * 0.8 <= top[cart][1], `${cart} ${p.dish} ${p.x} ${p.z}`); });
    const t = d.map((q) => q.steps.map((s) => s.index.length / 3)), s = chooseSteps(list.map((_, i) => 0.5 + i * 0.05), list.map(() => -1), STEPS_HIGH, t); assert.ok(s.reduce((n, q, i) => n + (q < 0 ? 0 : t[i][q]), 0) <= BUDGET, cart);
  }
  const u = { x: -0.32, z: 0, top: 2.3, r: 1.05 }; assert.ok(underUmbrella({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }, u)); assert.ok(!underUmbrella({ x: 0.3, y: 1, z: 0 }, { x: 0.9, y: 0.43, z: 0 }, u)); assert.ok(!underUmbrella({ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }, null));
});

test('light from behind the eater is swung to his side and keeps its strength on the table; light from the side or beyond is left alone', () => {
  const m = { fillUp: [0.6, 0.5, 0.4], fillDown: [0.3, 0.3, 0.2], key: [1, 0.9, 0.8], dir: [0.568, 0.74, -0.361] }, q = sideLight(m, [1, 0]);
  assert.ok(Math.abs(Math.hypot(...q.dir) - 1) < 1e-6 && q.dir[2] < -0.5 && Math.abs(q.dir[0]) < 0.25, 'to the side it was nearer to'); assert.ok(Math.abs(q.key[0] * q.dir[1] / (m.key[0] * m.dir[1]) - 1) < 0.01);
  assert.equal(sideLight(m, [-1, 0]), m); assert.equal(sideLight(m, [0, 0]), m, 'people all round, or a piece in a hand');
});
test('a piece on a slab leans back: its far side rises, its top turns toward the customer', () => {
  const d = load('market_cuts'), flat = mergeDishes([{ d, p: { dish: '', x: 0, y: 0, z: 0, yaw: 0 }, step: 2 }]), t = 0.4, lean = mergeDishes([{ d, p: { dish: '', x: 0, y: 0, z: 0, yaw: 0, tilt: t }, step: 2 }]);
  for (let i = 0; i < flat.pos.length / 3; i++) { const y = flat.pos[i * 3 + 1], z = flat.pos[i * 3 + 2]; assert.ok(Math.abs(lean.pos[i * 3 + 1] - (y * Math.cos(t) - z * Math.sin(t))) < 1e-5); if (flat.nrm[i * 4 + 1] > 120) assert.ok(lean.nrm[i * 4 + 2] > 30); }
});

test('a dish on a table under a pulled-down lamp gets the light of the table top, not only that of the coarse light points', async () => {
  const { Tops } = await import('../src/food/tops'), { personLight, lightInVolume, softLimit } = await import('../src/interiors/runtime/peopleLight');
  const P: number[] = [], N: number[] = [], L: number[] = [], pat: number[] = []; for (let i = 0; i <= 10; i++) for (let k = 0; k <= 10; k++) { P.push(1.5 + i * 0.1, 0.75, 1.5 + k * 0.1); N.push(0, 1, 0); L.push(2.6, 2.3, 1.9, 0); pat.push(0, 0, 0, 0); }
  const n = 27, data = new Float32Array(n * 4); for (let i = 0; i < n; i++) data.set([0.1, 0.09, 0.08, 0], i * 4);
  const cell = { id: 0, name: 'x', box: [0, 0, 0, 4, 3, 4], opaque: { position: Float32Array.from(P), normal: Float32Array.from(N), light: Float32Array.from(L), pat: Float32Array.from(pat) }, irradiance: { origin: [0, 0, 0], cell: 2, dims: [3, 3, 3], data } } as never;
  const look = { lampPower: 1, lampTint: { r: 1, g: 1, b: 1 }, window: { r: 0, g: 0, b: 0 }, ambient: 0.01 }, tops = new Tops([cell]), at = (x: number, y: number, z: number) => tops.lift(x, y + 0.12, z, look, softLimit(lightInVolume((cell as { irradiance: never }).irradiance, x, y + 0.12, z, look, personLight())));
  const l = at(2, 0.75, 2), up = l.fillUp[0] + l.key[0] * Math.max(0, l.dir[1]); assert.ok(up > 1 && up < 1.5, `as bright as the cloth, softly limited: ${up}`); assert.ok(l.dir[1] > 0.6 && Math.abs(Math.hypot(...l.dir) - 1) < 1e-6);
  const far = at(0.3, 0.75, 0.3); assert.ok(far.fillUp[0] < 0.2, 'away from the table nothing changes');
});

test('the food of the story: every dish of a scene is baked, shares its sheet and lies apart from its neighbors', async () => {
  const { FOOD_SCENES, STREET_BITES, serve, clear } = await import('../src/food/scenes');
  for (const [m, S] of Object.entries(FOOD_SCENES)) for (const [k, s] of Object.entries(S)) {
    const d = s.places.map((p) => ({ p, d: load(p.dish) })), sheets = new Set(d.map((q) => q.d.sheet).filter((q) => q !== '*')); assert.ok(sheets.size <= 1, `${m}.${k}: ${[...sheets]}`);
    const plates = d.filter((q) => !['setting', 'ma_sides'].includes(q.p.dish)); for (const a of plates) for (const b of plates) if (a !== b) { const gap = Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z) - Math.min(a.d.max[0], a.d.max[2]) - Math.min(b.d.max[0], b.d.max[2]); assert.ok(gap > 0, `${m}.${k}: ${a.p.dish} and ${b.p.dish} ${gap}`); }
  }
  for (const n of Object.values(STREET_BITES).flat()) assert.ok(load(n).steps.length === 3, n); for (const n of ['fork_held', 'pie_bite', 'cup_held']) load(n);
  const calls: unknown[][] = [], f = { place: (...a: unknown[]) => { calls.push(a); } }; serve(f as never, FOOD_SCENES.m12.half); clear(f as never, FOOD_SCENES.m12.half); assert.equal(calls[0][1], '#end'); assert.equal(calls[1][2], null);
});

test('guests: a plate before everybody who sits, turned to them, on the table, one sheet a room; a seat left empty is cleared', async () => {
  const { GuestFood, MENUS, orderFor, menuOf, setPlace, LEFT_S } = await import('../src/food/GuestFood');
  for (const [k, l] of Object.entries(MENUS)) for (const m of l) { const s = new Set(m.dishes.flat().map((d) => load(d).sheet)); assert.equal(s.size, 1, k); for (const c of m.cup ?? []) assert.equal(load(c).sheet, '*', c); }
  assert.equal(menuOf('b1896s6', 'coffee_shop'), 'coffee'); assert.equal(menuOf('x', 'pawn'), null); for (let i = 0; i < 60; i++) { const c = orderFor('coffee', `s${i}`, 1, i % 24); assert.ok(c.plate || c.cup); }
  const placed: { id: string; name: string; l: { dish: string; x: number; y: number; z: number; yaw: number }[] | null }[] = [], A = 0.7, fr = { ox: 100, oy: 5, oz: -40, ux: Math.cos(A), uz: Math.sin(A), nx: -Math.sin(A), nz: Math.cos(A) }, room = new THREE.Matrix4().set(fr.ux, 0, fr.nx, fr.ox, 0, 1, 0, fr.oy, fr.uz, 0, fr.nz, fr.oz, 0, 0, 0, 1);
  const w = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(room), at = w(2, 0, 3), dir = new THREE.Vector3(-1, 0, 0).transformDirection(room), seat = { id: 'a', role: 'g', x: at.x, y: at.y, z: at.z, yaw: Math.atan2(dir.x, dir.z), pose: 'sit', sitting: { table: at.y + 1, plate: [0.4, 0] as [number, number], cup: [0.55, 0.24] as [number, number] } };
  let sitting = [{ x: at.x, y: at.y, z: at.z }]; const food = { toRoom: (_: string, x: number, z: number) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(room.clone().invert()); return [v.x, v.z]; }, place: (id: string, name: string, l: never) => placed.push({ id, name, l }) };
  const g = new GuestFood(food as never, { sitters: () => sitting, hour: () => 12 }); g.shown('b1s1', 'coffee_shop', [seat, { ...seat, id: 'b', x: seat.x + 3 }], fr); g.update(1.1, at); const l = placed.at(-1)!.l!; assert.ok(l.length >= 1 && l.length <= 2);
  const P = setPlace(seat, { plate: ['eggs', 'eggs', 'eggs'], cup: ['coffee', 'coffee', 'coffee'], stage: 0 }, 0, (x, z) => food.toRoom('', x, z) as [number, number], Math.atan2(fr.uz, fr.ux), fr.oy); assert.ok(Math.abs(P[0].x - 1.6) < 1e-6 && Math.abs(P[0].z - 3) < 1e-6 && Math.abs(P[0].y - 1) < 1e-6, JSON.stringify(P[0]));
  assert.ok(Math.sin(P[0].yaw) > 0.9, 'the eater at +x of the plate, as at Mercy’s'); assert.ok(Math.abs(P[1].x - 1.45) < 1e-6 && Math.abs(P[1].z - 2.76) < 1e-6, 'the cup to his right'); for (const q of l) assert.ok(Math.abs(q.y - 1) < 1e-6);
  sitting = []; g.update(1.1, at); assert.ok(placed.at(-1)!.l); for (let t = 0; t < LEFT_S + 3; t += 1.1) g.update(1.1, at); assert.equal(placed.at(-1)!.l, null);
});
