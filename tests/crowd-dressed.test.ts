/**
 * Nobody may seem undressed at any quality level (oversight, 31 Dec): on Low, where cloth has no weave, two men in the coffee shop sat there in cloth of
 * their own skin's colour. Measured for every person of the pool in every colour their clothes come in, near and far, for the people made up on
 * the spot (every trade, every seat), and for shoes: how far each garment is from the wearer's own skin (Lab).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { apart, dyesOf, lendDye, linOf, wearDye, type RGB } from '../src/characters/wardrobe/dye';
import type { Outfit } from '../src/characters/wardrobe/outfit';
import { generateAppearance } from '../src/characters/body/appearance';
import { grownSeed, outfitOf } from '../src/characters/crowd/behind';
import { ONE, personSeed } from '../src/characters/persons';
import { farCloth, likeSkin, offSkin } from '../src/characters/crowd/CrowdRenderer';
import { CROWD_PALETTE, FAR_CLOTH } from '../src/characters/crowd/crowdMaterial';

const pool = JSON.parse(fs.readFileSync('public/characters/crowd/pool.json', 'utf8')).people as { i: number; seed: number; archetype: string; sex: number }[];
/** the least a garment is off the skin: [upper, inner, lower, shoes] */
export function offSkinOf(o: Outfit, skin: string, as: (c: RGB) => RGB = (c) => c): Record<string, number> {
  const d = (hex: string) => apart(as(linOf(hex)), linOf(skin)); return { upper: d((o.outer ?? o.top).fabric.color), inner: o.outer ? d(o.top.fabric.color) : 99, lower: d(o.bottom.fabric.color), shoes: apart(linOf(o.shoes.color), linOf(skin)) };
}
const LEAST: Record<string, number> = { upper: 17, inner: 15, lower: 14.5, shoes: 15 };
const bad = (r: Record<string, number>, least = LEAST) => Object.keys(least).filter((k) => r[k] < least[k]).map((k) => `${k} ${r[k].toFixed(0)}`).join(', ');
const list = [...CROWD_PALETTE, ...FAR_CLOTH].map((h) => linOf(h)), far = (c: RGB): RGB => { const [k, v] = farCloth(c); return list[k].map((q) => q * v) as RGB; };

test('every person of the pool, in every colour of theirs, near and in the far ring', () => {
  const out: string[] = [];
  for (const p of pool) {
    const skin = generateAppearance(p.seed).skin.tone, own = () => ({ ...outfitOf(p.seed, p.archetype) }), dyes = [null, ...dyesOf(own(), p.seed, p.sex < 0.5, skin)];
    dyes.forEach((d, k) => { const o = wearDye(own(), d), n = bad(offSkinOf(o, skin)), f = bad(offSkinOf(o, skin, far), { upper: 13, lower: 11 }); if (n || f) out.push(`${p.i} (${p.archetype}, dye ${k}): ${n}${f ? ` far: ${f}` : ''}`); });
  }
  assert.deepEqual(out, []);
});
test('in a borrowed body, while their own is loading', () => {
  const out: string[] = [], civil = pool.filter((p) => !outfitOf(p.seed, p.archetype).uniform);
  for (const b of civil.slice(0, 40)) { const skin = generateAppearance(b.seed).skin.tone, body = () => ({ ...outfitOf(b.seed, b.archetype) }); for (const p of civil) { const theirs = outfitOf(p.seed, p.archetype), n = bad(offSkinOf(wearDye(body(), lendDye(body(), theirs, skin)), skin), { upper: 16, lower: 14 }); if (n) out.push(`${p.i} in ${b.i}: ${n}`); } }
  assert.deepEqual(out, []);
});
test('people made up on the spot: every trade on the street and everybody seated or working indoors', () => {
  const kinds = fs.readdirSync('content/npc_archetypes').filter((f) => f.endsWith('.json')).map((f) => `npc.${f.slice(0, -5)}`), rooms = ['customer_counter', 'customer_booth', 'customer_chair', 'public_bar', 'public_relative', 'public_patient_waiting', 'public_patient_bed', 'hotel_guest', 'guest_lounge', 'banquet_guest', 'moviegoer', 'parishioner', 'garment_worker', 'resident_stoop', 'waitress', 'counterman', 'cook', 'barber', 'doorman', 'bartender', 'pool_player', 'boxer', 'member'].map((r) => `npc.occupant.${r}`);
  const out: string[] = []; let n = 0;
  for (const a of [...kinds, ...rooms, undefined]) for (let k = 1; k <= 60; k++) { const s = ONE[(a ?? '').slice(4)] ? personSeed(a!, k) : grownSeed(Math.imul(k, 2246822519) >>> 0, a), o = outfitOf(s, a), b = bad(offSkinOf(o, generateAppearance(s).skin.tone)); n++; if (b) out.push(`${a} ${s}${o.uniform ? ` (${o.uniform})` : ''}: ${b}`); }
  assert.deepEqual(out, [], `${out.length} of ${n}`);
});
test('the far palette passes over skin colours', () => {
  for (const h of ['#d8b49c', '#99715a', '#5d4033']) for (let i = 0; i < CROWD_PALETTE.length; i++) assert.ok(apart(linOf(CROWD_PALETTE[offSkin(i, linOf(h), 20)]), linOf(h)) >= 20);
  // tan above and tan below is a bare body from fifty metres, whoever wears it
  const tan = CROWD_PALETTE.map((_, k) => k).filter(likeSkin); console.log(`skin colours in the palette: ${tan.map((k) => CROWD_PALETTE[k]).join(' ')}`); assert.ok(tan.length >= 3 && tan.length <= 10);
  for (const a of tan) for (let i = 0; i < CROWD_PALETTE.length; i++) assert.ok(!likeSkin(offSkin(i, linOf('#99715a'), 17, a)));
});
