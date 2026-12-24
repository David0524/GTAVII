/** HealthSystem.update passes over the unhurt early: states, clock and events must be exactly the original loop's. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HealthSystem, REGIONS, BLEED_FLOOR, CLOT_MINOR, REGEN_DELAY, REGEN_RATE, NATURAL_RECOVERY, type DamageInput } from '../src/gameplay/health/Health';
import { Rng } from '../src/gameplay/core/rng';

const FIRE_DPS = 8;
/** the original update, verbatim */
class Original extends HealthSystem {
  override update(dt: number) {
    const self = this as any;
    this.time += dt;
    for (const s of this.states.values()) {
      if (s.dead) continue;
      s.sinceDamage += dt;
      if (s.bleeds.length) {
        for (const b of s.bleeds) b.age += dt;
        s.bleeds = s.bleeds.filter((b) => !(b.minor && b.age > CLOT_MINOR));
        const loss = this.bleedRate(s) * dt;
        const floor = s.isPlayer ? s.maxHp * BLEED_FLOOR : 0;
        if (s.hp > floor) s.hp = Math.max(floor, s.hp - loss);
        if (s.hp <= 0) { self.kill(s, 'bullet'); continue; }
      }
      if (s.burning > 0) {
        s.burning -= dt;
        s.hp = Math.max(0, s.hp - FIRE_DPS * dt); s.sinceDamage = 0;
        if (s.hp <= 0) { self.kill(s, 'fire'); continue; }
      }
      if (s.penaltyT > 0) { s.penaltyT -= dt; if (s.penaltyT <= 0) s.penalty = 0; }
      if (s.hp > this.effMax(s)) s.hp = this.effMax(s);
      const ceil = this.effMax(s) * s.regenCeiling;
      if (s.sinceDamage > REGEN_DELAY && s.bleeds.length === 0 && s.hp < ceil) s.hp = Math.min(ceil, s.hp + REGEN_RATE * dt);
      for (const r of REGIONS) if (s.wear[r] > 0) s.wear[r] = Math.max(0, s.wear[r] - NATURAL_RECOVERY * dt);
    }
  }
}

test('an hour of random harm and treatment: identical states and events', () => {
  const rng = new Rng(21), pair = [new Original(), new HealthSystem()], logs: string[][] = [[], []];
  pair.forEach((h, i) => { for (const k of ['damaged', 'injured', 'died', 'bleeding', 'healed'] as const) h.on(k, (e) => logs[i].push(k + JSON.stringify(e))); });
  const both = (f: (h: HealthSystem) => void) => pair.forEach(f);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rng.range(0, a.length))];
  let n = 0, unhurt = 0, hurt = 0; const ids: string[] = [];
  const spawn = () => { const id = `p${n++}`, o = { maxHp: pick([70, 100, 110, 33.3]), isPlayer: rng.chance(0.1), regenCeiling: pick([undefined, 0.6, 1, 1.2, 0]), armor: rng.chance(0.2) ? 40 : 0 }; ids.push(id); both((h) => h.register(id, o)); };
  for (let i = 0; i < 40; i++) spawn();
  for (let f = 0; f < 60000; f++) {
    if (rng.chance(0.05)) {
      const id = pick(ids), op = Math.floor(rng.range(0, 12)), x = rng.range(0, 1);
      const d: DamageInput = { type: pick(['bullet', 'melee', 'impact', 'fire', 'fall'] as const), amount: x * 30, region: pick([...REGIONS, undefined]), ...(rng.chance(0.2) ? { bleed: 0.4 } : {}), ...(rng.chance(0.2) ? { downAt: 1 } : {}) };
      if (op < 4) both((h) => h.damage(id, d));
      else if (op === 4) both((h) => h.treat(id, { stopBleeding: true, wearRelief: x, heal: 30, extinguish: true }));
      else if (op === 5) both((h) => h.restore(id, x < 0.7 ? 1 : x));
      else if (op === 6) both((h) => h.penalize(id, x * 0.4, x * 40));
      else if (op === 7) both((h) => h.clearPenalty(id));
      else if (op === 8) both((h) => h.heal(id, x * 200));
      else if (op === 9) both((h) => h.deserialize(id, h.serialize(id)));
      // code elsewhere writes the state directly
      else if (op === 10) both((h) => { const s = h.state(id)!; if (x < 0.3) s.wear.leg_l = x; else if (x < 0.5) s.burning = x; else if (x < 0.7) s.maxHp *= 1.1; else if (x < 0.8) s.hp = s.maxHp + 5; else s.penalty = 0.1; });
      else { ids.splice(ids.indexOf(id), 1); both((h) => h.remove(id)); spawn(); }
    }
    const dt = rng.chance(0.01) ? 0 : rng.range(0.004, 0.1); both((h) => h.update(dt));
    if (f % 10 === 0) { assert.deepStrictEqual([...pair[1].states], [...pair[0].states], `frame ${f}`); for (const s of pair[1].states.values()) if (s.hp === s.maxHp) unhurt++; else hurt++; }
  }
  assert.equal(pair[1].time, pair[0].time); assert.deepStrictEqual(logs[1], logs[0]);
  assert.ok(unhurt > 10000 && hurt > 10000 && logs[0].length > 1000, `${unhurt} unhurt, ${hurt} hurt, ${logs[0].length} events`);
});
