/**
 * Every field in the mission and dialogue content that locks something or brings something about is read by the game.
 * Three lists per kind of object: READ (something acts on it), DOCS (notes for people), and what is left, which must
 * match tests/fixtures/field_debt.json exactly, so it can only shrink and a new field cannot slip in unread.
 * Rewrite it after a fix: FIELD_DEBT=write node --import tsx --test tests/contentFields.test.ts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DEBT = 'tests/fixtures/field_debt.json';
const set = (s: string) => new Set(s.trim().split(/\s+/));
const READ = {
  objective: set(`thoughts cutAt car indoors id type text to at marker radius hint teach script if when route dialogue who target character protect mode targets weapons
    enemyWeapons waves requireNoHeat durationSec witness catchDistanceM vehicle vehicleOptional seconds until calm herd pickup item
    onSpotted sightCones watchers covers coverBy coverBarks bluffs role outfits holds restricted onComplete midCheckpoint cut cutTo subject with minScreenFraction avoidSpottedM optional offstage seats place room
    race from vehicleAllowed invert loseDistanceM keepWithinM breakDistanceM caughtDistanceM safeZones indoors car power use stray carries spot beside march level hurtText thoughts cutAt onFoot`),
  reward: set('money moneyByLead moneyIf setFlags setRelationships items vendorPerks deferred setDate act relationships'),
  effects: set('setFlags setRelationships relationships items'),
  line: set('id speaker emotion text pause choices goto if requires ifRelationship ifGrade repeatOnly setFlags setRelationships voice tell'),
  choice: set('id text goto confirm if requires disabledText setFlags setRelationships money'),
  requires: set('all any none atLeast relationship money'),
};
const DOCS = {
  objective: set('note timerNote loseNote tutorial traversalMobile hazards'),
  reward: set('payNote unlock text'), // unlock: the next mission's own `requires` decides
  effects: set('note'), line: set('note part age'), choice: set('note'), requires: set('note'),
};

test('no lock or effect field in content goes unread', () => {
  const found = new Set<string>();
  const check = (kind: keyof typeof READ, o: object | null | undefined) => { for (const k of Object.keys(o ?? {})) if (!READ[kind].has(k) && !DOCS[kind].has(k)) found.add(`${kind}.${k}`); };
  const files = (d: string) => fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(`${d}/${f}`, 'utf8')));
  for (const m of [...files('content/missions'), ...files('content/side')]) {
    if (!Array.isArray(m?.objectives)) continue;
    check('reward', m.rewards);
    for (const o of m.objectives) { check('objective', o); check('effects', o.onComplete); }
  }
  for (const d of files('content/dialogue')) for (const l of d?.lines ?? []) { check('line', l); check('requires', l.requires); for (const c of l.choices ?? []) { check('choice', c); check('requires', c.requires); } }
  const left = [...found].sort();
  if (process.env.FIELD_DEBT === 'write') fs.writeFileSync(DEBT, JSON.stringify(left, null, 1) + '\n');
  const known = JSON.parse(fs.readFileSync(DEBT, 'utf8')) as string[];
  assert.deepEqual(left.filter((k) => !known.includes(k)), [], 'new fields nothing reads');
  assert.deepEqual(known.filter((k) => !left.includes(k)), [], `now read: take these off ${DEBT}`);
});
