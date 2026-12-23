/**
 * Vehicle theft, measured (oversight 2026-12-02, against GTA V / RDR2).
 *  1. Parked car: seconds from reaching it to driving away, per lead and lock state, with a phone player's slim-jim
 *     timing (aim 0.5 ± 0.12) retried until it gives, then the hot-wire (stalls 25% at 88°F and up).
 *     Smashing the window is instant and loud (noise radius 40 m vs a slim jim's 4 m).
 *  2. Occupied: the driver's reaction by gun / bare hands and nerve (carjackOdds), with Nick's menace.
 * npx tsx tools/gameplay/carjackBench.ts → docs/gameplay_carjack_report.json
 */
import fs from 'node:fs';
import { Cars, ENTRY, carjackOdds } from '../../src/gameplay/cars/theft';
import { Rng } from '../../src/gameplay/core/rng';
import { effects } from '../../src/gameplay/player/skills';
import { DEFAULT_CONTENT } from '../../src/gameplay/data/defaults';

const rng = new Rng(17), N = 3000;
const gauss = () => { let u = 0; while (u === 0) u = rng.next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng.next()); };
const leads = DEFAULT_CONTENT.leads.map((l) => ({ id: l.id, name: l.id.replace('char.', '').split('_')[0], lockMul: effects({ ...l.skills } as never).lockTime }));

const parked: any[] = [];
for (const l of leads) for (const tempF of [72, 92]) for (const how of ['slimjim', 'smash'] as const) {
  const secs: number[] = []; let tries = 0, stalls = 0;
  for (let i = 0; i < N; i++) {
    const cars = new Cars(new Rng(1000 + i)); cars.add({ id: 'c', vclass: 'sedan', colour: 'tan', locked: true, keysIn: false });
    let t = 0;
    if (how === 'slimjim') { for (let k = 0; k < 20; k++) { tries++; const e = cars.enter('c', l.id, 'slimjim', { lockMul: l.lockMul, timing: 0.5 + 0.12 * gauss() }); t += e.seconds; if (e.ok) break; } }
    else t += cars.enter('c', l.id, 'smash', { lockMul: l.lockMul }).seconds;
    for (let k = 0; k < 10; k++) { const h = cars.enter('c', l.id, 'hotwire', { lockMul: l.lockMul, tempF }); t += h.seconds; if (h.ok) break; stalls++; }
    secs.push(t);
  }
  secs.sort((a, b) => a - b);
  parked.push({ lead: l.name, lockMul: +l.lockMul.toFixed(2), how, tempF, medianSecs: +secs[N >> 1].toFixed(1), p90Secs: +secs[Math.floor(N * 0.9)].toFixed(1), slimjimTries: how === 'slimjim' ? +(tries / N).toFixed(2) : 0, stallsPerTheft: +(stalls / N).toFixed(2), noiseM: ENTRY[how].noise });
}
console.log('A locked parked car to driving away:'); console.table(parked);

const react: any[] = [];
for (const armed of [true, false]) for (const nerve of [0.2, 0.5, 0.9]) for (const intim of [0, 0.5]) {
  const o = carjackOdds(armed, nerve, intim);
  react.push({ armed, nerve, menace: intim, ...Object.fromEntries(Object.entries(o).map(([k, v]) => [k, +v.toFixed(2)])) });
}
console.log('A carjacked driver:'); console.table(react);
fs.writeFileSync('docs/gameplay_carjack_report.json', JSON.stringify({ parked, carjack: react, entry: ENTRY }, null, 1));
