/**
 * After `vite build` (npm's postbuild): the player downloads one voice set, not two. Kokoro ships when its files are there; then eSpeak's leave dist
 * (they stay in public/audio/voice for whoever asks: ?voice=espeak on a dev server). Without Kokoro's files eSpeak ships, and the game finds it by itself.
 */
import { existsSync, readFileSync, rmSync, readdirSync, statSync } from 'node:fs'; import { join } from 'node:path';
const D = 'dist/audio', count = (d: string): number => (existsSync(d) ? readdirSync(d).reduce((n, f) => n + (statSync(join(d, f)).isDirectory() ? count(join(d, f)) : 1), 0) : 0);
if (existsSync(join(D, 'voice_kokoro/manifest.json'))) rmSync(join(D, 'voice'), { recursive: true, force: true });;
const K = existsSync(join(D, 'voice_kokoro/manifest.json')), E = existsSync(join(D, 'voice/manifest.json')), n = K || E ? Object.keys(JSON.parse(readFileSync(join(D, K ? 'voice_kokoro' : 'voice', 'manifest.json'), 'utf8')).files).length : 0; rmSync(join(D, 'voice_kokoro/.pack'), { force: true });
console.log(`\n=== VOICES IN THIS BUILD: ${K ? `Kokoro (the final sound), ${n} lines` : E ? `eSpeak, ${n} lines: a STAND-IN, not the final sound` : 'NONE, subtitles only'} ===  (${count(D)} audio files)\n`);
