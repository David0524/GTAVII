import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createCombatantBodies } from '../src/engine/CombatantBodies';

// a fake Character and factory: spawnAsync resolves when the test says so, abort rejects and disposes
function fakeChar(log: string[], id: string) {
  const object = new THREE.Group();
  return {
    object, disposed: false,
    setLocomotion() {}, setAim() {}, setCarried() {}, holdClub() {}, setGuard() {}, setDowned() {}, update() {}, draw: async () => {}, holster: async () => {}, melee: async () => {},
    dispose() { this.disposed = true; log.push(`dispose ${id}`); object.removeFromParent(); },
  };
}

function setup() {
  const log: string[] = [], pending = new Map<string, () => void>();
  const factory = {
    spawn: () => { throw new Error('sync spawn used'); },
    spawnAsync(scene: THREE.Object3D, desc: { seed: number }, o: { signal: AbortSignal }) {
      const id = String(desc.seed);
      return new Promise((res, rej) => {
        const c = fakeChar(log, id);
        pending.set(id, () => { scene.add(c.object); res(c); });
        o.signal.addEventListener('abort', () => { log.push(`abort ${id}`); c.dispose(); rej(Object.assign(new Error('aborted'), { name: 'AbortError' })); });
      });
    },
  };
  const agents = new Map<string, unknown>();
  const gameplay = { on() {}, ai: { agents }, melee: { fighters: new Map() } };
  const cb = createCombatantBodies({ factory: factory as never, scene: new THREE.Scene(), gameplay: gameplay as never, playerPos: () => new THREE.Vector3(), ground: () => 0 });
  const agent = (id: string) => ({ id, faction: 'gang', pos: [1, 0, 2], vel: [0, 0], yaw: 0, alive: true, stance: 'stand', state: 'idle' });
  return { log, pending, agents, cb, agent };
}

test('combatant bodies build staged: no body until the build lands, then one body', async () => {
  const { pending, agents, cb, agent } = setup();
  agents.set('a1', agent('a1'));
  cb.update(0.016);
  assert.equal(cb.count, 0, 'no body while building');
  cb.update(0.016);
  assert.equal(pending.size, 1, 'one build in flight, not one per frame');
  const [, land] = [...pending][0]; land(); await new Promise((r) => setTimeout(r, 0));
  cb.update(0.016);
  assert.equal(cb.count, 1);
});

test('an agent that leaves mid-build aborts it (disposed), and a landed but unclaimed body is disposed', async () => {
  const { log, pending, agents, cb, agent } = setup();
  agents.set('a1', agent('a1')); agents.set('a2', agent('a2'));
  cb.update(0.016);
  const lands = [...pending.values()];
  lands[1](); await new Promise((r) => setTimeout(r, 0));   // a2 lands
  agents.clear();
  cb.update(0.016);
  assert.equal(cb.count, 0);
  assert.equal(log.filter((l) => l.startsWith('abort')).length, 1, 'a1 build aborted');
  assert.equal(log.filter((l) => l.startsWith('dispose')).length, 2, 'both disposed');
});
