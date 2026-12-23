import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MapModel } from '../src/ui/map/MapModel';

const at = { x: -100, z: -300, inVehicle: true };
const fare = { x: -150, z: -990, label: '7 Av & W 23 St' }; // M3.2: "Fare: down Seventh to 23rd St", 691 m off

test('a job\'s destination pencils its route like a waypoint; the player\'s own pin wins (gameplay dr11)', () => {
  const m = new MapModel([], []);
  m.followObjective(fare, at);
  assert.deepEqual(m.waypoint, { x: fare.x, z: fare.z }); assert.equal(m.waypointBy, 'objective');
  m.followObjective(fare, at); const v = m.version; m.followObjective(fare, at);
  assert.equal(m.version, v, 'same target: nothing rebuilt every frame');
  m.followObjective({ x: 40, z: -500 }, at);
  assert.deepEqual(m.waypoint, { x: 40, z: -500 }, 'the next leg moves it');
  m.setWaypoint({ x: 0, z: 0 }, at);                  // the player pins their own
  m.followObjective(fare, at);
  assert.deepEqual(m.waypoint, { x: 0, z: 0 }); assert.equal(m.waypointBy, 'player', 'the pin wins');
  m.setWaypoint(null);                                 // and removes it: the objective's route comes back
  m.followObjective(fare, at);
  assert.equal(m.waypointBy, 'objective');
});

test('removing the objective\'s route, or arriving, keeps it off until the target changes; no target clears it', () => {
  const m = new MapModel([], []);
  m.followObjective(fare, at);
  m.setWaypoint(null);                                 // "Remove waypoint" on the map
  m.followObjective(fare, at);
  assert.equal(m.waypoint, null, 'not put straight back');
  m.followObjective({ x: 40, z: -500 }, at);
  assert.equal(m.waypointBy, 'objective', 'a new target pencils again');
  m.update(0.016, 41, -499, true);                     // arrived (within 18 m)
  assert.equal(m.waypoint, null);
  m.followObjective({ x: 40, z: -500 }, at);
  assert.equal(m.waypoint, null, 'no loop at the destination');
  m.followObjective(fare, at); m.followObjective(null, at);
  assert.equal(m.waypoint, null, 'the objective drops its target: the route goes with it');
});

test('only the player\'s own pin is saved; the objective\'s route comes back from the objective', () => {
  const m = new MapModel([], []);
  m.followObjective(fare, at);
  assert.equal(m.serialize().waypoint, null);
  m.setWaypoint({ x: 5, z: 6 }, at);
  const s = m.serialize(); assert.deepEqual(s.waypoint, { x: 5, z: 6 });
  const n = new MapModel([], []); n.deserialize(s);
  assert.equal(n.waypointBy, 'player');
});
