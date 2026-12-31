/** Windows follow the sign: narrative's shop names in every pack, and the trades oversight found in dresses. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { kindOfSign } from '../src/world/exteriors/trades';
import { GOODS_CAT } from '../src/interiors/shopKinds';
const CLOTHES = 5, isClothes = (id: number) => id === CLOTHES || GOODS_CAT[id] === GOODS_CAT[CLOTHES] && id !== 17;
test('no gym, cleaner, food shop or service shows clothes', () => {
  for (const s of ['STILLMAN GYM', 'WASH & WRING LAUNDRY', 'ONE HOUR CLEANERS', 'CHICKARELLI POULTRY', 'SCARAMELLA PRIME MEATS', 'HEEL & FAREWELL · SHOE REPAIR', 'NUTZBAUM HARDWARE · KEYS', 'THE EIGHTH HOUR · BAR', 'TAX & NOTARY', 'EASTSIDE TRAVEL AGENCY', 'FRUITS & VEGETABLES', 'COFFEE · DONUTS', 'SUIT CLEANERS', 'DRESS CLEANING · SHIRTS'])
    { const k = kindOfSign(s); assert.ok(k > 0, `${s}: no trade`); assert.ok(!isClothes(k), `${s} shows clothes`); }
  assert.equal(kindOfSign('ABELMAR DRESS CO.'), 5); assert.equal(kindOfSign('CHICKARELLI POULTRY'), 7); assert.equal(kindOfSign('KAPLOWITZ'), 0);
});
test("narrative's sign packs", () => {
  let n = 0, known = 0; const bad: string[] = [];
  for (const f of ['deuce', 'fifth', 'garment', 'tenderloin']) { const p = JSON.parse(fs.readFileSync(`content/signs_${f}.json`, 'utf8')) as { shops?: { name: string; trade?: string }[] };
    for (const s of p.shops ?? []) { n++; const t = s.trade ?? '', k = kindOfSign(t) || kindOfSign(s.name ?? ''); if (k) known++; if (/food|restaurant|lunch|coffee|grocer|deli|bakery|meat|gym|clean|laundry|bar\b|barber|repair|bank|travel|print/i.test(t) && isClothes(k)) bad.push(`${s.name} (${t}) -> ${k}`); } }
  assert.deepEqual(bad, []); assert.ok(known > n * 0.8, `${known} of ${n} names understood`); console.log(`${known} of ${n} names understood`);
});
test('no awning pattern twice within four shops along a row', async () => {
  const { HERO_BUILDINGS } = await import('../src/world/exteriors/buildings'), { ROWS } = await import('../src/world/exteriors/buildings');
  for (const ids of Object.values(ROWS)) { const A = ids.map((id) => HERO_BUILDINGS[`row${id}`]).filter(Boolean); for (let i = 1; i < A.length; i++) { const step = A[i].awnings! - A[i - 1].awnings!; assert.ok(step >= 1 && step <= 5, `${A[i].id}: ${step}`); } }
});
