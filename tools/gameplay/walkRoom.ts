/**
 * A walk through one building's own colliders by the game's own player (PlayerController, his real width, step and slope): does he get up a stair or
 * through a door? In the building's own frame (metres; z from the street front inwards), doors open unless locked. Nobody else is about, no streets.
 *   npx tsx tools/gameplay/walkRoom.ts interior.carmen_apartment 1,0,1 5,0,8 ...      from the first point (x,y,z) to each next one (y is only checked)
 *   CELLS=1: names and boxes of its rooms; DOORS=1: its doors; QUALITY=low|high; PULL=0.02: every rail and wall thinner than 6 cm made that much thinner a side
 */
import fs from 'node:fs';
import * as THREE from 'three';
import RAPIER from '../../src/shared/rapier';
import { Physics } from '../../src/physics/Physics';
import { PlayerController } from '../../src/player/PlayerController';
import { GROUPS } from '../../src/shared/physicsGroups';
import { decodeIndex } from '../../src/interiors/indexFormat';
import { HERO_CHILDREN } from '../../src/interiors/heroChildren';
import { buildInterior } from '../../src/interiors/build';
import { ringOf } from './ringOf';
import type { Input } from '../../src/input/Input';

const stick = (on: boolean) => ({ move: { x: 0, y: on ? 1 : 0 }, isHeld: () => false, pressed: () => false } as unknown as Input);
interface Box { c: number[]; h: number[]; yaw: number; pitch?: number }
interface Door { id: string; hinge: number[]; w: number; h: number; yaw: number; locked: boolean }
const built = new Map<string, { colliders: Box[]; doors: Door[]; cells: { name: string; box: number[]; unit?: string }[] }>();
export function room(name: string, quality = 'low') {
  const id = HERO_CHILDREN[name] ?? name, had = built.get(id + quality); if (had) return had;
  const all = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined).buildings, b = all.find((q) => q.units.some((u) => u.id === id)), u = b?.units.find((q) => q.id === id); if (!b || !u) throw new Error(`${id} is not built`);
  const B = buildInterior({ unit: u, building: b, quality, ring: ringOf(b as never), street: '', noBake: true } as never) as never; built.set(id + quality, B); return built.get(id + quality)!;
}
const n = (v: number[]) => v.map((q) => +q.toFixed(2)).join(' ');
/** off at a run from `from` along (dx, dz): Shift or not, Space at `jumpAt` meters on the way (null: never). Where he is after `s` seconds, in the building's own frame */
export async function leap(name: string, from: number[], dir: [number, number], o: { sprint: boolean; jumpAt: number | null; s?: number; hz?: number }): Promise<number[]> {
  const B = room(name), ph = await Physics.create(), lift = 500; for (const q of B.colliders) { const r = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(q.pitch ?? 0), q.yaw, 0, 'YXZ')); ph.world.createCollider(RAPIER.ColliderDesc.cuboid(q.h[0], q.h[1], q.h[2]).setTranslation(q.c[0], q.c[1] + lift, q.c[2]).setRotation({ x: r.x, y: r.y, z: r.z, w: r.w }).setCollisionGroups(GROUPS.world)); }
  const keys = (on: boolean) => ({ move: { x: 0, y: on ? 1 : 0 }, isHeld: (k: string) => on && o.sprint && k === 'sprint', pressed: () => false } as unknown as Input), hz = o.hz ?? 60;
  const p = new PlayerController(ph, from[0], from[1] + 0.05 + lift, from[2], 0); p.active = true; for (let k = 0; k < 20; k++) { p.fixedUpdate(1 / hz, keys(false), 0, false); ph.world.step(); }
  let jumped = false; for (let k = 0; k < (o.s ?? 4) * hz; k++) { const on = (p.pos.x - from[0]) * dir[0] + (p.pos.z - from[2]) * dir[1], jump = !jumped && o.jumpAt !== null && on >= o.jumpAt; if (jump) jumped = true; p.fixedUpdate(1 / hz, keys(on < 9), Math.atan2(-dir[0], -dir[1]), jump); ph.world.step(); }
  return [p.pos.x, p.pos.y - lift, p.pos.z];
}
/** from P[0] to each next point; what is said about the first he does not get to (null: he got everywhere) */
export async function walk(name: string, P: number[][], o: { quality?: string; pull?: number; nearby?: boolean; log?: (s: string) => void } = {}): Promise<string | null> {
  const B = room(name, o.quality), log = o.log ?? (() => undefined), said: string[] = [];
  const ph = await Physics.create(), pull = o.pull ?? 0, of = new Map<number, Box>(), up = -1000; // far under the city's ground, so that its safety net (heightAt) never lifts him: here the floor is up + y
  const lift = 1000 + up + 500;
  for (const q of B.colliders) { const r = new THREE.Quaternion().setFromEuler(new THREE.Euler(-(q.pitch ?? 0), q.yaw, 0, 'YXZ')), h = q.h.map((v) => (v < 0.03 && pull ? Math.max(0.004, v - pull) : v)); const c = ph.world.createCollider(RAPIER.ColliderDesc.cuboid(h[0], h[1], h[2]).setTranslation(q.c[0], q.c[1] + lift, q.c[2]).setRotation({ x: r.x, y: r.y, z: r.z, w: r.w }).setCollisionGroups(GROUPS.world)); of.set(c.handle, q); }
  for (const d of B.doors) if (d.locked) ph.world.createCollider(RAPIER.ColliderDesc.cuboid(d.w / 2, d.h / 2, 0.05).setTranslation(d.hinge[0] + Math.cos(d.yaw) * d.w / 2, d.hinge[1] + d.h / 2 + lift, d.hinge[2] - Math.sin(d.yaw) * d.w / 2).setRotation({ x: 0, y: Math.sin(d.yaw / 2), z: 0, w: Math.cos(d.yaw / 2) }).setCollisionGroups(GROUPS.world));
  const p = new PlayerController(ph, P[0][0], P[0][1] + 0.05 + lift, P[0][2], 0); p.active = true; for (let k = 0; k < 20; k++) { p.fixedUpdate(1 / 60, stick(false), 0, false); ph.world.step(); }
  for (const t of P.slice(1)) {
    let k = 0, d = 9; for (; k < 60 * 15; k++) { d = Math.hypot(t[0] - p.pos.x, t[2] - p.pos.z); if (d < 0.15) break; p.fixedUpdate(1 / 60, stick(true), Math.atan2(-(t[0] - p.pos.x), -(t[2] - p.pos.z)), false); ph.world.step(); }
    const at = [p.pos.x, p.pos.y - lift, p.pos.z], ok = d < 0.15 && Math.abs(at[1] - t[1]) < 0.6; (ok ? log : (t: string) => said.push(t))(`${ok ? 'there' : 'NOT THERE'}: to ${t.join(',')} in ${(k / 60).toFixed(1)} s, stands at ${n(at)}`);
    if (!ok) { for (const h of [0.15, 0.6, 1.2, 1.7]) { const dir = { x: (t[0] - p.pos.x) / (d || 1), y: 0, z: (t[2] - p.pos.z) / (d || 1) }; for (const side of [0, 0.3, -0.3]) { const hit = ph.world.castRay(new RAPIER.Ray({ x: p.pos.x + dir.z * side, y: p.pos.y + h, z: p.pos.z - dir.x * side }, dir), 1, true, undefined, undefined, p.collider); if (hit) { const q = of.get(hit.collider.handle); said.push(`   at ${h} m up, ${side} beside: ${hit.timeOfImpact.toFixed(2)} m to ${q ? `box at ${n(q.c)}, half ${n(q.h)}, yaw ${q.yaw.toFixed(2)}, pitch ${(q.pitch ?? 0).toFixed(2)}` : 'a locked door'}`); } } } return said.join('\n'); }
  }
  return null;
}

async function main() {
  const [name, ...pts] = process.argv.slice(2), P = pts.map((q) => q.split(',').map(Number)), B = room(name, process.env.QUALITY);
  if (process.env.CELLS) for (const c of B.cells) console.log(c.name, c.unit ?? '', n(c.box));
  if (process.env.DOORS) for (const d of B.doors) console.log(d.id, n(d.hinge), 'w', d.w.toFixed(2), 'yaw', d.yaw.toFixed(2), d.locked ? 'LOCKED' : '');
  if (P.length < 2) return; const no = await walk(name, P, { quality: process.env.QUALITY, pull: +(process.env.PULL ?? 0), nearby: !!process.env.NEARBY, log: console.log }); if (no) { console.log(no); process.exitCode = 1; }
}
if (process.argv[1]?.endsWith('walkRoom.ts')) void main();
