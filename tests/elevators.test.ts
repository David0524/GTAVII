import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Elevators, standPoint, elevatorBanks, moverDead, type ElevatorBank, type ElevatorDeps } from '../src/engine/Elevators';

// A Corwin-like bank: lobby (0) and the 9th floor; doors face +x (yaw -90°)
const bank: ElevatorBank = { id: 'b', x: 10, z: 5, yaw: -Math.PI / 2, w: 1.4, d: 1.6, stops: [{ y: 0, label: 'L' }, { y: 28.8, label: '9' }] };
const tower: ElevatorBank = { ...bank, id: 't', stops: [{ y: 0, label: 'L' }, { y: 6.4, label: '3' }, { y: 35.2, label: '11' }] };

function rig(banks: ElevatorBank[], at: { x: number; y: number; z: number }, pick: string | null = null) {
  const log: string[] = [], fades: number[] = [], ind: (string | null)[] = [];
  let frozen = false; const p = { ...at };
  const d: ElevatorDeps = {
    banks: () => banks, player: () => p,
    teleport: (x, y, z, h) => { Object.assign(p, { x, y, z }); log.push(`tp ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)} h${h.toFixed(2)}`); },
    freeze: (f) => { frozen = f; log.push(f ? 'freeze' : 'unfreeze'); },
    fade: (a) => fades.push(a), choose: async (_q, c) => { log.push(`choose ${c.map((x) => x.text).join('/')}`); return pick; },
    indicator: (t) => ind.push(t), sound: (e) => log.push(e),
  };
  return { e: new Elevators(d), p, log, fades, ind, frozen: () => frozen };
}
const run = (e: Elevators, secs: number) => { for (let t = 0; t < secs; t += 1 / 60) e.update(1 / 60); };

test('stand point is in front of the doors, facing out', () => {
  const s = standPoint(bank, 1);
  assert.ok(Math.abs(s.x - (10 + 0.8 + 0.7)) < 1e-9 && Math.abs(s.z - 5) < 1e-9 && s.y === 28.8);
});

test('two-stop ride: lobby → 9, dark while moving, ends clear and unfrozen', () => {
  const s0 = standPoint(bank, 0);
  const r = rig([bank], { x: s0.x + 0.3, y: 0.05, z: s0.z });
  assert.equal(r.e.prompt(), 'Elevator to 9');
  r.e.use(); assert.ok(r.e.busy && r.frozen());
  run(r.e, 8);
  assert.ok(!r.e.busy && !r.frozen());
  assert.equal(r.p.y, 28.8);
  assert.equal(r.fades.at(-1), 0);
  assert.ok(Math.max(...r.fades) === 1, 'goes fully dark');
  // the teleport happens only once the screen is black
  const tpAt = r.log.indexOf(r.log.find((l) => l.startsWith('tp'))!);
  assert.ok(tpAt > 0);
  assert.deepEqual(r.log.filter((l) => !l.startsWith('tp')), ['freeze', 'call', 'doors', 'ding', 'unfreeze']);
  assert.ok(r.ind.includes('▲ 9') && r.ind.at(-1) === null);
  assert.equal(r.e.prompt(), 'Elevator to L', 'now at the 9th-floor doors');
});

test('no prompt away from the doors or on another floor', () => {
  const s0 = standPoint(bank, 0);
  assert.equal(rig([bank], { x: s0.x + 3, y: 0, z: s0.z }).e.prompt(), null);
  assert.equal(rig([bank], { x: s0.x, y: 12, z: s0.z }).e.prompt(), null);
});

test('three stops ask which floor; cancelling leaves the player where they were', async () => {
  const s0 = standPoint(tower, 0);
  const r = rig([tower], { x: s0.x, y: 0, z: s0.z }, '2');
  assert.equal(r.e.prompt(), 'Take the elevator');
  r.e.use(); await new Promise((res) => setTimeout(res, 0));
  assert.ok(r.log.includes('choose 3/11'));
  run(r.e, 8);
  assert.equal(r.p.y, 35.2);
  const c = rig([tower], { x: s0.x, y: 0, z: s0.z }, null);
  c.e.use(); await new Promise((res) => setTimeout(res, 0)); run(c.e, 2);
  assert.ok(!c.e.busy && !c.frozen() && c.p.y === 0 && !c.log.some((l) => l.startsWith('tp')));
});

test('ride time is capped (an 11-floor ride is not a minute of black)', () => {
  const s0 = standPoint(tower, 0);
  const r = rig([{ ...tower, stops: [tower.stops[0], tower.stops[2]] }], { x: s0.x, y: 0, z: s0.z });
  r.e.use(); let t = 0; while (r.e.busy && t < 20) { r.e.update(1 / 60); t += 1 / 60; }
  assert.ok(t < 0.9 + 4.0 + 0.5 + 0.1, `took ${t.toFixed(2)} s`);
});

test('UI dial gets a sweeping fractional stop index, then null', () => {
  const s0 = standPoint(tower, 0), dials: ({ at: number; dir: number } | null)[] = [];
  const r = rig([{ ...tower, stops: [tower.stops[0], tower.stops[2]] }], { x: s0.x, y: 0, z: s0.z });
  (r.e as unknown as { d: ElevatorDeps }).d.dial = (s) => dials.push(s && { at: s.at, dir: s.dir });
  r.e.use(); run(r.e, 8);
  const ats = dials.filter(Boolean).map((d) => d!.at);
  assert.ok(ats.length > 5 && ats[0] < 0.5 && Math.abs(ats.at(-1)! - 1) < 1e-9 && ats.every((a, i) => i === 0 || a >= ats[i - 1]));
  assert.equal(dials.at(-1), null);
  assert.ok(r.ind.every((t) => t === null), 'no text indicator when the dial is there');
});

test('a dead bank (Corwin before M19 restores power) gives no banks, so no prompt', () => {
  const m = { id: 'corwin', x: 0, z: 0, yaw: 0, w: 1.4, d: 1.3, stops: [0, 28.8, 35.2], labels: ['L', '9', '11'], deadWhen: { all: ['flag.corwin_power_cut'], none: ['flag.corwin_power_restored'] } };
  const src = { movers: () => [m] }, flags = new Set<string>();
  const has = (f: string) => flags.has(f);
  assert.equal(elevatorBanks(src, 'x', has).length, 1);
  flags.add('flag.corwin_power_cut'); assert.ok(moverDead(m, has)); assert.equal(elevatorBanks(src, 'x', has).length, 0);
  flags.add('flag.corwin_power_restored'); assert.equal(elevatorBanks(src, 'x', has).length, 1);
  assert.deepEqual(elevatorBanks(src, 'x', has)[0].stops.map((s) => s.label), ['L', '9', '11']);
});

// gameplay fh24 / oversight P1: a floor menu that never answers (replaced by another menu, or closed) must not hold
// the doors forever; a stray answer (a label, a stop not in the bank) never strands the ride
test('a floor menu that never answers times out back to the doors', async () => {
  const s0 = standPoint(tower, 0);
  const r = rig([tower], { x: s0.x, y: 0, z: s0.z });
  (r.e as unknown as { d: ElevatorDeps }).d.choose = () => new Promise(() => {});
  r.e.use(); await new Promise((res) => setTimeout(res, 0));
  assert.equal(r.e.state.phase, 'choosing'); assert.equal(r.e.prompt(), null);
  run(r.e, Elevators.CHOOSE_TIMEOUT + 1);
  assert.equal(r.e.state.phase, 'idle'); assert.equal(r.e.prompt(), 'Take the elevator'); assert.ok(!r.frozen());
});
test('a floor answered by its label rides; an answer that is no stop cancels', async () => {
  const s0 = standPoint(tower, 0);
  const a = rig([tower], { x: s0.x, y: 0, z: s0.z }, '11');
  a.e.use(); await new Promise((res) => setTimeout(res, 0)); run(a.e, 8);
  assert.equal(a.p.y, 35.2); assert.equal(a.e.state.phase, 'idle');
  const b = rig([tower], { x: s0.x, y: 0, z: s0.z }, '7');
  b.e.use(); await new Promise((res) => setTimeout(res, 0)); run(b.e, 2);
  assert.equal(b.e.state.phase, 'idle'); assert.equal(b.p.y, 0); assert.ok(!b.frozen());
  assert.equal(b.e.prompt(), 'Take the elevator');
});
test('a superseded menu (answered null) frees the doors at once', async () => {
  const s0 = standPoint(tower, 0);
  let answer: ((id: string | null) => void) | null = null;
  const r = rig([tower], { x: s0.x, y: 0, z: s0.z });
  (r.e as unknown as { d: ElevatorDeps }).d.choose = () => new Promise((res) => { answer = res; });
  r.e.use(); await new Promise((res) => setTimeout(res, 0));
  assert.equal(r.e.state.phase, 'choosing');
  answer!(null); await new Promise((res) => setTimeout(res, 0));
  assert.equal(r.e.state.phase, 'idle'); assert.equal(r.e.prompt(), 'Take the elevator');
});

test('nobody upstairs has the ride to beat him in the dark: he arrives as it ends, still black, once', () => {
  const s0 = standPoint(tower, 0);
  const r = rig([{ ...tower, stops: [tower.stops[0], tower.stops[2]] }], { x: s0.x, y: 0, z: s0.z });
  r.e.use(); let up = 0, seen = 1; for (let t = 0; r.e.busy && t < 20; t += 1 / 60) { r.e.update(1 / 60); if (r.p.y > 30) { if (!up) seen = r.fades.at(-1)!; up += 1 / 60; } }
  assert.equal(seen, 1, 'moved while black'); assert.ok(up > 0.5 && up < 1.1, `${up.toFixed(2)} s upstairs before the picture is back`);
  assert.equal(r.log.filter((l) => l.startsWith('tp')).length, 1);
});

test('the goal on another floor: the way begins at the elevator; on this floor, or with no stop there, it does not', async () => {
  const { wayByElevator } = await import('../src/engine/Elevators'); const bank = { id: 'b', x: 5, z: 0, yaw: 0, w: 1.6, d: 1.6, stops: [{ y: 0.8, label: 'L' }, { y: 46.2, label: '11' }] };
  assert.equal(wayByElevator([bank], { x: 0, y: 0.8, z: 0 }, 46.2)?.label, 'Elevator to 11'); assert.equal(wayByElevator([bank], { x: 0, y: 46.2, z: 0 }, 0.9)?.label, 'Elevator to the lobby');
  assert.equal(wayByElevator([bank], { x: 0, y: 0.8, z: 0 }, 1.2), null); assert.equal(wayByElevator([bank], { x: 0, y: 0.8, z: 0 }, 20), null);
});

test('the picture waits for a floor that is still loading, but not for ever', () => {
  const s0 = standPoint(tower, 0), ride = (floor: () => boolean) => {
    const r = rig([{ ...tower, stops: [tower.stops[0], tower.stops[2]] }], { x: s0.x, y: 0, z: s0.z }); (r.e as unknown as { d: { floor: () => boolean } }).d.floor = floor;
    r.e.use(); let t = 0; for (; r.e.busy && t < 20; t += 1 / 60) r.e.update(1 / 60); return t; };
  const there = ride(() => true); let n = 0;
  assert.ok(Math.abs(ride(() => ++n > 60) - there - 1) < 0.1, 'a second late: a second longer');
  assert.ok(Math.abs(ride(() => false) - there - 3) < 0.1, 'never there: three seconds at most');
});
