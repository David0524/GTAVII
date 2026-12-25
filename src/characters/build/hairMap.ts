/**
 * Which authored MakeHuman CC0 hair (public/characters/rbh, build/mhHair.ts) draws a hair style, and a lazy loader for
 * them: near NPCs with our generated heads take one at LOD 0-1 once it has loaded (oversight on board 132); until then,
 * and for styles without one, they keep our shells and cards. No three.js here: the build worker imports it.
 */
import type { HairStyle } from '../body/appearance';

/** Which authored hair draws a style (null: keep our procedural hair). */
export function mhHairFor(style: HairStyle, female: boolean, glasses = false): string | null {
  const id = mhHairForStyle(style, female);
  // (both bobs and short03 hang a side-swept fringe over one eye: with spectacles the rim lay on the hair, a grey disc at 4 m,
  // board 135b; long01 and short02 keep the eyes clear)
  return glasses && id && EYE_FRINGE.has(id) ? (female ? 'long01' : 'short02') : id;
}
const EYE_FRINGE = new Set(['bob01', 'bob02', 'short03']);
function mhHairForStyle(style: HairStyle, female: boolean): string | null {
  const ov = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('npcmh') : null; if (ov) return ov; // (test: one authored hair for every near NPC)
  switch (style) {
    // (bob02's fringe hangs over one eye too: the street crowd's bake. The short bob goes to the swept-back set, the longer two loose)
    case 'bob': return female ? 'short01' : 'bob02';
    case 'pageboy': case 'flip': return female ? 'long01' : 'bob02';
    case 'longStraight': case 'centerPart': return 'long01';
    case 'ponytail': return 'ponytail01';
    case 'braid': return 'braid01';
    case 'afroShort': case 'curlyMid': return 'afro01';
    case 'afro': return null; // (afro01 is a close crop: the full 1974 afro keeps our volume shells, board 135)
    case 'setCurls': case 'pressedCurl': case 'updo': return 'short01'; // swept back, ears and brow showing: an adult read (short02's fringe bowl read as a teen: Mi-sook, oversight board 107)
    case 'shag': case 'feathered': return female ? 'long01' : 'short01'; // (bob01's swept fringe covers one eye: not 1974, and on a round face a girl's; short03 read as a girl's bowl, Mi-sook)
    case 'pixie': case 'earLength': return female ? 'short03' : 'short01';
    case 'short': case 'sidePart': case 'slick': case 'combOver': case 'pompadour': return female ? 'short03' : 'short04';
    default: return null;
  }
}
export const MH_HAIR_IDS = ['afro01', 'bob01', 'bob02', 'braid01', 'long01', 'ponytail01', 'short01', 'short02', 'short03', 'short04'];

let loader: ((id: string) => Promise<unknown>) | null = null;
const requested = new Set<string>();
const ready = new Set<string>();
/** the factory's loader (quality tier, renderer for KTX2); ids requested before it is set load once it is */
export function setMhHairLoader(fn: (id: string) => Promise<unknown>) { loader = fn; for (const id of requested) if (!ready.has(id)) void fn(id).then(() => ready.add(id), () => undefined); }
/** start loading an authored hair (once); true when it is loaded */
export function requestMhHair(id: string): boolean {
  if (ready.has(id)) return true;
  if (!requested.has(id)) { requested.add(id); if (loader) void loader(id).then(() => ready.add(id), () => undefined); }
  return false;
}
export function mhHairLoaded(id: string) { return ready.has(id); }
/** load now (test scenes, warm-up): resolves when loaded (false if it failed or no loader is set) */
export async function loadMhHair(id: string): Promise<boolean> {
  if (ready.has(id)) return true;
  if (!loader) return false;
  requested.add(id);
  try { await loader(id); ready.add(id); return true; } catch { return false; }
}
/** the loaded ids (sent to the build worker with a near build) */
export function mhHairsLoaded(): string[] { return [...ready]; }
/** ?oldnpchair: near NPCs keep our shells and cards */
export const NPC_MH_HAIR = !(typeof location !== 'undefined' && location.search.includes('oldnpchair'));
