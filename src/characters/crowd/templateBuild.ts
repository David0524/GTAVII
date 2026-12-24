/**
 * One crowd template's heavy part: appearance, outfit, LOD2 + LOD3 assembly and the animation bake (~175 ms).
 * Runs in the build worker (crowd/buildWorker.ts, type 'template'); CrowdRenderer keeps only the atlas write and the
 * instanced meshes on the main thread. The same function is the main-thread fallback when no worker is available.
 */
import type { BodyModel } from '../body/BodyModel';
import type { AnimLibrary } from '../anim/AnimLibrary';
import { generateAppearance, dutyFit } from '../body/appearance';
import { generateOutfit } from '../wardrobe/outfit';
import { assemble } from '../build/assemble';
import { kitFor } from '../wardrobe/kits';
import { lin } from '../build/garments';
import { armGirth } from '../Character';
import { bakeTemplate } from './bake';
import { rigSkirt, OLD_SKIRT } from '../build/skirtRig';
import { carries } from '../anim/walks';
import type { GarmentAsset } from '../build/garmentFit';

export interface TemplateSpec { i: number; seed: number; kind: string; ctx: Record<string, unknown>; police: boolean; actions: number; kits: boolean }

/** the kit this template's clothes need, so it can be loaded before computeTemplate asks for it */
export function templateKit(s: TemplateSpec): string | null {
  if (!s.kits) return null; const a = generateAppearance(s.seed, s.police ? { minAge: 24, maxAge: 55 } : {});
  return kitFor(generateOutfit(s.seed ^ 0x5bd1e995, { sex: a.sex, age: a.age, ...(s.ctx as object) }), a.sex, s.seed)?.id ?? null;
}

export function computeTemplate(body: BodyModel, lib: AnimLibrary, s: TemplateSpec, kitData: (id: string) => GarmentAsset | undefined) {
  const app0 = generateAppearance(s.seed, s.police ? { minAge: 24, maxAge: 55 } : {});
  const outfit = generateOutfit(s.seed ^ 0x5bd1e995, { sex: app0.sex, age: app0.age, ...(s.ctx as object) }), appearance = dutyFit(app0, outfit.uniform);
  const shape = body.evaluate({ ...appearance.body, stature: appearance.stature });
  const kc = s.kits ? kitFor(outfit, appearance.sex, s.seed) : null, kg = kc ? kitData(kc.id) : undefined;
  const fabricOf = (slot: number): [number, number, number] | null => {
    const f = slot === 1 ? outfit.top.fabric : slot === 2 ? outfit.bottom.fabric : slot === 3 ? (outfit.outer?.fabric ?? outfit.top.fabric) : slot === 5 ? (outfit.tie ?? null) : null;
    return f ? lin(f.color) : null;
  };
  const kit = (lod: number) => (kc && kg ? { kit: { g: kg, lod, keep: kc.keep, style: kc.style, colour: fabricOf } } : {});
  const lod2 = assemble(body, shape, appearance, outfit, 2, false, kit(2));
  const lod3 = assemble(body, shape, appearance, outfit, 3, false, kit(3));
  // skirts on baked skirt bones: the leg weights let every stepping knee through the cloth
  const rig = outfit.bottom.kind === 'skirt' && !OLD_SKIRT ? rigSkirt(lod2.main, lod2.joints, 'crowd', kg?.meta.hang) : null;
  if (rig) rigSkirt(lod3.main, lod3.joints, 'crowd', kg?.meta.hang);
  const baked = bakeTemplate(lib, lod2.joints, { stride: appearance.gait.stride, swing: appearance.gait.swing, bounce: appearance.gait.bounce, slump: appearance.slump, age: appearance.age, heat: 0.6, formal: !!outfit.tie, girth: armGirth(appearance), weight: appearance.body.macro.weight, sex: appearance.sex > 0.5 ? 'm' : 'f', carry: carries(outfit.props), skirt: outfit.dress || outfit.bottom.kind === 'skirt' }, s.kind, { index: s.i, extra: s.actions }, rig);
  return { appearance, outfit, kit: !!(kc && kg), lods: [{ main: lod2.main, hair: lod2.hair }, { main: lod3.main, hair: lod3.hair }], baked };
}
export type TemplateResult = ReturnType<typeof computeTemplate>;
