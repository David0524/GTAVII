import * as THREE from 'three/webgpu';
import type { GeneratedModel } from './body';
import { SLOTS } from './builder';
import { DMG_P, DMG_N } from './morphs';

/** Near cars drawn as one mesh (oneMesh.ts); `?vehone=0` draws their parts again. */
export const VEH_ONE = (() => { try { return new URLSearchParams(globalThis.location?.search ?? '').get('vehone') !== '0'; } catch { return true; } })();
/** The most parts a car joins into one mesh (a dual-wheel truck: 6 body parts, 4 doors, up to 10 wheels). */
export const MAX_PARTS = 24;
export type Part = [name: string, geo: THREE.BufferGeometry, wheel: boolean];
/** The parts of a model in part-number order. A dual wheel is two parts. */
export function modelParts(g: GeneratedModel): Part[] {
  const out: Part[] = [['body', g.body, false]];
  if (g.hood) out.push(['hood', g.hood, false]);
  if (g.bumperF) out.push(['bumperF', g.bumperF, false]);
  if (g.bumperR) out.push(['bumperR', g.bumperR, false]);
  if (g.trunkLid) out.push(['trunk', g.trunkLid.geo, false]);
  if (g.steering) out.push(['steering', g.steering.geo, false]);
  g.doors.forEach((d, i) => out.push([`door${i}`, d.geo, false]));
  g.wheels.forEach((w, i) => { for (let k = 0; k < (w.dual ? 2 : 1); k++) out.push([`wheel${i}.${k}`, w.side > 0 ? g.wheelR : g.wheelL, true]); });
  return out;
}

/**
 * A car's parts joined, before any materials are known: plain arrays, so the hero worker can make it. Part i's vertices
 * are first[i] on, in their own order; `slot` is the material slot (+ SLOTS.length on a wheel) of each vertex and the
 * index is binned by it (`runs`). A vertex two slots share is split: vertex plain + d copies dup[d].
 */
export interface SlotJoin {
  first: number[]; plain: number; dup: Uint32Array;
  position: Float32Array; normal: Float32Array; uv: Float32Array;
  /** The eight damage-zone attributes interleaved (DMG_P then DMG_N), or null. */
  zones: Float32Array | null;
  part: Uint8Array; slot: Uint8Array;
  index: Uint32Array; runs: { slot: number; start: number; count: number }[];
}
export const ZONE_STRIDE = (DMG_P.length + DMG_N.length) * 3;
const attr = (g: THREE.BufferGeometry, n: string) => g.getAttribute(n) as THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined;

export function slotJoin(parts: Part[], withZones: boolean): SlotJoin {
  if (parts.length > MAX_PARTS) throw new Error(`vehicle has ${parts.length} parts, the shader takes ${MAX_PARTS}`);
  const S = SLOTS.length, first: number[] = []; let n = 0;
  for (const [, g] of parts) { first.push(n); n += attr(g, 'position')!.count; }
  const count = new Uint32Array(S * 2);
  const each = (f: (slot: number, idx: ArrayLike<number>, start: number, len: number, part: number) => void) => parts.forEach(([, g, wheel], i) => {
    for (const gr of g.groups) f((gr.materialIndex ?? 0) + (wheel ? S : 0), g.index!.array, gr.start, gr.count, i);
  });
  each((s, _i, _s, len) => { count[s] += len; });
  const at = new Uint32Array(S * 2), runs: SlotJoin['runs'] = []; let total = 0;
  for (let s = 0; s < at.length; s++) { at[s] = total; if (count[s]) runs.push({ slot: s, start: total, count: count[s] }); total += count[s]; }
  const index = new Uint32Array(total), own = new Uint8Array(n).fill(255), dup: number[] = [], dupSlot: number[] = [], split = new Map<number, number>();
  each((s, idx, start, len, part) => {
    let o = at[s]; const base = first[part];
    for (let k = start; k < start + len; k++) {
      let v = idx[k] + base;
      if (own[v] === 255) own[v] = s;
      else if (own[v] !== s) {
        const key = v * 256 + s; let d = split.get(key);
        if (d === undefined) { split.set(key, (d = n + dup.length)); dup.push(v); dupSlot.push(s); }
        v = d;
      }
      index[o++] = v;
    }
    at[s] = o;
  });
  const N = n + dup.length;
  const gather = (name: string, size: number) => {
    const arr = new Float32Array(N * size);
    parts.forEach(([, g], i) => {
      const a = attr(g, name); if (!a) return;
      arr.set((a.array as Float32Array).subarray(0, a.count * size), first[i] * size);
    });
    dup.forEach((v, d) => arr.copyWithin((n + d) * size, v * size, (v + 1) * size));
    return arr;
  };
  let zones: Float32Array | null = null;
  if (withZones) {
    const all = (zones = new Float32Array(N * ZONE_STRIDE));
    [...DMG_P, ...DMG_N].forEach((name, k) => parts.forEach(([, g], i) => {
      const a = attr(g, name); if (!a) return;
      const il = (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute) : null;
      const src = a.array as Float32Array, st = il ? il.data.stride : 3, off = il ? il.offset : 0;
      for (let v = 0, o = first[i] * ZONE_STRIDE + k * 3, q = off; v < a.count; v++, o += ZONE_STRIDE, q += st) { all[o] = src[q]; all[o + 1] = src[q + 1]; all[o + 2] = src[q + 2]; }
    }));
    dup.forEach((v, d) => all.copyWithin((n + d) * ZONE_STRIDE, v * ZONE_STRIDE, (v + 1) * ZONE_STRIDE));
  }
  const slot = new Uint8Array(N), part = new Uint8Array(N);
  for (let v = 0; v < n; v++) slot[v] = own[v] === 255 ? 0 : own[v];
  parts.forEach((_, i) => part.fill(i, first[i], i + 1 < first.length ? first[i + 1] : n));
  dup.forEach((v, d) => { slot[n + d] = dupSlot[d]; part[n + d] = part[v]; });
  return { first, plain: n, dup: Uint32Array.from(dup), position: gather('position', 3), normal: gather('normal', 3), uv: gather('uv', 2), zones, part, slot, index, runs };
}

/** Point the parts' own geometries into the joined arrays (`counts`: vertices per part): the model keeps one copy. */
export function viewParts(parts: Part[], j: SlotJoin, counts: number[]) {
  const done = new Set<THREE.BufferGeometry>();
  parts.forEach(([, g], i) => {
    if (done.has(g)) return; done.add(g); // a wheel shape is joined once per wheel: the first will do
    const a = j.first[i], b = a + counts[i];
    g.setAttribute('position', new THREE.BufferAttribute(j.position.subarray(a * 3, b * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(j.normal.subarray(a * 3, b * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(j.uv.subarray(a * 2, b * 2), 2));
    if (j.zones && !parts[i][2] && parts[i][0] !== 'steering') {
      const ib = new THREE.InterleavedBuffer(j.zones.subarray(a * ZONE_STRIDE, b * ZONE_STRIDE), ZONE_STRIDE);
      [...DMG_P, ...DMG_N].forEach((n, k) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(ib, 3, k * 3)));
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
  });
}

const joins = new WeakMap<GeneratedModel, SlotJoin>();
export const setSlotJoin = (g: GeneratedModel, j: SlotJoin) => { joins.set(g, j); };
/** The model's join: the worker's, or made here. */
export function slotJoinOf(g: GeneratedModel, zones: boolean): SlotJoin {
  const j = joins.get(g);
  return j && !!j.zones === zones ? j : slotJoin(modelParts(g), zones);
}
