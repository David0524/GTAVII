import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nearestRest, isHome, bedDistance, hoursUntil, bindSkips } from '../src/engine/Rest.ts';
import { followStep } from '../src/engine/companionFollow.ts';
import { TimeKeeper } from '../src/gameplay/time.ts';
import homes from '../content/homes.json' with { type: 'json' };
import interiors from '../content/interiors.json' with { type: 'json' };

const markers = [
  { type: 'bed', x: 1, y: 30, z: 0, name: "Teddy's bed" },
  { type: 'wait', x: 0, y: 0, z: 1, name: 'lobby sofa' },
  { type: 'shop', x: 0, y: 0, z: 0 },
];

test('rest: a bed only at home, a wait anywhere, same floor only', () => {
  assert.equal(nearestRest(markers, { x: 1, y: 30, z: 0.5 }, true)?.kind, 'bed');
  assert.equal(nearestRest(markers, { x: 1, y: 30, z: 0.5 }, false), null);
  assert.equal(nearestRest(markers, { x: 0, y: 0, z: 0.2 }, false)?.name, 'lobby sofa');
  assert.equal(nearestRest(markers, { x: 0, y: 0, z: 4 }, true), null);
});

test("rest: Teddy's home is Corwin 9F (a cell of the Corwin lobby build): at home only by his bed", () => {
  const parent = new Map(interiors.interiors.map((u: { id: string; parent?: string }) => [u.id, u.parent]));
  const H = homes.homes.filter((h) => h.lead.startsWith('char.')).map((h) => ({ ...h, parent: parent.get(h.interior) }));
  const lobby = { interiorId: 'interior.corwin_lobby', cell: 'room_9F' };
  assert.equal(H.find((h) => h.lead === 'char.teddy_arce')?.parent, 'interior.corwin_lobby');
  assert.ok(isHome(lobby, 'char.teddy_arce', H, bedDistance(markers, { x: 1, y: 30, z: 2 })));
  assert.ok(!isHome({ ...lobby, cell: 'lobby' }, 'char.teddy_arce', H, bedDistance(markers, { x: 0, y: 0, z: 0 })));
  assert.ok(!isHome(lobby, 'char.delphine_moore', H, 1));
  assert.ok(!isHome(null, 'char.teddy_arce', H, 0));
});

test('rest: hours until a clock time roll to tomorrow', () => {
  assert.equal(hoursUntil(23 * 60 + 40, '07:00'), 7 + 20 / 60);
  assert.equal(hoursUntil(6 * 60, '07:00'), 1);
  assert.equal(hoursUntil(7 * 60, '07:00'), 24);
});

test('rest: gameplay sleep/wait skips reach the world clock; live, hospital and custody do not', () => {
  const tk = new TimeKeeper(); let moved = 0;
  bindSkips(tk, (m) => { moved += m; });
  tk.advance(7.5, 'sleep'); assert.equal(moved, 450);
  tk.advance(2, 'wait'); assert.equal(moved, 570);
  tk.advance(4, 'hospital'); tk.advance(8, 'custody'); assert.equal(moved, 570);
  tk.setClock({ minutes: tk.clock.minutes + 10 }); assert.equal(moved, 570); // live play is the engine's own clock
});

test('follow: a companion keeps pace with a walking player (<= 2.5 m) and holds still while the player turns', () => {
  const c = { x: 1.6, z: 0, vx: 0, vz: 0 } as { x: number; z: number; vx: number; vz: number; slotH?: number };
  const p = { x: 0, z: 0, heading: 0, vx: 0, vz: -1.9 };
  let worst = 0;
  for (let i = 0; i < 600; i++) { p.z += p.vz / 60; followStep(c, p, 1 / 60); worst = Math.max(worst, Math.hypot(c.x - p.x, c.z - p.z)); }
  assert.ok(worst < 2.5, `drifted to ${worst.toFixed(2)} m`);
  // look-around on the spot: the slot must not swing round the player
  p.vx = p.vz = 0; for (let i = 0; i < 120; i++) followStep(c, p, 1 / 60);
  const before = { x: c.x, z: c.z };
  for (let i = 0; i < 300; i++) { p.heading += Math.PI / 300; followStep(c, p, 1 / 60); }
  assert.ok(Math.hypot(c.x - before.x, c.z - before.z) < 0.3);
});

test('follow: he keeps up with a running (3.4 m/s) and a sprinting (6 m/s) lead, turning corners', () => {
  for (const v of [3.4, 6]) {
    const c = { x: 1.6, z: 0, vx: 0, vz: 0 } as { x: number; z: number; vx: number; vz: number; slotH?: number };
    const p = { x: 0, z: 0, heading: 0, vx: 0, vz: -v };
    let worst = 0;
    for (let i = 0; i < 60 * 40; i++) {
      if (i % 600 === 300) { const h = p.heading - Math.PI / 2; p.heading = h; p.vx = -Math.sin(h) * v; p.vz = -Math.cos(h) * v; } // a corner every 10 s
      p.x += p.vx / 60; p.z += p.vz / 60; followStep(c, p, 1 / 60);
      if (i > 120) worst = Math.max(worst, Math.hypot(c.x - p.x, c.z - p.z));
    }
    assert.ok(worst < 6, `${v} m/s: drifted to ${worst.toFixed(2)} m`);
  }
});
