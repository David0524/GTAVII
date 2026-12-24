/** Faces (docs/FACES_PROGRESS.md): the speech and expression names of the cutscene contract, their shapes, skin colours, haircuts. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { readContainer } from '../src/characters/format';
import { EXPR_MIX, VISEME_MIX, addMix, type Mix } from '../src/characters/face/shapes';
import { hexToLab, skinAlbedo } from '../src/characters/face/skinTone';
import { cutFor, faceHairFor } from '../src/characters/face/cuts';
import { castBuild, type CastEntry } from '../src/characters/cast';
import { VISEMES } from '../src/cinematics/performance';
const ROOT = path.resolve(import.meta.dirname, '..'), bin = (f: string) => { const b = fs.readFileSync(path.join(ROOT, 'public/characters', f)); return readContainer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer); };
const cast = ['principals', 'secondary', 'side'].flatMap((f) => JSON.parse(fs.readFileSync(path.join(ROOT, `content/cast/${f}.json`), 'utf8')) as CastEntry[]);

test('every viseme and expression of the contract is mapped onto shapes the file has', () => {
  const names = new Set(bin('rb/face_shapes.bin').meta.names as string[]);
  for (const v of VISEMES) assert.ok(VISEME_MIX[v], `viseme ${v}`);
  const doc = fs.readFileSync(path.join(ROOT, 'docs/CUTSCENE_PERFORMANCE.md'), 'utf8'), line = doc.split('\n').find((l) => l.includes('**Expressions'))!;
  for (const [, e] of line.matchAll(/`([a-z_]+)`/g)) assert.ok(EXPR_MIX[e], `expression ${e}`);
  for (const m of [...Object.values(VISEME_MIX), ...Object.values(EXPR_MIX)]) { const o: Mix = {}; addMix(o, m, 1); for (const k in o) assert.ok(names.has(k), `shape ${k}`); }
});
test('closed-lip sounds close the mouth, open vowels open it', () => {
  for (const v of ['PP', 'FF', 'SS']) assert.ok((VISEME_MIX[v].jawOpen ?? 0) <= 0.06, v);
  for (const v of ['aa', 'O', 'E']) assert.ok(VISEME_MIX[v].jawOpen >= 0.2, v);
});
test('skin reflects what skin can, and the sheets keep their order', () => {
  const s = cast.map((e) => e.appearance?.skinHex).filter((x): x is string => !!x).map((h) => [hexToLab(h)[0], hexToLab(skinAlbedo(h.toLowerCase()))] as const).sort((a, b) => a[0] - b[0]);
  assert.ok(s.length > 20);
  for (const [i, [, [L, a, b]]] of s.entries()) { assert.ok(L > 28 && L < 75, `L* ${L}`); assert.ok(a > 8 && a < 20 && b > 12 && b < 26, `a* ${a} b* ${b}`); if (i) assert.ok(L >= s[i - 1][1][0] - 0.6); }
});
test('every named person has a cut, brows and a file for each', () => {
  const have = (n: string) => fs.existsSync(path.join(ROOT, `public/characters/hair/${n}.bin`));
  for (const e of cast) { const a = castBuild(e).appearance, c = cutFor(e.id, a), f = faceHairFor(e.id, a)!; if (c) assert.ok(have(c.cut), `${e.id} ${c.cut}`); else assert.match(a.hair.style, /buzz|cornrows/, e.id); assert.ok(f.grow.includes('brow')); for (const g of f.grow) assert.ok(have(g), g); }
});
test('a cut stays within reach of the scalp it hangs on', () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'public/characters/hair'))) { const c = bin(`hair/${f}`), m = c.meta, on = c.blobs.get('on') as Uint16Array; assert.ok(m.cards > 100 && m.cards < 4000, f); assert.ok(m.scale * 32767 < 0.16, `${f}: ${m.scale * 32767} m`); assert.ok(on.every((v) => v < 11248), f); }
});
