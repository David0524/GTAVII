import test from 'node:test';
import assert from 'node:assert/strict';
import { createTalkCuts, faceSeen, talkShot, HOLD, OWN, type Talker } from '../src/engine/talkShot';

const open = () => null;
const A: Talker = { x: 0, y: 0, z: 0, head: 1.6 }, B: Talker = { x: 0, y: 0, z: 1.4, head: 1.6 };
/** a wall along x = `at`, on its far side */
const wall = (at: number) => (x: number, _y: number, _z: number, dx: number, _dy: number, _dz: number, len: number) => { const t = (at - x) / dx; return dx !== 0 && t >= 0 && t <= len ? t : null; };

test('two who talk: over the shoulder of who listens, from the same side of them', () => {
  const a = talkShot(open, A, B, 1)!, b = talkShot(open, B, A, -a.side as 1 | -1)!;
  assert.ok(a.over && b.over && a.hide.length === 0); assert.ok(Math.sign(a.eye.x) === Math.sign(b.eye.x), 'the lens has crossed the line between them');
  for (const [s, q] of [[A, a], [B, b]] as const) { const d = Math.hypot(q.eye.x - s.x, q.eye.z - s.z); assert.ok(d > 1.35 && d < 3.3, `${d} m from the face`); }
  assert.ok(faceSeen(open, A, a.eye, 0));
});
test('a wall on that side: the other side', () => { const first = talkShot(open, A, B, 1)!, sg = Math.sign(first.eye.x), q = talkShot(wall(sg * 0.35), A, B, 1)!; assert.ok(q); assert.equal(Math.sign(q.eye.x), -sg); });
test('who stands before the lens is left out if a passer-by, and shot round if of the scene', () => {
  const free = talkShot(open, A, B, 1)!, mid = { x: free.eye.x / 2, y: 0, z: free.eye.z / 2 };
  const everywhere = Array.from({ length: 24 }, (_, i) => ({ x: Math.sin(i / 24 * 6.283) * 0.9, y: 0, z: Math.cos(i / 24 * 6.283) * 0.9, id: i }));
  assert.ok(talkShot(open, A, B, 1, everywhere)!.hide.length > 0); assert.equal(talkShot(open, A, B, 1, everywhere.map((q) => ({ ...q, id: -1 - q.id }))), null);
  const own = talkShot(open, A, B, 1, [{ ...mid, id: -1 }])!; assert.ok(Math.hypot(own.eye.x - free.eye.x, own.eye.z - free.eye.z) > 0.1);
});
test('cuts: with the speaker, held for a while, given back when he looks round or it is over', () => {
  const c = createTalkCuts(), place = (w: string) => (w === 'a' ? A : w === 'b' ? B : null), go = (dt: number, looked: number, s: string | null, l: string | null) => c.update(dt, looked, s, l, place, open, () => []);
  const a = go(0.1, 9, 'a', 'b')!; assert.ok(a); assert.equal(go(0.1, 9, 'b', 'a'), a, 'cut away too soon'); const b = go(HOLD, 9, 'b', 'a')!; assert.notEqual(a, b); assert.equal(Math.sign(a.eye.x), Math.sign(b.eye.x));
  assert.equal(go(0.1, 0, 'b', 'a'), null); assert.equal(go(1, 1, 'b', 'a'), null); assert.ok(go(OWN, 4, 'b', 'a')); assert.equal(go(0.1, 9, null, null), null);
  assert.equal(go(0.1, 9, 'nobody', 'a'), null);
});
test('he has just walked up, his hand still on the camera: the shot comes all the same, and a new look takes it away', () => {
  const c = createTalkCuts(), place = (w: string) => (w === 'a' ? A : B); let looked = 0.05, on = 0;
  for (let i = 0; i < 40; i++) { looked += 0.05; if (c.update(0.05, looked, 'a', 'b', place, open, () => [])) on++; } assert.equal(on, 40);
});
test('one sits and one stands: never him alone with the other’s headless body beside him; and he turns his head on his chair', () => {
  const sits: Talker = { x: 0, y: 0, z: 0, head: 1.15, yaw: 1.4 }, stands: Talker = { x: 0.35, y: 0, z: 0.9, head: 1.6 };
  const q = talkShot(open, sits, stands, 1)!; assert.ok(q); const vx = -q.eye.x, vz = -q.eye.z, wx = stands.x - q.eye.x, wz = stands.z - q.eye.z, off = Math.abs(Math.atan2(wx * vz - wz * vx, wx * vx + wz * vz));
  assert.ok(q.over || off > 0.6 || (1.72 - q.eye.y) / Math.hypot(wx, wz) < 0.32, JSON.stringify(q)); assert.ok(talkShot(open, { ...sits, yaw: 2.6 }, stands, 1), 'turned away on his chair: his head comes round');
});
test('he stands over her chair at arm\'s length: seen past his shoulder from above it, her face clear of him', () => {
  const her: Talker = { x: 0, y: 0, z: 0, head: 1.12, yaw: 0 }, him: Talker = { x: 0.1, y: 0, z: 0.7, head: 1.6 }, q = talkShot(open, her, him, 1)!; assert.ok(q.over && q.eye.y > 1.6, JSON.stringify(q)); assert.ok(faceSeen(open, her, q.eye, 0));
  const t = ((him.x - q.eye.x) * -q.eye.x + (him.z - q.eye.z) * -q.eye.z) / (q.eye.x ** 2 + q.eye.z ** 2); assert.ok(Math.hypot(q.eye.x * (1 - t) - him.x, q.eye.z * (1 - t) - him.z) > 0.28, 'he is not before her');
});

test('a seated speaker is looked at over what stands on his desk, and over the next booth\'s back', () => {
  // the typewriter (1.05 m high) between the two, and booth backs (1.2 m) behind both
  const wall = (z0: number, z1: number, h: number): Ray => (x, y, z, dx, dy, dz, len) => { let best: number | null = null; for (let k = 0.02; k < len; k += 0.02) { const Z = z + dz * k, Y = y + dy * k, X = x + dx * k; if (Z > z0 && Z < z1 && Y < h && Math.abs(X) < 1) { best = k; break; } } return best; };
  const boxes = [wall(0.45, 0.8, 1.05), wall(1.75, 1.85, 1.2)], ray: Ray = (...a) => { const r = boxes.map((b) => b(...a)).filter((q): q is number => q !== null); return r.length ? Math.min(...r) : null; };
  for (const head of [1.15, 1.6]) { const s = talkShot(ray, { x: 0, y: 0, z: 0, head: 1.15, yaw: 0 }, { x: 0, y: 0, z: 1.4, head }, 1); assert.ok(s, `listener at ${head}`); assert.ok(s!.eye.y >= 1.5, `the lens at ${s!.eye.y.toFixed(2)} m`); }
});

test('who speaks with his back to a listener far off is shown from the front, not from her place behind him (M9: Lonnie and Teddy were two backs in the dark)', async () => {
  const { ahead, talkShot } = await import('../src/engine/talkShot');
  const lonnie = { x: 0, y: 0, z: 0, head: 1.6, yaw: 0 }, far = { x: 1, y: 0, z: -14, head: 1.6 };
  const l = ahead(lonnie, far)!; assert.ok(l.z > 1, 'before him'); const shot = talkShot(() => null, lonnie, l, 1)!; assert.ok(shot.eye.z > 0.5, 'the lens sees his face');
  assert.equal(ahead(lonnie, { ...far, z: -3 }), null, 'near: she is in the talk'); assert.ok(ahead(lonnie, { ...far, z: 14 })!.z > 1, 'he looks at her: before him all the same'); assert.equal(ahead({ ...lonnie, yaw: undefined }, far), null);
});

test('a call from a street telephone: the hood is before his face, so he is seen from the side', () => {
  // a box 0.9 m wide and 0.6 m deep at (0, 0); he stands south of it and looks into it
  const ray = (x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number) => { for (let t = 0; t <= max; t += 0.02) { const X = x + dx * t, Y = y + dy * t, Z = z + dz * t; if (Math.abs(X) < 0.45 && Math.abs(Z) < 0.3 && Y > 0.9 && Y < 2.2) return t; } return null; };
  const he = { x: 0, y: 0, z: 0.55, head: 1.6, yaw: Math.PI }, phone = { x: 0, y: 0, z: 0, head: 1.5 };
  const s = talkShot(ray, he, { ...phone, phone: true }, 1)!; assert.ok(s, 'no picture of him'); assert.ok(Math.abs(s.eye.x) > 1, 'from the side');
});

test('a truck rolls up before the lens while he speaks: he is shown from elsewhere, not the truck (M26, Prentiss)', () => {
  const s: Talker = { x: 0, y: 0, z: 0, head: 1.65 }, l: Talker = { x: 0, y: 0, z: 1.6, head: 1.65 }, c = createTalkCuts(); let truck: { x: number; z: number } | null = null;
  // a ray ends where it comes within 0.3 m of the truck's edge
  const ray = (x: number, _y: number, z: number, dx: number, _dy: number, dz: number, len: number) => { if (truck) for (let t = 0; t <= len; t += 0.05) if (Math.hypot(x + dx * t - truck.x, z + dz * t - truck.z) < 0.3) return t; return null; };
  const go = () => c.update(0.1, 9, 'a', 'b', (w) => (w === 'a' ? s : l), ray, () => []); const first = go()!; for (let i = 0; i < 20; i++) assert.equal(go(), first, 'nothing in the way: it stands');
  truck = { x: (first.eye.x + s.x) / 2, z: (first.eye.z + s.z) / 2 }; let next = first; for (let i = 0; i < 12; i++) next = go()!; assert.notEqual(next, first); const dx = s.x - next.eye.x, dz = s.z - next.eye.z, L = Math.hypot(dx, dz); assert.equal(ray(next.eye.x, 0, next.eye.z, dx / L, 0, dz / L, L - 0.35), null);
});

test('who listens sits down before the face of the one who speaks: she is shown from elsewhere (M7, Ma and Teddy)', async () => {
  const { inTheWay } = await import('../src/engine/talkShot'); const ma: Talker = { x: 0, y: 0, z: 0, head: 1.15, yaw: 0 }, c = createTalkCuts(); let he: Talker = { x: 0, y: 0, z: 6, head: 1.6 };
  const go = () => c.update(0.1, 9, 'ma', 'teddy', (w) => (w === 'ma' ? ma : he), open, () => []); const first = go()!; assert.equal(first.over, false, 'he is far off: her alone'); for (let i = 0; i < 20; i++) assert.equal(go(), first);
  he = { x: first.eye.x * 0.5, y: 0, z: first.eye.z * 0.5, head: 1.15 }; assert.ok(inTheWay(he, first.eye, ma, 0.3), 'his chair is in the line'); let next = first; for (let i = 0; i < 12; i++) next = go()!;
  assert.notEqual(next, first); assert.ok(next.over || !inTheWay(he, next.eye, ma, 0.3));
});

test('he turns round to who called him from afar: the lens goes round to his face once he stands (M9, Teddy in the ambush)', async () => {
  const { ahead, createTalkCuts } = await import('../src/engine/talkShot'); const c = createTalkCuts(), far = { x: 0, y: 0, z: -14, head: 1.6 }; let yaw = 0, cuts = 0, last: unknown = null; const he = { x: 0, y: 0, z: 0, head: 1.6 };
  for (let t = 0; t < 5; t += 0.1) { if (t > 0.3) yaw = Math.min(Math.PI, yaw + 0.25); const shot = c.update(0.1, 9, 'teddy', '@ahead', (w) => (w === '@ahead' ? ahead({ ...he, yaw }, far) : he), () => null, () => []); if (shot !== last) { cuts++; last = shot; } }
  assert.equal(cuts, 2); assert.ok(c.shot!.eye.z < -0.5, 'where he looks now');
});

test('she stands right at the chair of the one who speaks: in the picture with her head, or not in it (M23, Tina)', () => {
  const sit: Talker = { x: 0, y: 0, z: 0, head: 1.1, yaw: 0 };
  for (const d of [0.5, 0.7, 1, 1.5]) for (const side of [1, -1] as const) { const l: Talker = { x: 0, y: 0, z: d, head: 1.65 }, q = talkShot(open, sit, l, side)!; assert.ok(q, `${d}`);
    const W = Math.hypot(l.x - q.eye.x, l.z - q.eye.z), S = Math.hypot(q.at.x - q.eye.x, q.at.z - q.eye.z), up = Math.atan2(1.75 - q.eye.y, W) - Math.atan2(q.at.y - q.eye.y, S), off = Math.abs(Math.atan2(Math.sin(Math.atan2(l.x - q.eye.x, l.z - q.eye.z) - Math.atan2(q.at.x - q.eye.x, q.at.z - q.eye.z)), Math.cos(Math.atan2(l.x - q.eye.x, l.z - q.eye.z) - Math.atan2(q.at.x - q.eye.x, q.at.z - q.eye.z))));
    assert.ok(up < q.fov * Math.PI / 360 + 0.03 || off > 0.6, `${d} m, side ${side}: her head is ${(up * 57.3).toFixed(0)} deg over the middle, ${(off * 57.3).toFixed(0)} aside`); }
});

test('he has not turned to the other yet: a moment is waited for him; if he stays as he is, he is taken from where he looks (M21, Nick; M19, Prentiss)', () => {
  const l: Talker = { x: 0, y: 0, z: 1.6, head: 1.6 }, run = (now: (t: number) => number) => { const c = createTalkCuts(); let first = -1; for (let t = 0; t < 4; t += 0.1) { const q = c.update(0.1, 9, 'a', 'b', (w) => (w === 'a' ? { x: 0, y: 0, z: 0, head: 1.6, now: now(t) } : l), open, () => []); if (q && first < 0) first = t; } return { first, eye: c.shot!.eye }; };
  const turns = run((t) => Math.max(0, Math.PI - t * 5)); assert.ok(turns.first > 0.2 && turns.first < 0.8, `${turns.first}`); assert.ok(turns.eye.z > 0.5);
  const stays = run(() => Math.PI); assert.ok(stays.first < 1.1); assert.ok(stays.eye.z < -0.5, 'before his face'); assert.equal(run(() => 0).first, 0, 'he looks at him: at once');
  const leaves = run((t) => (t < 1 ? 0 : Math.PI)); assert.ok(leaves.eye.z < -0.5, 'he turned away while he spoke: round with him');
});
test('whom he speaks to steps before his face: another picture (M22, Rita behind Delphine)', () => {
  const s: Talker = { x: 0, y: 0, z: 0, head: 1.6, now: 0 }, l: Talker = { x: 0, y: 0, z: 1.5, head: 1.6 }, c = createTalkCuts(), go = () => c.update(0.1, 9, 'a', 'b', (w) => (w === 'a' ? s : l), open, () => []); const a = go()!; for (let i = 0; i < 15; i++) assert.equal(go(), a);
  l.x = a.eye.x * 0.6; l.z = a.eye.z * 0.6; for (let i = 0; i < 12; i++) go(); const b = c.shot!; assert.notEqual(b, a); const L = Math.hypot(b.eye.x, b.eye.z), t = (l.x * b.eye.x + l.z * b.eye.z) / L; assert.ok(t < 0 || Math.abs(l.x * b.eye.z - l.z * b.eye.x) / L > 0.15 || t > L);
});
test('nobody of the scene right before the lens, and no post before his shoulder when there is another place (M19, M22)', () => {
  const s: Talker = { x: 0, y: 0, z: 0, head: 1.6 }, l: Talker = { x: 0, y: 0, z: 1.5, head: 1.6 }, a = talkShot(open, s, l, 1)!, b = talkShot(open, s, l, 1, [{ x: a.eye.x + 0.3, y: 0, z: a.eye.z + 0.3, id: -1, head: 1.6 }])!; assert.ok(Math.hypot(b.eye.x - a.eye.x - 0.3, b.eye.z - a.eye.z - 0.3) >= 0.55);
  const D = Math.hypot(a.eye.x, a.eye.z), px = a.eye.x * 0.5 - (a.eye.z / D) * 0.13, pz = a.eye.z * 0.5 + (a.eye.x / D) * 0.13, post = (x: number, _y: number, z: number, dx: number, _dy: number, dz: number, len: number) => { for (let t = 0; t <= len; t += 0.01) if (Math.hypot(x + dx * t - px, z + dz * t - pz) < 0.06) return t; return null; };
  const c = talkShot(post, s, l, 1)!; assert.ok(Math.hypot(c.eye.x - a.eye.x, c.eye.z - a.eye.z) > 0.1, 'moved aside');
});

test('a lamp post beside the lens does not take a third of the picture when there is another place (M26, Mrs. Pruitt)', () => {
  const s = { x: 0, y: 0, z: 0, head: 1.6 }, l = { x: 0, y: 0, z: 1.8, head: 1.6 }, free = talkShot(() => null, s, l, 1)!;
  const y = Math.atan2(-free.eye.x, -free.eye.z) + 0.22, px = free.eye.x + Math.sin(y) * 0.7, pz = free.eye.z + Math.cos(y) * 0.7, R = 0.12;
  const ray: Ray = (x, _y, z, dx, _dy, dz, m) => { for (let t = 0; t <= m; t += 0.02) if (Math.hypot(x + dx * t - px, z + dz * t - pz) < R) return t; return null; };
  const shot = talkShot(ray, s, l, 1)!; assert.ok(shot); assert.ok(Math.hypot(shot.eye.x - free.eye.x, shot.eye.z - free.eye.z) > 0.1, 'it stands elsewhere');
});

test('she talks to herself at a locker: her face from beside it, not her back (M27)', async () => {
  const { before } = await import('../src/engine/talkShot');
  // lockers from z 0.45 on; she looks into them
  const ray: Ray = (_x, y, z, _dx, dy, dz, m) => { for (let t = 0; t <= m; t += 0.02) if (z + dz * t > 0.45 && y + dy * t < 2) return t; return null; };
  const she = { x: 0, y: 0, z: 0, head: 1.6, yaw: 0 }, shot = talkShot(ray, she, before(she)!, 1)!; assert.ok(shot, 'no picture of her');
  assert.ok(Math.abs(Math.atan2(shot.eye.x, shot.eye.z)) < 1.96 && Math.hypot(shot.eye.x, shot.eye.z) < 2.6); assert.equal(before({ x: 0, y: 0, z: 0, head: 1.6 }), null);
});

test('bars right before him: from the side rather than from behind (M26, Teddy at the night desk)', () => {
  // a cage from z 0.45 on, wide and high; the clerk behind it
  const ray: Ray = (_x, _y, z, _dx, _dy, dz, m) => { for (let t = 0; t <= m; t += 0.02) if (z + dz * t > 0.45 && z + dz * t < 0.55) return t; return null; };
  const shot = talkShot(ray, { x: 0, y: 0, z: 0, head: 1.6 }, { x: 0, y: 0, z: 1.6, head: 1.6 }, 1)!; assert.ok(shot, 'no picture of him'); assert.ok(shot.eye.z < 0.45 && Math.abs(shot.eye.x) > 1.2);
});

test('behind a desk, spoken to by somebody who stands before it: from the side of the desk, not over the typewriter (M25, Kearney)', () => {
  // the desk top, 0.8 m high, from 0.3 to 1.0 m before him
  const ray: Ray = (_x, y, z, _dx, dy, dz, m) => { for (let t = 0; t <= m; t += 0.02) { const Y = y + dy * t, Z = z + dz * t; if (Z > 0.3 && Z < 1 && Y < 0.8 && Y > 0.74) return t; } return null; };
  const s = { x: 0, y: 0, z: 0, head: 1.2, yaw: 0 }, shot = talkShot(ray, s, { x: 0, y: 0, z: 1.7, head: 1.6 }, 1)!; assert.ok(shot); assert.equal(shot.over, false); assert.ok(Math.abs(Math.atan2(shot.eye.x, shot.eye.z)) > 0.9);
  assert.equal(talkShot(ray, { ...s, y: 0.35, head: 1.2 }, { x: 0, y: 0, z: 1.7, head: 1.6 }, 1)!.over, false, 'his chair stands on a platform, as the desk sergeant\'s does');
  assert.equal(talkShot(() => null, s, { x: 0, y: 0, z: 1.7, head: 1.6 }, 1)!.over, true, 'no desk: over the shoulder as ever');
});

test('she sits and does not turn her head to who stands behind her: round to her face (M1, Mrs. Pruitt)', () => {
  const l: Talker = { x: 0, y: 0, z: -0.9, head: 1.65 }, c = createTalkCuts(); for (let i = 0; i < 30; i++) c.update(0.1, 9, 'a', 'b', (w) => (w === 'a' ? { x: 0, y: 0, z: 0, head: 1.12, yaw: 0, now: 0 } : l), open, () => []);
  const e = c.shot!.eye; assert.ok(Math.abs(Math.atan2(e.x, e.z)) < 1.3, `${e.x.toFixed(2)}, ${e.z.toFixed(2)}`);
});

test("two heads together at one corner of a table: hers is shown from where her chair faces (M7, Gloria's goodbye)", () => {
  const free = () => null, g = { x: 0, y: 0, z: 0, head: 1.2, yaw: Math.PI }, m = { x: -0.48, y: 0, z: -0.37, head: 1.2, yaw: Math.PI / 2 }; // 0.6 m apart; the wall is 1.65 m before her
  const at = (p: number, d: number, w: number, len: number) => { const t = (w - p) / d; return t >= 0 && t <= len ? t : null; }; // and another 1.1 m to her side
  const wall = (x: number, _y: number, z: number, dx: number, _dy: number, dz: number, len: number) => (dz < 0 ? at(z, dz, -1.65, len) : null) ?? (dx < 0 ? at(x, dx, -1.1, len) : null);
  assert.ok(talkShot(free, g, m, 1)); const s = talkShot(wall, g, m, 1)!; assert.ok(s, 'there is one'); assert.ok(s.eye.z < -1 && Math.abs(s.eye.x) < 0.6, `${s.eye.x}, ${s.eye.z}`);
});

test('two men a step apart in a corridor 1.6 m wide: the one who speaks is seen past the other\'s shoulder, not hidden by his back (M2, Mr. Hollis)', () => {
  const walls: Ray = (x, _y, _z, dx, _dy, _dz, len) => { const t = dx > 0 ? (0.8 - x) / dx : dx < 0 ? (-0.8 - x) / dx : 1e9; return t < len ? Math.max(0, t) : null; };
  for (const D of [0.6, 0.7, 0.9, 1.3]) { const s: Talker = { x: 0, y: 0, z: 0, head: 1.65 }, l: Talker = { x: 0, y: 0, z: D, head: 1.6 }, q = talkShot(walls, s, l, 1); assert.ok(q, `${D} m`); const t = (l.x * q!.eye.x + l.z * q!.eye.z) / (q!.eye.x ** 2 + q!.eye.z ** 2); assert.ok(Math.hypot(q!.eye.x * t - l.x, q!.eye.z * t - l.z) >= 0.16, `${D} m`); }
});
/** walls that come and go */
const gate = (f: () => ((x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number) => number | null) | null) => (...a: [number, number, number, number, number, number, number]) => f()?.(...a) ?? null;
test('no picture for a line: the face of who listens stays, and the next line has the picture that was right before (M14, Yiannis in the vault)', () => {
  const c = createTalkCuts(), place = (w: string) => (w === 'a' ? A : B), go = (s: string, l: string) => c.update(1, 9, s, l, place, open, () => crowd); let crowd: { x: number; y: number; z: number; id: number }[] = [];
  const a = go('a', 'b')!; assert.ok(a);
  // the scene's own people all round b: no picture of him, and none of a that is looked for anew
  crowd = Array.from({ length: 24 }, (_, i) => ({ x: Math.sin(i / 24 * 6.283) * 0.9, y: 0, z: 1.4 + Math.cos(i / 24 * 6.283) * 0.9, id: -1 - i })); assert.equal(talkShot(open, B, A, 1, crowd), null);
  assert.equal(go('b', 'a'), a, 'the camera went back to the player'); for (let i = 0; i < 4; i++) assert.equal(go('b', 'a'), a);
  crowd = Array.from({ length: 48 }, (_, i) => ({ x: Math.sin(i / 24 * 6.283) * 0.9, y: 0, z: (i < 24 ? 0 : 1.4) + Math.cos(i / 24 * 6.283) * 0.9, id: -1 - i })); assert.equal(talkShot(open, A, B, 1, crowd), null);
  assert.equal(go('a', 'b'), a, 'the picture that was right is not taken again');
});
test('a door leaf swings across the picture beside her face: she is shown from elsewhere (M1, Mrs. Pruitt)', () => {
  let shut = false; const c = createTalkCuts(), place = (w: string) => (w === 'a' ? A : B); let first: { x: number; z: number } | null = null;
  // a leaf 0.6 m before the lens, from beside her face on outwards
  const leaf = (x: number, _y: number, z: number, dx: number, dy: number, dz: number, len: number) => { if (!first || Math.abs(dy) > 0.5) return null; const L = Math.hypot(first.x, first.z), nx = -first.x / L, nz = -first.z / L, d = dx * nx + dz * nz; if (Math.abs(d) < 1e-6) return null; const px = first.x + nx * 0.6, pz = first.z + nz * 0.6, t = ((px - x) * nx + (pz - z) * nz) / d; if (t < 0 || t > len) return null; const o = (x + dx * t - px) * -nz + (z + dz * t - pz) * nx; return o > 0.06 && o < 0.8 ? t : null; };
  const ray = gate(() => (shut ? leaf : null)), go = () => c.update(0.3, 9, 'a', 'b', place, ray, () => []); const a = go()!; first = { ...a.eye }; go(); assert.equal(c.shot, a); shut = true;
  let b = a; for (let i = 0; i < 6; i++) b = go() ?? b; assert.notEqual(b, a, 'the leaf stays in the picture');
});
test('she moves a little and her long hair is before half of his face: another picture (M22, Nora before Nick)', () => {
  let b = { ...B }; const c = createTalkCuts(), place = (w: string) => (w === 'a' ? A : b), go = () => c.update(0.3, 9, 'a', 'b', place, open, () => []), a = go()!; assert.ok(a.over);
  const L = Math.hypot(a.eye.x, a.eye.z), t = B.z * a.eye.z / L; b = { ...B, x: a.eye.x / L * t + (B.x - a.eye.x / L * t) * 0.6, z: a.eye.z / L * t + (B.z - a.eye.z / L * t) * 0.6 };
  let q = a; for (let i = 0; i < 6; i++) q = go() ?? q; const d = Math.abs(b.x * q.eye.z - b.z * q.eye.x) / Math.hypot(q.eye.x, q.eye.z); assert.ok(!q.over || d > 0.21, `${d.toFixed(2)} m beside the line`);
});
