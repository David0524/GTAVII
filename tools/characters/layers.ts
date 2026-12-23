/** Layers through each other in standing, walking and seated poses: npx tsx tools/characters/layers.ts [--n 30] [--q oldfit] [seed|char.id ...] */
import fs from 'node:fs';
const args = process.argv.slice(2), take = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args.splice(i, 2)[1] : d; }, q = take('q', ''), N = +take('n', '30');
if (q) (globalThis as { location?: unknown }).location = { search: `?${q}` }; (globalThis as { fetch: unknown }).fetch = async (u: string) => new Response(fs.readFileSync(u));
const { init, layers } = await import('./lib/layers.ts'); await init(fs);
const sum = new Map<string, [number, number]>(); let bad = 0, all = 0;
for (const w of args.length ? args.map((x) => (/^\d+$/.test(x) ? +x : x)) : ['char.teddy_arce', 'char.nick_varelas', 'char.delphine_moore', ...Array.from({ length: N }, (_, i) => i + 1)]) {
  const r = await layers(w); all++; if (r.out.length) bad++; const best = new Map<string, (typeof r.out)[number]>(); for (const x of r.out) { const k = `${x.pose}: ${x.pair}`, b = best.get(k); if (!b || x.n > b.n) best.set(k, x); const s = sum.get(k) ?? [0, 0]; sum.set(k, [s[0] + 1, Math.max(s[1], x.worst)]); }
  console.log(`${r.who} (${r.covered} covered)${[...best].map(([k, x]) => `\n    ${k}: ${x.n} points, worst ${(x.worst * 1000).toFixed(0)} mm at ${x.y.toFixed(2)} m`).join('')}`);
}
console.log(`${bad} of ${all} people have something coming through`); for (const [k, [n, w]] of sum) console.log(`  ${k}: ${n} times, worst ${(w * 1000).toFixed(0)} mm`);
