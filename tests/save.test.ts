/** Save-format guarantees: every historical fixture loads; files round-trip; tampering is caught. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { migrate, toFile, fromFile, SAVE_VERSION, SaveFormatError, MIGRATIONS } from '../src/save/schema.ts';
import { MemorySaveStore } from '../src/save/SaveStore.ts';

const FIX = path.join(import.meta.dirname, 'save-fixtures');
const fixtures = fs.readdirSync(FIX).filter((f) => /^v\d+\.json$/.test(f));

test('a fixture exists for every save version up to the current one', () => {
  for (let v = 1; v <= SAVE_VERSION; v++) assert.ok(fixtures.includes(`v${v}.json`), `missing tests/save-fixtures/v${v}.json`);
  for (let v = 1; v < SAVE_VERSION; v++) assert.ok(MIGRATIONS[v], `missing migration v${v}->v${v + 1}`);
});

for (const f of fixtures) {
  test(`fixture ${f} migrates to v${SAVE_VERSION} and validates`, () => {
    const s = migrate(JSON.parse(fs.readFileSync(path.join(FIX, f), 'utf8')));
    assert.equal(s.version, SAVE_VERSION);
    assert.ok(s.party.characters[s.party.activeCharacter]);
  });
}

test('export -> import round-trips exactly', async () => {
  const s = migrate(JSON.parse(fs.readFileSync(path.join(FIX, 'v1.json'), 'utf8')));
  const back = await fromFile(await toFile(s));
  assert.deepEqual(back, s);
});

test('tampered save file is rejected by checksum', async () => {
  const s = migrate(JSON.parse(fs.readFileSync(path.join(FIX, 'v1.json'), 'utf8')));
  const file = JSON.parse(await toFile(s));
  file.data.party.characters['char.teddy_arce'].money = 999999;
  await assert.rejects(() => fromFile(JSON.stringify(file)), SaveFormatError);
});

test('saves from a newer game version are refused, not mangled', () => {
  assert.throws(() => migrate({ version: SAVE_VERSION + 1 }), /newer game version/);
});

test('invalid structure names the failing path', () => {
  const s = JSON.parse(fs.readFileSync(path.join(FIX, 'v1.json'), 'utf8'));
  s.party.activeCharacter = 'char.nobody';
  assert.throws(() => migrate(s), /party.activeCharacter/);
});

test('memory store: profiles, slots, overwrite, delete', async () => {
  const st = new MemorySaveStore();
  const p = await st.createProfile('Tester');
  const s = migrate(JSON.parse(fs.readFileSync(path.join(FIX, 'v1.json'), 'utf8')));
  await st.write(p.id, 'manual-1', s);
  await st.write(p.id, 'manual-1', { ...s, playtimeSec: 999 });
  assert.equal((await st.listSlots(p.id)).length, 1);
  assert.equal((migrate(await st.read(p.id, 'manual-1'))).playtimeSec, 999);
  await st.deleteProfile(p.id);
  assert.equal((await st.listSlots(p.id)).length, 0);
});

test('v1 saves gain an empty sections map; unknown sections round-trip verbatim', async () => {
  const { registerSection } = await import('../src/save/schema.ts');
  const v1 = migrate(JSON.parse(fs.readFileSync(path.join(FIX, 'v1.json'), 'utf8')));
  assert.equal(v1.version, SAVE_VERSION);
  assert.ok(typeof v1.sections === 'object');
  const v2 = migrate(JSON.parse(fs.readFileSync(path.join(FIX, 'v2.json'), 'utf8')));
  assert.deepEqual(v2.sections.future_stream, { v: 3, data: { kept: 'verbatim' } });
  // a registered section with a migration chain upgrades independently of the save version
  registerSection({ name: 'demo', version: 2, empty: () => ({ cash: 0, savings: 0 }), migrations: { 1: (d: any) => ({ ...d, savings: 0 }) },
    validate: (d: any) => { if (typeof d.cash !== 'number') throw new SaveFormatError('demo.cash'); } });
  const raw = JSON.parse(fs.readFileSync(path.join(FIX, 'v2.json'), 'utf8'));
  raw.sections.demo = { v: 1, data: { cash: 12 } };
  assert.deepEqual(migrate(raw).sections.demo, { v: 2, data: { cash: 12, savings: 0 } });
  assert.deepEqual(migrate(JSON.parse(fs.readFileSync(path.join(FIX, 'v1.json'), 'utf8'))).sections.demo, { v: 2, data: { cash: 0, savings: 0 } });
});

test('v2 -> v3: a lead saved inside a room that has moved loads at its new door; anyone else stays put', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(FIX, 'v2.json'), 'utf8')), id = raw.party.activeCharacter, at = { x: -890, y: -10.05, z: -260, heading: 1 };
  const other = { ...raw.party.characters[id].at };
  assert.deepEqual(migrate(raw).party.characters[id].at, other);
  raw.party.characters[id].at = at; const moved = migrate(raw).party.characters[id].at; // the old Penn Station concourse
  assert.ok(Math.hypot(moved.x - at.x, moved.z - at.z) > 300);
  assert.deepEqual(migrate({ ...raw, version: 3 }).party.characters[id].at, at, 'once only');
});

test('a new step of a job brings the next autosave forward, once, and only counts play', async () => {
  const { SaveManager } = await import('../src/save/SaveManager.ts');
  const m = new (SaveManager as unknown as new (s: unknown, p: unknown) => InstanceType<typeof SaveManager>)(new MemorySaveStore(), {}); let n = 0; m.autosave = async () => { n++; return null; };
  m.tick(10); m.soon(); assert.equal(n, 0); m.tick(1); assert.equal(n, 0); m.tick(1.1); assert.equal(n, 1); m.tick(60); assert.equal(n, 1); m.tick(29); m.soon(); m.tick(1.1); assert.equal(n, 2, 'one already due is not put off');
});
