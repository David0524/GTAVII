/** Plates and cups before people at tables: small, closed towards the eye, only where people eat or drink and where there is room. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COFFEE_CUP, GLASS, tableware, WARE } from '../src/characters/crowd/tableware';
import { TINTS } from '../src/characters/crowd/umbrella';

test('each thing stands on its underside, is hand-sized and faces outward', () => {
  for (const [k, make] of WARE.entries()) {
    const m = make(); let low = 9, high = -9, wide = 0, off = 0;
    for (let v = 0; v < m.pos.length; v += 3) { low = Math.min(low, m.pos[v + 1]); high = Math.max(high, m.pos[v + 1]); wide = Math.max(wide, Math.hypot(m.pos[v], m.pos[v + 2])); }
    assert.ok(low >= 0 && low < 0.005 && high < 0.13 && wide < 0.125, `${k}: ${low} ${high} ${wide}`); assert.ok(m.idx.length / 3 < 420, `${k}: ${m.idx.length / 3}`);
    for (let t = 0; t < m.idx.length; t += 3) { const p = (q: number, c: number) => m.pos[m.idx[t + q] * 3 + c], e = [0, 1, 2].map((c) => p(1, c) - p(0, c)), f = [0, 1, 2].map((c) => p(2, c) - p(0, c)), g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const n = [0, 1, 2].map((c) => m.nrm[m.idx[t] * 3 + c] + m.nrm[m.idx[t + 1] * 3 + c] + m.nrm[m.idx[t + 2] * 3 + c]); if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] <= 0) off++; }
    assert.equal(off, 0, `${k}: ${off} triangles face inward`); for (const t of m.tint) assert.ok(TINTS[t - 1]);
  }
});
test('food where people eat, a glass at a bar, nothing on a desk or without room', () => {
  const at = { plate: [0.4, 0] as [number, number], cup: [0.5, 0.2] as [number, number] }; let plates = 0, cups = 0;
  for (let h = 0; h < 4096; h++) { const r = tableware('npc.occupant.customer_booth', h, at); plates += +r.some((q) => q[0] < COFFEE_CUP); cups += +r.some((q) => q[0] === COFFEE_CUP); assert.ok(!r.some((q) => q[0] === GLASS)); assert.ok(tableware('npc.occupant.public_bar', h, at).every((q) => q[0] === GLASS)); assert.equal(tableware('npc.occupant.staff_clerk', h, at).length, 0); assert.equal(tableware('npc.occupant.customer_booth', h, {}).length, 0); }
  assert.ok(plates > 4096 * 0.6 && plates < 4096 * 0.75 && cups > 4096 * 0.8);
});
