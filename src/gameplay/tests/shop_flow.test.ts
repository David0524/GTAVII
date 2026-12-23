import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Gameplay } from '../index';
import { StandInSim } from '../testing/StandInSim';
import { Rng } from '../core/rng';
import { adaptNarrative, PERMIT_FLAG } from '../data/narrativeAdapter';
import { Closet } from '../items/clothing';
import { GARMENTS, OUTFITS } from '../data/defaults';
import type { V3 } from '../core/vec';

const F = (n: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/narrative', `${n}.json`), 'utf8'));
const files = { ammo: F('ammo'), consumables: F('consumables'), keys: F('keys'), evidence: F('evidence'), weapons: F('weapons'), shops: F('shops'), precincts: F('precincts') };
const T = 'char.teddy_arce';
const SHOP = 'shop.baxter_lowe_menswear';
/** the real game's content path: narrative's files through the adapter */
function game() {
  const g = new Gameplay({ quality: 'high', content: adaptNarrative(files) as never });
  const pos: V3 = [0, 0, 0];
  g.bindPlayer({ id: 'player', lead: T, position: () => pos, aim: () => ({ origin: [0, 1.55, 0], dir: [0, 0, -1] }) });
  g.bindSim(new StandInSim(new Rng(5)));
  g.inv.ensure(T).money = 100000;
  return g;
}

test("clothing by the piece: narrative's menswear strings become pieces at that store, priced and tiered", () => {
  const g = game();
  const view = g.clothingView(SHOP), v = view.pieces;
  assert.equal(typeof view.name, 'string'); assert.deepEqual(view.tailoring, []);
  const suit = v.find((p) => p.id === 'piece.baxter_lowe_menswear.suit')!;
  assert.ok(suit, 'the $65 suit'); assert.equal(suit.price, 65, 'dollars, the UI\'s unit'); assert.equal(suit.slot, 'full');
  const hat = v.find((p) => p.id === 'piece.baxter_lowe_menswear.hat')!; assert.equal(hat.slot, 'hat'); assert.equal(hat.price, 12);
  assert.ok(v.find((p) => p.id === 'piece.baxter_lowe_menswear.raincoat')!.slot === 'outer');
  assert.ok(v.length > 7, 'plus the house\'s everyday stock');
  assert.ok(v.every((p, i) => i === 0 || ['full', 'outer', 'top', 'bottom', 'shoes', 'hat'].indexOf(v[i - 1].slot) <= ['full', 'outer', 'top', 'bottom', 'shoes', 'hat'].indexOf(p.slot)), 'by slot');
});

test('buy pieces, try the look in the mirror, wear it out of the store: the witness words follow it, and a save keeps it', () => {
  const g = game();
  const raincoat = 'piece.baxter_lowe_menswear.raincoat', hat = 'piece.baxter_lowe_menswear.hat';
  const coatColour = g.clothingView(SHOP).pieces.find((p) => p.id === raincoat)!.colours[0].colour;
  assert.equal(g.buyPiece(SHOP, raincoat, coatColour), 'owned');
  assert.equal(g.buyPiece(SHOP, raincoat, coatColour), 'owned_already');
  assert.equal(g.buyPiece(SHOP, hat, 'grey'), 'owned');
  assert.equal(g.inv.ensure(T).money, 100000 - 3000 - 1200);
  const look = [{ piece: raincoat, colour: coatColour }, { piece: hat, colour: 'grey' }, { piece: 'piece.slacks', colour: 'navy' }];
  assert.equal(g.wearLook(look, { inShop: true }), null, "the slacks aren't his yet");
  assert.equal(g.buyPiece(SHOP, 'piece.slacks', 'navy'), 'owned');
  assert.deepEqual(g.previewLook(look), [`${coatColour} raincoat`, 'gray hat', 'navy slacks']);
  const worn: any[] = []; g.on('wear', (e) => worn.push(e));
  const id = g.wearLook(look, { inShop: true })!;
  assert.deepEqual(worn.at(-1)?.look?.map((p: any) => p.colour).sort(), [coatColour, 'grey', 'navy'].sort(), 'the composed pieces go out for characters\' setLook');
  assert.ok(worn.at(-1).look.every((p: any) => /^g\./.test(p.garment)), 'as g.* garment ids');
  assert.ok(id?.startsWith('outfit.look.'));
  assert.equal(g.wardrobe.wearing(T), id);
  assert.equal(g.wardrobe.look(T).headline, `${coatColour} raincoat`, 'what a witness remembers');
  assert.ok(g.reg.outfits.get(id)!.wardrobeSet, 'drawn with the nearest existing set until the meshes land');
  // a round trip through a save keeps the look and the pieces
  const s = JSON.parse(JSON.stringify(g.serialize()));
  const h = game(); h.deserialize(s);
  assert.equal(h.wardrobe.wearing(T), id); assert.equal(h.wardrobe.look(T).headline, `${coatColour} raincoat`);
  assert.equal(h.clothingView(SHOP).pieces.find((p) => p.id === hat)!.colours.find((c) => c.colour === 'grey')!.owned, true);
});

test("tailoring: paid now, ready in three days at the shop that took the order; narrative's goods list slots in", () => {
  const g = game();
  const n = g.addClothingGoods([{ id: 'piece.custom_suit', name: 'Made-to-measure three-piece', noun: 'suit', price: '$240', tier: 'tailored', shops: [SHOP] },
    { id: 'piece.camel_coat', name: 'Camel-hair overcoat', noun: 'overcoat', price: 19500, shops: [SHOP] }]);
  assert.equal(n, 2);
  const suit = g.clothingView(SHOP).pieces.find((p) => p.id === 'piece.custom_suit')!;
  assert.equal(suit.days, 3); assert.equal(suit.tier, 'tailored');
  assert.equal(g.buyPiece(SHOP, 'piece.custom_suit', suit.colours[0].colour), 'ordered');
  assert.deepEqual(g.collectTailoring(SHOP), [], 'not ready yet');
  g.passTime(3 * 24, 'wait');
  assert.equal(g.collectTailoring(SHOP).length, 1);
  assert.ok(g.clothingView(SHOP).pieces.find((p) => p.id === 'piece.custom_suit')!.colours[0].owned);
  // an overcoat is a new garment: on the characters' mesh list
  assert.ok(g.meshNeeds().some((m) => m.noun === 'overcoat' && m.slot === 'outer'));
});

test('a look must be one piece per slot (a suit takes the place of trousers, a shirt goes under it), owned, and worn where you can change', () => {
  const c = new Closet(GARMENTS); c.seedDefaults();
  c.own(T, 'piece.slacks', 'navy'); c.own(T, 'piece.jeans', 'navy'); c.own(T, 'piece.leisure_suit', 'tan'); c.own(T, 'piece.print_shirt', 'white');
  assert.equal(c.compose(T, [{ piece: 'piece.slacks', colour: 'navy' }, { piece: 'piece.jeans', colour: 'navy' }], OUTFITS), null, 'two bottoms');
  assert.equal(c.compose(T, [{ piece: 'piece.leisure_suit', colour: 'tan' }, { piece: 'piece.slacks', colour: 'navy' }], OUTFITS), null, 'a suit and slacks');
  const o = c.compose(T, [{ piece: 'piece.leisure_suit', colour: 'tan' }, { piece: 'piece.print_shirt', colour: 'white' }], OUTFITS)!;
  assert.equal(o.wardrobeSet, 'leisure.tan', 'the nearest existing set: the tan leisure suit');
  const g = game(); g.buyPiece(SHOP, 'piece.slacks', 'navy');
  assert.equal(g.wearLook([{ piece: 'piece.slacks', colour: 'navy' }], {}), null, 'not on the street');
});

test("the licensed dealer: guns and ammunition need a permit ($20, two weeks, refused with a recent arrest); the fence doesn't ask", () => {
  const g = game();
  const dealer = 'shop.gun_shop_38';
  const gun = g.reg.shops.get(dealer)!.stock.find((x) => g.reg.items.get(x.item)?.kind === 'weapon' && !g.inv.has(T, x.item))!.item;
  assert.equal(g.shops.buy(T, dealer, gun).reason, 'no_permit');
  assert.equal(g.applyForPermit(), 'applied'); assert.equal(g.applyForPermit(), 'pending');
  assert.equal(g.permitStatus().status, 'pending');
  g.passTime(14 * 24, 'wait');
  assert.equal(g.permitStatus().status, 'held'); assert.ok((g as any).flags.has(`${PERMIT_FLAG}.${T}`));
  assert.ok(g.shops.buy(T, dealer, gun).ok);
  // a lead with an arrest on the record is turned down
  const h = game(); h.outcomes.arrested(T, h.policeSys.precinctAt(0, 0).id, 1, ['theft']); h.release('night');
  h.inv.ensure(T).money = 100000; h.applyForPermit(); h.passTime(14 * 24, 'wait');
  assert.equal(h.permitStatus().status, 'refused');
});

test('brands (NAMING.md): the parody table names shops, items and sellers by gameplay id; receipts carry it; nothing leaks between games', () => {
  const g = game();
  const w = g.loadBrands({ brands: [
    { id: 'brand.wexler', real: 'a real gun shop', parody: 'Wexley Sporting Goods', similarity: 0.75, ids: ['shop.gun_shop_38'] },
    { id: 'brand.hartwell', real: 'Hartwell', parody: 'Hartfield', similarity: 0.95, ids: ['item.revolver_service'] },
  ] });
  assert.ok(w.some((m) => m.includes('0.95')), 'a 95% parody is flagged');
  assert.equal(g.reg.shops.get('shop.gun_shop_38')!.name, 'Wexley Sporting Goods');
  assert.match(g.reg.item('item.revolver_service').name, /^Hartfield .38/, 'the maker swapped inside the model name');
  assert.equal(g.displayName('brand.wexler', 'x'), 'Wexley Sporting Goods');
  // a receipt from the clothing store carries its (unbranded) name and the line
  const receipts: any[] = []; g.on('notice', (e) => { if (e.kind === 'receipt') receipts.push(e.receipt); });
  g.buyPiece(SHOP, 'piece.slacks', 'navy');
  assert.equal(receipts.length, 1); assert.equal(receipts[0].total, g.clothingView(SHOP).pieces.find((p) => p.id === 'piece.slacks')!.price * 100);
  assert.match(receipts[0].lines[0].name, /navy/);
  assert.equal(receipts[0].shop, g.clothingView(SHOP).name, 'the printed name is the store\'s display name'); assert.equal(receipts[0].shopId, SHOP);
  // a fresh game still has the original names
  assert.doesNotMatch(game().reg.item('item.revolver_service').name, /Hartfield/);
});

test("narrative's real brands.json and luxury.json ride the content path: the facade loads both on construction", () => {
  const brands = F('brands'), luxuryJson = F('luxury');
  const g = new Gameplay({ quality: 'high', content: adaptNarrative({ ...files, brands, luxury: luxuryJson }) as never });
  assert.ok(g.brands.all.length >= 20, `${g.brands.all.length} brands`);
  assert.equal(g.displayName('brand.mercys', '?'), "Mercy's");
  assert.equal(g.reg.shops.get('shop.baxter_lowe_menswear')!.name, "Mercy's", 'the store takes its brand name');
  assert.match(g.reg.item('item.revolver_service').name, /Hartwell/, 'an original maker keeps its own name');
  assert.equal(g.displayName('shop.lux.ludwick_opticians', '?'), 'Ludwick Opticians');
  assert.ok(g.luxGoods.size >= 19 && g.homes.size >= 6);
});
