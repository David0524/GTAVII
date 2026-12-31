/**
 * The project's rule: no child characters anywhere, including by sound. This check fails if any child voice could
 * reach the mix:
 *  1. Source: the crowd generator (t74-walla) has no child mode or `child` parameter, and the ambience no kids bed.
 *  2. Runtime: park and crowd scenes by day instantiate walla talkers, and every one is adult (f0 <= 250 Hz,
 *     formant scale <= 1.15; the talkers report themselves to stats.ambience.walla).
 *  3. Casting: no speaker in the rendered-voice manifest, the cast files or tools/audio/casting.json is under 18,
 *     and no speaker id names a child.
 *   npx tsx tools/audio/no-child-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const CHILDISH = /\b(child|children|kid|kids|boy|girl|baby|toddler|infant|schoolkid)\b|[._](kid|child|boy|girl|baby)s?\b/i;

console.log('1. source');
{
  const proc = readFileSync('src/audio/worklets/processors.ts', 'utf8'), amb = readFileSync('src/audio/world/ambience.ts', 'utf8');
  // Code only (comments state the rule itself).
  const walla = proc.slice(proc.indexOf('class Talker'), proc.indexOf("registerProcessor('t74-walla'")).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const hits = [...walla.matchAll(/\bchild\w*/gi)].map((m) => m[0]);
  console.log(`  t74-walla / Talker: ${hits.length ? hits.join(', ') : 'no child mode or parameter'}`); if (hits.length) fail('child mode in the crowd generator');
  const beds = [...amb.matchAll(/worklet\('t74-walla', '(\w+)'/g)].map((m) => m[1]);
  console.log(`  walla beds: ${beds.join(', ')}`); if (beds.some((b) => /kid|child/i.test(b))) fail('a kids bed');
}

console.log('2. runtime: every crowd talker instantiated is adult');
{
  const server = await createServer({ server: { port: 5214, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); const page = await b.newPage(); await page.goto('http://127.0.0.1:5214/?audio=offline');
  await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  for (const id of ['bryant_noon', 'bryant_edge', 'herald_rush', 'avenue_2pm', 'deuce_night']) {
    const w = await page.evaluate((i) => (window as any).__T74AUDIO.render(i, { seconds: 4, still: true, only: '^$' }).then((r: any) => r.stats.ambience.walla), id);
    console.log(`  ${id.padEnd(12)} ${w.n} talkers, highest f0 ${w.maxF0.toFixed(0)} Hz, largest formant scale ${w.maxScale.toFixed(2)}`);
    if (w.n === 0) fail(`${id}: no talkers reported (the check would be blind)`); if (w.maxF0 > 250 || w.maxScale > 1.15) fail(`${id}: a child-range voice`);
  }
  await b.close(); await server.close();
}

console.log('3. casting');
{
  const speakers = new Set<string>();
  const man = 'public/audio/voice_kokoro/manifest.json'; if (existsSync(man)) for (const f of Object.values(JSON.parse(readFileSync(man, 'utf8')).files ?? {}) as { speaker: string }[]) speakers.add(f.speaker);
  for (const k of Object.keys(JSON.parse(readFileSync('tools/audio/casting.json', 'utf8')).speakers ?? {})) speakers.add(k);
  const bad = [...speakers].filter((s) => CHILDISH.test(s)); console.log(`  ${speakers.size} speakers rendered or cast; child-like ids: ${bad.join(', ') || 'none'}`); if (bad.length) fail('child-like speaker ids');
  const dir = 'public/content'; const young: string[] = [];
  for (const f of existsSync(join(dir, 'cast')) ? readdirSync(join(dir, 'cast')).filter((x) => x.endsWith('.json')).map((x) => join(dir, 'cast', x)) : []) for (const c of JSON.parse(readFileSync(f, 'utf8'))) if (typeof c.age === 'number' && c.age < 18) young.push(`${c.id} (${c.age})`);
  for (const f of readdirSync(dir).filter((x) => /^cast.*\.json$/.test(x))) { const d = JSON.parse(readFileSync(join(dir, f), 'utf8')); for (const c of Array.isArray(d) ? d : d.cast ?? Object.values(d)) if (c && typeof c.age === 'number' && c.age < 18) young.push(`${c.id} (${c.age})`); }
  console.log(`  cast under 18: ${young.join(', ') || 'none'}`); if (young.length) fail('cast members under 18');
}
console.log(fails ? `no-child check FAILED (${fails})` : 'no-child check passed'); if (fails) process.exit(1);
