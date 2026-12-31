/**
 * Feet-grounded check: every lead and cast member on every idle clip, both feet near the ground (the character's
 * root height) once the pose settles. Oversight P0: Teddy on idle_relaxed in M32 with his left foot 0.7 m up.
 *   npx tsx tools/characters/feet-grounded.ts [--only char.teddy_arce] [--json]
 */
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { BodyModel } from '../../src/characters/body/BodyModel.ts';
import { AnimLibrary } from '../../src/characters/anim/AnimLibrary.ts';
import { registerAuthored } from '../../src/characters/anim/authored.ts';
import { Character } from '../../src/characters/Character.ts';
import { HEROES } from '../../src/characters/heroes.ts';
import { castBuild } from '../../src/characters/cast.ts';
import { formatReady } from '../../src/characters/format.ts';
import { JOINT_INDEX as JI } from '../../src/characters/rig.ts';
// (every clip starts at a random moment: the same ones each run, others with --seed n)
{ let r = +(process.argv[process.argv.indexOf('--seed') + 1] || 0) * 7919 + 74; if (!process.argv.includes('--seed')) r = 74; Math.random = () => { r = (r + 0x6d2b79f5) | 0; let t = Math.imul(r ^ (r >>> 15), 1 | r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as any;
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const body = new BodyModel(rd('public/characters/body.bin')); const lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
const args = process.argv.slice(2), only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const IDLES = ['idle_relaxed', 'idle_heat', 'idle_pockets', 'idle_hands_behind'];
const cast: { id: string; build: () => any }[] = Object.keys(HEROES).filter((k) => k.startsWith('char.')).map((id) => ({ id, build: () => HEROES[id]() }));
for (const f of ['cast_principals', 'cast_secondary']) {
  const j = JSON.parse(fs.readFileSync(`src/characters/test/fixtures/${f}.json`, 'utf8'));
  for (const e of (Array.isArray(j) ? j : j.characters ?? j.entries ?? Object.values(j)) as any[]) if (e?.id && !cast.some((c) => c.id === e.id)) cast.push({ id: e.id, build: () => castBuild(e) });
}
const rows: { id: string; idle: string; l: number; r: number; ok: boolean }[] = [];
const wp = new THREE.Vector3();
for (const c of cast) {
  if (only && c.id !== only) continue;
  let ch: Character;
  try { ch = new Character(body, lib, { seed: 7, hero: c.id }, { lod: 3, build: c.build() }); } catch (e) { console.log(c.id, 'build failed', String(e).slice(0, 80)); continue; }
  // flat ground, and a 0.85 m rail under one foot or the other (the M32 prow: the IK stood Teddy's foot on it)
  for (const [gname, gfn] of [['flat', () => ({ y: 0 })], ['railL', (x: number) => ({ y: x > 0.04 ? 0.85 : 0 })], ['railR', (x: number) => ({ y: x < -0.04 ? 0.85 : 0 })]] as const)
  for (const idle of IDLES) {
    if (!lib.get(idle)) continue;
    ch.setGround(gfn as any);
    ch.animator.setIdle(idle);
    for (let f = 0; f < 150; f++) { ch.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); }
    ch.object.updateMatrixWorld(true);
    const rootY = ch.object.getWorldPosition(wp).y;
    // the ball of the foot sits ~2-5 cm over the ground standing; heel/ankle higher: use the lower of foot and ball
    const footY = (side: 'l' | 'r') => Math.min(...(['foot_' + side, 'ball_' + side] as const).filter((n) => (JI as any)[n] !== undefined).map((n) => (ch as any).bones[(JI as any)[n]].getWorldPosition(wp).y)) - rootY;
    const l = footY('l'), r = footY('r');
    rows.push({ id: c.id, idle: `${idle}/${gname}`, l, r, ok: l < 0.1 && r < 0.1 && l > -0.05 && r > -0.05 });
  }
}
const bad = rows.filter((r) => !r.ok);
if (args.includes('--json')) console.log(JSON.stringify({ n: rows.length, bad }, null, 1));
else { for (const r of (only ? rows : bad)) console.log(`${r.ok ? 'ok ' : 'BAD'} ${r.id.padEnd(26)} ${r.idle.padEnd(18)} footL ${r.l.toFixed(3)} footR ${r.r.toFixed(3)}`); console.log(`${rows.length} cast × idle checked, ${bad.length} off the ground`); }
process.exitCode = bad.length ? 1 : 0;
