/**
 * What a layer covers stays under it (oversight and engine: trousers through the back of Teddy's shirt, skin through white trousers).
 * Standing, walking and seated, for the leads and 24 street people: how far any drawn, covered vertex of skin, shirt or trousers stands outside
 * the spot of the cloth that covers it. Limits are what is reached today plus a millimetre or two: the hip crease of a seated coat is the worst.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('no covered layer comes through the one above it, standing, walking or seated', async () => {
  const f0 = globalThis.fetch; globalThis.fetch = (async (u: string) => new Response(fs.readFileSync(u))) as never;
  try {
    const { init, layers } = await import('../tools/characters/lib/layers'); await init(fs as never);
    for (const w of ['char.teddy_arce', 'char.nick_varelas', 'char.delphine_moore', ...Array.from({ length: 24 }, (_, i) => i + 1)]) {
      const r = await layers(w);
      for (const x of r.out) { const lead = w === 'char.teddy_arce', max = lead ? 0.006 : x.pose === 'seated' ? 0.018 : 0.011; assert.ok(x.worst < max, `${r.who}: ${x.pair}, ${x.pose}, ${(x.worst * 1000).toFixed(0)} mm at ${x.y.toFixed(2)} m (${x.n} points)`); }
    }
  } finally { globalThis.fetch = f0; }
});
