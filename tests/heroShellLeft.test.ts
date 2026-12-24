import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readChunk } from '../src/shared/chunkFormat';
import { setTerrainData, heightAt } from '../src/shared/terrain';
import { buildChunk } from '../src/world/meshBuilder';
import { applyHeroCuts } from '../src/world/heroCut';
import { heroCuts } from '../src/world/ExteriorHeroes';
import { HERO_BUILDINGS, HERO_GROUPS } from '../src/world/exteriors/buildings';

// Old shell walls left standing where a front replaces them (needs the heroes patch, like heroCut.test.ts). A wall triangle goes only when all its
// corners lie in one box, so a front split over several parts can leave slabs of the old building behind it, up to its full height. For every
// hero building, once every cut is made:
//  1. no old wall is left along a street face of the front, over more than 8 m of its height;
//  2. nothing of the shell rises more than 4 m over the front's own top;
//  3. no old wall stands up to 4.5 m in front of a street face and hides it;
//  4. a building cut by its outline (`cut`) keeps no parapet or other prop inside it.
const bytes = (f: string) => new Uint8Array(fs.readFileSync(f)).buffer as ArrayBuffer; // (a copy: small files share node's buffer pool)
setTerrainData(bytes('public/data/terrain.bin'));
const S = JSON.parse(fs.readFileSync('public/data/world.json', 'utf8')).chunkSize as number, cuts = heroCuts();
/** still open, with the reason: game id → why */
const KNOWN: Record<number, string> = {
  4249: 'Knox: 1.6 m of old wall 0.45 m behind the new front, out of sight',
  795: 'the shell is lowered with engine\'s next map data (docs/exteriors/north_massing.json)', 3839: 'as 795', 813: 'as 795',
};

const parts = new Map<number, (typeof HERO_BUILDINGS)[string][]>();
for (const id of new Set(Object.values(HERO_GROUPS).flat())) { const s = HERO_BUILDINGS[id]; if (s?.gameId) parts.set(s.gameId, [...(parts.get(s.gameId) ?? []), s]); }
const near = (x: number, z: number, a: readonly number[], b: readonly number[]) => { const ex = b[0] - a[0], ez = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(x - a[0] - ex * u, z - a[1] - ez * u); };
const inside = (r: number[], x: number, z: number) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };

/** does the level ray from (px, py, pz) along (nx, nz) meet the upright triangle between `from` and `to` meters? */
const meets = (w: { x: number[]; y: number[]; z: number[] }, px: number, py: number, pz: number, nx: number, nz: number, from: number, to: number) => {
  const cut: [number, number][] = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, a = w.y[i] - py, b = w.y[j] - py; if (a > 0 === b > 0) continue; const t = a / (a - b); cut.push([w.x[i] + (w.x[j] - w.x[i]) * t - px, w.z[i] + (w.z[j] - w.z[i]) * t - pz]); }
  if (cut.length < 2) return false; const s = cut.map(([x, z]) => x * -nz + z * nx), d = cut.map(([x, z]) => x * nx + z * nz); if (s[0] > 0 === s[1] > 0) return false;
  const at = d[0] + ((d[1] - d[0]) * s[0]) / (s[0] - s[1]); return at > from && at < to;
};

test('no old shell is left standing behind or over a hero front', () => {
  const bad: string[] = []; let seen = 0;
  for (const f of fs.readdirSync('public/data/chunks')) {
    const m = /^(-?\d+)_(-?\d+)\.bin$/.exec(f); if (!m) continue; const data = readChunk(bytes(`public/data/chunks/${f}`)); if (!data.buildings.some((b) => parts.has(b.id))) continue;
    const ox = (+m[1] + 0.5) * S, oz = (+m[2] + 0.5) * S;
    for (const b of data.buildings) {
      const own = parts.get(b.id); if (!own) continue; seen++;
      const mesh = buildChunk({ ...data, buildings: [b] }, S, (x, z) => heightAt(ox + x, oz + z), ox, { oz }); applyHeroCuts(mesh, cuts, ox, oz);
      const faces = own.flatMap((s) => s.faces.filter((q) => q.kind === 'street').map((q) => ({ ...q, y0: (s.base ?? 0) + (s.lift ?? 0), y1: (s.base ?? 0) + (s.lift ?? 0) + s.roofH }))), rings = own.flatMap((s) => (s.cut ? [s.cut.ring] : []));
      const g = Math.max(...faces.flatMap((q) => [heightAt(q.a[0], q.a[1]), heightAt(q.b[0], q.b[1])]), -9), top = g + Math.max(...own.map((s) => (s.base ?? 0) + (s.lift ?? 0) + s.roofH)), name = `${b.id} (${own[0].id})`;
      let walls = 0, over = 0, props = 0; const left: { x: number[]; y: number[]; z: number[] }[] = []; const { position: P, index: I } = mesh.buildings;
      for (let t = 0; t < I.length; t += 3) {
        const v = [I[t], I[t + 1], I[t + 2]], x = v.map((q) => P[q * 3] + ox), y = v.map((q) => P[q * 3 + 1]), z = v.map((q) => P[q * 3 + 2] + oz), hi = Math.max(...y), tall = hi - Math.min(...y);
        const plan = Math.abs((x[1] - x[0]) * (z[2] - z[0]) - (x[2] - x[0]) * (z[1] - z[0])) / 2; if (plan > 0.05 || tall < 0.5) continue;
        if (own.some((s) => !s.collapse || s.collapse === 'faces') && hi > top + 4) over++;
        left.push({ x, y, z });
        const len = Math.max(Math.hypot(x[1] - x[0], z[1] - z[0]), Math.hypot(x[2] - x[0], z[2] - z[0]), Math.hypot(x[2] - x[1], z[2] - z[1])), lo = Math.min(...y), on = (px: number, pz: number) => faces.some((q) => near(px, pz, q.a, q.b) < 0.5 && Math.min(hi, g + q.y1) - Math.max(lo, g + q.y0) > 8);
        if (tall > 8 && len > 1.5 && x.every((q, i) => on(q, z[i])) && on((x[0] + x[1] + x[2]) / 3, (z[0] + z[1] + z[2]) / 3)) walls++;
      }
      // seen from in front: a level ray out of each face at three places and two heights must not meet an old wall
      const hidden = faces.filter((q) => { const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L; if (L < 3 || q.y1 - q.y0 < 8) return false;
        return [0.2, 0.5, 0.8].some((t) => [0.4, 0.75].some((h) => { const px = q.a[0] + dx * t, pz = q.a[1] + dz * t, py = g + q.y0 + (q.y1 - q.y0) * h; return left.some((w) => meets(w, px, py, pz, nx, nz, 0.4, 4.5)); })); }).length;
      if (rings.length) { const Q = mesh.props.position, J = mesh.props.index; for (let t = 0; t < J.length; t += 3) { const c = (o: number) => (Q[J[t] * 3 + o] + Q[J[t + 1] * 3 + o] + Q[J[t + 2] * 3 + o]) / 3; if (c(1) > g + 20 && rings.some((r) => inside(r, c(0) + ox, c(2) + oz))) props++; } }
      if ((walls || over || hidden || props) && !KNOWN[b.id]) bad.push(`${name}: ${walls} wall triangles on its street faces, ${over} over its top, ${hidden} faces hidden, ${props} props inside its outline`);
    }
  }
  assert.ok(seen > 0, 'hero buildings found in the chunks'); console.log(`# ${seen} hero buildings looked at`);
  assert.deepEqual(bad, [], `old shell left standing:\n${bad.join('\n')}`);
});
