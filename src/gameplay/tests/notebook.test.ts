import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';

test('the pocket notebook: home on the first page; contacts, jobs, addresses written once, open jobs first; saved', () => {
  const r = rig(); const g = r.g;
  const lines: any[] = []; g.on('notebook', (e: any) => lines.push(e));
  const nb0 = g.notebook();
  assert.ok(nb0.addresses.some((a) => a.note === 'home'), "his own place is written down");
  g.noteContact({ id: 'char.carl_mayhew', name: 'Carl Mayhew', note: 'my old sergeant; the Flatiron' });
  g.noteContact({ id: 'char.carl_mayhew', name: 'Carl Mayhew', note: 'my old sergeant; the Flatiron' }); // same line: not written twice
  g.noteJob({ id: 'mission.night_desk', title: 'The Night Desk', status: 'open', giver: 'char.mrs_pruitt' });
  g.noteJob({ id: 'mission.dusk_on_broadway', title: 'Dusk on Broadway', status: 'done' });
  g.noteAddress({ id: 'loc.penn_hack_stand', name: 'Hack stand, Penn Station', x: 10, z: 20 });
  const nb = g.notebook();
  assert.equal(nb.contacts.length, 1);
  assert.deepEqual(nb.jobs.map((j) => j.status), ['open', 'done'], 'open work first');
  assert.equal(lines.filter((l) => l.section === 'contacts').length, 1, 'one event per new line, none for a repeat');
  g.noteJob({ id: 'mission.night_desk', title: 'The Night Desk', status: 'done' });
  assert.equal(lines.at(-1).isNew, false, 'a changed line is an update, not a new one');
  // saved and restored
  const snap = g.pocketbook.serialize(); const q = rig(); q.g.pocketbook.restore(JSON.parse(JSON.stringify(snap)));
  assert.equal(q.g.notebook().jobs.length, 2); assert.equal(q.g.notebook().contacts[0].name, 'Carl Mayhew');
});

import fs from 'node:fs';
import path from 'node:path';
// narrative's live table when the build has its content (repo content/ui/pocketbook.json), else the fixture copy
const LIVE = path.join(import.meta.dirname, '../../../content/ui/pocketbook.json');
const TABLE = JSON.parse(fs.readFileSync(fs.existsSync(LIVE) ? LIVE : path.join(import.meta.dirname, 'fixtures/narrative/pocketbook.json'), 'utf8'));

test("narrative's pocketbook.json, table-driven: M1 opens Mayhew and the job in Teddy's book; an update strikes the old note; Nick's lines stay in Nick's book", () => {
  const r = rig(); const g = r.g;
  assert.ok(g.loadPocketbook(TABLE) > 100, 'people + jobs + addresses loaded');
  g.bindPlaces((ref) => (ref === 'loc.flatiron_prow' ? { x: 12, z: -140 } : null));
  g.storyEvent('missionOpen', 'mission.dusk_on_broadway');
  const nb = g.notebook();
  assert.equal(nb.lead, 'char.teddy_arce'); assert.ok(nb.hand && /memo book/.test(nb.hand.book));
  const mayhew = nb.contacts.find((c) => c.character === 'char.carl_mayhew')!;
  assert.ok(mayhew && /For the record: no/.test(mayhew.note!), "Mayhew's line is narrative's");
  const job = nb.jobs.find((j) => j.id === 'mission.dusk_on_broadway')!;
  assert.equal(job.status, 'open'); assert.deepEqual(job.at, [12, -140], 'the job is pinned to the Flatiron');
  // done: struck with its line
  g.storyEvent('missionDone', 'mission.dusk_on_broadway');
  const done = g.notebook().jobs.find((j) => j.id === 'mission.dusk_on_broadway')!;
  assert.equal(done.status, 'done'); assert.equal(done.done, 'Walked. Listened. Said no.');
  // Mayhew's update on M-the_car: the old note struck through, the new one under it
  g.storyEvent('missionDone', 'mission.the_car');
  const m2 = g.notebook().contacts.find((c) => c.character === 'char.carl_mayhew')!;
  assert.ok(/I know now/.test(m2.note!)); assert.ok(/For the record: no/.test(m2.previous!));
  // a place found: the address with its waypoint
  g.storyEvent('placeFound', 'loc.flatiron_prow');
  const addr = g.notebook().addresses.find((a) => a.id === 'loc.flatiron_prow')!;
  assert.equal(addr.x, 12); assert.equal(addr.place, 'loc.flatiron_prow');
  // books per lead: nothing of Teddy's in Nick's book
  assert.equal(g.notebook('char.nick_varelas').contacts.length, 0, "Nick's book has none of Teddy's people");
  // the talk seed uses the table's wording for the same mission id
  const q = rig(); q.g.loadPocketbook(TABLE); q.g.noteJob({ id: 'mission.dusk_on_broadway', title: 'whatever', status: 'open' });
  assert.equal(q.g.notebook().jobs[0].title, 'Dusk on Broadway');
});
