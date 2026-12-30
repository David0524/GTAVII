// No note to ourselves may reach the player's screen: "invented", TODO, ids, explanations in brackets (narrative/tools/notes_on_screen.py has the rules).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

test('no text the player can read carries a note of ours', () => {
  const r = spawnSync('python3', ['narrative/tools/notes_on_screen.py', '--check'], { encoding: 'utf8' });
  assert.equal(r.error, undefined, 'python3 is needed for this test');
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
