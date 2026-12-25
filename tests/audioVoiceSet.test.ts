import test from 'node:test'; import assert from 'node:assert/strict'; import { voiceIndex } from '../src/audio/dialogue/voiceIndex';
test('the wanted voice set; the other one where a build has only that; none at all is no error', async () => {
  const was = globalThis.fetch, asked: string[] = []; const ask = (there: string[]) => { asked.length = 0; globalThis.fetch = (async (u: string) => { asked.push(u); const dir = there.find((d) => u.includes(`${d}/`)); return { ok: true, headers: { get: () => (dir ? 'application/json' : 'text/html') }, json: async () => ({ dir }) }; }) as never; return voiceIndex('/', ['audio/voice_kokoro/', 'audio/voice/']); };
  try { assert.equal((await ask(['voice_kokoro', 'voice']))!.dir, 'audio/voice_kokoro/'); assert.equal(asked.length, 1); assert.equal((await ask(['voice']))!.dir, 'audio/voice/'); assert.equal(await ask([]), null); } finally { globalThis.fetch = was; }
});
