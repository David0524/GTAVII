import type { ModelSpec } from './gen/spec';
import type { Upgrade } from './state';
import type { Variant } from './assets';

/**
 * Garage mod slots in 1974 terms (gameplay's economy; oversight backlog). Each slot holds one mod.
 * Performance mods change effectivePhysics (state.ts); cosmetic mods change the car's look, and
 * with it what witnesses report (`Vehicle.description()`); utility mods are read by gameplay.
 *
 * Prices are 1974 dollars, as a [low, high] bracket: gameplay picks within it (shop, haggling,
 * a fence). Ids are stable: they are saved in VehicleSave.upgrades.
 *
 *   vehicle.installMod('rebuiltV8')   // replaces whatever was in the engine slot
 *   vehicle.description()              // { model, colour, vinylRoof, wheels, tint, plate, ... }
 *
 * Cosmetic mods that change geometry (vinyl roof, wheels, whitewalls) take effect when the car is
 * rebuilt (factory.restore(save) after the garage visit), like a respray done off-screen.
 */
export type ModSlot = 'engine' | 'carb' | 'suspension' | 'brakes' | 'tyres' | 'glass' | 'hidden' | 'radio' | 'roof' | 'wheels' | 'whitewalls' | 'plates';

export interface ModDef {
  id: Upgrade;
  slot: ModSlot;
  label: string;
  /** 1974 dollars, [low, high]. */
  price: [number, number];
  kind: 'performance' | 'cosmetic' | 'utility';
  /** What it does, for the garage menu. */
  effect: string;
  /** Classes it can't go on (e.g. no vinyl roof on a truck). */
  excludes?: ModelSpec['cls'][];
}

const TRUCKS: ModelSpec['cls'][] = ['bus', 'boxtruck', 'garbage', 'stepvan', 'ambulance', 'fire', 'ladder', 'mail', 'icecream', 'van', 'pickup'];

export const MODS: ModDef[] = [
  { id: 'rebuiltV8', slot: 'engine', label: 'Rebuilt V8 (bored .030 over, new cam)', price: [450, 900], kind: 'performance', effect: '+18% torque, +5% redline; the engine counts as fresh (wear reset)' },
  { id: 'policeEngine', slot: 'engine', label: 'Police-package engine (from a fence)', price: [800, 1200], kind: 'performance', effect: '+30% torque, +10% redline, heavy-duty cooling' },
  { id: 'fourBarrel', slot: 'carb', label: 'Four-barrel carburettor and intake', price: [120, 260], kind: 'performance', effect: '+12% torque, about 15% thirstier' },
  { id: 'hdSuspension', slot: 'suspension', label: 'Heavy-duty suspension', price: [150, 350], kind: 'performance', effect: 'springs +20%, shocks +40%, sway bar +80%: much less body roll and float' },
  { id: 'policeBrakes', slot: 'brakes', label: 'Police-spec brakes (metallic pads, bigger drums)', price: [180, 400], kind: 'performance', effect: '+30% braking force, fades far less when hot' },
  { id: 'radialTyres', slot: 'tyres', label: 'Steel-belted radial tires (set of four)', price: [160, 320], kind: 'performance', effect: '+10% grip, sharper turn-in, much better in the wet' },
  { id: 'tintedGlass', slot: 'glass', label: 'Tinted glass', price: [60, 150], kind: 'cosmetic', effect: 'darker side and rear glass: witnesses can’t describe who was inside' },
  { id: 'hiddenCompartment', slot: 'hidden', label: 'Hidden compartment (behind the rear seat / under the bed)', price: [200, 600], kind: 'utility', effect: 'a stash that police searches miss (gameplay reads Vehicle.stash)' },
  { id: 'cbRadio', slot: 'radio', label: 'CB radio with whip antenna', price: [90, 250], kind: 'utility', effect: 'hear police and trucker chatter (gameplay); a tall whip antenna on the rear deck' },
  { id: 'vinylRoof', slot: 'roof', label: 'Vinyl roof', price: [80, 200], kind: 'cosmetic', effect: 'changes the car’s description (a different roof color)', excludes: TRUCKS },
  { id: 'magWheels', slot: 'wheels', label: 'Slotted mag wheels', price: [140, 380], kind: 'cosmetic', effect: 'aluminum wheels: lighter (sharper response), changes the description', excludes: ['bus', 'garbage', 'fire', 'ladder'] },
  { id: 'whitewallSwap', slot: 'whitewalls', label: 'Whitewall / blackwall swap', price: [50, 120], kind: 'cosmetic', effect: 'swaps to the opposite of the factory tires: changes the description', excludes: TRUCKS },
  { id: 'plateSwap', slot: 'plates', label: 'Plate swap (clean plates from a junker)', price: [75, 300], kind: 'utility', effect: 'new plate number: breaks witness and police plate descriptions' },
];
export const MOD_BY_ID = new Map(MODS.map((m) => [m.id, m]));

/** Mods offered for a model (class exclusions applied). */
export function modsFor(spec: ModelSpec): ModDef[] {
  return MODS.filter((m) => !m.excludes?.includes(spec.cls));
}

/** The installed list with `id` put in its slot (anything else in that slot comes out). */
export function withMod(installed: readonly Upgrade[], id: Upgrade): Upgrade[] {
  const def = MOD_BY_ID.get(id);
  if (!def) return [...installed];
  return [...installed.filter((u) => MOD_BY_ID.get(u)?.slot !== def.slot), id];
}

/** The variant as modified: vinyl roof, wheels and whitewalls (geometry choices). */
export function moddedVariant(spec: ModelSpec, v: Variant, installed: readonly Upgrade[]): Variant {
  const has = (u: Upgrade) => installed.includes(u);
  const roofless = TRUCKS.includes(spec.cls);
  return {
    ...v,
    vinyl: has('vinylRoof') && !roofless && v.vinyl === 'none' ? (spec.cls === 'coupe' ? 'landau' : 'full') : v.vinyl,
    wheelStyle: has('magWheels') ? 'mag' : v.wheelStyle,
    whitewall: has('whitewallSwap') ? !v.whitewall : v.whitewall,
  };
}
