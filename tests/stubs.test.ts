// Two lights a few meters apart: nobody may be let in by the first who cannot get past the second (a called cab stood four minutes behind such a driver at Fifth and W 23rd).
import fs from 'node:fs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
import { LinkKind, readLaneGraph } from '../src/sim/laneFormat'; import { Network, Sig } from '../src/sim/network';

test('every way onto a short stub between two lights has at least 5 s a cycle to get through, or is closed', () => {
  const net = new Network(readLaneGraph(new Uint8Array(fs.readFileSync('public/data/lanes.bin')).buffer as ArrayBuffer)), g = net.g, bad: string[] = []; let n = 0;
  g.links.forEach((A, a) => {
    if (A.kind !== LinkKind.Lane || !net.isSignal(A.endJ)) return;
    for (const c of A.next) {
      const out = g.links[c].next[0]; if (out === undefined || net.len[out] > 14 || !net.isSignal(g.links[out].endJ)) continue; n++; let ok = 0;
      for (let t = 0; t < 270; t++) if (net.laneSignal(a, t) === Sig.Green && net.laneSignal(out, t) === Sig.Green && net.laneSignal(out, t + net.len[c] / 5 + 2.5) === Sig.Green) ok++;
      if (ok / 3 < 5 && !net.deadTurns.has(c)) bad.push(`lane ${a} by ${c} onto ${out}: ${(ok / 3).toFixed(0)} s`); if (net.deadTurns.has(c)) assert.ok(A.next.some((q) => !net.deadTurns.has(q)), `lane ${a} has no way on`);
    }
  });
  assert.ok(n > 10); assert.deepEqual(bad, []);
});
