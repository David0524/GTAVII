/** How near the hands come to the middle of the body at hip height, against the side of the hips as dressed (cm): npx tsx tools/characters/arm-clear.ts [--json] */
import fs from 'node:fs';
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const THREE = await import('three/webgpu');
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { AnimLibrary } = await import('../../src/characters/anim/AnimLibrary.ts'), { registerAuthored } = await import('../../src/characters/anim/authored.ts'), { Character } = await import('../../src/characters/Character.ts'), { formatReady } = await import('../../src/characters/format.ts');
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never; await formatReady();
const { JOINT_INDEX: JI } = await import('../../src/characters/rig.ts'); const rd = (f: string) => { const b = fs.readFileSync(`public/characters/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('anims.bin')); lib.addContainer(rd('moves.bin')); registerAuthored(lib); const rows: Record<string, unknown>[] = [];
for (let seed = 1; seed <= 24; seed++) for (const v of [0, 1.2]) {
  const ch = new Character(body, lib, { seed } as never, { lod: 3 } as never); ch.setGround(() => ({ y: 0 })); const an = ch.animator as unknown as { walkName: string }; if (v && /pockets|handsback|cane/.test(an.walkName)) { ch.dispose(); continue; }
  const go = () => { ch.object.position.z += v / 60; ch.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); ch.update(1 / 60); }; for (let i = 0; i < 120; i++) go();
  // the hand against that side of the hips at the same moment; kept: the moment with the least room
  const cloth = (ch.animator as unknown as { hipSide: number }).hipSide - (ch as unknown as { asm: { joints: ArrayLike<number> } }).asm.joints[JI.thigh_l * 3]; let hand = 9, hip = 0; for (let i = 0; i < 180; i++) { go(); if (i % 4) continue; ch.object.updateMatrixWorld(true); const p = ch.jointWorld('pelvis').x, z = ch.object.position.z; for (const s of ['l', 'r'] as const) { const h = ch.jointWorld(`hand_${s}`).clone(), t = ch.jointWorld(`thigh_${s}`), side = Math.abs(t.x - p) + cloth; if (Math.abs(h.z - z) < 0.12 && h.y < t.y + 0.12 && Math.abs(h.x - p) - side < hand - hip) { hand = Math.abs(h.x - p); hip = side; } } }
  rows.push({ who: `seed ${seed}`, do: v ? an.walkName : 'stand', hip: +(hip * 100).toFixed(1), hand: +(hand * 100).toFixed(1) }); ch.dispose();
}
if (process.argv.includes('--json')) console.log(JSON.stringify(rows)); else console.table(rows);
