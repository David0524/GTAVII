/**
 * Builds public/data/ui/licences.json: the full licence text of every third-party component that
 * ships in the game (runtime npm dependencies, fonts), read from the files themselves so the
 * credits screen can never drift from what's bundled. Run after dependency or font changes:
 *   npx tsx tools/ui/credits.ts
 * The human-written credits (people, datasets, attributions) live in src/ui/data/credits.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const out: { name: string; version: string; licence: string; text: string }[] = [];
for (const dep of Object.keys(pkg.dependencies)) {
  const dir = path.join(ROOT, 'node_modules', dep);
  const p = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const lf = fs.readdirSync(dir).find((f) => /^licen[cs]e/i.test(f));
  if (!lf) throw new Error(`no licence file in ${dep}`);
  out.push({ name: dep, version: p.version, licence: p.license, text: fs.readFileSync(path.join(dir, lf), 'utf8').trim() });
}
out.push({ name: 'Fonts: TeX Gyre Heros, Heros Cn, Schola, Cursor (subsets renamed T74 …), by B. Jackowski and J. M. Nowacki (GUST e-foundry)', version: 'latin subsets', licence: 'GUST Font License (LPPL 1.3c)', text: fs.readFileSync(path.join(ROOT, 'public/fonts/GUST-FONT-LICENSE.txt'), 'utf8').trim() });
out.push({ name: 'Font: Libre Franklin, The Libre Franklin Project Authors', version: 'latin subset, weights 500–900', licence: 'OFL-1.1', text: fs.readFileSync(path.join(ROOT, 'public/fonts/OFL-LibreFranklin.txt'), 'utf8').trim() });
// the other streams' shipped notices (licence obligations; register: docs/licenses/ASSETS.md)
const file = (name: string, version: string, licence: string, rel: string) => { const f = path.join(ROOT, rel); if (fs.existsSync(f)) out.push({ name, version, licence, text: fs.readFileSync(f, 'utf8').trim() }); else console.warn(`missing ${rel}`); };
file('Font: Liberation Sans', 'letters drawn into signs and props', 'OFL-1.1', 'public/fonts/OFL-Liberation.txt');
// run in the game though package.json lists them for the build (src/world/meshBuilder.ts, src/characters/crowd/)
for (const [n, f] of [['earcut', 'LICENSE'], ['meshoptimizer', 'LICENSE.md']]) file(n, JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', n, 'package.json'), 'utf8')).version, n === 'earcut' ? 'ISC' : 'MIT', `node_modules/${n}/${f}`);
file('Font: Patrick Hand', 'latin subset', 'OFL-1.1', 'public/fonts/OFL-PatrickHand.txt');
file('Font: Caveat', 'latin subset, weights 400–700', 'OFL-1.1', 'public/fonts/OFL-Caveat.txt');
file('Font: Cedarville Cursive', 'latin subset', 'OFL-1.1', 'public/fonts/OFL-Cedarville.txt');
file('Microsoft Rocketbox (heads, clothed bodies, motion capture)', 'characters build', 'MIT', 'public/characters/rb/LICENSE-Rocketbox.md');
file('ICT-FaceKit (USC Institute for Creative Technologies)', 'Light', 'MIT', 'public/characters/rb/LICENSE-ICT-FaceKit.md');
out.push({ name: '"Winter coat" by punkduck; "Elvs Male Shirt w/tie tucked1" by Elvaerwyn (MakeHuman community)', version: 'modified', licence: 'CC BY 3.0 / CC BY 4.0', text: 'Creative Commons Attribution. License: https://creativecommons.org/licenses/by/3.0/ and https://creativecommons.org/licenses/by/4.0/. Both garments are modified (refitted, recolored; the shirt is combined into the patrol uniform). The authors do not endorse this game.' });
out.push({ name: 'Basis Universal transcoder (Binomial LLC)', version: 'from three.js examples', licence: 'Apache-2.0', text: 'Copyright Binomial LLC. Licensed under the Apache License, Version 2.0: https://www.apache.org/licenses/LICENSE-2.0. Distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND.' });
fs.mkdirSync(path.join(ROOT, 'public/data/ui'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'public/data/ui/licences.json'), JSON.stringify(out));
console.log(out.map((o) => `${o.name}@${o.version} ${o.licence} (${o.text.length} chars)`).join('\n'));
