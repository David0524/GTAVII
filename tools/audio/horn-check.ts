/**
 * Horns, after the user's playtest ("car horns are very loud, especially while there is dialogue"), measured:
 *  A. Dialogue over horns: a scene line (keyed) and an overheard line (unkeyed) on rush-hour Herald Square with a horn
 *     12 m away during each: dialogue at least 10 dB over the horn while the line plays; and the street ducker's depth
 *     (the same horn with and without the line).
 *  B. Horn rate on the busy avenue: horns that sound per minute (the sim asks for far more) within 4-12.
 *  C. Level: a horn at 30 m against the street's level (location recordings: a horn stands ~10 dB over the street).
 *   npx tsx tools/audio/horn-check.ts
 */
import { createServer } from 'vite';
import { chromium, type Page } from 'playwright';

let page: Page; let fails = 0; const fail = (m: string) => { fails++; console.log(`  FAIL: ${m}`); };
async function render(scene: string, seconds: number, only: string, events: unknown[], o: Record<string, unknown> = {}) {
  const res = await page.evaluate(([sc, s, on, ev, oo]) => (window as any).__T74AUDIO.render(sc, { seconds: s, still: true, only: on, events: ev, profile: 'homeTheatre', ...(oo as object) }), [scene, seconds, only, events, o] as const);
  const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4); const n = f.length / 2, M = new Float32Array(n); for (let i = 0; i < n; i++) M[i] = (f[i * 2] + f[i * 2 + 1]) / 2;
  return { M, sr: res.sr as number, res };
}
const rms = (x: Float32Array) => { let s = 0; for (const v of x) s += v * v; return 10 * Math.log10(s / Math.max(1, x.length) + 1e-14); };
/** Speech active level (the usual way to state speech level): mean power of the 50 ms frames within 25 dB of the loudest. */
const active = (x: Float32Array, sr: number) => { const w = Math.round(sr * 0.05), f: number[] = []; for (let i = 0; i + w <= x.length; i += w) f.push(rms(x.subarray(i, i + w))); const mx = Math.max(...f), on = f.filter((v) => v > mx - 25); return 10 * Math.log10(on.reduce((a, v) => a + 10 ** (v / 10), 0) / Math.max(1, on.length)); };
const seg = (M: Float32Array, sr: number, a: number, b: number) => M.subarray(Math.floor(a * sr), Math.min(M.length, Math.floor(b * sr)));

async function main() {
  const server = await createServer({ server: { port: 5219, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); page = await b.newPage(); await page.goto('http://127.0.0.1:5219/?audio=offline');
  await page.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  console.log('A. dialogue over a horn 12 m away (rush hour, Herald Square; the cap allows one horn within 30 m at a time)');
  // Real rendered lines (eSpeak renders at -20 LUFS): a scene line from M1 and a commuter's bark overheard 2 m away.
  for (const [kind, ev] of [['scene line', 'line:char.carl_mayhew|Look at you. Same corner. You stood there so long the dogs knew you by name.|warm'], ['overheard line', 'say:npc.commuter|Five-forty to Hicksville. If it runs. It never runs.|weary']] as const) {
    const horn = { t: 3, play: 'horn', offset: [12, 0], params: { kind: 0, duration: 1.5 } }, line = { t: 2, play: ev };
    const q = { content: true, ambientBarks: false }; /* an ambient bark keys the line duck too: it would duck the no-line reference */ const d = await render('herald_rush', 7, '^dlg\\.', [line, horn], q), h = await render('herald_rush', 7, '^horn\\.', [line, horn], q), h0 = await render('herald_rush', 7, '^horn\\.', [horn], q);
    const ld = active(seg(d.M, d.sr, 3, 4.5), d.sr), lh = rms(seg(h.M, h.sr, 3, 4.5)), lh0 = rms(seg(h0.M, h0.sr, 3, 4.5));
    console.log(`  ${kind}: dialogue ${ld.toFixed(1)} dB (speech active level), horn ${lh.toFixed(1)} dB: dialogue ${(ld - lh).toFixed(1)} dB over the horn (pass >= 10); the same horn without the line ${lh0.toFixed(1)} dB (ducked ${(lh0 - lh).toFixed(1)} dB)`);
    if (ld - lh < 10) fail(`${kind}: horn within 10 dB of the dialogue`); if (lh0 - lh < 8 || lh0 - lh > 16) fail(`${kind}: the street should duck 8-12 dB (a little more on loud syllables)`);
  }
  console.log('B. horn rate, rush hour on Herald Square (120 s)');
  { const r = await render('herald_rush', 120, '^$', [], { still: false }); const v = r.res.stats.vehicles; const pm = v.hornsPlayed / 2;
    console.log(`  the sim asked for ${v.honks} honks (${(v.honks / 2).toFixed(0)} a minute); ${v.hornsPlayed} sounded (${pm.toFixed(1)} a minute), ${v.hornsSkipped} gated`);
    if (pm < 4 || pm > 12) fail('horns per minute outside 4-12'); }
  console.log('C. a horn at 30 m against the street');
  { const h = await render('herald_rush', 6, '^horn\\.', [{ t: 2, play: 'horn', offset: [30, 0], params: { kind: 0, duration: 1.5 } }]), s = await render('herald_rush', 6, '^(?!horn\\.)', [{ t: 2, play: 'horn', offset: [30, 0], params: { kind: 0, duration: 1.5 } }]);
    const dh = rms(seg(h.M, h.sr, 2.1, 3.4)) - rms(seg(s.M, s.sr, 2.1, 3.4)); console.log(`  horn ${dh >= 0 ? '+' : ''}${dh.toFixed(1)} dB re the street (was tuned to ~+10 before the playtest; now level-matched lower, -6 dB and 1/r)`); }
  await b.close(); await server.close();
  console.log(fails ? `horn check FAILED (${fails})` : 'horn check passed'); if (fails) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
