/**
 * Crowd template LODs, prepared where they're built (the build worker): the hair merged into the main geometry and the
 * mid/far LODs simplified with meshoptimizer. Done on the main thread in CrowdRenderer.instancedLod, this was ~200 ms
 * in one task per template (perf's High intro trace: CrowdRenderer worker onmessage 198 ms).
 */
import { MeshoptSimplifier } from 'meshoptimizer';
import { KIND, type GeoArrays } from '../build/MeshBuilder';
import { JOINT_INDEX as JI } from '../rig';

/** the head's share of a mid-ring person's triangles, simplified on its own with the face's colours and normals held */
export const HEAD_TRIS = 650;

export interface LodParams { mid: number; far: number; err: number }

/** Merges the hair and, for k > 0 (mid at k = 0 when a target is set), simplifies to the LOD's target. Returns the geometry and whether it was simplified. */
export async function prepareLod(main: GeoArrays, hair: GeoArrays | null, targetTris: number, p: LodParams): Promise<{ g: GeoArrays; simplified: boolean }> {
  const g = mergeHair(main, hair);
  if (targetTris > 0 && g.index.length / 3 > targetTris * 1.2) {
    await MeshoptSimplifier.ready;
    const idx = Uint32Array.from(g.index), far = targetTris === p.far;
    if (!far) {
      // people read by their faces: by position alone the simplifier spent as much on a shirt's folds and flattened eyes, mouth and jaw
      const head: number[] = [], rest: number[] = [];
      const isHead = (v: number) => { const k = g.m1[v * 4]; if (k !== KIND.skin && k !== KIND.eye && k !== KIND.teeth) return false; let b = 0; for (let c = 1; c < 4; c++) if (g.skinWeight[v * 4 + c] > g.skinWeight[v * 4 + b]) b = c; return g.skinIndex[v * 4 + b] === JI.Head; };
      for (let i = 0; i < idx.length; i += 3) (isHead(idx[i]) && isHead(idx[i + 1]) && isHead(idx[i + 2]) ? head : rest).push(idx[i], idx[i + 1], idx[i + 2]);
      if (head.length > HEAD_TRIS * 3) {
        const n = g.vertexCount, A = new Float32Array(n * 10);
        for (const v of head) { for (let c = 0; c < 3; c++) { A[v * 10 + c] = g.normal[v * 3 + c]; A[v * 10 + 7 + c] = g.cA[v * 3 + c]; } for (let c = 0; c < 4; c++) A[v * 10 + 3 + c] = g.m0[v * 4 + c]; }
        const [h] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(head), g.position, 3, A, 10, [0.25, 0.25, 0.25, 0.6, 0.6, 0.2, 0.2, 0.4, 0.4, 0.4], null, HEAD_TRIS * 3, 1, ['LockBorder']);
        const [b] = MeshoptSimplifier.simplify(Uint32Array.from(rest), g.position, 3, Math.max(900, targetTris - h.length / 3) * 3, p.err, ['LockBorder']);
        const all = new Uint32Array(h.length + b.length); all.set(h); all.set(b, h.length); g.index = all; g.triangleCount = all.length / 3; return { g, simplified: true };
      }
    }
    let [out] = far ? MeshoptSimplifier.simplify(idx, g.position, 3, targetTris * 3, 0.05, ['Permissive']) : MeshoptSimplifier.simplify(idx, g.position, 3, targetTris * 3, p.err, ['LockBorder']);
    if (far && out.length / 3 > targetTris * 1.5) [out] = MeshoptSimplifier.simplifySloppy(idx, g.position, 3, null, targetTris * 3, 0.2);
    if (out.length >= 3) { g.index = out; g.triangleCount = out.length / 3; return { g, simplified: true }; }
  }
  return { g, simplified: false };
}

export function mergeHair(main: GeoArrays, hair: GeoArrays | null): GeoArrays {
  if (!hair) return main;
  const keep: number[] = [];
  for (let v = 0; v < hair.vertexCount; v++) {
    const h = hair.m0[v * 4], sub = Math.round(hair.m1[v * 4 + 1]);
    keep[v] = sub === 0 && h > 0.99 ? 1 : 0;
  }
  const remap = new Int32Array(hair.vertexCount).fill(-1);
  let n = main.vertexCount;
  const extra: number[] = [];
  for (let v = 0; v < hair.vertexCount; v++) if (keep[v]) { remap[v] = n++; extra.push(v); }
  const idx: number[] = Array.from(main.index);
  for (let i = 0; i < hair.index.length; i += 3) {
    const a = remap[hair.index[i]], b = remap[hair.index[i + 1]], c = remap[hair.index[i + 2]];
    if (a >= 0 && b >= 0 && c >= 0) idx.push(a, b, c);
  }
  const cat = <T extends Float32Array | Uint16Array>(x: T, y: T, k: number, conv?: (v: number, i: number) => number): T => {
    const out = new (x.constructor as any)(n * k);
    out.set(x);
    extra.forEach((v, i) => { for (let c = 0; c < k; c++) out[(main.vertexCount + i) * k + c] = conv ? conv(y[v * k + c], c) : y[v * k + c]; });
    return out;
  };
  return {
    position: cat(main.position, hair.position, 3), normal: cat(main.normal, hair.normal, 3), uv: cat(main.uv, hair.uv, 2), uv1: cat(main.uv1, hair.uv1, 3),
    skinIndex: cat(main.skinIndex, hair.skinIndex, 4), skinWeight: cat(main.skinWeight, hair.skinWeight, 4),
    cA: cat(main.cA, hair.cA, 3), cB: cat(main.cB, hair.cB, 3),
    // hair becomes a coarse "tweed" cloth surface (pattern 10) in the crowd material
    m0: cat(main.m0, hair.m0, 4, (_v, c) => (c === 0 ? 10 : c === 1 ? 0.006 : c === 2 ? 0.7 : 0.1)), m1: cat(main.m1, hair.m1, 4, (_v, c) => (c === 0 ? 1 : c === 3 ? 0 : 0.05)),
    slot: cat(main.slot, hair.slot, 1, () => 6), index: Uint32Array.from(idx), vertexCount: n, triangleCount: idx.length / 3,
  };
}

