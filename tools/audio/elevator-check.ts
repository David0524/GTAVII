/**
 * Elevator check: the engine's ride (Elevators.ts: call + doors at once, doors 0.9 s, ride 1.2-4 s, then ding) played
 * through AudioSystem.play exactly as the engine calls it, with only elevator voices audible. Reports when each part is
 * heard (energy envelope) and writes shots/audio/elevator_ride.ogg.  npx tsx tools/audio/elevator-check.ts
 */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { writeWav16 } from './wav';
import ffmpegPath from 'ffmpeg-static';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const T0 = 1.0, DOORS = 0.9, RIDE = 2.0, DING = T0 + DOORS + RIDE;
async function main() {
  const server = await createServer({ server: { port: 5199, host: '127.0.0.1', hmr: false, watch: { ignored: ['**/*'] } }, logLevel: 'error' }); await server.listen();
  const b = await chromium.launch(); const p = await b.newPage(); await p.goto('http://127.0.0.1:5199/?audio=offline');
  await p.waitForFunction(() => (window as any).__T74AUDIO?.ready);
  const ev = [{ t: T0, play: 'elevator.call', offset: [0.8, 0] }, { t: T0, play: 'elevator.doors', offset: [0.8, 0] }, { t: DING, play: 'elevator.ding', offset: [0.8, 0] }];
  const res = await p.evaluate((e) => (window as any).__T74AUDIO.render('side_3am', { seconds: 7, still: true, interior: 'apartment_lobby', only: '^elevator\\.', events: e }), ev); // Indoors on purpose: the lift's sounds are in the 'interior' group, which the game loads when the player walks in. Nobody can ride a lift from the street, and starting there tested only that the group wasn't loaded yet.
  await b.close(); await server.close();
  const buf = Buffer.from(res.pcm, 'base64'); const f = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  const sr = res.sr, n = f.length / 2, L = new Float32Array(n), R = new Float32Array(n); for (let i = 0; i < n; i++) { L[i] = f[i * 2]; R[i] = f[i * 2 + 1]; }
  const db = (a: number, c: number) => { let s = 0; const i0 = Math.floor(a * sr), i1 = Math.floor(c * sr); for (let i = i0; i < i1; i++) s += L[i] * L[i] + R[i] * R[i]; return 10 * Math.log10(s / Math.max(1, 2 * (i1 - i0)) + 1e-12); };
  const rows: [string, number, number][] = [['before (silence)', 0.2, 0.9], ['call + doors closing', T0, T0 + 0.8], ['ride hum (mid ride)', T0 + DOORS + 0.3, DING - 0.1], ['ding', DING, DING + 0.4], ['after (bell over, hum stopped)', DING + 2.1, DING + 2.9]];
  for (const [what, a, c] of rows) console.log(`${what.padEnd(32)} ${a.toFixed(2)}-${c.toFixed(2)} s  ${db(a, c).toFixed(1)} dBFS`);
  const ok = db(0.2, 0.9) < -70 && db(T0, T0 + 0.8) > -45 && db(T0 + DOORS + 0.3, DING - 0.1) > -55 && db(DING, DING + 0.4) > -45 && db(DING + 2.1, DING + 2.9) < db(T0 + DOORS + 0.3, DING - 0.1) - 30 /* the hum is gone; what's left is the street reverb's tail */;
  const tmp = join(tmpdir(), 't74-elev.wav'); writeWav16(tmp, L, R, sr);
  spawnSync(ffmpegPath as unknown as string, ['-hide_banner', '-loglevel', 'error', '-y', '-i', tmp, '-c:a', 'libopus', '-b:a', '96k', 'shots/audio/elevator_ride.ogg']); rmSync(tmp);
  console.log(ok ? 'elevator ride check passed' : 'elevator ride check FAILED'); if (!ok) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
