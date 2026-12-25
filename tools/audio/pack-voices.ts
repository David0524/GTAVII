/**
 * The shipping version of the full-quality recordings (voices.ts --masters): banks of at most about four minutes, 24 kHz Opus at 56 kbit/s.
 * Why 56: against the masters the bands from 1.5 to 9 kHz are off by 0.7 to 2.3 dB at 48 kbit/s and by 0.2 to 0.3 dB at 56; 64 gains nothing more.
 * Every bank goes into public/audio/voice_kokoro at once and takes over its lines from whatever recording was there; old banks no line uses are removed.
 */
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { spawnSync } from 'node:child_process'; import { join } from 'node:path';
import { BANK_LEAD, BANK_MARK_AT, bankMarker } from '../../src/audio/dialogue/bankMarker';
export const SHIP_SR = 24000, SHIP_KBIT = 56, GAP = 0.15;
interface Opt { out: string; cache: string; ffmpeg: string; run: (cmd: string, args: string[]) => Promise<unknown>; engine: string; targetLufs: number }
export async function packer(o: Opt) {
  const M = join(o.out, 'manifest.json'), L = join(o.out, 'lips.json'), read = (f: string, d: any) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d), man = read(M, { files: {}, banks: {}, cast: {} }), lips = read(L, {}), name0 = o.out.replace(/^public\//, '');
  const put = (f: string, v: string) => { writeFileSync(`${f}.new`, v); renameSync(`${f}.new`, f); }; // (a machine that stops half-way leaves the old index)
  const save = () => {
    const used = new Set(Object.values<any>(man.files).map((f) => f.bank)); for (const b of Object.keys(man.banks)) if (!used.has(b)) delete man.banks[b];
    const banks = Object.values<any>(man.banks), files = Object.values<any>(man.files); Object.assign(man, { engine: o.engine, targetLufs: o.targetLufs, totals: { dur: files.reduce((s, f) => s + f.dur, 0), opus: banks.reduce((s, b) => s + b.bytesOpus, 0), aac: banks.reduce((s, b) => s + (b.bytesAac ?? 0), 0), banks: banks.length, lines24k: files.filter((f) => man.banks[f.bank]?.sr === SHIP_SR).length } });
    put(L, JSON.stringify(lips)); put(M, JSON.stringify(man, null, 1) + '\n'); for (const f of readdirSync(o.out)) { const b = /^(.*)\.(webm|m4a)$/.exec(f); if (b && !man.banks[b[1]]) rmSync(join(o.out, f)); }
  };
  return {
    has: (key: string, voice: string) => { const f = man.files[key], b = f && man.banks[f.bank]; return !!b && b.sr === SHIP_SR && f.voice === voice && existsSync(join(o.out, `${f.bank}.webm`)); },
    async add(id: string, lines: { key: string; film: boolean }[]) {
      const side = lines.map((l) => JSON.parse(readFileSync(join(o.cache, `${l.key}.json`), 'utf8'))), pcm = lines.map((l) => { const r = spawnSync(o.ffmpeg, ['-loglevel', 'error', '-i', join(o.cache, `${l.key}.flac`), '-f', 'f32le', '-ac', '1', '-ar', String(SHIP_SR), '-'], { maxBuffer: 1 << 29 }); if (r.status) throw new Error(`${l.key}: ${r.stderr}`); return new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.byteLength)); });
      const gap = Math.round(GAP * SHIP_SR), lead = Math.round(BANK_LEAD * SHIP_SR), total = pcm.reduce((s, x) => s + x.length + gap, lead), x = new Float32Array(total), off: number[] = []; x.set(bankMarker(SHIP_SR), Math.round(BANK_MARK_AT * SHIP_SR)); let at = lead; for (const y of pcm) { x.set(y, at); off.push(at); at += y.length + gap; }
      const name = `${id}-${createHash('sha256').update(lines.map((l, i) => `${l.key}:${side[i].voice}`).join('|')).digest('hex').slice(0, 8)}`, wav = join(o.cache, `${name}.f32`), webm = join(o.out, `${name}.webm`); writeFileSync(wav, Buffer.from(x.buffer));
      await o.run(o.ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', String(SHIP_SR), '-ac', '1', '-i', wav, '-c:a', 'libopus', '-b:a', `${SHIP_KBIT}k`, '-application', 'audio', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', webm]); rmSync(wav);
      man.banks[name] = { opus: `${name0}/${name}.webm`, sr: SHIP_SR, dur: +(total / SHIP_SR).toFixed(3), onset: BANK_MARK_AT, lines: lines.length, bytesOpus: statSync(webm).size };
      lines.forEach((l, i) => { const { mouth, lufs, peak, ...f } = side[i]; man.files[l.key] = { ...f, bank: name, off: +(off[i] / SHIP_SR).toFixed(4), dur: +(pcm[i].length / SHIP_SR).toFixed(4) }; if (l.film) lips[l.key] = mouth; }); save();
    },
    /** Lines the script no longer has. */
    prune(keep: Set<string>) { let n = 0; for (const k of Object.keys(man.files)) if (!keep.has(k)) { delete man.files[k]; delete lips[k]; n++; } save(); return n; },
  };
}
