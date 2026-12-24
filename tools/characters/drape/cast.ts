/** What the main cast wears, as built: npx tsx tools/characters/drape/cast.ts [out.json] */
import fs from 'node:fs';
const { castBuild } = await import('../../../src/characters/cast.ts'); const out: any[] = [];
for (const f of ['cast_principals', 'cast_secondary', 'cast_side']) for (const e of JSON.parse(fs.readFileSync(`src/characters/test/fixtures/${f}.json`, 'utf8'))) {
  const b = castBuild(e), a = b.appearance, sets = Object.keys(b.wardrobeSets ?? {}).filter((k) => k !== 'default');
  for (const s of sets.length ? sets : ['default']) { const o = b.wardrobeSets![s](0); out.push({ file: f, id: e.id, age: a.age, sex: a.sex < 0.5 ? 'f' : 'm', st: a.stature, wt: +a.body.macro.weight.toFixed(2), set: s, kit: o.modelled?.id ?? null, top: `${o.top.kind}/${o.top.collar}/sl${o.top.sleeve}${o.top.tucked ? '/tucked' : ''} ${o.top.fabric.color} ${o.top.fabric.pattern}`, bottom: `${o.bottom.kind} fl${o.bottom.flare} ${o.bottom.fabric.color} ${o.bottom.fabric.pattern}`, outer: o.outer ? `${o.outer.kind} ${o.outer.fabric.color} ${o.outer.fabric.pattern} open${o.outer.open}` : null, tie: o.tie?.color ?? null, uniform: o.uniform ?? null, dress: o.dress, text: e.appearance?.wardrobeByAct?.[s] ?? e.visual?.wardrobe ?? e.visual }); }
}
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
for (const x of out) console.log([x.id.replace('char.', ''), x.sex + x.age, x.st, x.wt, x.set, x.kit ?? 'OWN', x.uniform ?? '', x.dress ? 'DRESS' : '', x.top, '|', x.bottom, '|', x.outer ?? '-', x.tie ? 'tie' : '', '<<', typeof x.text === 'string' ? x.text.slice(0, 110) : ''].join(' '));
