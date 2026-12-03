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
  const snap = g.notebookStore.serialize(); const q = rig(); q.g.notebookStore.restore(JSON.parse(JSON.stringify(snap)));
  assert.equal(q.g.notebook().jobs.length, 2); assert.equal(q.g.notebook().contacts[0].name, 'Carl Mayhew');
});
