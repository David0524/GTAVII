/**
 * Wardrobe mesh needs for the characters stream: every garment the clothing catalogue sells (narrative's stores plus
 * gameplay's everyday stock) that no existing wardrobe set draws, with its slot and the colours it's sold in.
 * Also the set each existing look falls back to. npx tsx tools/gameplay/meshNeeds.ts → docs/gameplay_wardrobe_mesh_needs.json
 */
import fs from 'node:fs';
import { Gameplay } from '../../src/gameplay/index';
import { adaptNarrative } from '../../src/gameplay/data/narrativeAdapter';

const F = (n: string) => JSON.parse(fs.readFileSync(`src/gameplay/tests/fixtures/narrative/${n}.json`, 'utf8'));
const content = adaptNarrative({ ammo: F('ammo'), consumables: F('consumables'), keys: F('keys'), evidence: F('evidence'), weapons: F('weapons'), shops: F('shops'), precincts: F('precincts') });
const g = new Gameplay({ quality: 'high', content: content as never });
const needs = g.meshNeeds();
const drawn = [...new Set([...g.reg.outfits.values()].flatMap((o) => o.pieces.map((p) => p.garment)))].sort();
const out = {
  note: 'Garments sold by the clothing catalogue that no wardrobe set draws yet. Until they exist, a composed look is drawn with the lead\'s nearest existing set (gameplay items/clothing.ts nearestSet). Colours are witness words.',
  sets: [...new Set([...g.reg.outfits.values()].map((o) => o.wardrobeSet))].sort(),
  garmentsDrawnBySets: drawn,
  needs: needs.map((n) => ({ garment: n.garment, slot: n.slot, noun: n.noun, colours: n.colours, soldAs: n.pieces })),
};
fs.writeFileSync('docs/gameplay_wardrobe_mesh_needs.json', JSON.stringify(out, null, 1));
console.log(`${needs.length} garments need meshes:`);
for (const n of needs) console.log(`  ${n.slot.padEnd(7)} ${n.noun.padEnd(20)} ${n.colours.length} colours  (${n.pieces.length} pieces)`);
