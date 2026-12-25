/**
 * The belt and buckle of a draped kit, set per wearer. The kits all carry one black belt with one brass frame buckle; drawn as modelled,
 * nine street people out of nine wore the same (oversight on board 190). Here the band takes the outfit's belt, or the trousers' own cloth
 * when it has none (then it is a plain waistband and the buckle is left out), or the dress's own cloth. ?onebelt: as modelled.
 */
import type { GarmentAsset } from './garmentFit';
import type { Outfit } from '../wardrobe/outfit';
import { lin } from './garments';

type RGB = [number, number, number];
export interface BeltLook { band: RGB; /** a cloth band: the tint slot whose cloth it is */ cloth: number; /** null: no buckle */ buckle: RGB | null; /** the buckle's width and height against the modelled frame's */ size: [number, number] }

const PARTS = new WeakMap<GarmentAsset, Uint8Array | null>();
/** per vertex 1 = belt band, 2 = buckle, 0 = the rest; null: the kit has neither. Told from the pieces: leather (fab 5) in the own-colour slot, a
 *  buckle in loose triangles, a band wide in the atlas; buttons are small discs. */
export function beltParts(g: GarmentAsset): Uint8Array | null {
  let out = PARTS.get(g); if (out !== undefined) return out;
  out = null;
  const { slot, fab, uv, idx } = g;
  if (slot && fab && g.hung) {
    const n = slot.length, par = Int32Array.from({ length: n }, (_, i) => i), find = (i: number) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let i = 0; i < idx.length; i += 3) if (slot[idx[i]] === 4) for (const e of [1, 2]) par[find(idx[i])] = find(idx[i + e]);
    const c = new Map<number, number[]>(); // vertices, uv box
    for (let v = 0; v < n; v++) if (slot[v] === 4 && fab[v] === 5) { const r = find(v), x = uv[v * 2], y = uv[v * 2 + 1], m = c.get(r); if (!m) c.set(r, [1, x, x, y, y]); else { m[0]++; m[1] = Math.min(m[1], x); m[2] = Math.max(m[2], x); m[3] = Math.min(m[3], y); m[4] = Math.max(m[4], y); } }
    // (under a coat most of the band was taken out, and what is left is in pieces: those lie in the wide pieces' strip of the atlas)
    const wide = [...c.values()].filter((m) => m[2] - m[1] > 5000), box = wide.length ? [Math.min(...wide.map((m) => m[1])) - 400, Math.max(...wide.map((m) => m[2])) + 400, Math.min(...wide.map((m) => m[3])) - 900, Math.max(...wide.map((m) => m[4])) + 900] : null;
    const parts = new Uint8Array(n); let any = false;
    for (let v = 0; v < n; v++) if (slot[v] === 4 && fab[v] === 5) { const m = c.get(find(v))!; parts[v] = box && m[1] >= box[0] && m[2] <= box[1] && m[3] >= box[2] && m[4] <= box[3] ? 1 : m[0] === 3 ? 2 : 0; any ||= parts[v] > 0; }
    if (any) out = parts;
  }
  PARTS.set(g, out);
  return out;
}

const STEEL = '#8f8d88', BRASS = '#8a7142', COVERED = 0.8;
const luma = (hex: string) => { const c = parseInt(hex.slice(1), 16); return 0.3 * (c >> 16) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255); };
/** what this outfit wears at the waist */
export function beltLook(o: Outfit): BeltLook | null {
  if (typeof location !== 'undefined' && location.search.includes('onebelt')) return null;
  const b = o.bottom.belt;
  if (o.dress) { const c = lin(o.bottom.fabric.color); return { band: [c[0] * 0.92, c[1] * 0.92, c[2] * 0.92], cloth: 1, buckle: [c[0] * COVERED, c[1] * COVERED, c[2] * COVERED], size: [0.72, 0.9] }; } // (covered in the dress's cloth)
  if (!b) return { band: lin(o.bottom.fabric.color), cloth: 2, buckle: null, size: [1, 1] };
  const l = luma(b.color), k = parseInt(b.color.slice(1), 16) % 5, c = lin(b.color); // (the dyed colour differs per person: a steady draw)
  return { band: c, cloth: 0, buckle: k === 0 ? [c[0] * COVERED, c[1] * COVERED, c[2] * COVERED] : lin(k < 3 === l < 50 ? STEEL : BRASS), size: k === 1 ? [0.62, 0.92] : [0.74, 0.9] };
}

/** belt parts not drawn: no buckle on a beltless waist; under a woman's closed jacket, coat or smock none at all (the slacks' belt stood through
 *  the jacket in black slits). The coat's own belt is cloth, slot 3, with a buckle of its own. */
export function beltHidden(g: GarmentAsset, look: BeltLook): (part: number) => boolean {
  const id = g.meta.id, all = /mh_h_(wsuit|wsmock)/.test(id), band = all || /mh_h_wcoat/.test(id);
  return (part) => (part === 1 ? band : part === 2 ? all || (!look.buckle && !band) : false);
}

/** the buckle drawn in to the look's size, in place */
export function sizeBuckle(parts: Uint8Array, pos: Float32Array, size: [number, number]) {
  let n = 0, x = 0, y = 0; for (let v = 0; v < parts.length; v++) if (parts[v] === 2) { n++; x += pos[v * 3]; y += pos[v * 3 + 1]; }
  if (!n) return; x /= n; y /= n;
  for (let v = 0; v < parts.length; v++) if (parts[v] === 2) { pos[v * 3] = x + (pos[v * 3] - x) * size[0]; pos[v * 3 + 1] = y + (pos[v * 3 + 1] - y) * size[1]; }
}
