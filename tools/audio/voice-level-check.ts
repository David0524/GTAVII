/**
 * eSpeak vs Kokoro level in the real mix (oversight 2026-12-09): the same 12 story lines, each alone through the real
 * AudioSystem (home-theatre profile, dialogue stem only), once per voice set. Kokoro lines are rendered at -18 LUFS and
 * eSpeak at -20; the runtime trims each set by its manifest's target, so they should land together.
 * Pass: mean difference within +-1 dB, no line more than 2 dB off; every take a rendered line (not the placeholder).
 *   npx tsx tools/audio/voice-level-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { readFileSync, readdirSync } from 'node:fs';
import { measure } from './loudness';

let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
const lines: { speaker: string; emotion: string; text: string }[] = []; const seen = new Set<string>();
for (const f of readdirSync('public/content/dialogue').filter((f) => /^m0[1-9]_/.test(f)).sort()) { for (const l of JSON.parse(readFileSync(`public/content/dialogue/${f}`, 'utf8')).lines ?? []) { if (!l.text || !l.speaker || l.emotion === 'inner' || seen.has(l.speaker) || l.text.length < 40) continue; seen.add(l.speaker); lines.push({ speaker: l.speaker, emotion: l.emotion ?? 'neutral', text: l.text }); if (lines.length >= 12) break; } if (lines.length >= 12) break; }
async function main() {
  const server = await createServer({ server: { port: 5225, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); const page = await b.newPage(); await page.goto('http://127.0.0.1:5225/?audio=offline'); await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  const lvl = async (set: string, l: typeof lines[0]) => {
    const res = await page.evaluate(([s, ev]) => (window as any).__T74AUDIO.render('side_3am', { seconds: 9, still: true, only: '^dlg\\.', content: true, profile: 'homeTheatre', voiceSet: s, events: ev }), [set, [{ t: 0.5, play: `line:${l.speaker}|${l.text}|${l.emotion}` }]] as const);
    const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; }
    return { lufs: measure(L, R, res.sr).integrated, rendered: res.stats?.dialogue?.rendered ?? 0 };
  };
  console.log(`eSpeak vs Kokoro, ${lines.length} lines, dialogue stem (home theatre)`);
  const diffs: number[] = [];
  for (const l of lines) { const e = await lvl('espeak', l), k = await lvl('kokoro', l); const d = k.lufs - e.lufs; diffs.push(d);
    console.log(`  ${l.speaker.padEnd(26)} eSpeak ${e.lufs.toFixed(1)}  Kokoro ${k.lufs.toFixed(1)}  ${d >= 0 ? '+' : ''}${d.toFixed(1)} dB${e.rendered && k.rendered ? '' : '  (placeholder played!)'}`);
    if (!e.rendered || !k.rendered) fail(`${l.speaker}: a placeholder played`); }
  const mean = diffs.reduce((a, b2) => a + b2, 0) / diffs.length, worst = diffs.reduce((a, b2) => (Math.abs(b2) > Math.abs(a) ? b2 : a), 0);
  console.log(`  mean ${mean >= 0 ? '+' : ''}${mean.toFixed(2)} dB, worst ${worst >= 0 ? '+' : ''}${worst.toFixed(1)} dB (pass: mean within +-1, none past +-2)`);
  if (Math.abs(mean) > 1) fail(`mean ${mean.toFixed(2)} dB`); if (Math.abs(worst) > 2) fail(`worst ${worst.toFixed(1)} dB`);
  await b.close(); await server.close(); console.log(fails ? `voice level check FAILED (${fails})` : 'voice level check passed'); process.exit(fails ? 1 : 0);
}
void main();
