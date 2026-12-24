/**
 * Ear-check pack for the user (oversight, 2026-12-16): short labelled A/B clips to judge by ear, rendered offline
 * through the real AudioSystem. Writes shots/audio/ear_pack/ (index.html + .ogg + key.md).
 *  1. eSpeak vs Kokoro on three scene lines (same line, same room, each voice set's own level match).
 *  2. A horn over a scene line, before (no hold, no street duck: the pre-P0 behaviour) and after (as shipped).
 *  3. Idles of the bus, the worn six (taxi, wagon) and the big V8 (hardtop, police), 6 m away, as shipped (hybrid).
 *
 *   npx tsx tools/audio/ear-pack.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import { writeWavFloat } from './wav';

const OUT = 'shots/audio/ear_pack';
const LINES: [string, string, string][] = [
  ['char.odessa_pruitt', "Mr. Arce. You're early, and you've been with a policeman. I smell the cigar.", 'dry'],
  ['char.teddy_arce', 'Old friend, Mrs. Pruitt. Why are you still up?', 'tired'],
  ['char.nick_varelas', 'Was. Downtown they built two taller. New York is never satisfied.', 'charming'],
];

async function main() {
  mkdirSync(OUT, { recursive: true });
  const server = await createServer({ server: { port: 5231, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); const page = await b.newPage(); await page.goto('http://127.0.0.1:5231/?audio=offline');
  await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  const render = async (scene: string, o: Record<string, unknown>) => {
    const r = await page.evaluate(([sc, oo]) => (window as any).__T74AUDIO.render(sc, oo), [scene, o] as const);
    const buf = Buffer.from(r.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2;
    const L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; }
    return { L, R, sr: r.sr as number, stats: r.stats };
  };
  const save = (name: string, x: { L: Float32Array; R: Float32Array; sr: number }) => {
    const tmp = `${OUT}/${name}.tmp.wav`; writeWavFloat(tmp, x.L, x.R, x.sr);
    spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libopus', '-b:a', '128k', `${OUT}/${name}.ogg`]); rmSync(tmp);
    let pk = 0; for (let i = 0; i < x.L.length; i++) pk = Math.max(pk, Math.abs(x.L[i]), Math.abs(x.R[i]));
    console.log(`  ${name}.ogg  ${(x.L.length / x.sr).toFixed(1)} s, peak ${(20 * Math.log10(pk + 1e-9)).toFixed(1)} dBFS`);
  };
  const items: { group: string; label: string; file: string; note?: string }[] = [];

  console.log('1. eSpeak vs Kokoro');
  for (let i = 0; i < LINES.length; i++) {
    const [spk, text, em] = LINES[i];
    for (const set of ['espeak', 'kokoro'] as const) {
      const r = await render('side_3am', { seconds: 7, still: true, content: true, only: '^dlg\\.', voiceSet: set, ambientBarks: false, events: [{ t: 0.5, play: `line:${spk}|${text}|${em}` }] });
      const name = `voice_${i + 1}_${set}`; save(name, r);
      items.push({ group: `Voice ${i + 1}: "${text}" (${spk.replace(/^char\./, '')})`, label: set === 'espeak' ? 'eSpeak (shipping default)' : 'Kokoro (flag off until you approve)', file: `${name}.ogg` });
    }
  }

  console.log('2. a horn over a scene line, before and after');
  // Before: as before the fix (no hold, no duck, no rate gate: the two horns are forced past it). The horn level is
  // today's (-6 dB from the fix) in both, so the A/B is the timing and the duck.
  const hornEv = (force: boolean) => [{ t: 1, play: `line:${LINES[0][0]}|${LINES[0][1]}|${LINES[0][2]}` }, { t: 1.8, play: 'honk:sedan:h1', offset: [-26, -4], params: { force } }, { t: 3.2, play: 'honk:taxi:h2', offset: [-48, -5], params: { force } }];
  for (const [k, protect] of [['before', false], ['after', true]] as const) {
    const r = await render('herald_rush', { seconds: 12, still: true, content: true, ambientBarks: false, lineProtect: protect, events: hornEv(!protect) });
    save(`horn_${k}`, r); const vs = r.stats.vehicles ?? {}; console.log(`    honks ${vs.honks}, deferred ${vs.hornsDeferred}, released ${vs.hornsReleased}, skipped ${vs.hornsSkipped}`);
    items.push({ group: 'Horns over dialogue (Herald Square, rush hour; a horn 26 m and one 50 m away during the line)', label: k === 'before' ? 'Before the fix: the horns sound over the line, no street duck' : 'After (shipping): the horns wait until the line ends (0.5 s later, then 0.5–2.5 s), and the street ducks 12 dB under the line', file: `horn_${k}.ogg` });
  }

  console.log('3. idles');
  for (const [p, what, idle] of [['diesel_bus', 'City bus (diesel)', 520], ['i6_worn', 'Worn six (taxi, wagon)', 600], ['v8_big', 'Big V8 (hardtop, police)', 620]] as const) {
    const r = await render('side_3am', { seconds: 6, still: true, only: '^veh\\.', drive: { profile: p, keys: [[0, idle, 0.15], [9, idle, 0.15]] } });
    save(`idle_${p}`, r);
    items.push({ group: 'Engine idles, 6 m away (as shipped)', label: `${what}, ${idle} rpm`, file: `idle_${p}.ogg` });
  }
  await b.close(); await server.close();

  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const groups = [...new Set(items.map((i) => i.group))];
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Audio ear check</title>
<style>:root{--bg:#fafaf7;--fg:#1d1d1b;--mut:#6b6b66;--card:#fff;--line:#e3e2dc}@media (prefers-color-scheme:dark){:root{--bg:#161614;--fg:#ecebe6;--mut:#9a9992;--card:#1f1f1c;--line:#2e2e2a}}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,sans-serif}main{max-width:760px;margin:0 auto;padding:24px 16px}h1{font-size:22px;margin:0 0 4px}p{color:var(--mut);margin:0 0 20px}
section{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:0 0 14px}h2{font-size:15px;margin:0 0 10px}.row{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:6px 0}.row span{flex:1 1 220px;font-size:14px}audio{width:100%;max-width:320px}</style></head>
<body><main><h1>Audio ear check</h1><p>Headphones, one level for all clips. Rendered offline through the game's audio engine on ${new Date().toISOString().slice(0, 10)}. Each group is an A/B of the same moment.</p>
${groups.map((g) => `<section><h2>${esc(g)}</h2>${items.filter((i) => i.group === g).map((i) => `<div class="row"><span>${esc(i.label)}</span><audio controls preload="none" src="${i.file}"></audio></div>`).join('')}</section>`).join('\n')}
</main></body></html>`;
  writeFileSync(`${OUT}/index.html`, html);
  writeFileSync(`${OUT}/key.md`, `# Ear-check pack\n\nOpen index.html, or play the files directly:\n\n${groups.map((g) => `## ${g}\n${items.filter((i) => i.group === g).map((i) => `- \`${i.file}\`: ${i.label}`).join('\n')}`).join('\n\n')}\n\nNotes: in the horn pair, the 26 m horn at 1.8 s is the one to listen for: in the horn band it measures 2.3 dB over the line before the fix. The 50 m horn and the one released after the line (about 9.5 s) are partly masked by the rush-hour traffic, and that is the shipping mix. The idles are at their in-game levels, not matched.\n\nThe questions: is Kokoro worth turning on? Are the horns right after the fix? Do the idles sound like those engines?\n`);
  console.log(`wrote ${OUT}/index.html, key.md and ${items.length} clips`);
}
main().catch((e) => { console.error(e); process.exit(1); });
