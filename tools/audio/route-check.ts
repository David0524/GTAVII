/**
 * Route call-outs, stitched (src/audio/dialogue/routeCalls.ts), measured:
 *  A. Coverage: for every context, every speaker it can have, every templated line and every street or avenue name the
 *     UI can put in its slot, all fragments are rendered (the voice manifest has them). Untemplated lines are rendered whole.
 *  B. Runtime: five calls as the UI sends them (one with its slot twice) play stitched (not the placeholder voice) and are audible.
 *   npx tsx tools/audio/route-check.ts
 */
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { voiceKey } from '../../src/audio/dialogue/voiceKey';
import { type CallLine, slotEmotion, slotName, speakersFor, splitCall } from '../../src/audio/dialogue/routeCalls';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const files = JSON.parse(readFileSync('public/audio/voice_kokoro/manifest.json', 'utf8')).files as Record<string, unknown>;
const rc = JSON.parse(readFileSync('public/content/barks/route_calls.json', 'utf8')); const lines: CallLine[] = rc.lines; const table: Record<string, string> = rc.voiceByPassenger;
const names = [...new Set([...readFileSync('public/data/streets.json', 'utf8').matchAll(/"n":"([^"]+)"/g)].map((m) => m[1]).filter(Boolean))];
const slots = { street: [...new Set(names.filter((n) => !/Avenue|Broadway/.test(n)).map(slotName))], avenue: [...new Set(names.filter((n) => /Avenue|Broadway/.test(n)).map(slotName))] };
console.log('A. coverage');
let calls = 0, missing = 0; const miss: string[] = [];
for (const ctx of new Set(lines.map((l) => l.context))) {
  const spk = speakersFor(ctx, table), em = slotEmotion(ctx, lines); let n = 0;
  for (const s of spk) for (const l of lines.filter((x) => x.context === ctx)) {
    const sp = splitCall(l.text);
    if (!sp) { calls++; n++; if (!files[voiceKey(s, l.emotion ?? 'neutral', l.text)]) { missing++; miss.push(`${s} "${l.text}"`); } continue; }
    for (const v of slots[sp.slot]) { calls++; n++; const need = [...sp.parts.filter(Boolean).map((p) => voiceKey(s, l.emotion ?? 'neutral', p)), voiceKey(s, em, v)]; if (need.some((k) => !files[k])) { missing++; if (miss.length < 8) miss.push(`${s} "${l.text}" / ${v}`); } }
  }
  console.log(`  ${ctx.padEnd(13)} ${spk.length} speaker(s) [${spk.join(', ')}], ${n} distinct calls`);
}
console.log(`  ${calls - missing}/${calls} calls fully rendered${miss.length ? '; missing e.g. ' + miss.join('; ') : ''}`); if (missing) fail('fragments missing');

console.log('B. runtime: five calls as the UI sends them (one with its slot twice)');
const server = await createServer({ server: { port: 5218, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
const b = await chromium.launch(); const page = await b.newPage(); await page.goto('http://127.0.0.1:5218/?audio=offline'); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
const ev = [{ t: 1, play: 'route:fare|Left on Thirty-First.' }, { t: 4, play: 'route:cabbie|' + lines.find((l) => l.context === 'cabbie' && l.text.includes('{avenue}'))!.text.replace('{avenue}', 'Eighth Avenue') }, { t: 8, play: 'route:emergency|Left on Ninth Avenue. Stay awake, Artie. Left!' }, { t: 12, play: 'route:odessa|' + lines.find((l) => l.context === 'odessa' && l.text.includes('{street}'))!.text.replace('{street}', 'Thirty-Fourth') }, { t: 16, play: 'route:nick|Right on Sixth Avenue. Everybody gets paid on Sixth Avenue.' }];
// As the UI does when a fare boards: each call's voice starts loading at t = 0.2 s (preloadRoute).
const pre = [...new Set(ev.map((e) => e.play.split('|')[0].slice(6)))].map((v) => ({ t: 0.2, play: 'routepre:' + v }));
const r = await page.evaluate((e) => (window as any).__T74AUDIO.render('side_3am', { seconds: 20, still: true, content: true, only: '^dlg\\.', events: e }), [...pre, ...ev]);
const buf = Buffer.from(r.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
const lv = [1, 4, 8, 12, 16].map((t) => { let s = 0, n = 0; for (let i = Math.floor(t * r.sr) * 2; i < Math.floor((t + 2.5) * r.sr) * 2; i++) { s += f[i] * f[i]; n++; } return 10 * Math.log10(s / n + 1e-14); });
console.log(`  ${ev.map((e) => e.play.split('|')[1]).join(' / ')}`);
console.log(`  stitched ${r.stats.route.stitched}, placeholder ${r.stats.route.placeholder}; level in the 2.5 s after each: ${lv.map((x) => x.toFixed(1)).join(', ')} dB`);
if (r.stats.route.stitched !== 5) fail('every call should be stitched'); if (lv.some((x) => x < -60)) fail('a call is silent');
await b.close(); await server.close();
console.log(fails ? `route check FAILED (${fails})` : 'route check passed'); if (fails) process.exit(1);
