/**
 * How far a lead's or cast member's top stands off the body, by region (bind pose): the distance from each cloth vertex to our
 * body's surface along the body's normal, in mm (median / 90 % / most), per layer; and the chest's round, cloth against body.
 *   npx tsx tools/characters/fit-ease.ts [--old] teddy nick char.gus_wilkie ...
 */
import fs from 'node:fs';
const args = process.argv.slice(2);
if (args.includes('--old')) (globalThis as { location?: unknown }).location = { search: '?oldfit' };
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { formatReady } = await import('../../src/characters/format.ts'), { loadGarmentData } = await import('../../src/characters/build/rbGarment.ts');
const { fitGarment } = await import('../../src/characters/build/garmentFit.ts'), { HEROES } = await import('../../src/characters/heroes.ts') as never as { HEROES: Record<string, () => { appearance: any; outfit: any }> };
const { assemble } = await import('../../src/characters/build/assemble.ts'), { JOINT_INDEX: JI } = await import('../../src/characters/rig.ts');
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const model = new BodyModel(rd('public/characters/body.bin'));
export async function ease(b: { appearance: any; outfit: any }) {
  const sh = model.evaluate({ ...b.appearance.body, stature: b.appearance.stature }), asm: any = assemble(model, sh, b.appearance, b.outfit, 0, false, { noStrands: true, keepShape: true } as never);
  const g = await loadGarmentData('public/characters/rbg/', b.outfit.modelled.id), body = { ...asm.fitBody, skinJ: model.skinJ, skinW: model.skinW }, f = fitGarment(g as never, body, b.outfit.modelled.style ?? {});
  const B = body.pos as Float32Array, N = body.nrm as Float32Array, J = body.joints as Float32Array, Q = f.pos, out: Record<string, number[]> = {};
  for (let v = 0; v < Q.length / 3; v++) {
    const s = g.slot ? g.slot[v] : 1; if (s !== 1 && s !== 3) continue; if (g.role && g.role[v]) continue;
    const w = (j: number) => { let x = 0; for (let c = 0; c < 4; c++) if (g.sj[v * 4 + c] === j) x += g.sw[v * 4 + c] / 255; return x; };
    const ua = w(JI.upperarm_l) + w(JI.upperarm_r), la = w(JI.lowerarm_l) + w(JI.lowerarm_r), y = Q[v * 3 + 1], ny = J[JI.neck_01 * 3 + 1], cy = J[JI.spine_03 * 3 + 1];
    const reg = la > 0.5 ? 'forearm' : ua > 0.75 ? 'upper arm' : ua > 0.25 ? 'shoulder cap' : y > cy + 0.06 && Math.abs(Q[v * 3] - J[JI.neck_01 * 3]) > 0.09 ? 'shoulder' : y > cy - 0.12 && y < ny ? 'chest' : y < cy - 0.12 ? 'waist, hip' : '';
    if (!reg) continue;
    let bd = 1, bk = -1; for (const k of body.ids) { const d = (B[k * 3] - Q[v * 3]) ** 2 + (B[k * 3 + 1] - y) ** 2 + (B[k * 3 + 2] - Q[v * 3 + 2]) ** 2; if (d < bd) { bd = d; bk = k; } }
    (out[`${s === 3 ? 'jacket' : 'shirt'} ${reg}`] ??= []).push(((Q[v * 3] - B[bk * 3]) * N[bk * 3] + (y - B[bk * 3 + 1]) * N[bk * 3 + 1] + (Q[v * 3 + 2] - B[bk * 3 + 2]) * N[bk * 3 + 2]) * 1000);
  }
  return out;
}
for (const id of args.filter((a) => !a.startsWith('--'))) {
  const mk = HEROES[id] ?? (() => { throw new Error(`${id}: not a lead`); }), o = await ease(mk());
  console.log(id); for (const k of Object.keys(o).sort()) { const a = o[k].sort((x, y) => x - y), q = (p: number) => a[Math.min(a.length - 1, Math.floor(p * a.length))].toFixed(0); console.log(`  ${k.padEnd(20)} ${String(a.length).padStart(5)}  ${q(0.5)} / ${q(0.9)} / ${q(1)} mm`); }
}
