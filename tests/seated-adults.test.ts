/**
 * Everybody who sits in any room reads as an adult (oversight, 25 Dec: the diner's guests sat so low at the counter that they read as children).
 * Every seat of every room is built; every person who can be drawn on one is posed: hips on the seat and not in it, the top of the head at
 * least 65 cm above it, and nobody the street's own rule would refuse.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BodyModel } from '../src/characters/body/BodyModel';
import { AnimLibrary } from '../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../src/characters/anim/authored';
import { Animator } from '../src/characters/anim/Animator';
import { leanOf, SEAT_H, seatLift, SEATS, seatOf, STOOL_WAY, TABLE_WAY, tableWay } from '../src/characters/anim/seated';
import { adultSeed, readsYoung } from '../src/characters/body/adult';
import { generateAppearance } from '../src/characters/body/appearance';
import { generateOutfit } from '../src/characters/wardrobe/outfit';
import { KIND, ONE, personSeed } from '../src/characters/persons';
import { hash2 } from '../src/characters/util/rng';
import { formatReady } from '../src/characters/format';
import { stateAction } from '../src/characters/crowd/CrowdRenderer';
import { JOINTS, NUM_JOINTS, JOINT_INDEX as JI } from '../src/characters/rig';
import { decodeIndex, type WireIndex } from '../src/interiors/indexFormat';
import { buildInterior } from '../src/interiors/build';
import { readChunk } from '../src/shared/chunkFormat';

const buf = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
type Sit = { top: number; floor: number; table?: number };
test('every seat in every room says how high it is, and the hips of the people on it come exactly there', () => {
  const idx = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as WireIndex, () => undefined); let rooms = 0, sit = 0, unmeasured = 0; const bad: string[] = [], chunks = new Map<string, ReturnType<typeof readChunk>>(), kinds = new Map<string, number>(), high = new Map<number, number>(), over = new Map<number, number>(), odd: string[] = [];
  // every sixth building here (half a minute); EVERY=1 takes all of them (four minutes)
  const step = +(process.env.EVERY ?? 6); let nb = 0; const add = <K>(m: Map<K, number>, k: K) => m.set(k, (m.get(k) ?? 0) + 1);
  for (const b of idx.buildings) {
    if (nb++ % step) continue;
    const key = `${b.i}_${b.j}`; if (!chunks.has(key)) chunks.set(key, readChunk(buf(`public/data/chunks/${key}.bin`))); const rec = chunks.get(key)!.buildings.find((x) => x.id === b.id), ring = rec ? Array.from(rec.rings[0], (v, k) => v + ((k % 2 ? b.j : b.i) + 0.5) * 200) : null;
    for (const unit of b.units) {
      const out = buildInterior({ unit, building: b, quality: 'low', ring, street: '' } as never) as unknown as { slots?: { role: string; y: number; pose?: string; seat?: number; sitting?: Sit }[] }; rooms++;
      for (const s of out.slots ?? []) if (s.pose === 'sit') {
        sit++; const m = s.sitting, a = { state: 'idle', pose: 'sit', y: s.y, seat: s.seat, sitting: m, speed: 0, archetype: `npc.occupant.${s.role}` }, hips = s.y + SEAT_H + seatLift(a), way = tableWay(a), at = `${unit.id}: ${s.role}`;
        if (!m) { unmeasured++; if (!s.seat) bad.push(`${at} has no seat height`); else if (Math.abs(hips - s.y - s.seat) > 1e-6) bad.push(`${at} at ${s.seat}: hips at ${(hips - s.y).toFixed(2)}`); }
        else {
          const h = Math.round((m.top - m.floor) * 20) / 20; add(high, h); if (m.table !== undefined) add(over, Math.round((m.table - m.top) * 50) / 50);
          if (Math.abs(hips - m.top) > 1e-6) bad.push(`${at}: hips ${(hips - m.top).toFixed(2)} m off the seat`);
          if (h < 0.35 || h > 0.9) odd.push(`${at}: seat ${h} m above what the feet stand on`);
        }
        add(kinds, way ? SEATS[way].name : 'nothing in front'); const act = stateAction('general', a as never); if (act?.crowd !== (way ? 'sit_high' : 'sit') || (way && act.near !== `seat_${way}`)) bad.push(`${at} plays ${act?.crowd}, ${act?.near}`);
      }
    }
  }
  const show = <K>(m: Map<K, number>) => [...m].sort((p, q) => +p[0] - +q[0]).map(([k, n]) => `${k} x${n}`).join(', ');
  console.log(`${rooms} rooms, ${sit} seats (${unmeasured} without measures)\nseat above the feet: ${show(high)}\ntable above the seat: ${show(over)}\nsit: ${show(kinds)}\nodd ${odd.length}: ${odd.slice(0, 12).join('; ')}`);
  assert.ok(sit > 1000 && kinds.size === 3); assert.deepEqual(bad.slice(0, 10), []);
});
test('whoever sits there: hips on the seat, the head at least 65 cm above it, an adult by the street\'s rule', async () => {
  await formatReady(); const body = new BodyModel(buf('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(buf('public/characters/anims.bin')); lib.addContainer(buf('public/characters/moves.bin')); registerAuthored(lib);
  const pool = JSON.parse(fs.readFileSync('public/characters/crowd/pool.json', 'utf8')).people as { i: number; seed: number }[], who = new Map<number, string>();
  for (const p of pool) who.set(p.seed, `baked ${p.i}`); for (let i = 0; i < 90; i++) who.set(adultSeed(hash2(0x7e3a, i * 7919 + 17)), `body ${i}`); for (let v = 0; v < 120; v++) who.set(adultSeed(hash2(v * 131, 0xc0ffee)), `made up ${v}`);
  for (const k of Object.keys(KIND)) for (let v = 0; v < 5; v++) who.set(personSeed(k, v * 7919), k); for (const [k, p] of Object.entries(ONE)) who.set(p.seed, k);
  const bad: string[] = [], rot = (q: number[], v: number[]) => { const [x, y, z, w] = q, t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]; };
  const mul = (p: number[], q: number[]) => [p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1], p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0], p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3], p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2]];
  let low = 9, lowest = '';
  for (const [seed, name] of who) {
    const a = generateAppearance(seed), young = readsYoung(a); if (young) bad.push(`${name}: ${young}`); if (/^(ponytail|braid)$/.test(a.hair.style)) bad.push(`${name}: ${a.hair.style}`);
    const R = body.evaluate({ ...a.body, stature: a.stature }).joints, skirt = generateOutfit(seed ^ 0x5bd1e995, { sex: a.sex, age: a.age }).bottom.kind === 'skirt';
    for (const k of [seatOf(seed, skirt), STOOL_WAY + 2 * leanOf(seed), TABLE_WAY + 2 * leanOf(seed)]) {
      const an = new Animator(lib, [R[3], R[4], R[5]], { stride: 1, swing: 0.6, bounce: 1, slump: a.slump, age: a.age, heat: 0.6, formal: false } as never); an.setRestJoints(R); void an.play(`seat_${k}`, { loop: true, blendIn: 0.01 }).catch(() => {});
      for (let f = 0; f < 40; f++) { an.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }, 1 / 60); an.update(1 / 60); }
      const W: number[][] = [], X: number[][] = []; for (let j = 0; j < NUM_JOINTS; j++) { const p = JOINTS[j].parent, q = [...an.pose.q.slice(j * 4, j * 4 + 4)]; if (p < 0) { W[j] = q; X[j] = [0, 0, 0]; continue; } const o = j === JI.pelvis ? [...an.pose.pelvis] : [0, 1, 2].map((c) => R[j * 3 + c] - R[p * 3 + c]), r = rot(W[p], o); X[j] = X[p].map((v, c) => v + r[c]); W[j] = mul(W[p], q); }
      const crown = X[JI.Head][1] + rot(W[JI.Head], [0, a.stature - R[JI.Head * 3 + 1], 0])[1] - SEAT_H, hip = (X[JI.thigh_l][1] + X[JI.thigh_r][1]) / 2 - SEAT_H; if (crown < low) { low = crown; lowest = `${name}, ${a.stature.toFixed(2)} m, ${SEATS[k].name}`; }
      if (crown < 0.65) bad.push(`${name} (${a.stature.toFixed(2)} m, ${SEATS[k].name}): head ${(crown * 100).toFixed(0)} cm above the seat`); if (hip < 0.05 || hip > 0.14) bad.push(`${name}: hips ${(hip * 100).toFixed(0)} cm above the seat`);
      if (k >= STOOL_WAY) for (const s of ['l', 'r'] as const) { if (SEATS[k][s === 'l' ? 'hl' : 'hr'].on !== 'table') continue; const h = X[JI[`hand_${s}`]], e = X[JI[`lowerarm_${s}`]]; if (h[1] - SEAT_H < 0.29 || h[1] - SEAT_H > 0.38 || h[2] < 0.22) bad.push(`${name}: hand ${s} not on the counter: ${h.map((v) => v.toFixed(2))}`); if (e[2] > 0.16 && e[1] - SEAT_H < 0.26) bad.push(`${name}: elbow ${s} in the counter: ${e.map((v) => v.toFixed(2))}`); }
    }
  }
  console.log(`${who.size} people; the lowest head ${(low * 100).toFixed(0)} cm above the seat: ${lowest}`); assert.equal(bad.length, 0, `${bad.length}: ${bad.slice(0, 14).join('; ')}`); assert.ok(tableWay({ pose: 'sit', seat: 0.72 }) === STOOL_WAY && !tableWay({ pose: 'sit', seat: 0.62 }));
});
