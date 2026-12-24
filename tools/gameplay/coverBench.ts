/**
 * Cover flow, measured (oversight 2026-12-02, against GTA V / RDR2). A street: two parked cars, a newsstand, a
 * mailbox and a stoop. A gunman stands at a random spot 10–25 m away; the player presses cover from a random spot
 * within 3 m of something.
 *  1. Snap: how often the point you land on actually shields you from him (protection > 0), with the old
 *     stick-only pick and the threat-aware pick; and the reach.
 *  2. Slide: points per face, and how far a slide along a car goes before the corner.
 *  3. Cover to cover: from each point, a dash toward the next object: is there a target, and is it shielded?
 * npx tsx tools/gameplay/coverBench.ts → docs/gameplay_cover_report.json
 */
import fs from 'node:fs';
import { CoverSystem, SNAP_REACH, SWAP_REACH } from '../../src/gameplay/combat/cover';
import { Rng } from '../../src/gameplay/core/rng';

const street = () => {
  const c = new CoverSystem();
  c.add({ id: 'car1', c: [0, 0.7, 0], half: [0.9, 0.7, 2.3], yaw: 0, height: 'low', vehicle: true });
  c.add({ id: 'car2', c: [0, 0.7, 7], half: [0.9, 0.7, 2.3], yaw: 0, height: 'low', vehicle: true });
  c.add({ id: 'newsstand', c: [4, 1.1, 3], half: [1.0, 1.1, 0.6], yaw: 0, height: 'high' });
  c.add({ id: 'mailbox', c: [-3, 0.6, 4], half: [0.3, 0.6, 0.3], yaw: 0, height: 'low' });
  c.add({ id: 'stoop', c: [6, 0.5, -4], half: [1.2, 0.5, 1.0], yaw: 0, height: 'low' });
  c.rebuild();
  return c;
};
const rng = new Rng(21), N = 3000;
const c = street();

// 1. snap
let found = 0, protOld = 0, protNew = 0;
for (let i = 0; i < N; i++) {
  const o = c.points[rng.int(0, c.points.length - 1)];
  const a = rng.range(0, Math.PI * 2), r = rng.range(0.5, SNAP_REACH - 0.3);
  const x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r;
  const ta = rng.range(0, Math.PI * 2), tr = rng.range(10, 25), threat: [number, number] = [x + Math.cos(ta) * tr, z + Math.sin(ta) * tr];
  const dir: [number, number] | null = rng.chance(0.5) ? [o.x - x, o.z - z] : null; // half the time you're pushing the stick at it
  const old = c.near(x, z, dir), now = c.near(x, z, dir, undefined, threat);
  if (now) found++;
  if (old && c.protection(old, threat[0], threat[1]) > 0) protOld++;
  if (now && c.protection(now, threat[0], threat[1]) > 0) protNew++;
}
const snap = { trials: N, reach: SNAP_REACH, found: +(found / N).toFixed(3), shieldedStickOnly: +(protOld / N).toFixed(3), shieldedThreatAware: +(protNew / N).toFixed(3) };
console.log('Snap:', snap);

// 2. slide
const car = c.points.filter((p) => p.obj === 'car1');
const faces = new Map<string, number>(); for (const p of car) faces.set(`${p.nx.toFixed(2)},${p.nz.toFixed(2)}`, (faces.get(`${p.nx.toFixed(2)},${p.nz.toFixed(2)}`) ?? 0) + 1);
const longSide = car.filter((p) => p.nx > 0.9);
let steps = 0, at = longSide.sort((a, b) => a.z - b.z)[0];
// facing the +x face you look along -x; your left is +z: walk left from the -z end to the far corner
let corners = 0;
for (let s = 0; s < 20; s++) { const nx = c.slide(at, -1); if (!nx) break; if (Math.abs(nx.nx - at.nx) > 0.1) { corners++; break; } at = nx; steps++; }
const slide = { pointsPerFace: Object.fromEntries(faces), slideStepsAlongCar: steps, metres: +(steps * 0.9).toFixed(1), roundsTheCorner: corners > 0 };
console.log('Slide:', slide);

// 3. cover to cover
let tries = 0, got = 0, shielded = 0; const dist: number[] = [];
for (let i = 0; i < N; i++) {
  const from = c.points[rng.int(0, c.points.length - 1)];
  const others = [...c.objects.values()].filter((o) => o.id !== from.obj);
  const to = others[rng.int(0, others.length - 1)];
  const dir: [number, number] = [to.c[0] - from.x, to.c[2] - from.z];
  if (Math.hypot(...dir) > SWAP_REACH) continue;
  tries++;
  const ta = rng.range(0, Math.PI * 2), threat: [number, number] = [from.x + Math.cos(ta) * 18, from.z + Math.sin(ta) * 18];
  const q = c.swapTarget(from, dir, undefined, threat);
  if (q) { got++; dist.push(Math.hypot(q.x - from.x, q.z - from.z)); if (c.protection(q, threat[0], threat[1]) > 0) shielded++; }
}
dist.sort((a, b) => a - b);
const swap = { tries, targetFound: +(got / tries).toFixed(3), shieldedWhenFound: +(shielded / Math.max(1, got)).toFixed(3), medianDash: +(dist[Math.floor(dist.length / 2)] ?? 0).toFixed(1) };
console.log('Cover to cover:', swap);
fs.writeFileSync('docs/gameplay_cover_report.json', JSON.stringify({ snap, slide, swap }, null, 1));
