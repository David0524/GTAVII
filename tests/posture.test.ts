/** People stand and walk upright: the numbers of tools/characters/posture.ts within what gait studies measure, on the leads and a street of others. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('upright standing and walking, shoulders where the body has them, arms swinging as far as people\'s', () => {
  const seeds = Array.from({ length: 24 }, (_, i) => i + 1).join(','), out = execFileSync('npx', ['tsx', 'tools/characters/posture.ts', '--seeds', seeds, '--json'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const rows = JSON.parse(out.slice(out.indexOf('['))) as Record<string, number & string>[], bind = new Map(rows.filter((r) => r.do === 'own bind').map((r) => [r.who, r])), bad: string[] = [], within = (r: Record<string, number & string>, k: string, v: number, lo: number, hi: number) => { if (v < lo || v > hi) bad.push(`${r.who}, ${r.age}, ${r.do}: ${k} ${v.toFixed(1)}, wanted ${lo} to ${hi}`); };
  let up = 0, walks = 0; const kinds = new Set<string>();
  for (const r of rows) {
    if (r.do === 'own bind') continue; const b = bind.get(r.who)!, stand = r.do === 'stand', old = r.age > 62, held = /pockets|handsback|cane/.test(r.do);
    within(r, 'trunk', r.trunk, stand ? -3 : -1, stand ? (old ? 7 : 5) : old ? 11 : 7.5); within(r, 'shoulders ahead of where the body has them (cm)', r.sh - b.sh, -2, old ? 6 : 4.2); within(r, 'head ahead of the shoulders (cm)', r.ear, -2, old ? 6 : 4);
    if (stand) { within(r, 'hips ahead of the ankles (cm)', r.hip, -1.5, 5); continue; }
    walks++; kinds.add(r.do); if (r.trunk < 7) up++; within(r, 'pelvis range', r.tilt, 2, 9); within(r, 'ankles apart (cm)', r.track, 3.5, 13); if (!held) { within(r, 'arm forward', r.fwd, 3, 25); within(r, 'arm back', -r.back, 0, 28); within(r, 'elbow', r.elbow, 4, 42); }
  }
  console.log(`${walks} walkers, ${kinds.size} walks, ${up} upright`); assert.deepEqual(bad, []); assert.ok(up / walks >= 0.9, `${up} of ${walks} upright`); assert.ok(kinds.size >= 6, [...kinds].join(' '));
});
