/** The near ring's choice of who gets a full-detail body: people in view first, and turning round doesn't rebuild everyone. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickNear, TurnGate, DWELL_MS, type NearCand } from '../src/characters/crowd/nearPick';

const rnd = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
/** a street corner: n people within r metres; the camera turns once round in `seconds`. Returns builds and what the viewer saw. */
function turn(n: number, r: number, slots: number, spare: number, seconds: number, policy: 'distance' | 'view', seed: number, dwell = DWELL_MS, gated = true) {
  const R = rnd(seed), P = Array.from({ length: n }, () => ({ a: R() * Math.PI * 2, d: 1.5 + R() * (r - 1.5), walk: R() < 0.5 ? (R() - 0.5) * 0.3 : 0 }));
  const S: NearCand[] = P.map(() => ({ d: 0, view: 0, built: false, held: false, heldAt: -1e9 })), wait = new Map<number, number>(), since = new Map<number, number>();
  const gate = new TurnGate();
  let builds = 0, seen = 0, low = 0, after = 0, afterLow = 0; const half = 40 * Math.PI / 180, dt = 1 / 30, warm = 6, T = warm + seconds + 1;
  for (let t = 0; t < T; t += dt) {
    const yaw = t < warm ? 0 : Math.min(1, (t - warm) / seconds) * Math.PI * 2; if (t >= warm && t - dt < warm) builds = seen = low = 0;
    P.forEach((p, i) => { p.a += p.walk * dt; const off = Math.abs(Math.atan2(Math.sin(p.a - yaw), Math.cos(p.a - yaw))); Object.assign(S[i], { d: p.d, view: off < half ? 2 : off < half + 0.45 ? 1 : 0 }); });
    const fast = gate.update(yaw, t * 1000 + 1) && gated; if (policy === 'view') { if (!fast) pickNear([...S], slots, spare); } else { const o = [...S].sort((a, b) => a.d - b.d); o.forEach((s, k) => { s.slot = k < slots; s.keep = false; }); }
    S.forEach((s, i) => {
      s.held = !!s.slot; if (s.slot) { s.heldAt = t * 1000; if (!since.has(i)) since.set(i, t); } else since.delete(i);
      if (!s.slot && !s.keep) { s.built = false; wait.delete(i); }
      if (s.slot && !s.built && !wait.has(i) && (policy === 'distance' || (!fast && t - since.get(i)! >= dwell / 1000))) { wait.set(i, t + 0.15); builds++; }
      if (wait.has(i) && t >= wait.get(i)!) { wait.delete(i); s.built = true; }
      s.pending = wait.has(i);
      if (s.view === 2) { seen++; if (!(s.slot && s.built)) low++; if (t > warm + seconds + 0.6) { after++; if (!(s.slot && s.built)) afterLow++; } }
    });
  }
  return { builds, lowShare: low / seen, afterShare: afterLow / Math.max(1, after) };
}

test('people in view come before people behind the camera', () => {
  const mk = (d: number, view: 0 | 1 | 2): NearCand => ({ d, view, built: false, held: false, heldAt: 0 });
  const behind = [mk(2.2, 0), mk(3, 0)], front = [mk(6, 2), mk(5, 2)], edge = mk(4.5, 1);
  pickNear([...behind, ...front, edge], 3, 0);
  const far = mk(12.5, 2), close: NearCand = { ...mk(1.5, 0), built: true, held: true }; pickNear([close, far], 1, 0); assert.ok(far.slot && !close.slot, 'in view always first');
  pickNear([...behind, ...front, edge], 3, 0);
  assert.ok(front.every((x) => x.slot) && edge.slot && behind.every((x) => !x.slot));
});
test('someone holding a body keeps it against a person a little nearer, not a much nearer one', () => {
  const held: NearCand = { d: 5, view: 2, built: true, held: true, heldAt: 1 }, near: NearCand = { d: 4.5, view: 2, built: false, held: false, heldAt: 0 };
  pickNear([held, near], 1, 0); assert.ok(held.slot && !near.slot);
  near.d = 2; pickNear([held, near], 1, 0); assert.ok(near.slot && !held.slot);
});
test('never more than the slots, nor more kept than the spare', () => {
  const c = Array.from({ length: 30 }, (_, i): NearCand => ({ d: 1 + i * 0.3, view: (i % 3) as 0 | 1 | 2, built: true, held: false, heldAt: i }));
  pickNear(c, 10, 5); assert.equal(c.filter((x) => x.slot).length, 10); assert.equal(c.filter((x) => x.keep).length, 5); assert.ok(!c.some((x) => x.slot && x.keep));
});
test('a fast turn: fewer people at mid detail in view, and a bounded number of builds', () => {
  const sum = (p: 'distance' | 'view', spare: number, dwell?: number, gated?: boolean) => { let b = 0, l = 0, a = 0; for (let s = 1; s <= 20; s++) { const r = turn(24, 13, 10, spare, 1.5, p, s * 7919, dwell, gated); b += r.builds; l += r.lowShare; a += r.afterShare; } return { builds: b / 20, low: l / 20, after: a / 20 }; };
  const old = sum('distance', 0), now = sum('view', 5), plain = sum('view', 0, 0, false), f = (r: typeof old) => `${r.builds.toFixed(1)} builds, mid detail in view ${(r.low * 100).toFixed(0)}% during, ${(r.after * 100).toFixed(0)}% just after`;
  console.log(`360 degrees in 1.5 s, 24 people within 13 m, 10 bodies, mean of 20 corners\n  by distance: ${f(old)}\n  by view, no memory: ${f(plain)}\n  by view, 5 kept, held while turning fast: ${f(now)}`);
  assert.ok(now.after < old.after * 0.5, 'more full-detail people in view than by distance once the turn is over');
  assert.ok(now.builds < plain.builds * 0.25, 'keeping bodies and waiting saves rebuilds');
});
