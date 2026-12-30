import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat'; import { setTerrainData } from '../src/shared/terrain'; import { buildChunk } from '../src/world/meshBuilder'; import { applyHeroCuts } from '../src/world/heroCut'; import { heroCuts } from '../src/world/ExteriorHeroes'; import { AREA_BUILDINGS } from '../src/world/exteriors/fifth/index';

// heroShellLeft.test.ts asks about the house a front names. When new city data split one house into three, two of them stood unnoticed inside the front
// at 277 Fifth (a picture of 25 Dec showed their brick in its bay). So: no old wall of ANY house stands inside a front's outline once the cuts are made.
const bytes = (f: string) => new Uint8Array(fs.readFileSync(f)).buffer as ArrayBuffer, inside = (r: number[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
test('no old wall of any house is left inside the outline of a front', () => {
  setTerrainData(bytes('public/data/terrain.bin')); const S = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')).chunkSize as number, cuts = heroCuts(), all = Object.values(AREA_BUILDINGS).filter((s) => s.cut), left = new Map<string, string>(); let walls = 0;
  for (const f of fs.readdirSync('public/data/chunks')) {
    const m = /^(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m) continue; const ox = (+m[1] + 0.5) * S, oz = (+m[2] + 0.5) * S, near = all.filter((s) => s.cut!.ring.some((v, i) => i % 2 === 0 && Math.abs(v - ox) < S && Math.abs(s.cut!.ring[i + 1] - oz) < S)); if (!near.length) continue;
    const mesh = buildChunk(readChunk(bytes(`public/data/chunks/${f}`)), 0); applyHeroCuts(mesh, cuts, ox, oz); const P = mesh.buildings.position, I = mesh.buildings.index;
    for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]], x = v.map((q) => P[q * 3] + ox), z = v.map((q) => P[q * 3 + 2] + oz); if (Math.abs((x[1] - x[0]) * (z[2] - z[0]) - (x[2] - x[0]) * (z[1] - z[0])) > 0.1) continue; /* (a roof) */ walls++; const X = (x[0] + x[1] + x[2]) / 3, Z = (z[0] + z[1] + z[2]) / 3;
      for (const s of near) if ([[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].every(([p, q]) => inside(s.cut!.ring, X + p, Z + q))) left.set(s.id, `${s.id} at ${X.toFixed(1)} ${Z.toFixed(1)}`); }
  }
  assert.ok(walls > 5000, `${walls} walls looked at`); assert.deepEqual([...left.values()], []);
});
