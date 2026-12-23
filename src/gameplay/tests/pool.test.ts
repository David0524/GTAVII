import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Pool, POCKETS, TABLE } from '../arcade/pool';
import { Rng } from '../core/rng';
import { rig } from './harness';

test('pool geometry: a straight-in shot is easy, a thin cut is hard, a ball in the way blocks it', () => {
  const g = new Pool(new Rng(1));
  for (const b of g.balls) b.in = b.n > 2;
  g.balls[0].x = 0.6; g.balls[0].y = TABLE.h / 2;
  g.balls[1].x = 1.4; g.balls[1].y = TABLE.h / 2 + 0.0; // straight at the right... not a pocket: aim at corner instead
  // put ball 1 on the line cue -> corner pocket 2 (top right)
  const [px, py] = POCKETS[2]; const t = 0.6; g.balls[1].x = g.balls[0].x + (px - g.balls[0].x) * t; g.balls[1].y = g.balls[0].y + (py - g.balls[0].y) * t;
  const straight = g.plan(1, 2);
  assert.ok(straight.cutDeg < 3 && straight.chance > 0.5, JSON.stringify(straight));
  const cut = g.plan(1, 0);
  assert.ok(cut.chance < straight.chance, 'other pocket: a cut');
  g.balls[2].in = false; g.balls[2].x = (g.balls[0].x + g.balls[1].x) / 2; g.balls[2].y = (g.balls[0].y + g.balls[1].y) / 2;
  assert.equal(g.plan(1, 2).blocked, true);
});

test('pool: a good player with a steady meter beats a weak opponent most racks; a shark beats a novice', () => {
  let won = 0; for (let i = 0; i < 60; i++) if (new Pool(new Rng(100 + i), 70, 25).playOut(0.9) === 'player') won++;
  assert.ok(won >= 40, `strong vs weak: ${won}/60`);
  let lost = 0; for (let i = 0; i < 60; i++) if (new Pool(new Rng(300 + i), 30, 85).playOut(0.5) === 'opponent') lost++;
  assert.ok(lost >= 40, `novice vs shark: lost ${lost}/60`);
});

test('pool in the facade: money on it settles at the end; the view offers the easiest shots', () => {
  const r = rig(); r.g.inv.addMoney('char.teddy_arce', 50000);
  const m0 = r.g.inv.ensure('char.teddy_arce').money;
  const v = r.g.startPool({ opponent: 'Fats', rating: 20, stake: 2000 })!;
  assert.ok(v.options.length > 0 && v.options[0].chance >= v.options.at(-1)!.chance);
  assert.equal(r.g.inv.ensure('char.teddy_arce').money, m0 - 2000);
  for (let i = 0; i < 200 && !r.g.poolView()!.over; i++) { const o = r.g.poolView()!.options[0]; if (!o) break; r.g.poolShoot(o.ball, o.pocket, 0.95); }
  const over = r.g.poolView()!.over;
  assert.ok(over, 'the rack finished');
  assert.equal(r.g.inv.ensure('char.teddy_arce').money, over === 'player' ? m0 + 2000 : m0 - 2000);
});
