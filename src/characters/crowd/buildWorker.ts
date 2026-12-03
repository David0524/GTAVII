/// <reference lib="webworker" />
/**
 * Builds characters off the main thread (body evaluation + garment assembly take 25–90 ms).
 * Messages: {type:'init', url} → {type:'ready'}; {type:'build', id, seed, archetype, lod, heat}
 * → {type:'built', id, asm, appearance, outfit} with the geometry buffers transferred.
 */
import { BodyModel } from '../body/BodyModel';
import { generateAppearance } from '../body/appearance';
import { generateOutfit } from '../wardrobe/outfit';
import { assemble } from '../build/assemble';
import { fitHead, neckProfileData, headFaceExtents } from '../heads/rocketbox';
import { kitFor } from '../wardrobe/kits';
import { lin } from '../build/garments';
import type { GarmentAsset } from '../build/garmentFit';

/** modelled garment kits (geometry only) posted once by the main thread ({type:'kits'}) */
const kits = new Map<string, GarmentAsset>();

let model: BodyModel | null = null;
self.onmessage = async (e: MessageEvent) => {
  const m = e.data;
  if (m.type === 'kits') { for (const g of m.kits as GarmentAsset[]) kits.set(g.meta.id, g); return; }
  if (m.type === 'init') { model = await BodyModel.load(m.url); (self as unknown as Worker).postMessage({ type: 'ready' }); return; }
  if (m.type === 'build' && model) {
    const appearance = generateAppearance(m.seed);
    const outfit = generateOutfit(m.seed ^ 0x5bd1e995, { sex: appearance.sex, age: appearance.age, archetype: m.archetype });
    const shape = model.evaluate({ ...appearance.body, stature: appearance.stature });
    // a Rocketbox or ICT head (near ring, Medium+; ICT: packed, our neck kept, see Character.build): assemble headless and return what the main thread needs to fit it
    const fit = m.head ? fitHead({ meta: m.head }, shape.joints) : null;
    const kc = kits.size ? kitFor(outfit, appearance.sex, m.seed) : null, kg = kc ? kits.get(kc.id) : undefined;
    const kit = kc && kg ? { kit: { g: kg, lod: m.lod, keep: kc.keep, style: kc.style, colour: (slot: number): [number, number, number] | null => {
      const f = slot === 1 ? outfit.top.fabric : slot === 2 ? outfit.bottom.fabric : slot === 3 ? (outfit.outer?.fabric ?? outfit.top.fabric) : slot === 5 ? outfit.tie : null;
      return f ? lin(f.color) : null;
    } } } : {};
    const asm = assemble(model, shape, appearance, outfit, m.lod, false, fit ? { ...kit, headCutY: fit.cutY, headRing: fit.ringY, ...(m.head.packed ? { headBand: 0.022 } : { headRingR: fit.ringR, headAxis: fit.neckAxis }), headFace: headFaceExtents({ meta: m.head }, fit) } : kit);
    const transfer: Transferable[] = [];
    for (const g of [asm.main, asm.hair]) if (g) for (const v of Object.values(g)) if (ArrayBuffer.isView(v)) transfer.push(v.buffer);
    const head = fit ? { joints: Float32Array.from(shape.joints), neck: neckProfileData(shape.pos, shape.joints, fit.neckBottom - 0.012, fit.neckBottom + 0.08, fit.ringY) } : null;
    (self as unknown as Worker).postMessage({ type: 'built', id: m.id, asm, appearance, outfit, head }, transfer);
  }
};
