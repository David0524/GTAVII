/** People stand and walk upright: the numbers of tools/characters/posture.ts within what gait studies measure, on the leads and a street of others. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('upright standing and walking, shoulders where the body has them, arms swinging as far as people\'s', () => {
  // (Nick and the heavy walk lean back over the belly and stand wider, as oversight asked on 24 December; cadence is judged only up to a walker's own easy pace)
  const seeds = Array.from({ length: 24 }, (_, i) => i + 1).join(','), out = execFileSync('npx', ['tsx', 'tools/characters/posture.ts', '--seeds', seeds, '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const rows = JSON.parse(out.slice(out.indexOf('['))) as Record<string, number & string>[], bind = new Map(rows.filter((r) => r.do === 'own bind').map((r) => [r.who, r])), bad: string[] = [], within = (r: Record<string, number & string>, k: string, v: number, lo: number, hi: number) => { if (v < lo || v > hi) bad.push(`${r.who}, ${r.age}, ${r.do}: ${k} ${v.toFixed(1)}, wanted ${lo} to ${hi}`); };
  let up = 0, walks = 0; const kinds = new Set<string>();
  for (const r of rows) {
    if (r.do === 'own bind') continue; const b = bind.get(r.who)!, stand = r.do === 'stand', old = r.age > 62, held = /pockets|handsback|cane/.test(r.do);
    within(r, 'trunk', r.trunk, stand ? -3 : r.do === 'walk_heavy' ? -4.5 : -1, stand ? (old ? 7 : 5) : old ? 11 : 7.5); within(r, 'shoulders ahead of where the body has them (cm)', r.sh - b.sh, r.who === 'nick_varelas' ? -4 : -2, old ? 6 : 4.2); within(r, 'head ahead of the shoulders (cm)', r.ear, -2, old ? 6 : 4);
    if (stand) { within(r, 'hips ahead of the ankles (cm)', r.hip, -1.5, 5); continue; }
    walks++; kinds.add(r.do); if (r.trunk < 7) up++; within(r, 'pelvis range', r.tilt, 2, 9); within(r, 'ankles apart (cm)', r.track, 3.5, r.do === 'walk_heavy' ? 15 : 13); if (!held) { within(r, 'arm forward', r.fwd, 3, 25); within(r, 'arm back', -r.back, 0, 28); within(r, 'elbow', r.elbow, 4, 42); }
  }
  console.log(`${walks} walkers, ${kinds.size} walks, ${up} upright`); assert.deepEqual(bad, []); assert.ok(up / walks >= 0.9, `${up} of ${walks} upright`); assert.ok(kinds.size >= 6, [...kinds].join(' '));
});

test('nobody walks on bent knees: straight at the strike, giving a little under the weight, nearly straight as the hips pass over', () => {
  const bad: string[] = [], late: number[] = []; let n = 0;
  for (const v of ['1.0', '1.35']) {
    const out = execFileSync('npx', ['tsx', 'tools/characters/stance.ts', '--seeds', Array.from({ length: 24 }, (_, i) => i + 1).join(','), '--speed', v, '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    for (const r of JSON.parse(out.slice(out.indexOf('['))) as Record<string, number & string>[]) {
      const slow = /old|shuffle|cane|limp/.test(r.walk); n++;
      for (const [k, hi] of [['strike', slow ? 30 : 20], ['weight', slow ? 40 : 30], ['under', slow ? 35 : 27], ['least', slow ? 25 : 20]] as const) if (!(r[k] <= hi)) bad.push(`${r.who} ${r.leg}, ${r.walk} at ${v}: ${k} ${r[k]}, wanted at most ${hi}`);
      // back to nearly straight before the heel comes up (people 5 to 10; a walk held at 15 to 20 looks sunk)
      if (!slow) late.push(Math.min(...String(r.curve).split(' ').slice(5, 8).map(Number)));
      if (!slow && late[late.length - 1] > 18) bad.push(`${r.who} ${r.leg}, ${r.walk} at ${v}: still bent ${late[late.length - 1]} before the heel comes up`);
      if (v === '1.35' && !slow && r.own >= 1.35 && !(r.steps >= 95 && r.steps <= 128)) bad.push(`${r.who}: ${r.steps} steps a minute`);
      if (!(r.swing >= (slow ? 25 : 45) && r.swing <= 80)) bad.push(`${r.who} ${r.leg}, ${r.walk} at ${v}: swing ${r.swing}`);
    }
  }
  late.sort((a, b) => a - b); console.log(`${n} legs, before the heel comes up: middle ${late[late.length >> 1]}, worst ${late[late.length - 1]}`); assert.deepEqual(bad, []); assert.ok(late[late.length >> 1] <= 12);
});

test('no hand hangs inside the hips: every free arm passes outside them, walking and standing', async () => {
  const out = execFileSync('npx', ['tsx', 'tools/characters/arm-clear.ts', '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 }), rows = JSON.parse(out.slice(out.indexOf('['))) as { who: string; do: string; hip: number; hand: number }[];
  assert.ok(rows.length >= 40); assert.deepEqual(rows.filter((r) => r.hand < r.hip - 0.5).map((r) => `${r.who}, ${r.do}: hand ${r.hand} cm from the middle, the hip's side at ${r.hip}`), []);
});

test('standing, talking and listening: the leg that bears is all but straight, the head stays over the shoulders', () => {
  const out = execFileSync('npx', ['tsx', 'tools/characters/talk-lean.ts', '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 }), rows = JSON.parse(out.slice(out.indexOf('['))) as { seed: number; act: string; trunk: number; neck: number; bear: number; age: number }[]; assert.ok(rows.length >= 40);
  const stand = new Map(rows.filter((r) => r.act === 'stand').map((r) => [r.seed, r.neck])), bad = rows.filter((r) => r.bear > (r.age > 60 ? 16 : 13) || Math.abs(r.neck - stand.get(r.seed)!) > 5 || r.trunk > 9).map((r) => `seed ${r.seed} ${r.act}: bearing knee ${r.bear.toFixed(0)}, neck ${r.neck.toFixed(0)}, trunk ${r.trunk.toFixed(0)}`);
  assert.deepEqual(bad, []);
});
