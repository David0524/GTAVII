/**
 * Handling classes (the GTA-style grouping) with the 1974 targets the handling bench checks
 * (tools/bench/handling.ts; tests/vehicles_handling.test.ts). Ranges are period road-test numbers,
 * kept deliberately softer and slower than GTA V's arcade cars (brief: "soft 1970s handling").
 *   skidpad: steady-state lateral g on a 45 m radius. roll: roll gradient, deg per g.
 *   zeroTo60: s (null = never reaches 60 mph). stop60: 60-0 mph braking, m. dive: deg at full braking.
 */
export type HandlingClass = 'landYacht' | 'fleetSedan' | 'policePackage' | 'compact' | 'van' | 'heavy';
export const HANDLING_CLASS: Record<string, HandlingClass> = {
  bancroft: 'landYacht', butterfly: 'landYacht', promenade: 'landYacht', hauler: 'van', bandbox: 'van', tiverton: 'landYacht', homestead: 'landYacht',
  bancroft_cab: 'fleetSedan', fareway: 'fleetSedan',
  bancroft_patrol: 'policePackage',
  ferris: 'compact',
  walkin: 'van', courier: 'van', medic: 'van', scoop: 'van', van_coffee: 'van', b60: 'van', stakebed: 'van', tanker: 'heavy',
  ct40: 'heavy', b80: 'heavy', pumper: 'heavy', ladder: 'heavy',
};
export interface ClassTarget { skidpad: [number, number]; roll: [number, number]; zeroTo60: [number, number] | null; stop60: [number, number]; dive: [number, number]; feel: string }
export const CLASS_TARGETS: Record<HandlingClass, ClassTarget> = {
  landYacht: { skidpad: [0.62, 0.74], roll: [8, 11.5], zeroTo60: [10, 13.5], stop60: [50, 60], dive: [3, 5.5], feel: 'floaty, big roll and dive, a yaw overshoot on quick inputs' },
  fleetSedan: { skidpad: [0.65, 0.76], roll: [5, 7.5], zeroTo60: [10.5, 14], stop60: [50, 60], dive: [2, 4], feel: 'taxi heavy-duty springs: firmer, still soft' },
  policePackage: { skidpad: [0.7, 0.82], roll: [2.5, 5], zeroTo60: [8, 11], stop60: [48, 58], dive: [1.5, 3.5], feel: 'stiff, quick, tracks true' },
  compact: { skidpad: [0.64, 0.76], roll: [4.5, 7.5], zeroTo60: [12, 16], stop60: [50, 60], dive: [2, 4], feel: 'light and slow, nimble' },
  van: { skidpad: [0.52, 0.7], roll: [4, 9], zeroTo60: null, stop60: [50, 63], dive: [0.5, 3.5], feel: 'tall, leans, slow to 60' },
  heavy: { skidpad: [0.45, 0.62], roll: [3.5, 7], zeroTo60: null, stop60: [45, 63], dive: [0.2, 2], feel: 'ponderous, never reaches 60 in a city block' },
};

/**
 * Handling presets (oversight / user: GTA feel on a phone, period character kept). Per-class scales
 * on grip (tyres and brakes) and torque; 'authentic' = the period road-test numbers above,
 * 'arcade' (default) compresses them toward fun: land yacht ~8.5 s 0-60 and ~0.80 g, cab ~8 s
 * and 0.82 g, police ~7 s and 0.90 g, compact ~9 s, trucks in proportion. The float, lean and dive
 * stay: springs, dampers and anti-roll are not scaled.
 *
 *   setHandlingPreset('authentic' | 'arcade')            // whole roster
 *   setClassScale('landYacht', { grip: 1.2, torque: 1.5 })  // gameplay's tuning panel
 *   handlingScale(modelId)                                // what effectivePhysics applies
 * Cars pick up a change on their next step (Vehicle checks handlingVersion()).
 */
export interface HandlingScale { grip: number; torque: number }
export type HandlingPreset = 'authentic' | 'arcade';
export const HANDLING_PRESETS: Record<HandlingPreset, Record<HandlingClass, HandlingScale>> = {
  authentic: { landYacht: { grip: 1, torque: 1 }, fleetSedan: { grip: 1, torque: 1 }, policePackage: { grip: 1, torque: 1 }, compact: { grip: 1, torque: 1 }, van: { grip: 1, torque: 1 }, heavy: { grip: 1, torque: 1 } },
  arcade: {
    landYacht: { grip: 1.18, torque: 1.55 },
    fleetSedan: { grip: 1.17, torque: 1.75 },
    policePackage: { grip: 1.19, torque: 1.82 },
    compact: { grip: 1.15, torque: 1.62 },
    van: { grip: 1.12, torque: 1.6 },
    heavy: { grip: 1.1, torque: 1.5 },
  },
};
let preset: HandlingPreset = 'arcade';
let scales: Record<HandlingClass, HandlingScale> = structuredClone(HANDLING_PRESETS.arcade);
let version = 0;
export function setHandlingPreset(p: HandlingPreset) { preset = p; scales = structuredClone(HANDLING_PRESETS[p]); version++; }
export function handlingPreset() { return preset; }
export function setClassScale(c: HandlingClass, s: Partial<HandlingScale>) { scales[c] = { ...scales[c], ...s }; version++; }
export function classScales(): Readonly<Record<HandlingClass, HandlingScale>> { return scales; }
export function handlingVersion() { return version; }
export function handlingScale(modelId: string): HandlingScale { const c = HANDLING_CLASS[modelId]; return c ? scales[c] : { grip: 1, torque: 1 }; }
