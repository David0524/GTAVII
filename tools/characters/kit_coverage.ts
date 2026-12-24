/** Near-ring kit coverage: share of generated outfits that a MakeHuman kit dresses (wardrobe/kits.ts kitFor), by archetype
 *  and by the uncovered outfit's (sex, outer, top, bottom). npx tsx tools/characters/kit_coverage.ts [N] */
import { generateAppearance } from '../../src/characters/body/appearance';
import { generateOutfit, OCCUPANT_CLASS_ROLE } from '../../src/characters/wardrobe/outfit';
import { kitFor } from '../../src/characters/wardrobe/kits';
const N = +(process.argv[2] ?? 4000);
const ARCH: [string | undefined, number][] = [[undefined, 0.74], ['beat_cop', 0.08], ['worker_handcart', 0.12], ['vendor', 0.06]];
let all = 0, covW = 0; const miss = new Map<string, number>();
for (const [arch, share] of ARCH) {
  let cov = 0;
  for (let i = 0; i < N; i++) {
    const seed = (i * 2654435761 + 17) >>> 0, app = generateAppearance(seed);
    const o = generateOutfit(seed ^ 0x5bd1e995, { sex: app.sex, age: app.age, archetype: arch });
    if (kitFor(o, app.sex, seed)) cov++;
    else if (!arch) { const k = `${app.sex < 0.5 ? 'F' : 'M'} outer=${o.outer?.kind ?? '-'} top=${o.top.kind} bottom=${o.bottom.kind}${o.dress ? ' dress' : ''}`; miss.set(k, (miss.get(k) ?? 0) + 1); }
  }
  console.log(`${arch ?? 'general'}: ${(100 * cov / N).toFixed(1)}% on a kit (crowd share ${share})`);
  covW += share * cov / N; all += share;
}
console.log(`weighted street coverage: ${(100 * covW / all).toFixed(1)}%`);
console.log('largest uncovered general outfits (% of general):');
for (const [k, n] of [...miss].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`  ${(100 * n / N).toFixed(1)}%  ${k}`);
console.log('interior occupants (one role per class):');
for (const [cls, role] of Object.entries(OCCUPANT_CLASS_ROLE)) {
  let cov = 0; const n = 400;
  for (let i = 0; i < n; i++) { const seed = (i * 2654435761 + 91) >>> 0, app = generateAppearance(seed); const o = generateOutfit(seed ^ 0x5bd1e995, { sex: app.sex, age: app.age, archetype: `npc.occupant.${role}` }); if (kitFor(o, app.sex, seed)) cov++; }
  console.log(`  ${cls} (${role}): ${(100 * cov / n).toFixed(0)}%`);
}
