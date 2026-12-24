/** A body whose build is cancelled before it has a skeleton ends quietly: Continue does this when the save's lead is not Teddy. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Character } from '../src/characters/Character';

test('buildAsync, aborted before the skeleton exists, resolves false', async () => {
  const c = Object.create(Character.prototype) as Record<string, unknown>;
  Object.assign(c, { deferredPending: true, deferred: null, dropped: [], meshes: [], object: new THREE.Group(), assembleRequest: () => ({}) });
  const ac = new AbortController(); ac.abort();
  assert.equal(await (c as unknown as Character).buildAsync(ac.signal, async () => null), false);
});
