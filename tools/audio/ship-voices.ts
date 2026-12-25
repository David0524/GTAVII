/**
 * After `vite build` (npm's postbuild): the player downloads one voice set, not two. Kokoro ships when its files are there; then eSpeak's leave dist
 * (they stay in public/audio/voice for whoever asks: ?voice=espeak on a dev server). Without Kokoro's files eSpeak ships, and the game finds it by itself.
 */
import { existsSync, rmSync, readdirSync, statSync } from 'node:fs'; import { join } from 'node:path';
const D = 'dist/audio', count = (d: string): number => (existsSync(d) ? readdirSync(d).reduce((n, f) => n + (statSync(join(d, f)).isDirectory() ? count(join(d, f)) : 1), 0) : 0);
if (existsSync(join(D, 'voice_kokoro/manifest.json'))) rmSync(join(D, 'voice'), { recursive: true, force: true }); else console.warn('[voices] no Kokoro files in this build: eSpeak ships');
console.log(`[voices] ${existsSync(join(D, 'voice_kokoro/manifest.json')) ? 'Kokoro' : existsSync(join(D, 'voice/manifest.json')) ? 'eSpeak' : 'no voices'}; ${count(D)} audio files in dist`);
