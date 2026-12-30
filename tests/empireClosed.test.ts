import { test } from 'node:test'; import assert from 'node:assert/strict';
import { HERO_BUILDINGS } from '../src/world/exteriors/buildings'; import { buildHeroBuilding } from '../src/world/exteriors/facade';

// rays from all round, near and far, up and down: a ray that meets the back of a wall (not drawn) must meet a front within 3 m, or the sky shows through
const NOT = new Set<string>(['streak', 'pavespill', 'shadow']);
for (const [name, o] of [['near', { lod: 0 }], ['high', { lod: 1 }], ['far', { lod: 2 }], ['distant', { lod: 2, part: 'distant' }]] as const) test(`no ray gets into the Empire State, ${name}`, () => {
  const A = buildHeroBuilding(HERO_BUILDINGS.empire, 0, { night: true, seed: 7, clearGlass: true, ...o }).kit.finish(), T: number[][] = [];
  for (const [k, a] of Object.entries(A)) if (!NOT.has(k)) for (let i = 0; i < a!.index.length; i += 3) T.push([0, 1, 2].flatMap((j) => { const v = a!.index[i + j] * 3; return [a!.position[v], a!.position[v + 1], a!.position[v + 2]]; }));
  let through = 0, rays = 0; const at: string[] = [];
  for (let e = 0; e < 16; e++) { // one picture per eye, 260 x 340 rays, by projecting the triangles (a depth buffer that keeps which side was seen)
    const g = (e / 16) * Math.PI * 2 + 0.13, R = [140, 420, 900][e % 3], W = 260, H = 340, ex = -101 + Math.cos(g) * R, ez = -860 + Math.sin(g) * R, ey = [1.7, 60, 200][(e >> 1) % 3], fx = -Math.cos(g), fz = -Math.sin(g), span = 100 / R, y0 = (-2 - ey) / R, y1 = (455 - ey) / (R * 0.8);
    const F = new Float32Array(W * H).fill(1e9), B = new Float32Array(W * H).fill(1e9); // nearest front, nearest back
    for (const t of T) { const p: number[][] = []; for (let j = 0; j < 9; j += 3) { const dx = t[j] - ex, dz = t[j + 2] - ez, d = dx * fx + dz * fz; if (d < 1) break; p.push([((dx * -fz + dz * fx) / d / span * 0.5 + 0.5) * W, (((t[j + 1] - ey) / d - y0) / (y1 - y0)) * H, 1 / d]); } if (p.length < 3) continue;
      const [a, b, c] = p, ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-9) continue; const Q = ar > 0 ? F : B;
      for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)); y < H && y + 0.5 <= Math.max(a[1], b[1], c[1]); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)); x < W && x + 0.5 <= Math.max(a[0], b[0], c[0]); x++) {
        const u = ((b[0] - x - 0.5) * (c[1] - y - 0.5) - (b[1] - y - 0.5) * (c[0] - x - 0.5)) / ar, v = ((c[0] - x - 0.5) * (a[1] - y - 0.5) - (c[1] - y - 0.5) * (a[0] - x - 0.5)) / ar, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
        const z = 1 / (u * a[2] + v * b[2] + w * c[2]), i = y * W + x; if (z < Q[i]) Q[i] = z; } }
    for (let i = 0; i < F.length; i++) { if (F[i] < 1e8 || B[i] < 1e8) rays++; if (F[i] > B[i] + 3) { through++; if (at.length < 6) at.push(`eye ${ex.toFixed(0)},${ey},${ez.toFixed(0)} height ${(ey + B[i] * (y0 + ((Math.floor(i / W) + 0.5) / H) * (y1 - y0))).toFixed(1)} column ${i % W}`); } }
  }
  assert.ok(rays > 60000, `${rays} rays`); assert.ok(through / rays < 0.0002, `${through} of ${rays} rays see through a wall: ${at.join('; ')}`);
});
