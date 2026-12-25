import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { rig } from './harness';
import { TUNE_DEFAULTS, KNOBS, setTune, resetTune, changedTune } from '../tuning';
import { Stealth } from '../stealth/stealth';
import { STOP_MATCH } from '../police/police';
import { SIGHT_DAY } from '../police/witnesses';
import { LOCK_CONE_DEG, NUDGE_PX, NUDGE_SNAP, LOCK_RANGE, lockRangeFor } from '../combat/aim';
import { BILL_BASE } from '../outcomes';

afterEach(() => resetTune());
const P = (o: Record<string, unknown> = {}) => ({ x: 0, z: 0, crouch: false, speed: 1.2, sprinting: false, noise: 0, light: 1, outfit: null, carrying: 'none', weaponDrawn: false, ...o }) as any;
const meterAfter = (secs: number) => { const s = new Stealth(); s.begin({ watchers: [{ id: 'g', at: [0, -10], yaw: Math.PI }], zones: [{ id: 'z', x: 0, z: 0, r: 30, restricted: true }] }); for (let t = 0; t < secs; t += 1 / 30) s.update(1 / 30, P(), () => true); return s; };

test('tuning: defaults are the shipped constants, every knob has a range that contains its default', () => {
  assert.equal(TUNE_DEFAULTS.stopMatch, STOP_MATCH); assert.equal(TUNE_DEFAULTS.lockCone, LOCK_CONE_DEG);
  assert.equal(TUNE_DEFAULTS.nudgePx, NUDGE_PX); assert.equal(TUNE_DEFAULTS.nudgeSnap, NUDGE_SNAP); assert.equal(TUNE_DEFAULTS.hospitalBill, BILL_BASE);
  assert.ok(SIGHT_DAY > 0);
  for (const k of KNOBS) assert.ok(k.min <= TUNE_DEFAULTS[k.key] && TUNE_DEFAULTS[k.key] <= k.max, k.key);
  assert.deepEqual(new Set(KNOBS.map((k) => k.key)), new Set(Object.keys(TUNE_DEFAULTS)), 'one knob per value');
  assert.equal(setTune('stealthFill', 99), 3, 'clamped'); assert.deepEqual(changedTune(), { stealthFill: 3 });
  resetTune(); assert.deepEqual(changedTune(), {});
});

test('tuning takes effect live: suspicion fill and drain, lock range, the hospital bill', () => {
  const base = meterAfter(0.5).view().meter;
  setTune('stealthFill', 2);
  assert.ok(Math.abs(meterAfter(0.5).view().meter - 2 * base) < 0.05, 'double fill, double meter');
  resetTune();
  // drain: fill, then out of sight past the memory
  const drainBy = (mul: number) => { setTune('stealthDrain', mul); const s = meterAfter(0.8); const m0 = s.view().meter; for (let t = 0; t < 3.2; t += 1 / 30) s.update(1 / 30, P(), () => false); return m0 - s.view().meter; };
  assert.ok(drainBy(2) > drainBy(1) * 1.5);
  setTune('lockRange', 0.5); assert.equal(lockRangeFor(null), LOCK_RANGE * 0.5);
  resetTune();
  const r = rig(); setTune('hospitalBill', 3000);
  assert.equal(r.g.outcomes.hospitalBill('player'), 3000);
});

test('session recorder: stealth, aim and outcome numbers, and every tuning change is logged', () => {
  const r = rig();
  r.g.inv.ensure('char.teddy_arce').money = 50000;
  r.g.session.tuned('stealthFill', 1.5);
  r.g.beginStealth({ watchers: [{ id: 'sec', at: [0, -8], yaw: Math.PI }], zones: [{ id: 'z', x: 0, z: 0, r: 20, restricted: true }] });
  r.g.setContext({ speed: 1.2 });
  r.step(6);
  r.g.outcomes.wasted('char.teddy_arce', [0, 0]);
  const x = r.g.session.export();
  assert.equal(x.summary.stealth.spotted, 1);
  assert.ok(x.summary.stealth.medianSecsToSpotted! > 0.3 && x.summary.stealth.medianSecsToSpotted! < 6, `${x.summary.stealth.medianSecsToSpotted}`);
  assert.equal(x.summary.outcomes.wasted, 1);
  assert.ok(x.samples.some((s) => s.kind === 'tune' && s.info?.key === 'stealthFill'));
  assert.ok(JSON.stringify(x).length < 200000);
});
