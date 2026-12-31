/**
 * A few bodies that cast everyone's shadow: npx tsx tools/crowd/bake/shadow.ts <pool dir> [--k 6] [--tris 360]
 * People are grouped by outline (width and depth at 14 heights, as a share of their own height; skirts apart from trousers, their
 * walk uses other bones), the most typical one of each group is simplified and pulled in by INSET, so it stays inside the body it
 * stands for and does not shade it. Writes sh<n>.bin and, in pool.json, `shadows` and per person `sh` (which) and `H` (height).
 */
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';
import { BodyModel } from '../../../src/characters/body/BodyModel';
import { AnimLibrary } from '../../../src/characters/anim/AnimLibrary';
import { registerAuthored } from '../../../src/characters/anim/authored';
import { formatReady } from '../../../src/characters/format';
import { computeTemplate } from '../../../src/characters/crowd/templateBuild';
import { generateAppearance } from '../../../src/characters/body/appearance';
import { generateOutfit } from '../../../src/characters/wardrobe/outfit';
import { onSkirtBones, packMesh, unpackMesh, type BakedPerson, type BakedMesh } from '../../../src/characters/crowd/bakedPool';
import { CROWD_INDEX } from '../../../src/characters/crowd/bake';
import { JOINT_INDEX as JI } from '../../../src/characters/rig';

const args = process.argv.slice(2), dir = path.resolve(args[0]), arg = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d), K = +arg('--k', '6'), TRIS = +arg('--tris', '360'), INSET = 0.025, N = 14;
const file = path.join(dir, 'pool.json'), pool = JSON.parse(fs.readFileSync(file, 'utf8')) as { w: number; h: number; people: (BakedPerson & { sh?: number; H?: number })[]; shadows?: unknown };
const buf = (f: string) => { const b = fs.readFileSync(path.join(dir, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; };
const PEL = CROWD_INDEX[JI.pelvis], TL = CROWD_INDEX[JI.thigh_l], TR = CROWD_INDEX[JI.thigh_r], ARM = new Set(['upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r'].map((n) => CROWD_INDEX[JI[n]]));
const P = pool.people.map((p) => {
  const m = unpackMesh(buf(`${p.i}.bin`), p.verts), n = p.verts; let H = 0, cloth = 0, hem = 9; for (let v = 0; v < n; v++) if (!m.held![v]) H = Math.max(H, m.pos[v * 3 + 1]);
  const f = new Float32Array(N * 2); for (let v = 0; v < n; v++) { const o = v * 4; if (m.ji[o] === PEL && m.ji[o + 1] === TL && m.ji[o + 2] === TR && m.ji[o + 3] === PEL && m.jw[o + 1] + m.jw[o + 2] > 0.05) { cloth++; hem = Math.min(hem, m.pos[v * 3 + 1]); } let a = 0; for (let c = 1; c < 4; c++) if (m.jw[o + c] > m.jw[o + a]) a = c; if (m.held![v] || ARM.has(m.ji[o + a])) continue; const k = Math.min(N - 1, Math.floor(m.pos[v * 3 + 1] / H * N)); f[k] = Math.max(f[k], Math.abs(m.pos[v * 3]) / H); f[N + k] = Math.max(f[N + k], Math.abs(m.pos[v * 3 + 2]) / H); }
  const a = generateAppearance(p.seed), o = generateOutfit(p.seed ^ 0x5bd1e995, { sex: a.sex, age: a.age, archetype: p.archetype }), coat = /trench|raincoat|overcoat/.test(o.outer?.kind ?? '');
  return { m, H, f, skirt: cloth > 30 && hem < 0.42 * H && !(coat && o.bottom.kind !== 'skirt') }; // (a long coat over trousers has a skirt's outline and trousers' legs) // (a man's jacket swings on such bones too, and ends at the hip)
});
const dist = (a: number, b: number) => { if (P[a].skirt !== P[b].skirt) return 1e3; let s = 0; for (let k = 0; k < N * 2; k++) s += (P[a].f[k] - P[b].f[k]) ** 2; return Math.sqrt(s / (N * 2)); };
// k-medoids: half the groups for trousers, half for skirts; the best of 60 starts (seeded: the same pool gives the same bodies)
const all = P.map((_, k) => k), near = (k: number, M: number[]) => M.reduce((b, m, i) => (dist(k, m) < dist(k, M[b]) ? i : b), 0); let seed = 7; const rnd = (n: number) => Math.floor((seed = (seed * 16807) % 2147483647) / 2147483647 * n);
const cluster = (list: number[], k: number) => {
  let best: number[] = [], bc = Infinity;
  for (let start = 0; start < 60; start++) {
    const M: number[] = []; while (M.length < Math.min(k, list.length)) { const c = list[rnd(list.length)]; if (!M.includes(c)) M.push(c); }
    for (let it = 0; it < 30; it++) { let moved = false; M.map((_, i) => list.filter((q) => near(q, M) === i)).forEach((g, i) => { const cost = (c: number) => g.reduce((t, q) => t + dist(q, c) ** 2, 0), b = g.reduce((x, q) => (cost(q) < cost(x) ? q : x), M[i]); if (b !== M[i]) { M[i] = b; moved = true; } }); if (!moved) break; }
    const c = list.reduce((t, q) => t + dist(q, M[near(q, M)]) ** 2, 0); if (c < bc) { bc = c; best = M; }
  }
  return best;
};
const med = [...cluster(all.filter((k) => !P[k].skirt), Math.ceil(K / 2)), ...cluster(all.filter((k) => P[k].skirt), Math.floor(K / 2))];
// the game puts skirts on the walk's skirt bones by the outfit: the outline must agree with it
P.forEach((p, k) => { const w = pool.people[k], a = generateAppearance(w.seed), o = generateOutfit(w.seed ^ 0x5bd1e995, { sex: a.sex, age: a.age, archetype: w.archetype }); if ((o.bottom.kind === 'skirt') !== p.skirt) throw new Error(`person ${w.i}: outfit ${o.bottom.kind}, outline ${p.skirt ? 'skirt' : 'trousers'}`); });
await MeshoptSimplifier.ready; await formatReady();
const rd = (f: string) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }, model = new BodyModel(rd('public/characters/body.bin')), lib = new AnimLibrary(); lib.addContainer(rd('public/characters/anims.bin')); registerAuthored(lib);
pool.shadows = med.map((k, s) => {
  const { m, H, skirt } = P[k], n = m.cut.length, key = new Map<string, number>(), to = new Int32Array(n), pos: number[] = [], nrm: number[] = [], src: number[] = [];
  // welded by position and bones: the picture's seams mean nothing here
  for (let v = 0; v < n; v++) { const q = `${[0, 1, 2].map((c) => Math.round(m.pos[v * 3 + c] * 2e3))}|${m.ji.slice(v * 4, v * 4 + 4)}`; let t = key.get(q); if (t === undefined) { t = src.length; key.set(q, t); src.push(v); pos.push(...m.pos.slice(v * 3, v * 3 + 3)); nrm.push(0, 0, 0); } to[v] = t; for (let c = 0; c < 3; c++) nrm[t * 3 + c] += m.nrm[v * 3 + c]; }
  const idx: number[] = []; for (let t = 0; t < m.idx.length; t += 3) { const [a, b, c] = [to[m.idx[t]], to[m.idx[t + 1]], to[m.idx[t + 2]]]; if (a !== b && b !== c && a !== c && !m.held![m.idx[t]]) idx.push(a, b, c); }
  const fp = Float32Array.from(pos); let [out] = MeshoptSimplifier.simplify(Uint32Array.from(idx), fp, 3, TRIS * 3, 0.1, ['Permissive', 'Prune']); if (out.length > TRIS * 3 * 1.3) [out] = MeshoptSimplifier.simplifySloppy(Uint32Array.from(idx), fp, 3, null, TRIS * 3, 0.1);
  const used = [...new Set(out)], at = new Map(used.map((v, i) => [v, i])), M = used.length, o = { pos: new Float32Array(M * 3), nrm: new Float32Array(M * 3), uv: new Float32Array(M * 2), ji: new Float32Array(M * 4), jw: new Float32Array(M * 4), cut: new Float32Array(M), idx: Uint16Array.from(out, (v) => at.get(v)!) } as BakedMesh;
  used.forEach((v, i) => { const l = Math.hypot(nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]) || 1; for (let c = 0; c < 3; c++) { o.nrm[i * 3 + c] = nrm[v * 3 + c] / l; const y0 = c === 1 && pos[v * 3 + 1] < 0.12; /* soles stay on the ground: feet and shadow meet */ o.pos[i * 3 + c] = pos[v * 3 + c] - (y0 ? 0 : o.nrm[i * 3 + c] * INSET); } for (let c = 0; c < 4; c++) { o.ji[i * 4 + c] = m.ji[src[v] * 4 + c]; o.jw[i * 4 + c] = m.jw[src[v] * 4 + c]; } });
  if (skirt) onSkirtBones(o, computeTemplate(model, lib, { i: 0, seed: pool.people[k].seed, kind: 'general', ctx: { archetype: pool.people[k].archetype }, police: false, actions: 0, kits: false } as never, () => undefined).skirt!);
  fs.writeFileSync(path.join(dir, `sh${s}.bin`), packMesh(o)); return { of: pool.people[k].i, seed: pool.people[k].seed, archetype: pool.people[k].archetype, verts: M, tris: o.idx.length / 3, H: +H.toFixed(4), skirt };
});
pool.people.forEach((p, k) => { p.sh = near(k, med); p.H = +P[k].H.toFixed(4); });
fs.writeFileSync(file, JSON.stringify(pool));
console.log((pool.shadows as object[]).map((s, i) => JSON.stringify({ ...s, people: pool.people.filter((p) => p.sh === i).length, sex: pool.people.filter((p) => p.sh === i && p.sex < 0.5).length + ' women', worst_cm: +(100 * 1.7 * Math.max(...all.filter((k) => near(k, med) === i).map((k) => dist(k, med[i])))).toFixed(1) })).join('\n'));
