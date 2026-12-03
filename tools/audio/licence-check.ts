/**
 * Licence gate for every third-party audio file in the build (public/audio/rec, public/audio/engines):
 *  - each file is listed in its index with a source URL, an author and a licence from the allowed set (CC0 1.0 or
 *    public domain; never NC, ND or anything unclear), and every listed file exists;
 *  - every source URL appears in docs/licenses/ASSETS.md;
 *  - with --online, each source page is fetched (throttled) and must link the CC0 deed.
 *   npx tsx tools/audio/licence-check.ts [--online]
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const ALLOWED = /^(CC0 1\.0|Public domain)$/;
const assets = readFileSync('docs/licenses/ASSETS.md', 'utf8');
const srcs: { url: string; author: string; licence: string; where: string }[] = []; const listed = new Set<string>();
const recIdx = 'public/audio/rec/rec.json';
if (existsSync(recIdx)) for (const [fam, e] of Object.entries(JSON.parse(readFileSync(recIdx, 'utf8')) as Record<string, any>)) {
  for (const v of e.variants) for (const f of [v.opus, v.aac]) { listed.add(`public/${f}`); if (!existsSync(`public/${f}`)) fail(`${fam}: ${f} missing`); }
  if (!e.sources?.length) fail(`${fam}: no source`); for (const s of e.sources ?? []) srcs.push({ url: s.url, author: s.author, licence: s.licence, where: fam });
}
const engIdx = 'public/audio/engines/engines.json';
if (existsSync(engIdx)) for (const [cls, e] of Object.entries(JSON.parse(readFileSync(engIdx, 'utf8')) as Record<string, any>)) { for (const f of [e.opus, e.aac]) { listed.add(`public/${f}`); if (!existsSync(`public/${f}`)) fail(`${cls}: ${f} missing`); } srcs.push({ url: e.source.url, author: e.source.author, licence: e.source.licence, where: `engine ${cls}` }); }
for (const d of ['public/audio/rec', 'public/audio/engines']) if (existsSync(d)) for (const f of readdirSync(d)) if (/\.(webm|m4a|mp3|wav|ogg|flac)$/.test(f) && !listed.has(`${d}/${f}`)) fail(`${d}/${f} is in the build but in no index`);
const uniq = [...new Map(srcs.map((s) => [s.url, s])).values()];
for (const s of uniq) { if (!s.url || !s.author) fail(`${s.where}: source without URL or author`); if (!ALLOWED.test(s.licence ?? '')) fail(`${s.where}: licence "${s.licence}" not allowed`); if (!assets.includes(s.url.replace(/^https:\/\//, ''))) fail(`${s.where}: ${s.url} not in docs/licenses/ASSETS.md`); }
console.log(`${listed.size} files from ${uniq.length} sources; licences: ${[...new Set(uniq.map((s) => s.licence))].join(', ')}`);
if (process.argv.includes('--online')) for (const s of uniq) {
  // Freesound rate-limits bursts (HTTP 429): retry a page up to 4 times with a growing pause; only a page that was
  // fetched (200) and doesn't link the CC0 deed is a licence failure.
  let page = '', code = '';
  for (let k = 0; k < 4; k++) { spawnSync('sleep', [String(5 + k * 15)]); const r = spawnSync('curl', ['-sS', '--max-time', '25', '-w', '\n%{http_code}', s.url], { encoding: 'utf8' }); const out = r.stdout ?? ''; code = out.slice(out.lastIndexOf('\n') + 1).trim(); page = out.slice(0, out.lastIndexOf('\n')); if (code === '200') break; }
  const ok = code === '200' && /creativecommons\.org\/publicdomain\/zero\/1\.0/.test(page); console.log(`  ${ok ? 'CC0' : code === '200' ? 'NOT CC0' : `HTTP ${code}`}  ${s.url}`);
  if (!ok) fail(code === '200' ? `${s.url}: page does not link the CC0 deed` : `${s.url}: could not be fetched (HTTP ${code}) after 4 tries`);
}
console.log(fails ? `licence check FAILED (${fails})` : 'licence check passed'); if (fails) process.exit(1);
