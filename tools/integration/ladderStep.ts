/**
 * Up a ladder and off it again, with real key presses (12-31: a merge had lost the step that climbs; the player took hold and hung there for good).
 * The player is put at the foot of the nearest ladder the game knows (a fire escape's, or one in a room); the rest is the keyboard: E takes hold, W climbs, S comes down.
 */
import type { Page } from 'playwright';

export async function ladderStep(page: Page, say: (m: string) => void, shot: (n: string) => Promise<void>): Promise<string[]> {
  type S = { f: number; on: boolean; y: number; x: number; z: number; state: unknown; screen: string };
  const st = () => page.evaluate(`(() => { const T = __T74, p = T.player.pos; return { f: T.drawnFrames, on: T.ladders.climbing, y: p.y, x: p.x, z: p.z, state: T.ladders.state, screen: T.screen }; })()`) as Promise<S>;
  const until = async (ok: (s: S) => boolean, frames: number, key?: string) => { const f0 = (await st()).f, end = Date.now() + 600_000; if (key) await page.keyboard.down(key); try { for (;;) { const s = await st(); if (ok(s)) return s; if (s.f - f0 > frames || Date.now() > end) return null; await page.waitForTimeout(200); } } finally { if (key) await page.keyboard.up(key); } };
  const m = await page.evaluate(`(() => { const T = __T74, L = T.ladders, p = T.player.pos, all = [];
    L.near(); for (const m of L.d.marks()) { const e = L.endsOf.get(m); if (e && !((m.flags ?? 0) & 1) && m.b[1] - m.a[1] > 2) all.push({ kind: m.kind, name: m.name ?? '', foot: e.foot, top: m.b[1], d: Math.hypot(e.foot.x - p.x, e.foot.z - p.z), gap: Math.abs(e.foot.y - p.y) }); }
    const rank = (a) => (a.kind === 'ladder' ? 0 : a.kind === 'drop_ladder' ? 1 : 2) + (a.gap > 1.5 ? 3 : 0); all.sort((a, b) => rank(a) - rank(b) || a.d - b.d); return { n: all.length, one: all[0] ?? null }; })()`) as { n: number; one: { kind: string; name: string; foot: { x: number; y: number; z: number }; top: number; d: number } | null };
  if (!m.one) { say('ladder: none known near the player, not tried'); return []; }
  const F = m.one.foot; say(`ladder: ${m.n} known, ${m.one.kind} ${m.one.name} at ${F.x.toFixed(1)}, ${F.y.toFixed(1)}, ${F.z.toFixed(1)}, ${m.one.d.toFixed(0)} m away`);
  await page.evaluate(`__T74.player.teleport(${F.x}, ${F.y} + 0.05, ${F.z}, 0)`); await until(() => false, 15);
  const s0 = await st(); for (let i = 0; i < 4 && !(await st()).on; i++) { await until((s) => s.on, 4, 'e'); await until((s) => s.on, 6); }
  if (!(await st()).on) return [`ladder: E did not take hold (${JSON.stringify(await st())})`];
  const up = await until((s) => s.y > s0.y + 1.2 || !s.on, 240, 'w'); if (!up || up.y < s0.y + 0.9) return [`ladder: took hold but did not climb (${JSON.stringify(up ?? await st())}, from ${s0.y.toFixed(2)})`];
  await shot('ladder'); const off = await until((s) => !s.on, 400, 's') ?? await until((s) => !s.on, 200, 'w'); if (!off) return [`ladder: he does not get off it (${JSON.stringify(await st())})`];
  const walked = await until((s) => Math.hypot(s.x - off.x, s.z - off.z) > 0.5, 120, 's') ?? await until((s) => Math.hypot(s.x - off.x, s.z - off.z) > 0.5, 120, 'd');
  if (!walked) return [`ladder: off it, but he cannot walk (${JSON.stringify(await st())})`];
  say(`ladder: ${(up.y - s0.y).toFixed(1)} m up, down again, on foot`); return [];
}
