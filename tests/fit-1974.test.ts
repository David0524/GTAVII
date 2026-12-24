/** The fit oversight asked for (board 184): arms that hang, trousers cut two in five straight, two in five slightly flared, one in five wide. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('free arms hang: forearms within 6 degrees of straight down sideways, standing and walking', async () => {
  const THREE = await import('three/webgpu'); THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); } as never;
  const { BodyModel } = await import('../src/characters/body/BodyModel'), { AnimLibrary } = await import('../src/characters/anim/AnimLibrary'), { registerAuthored } = await import('../src/characters/anim/authored'), { Character } = await import('../src/characters/Character'), { formatReady } = await import('../src/characters/format');
  await formatReady(); const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
  const body = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); lib.addContainer(rd('public/characters/moves.bin')); registerAuthored(lib);
  for (const seed of [5, 12, 31]) for (const v of [0, 1.35]) {
    const c = new Character(body, lib, { seed } as never, { lod: 3 } as never); if (v) c.animator.setWalk('walk_neutral'); /* (a walk with free arms: in pockets or behind the back they don't hang) */ let up = 0, fore = 0, n = 0;
    for (let f = 0; f < 240; f++) {
      c.setLocomotion({ velocity: [0, 0, v], grounded: true, heading: 0, mode: 'walk' }); c.update(1 / 60); if (f < 150) continue;
      for (const s of ['l', 'r']) { const u = c.jointWorld(`upperarm_${s}`), e = c.jointWorld(`lowerarm_${s}`), h = c.jointWorld(`hand_${s}`), k = Math.sign(u.x); up += Math.atan2((e.x - u.x) * k, u.y - e.y); fore += Math.atan2((h.x - e.x) * k, e.y - h.y); n++; }
    }
    const d = 57.3 / n; assert.ok(Math.abs(fore * d) < 6, `seed ${seed} at ${v} m/s: forearms ${(fore * d).toFixed(1)} degrees out`); assert.ok(up * d > 3 && up * d < 14, `seed ${seed} at ${v} m/s: upper arms ${(up * d).toFixed(1)} degrees out`);
    c.dispose();
  }
});

test('trousers: about 40 % straight, 40 % slightly flared, 20 % wide; suits, uniforms and work clothes always straight, no wide flares past 50', async () => {
  const { generateAppearance } = await import('../src/characters/body/appearance'), { generateOutfit, CUT } = await import('../src/characters/wardrobe/outfit'), { kitFor } = await import('../src/characters/wardrobe/kits');
  const n = { straight: 0, slight: 0, wide: 0 }; let all = 0;
  for (let seed = 1; seed <= 3000; seed++) {
    const a = generateAppearance(seed), o = generateOutfit(seed ^ 0x5bd1e995, { sex: a.sex, age: a.age }); if (o.dress || (o.bottom.kind !== 'trousers' && o.bottom.kind !== 'jeans')) continue;
    const f = o.bottom.flare, cut = (Object.keys(CUT) as (keyof typeof CUT)[]).find((k) => CUT[k] === f); assert.ok(cut, `seed ${seed}: flare ${f}`); n[cut!]++; all++;
    if (o.uniform || o.outer?.kind === 'suitJacket' || o.top.kind === 'workShirt') assert.equal(cut, 'straight', `seed ${seed}: a ${cut} suit or work trouser`);
    if (a.age >= 50) assert.notEqual(cut, 'wide', `seed ${seed}: bell-bottoms at ${a.age}`);
    const k = kitFor(o, a.sex, seed); if (k?.style?.flare !== undefined) assert.equal(k.style.flare, f, `seed ${seed}: the kit ignores the cut`);
  }
  const p = (k: keyof typeof n) => n[k] / all; assert.ok(p('wide') > 0.1 && p('wide') < 0.25, `wide ${(p('wide') * 100).toFixed(0)} %`); assert.ok(p('slight') > 0.25 && p('slight') < 0.48, `slight ${(p('slight') * 100).toFixed(0)} %`);
  console.log(`# straight ${(p('straight') * 100).toFixed(0)} %, slight ${(p('slight') * 100).toFixed(0)} %, wide ${(p('wide') * 100).toFixed(0)} % of ${all}`);
});
