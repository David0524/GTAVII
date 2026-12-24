/**
 * Skin through tops, over the crowd (oversight on board 165): random crowd men and women as the crowd builds them (kits or our
 * pieces merged into the body mesh), near ring LOD 1 and mid ring LOD 2, in the bind pose. Sampled on the cloth
 * (four points a triangle): skin of the torso or upper arm lying up to 30 mm in front of the outermost cloth shows through. (From
 * the skin's side, vertex by vertex, it read 2 of 80: the skin comes through between its vertices.)
 *   npx tsx tools/characters/top-poke.ts [--n 60] [--lod 1|2] [--old]
 */
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
if (args.includes('--old')) (globalThis as { location?: unknown }).location = { search: '?oldskinhide' };
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { formatReady } = await import('../../src/characters/format.ts'), { loadGarmentData } = await import('../../src/characters/build/rbGarment.ts');
const { generateAppearance, dutyFit } = await import('../../src/characters/body/appearance.ts'), { generateOutfit } = await import('../../src/characters/wardrobe/outfit.ts');
const { kitFor } = await import('../../src/characters/wardrobe/kits.ts'), { assemble } = await import('../../src/characters/build/assemble.ts'), { KIND } = await import('../../src/characters/build/MeshBuilder.ts'), { JOINT_INDEX: JI } = await import('../../src/characters/rig.ts');
await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const body = new BodyModel(rd('public/characters/body.bin')), kits = new Map<string, Awaited<ReturnType<typeof loadGarmentData>>>();
const TORSO = new Set([JI.pelvis, JI.spine_01, JI.spine_02, JI.spine_03, JI.clavicle_l, JI.clavicle_r, JI.upperarm_l, JI.upperarm_r]);
for (const lod of opt('lod', '1,2').split(',').map(Number)) {
  const by = new Map<string, { n: number; bad: number; pts: number; max: number; y: number[] }>();
  for (let seed = 1, c = 0; c < +opt('n', '60'); seed++, c++) {
    const a0 = generateAppearance(seed), o = generateOutfit(seed ^ 0x5bd1e995, { sex: a0.sex, age: a0.age }), a = dutyFit(a0, o.uniform), kc = kitFor(o, a.sex, seed);
    if (kc && !kits.has(kc.id)) kits.set(kc.id, await loadGarmentData('public/characters/rbg/', kc.id));
    const sh = body.evaluate({ ...a.body, stature: a.stature });
    const m = assemble(body, sh, a, o, lod, false, { ...(kc ? { kit: { g: kits.get(kc.id)!, lod, keep: kc.keep, style: kc.style, colour: () => null } } : {}), noStrands: true } as never).main;
    const P = m.position, N = m.normal, tri: number[] = [];
    for (let i = 0; i < m.index.length; i += 3) { const v = m.index[i]; if (m.m1[v * 4] === KIND.cloth && m.slot[v] >= 1 && m.slot[v] <= 3 && P[v * 3 + 1] > 0.7) tri.push(m.index[i], m.index[i + 1], m.index[i + 2]); }
    // (a turned-in edge faces both ways and lies inside the skin by design: not cloth over skin)
    { let k = 0; const f = (a: number, b: number) => N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2] < -0.5; for (let i = 0; i < tri.length; i += 3) { if (f(tri[i], tri[i + 1]) || f(tri[i], tri[i + 2]) || f(tri[i + 1], tri[i + 2])) continue; tri[k++] = tri[i]; tri[k++] = tri[i + 1]; tri[k++] = tri[i + 2]; } tri.length = k; }
    let bad = 0; const ys: number[] = [], joint = (v: number) => { let b = 0; for (let k = 1; k < 4; k++) if (m.skinWeight[v * 4 + k] > m.skinWeight[v * 4 + b]) b = k; return m.skinIndex[v * 4 + b]; };
    // skin triangles of the torso and upper arms, by 4 cm height band
    const bands = new Map<number, number[]>();
    for (let i = 0; i < m.index.length; i += 3) { const v = m.index[i]; if (m.m1[v * 4] !== KIND.skin || !TORSO.has(joint(v))) continue; const y = [0, 1, 2].map((e) => P[m.index[i + e] * 3 + 1]); for (let b = Math.floor((Math.min(...y) - 0.03) / 0.04); b <= Math.floor((Math.max(...y) + 0.03) / 0.04); b++) (bands.get(b) ?? bands.set(b, []).get(b)!).push(m.index[i], m.index[i + 1], m.index[i + 2]); }
    // the cloth sampled at each triangle's centre and its three half-way points, along the cloth's normal
    for (let i = 0; i < tri.length; i += 3) for (const [wa, wb, wc] of [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]]) {
      const [a1, b1, c1] = [tri[i], tri[i + 1], tri[i + 2]], mix = (X: ArrayLike<number>) => [0, 1, 2].map((k) => X[a1 * 3 + k] * wa + X[b1 * 3 + k] * wb + X[c1 * 3 + k] * wc), O = mix(P), D = mix(N), S = bands.get(Math.floor(O[1] / 0.04)); if (!S) continue;
      // (a lining or a fold under another layer of cloth is not in view: only the outermost cloth counts)
      const hit = (T: number[], max: number, facing = false) => { let best = Infinity; for (let q0 = 0; q0 < T.length; q0 += 3) {
        const A = T[q0] * 3, B = T[q0 + 1] * 3, C = T[q0 + 2] * 3; if (Math.abs(P[A + 1] - O[1]) > 0.15) continue;
        const e1 = [P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]], e2 = [P[C] - P[A], P[C + 1] - P[A + 1], P[C + 2] - P[A + 2]], p = [D[1] * e2[2] - D[2] * e2[1], D[2] * e2[0] - D[0] * e2[2], D[0] * e2[1] - D[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-14) continue;
        const t = [O[0] - P[A], O[1] - P[A + 1], O[2] - P[A + 2]], u = (t[0] * p[0] + t[1] * p[1] + t[2] * p[2]) / det; if (u < 0 || u > 1) continue;
        const q = [t[1] * e1[2] - t[2] * e1[1], t[2] * e1[0] - t[0] * e1[2], t[0] * e1[1] - t[1] * e1[0]], w = (D[0] * q[0] + D[1] * q[1] + D[2] * q[2]) / det; if (w < 0 || u + w > 1) continue;
        const d = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; // (skin seen through cloth faces the same way as the cloth: a lining faces the skin)
        if (facing) { const v = T[q0] * 3; if (N[v] * D[0] + N[v + 1] * D[1] + N[v + 2] * D[2] < 0.3) continue; }
        if (d > 0.0003 && d < max) best = Math.min(best, d); } return best; };
      const sk = hit(S, 0.03, true); if (sk === Infinity || hit(tri, 0.06) < 0.06) continue;
      bad++; ys.push(O[1] / a.stature);
    }
    const k = `${kc?.id ?? 'ours'} ${a.sex < 0.5 ? 'w' : 'm'}${kc ? '' : ` ${o.outer?.kind ?? o.top.kind}`}`, e = by.get(k) ?? { n: 0, bad: 0, pts: 0, max: 0, y: [] }; e.n++; if (bad > 0) e.bad++; e.pts += bad; e.max = Math.max(e.max, bad); e.y.push(...ys); by.set(k, e);
  }
  let N0 = 0, B0 = 0; for (const e of by.values()) { N0 += e.n; B0 += e.bad; }
  console.log(`LOD ${lod}: skin through the top on ${B0} of ${N0}`);
  for (const [k, e] of [...by].sort((x, y) => y[1].pts - x[1].pts).slice(0, 16)) { e.y.sort((x, y) => x - y); console.log(`  ${k.padEnd(44)} ${e.bad}/${e.n}  points mean ${(e.pts / e.n).toFixed(1)} max ${e.max}  height/stature ${e.y.length ? `${e.y[0].toFixed(2)}..${e.y[e.y.length - 1].toFixed(2)}` : '-'}`); }
}
