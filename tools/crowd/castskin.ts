/** How far each written character's clothes are from their own skin (Lab), every wardrobe of theirs: who could seem undressed on Low? npx tsx tools/crowd/castskin.ts [least] */
import fs from 'node:fs';
import { castBuild } from '../../src/characters/cast';
import { apart, linOf } from '../../src/characters/wardrobe/dye';

const LEAST = +(process.argv[2] ?? 17); let n = 0; const seen = new Set<string>(), rows: [number, string][] = [];
for (const f of [...fs.readdirSync('content/cast').map((x) => `content/cast/${x}`), 'content/cast_side.json', 'content/cast_service.json'].filter((x) => x.endsWith('.json') && fs.existsSync(x))) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const e of (Array.isArray(j) ? j : j.characters ?? j.entries ?? j.cast ?? Object.values(j)) as any[]) {
    if (!e?.id || seen.has(e.id)) continue; seen.add(e.id); const b = castBuild(e) as any, skin = b.appearance.skin.tone;
    for (const [set, o] of [['default', b.outfit], ...Object.entries(b.wardrobeSets ?? {}).filter(([k]) => k !== 'default').map(([k, g]) => [k, (g as (seed: number) => unknown)(0)])] as [string, any][]) {
      if (!o?.top) continue; n++; const d = (c: string) => apart(linOf(c), linOf(skin)), r = { upper: d((o.outer ?? o.top).fabric.color), inner: o.outer ? d(o.top.fabric.color) : 99, lower: d(o.bottom.fabric.color), shoes: d(o.shoes.color) }, bad = Object.entries(r).filter(([, v]) => v < LEAST);
      if (bad.length) rows.push([Math.min(r.upper, r.lower), `${e.id} ${set}: ${bad.map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')} (skin ${skin}, ${(o.outer ?? o.top).fabric.color} / ${o.bottom.fabric.color} / ${o.shoes.color})`]);
    }
  }
}
rows.sort((a, b) => a[0] - b[0]); for (const [, t] of rows) console.log(t); console.log(`${rows.length} of ${n} wardrobes, ${seen.size} characters, something nearer than ${LEAST}`);
