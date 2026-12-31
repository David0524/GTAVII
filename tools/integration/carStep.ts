/**
 * Into a car, drive, out with F, on foot: with real key presses, as a player does it (a build was found where F got nobody out).
 * The player is put beside the parked car near him with the most room ahead; everything after that is the keyboard.
 * Returns what went wrong, [] when all of it worked. Counted in frames drawn, never in seconds: the rig draws a few a minute.
 */
import type { Page } from 'playwright';

export interface CarNear { x: number; z: number; yaw: number; id: number; room: number }
/** free length ahead of a parked car (it faces -z at yaw 0) up to the next car in its lane, at most 30 m */
export function roomAhead(c: { x: number; z: number; yaw: number }, others: readonly { x: number; z: number }[]): number {
  const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); let room = 30;
  for (const o of others) { const dx = o.x - c.x, dz = o.z - c.z, along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx); if (along > 0.5 && side < 1.8) room = Math.min(room, along - 5); }
  return room;
}
export function pickCar(p: { x: number; z: number }, cars: readonly { x: number; z: number; yaw: number; id: number; vclass: string }[]): CarNear | null {
  const near = cars.filter((c) => Math.hypot(c.x - p.x, c.z - p.z) < 80 && !/^(motorcycle|police_motorcycle|bicycle|bus|police)$/.test(c.vclass)).map((c) => ({ x: c.x, z: c.z, yaw: c.yaw, id: c.id, room: roomAhead(c, cars.filter((o) => o !== c)) }));
  return near.sort((a, b) => b.room - a.room)[0] ?? null;
}

export async function carStep(page: Page, say: (m: string) => void, shot: (n: string) => Promise<void>): Promise<string[]> {
  const st = () => page.evaluate(`(() => { const T = __T74, D = T.driving, o = D?.car, p = o ? o.v.object.position : T.player.pos; return { f: T.drawnFrames, in: !!D?.driving && !D.entering, hot: !!D?.hotwiring, speed: o ? +o.v.speed.toFixed(2) : 0, x: +p.x.toFixed(2), z: +p.z.toFixed(2), foot: T.player.active && !D?.leaving, enter: D?.lastEnter ?? '', screen: T.screen }; })()`) as Promise<{ f: number; in: boolean; hot: boolean; speed: number; x: number; z: number; foot: boolean; enter: string; screen: string }>;
  type S = Awaited<ReturnType<typeof st>>;
  // hold a key (or none) until it is so, at most `frames` drawn frames
  const until = async (ok: (s: S) => boolean, frames: number, key?: string) => { const f0 = (await st()).f, end = Date.now() + 600_000; if (key) await page.keyboard.down(key); try { for (;;) { const s = await st(); if (ok(s)) return s; if (s.f - f0 > frames || Date.now() > end) return null; await page.waitForTimeout(200); } } finally { if (key) await page.keyboard.up(key); } };
  const press = async (key: string) => { const f = (await st()).f; await page.keyboard.down(key); await until((s) => s.f > f + 1, 10); await page.keyboard.up(key); await until((s) => s.f > f + 4, 10); };
  const cars = await page.evaluate(`(() => { const T = __T74, taken = T.driving.takenParked; return { p: { x: T.player.pos.x, z: T.player.pos.z }, cars: T.driving.d.parked().filter((q) => !taken.has(q.id)).map((q) => ({ x: q.x, z: q.z, yaw: q.yaw, id: q.id, vclass: q.vclass })) }; })()`) as { p: { x: number; z: number }; cars: { x: number; z: number; yaw: number; id: number; vclass: string }[] };
  const c = pickCar(cars.p, cars.cars); if (!c) return [`car: none parked within 80 m of the player (${cars.cars.length} known)`];
  say(`car: ${c.id} at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}, ${c.room.toFixed(1)} m of room ahead`);
  await page.evaluate(`__T74.player.teleport(${c.x - Math.cos(c.yaw) * 1.9}, __T74.player.pos.y + 0.5, ${c.z + Math.sin(c.yaw) * 1.9}, 0)`);
  await until(() => false, 15); // the prompt is asked for five times a second
  for (let i = 0; i < 4 && !(await st()).in; i++) { await press('f'); await until((s) => s.in, 60); } // (doors that open take their time: no second F meanwhile)
  let s = await st(); if (!s.in) return [`car: F did not get the player in (${JSON.stringify(s)})`];
  for (let i = 0; i < 12 && s.hot; i++) { await press('f'); s = await st(); }
  if (s.hot) return ['car: the hot-wire never took in 12 tries']; if (!s.in) return ['car: he was out again before he drove'];
  const a = s, gone = (n: S) => Math.hypot(n.x - a.x, n.z - a.z);
  let far = await until((n) => gone(n) > 2, 240, 'w'); if (!far) far = await until((n) => gone(n) > 2, 240, 's');
  if (!far) return [`car: it did not drive 2 m (${JSON.stringify(await st())})`];
  await shot('drive'); const slow = await until((n) => n.speed < 1, 240, 'Space'); if (!slow) return [`car: it did not stop (${JSON.stringify(await st())})`];
  await press('f'); s = await until((n) => !n.in && n.foot, 120) ?? await st(); if (s.in || !s.foot) { await press('f'); const t = await st(); return [`car: F did not get the player out at ${s.speed} m/s (a second press: ${t.in ? 'still in' : 'out'})`]; }
  const b = s, walked = await until((n) => !n.in && Math.hypot(n.x - b.x, n.z - b.z) > 0.7, 120, 'w') ?? await until((n) => !n.in && Math.hypot(n.x - b.x, n.z - b.z) > 0.7, 120, 's');
  if (!walked) return [`car: out, but he cannot walk (${JSON.stringify(await st())})`];
  await shot('onfoot'); say(`car: in (${a.enter}), drove ${gone(far).toFixed(1)} m, out with F, on foot`);
  return [];
}
