/**
 * Trouser hems over the street: half the way round the cloth 3 cm above the ankle's lowest cloth (cm, "laid flat"), by cut and by kit or own piece.
 *   npx tsx tools/characters/hems.ts [--n 300] [--q oldcut]
 */
import fs from 'node:fs';
const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
if (opt('q', '')) (globalThis as { location?: unknown }).location = { search: `?${opt('q', '')}` };
(globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const { BodyModel } = await import('../../src/characters/body/BodyModel.ts'), { formatReady } = await import('../../src/characters/format.ts'), { loadGarmentData } = await import('../../src/characters/build/rbGarment.ts');
const { generateAppearance, dutyFit } = await import('../../src/characters/body/appearance.ts'), { generateOutfit } = await import('../../src/characters/wardrobe/outfit.ts'), { kitFor } = await import('../../src/characters/wardrobe/kits.ts');
const { assemble } = await import('../../src/characters/build/assemble.ts'), { KIND } = await import('../../src/characters/build/MeshBuilder.ts');
await formatReady();
const b = fs.readFileSync('public/characters/body.bin'), body = new BodyModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), kits = new Map<string, Awaited<ReturnType<typeof loadGarmentData>>>();
const out = new Map<string, number[]>(), cuts: Record<string, number> = {}; let men = 0;
for (let seed = 1, c = 0; c < +opt('n', '300'); seed++) {
  const a0 = generateAppearance(seed), o = generateOutfit(seed ^ 0x5bd1e995, { sex: a0.sex, age: a0.age }), a = dutyFit(a0, o.uniform); if (o.dress || (o.bottom.kind !== 'trousers' && o.bottom.kind !== 'jeans')) continue; c++; if (a.sex > 0.5) men++;
  const kc = kitFor(o, a.sex, seed), cut = o.bottom.flare < 0.012 ? 'straight' : o.bottom.flare < 0.032 ? 'slight' : 'wide'; cuts[cut] = (cuts[cut] ?? 0) + 1;
  if (kc && !kits.has(kc.id)) kits.set(kc.id, await loadGarmentData('public/characters/rbg/', kc.id));
  const m = assemble(body, body.evaluate({ ...a.body, stature: a.stature }), a, o, 1, false, { ...(kc ? { kit: { g: kits.get(kc.id)!, lod: 1, keep: kc.keep, style: kc.style, colour: () => null } } : {}), noStrands: true } as never).main, P = m.position, x0 = m.position.length ? 0 : 0;
  const cloth = (v: number) => m.m1[v * 4] === KIND.cloth && m.slot[v] === 2 && P[v * 3] > x0; let lo = Infinity;
  for (let i = 0; i < m.index.length; i += 3) if (cloth(m.index[i])) lo = Math.min(lo, P[m.index[i] * 3 + 1]);
  // the slice through the outermost cloth: its convex hull's length
  const y = lo + 0.03, pts: number[][] = [];
  for (let i = 0; i < m.index.length; i += 3) { const t = [m.index[i], m.index[i + 1], m.index[i + 2]]; if (!t.every(cloth)) continue; for (let e = 0; e < 3; e++) { const p = t[e] * 3, q = t[(e + 1) % 3] * 3, u = (y - P[p + 1]) / (P[q + 1] - P[p + 1]); if (u >= 0 && u <= 1) pts.push([P[p] + (P[q] - P[p]) * u, P[p + 2] + (P[q + 2] - P[p + 2]) * u]); } }
  if (pts.length < 6) continue; pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o2: number[], p: number[], q: number[]) => (p[0] - o2[0]) * (q[1] - o2[1]) - (p[1] - o2[1]) * (q[0] - o2[0]);
  const half = (s: number[][]) => { const h: number[][] = []; for (const p of s) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, H = [...half(pts), ...half([...pts].reverse())];
  let len = 0; for (let i = 0; i < H.length; i++) { const p = H[i], q = H[(i + 1) % H.length]; len += Math.hypot(p[0] - q[0], p[1] - q[1]); }
  const k = `${cut.padEnd(9)}${kc ? 'kit' : 'own'} ${a.sex > 0.5 ? 'men' : 'women'}`; (out.get(k) ?? out.set(k, []).get(k)!).push(len * 50);
}
console.log(`cuts ${JSON.stringify(cuts)}, ${men} men`);
for (const [k, v] of [...out].sort()) { v.sort((p, q) => p - q); console.log(`  ${k.padEnd(22)} ${String(v.length).padStart(4)}   median ${v[v.length >> 1].toFixed(1)}   ${v[Math.floor(v.length * 0.1)].toFixed(1)} to ${v[Math.floor(v.length * 0.9)].toFixed(1)} cm`); }
