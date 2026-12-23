// Vertex shades per triangle for one shared index pattern: today's crowd bodies as single triangle strips vs unrolled vs indexed.
// npx tsx tools/crowd/bench/strips.mts [people]
import fs from 'node:fs'; import path from 'node:path';
const G = path.resolve(import.meta.dirname, '../../..');
(globalThis as any).fetch = async (u: string) => { const b = fs.readFileSync(u.replace(/^file:/, '')); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const { BodyModel } = await import('../../../src/characters/body/BodyModel'), { generateAppearance, dutyFit } = await import('../../../src/characters/body/appearance'), { generateOutfit } = await import('../../../src/characters/wardrobe/outfit');
const { assemble } = await import('../../../src/characters/build/assemble'), { prepareLod } = await import('../../../src/characters/crowd/lodPrep'), { hash2 } = await import('../../../src/characters/util/rng');
const body = await BodyModel.load('file:' + G + '/public/characters/body.bin');

/** greedy: walk from an unused triangle over shared edges, trying the three starts; join strips with repeated vertices, parity kept */
export function stripify(ix: ArrayLike<number>): number[] {
  const n = ix.length / 3, edge = new Map<string, number[]>(), used = new Uint8Array(n), k = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) { const q = k(ix[t * 3 + e], ix[t * 3 + (e + 1) % 3]); (edge.get(q) ?? edge.set(q, []).get(q)!).push(t); }
  const free = (t: number) => { let c = 0; for (let e = 0; e < 3; e++) for (const o of edge.get(k(ix[t * 3 + e], ix[t * 3 + (e + 1) % 3]))!) if (o !== t && !used[o]) c++; return c; };
  const walk = (t: number, r: number) => { const s = [ix[t * 3 + r], ix[t * 3 + (r + 1) % 3], ix[t * 3 + (r + 2) % 3]], tr = [t], seen = new Set([t]);
    for (;;) { const a = s[s.length - 2], b = s[s.length - 1], odd = s.length % 2 === 1; let hit = -1, v = -1;
      for (const o of edge.get(k(a, b)) ?? []) { if (used[o] || seen.has(o)) continue; for (let e = 0; e < 3; e++) { const p = ix[o * 3 + e], q = ix[o * 3 + (e + 1) % 3]; if (odd ? p === b && q === a : p === a && q === b) { hit = o; v = ix[o * 3 + (e + 2) % 3]; } } if (hit >= 0) break; }
      if (hit < 0) return { s, tr }; s.push(v); tr.push(hit); seen.add(hit); } };
  const out: number[] = []; let left = n, from = 0;
  while (left) { while (used[from]) from++; let t = from, bestF = 9; for (let q = from, c = 0; q < n && c < 24; q++) if (!used[q]) { c++; const f = free(q); if (f < bestF) { bestF = f; t = q; } }
    const w = [0, 1, 2].map((r) => walk(t, r)).sort((a, b) => b.tr.length - a.tr.length)[0]; for (const q of w.tr) used[q] = 1; left -= w.tr.length;
    if (out.length) { out.push(out[out.length - 1], w.s[0]); if (out.length % 2) out.push(w.s[0]); } out.push(...w.s); }
  return out;
}
const key = (a: number, b: number, c: number) => { const m = Math.min(a, b, c); return m === a ? `${a},${b},${c}` : m === b ? `${b},${c},${a}` : `${c},${a},${b}`; };
/** misses of a 16-entry FIFO, over the shared pattern (corner ids) or a mesh's own indices */
const misses = (ix: number[]) => { const q: number[] = []; let m = 0; for (const v of ix) if (!q.includes(v)) { m++; q.push(v); if (q.length > 16) q.shift(); } return m; };
if (process.argv[2]?.endsWith('.json')) { // baked bodies: a list of index arrays
  const L = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')).idx as number[]); let T = 0, a = 0, b = 0, u = 0;
  for (const ix of L) { const st = stripify(ix), pat: number[] = []; for (let c = 0; c + 2 < st.length; c++) pat.push(c, c + 1, c + 2); T += ix.length / 3; a += misses(pat); b += misses(ix); u += new Set(ix).size; }
  console.log(JSON.stringify({ baked: L.length, meanTris: Math.round(T / L.length), stripSharedPattern: +(a / T).toFixed(2), ownIndexBuffer: +(b / T).toFixed(2), uniqueVerts: +(u / T).toFixed(2) })); process.exit(0);
}
const N = +(process.argv[2] ?? 12), sum = { tris: 0, strip: 0, ownIdx: 0, verts: 0 }, lens: number[] = [];
for (let i = 0; i < N; i++) {
  const seed = hash2(0x7e3a, i * 7919 + 17), a0 = generateAppearance(seed), o = generateOutfit(seed ^ 0x5bd1e995, { sex: a0.sex, age: a0.age, archetype: 'commuter' }), a = dutyFit(a0, o.uniform);
  const m = assemble(body, body.evaluate({ ...a.body, stature: a.stature }), a, o, 2), { g } = await prepareLod(m.main, m.hair, 3000, { mid: 3000, far: 300, err: 0.01 });
  // same position and same attributes only: seams stay split, as drawn
  const ix = Array.from(g.index), s = stripify(ix), T = ix.length / 3, want = new Map<string, number>(); let good = 0;
  for (let t = 0; t < T; t++) { const q = key(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]); want.set(q, (want.get(q) ?? 0) + 1); }
  const pat: number[] = []; for (let c = 0; c + 2 < s.length; c++) { const [x, y, z] = c % 2 ? [s[c + 1], s[c], s[c + 2]] : [s[c], s[c + 1], s[c + 2]]; pat.push(...(c % 2 ? [c + 1, c, c + 2] : [c, c + 1, c + 2])); if (x === y || y === z || x === z) continue; const q = key(x, y, z), w = want.get(q) ?? 0; if (!w) throw new Error('strip made a triangle the mesh does not have'); want.set(q, w - 1); good++; }
  if (good !== T) throw new Error(`strip lost ${T - good} of ${T}`);
  sum.tris += T; sum.strip += misses(pat); sum.ownIdx += misses(ix); sum.verts += new Set(ix).size; lens.push(s.length);
}
console.log(JSON.stringify({ people: N, meanTris: Math.round(sum.tris / N), shadesPerTri: { unrolled: 3, stripSharedPattern: +(sum.strip / sum.tris).toFixed(2), ownIndexBuffer: +(sum.ownIdx / sum.tris).toFixed(2), uniqueVerts: +(sum.verts / sum.tris).toFixed(2) }, stripLen: { min: Math.min(...lens), max: Math.max(...lens) } }));
