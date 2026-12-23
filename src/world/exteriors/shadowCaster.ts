/**
 * One merged, position-only shadow caster per hero group (9.4 draw blocker: hero facades cast one draw per material per
 * cascade, 12+ each, neon, wires and glass lettering included). Pure: runs in engine's hero worker.
 *
 * The shadow must not change, so it is the same triangles, merged: three draws shadow maps from the BACK faces of
 * one-sided materials and both faces of two-sided ones, so the caster is one-sided and the two-sided materials' triangles
 * (iron, sash, awning) go in twice, once reversed. Vertices are welded (positions only: a box is 8, not 24).
 * Index order is large parts first: `farCount` indices cover walls, cornices, stone, fire escapes and signs; the small
 * parts (sashes, AC units, window paint) follow and the wide far cascades stop before them, still in one draw.
 */
import type { Arrays, MatKey } from './kit';

/** casts nothing: glass, emitters, light quads, decals, lettering, thin wires, and printed boards lying on a wall */
export const NO_CAST: ReadonlySet<MatKey> = new Set<MatKey>(['glass', 'shopglass', 'clearglass', 'streak', 'lettering', 'neon', 'wire', 'spikes', 'upperletters', 'winsigns', 'ghostad', 'fascia', 'papers', 'spill', 'pavespill', 'halo', 'shadow', 'subwaygraf', 'roadgrime', 'roadpatch', 'manhole', 'walkgrime']);
/** in the near cascades only */
const SMALL: ReadonlySet<MatKey> = new Set<MatKey>(['sash', 'acunit', 'paint']);
/** materials.ts / nodes.ts: drawn two-sided */
const TWO_SIDED: ReadonlySet<MatKey> = new Set<MatKey>(['iron', 'sash', 'awning']);
/** a shadow camera wider than this (m) is a far cascade: a 0.6 m part is a few texels there */
export const FAR_CASCADE_WIDTH = 200;

export interface ShadowCaster { position: Float32Array; index: Uint32Array; farCount: number }

export function mergeShadowCaster(arrays: Partial<Record<MatKey, Arrays>>): ShadowCaster | null {
  const keys = (Object.keys(arrays) as MatKey[]).filter((k) => !NO_CAST.has(k)).sort((a, b) => Number(SMALL.has(a)) - Number(SMALL.has(b)));
  let nv = 0, ni = 0; const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const k of keys) {
    const a = arrays[k]!; nv += a.position.length / 3; ni += a.index.length * (TWO_SIDED.has(k) ? 2 : 1);
    for (let i = 0; i < a.position.length; i++) { const v = a.position[i], c = i % 3; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
  }
  if (!ni) return null;
  // weld on a 1 mm grid packed into one integer (3 × 17 bits: up to 131 m a side; a larger group is left unwelded)
  const weld = hi.every((h, c) => h - lo[c] < 131), seen = new Map<number, number>();
  const pos = new Float32Array(nv * 3), index = new Uint32Array(ni); let v = 0, n = 0, farCount = 0;
  for (const k of keys) {
    const a = arrays[k]!, map = new Uint32Array(a.position.length / 3);
    for (let i = 0; i < map.length; i++) {
      const x = a.position[i * 3], y = a.position[i * 3 + 1], z = a.position[i * 3 + 2];
      const key = weld ? (Math.round((x - lo[0]) * 1000) * 131072 + Math.round((y - lo[1]) * 1000)) * 131072 + Math.round((z - lo[2]) * 1000) : -1 - v;
      let id = seen.get(key);
      if (id === undefined) { id = v++; seen.set(key, id); pos[id * 3] = x; pos[id * 3 + 1] = y; pos[id * 3 + 2] = z; }
      map[i] = id;
    }
    for (let i = 0; i < a.index.length; i += 3) {
      const p = map[a.index[i]], q = map[a.index[i + 1]], r = map[a.index[i + 2]];
      index[n++] = p; index[n++] = q; index[n++] = r;
      if (TWO_SIDED.has(k)) { index[n++] = r; index[n++] = q; index[n++] = p; }
    }
    if (!SMALL.has(k)) farCount = n;
  }
  return { position: pos.slice(0, v * 3), index, farCount };
}
