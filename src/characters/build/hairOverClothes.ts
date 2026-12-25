/**
 * Long hair lies on the clothes. Hair is fitted to the bare body, clothes are cut to stand off it and are built later, so hair below the
 * neck came through the backs of shirts. Once the clothes exist, this measures how far out body and clothes stand behind and in front
 * (a grid of 1 cm cells seen from the back and the front), and moves any hair under that surface out onto it. Bind pose, once per build.
 */
import * as THREE from 'three/webgpu';
import { SLICE_MS } from '../slice';

const CELL = 0.01, W = 52, H = 64, GAP = 0.006;
/** `worn`: body and clothes; `hair`: any hair meshes on the same skeleton; `neck`: the neck joint, `bind`: the body's bind matrix. Returns how many vertices moved */
export function* hairOverClothesSteps(worn: THREE.SkinnedMesh[], hair: THREE.SkinnedMesh[], neck: [number, number, number], bind: THREE.Matrix4): Generator<void, number> {
  const inv = bind.clone().invert(), M = new THREE.Matrix4(), p = new THREE.Vector3(), yTop = neck[1] + 0.09, x0 = neck[0] - (W / 2) * CELL;
  // only heads with hair down there
  const low = hair.filter((m) => { const P = m.geometry.attributes.position; M.multiplyMatrices(inv, m.bindMatrix); for (let v = 0; v < P.count; v += 3) if (p.fromBufferAttribute(P, v).applyMatrix4(M).y < neck[1] - 0.03) return true; return false; });
  if (!low.length) return 0;
  let t0 = performance.now(), moved = 0; const back = new Float32Array(W * H).fill(Infinity), front = new Float32Array(W * H).fill(-Infinity);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const m of worn) {
    const P = m.geometry.attributes.position, I = m.geometry.index, kind = m.geometry.attributes.m1; if (!I) continue; M.multiplyMatrices(inv, m.bindMatrix);
    for (let i = 0; i < I.count; i += 3) {
      if ((i & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
      a.fromBufferAttribute(P, I.getX(i)).applyMatrix4(M); if (kind && a.y > neck[1] - 0.02 && Math.round(kind.getX(I.getX(i))) === 0) continue; // (the skin of neck, jaw and chin is no garment: hair beside a jaw was carried out in front of the chin)
      if (a.y > yTop + 0.03 || a.y < yTop - H * CELL - 0.05 || Math.abs(a.x - neck[0]) > 0.3) continue;
      b.fromBufferAttribute(P, I.getX(i + 1)).applyMatrix4(M); c.fromBufferAttribute(P, I.getX(i + 2)).applyMatrix4(M);
      const n = Math.min(12, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CELL * 0.8))));
      for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) {
        const s = u / n, t = w / n, r = 1 - s - t, x = Math.floor((a.x * r + b.x * s + c.x * t - x0) / CELL), y = Math.floor((yTop - (a.y * r + b.y * s + c.y * t)) / CELL); if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const z = a.z * r + b.z * s + c.z * t, k = y * W + x; if (z < back[k]) back[k] = z; if (z > front[k]) front[k] = z;
      }
    }
  }
  // the furthest of a cell and its neighbours (3 cm up and down: a lock's points are that far apart): hair bridges folds and collars
  const wide = (g: Float32Array, f: (q: number, r: number) => number, none: number) => { const o = new Float32Array(g.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = none; for (let j = -3; j <= 3; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H) v = f(v, g[Y * W + X]); } o[y * W + x] = v; } return o; };
  const B = wide(back, Math.min, Infinity), F = wide(front, Math.max, -Infinity); yield; t0 = performance.now();
  const at = (g: Float32Array, x: number, y: number) => { const X = (x - x0) / CELL - 0.5, Y = (yTop - y) / CELL - 0.5, i = Math.floor(X), j = Math.floor(Y); if (i < 0 || j < 0 || i + 1 >= W || j + 1 >= H) return NaN; const s = X - i, t = Y - j, k = j * W + i; return (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + W] * (1 - s) + g[k + W + 1] * s) * t; };
  for (const m of low) {
    const P = m.geometry.attributes.position; M.multiplyMatrices(inv, m.bindMatrix); const R = M.clone().invert(); let any = false;
    for (let v = 0; v < P.count; v++) {
      if ((v & 1023) === 0 && performance.now() - t0 > SLICE_MS) { yield; t0 = performance.now(); }
      p.fromBufferAttribute(P, v).applyMatrix4(M); if (p.y > yTop - CELL) continue;
      const behind = p.z < neck[2] + 0.035, // (at the side of the neck it goes behind the shoulder)
        z = at(behind ? B : F, p.x, p.y); if (!Number.isFinite(z)) continue;
      // (what lay deeper stays under what lay further out, so locks still lie over one another; eased in at the collar)
      const ease = Math.min(1, (yTop - p.y) / 0.025), deep = Math.min(1, Math.abs(z - p.z) / 0.08), off = GAP + 0.007 * (1 - deep), want = behind ? z - off : z + off, d = (want - p.z) * ease; if ((behind ? d >= 0 : d <= 0) || Math.abs(d) > (behind ? 0.16 : 0.07)) continue;
      p.z += d; p.applyMatrix4(R); P.setXYZ(v, p.x, p.y, p.z); moved++; any = true;
    }
    if (any) P.needsUpdate = true;
  }
  return moved;
}
