/// <reference lib="webworker" />
/**
 * Hero-mesh generation off the main thread (70–200 ms of CPU per model). Receives a model id and
 * trim options, posts back the packed geometry with its buffers transferred.
 */
import { MODEL_BY_ID } from './models';
import { generate } from './gen/body';
import { addDamageMorphs, DMG_P, DMG_N, type Extents } from './gen/morphs';
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import { packModel } from './geoTransfer';
import { strHash } from './gen/rng';
import { modelParts, slotJoin } from './gen/join';
import { FACES, paintFleetSide, type SideKind } from './gen/fleetSide';

declare const self: DedicatedWorkerGlobalScope;
type MorphJob = { geos: { position: Float32Array; normal: Float32Array; index: Uint16Array | Uint32Array | null }[]; e: Extents; seed: number };
interface Side { kind: SideKind; seed: number; dark: boolean; fonts: string }
let faces: Promise<unknown> | null = null;
/** A truck's painted side (sidePaint.ts). A face that won't load leaves its fallback, as on the page. */
async function side(key: string, s: Side) {
  try {
    await (faces ??= Promise.all(FACES.map(([name, file, d]) => new FontFace(name, `url(${s.fonts}${file})`, d).load().then((f) => { (self as unknown as { fonts: FontFaceSet }).fonts.add(f); }).catch(() => undefined))));
    const im = (paintFleetSide(s.kind, s.seed, s.dark, (w, h) => new OffscreenCanvas(w, h)) as OffscreenCanvas).transferToImageBitmap();
    self.postMessage({ key, side: im }, [im]);
  } catch (err) { self.postMessage({ key, error: String(err) }); }
}
self.onmessage = (e: MessageEvent<{ key: string; specId: string; v: { vinyl: 'none' | 'full' | 'landau'; whitewall: boolean; wheelStyle: never }; heroSub?: number; photo?: boolean; lean?: boolean; asset?: boolean; join?: boolean; side?: Side; morphs?: MorphJob }>) => {
  const { key, specId, v } = e.data;
  if (e.data.side) { void side(key, e.data.side); return; }
  try {
    if (e.data.morphs) {
      // an asset generated on the main thread (traffic, parked) becomes a physics car's: its panels' zone morphs only
      const { geos, e: ext, seed } = e.data.morphs, out: { p: Float32Array[]; n: Float32Array[] }[] = [], tr: ArrayBuffer[] = [];
      for (const x of geos) {
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(x.position, 3)); g.setAttribute('normal', new BufferAttribute(x.normal, 3));
        if (x.index) g.setIndex(new BufferAttribute(x.index, 1));
        addDamageMorphs(g, ext, seed);
        const p = DMG_P.map((n) => g.getAttribute(n).array as Float32Array), nn = DMG_N.map((n) => g.getAttribute(n).array as Float32Array);
        out.push({ p, n: nn }); tr.push(...p.map((a) => a.buffer as ArrayBuffer), ...nn.map((a) => a.buffer as ArrayBuffer));
      }
      self.postMessage({ key, morphs: out }, tr);
      return;
    }
    const spec = MODEL_BY_ID.get(specId)!;
    const t0 = performance.now();
    if (e.data.asset) {
      // a physics car's asset (assets.ts requestAsset): LOD0 with its damage morphs baked (the same steps, the same
      // order as damageMorphBake), and LOD1
      const l0 = generate(spec, { lod: 0, ...v }), seed = strHash(spec.id) % 97;
      for (const g of [l0.body, l0.hood, l0.bumperF, l0.bumperR, ...l0.doors.map((d) => d.geo), l0.trunkLid?.geo ?? null]) if (g) addDamageMorphs(g, l0, seed);
      const l1 = generate(spec, { lod: 1, ...v });
      const a = packModel(l0), b = packModel(l1);
      self.postMessage({ key, packed: a.packed, packed1: b.packed, ms: performance.now() - t0 }, [...a.transfer, ...b.transfer] as Transferable[]);
      return;
    }
    const g = generate(spec, { lod: 0, hero: true, heroSub: e.data.heroSub ?? 1, photo: e.data.photo, lean: e.data.lean, ...v });
    // (the lean mesh is for cars that are never hit: no damage zones)
    if (!e.data.lean) for (const bg of [g.body, g.hood, g.bumperF, g.bumperR, ...g.doors.map((d) => d.geo), g.trunkLid?.geo ?? null]) if (bg) addDamageMorphs(bg, g, strHash(spec.id) % 97);
    const { packed, transfer } = packModel(g, e.data.join ? slotJoin(modelParts(g), !e.data.lean) : undefined);
    self.postMessage({ key, packed, ms: performance.now() - t0 }, transfer as Transferable[]);
  } catch (err) {
    self.postMessage({ key, error: String(err) });
  }
};
