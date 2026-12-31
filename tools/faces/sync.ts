/**
 * Does the mouth follow the voice? Runs the game's own viseme cross-fade and FaceActor at 60 frames a second on one line, no
 * rendering, and compares the jaw with the loudness of the sound. npx tsx tools/faces/sync.ts <line.wav> <lips.json> "<text>"
 */
import fs from 'node:fs'; import { estimateVisemes, Performance } from '../../src/cinematics/performance'; import { FaceActor } from '../../src/characters/face/FaceActor';
const [wav, lips, text] = process.argv.slice(2), w = fs.readFileSync(wav), sr = w.readUInt32LE(24), bits = w.readUInt16LE(34), at = w.indexOf('data') + 8, N = (w.length - at) / (bits / 8), s = (i: number) => bits === 32 ? w.readFloatLE(at + i * 4) : w.readInt16LE(at + i * 2) / 32768;
const sec = N / sr, F = Math.floor(sec * 60), n = sr / 60, e = Array.from({ length: F }, (_, i) => { let q = 0; for (let k = 0; k < n; k++) q += s(Math.min(N - 1, Math.floor(i * n + k))) ** 2; return Math.sqrt(q / n); }).map((_, i, a) => { let q = 0, c = 0; for (let k = -2; k <= 2; k++) if (a[i + k] !== undefined) { q += a[i + k]; c++; } return q / c; });
const r = (x: number[], y: number[]) => { const m = (a: number[]) => a.reduce((p, q) => p + q, 0) / a.length, a = m(x), b = m(y); let u = 0, v = 0, z = 0; x.forEach((_, i) => { u += (x[i] - a) * (y[i] - b); v += (x[i] - a) ** 2; z += (y[i] - b) ** 2; }); return u / Math.sqrt(v * z); };
const J = JSON.parse(fs.readFileSync(lips, 'utf8')) as { visemes: [number, string, number][] };
for (const [name, vs] of [['spelling', estimateVisemes(text, sec)], ['voice', J.visemes]] as const) {
  const P = new Performance([{ id: 's', actors: { a: { lips: "auto" } as never } }], [0], [{ ref: 'x', text, shot: 's', t0: 0, t1: sec } as never], () => true, () => vs as never), A = new FaceActor(7), jaw: number[] = [], shut: number[] = [];
  for (let i = 0; i < F; i++) { A.input = { visemes: P.frame("a", i / 60, { p: [0, 0, 0], yaw: 0 } as never, {} as never).visemes, blinks: false }; const m = A.update(1 / 60, []); jaw.push(m.jawOpen ?? 0); shut.push(m.mouthPress_L ?? 0); }
  const L = [-8, -6, -4, -2, 0, 2, 4, 6, 8].map((l) => { const a: number[] = [], b: number[] = []; for (let i = 0; i < F; i++) if (i + l >= 0 && i + l < F) { a.push(jaw[i + l]); b.push(e[i]); } return `${l > 0 ? '+' : ''}${Math.round(l / 0.06)}ms ${r(a, b).toFixed(2)}`; });
  const pk = Math.max(...e), q = jaw.filter((_, i) => e[i] < pk * 0.03), v = jaw.filter((_, i) => e[i] > pk * 0.25), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`${name.padEnd(9)} jaw later by: ${L.join('  ')} | jaw in silence ${mean(q).toFixed(3)}, loud ${mean(v).toFixed(3)}, most ${Math.max(...jaw).toFixed(2)}`);
  if (name === 'voice') console.log('  p/b/m:', vs.filter((k) => k[1] === 'PP').map((k) => { const i = Math.round((k[0] + 0.1) * 60); let b = i; for (let j = i - 2; j < i + 9; j++) if ((jaw[j] ?? 9) < jaw[b]) b = j; return `${(b / 60).toFixed(2)}s jaw ${jaw[b].toFixed(2)} press ${shut[b].toFixed(2)}`; }).join(', '));
}
