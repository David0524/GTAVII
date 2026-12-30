import { GONE } from '../src/interiors/indexFormat';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planStorefrontSigns, KIND_SIGNS, OWNERS, MAX_SIGN_TEXTS, TextCells } from '../src/world/storefrontText';
import { groundCeiling } from '../src/interiors/facade';

const idx = JSON.parse(readFileSync('public/data/interiors/index.json', 'utf8'));
const signs = planStorefrontSigns(idx);

test('every shop unit wide enough gets a sign with text, none blank (no empty sign slots)', () => {
  const shops = idx.b.flatMap((b: unknown[]) => (b[14] as number[][]).filter((u) => !(u[11] & GONE) && KIND_SIGNS[idx.kinds[u[0]]] && u[4] >= 2.6));
  assert.equal(signs.length, shops.length);
  assert.ok(signs.length > 3000, `${signs.length} signs`);
  for (const s of signs) assert.ok(s.text.trim().length >= 3 && s.text.length <= 26, `text "${s.text}"`);
  assert.ok(new Set(signs.map((s) => s.text)).size <= MAX_SIGN_TEXTS, 'atlas fits');
});

test('signs sit on the fascia above the storefront glass, within their unit, facing the street', () => {
  let i = 0;
  for (const b of idx.b as unknown[][]) for (const u of b[14] as number[][]) { if (u[11] & GONE) continue; // filled by a story room
    if (!KIND_SIGNS[idx.kinds[u[0]]] || u[4] < 2.6) continue;
    const s = signs[i++], fh = b[7] as number, winTop = Math.min(groundCeiling(fh) - 0.35, 2.9);
    assert.ok(s.y - s.h / 2 >= u[9] + winTop, 'above the glass');
    assert.ok(s.w <= u[4] - 0.49 && s.h >= 0.44 && s.h <= 0.86, `size ${s.w}×${s.h} in a ${u[4]} m unit`);
    assert.ok(Math.abs(Math.hypot(s.ox, s.oz) - 1) < 1e-6, 'unit normal');
    // outward: the sign is in front of the facade line (origin), not inside the shop
    assert.ok((s.x - u[1]) * s.ox + (s.z - u[2]) * s.oz > 0.05, 'proud of the wall');
  }
});

test('sign wording is generic: trade words and common names only', () => {
  const words = new Set(Object.values(KIND_SIGNS).flatMap((k) => k.words));
  for (const s of signs) {
    const rest = OWNERS.find((o) => s.text.startsWith(o + ' '));
    assert.ok(words.has(rest ? s.text.slice(rest.length + 1) : s.text), `"${s.text}" is a trade word (with an owner's name)`);
  }
});

test('a room with a name in the shop list has it on its board; the others keep their trade words', () => {
  const unit = `b${idx.b.find((b: unknown[]) => (b[14] as number[][]).some((u, k) => k === 1 && !(u[11] & GONE) && !u[13] && KIND_SIGNS[idx.kinds[u[0]]] && u[4] >= 2.6))[0]}u1`, named = planStorefrontSigns(idx, (u) => (u === unit ? 'MOLNAR LOCKSMITH' : undefined));
  assert.equal(named.length, signs.length); assert.deepEqual(named.filter((s, i) => s.text !== signs[i].text).map((s) => s.text), ['MOLNAR LOCKSMITH']);
});
test('lettering layers: what is near keeps its layer, the text unused longest goes, never one in use', () => {
  const c = new TextCells(3); assert.deepEqual(c.want(['a', 'b', 'c']).map((w) => w.layer), [0, 1, 2]);
  assert.deepEqual(c.want(['b', 'c']), []); assert.deepEqual(c.want(['c', 'd']), [{ text: 'd', layer: 0 }]); assert.equal(c.get('a'), undefined); assert.equal(c.get('c'), 2);
  assert.deepEqual(c.want(['c', 'd', 'e', 'f']), [{ text: 'e', layer: 1 }]); assert.equal(c.get('f'), undefined, 'the farthest waits'); assert.equal(c.want(['x', 'y', 'z'], 2).length, 2);
});
