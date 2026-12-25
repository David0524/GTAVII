/**
 * Melee feel, measured (oversight 2026-12-02: against GTA V / RDR2).
 *  1. Time and blows to put down a 90 hp brawler (the gym's sparring partner), per lead and weapon:
 *     light spam (press as soon as you can), the rhythm string (press inside the combo window), heavies only.
 *  2. NPC telegraphs vs a phone player's reaction (median 0.30 s, sd 0.08): the chance a parry press lands in the
 *     lead's parry window, and that a block simply catches it.
 *  3. Environment: how often a kick, a heavy and the combo finisher drive someone into a wall at 0.2–1.6 m.
 * npx tsx tools/gameplay/meleeBench.ts → docs/gameplay_melee_report.json
 */
import fs from 'node:fs';
import { MeleeSystem, ATTACKS, COMBO, NPC_TELEGRAPH, NPC_TELEGRAPH_ADD, type AttackKind, type FighterProfile } from '../../src/gameplay/combat/melee';
import { Rng } from '../../src/gameplay/core/rng';
import { DEFAULT_CONTENT } from '../../src/gameplay/data/defaults';
import type { WorldQuery } from '../../src/gameplay/core/world';

const W = (id: string) => DEFAULT_CONTENT.weapons.find((w) => w.id === id)!;
const LEADS = Object.fromEntries(DEFAULT_CONTENT.leads.map((l) => [l.id.replace('char.', '').split('_')[0], { ...l.melee, npc: false } as FighterProfile]));
const NPC: FighterProfile = { damage: 1, speed: 1, parryWindow: 0.1, dodgeIframes: 0.15, npc: true };
const DT = 1 / 60, HP = 90;

/** a wall `wallAt` metres behind the target (along -z), or none */
const world = (wallAt: number | null): WorldQuery => ({
  ground: () => 0,
  ray: (o, d, max) => { if (wallAt === null || d[2] >= -0.5) return null; const dist = (o[2] - -(1 + wallAt)) / -d[2]; return dist >= 0 && dist <= max ? { id: 'wall', point: [o[0], o[1], -(1 + wallAt)], normal: [0, 0, 1], dist, material: 'brick' } as never : null; },
});

function knockout(profile: FighterProfile, weapon: string, plan: 'spam' | 'rhythm' | 'heavy') {
  const m = new MeleeSystem(new Rng(3), world(null));
  m.add('p', { pos: [0, 0, 0], yaw: 0, weapon: W(weapon), profile, team: 'a' });
  m.add('t', { pos: [0, 0, -0.9], yaw: Math.PI, weapon: W('weapon.fists'), profile: NPC, team: 'b' });
  let dmg = 0, blows = 0, t = 0, finishers = 0;
  m.on('hit', (h) => { if (h.attacker === 'p') { dmg += h.damage; blows++; if (h.combo === 2) finishers++; } });
  m.on('push', (e) => { if (e.id === 't') { const f = m.fighters.get('t')!; f.pos[2] = Math.max(-1.0, Math.min(-0.8, f.pos[2])); } }); // he steps back in
  const p = m.fighters.get('p')!;
  while (dmg < HP && t < 60) {
    if (m.canAct(p)) {
      if (plan === 'heavy') m.attack('p', 'heavy');
      else if (plan === 'spam') m.attack('p', 'light');
      // rhythm: wait for the recover to finish, then press inside the window
      else if (p.state === 'idle') m.attack('p', 'light');
    }
    m.update(DT); t += DT;
  }
  return { seconds: +t.toFixed(2), blows, finishers };
}

// 1. knockouts
const ko: any[] = [];
for (const [lead, prof] of Object.entries(LEADS)) for (const weapon of ['weapon.fists', 'weapon.nightstick', 'weapon.bat']) for (const plan of ['spam', 'rhythm', 'heavy'] as const) ko.push({ lead, weapon: weapon.replace('weapon.', ''), plan, ...knockout(prof, weapon, plan) });
console.log('Putting down a 90 hp brawler (no defence):'); console.table(ko.filter((r) => r.weapon === 'fists'));

// 2. telegraphs and the parry
const rng = new Rng(11);
const gauss = () => { let u = 0, v = 0; while (u === 0) u = rng.next(); v = rng.next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const tele = (['light', 'heavy', 'kick'] as AttackKind[]).map((k) => ({ kind: k, npcWindup: +(ATTACKS[k].windup * NPC_TELEGRAPH + NPC_TELEGRAPH_ADD).toFixed(2) }));
const parry = Object.entries(LEADS).map(([lead, prof]) => {
  const row: any = { lead, window: prof.parryWindow };
  for (const t of tele) {
    let ok = 0, caught = 0; const N = 4000;
    for (let i = 0; i < N; i++) { const rt = 0.3 + 0.08 * gauss(); if (rt <= t.npcWindup && rt >= t.npcWindup - prof.parryWindow) ok++; if (rt <= t.npcWindup) caught++; }
    row[`parry_${t.kind}`] = +(ok / N).toFixed(2); row[`block_${t.kind}`] = +(caught / N).toFixed(2);
  }
  return row;
});
console.log('NPC telegraphs (s):', tele); console.log('A phone player (reaction 0.30 ± 0.08 s) reacting to the windup:'); console.table(parry);

// 3. slams
const slam: any[] = [];
for (const d of [0.2, 0.5, 0.8, 1.1, 1.4]) {
  const row: any = { wallBehind: d };
  for (const how of ['kick', 'heavy', 'finisher'] as const) {
    const m = new MeleeSystem(new Rng(5), world(d));
    m.add('p', { pos: [0, 0, 0], yaw: 0, weapon: W('weapon.fists'), profile: LEADS.teddy, team: 'a' });
    m.add('t', { pos: [0, 0, -0.9], yaw: Math.PI, weapon: W('weapon.fists'), profile: NPC, team: 'b' });
    let slams = 0; m.on('slam', () => slams++);
    const p = m.fighters.get('p')!;
    if (how === 'finisher') { for (let i = 0; i < 3; i++) { m.attack('p', 'light'); for (let s = 0; s < 120 && p.state !== 'idle'; s++) m.update(DT); m.fighters.get('t')!.pos[2] = -0.9; m.fighters.get('t')!.state = 'idle'; } }
    else { m.attack('p', how); for (let s = 0; s < 120; s++) m.update(DT); }
    row[how] = slams > 0;
  }
  slam.push(row);
}
console.log('Driven into a wall behind them:'); console.table(slam);
fs.writeFileSync('docs/gameplay_melee_report.json', JSON.stringify({ hp: HP, combo: COMBO, knockouts: ko, telegraphs: tele, parry, slam }, null, 1));
