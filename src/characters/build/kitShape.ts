/**
 * A clothing kit's shape alone (its mesh and the body points it is bound to), without its pictures and without three.js, so the crowd's build worker
 * can fetch it by itself the first time somebody wears it. All 31 loaded at the start before (5.2 MB on the wire: loading, oversight 2026-12-24).
 */
import { readContainer, formatReady } from '../format';
import type { GarmentAsset } from './garmentFit';

const DATA = new Map<string, Promise<GarmentAsset>>();
const READY_DATA = new Map<string, GarmentAsset>();
export const kitShape = (id: string) => READY_DATA.get(id);
export function loadKitShape(base: string, id: string, priority: 'high' | 'low' | 'auto' = 'auto'): Promise<GarmentAsset> {
  let p = DATA.get(base + id);
  if (!p) {
    p = (async () => {
      const [buf] = await Promise.all([fetch(`${base}${id}.bin`, { priority } as RequestInit).then((r) => { if (!r.ok) throw new Error(`${id}: ${r.status}`); return r.arrayBuffer(); }), formatReady()]);
      const c = readContainer(buf), b = c.blobs;
      const g: GarmentAsset = { meta: c.meta, pos: new Float32Array(0), nrm: new Int8Array(0), uv: b.get('uv') as Uint16Array, sj: (b.get('sj') as Uint8Array) ?? new Uint8Array(0), sw: (b.get('sw') as Uint8Array) ?? new Uint8Array(0), idx: b.get('idx') as Uint16Array, hung: b.get('hung') as Uint8Array | undefined,
        ref: b.get('ref') as Uint16Array, w: b.get('w') as Float32Array, off: b.get('off') as Float32Array, hide: b.get('hide') as Uint16Array, piece: b.get('piece') as Uint8Array | undefined, role: b.get('role') as Uint8Array | undefined,
        fab: b.get('fab') as Uint8Array | undefined, slot: b.get('slot') as Uint8Array | undefined, vcol: b.get('vcol') as Uint8Array | undefined, idx_l2: b.get('idx_l2') as Uint16Array | undefined, idx_l3: b.get('idx_l3') as Uint16Array | undefined,
        maps: { c: null, n: null, r: null } };
      READY_DATA.set(id, g);
      return g;
    })();
    DATA.set(base + id, p); p.catch(() => DATA.delete(base + id)); // (a failed load is asked for again)
  }
  return p;
}

