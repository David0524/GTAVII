import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setTerrainData } from '../src/shared/terrain';
import { planStorefrontSigns, type WireIndexLike } from '../src/world/storefrontText';
import { heroSlots, seatHeroSigns } from '../src/world/heroSigns';
import { heroBays } from '../src/world/exteriors/facade';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings';
import { heroBaseY } from '../src/world/heroBase';
import { AREA_BUILDINGS } from '../src/world/exteriors/areas';
import { shopNames } from '../tools/exteriors/shopnames';

// ENGINE_REQUESTS 8 (exteriors): storefront boards on hero fronts sit in a bay between two piers, never across one
setTerrainData(fs.readFileSync('public/data/terrain.bin').buffer as ArrayBuffer);
const idx = JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')) as WireIndexLike;

test('hero storefront signs are seated in bay slots, one per slot, within the piers', () => {
  const plan = planStorefrontSigns(idx), heroes = heroSlots();
  const r = seatHeroSigns(plan, heroes);
  assert.equal(r.signs.length, plan.length - r.dropped);
  const owner = new Map(heroes.flatMap((q) => q.slots.map((s) => [`${s.x},${s.z}`, q] as const)));
  const slotKeys = new Set<string>();
  for (const h of heroes) {
    if (!h.slots.length) continue;
    const spec = HERO_BUILDINGS[h.id], bays = heroBays(spec, heroBaseY(spec));
    // the hero that seats a sign is the first whose box holds it (seatHeroSigns): an L-shaped lot's box also covers its neighbours' fronts
    const inBox = (s: { x: number; z: number }, q: typeof h) => s.x >= q.bbox[0] - 1 && s.x <= q.bbox[1] + 1 && s.z >= q.bbox[2] - 1 && s.z <= q.bbox[3] + 1;
    // (a sign in a front's own slot is that front's, though the next lot's box, a metre wider, holds it too)
    const inside = r.signs.filter((s) => (owner.get(`${s.x},${s.z}`) ?? heroes.find((q) => q.slots.length && inBox(s, q))) === h);
    for (const s of inside) {
      const k = `${s.x.toFixed(3)},${s.z.toFixed(3)}`;
      assert.ok(!slotKeys.has(k), `${h.id}: two signs in one slot at ${k}`); slotKeys.add(k);
      // the board's two ends lie between the same pair of piers on some street face
      const half = s.w / 2, ends = [[s.x - s.oz * half, s.z + s.ox * half], [s.x + s.oz * half, s.z - s.ox * half]];
      const ok = bays.some((b) => b.piers.some((p, i) => i > 0 && ends.every(([ex, ez]) => {
        const q = b.piers[i - 1], tx = p[0] - q[0], tz = p[1] - q[1], L2 = tx * tx + tz * tz, t = ((ex - q[0]) * tx + (ez - q[1]) * tz) / L2;
        return t > 0 && t < 1;
      })));
      assert.ok(ok, `${h.id}: "${s.text}" at ${k} (w ${s.w.toFixed(2)}) crosses a pier`);
    }
    console.log(`# ${h.id}: ${inside.length} signs in ${h.slots.length} slots`);
  }
  console.log(`# seated ${r.seated}, dropped ${r.dropped}`);
  assert.ok(r.seated > 0, 'some sign is on a hero front');
});

test('a shop window shows what the sign above it sells', () => {
  const { n, bad } = shopNames(); console.log(`# ${n} signs held against their windows`);
  // interiors' plan for W 23rd's five houses (rowKit.ts SHOPS) is in the fronts already; an index from before it still names the old shops
  const old = /^row(1923|3409) /; assert.ok(n > 100);
  // each area answers for its own fronts (npx tsx tools/exteriors/shopnames.ts lists them all); held here: Madison Square's
  const other = bad.filter((b) => b.split(' ')[0] in AREA_BUILDINGS); if (other.length) console.log(`# in other areas: ${other.length}`);
  assert.deepEqual(bad.filter((b) => !old.test(b) && !other.includes(b)), []);
});
