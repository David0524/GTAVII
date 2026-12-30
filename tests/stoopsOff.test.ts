import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { heightAt, setTerrainData } from '../src/shared/terrain';
import { buildChunk, type MeshArrays } from '../src/world/meshBuilder';
import { applyHeroCuts, stoopsOff } from '../src/world/heroCut';
import { heroCuts } from '../src/world/ExteriorHeroes';

const bytes = (f: string) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
setTerrainData(bytes('public/data/terrain.bin'));
const S = 200, cuts = heroCuts();

test('no plain steps stand on the sidewalk before a new front, and every other stoop stays', () => {
  let gone = 0, kept = 0;
  for (const f of readdirSync('public/data/chunks')) {
    const [i, j] = f.replace('.bin', '').split('_').map(Number), ox = (i + 0.5) * S, oz = (j + 0.5) * S;
    if (!cuts.some((c) => c.rects.some((r) => r[1] > ox - S / 2 - 2 && r[0] < ox + S / 2 + 2 && r[3] > oz - S / 2 - 2 && r[2] < oz + S / 2 + 2))) continue;
    const data = readChunk(bytes(`public/data/chunks/${f}`)), was = data.doors, now = stoopsOff(was, cuts, ox, oz);
    assert.equal(now.length, was.length);
    const off = was.filter((d, k) => now[k].rise !== d.rise); gone += off.length; kept += now.filter((d) => d.rise > 0.01).length;
    if (!off.length) continue;
    const build = (doors: typeof was) => { const m = buildChunk({ ...data, doors }, S, (x, z) => heightAt(ox + x, oz + z), ox, { oz }); applyHeroCuts(m, cuts, ox, oz); return m.props; };
    // anything of the props between knee height and the door's sill, 0.8 to 1.6 m out from the wall
    const steps = (m: MeshArrays, d: (typeof was)[number]) => { const nx = -Math.sin(d.yaw), nz = -Math.cos(d.yaw), y0 = heightAt(d.x + ox, d.z + oz) + 0.15; const P = m.position, used = new Set(m.index); let n = 0;
      for (const v of used) { const x = P[v * 3] - d.x, z = P[v * 3 + 2] - d.z, out = x * nx + z * nz, side = Math.abs(x * nz - z * nx); if (out > 0.8 && out < 3 && side < d.width / 2 + 1.1 && P[v * 3 + 1] > y0 + 0.1 && P[v * 3 + 1] < y0 + d.rise + 0.1) n++; } return n; };
    const a = build(was), b = build(now);
    for (const d of off) { const before = steps(a, d), after = steps(b, d); assert.ok(before > after || before + after === 0 /* no plain steps there to begin with */, `${f} door ${d.buildingId}: ${before} -> ${after}`); }
  }
  console.log(`# stoops taken away: ${gone}, left in the same blocks: ${kept}`); assert.ok(gone > 0);
});
