/**
 * Vehicle combat and 1974 pursuit, measured (oversight 2026-12-02, against GTA V / RDR2).
 *  1. Drive-by: the chance a round lands on a man (a 0.5 m wide torso) by seat and side, speed and range.
 *  2. The passenger gunner: seconds to the first and second tyre on a car beside you, by skill, range and your speed.
 *  3. The police response by tier (no helicopters), and the pursuit roles on a violent case (the ram).
 *  4. Ram outcomes (PIT, T-bone, shunt) at the thresholds.
 * npx tsx tools/gameplay/vehicleBench.ts → docs/gameplay_vehicle_report.json
 */
import fs from 'node:fs';
import { Gun, NEUTRAL_MODS } from '../../src/gameplay/combat/weapons';
import { DEFAULT_CONTENT } from '../../src/gameplay/data/defaults';
import { Rng } from '../../src/gameplay/core/rng';
import { DRIVEBY_SPREAD, driveByArc } from '../../src/gameplay/index';
import { needs } from '../../src/gameplay/police/police';
import { assignPursuit } from '../../src/gameplay/police/pursuit';
import { ramOutcome } from '../../src/gameplay/cars/theft';
import { rig } from '../../src/gameplay/tests/harness';

const W = (id: string) => DEFAULT_CONTENT.weapons.find((w) => w.id === id)!;
const rng = new Rng(9);
const disc = (r: number) => { const a = rng.next() * Math.PI * 2, d = Math.sqrt(rng.next()) * r; return Math.hypot(Math.cos(a) * d, Math.sin(a) * d); };

// 1. drive-by
const driveby: any[] = [];
for (const weapon of ['weapon.service', 'weapon.smg']) for (const seat of ['driver', 'passenger'] as const) for (const side of ['own', 'across'] as const) for (const speed of [0, 12]) {
  const off = (seat === 'driver') === (side === 'own') ? Math.PI / 2 : -Math.PI / 2; // straight out of that side's window
  const arc = driveByArc(seat, off);
  const g = new Gun(W(weapon));
  const cone = g.spread(true, Math.min(1, speed / 3.4), { ...NEUTRAL_MODS, aimMul: DRIVEBY_SPREAD * arc.spreadMul }) * Math.PI / 180;
  const row: any = { weapon: weapon.replace('weapon.', ''), seat, side, speedMs: speed, coneDeg: +(cone * 180 / Math.PI).toFixed(1) };
  for (const d of [8, 15, 25]) { let hit = 0; const half = Math.atan(0.25 / d); for (let i = 0; i < 4000; i++) if (disc(cone) < half) hit++; row[`hit@${d}m`] = +(hit / 4000).toFixed(2); }
  driveby.push(row);
}
console.log('Drive-by (one round on a man, aiming):'); console.table(driveby);

// 2. the gunner
const gunner: any[] = [];
for (const skill of [0.4, 0.6, 0.9]) for (const dist of [8, 15, 25]) for (const speed of [0, 12]) {
  const r = rig(); r.g.inv.ensure('char.teddy_arce').money = 0;
  r.g.addCar('t', dist, 0, 0, 0);
  r.g.setContext({ vehicle: { id: 'mine', vclass: 'sedan', colour: 'tan', seat: 'driver' } as never, vehicleYaw: 0, speed });
  r.g.setGunner({ id: 'nick', weapon: 'weapon.service', skill }); r.g.gunnerTarget('t');
  const hits: number[] = []; let t = 0;
  r.g.on('tyreShot', (e) => { if (e.vehicleId === 't') hits.push(t); });
  for (; t < 20 && hits.length < 2; t += 1 / 30) r.step(1 / 30);
  gunner.push({ skill, dist, speedMs: speed, firstTyreSec: hits[0] !== undefined ? +hits[0].toFixed(1) : null, secondTyreSec: hits[1] !== undefined ? +hits[1].toFixed(1) : null });
}
console.log('Passenger gunner on a car beside you (service revolver):'); console.table(gunner);

// 3. police
const tiers = [1, 2, 3, 4, 5].map((t) => ({ tier: t, ...needs(t) }));
tiers.push({ tier: 'officer down' as never, ...needs(5, true) });
const roles = (ram: boolean) => assignPursuit([{ id: 'a', car: true, x: 0, z: 20, seesSuspect: true }, { id: 'b', car: true, x: 5, z: 30, seesSuspect: true }, { id: 'c', car: true, x: 50, z: 50, seesSuspect: false }], { x: 0, z: 0, vx: 0, vz: -15, inVehicle: true } as never, () => [], { ram }).map((x) => `${x.id}:${x.role}`).join(' ');
const police = { tiers, helicopterAnywhere: tiers.some((t: any) => t.helicopter), rolesOrdinary: roles(false), rolesViolent: roles(true) };
console.log('Police response by tier:'); console.table(tiers); console.log('roles, ordinary:', police.rolesOrdinary, '| violent:', police.rolesViolent);

// 4. rams
const rams = [
  { contact: 'rear_quarter', closing: 4, angleDeg: 25, targetSpeed: 12 }, { contact: 'rear_quarter', closing: 2, angleDeg: 25, targetSpeed: 12 },
  { contact: 'rear_quarter', closing: 4, angleDeg: 70, targetSpeed: 12 }, { contact: 'side', closing: 10, angleDeg: 90, targetSpeed: 5 },
  { contact: 'side', closing: 6, angleDeg: 90, targetSpeed: 5 }, { contact: 'rear', closing: 7, angleDeg: 0, targetSpeed: 10 },
].map((x) => ({ ...x, outcome: ramOutcome(x as never)?.kind ?? '—' }));
console.log('Rams:'); console.table(rams);
fs.writeFileSync('docs/gameplay_vehicle_report.json', JSON.stringify({ driveby, gunner, police, rams }, null, 1));
