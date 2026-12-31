/// <reference lib="webworker" />
/**
 * Builds characters off the main thread (body evaluation + garment assembly take 25–90 ms).
 * Messages: {type:'init', url} → {type:'ready'}; {type:'build', id, seed, archetype, lod, heat}
 * → {type:'built', id, asm, appearance, outfit} with the geometry buffers transferred.
 */
import { wearDye } from '../wardrobe/dye';
import { BodyModel } from '../body/BodyModel';
import { generateAppearance, dutyFit, streetCut } from '../body/appearance';
import { lowCut } from '../body/adult';
import { generateOutfit } from '../wardrobe/outfit';
import { mhHairFor } from '../build/hairMap';
import { assemble, setStrandLod } from '../build/assemble';
import { setCardHair } from '../build/hair';
import { fitHead, neckProfileData, headFaceExtents } from '../heads/rocketbox';
import { kitFor } from '../wardrobe/kits';
import { lin } from '../build/garments';
import type { GarmentAsset } from '../build/garmentFit';
import { AnimLibrary } from '../anim/AnimLibrary';
import { registerAuthored } from '../anim/authored';
import { kitShape, loadKitShape } from '../build/kitShape';
import { computeTemplate, templateKit } from './templateBuild';
import { prepareLod } from './lodPrep';

/** where the clothing kits lie ({type:'kits', base}); each one's shape is fetched here when the first person who wears it is built. Null: no kits (Low) */
let kitBase: string | null = null;
/** the kit's shape, loaded if need be; undefined: none, or its load failed (that person is dressed in our own pieces) */
const kitOf = async (id: string | null | undefined, soon: boolean): Promise<GarmentAsset | undefined> => (!id || !kitBase ? undefined : kitShape(id) ?? await loadKitShape(kitBase, id, soon ? 'high' : 'low').catch((e) => { console.warn('characters: kit', id, e); return undefined; }));

let model: BodyModel | null = null, initError: string | null = null;
let lib: AnimLibrary | null = null;
self.onmessage = async (e: MessageEvent) => {
  const m = e.data;
  if (m.type === 'kits') { kitBase = m.base; return; }
  if (m.type === 'init') { if (m.strands === false) setStrandLod(false); if (m.cards === false) { setCardHair(false); streetCut.of = lowCut; } try { model = await BodyModel.load(m.url); } catch (err) { initError = `body model: ${(err as Error)?.message ?? err}`; return; } (self as unknown as Worker).postMessage({ type: 'ready' }); return; }
  if (m.type === 'anims') {
    try {
      lib = await AnimLibrary.load(m.url); registerAuthored(lib);
      (self as unknown as Worker).postMessage({ type: 'animsReady' });
    } catch (err) { console.warn('characters: worker anims', err); (self as unknown as Worker).postMessage({ type: 'animsFailed' }); }
    return;
  }
  if (m.type === 'template') {
    // wait for the body and the animation library (messages may arrive before they finish loading)
    while (!model || !lib) await new Promise((r) => setTimeout(r, 20));
    const kit = await kitOf(templateKit(m.spec), !!m.soon), t0 = performance.now();
    const result = computeTemplate(model, lib, m.spec, () => kit);
    // merge the hair and simplify here, off the main thread (lodPrep)
    let simplified = 0;
    if (m.lodp) for (let k = 0; k < result.lods.length; k++) {
      const l = result.lods[k] as { main: any; hair: any; prepared?: boolean };
      const r = await prepareLod(l.main, l.hair, k > 0 ? m.lodp.far : m.lodp.mid, m.lodp);
      l.main = r.g; l.hair = null; l.prepared = true; if (r.simplified) simplified++;
    }
    (result as { simplified?: number }).simplified = simplified;
    const transfer: Transferable[] = [result.baked.data.buffer, result.table.buffer];
    for (const l of result.lods) for (const g of [l.main, l.hair]) if (g) for (const v of Object.values(g)) if (ArrayBuffer.isView(v)) transfer.push(v.buffer);
    (self as unknown as Worker).postMessage({ type: 'template', spec: m.spec, result, ms: performance.now() - t0 }, transfer);
    return;
  }
  // a cast/hero body for factory.spawnAsync: the same assemble Character.build runs (its final appearance and outfit, its
  // head fit and garment-kit options), off the main thread; the main thread finishes with { prebuilt, prebuiltHead }
  if (m.type === 'assemble') {
    try {
    for (let k = 0; !model; k++) { if (initError || k > 1500) throw new Error(initError ?? 'body model not loaded in 30 s'); await new Promise((r) => setTimeout(r, 20)); }
    // the main thread's no-reply timeout runs from here, not from the post: requests queue behind each other on this one
    // worker (a beat cop timed out waiting behind two cast assemblies, then built on the main thread)
    (self as unknown as Worker).postMessage({ type: 'started', id: m.id });
    const shape = model.evaluate({ ...m.appearance.body, ...(m.head ? { headOwn: 1 } : {}), stature: m.appearance.stature });
    const fit = m.head ? fitHead({ meta: m.head }, shape.joints) : null;
    const ict = !!m.head?.packed;
    const asm = assemble(model, shape, m.appearance, m.outfit, m.lod, false, fit ? { headCutY: fit.cutY, headRing: fit.ringY, ...(ict ? { headBand: m.ictBand, neckPull: { ringR: fit.ringR, axis: fit.neckAxis } } : { headRingR: fit.ringR, headAxis: fit.neckAxis }), keepHair: !!m.keepHair, headFace: headFaceExtents({ meta: m.head }, fit), ...(ict && m.keepHair ? { keepShape: true } : {}), ...m.mg } : m.mg);
    const head = fit ? { joints: Float32Array.from(shape.joints), neck: ict ? neckProfileData(asm.fitBody?.pos ?? shape.pos, shape.joints, fit.neckBottom - 0.012, fit.neckBottom + 0.08, fit.ringY) : null } : null;
    const transfer: Transferable[] = [];
    for (const g of [asm.main, asm.hair, asm.hairNear]) if (g) for (const v of Object.values(g)) if (ArrayBuffer.isView(v)) transfer.push(v.buffer);
    (self as unknown as Worker).postMessage({ type: 'assembled', id: m.id, asm, head }, transfer);
    } catch (err) { (self as unknown as Worker).postMessage({ type: 'assembleFailed', id: m.id, error: String((err as Error)?.stack ?? err).slice(0, 500) }); }
    return;
  }
  if (m.type === 'build') {
    // every request gets an answer: a throw here was a person stuck at mid detail with nothing logged
    try {
    for (let k = 0; !model; k++) { if (initError || k > 1500) throw new Error(initError ?? 'body model not loaded in 30 s'); await new Promise((r) => setTimeout(r, 20)); }
    const app0 = generateAppearance(m.seed);
    const outfit = generateOutfit(m.seed ^ 0x5bd1e995, { sex: app0.sex, age: app0.age, archetype: m.archetype }), appearance = dutyFit(app0, outfit.uniform); wearDye(outfit, m.dye);
    const shape = model.evaluate({ ...appearance.body, ...(m.head ? { headOwn: 1 } : {}), stature: appearance.stature });
    // a Rocketbox or ICT head (near ring, Medium+; ICT: packed, our neck kept, see Character.build): assemble headless and return what the main thread needs to fit it
    const fit = m.head ? fitHead({ meta: m.head }, shape.joints) : null;
    const kc = kitBase ? kitFor(outfit, appearance.sex, m.seed) : null, kg = await kitOf(kc?.id, true);
    const kit = kc && kg ? { kit: { g: kg, lod: m.lod, keep: kc.keep, style: kc.style, colour: (slot: number): [number, number, number] | null => {
      const f = slot === 1 ? outfit.top.fabric : slot === 2 ? outfit.bottom.fabric : slot === 3 ? (outfit.outer?.fabric ?? outfit.top.fabric) : slot === 5 ? outfit.tie : null;
      return f ? lin(f.color) : null;
    } } } : {};
    // a kit near the camera is a mesh of its own with its folds and weave (the Character fits it, as it does the leads'); merged into the body's
    // mesh it kept only its shape: clay (the look critic, integration's review). m.cloth: the tier draws them so
    const own = !!(kc && kg && m.cloth && m.lod <= 1);
    if (own) outfit.modelled = { id: kc!.id, keep: kc!.keep, style: kc!.style } as never;
    const worn = own ? { mhHide: kg!.hide, hung: !!kg!.hung, openNeck: kg!.meta.hang !== undefined, keepSlots: kc!.keep, keepShape: true } : kit;
    // (near-ring peds: card hair only, no strand LOD: perf, High heap). A generated head whose style has an authored hair the
    // main thread has loaded (m.mhHairs): ours keeps facial hair, brows and lashes, the Character adds the authored scalp
    const hid = mhHairFor(appearance.hair.style, appearance.sex < 0.5, !!outfit.glasses), mh = !fit && m.lod <= 1 && !!hid && (m.mhHairs ?? []).includes(hid);
    const mho = mh ? { noScalpHair: true, keepShape: true } : {};
    const asm = assemble(model, shape, appearance, outfit, m.lod, false, fit ? { ...worn, noStrands: true, headCutY: fit.cutY, headRing: fit.ringY, ...(m.head.packed ? { headBand: 0.01 /* as Character's ICT_BAND */, neckPull: { ringR: fit.ringR, axis: fit.neckAxis } } : { headRingR: fit.ringR, headAxis: fit.neckAxis }), headFace: headFaceExtents({ meta: m.head }, fit) } : { ...worn, ...mho, noStrands: true });
    const transfer: Transferable[] = [];
    for (const g of [asm.main, asm.hair]) if (g) for (const v of Object.values(g)) if (ArrayBuffer.isView(v)) transfer.push(v.buffer);
    const head = fit ? { joints: Float32Array.from(shape.joints), neck: neckProfileData(asm.fitBody?.pos ?? shape.pos, shape.joints, fit.neckBottom - 0.012, fit.neckBottom + 0.08, fit.ringY) } : null;
    (self as unknown as Worker).postMessage({ type: 'built', id: m.id, req: m.req, asm, appearance, outfit, head }, transfer);
    } catch (err) { (self as unknown as Worker).postMessage({ type: 'buildFailed', id: m.id, req: m.req, seed: m.seed, error: String((err as Error)?.stack ?? err).slice(0, 600) }); }
  }
};
