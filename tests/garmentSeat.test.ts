import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { heightAt, setTerrainData } from '../src/shared/terrain';
import { buildHeroBuilding, shopEdges } from '../src/world/exteriors/facade';
import { AREA_BUILDINGS } from '../src/world/exteriors/garment';

// A long front stands on one base while its street runs up to 1.1 m away from it: no shop bay may hang over the pavement, and no door may stand in the air
// or behind the sill (W 37th at 1190, December 24).
setTerrainData(fs.readFileSync('public/data/terrain.bin').buffer as ArrayBuffer);
for (const s of Object.values(AREA_BUILDINGS)) if (!s.lift && s.floors[0].kind === 'shop') {
  const seat = s.seat ?? s.faces.flatMap((f) => [f.a, f.b]), oy = seat.reduce((n, p) => n + heightAt(p[0], p[1]), 0) / seat.length + 0.15;
  const spots = s.faces.filter((f) => f.kind === 'street' && (f.minLod ?? 0) < 2).flatMap((f) => { const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]), t = [(f.b[0] - f.a[0]) / L, (f.b[1] - f.a[1]) / L], e = shopEdges(f, L);
    return e.slice(1).flatMap((_, i) => { if (f.freight?.includes(i)) return []; const m = (e[i] + e[i + 1]) / 2, x = f.a[0] + t[0] * m, z = f.a[1] + t[1] * m; return [{ i, x, z, n: [-t[1], t[0]], half: (e[i + 1] - e[i]) / 2 - 0.35, g: heightAt(x - t[1] * 0.15, z + t[0] * 0.15) + 0.15, door: [(f.doors ?? []).find((d) => d.s >= e[i] && d.s < e[i + 1])].find((d) => d && d.s - d.w / 2 > e[i] + 0.32 && d.s + d.w / 2 < e[i + 1] - 0.32), at: (q: number) => [f.a[0] + t[0] * q, f.a[1] + t[1] * q] }]; }); });
  if (!spots.some((q) => Math.abs(q.g - oy) > 0.4)) continue;
  test(`${s.id}: its shops stand on the street`, () => {
    const parts = buildHeroBuilding({ ...s, plainShops: true } /* the makes of shopStyle.ts change what a door frame is made of, not where it stands: here every one is 'sash' */, oy, { lod: 1, bays: () => null }).kit.finish(), stone = parts.stone!, sash = parts.sash;
    for (const q of spots) {
      let foot = 1e9; for (let i = 0; i < stone.position.length; i += 3) { const dx = stone.position[i] - q.x, dz = stone.position[i + 2] - q.z; if (Math.abs(dx * q.n[0] + dz * q.n[1]) < 0.5 && Math.abs(dx * q.n[1] - dz * q.n[0]) < q.half + 0.2) foot = Math.min(foot, stone.position[i + 1]); }
      assert.ok(foot < q.g - 0.1, `bay ${q.i} at ${q.x.toFixed(0)},${q.z.toFixed(0)}: its sill hangs ${(foot - q.g).toFixed(2)} m over the pavement`);
      if (q.door && sash && s.floors[0].h - (q.g - oy) > 4.1) { const [x, z] = q.at(q.door.s), g = heightAt(x + q.n[0] * 0.15, z + q.n[1] * 0.15) + 0.15; let y = 1e9; for (let i = 0; i < sash.position.length; i += 3) if (Math.hypot(sash.position[i] - x, sash.position[i + 2] - z) < q.door.w / 2 + 0.4) y = Math.min(y, sash.position[i + 1]); assert.ok(y < g + 0.12 && y > g - 0.6, `door at ${x.toFixed(0)},${z.toFixed(0)}: ${(y - g).toFixed(2)} m off the pavement`); }
    }
  });
}
