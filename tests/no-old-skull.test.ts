/** Nobody wears our old generated head (oversight, 31 Dec: the look critic's 2 and 3 of 100 had measured it): every way a person comes into the game finds a head of theirs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateAppearance } from '../src/characters/body/appearance';
import { SMOOTH_HEADS, YOUNG_HEADS } from '../src/characters/body/adult';
import { cutFor } from '../src/characters/face/cuts';
import { personSeed } from '../src/characters/archetypes';
import { fitTint, HeadLibrary, SHELL_STYLES } from '../src/characters/heads/rocketbox';

const j = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8')), src = (f: string) => fs.readFileSync(`src/${f}`, 'utf8');
const L = new HeadLibrary('x/'); L.index = j('public/characters/rb/index.json').heads; L.cutReady = (a) => !!cutFor('', a); // (as in the game, once the hair is here)
const strict = [...YOUNG_HEADS, ...SMOOTH_HEADS], lin = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const check = (seed: number, who: string) => {
  const a = generateAppearance(seed), id = L.always(a, strict); assert.ok(id, `${who}: no head`); assert.ok(!strict.includes(id), `${who}: a head that could pass for under 25`);
  const h = L.index.find((q) => q.id === id)!, t = h.tag!; assert.equal(t.sex, a.sex >= 0.5 ? 1 : 0, `${who}: the other sex`);
  assert.ok(a.age >= t.age[0] - 25 && a.age <= t.age[1] + 25, `${who}: ${a.age} on ${id}`);
  const k = fitTint(h, a.skin.tone), lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], face = lum(h.skinRGB.map((c, i) => lin(c / 255) * k[i])), body = lum([1, 3, 5].map((i) => lin(parseInt(a.skin.tone.slice(i, i + 2), 16) / 255)));
  assert.ok(face / body > 0.6 && face / body < 1.6, `${who}: face ${(face / body).toFixed(2)} times as light as the body (${id}, ${a.skin.tone})`);
};
test('a walker: 6,000 seeds, and every baked one', () => {
  for (let s = 1; s <= 6000; s++) check(s, `seed ${s}`);
  for (const p of j('public/characters/crowd/pool.json').people) if (!p.headId) check(p.seed, `baked ${p.seed} ${p.archetype}`); else assert.ok(L.index.some((h) => h.id === p.headId), `baked ${p.seed}: ${p.headId} is gone`);
});
test('people of a scene, enemies, people placed for a picture: by archetype', () => {
  for (const a of ['npc.reference_man', 'npc.reference_woman', 'npc.loiterer', 'npc.shopper', 'npc.commuter', 'npc.beat_cop', 'npc.news_vendor', 'npc.monte_dealer', 'npc.worker_handcart', 'npc.mugger', 'npc.bartender', 'npc.waitress', 'commuter']) for (let s = 1; s <= 60; s++) check(personSeed(a, s), `${a} ${s}`);
});
test('Low, where people get heads that grow their own hair', () => {
  const M = new HeadLibrary('x/'); M.index = L.index; M.cutReady = L.cutReady; M.grows = (a) => SHELL_STYLES.has(a.hair.style) || !!cutFor('', a); const none: string[] = [];
  for (let s = 1; s <= 3000; s++) { const a = generateAppearance(s); if (!M.always(a, strict)) none.push(`${s} ${a.hair.style}`); } assert.deepEqual(none, []);
});
test('with nearly every head worn nearby there is still one', () => {
  const others = L.pool.map((h) => h.id); for (let s = 1; s <= 300; s++) assert.ok(L.always(generateAppearance(s), YOUNG_HEADS, others));
});
test('the ways in: each asks for that head, none goes on without', () => {
  const ix = src('characters/index.ts'), cr = src('characters/crowd/CrowdRenderer.ts'), act = src('cinematics/charactersActors.ts');
  assert.match(ix, /async spawnAsync\(scene, desc, o\) \{\s*if \(!desc\.hero\) \{ desc = await strangerHead\(desc\); if \(heads && desc\.overrides\?\.rbHead === undefined && !GENHEAD\) throw/, 'staged builds: enemies, story bodies, the picture tools');
  assert.match(ix, /if \(!desc\.hero && heads && !GENHEAD && desc\.overrides\?\.rbHead === undefined\) \{ const o = r\.ch\.object; o\.visible = false; void strangerHead/, 'builds at once: films');
  assert.match(ix, /o\.visible = true; \} else console\.error/, 'no head: left out, and said');
  assert.match(act, /chars\.spawn\(scene, part \?/, 'films go through the factory');
  const near = cr.slice(cr.indexOf('private requestNear'), cr.indexOf('private reqNo')); assert.equal(near.match(/post\(null\)/g)?.length, 1, 'the street: only Low, which has no library, builds without a head'); assert.match(near, /if \(!this\.heads\) \{ if \(this\.lateHeads\) \{ this\.lateHeads\(\); st\.pending = false;[^}]*\} else post\(null\); return; \}/);
});
