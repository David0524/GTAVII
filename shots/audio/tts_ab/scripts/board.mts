// TTS A/B board (oversight 2026-12-03/09): eSpeak (shipped renders) vs Kokoro-82M, 10 lines.
import { KokoroTTS } from 'kokoro-js';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const REPO = '/home/user/GTAVII';
const { voiceKey, castVoice } = await import(`${REPO}/src/audio/dialogue/voiceKey.ts`);
const { measure } = await import(`${REPO}/tools/audio/loudness.ts`);
const FF = (await import(`${REPO}/node_modules/ffmpeg-static/index.js`)).default as string;
const OUT = `${REPO}/shots/audio/tts_ab`; mkdirSync(OUT, { recursive: true });
type L = { n: number; who: string; speaker: string; emotion: string; text: string; kv: string; speed: number; espeak?: 'cache' | 'synth' };
const LINES: L[] = [
  { n: 1, who: 'Teddy (inner)', speaker: 'char.teddy_arce', emotion: 'inner', text: 'Three locks inside the bedroom door. Not to keep people out. To keep something in.', kv: 'am_michael', speed: 0.92 },
  { n: 2, who: 'Teddy (tired)', speaker: 'char.teddy_arce', emotion: 'tired', text: 'Take your pension and go to Florida. Fish. Never come back to Thirty-Fifth Street.', kv: 'am_michael', speed: 0.9 },
  { n: 3, who: 'Delphine (brisk)', speaker: 'char.delphine_moore', emotion: 'brisk', text: 'Then we move it today, while he watches the wrong door. Every dollar, counted twice.', kv: 'af_heart', speed: 1.05 },
  { n: 4, who: 'Delphine (warm)', speaker: 'char.delphine_moore', emotion: 'warm', text: 'Twelve families and twenty women. One pot. Mrs. Baek counts. I count. Nobody steals.', kv: 'af_heart', speed: 0.95 },
  { n: 5, who: 'Nick (low)', speaker: 'char.nick_varelas', emotion: 'low', text: "Power's out until three. The compressors stop. We had a failure. Terrible failure.", kv: 'am_fenrir', speed: 0.92 },
  { n: 6, who: 'Nick (evasive)', speaker: 'char.nick_varelas', emotion: 'evasive', text: 'Ask me in August. In July, money and weather both lie. I have… other paper first.', kv: 'am_fenrir', speed: 0.97 },
  { n: 7, who: 'Dispatcher (call)', speaker: 'dispatch.central', emotion: 'flat', text: 'Central to Midtown Central cars: a report of shots fired, West Thirty-Ninth Street and Eighth Avenue.', kv: 'am_puck', speed: 1.08, espeak: 'synth' },
  { n: 8, who: 'Dispatcher (suspect)', speaker: 'dispatch.central', emotion: 'flat', text: 'Suspect: male, heavy-set, gray hair, brown jacket, last seen northbound on Eighth Avenue.', kv: 'am_puck', speed: 1.08, espeak: 'synth' },
  { n: 9, who: 'Bark: garment greet', speaker: 'npc.garment', emotion: 'friendly', text: 'Hey, you new? You look new. Everybody looks new at seven.', kv: 'af_bella', speed: 1.05 },
  { n: 10, who: 'Bark: Deuce greet', speaker: 'npc.deuce', emotion: 'wry', text: 'Hey, man. Hey. You want to see a movie? Three features, one dollar.', kv: 'am_michael', speed: 1.1 },
];
const SR = 24000;
const dec = (path: string) => { const r = spawnSync(FF, ['-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 28 }); const b = r.stdout as Buffer; return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice(); };
const up2 = (x: Float32Array) => { const y = new Float32Array(x.length * 2); for (let i = 0; i < x.length; i++) { y[2 * i] = x[i]; y[2 * i + 1] = (x[i] + (x[i + 1] ?? x[i])) / 2; } return y; };
const norm = (x: Float32Array, target = -20) => { const u = up2(x), m = measure(u, u, 48000); const g = 10 ** ((target - m.integrated) / 20); let pk = 0; const y = x.map((v) => { const o = v * g; pk = Math.max(pk, Math.abs(o)); return o; }); if (pk > 0.9) for (let i = 0; i < y.length; i++) y[i] *= 0.9 / pk; return y; };
const wav = (path: string, x: Float32Array) => { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), 44 + i * 2); writeFileSync(path, b); };
// eSpeak for lines not in the cache as whole lines (dispatch is stitched from fragments in game): synthesise with the same cast.
const EspeakModule = (await import(`${REPO}/node_modules/@echogarden/espeak-ng-emscripten/espeak-ng.js`)).default;
const es: any = new ((await (EspeakModule as any)()) as any).eSpeakNGWorker();
function espeakLine(l: L) { const c = castVoice(l.speaker, null); es.set_voice(`en-us+${c.variant}`); es.set_rate(c.speed); es.set_pitch(c.pitch); const parts: Int16Array[] = []; es.synthesize(l.text, (d: Int16Array) => { if (d) parts.push(d); return 0; }); const n = parts.reduce((s, p) => s + p.length, 0), x = new Float32Array(n); let o = 0; for (const p of parts) { for (let i = 0; i < p.length; i++) x[o + i] = p[i] / 32768; o += p.length; } const tmp = `${OUT}/_es.wav`; const srIn = es.get_samplerate(); const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(srIn, 24); b.writeUInt32LE(srIn * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(x[i] * 32767), 44 + i * 2); writeFileSync(tmp, b); const y = dec(tmp); spawnSync('rm', [tmp]); return y; }
const t0 = Date.now();
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: (process.env.DTYPE ?? 'fp32') as 'fp32', device: 'cpu' });
console.log(`model loaded in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const montage: number[] = []; const rows: string[] = []; let synthS = 0, audioS = 0;
const beep = (f: number) => { for (let i = 0; i < SR * 0.12; i++) montage.push(0.08 * Math.sin(2 * Math.PI * f * i / SR)); for (let i = 0; i < SR * 0.35; i++) montage.push(0); };
for (const l of LINES) {
  const a = l.espeak === 'synth' ? espeakLine(l) : dec(`${REPO}/node_modules/.cache/t74-voices/${voiceKey(l.speaker, l.emotion, l.text)}.flac`);
  const t1 = Date.now(); const r: any = await tts.generate(l.text, { voice: l.kv as 'af_heart', speed: l.speed }); const dt = (Date.now() - t1) / 1000;
  let b = Float32Array.from(r.audio as Float32Array); if (r.sampling_rate !== SR) throw new Error(`sr ${r.sampling_rate}`);
  synthS += dt; audioS += b.length / SR;
  const A = norm(a), B = norm(b); wav(join(OUT, `${String(l.n).padStart(2, '0')}_A_espeak.wav`), A); wav(join(OUT, `${String(l.n).padStart(2, '0')}_B_kokoro.wav`), B);
  beep(660); for (const v of A) montage.push(v); for (let i = 0; i < SR * 0.6; i++) montage.push(0); beep(990); for (const v of B) montage.push(v); for (let i = 0; i < SR * 1.0; i++) montage.push(0);
  rows.push(`| ${l.n} | ${l.who} | ${l.text} | ${l.espeak === 'synth' ? 'whole-line eSpeak, same cast (in game: stitched fragments)' : 'shipped render'} | \`${l.kv}\` speed ${l.speed} | ${(a.length / SR).toFixed(1)} / ${(b.length / SR).toFixed(1)} s |`);
  console.log(l.n, l.who, `kokoro ${dt.toFixed(1)} s for ${(b.length / SR).toFixed(1)} s audio`);
}
wav(`${OUT}/board.wav`, Float32Array.from(montage));
spawnSync(FF, ['-y', '-loglevel', 'error', '-i', `${OUT}/board.wav`, '-c:a', 'libopus', '-b:a', '96k', `${OUT}/board.ogg`]);
writeFileSync(`${OUT}/rows.md`, rows.join('\n') + '\n');
console.log(`kokoro real-time factor ${(synthS / audioS).toFixed(2)} (synth s per audio s), CPU, ${process.env.DTYPE ?? 'fp32'}`);
