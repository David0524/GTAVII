/**
 * A 10 s film of a head of hair in the real game, at play speed: a few steps, a stop, the head turned left and right. Every
 * frame is drawn on a film clock (body, hair spring), however long it takes to draw.
 * --shake: instead, a head shaken "no", with how far the tips trail printed every frame (3.5 s is enough).
 *   npx tsx tools/hair/film.ts --port 7411 --cast char.mi_sook_baek --out /tmp/film.mp4 [--fps 24] [--seconds 10]      (tools/faces/rig.ts runs)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const args = process.argv.slice(2), arg = (k: string, d: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const PORT = arg('port', '7411'), cast = arg('cast', 'char.mi_sook_baek'), out = arg('out', '/tmp/film.mp4'), fps = +arg('fps', '24'), secs = +arg('seconds', '10'), dir = `${out}.frames`, place = arg('place', 'noon'), shake = args.includes('--shake'), lags: any[] = [];
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const post = async (u: string, b: string) => { const r = await (await fetch(`http://localhost:${PORT}${u}`, { method: 'POST', body: b, signal: AbortSignal.timeout(1500000) })).json(); if (r?.error) throw new Error(r.error); return r; };
await post('/shot', JSON.stringify({ cast: [cast], place, dist: 1.5, out: `${dir}/first` }));
const N = Math.round(fps * secs), t0 = Date.now();
await post('/eval', `(() => { W.__live = false; const A = T.host.actors, h = A.joint('face', 'Head'), l = A.list().find((x) => x.id === 'face'); W.__film = { at: l.at, head: h, z: T.camera.position.clone() }; const c = T.camera.position; W.__film.dir = [c.x - h[0], c.z - h[2]]; const L = Math.hypot(...W.__film.dir); W.__film.dir = W.__film.dir.map((v) => v / L); return W.__film; })()`);
for (let i = 0; i < N; i++) {
  // walk toward the lens for 4.5 s, slow down over half a second, then look round
  const r = await post('/film', JSON.stringify({ shake, i, t: i / fps, dt: 1 / fps, file: `${dir}/${String(i).padStart(4, '0')}.jpg` })); if (shake) lags.push({ t: +(i / fps).toFixed(2), ...r });
  if (i % 24 === 23) console.log(`frame ${i + 1}/${N} ${((Date.now() - t0) / 1000 / (i + 1)).toFixed(2)} s a frame`);
}
if (shake) { fs.writeFileSync(`${out}.json`, JSON.stringify(lags)); console.log(lags.map((l) => `${l.t}s ${l.deg}deg mid ${l.mid} max ${l.max} mm`).join('\n')); }
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${dir}/%04d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', out]); console.log(out, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
