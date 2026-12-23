import { pipeline } from '@huggingface/transformers';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const DIR = '/home/user/GTAVII/shots/audio/tts_ab';
const asr: any = await pipeline('automatic-speech-recognition', process.env.ASR ?? 'Xenova/whisper-base.en', { dtype: 'fp32' });
const TEXT: Record<number, string> = Object.fromEntries(readFileSync(`${DIR}/rows.md`, 'utf8').trim().split('\n').map((r) => { const c = r.split('|').map((x) => x.trim()); return [+c[1], c[3]]; }));
const words = (t: string) => t.toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\b(\d+)\b/g, (m) => m).split(/\s+/).filter(Boolean);
function wer(ref: string[], hyp: string[]) { const d = Array.from({ length: ref.length + 1 }, (_, i) => Array.from({ length: hyp.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))); for (let i = 1; i <= ref.length; i++) for (let j = 1; j <= hyp.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (ref[i - 1] === hyp[j - 1] ? 0 : 1)); return d[ref.length][hyp.length] / ref.length; }
function read16(p: string) { const b = readFileSync(p); const n = (b.length - 44) / 2, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = b.readInt16LE(44 + i * 2) / 32768; const y = new Float32Array(Math.floor(n * 16000 / 24000)); for (let i = 0; i < y.length; i++) { const t = i * 1.5, k = Math.floor(t), f = t - k; y[i] = x[k] * (1 - f) + (x[k + 1] ?? 0) * f; } return y; }
const out: string[] = []; let sa = 0, sb = 0, sc = 0;
for (const f of readdirSync(DIR).filter((f) => /_A_espeak\.wav$/.test(f)).sort()) {
  const n = +f.slice(0, 2), ref = words(TEXT[n]);
  const ha = (await asr(read16(`${DIR}/${f}`))).text, hb = (await asr(read16(`${DIR}/${f.replace('_A_espeak', '_B_kokoro')}`))).text, hc = (await asr(read16(`${DIR}/${f.replace('_A_espeak', '_C_piper_joe')}`))).text;
  const wa = wer(ref, words(ha)), wb = wer(ref, words(hb)), wc = wer(ref, words(hc)); sa += wa; sb += wb; sc += wc;
  out.push(`| ${n} | ${(100 * wa).toFixed(0)}% | ${ha.trim()} | ${(100 * wb).toFixed(0)}% | ${hb.trim()} | ${(100 * wc).toFixed(0)}% | ${hc.trim()} |`); console.log(n, wa.toFixed(2), wb.toFixed(2), wc.toFixed(2));
}
writeFileSync(`${DIR}/wer.md`, out.join('\n') + '\n'); console.log(`mean WER eSpeak ${(100 * sa / 10).toFixed(0)}%, Kokoro ${(100 * sb / 10).toFixed(0)}%, Piper joe ${(100 * sc / 10).toFixed(0)}%`);
