/**
 * Crowd renderer for the sim's pedestrian list (AgentView / sim PedView).
 *
 *   near ring  (≤ nearR)  full Characters (LOD1, ≤ 2 draws each), built in a worker, foot IK
 *   mid        (≤ midR)   template LOD2 (~4k tris), GPU-skinned instances from a baked atlas
 *   far        (≤ farR)   template LOD3 (~1.8k tris)
 *   beyond               culled (impostors: see docs/CHARACTERS_PROGRESS.md, known issues)
 *
 * Templates are generated people (body + face + outfit) baked once; every agent gets its own
 * colour variation (hue/value per garment slot, skin tone shift) from its stable variant seed, so
 * the same face + outfit + colour combination never appears twice. Walk cycles are played at
 * speed / bakedSpeed of the nearest baked stride, so feet don't slide at crowd speeds.
 */
import { reactsOnce } from '../anim/Animator';
import { roomLitCrowd } from '../render/roomPeople';
import * as THREE from 'three/webgpu';
import type { BodyModel } from '../body/BodyModel';
import type { AnimLibrary } from '../anim/AnimLibrary';
import { generateOutfit, type Outfit } from '../wardrobe/outfit';
import type { Assembled } from '../build/assemble';
import { crowdJoint } from '../rig';
import { packVertexBuffers } from '../render/meshes';
import { CROWD_INDEX, NB, CROWD_SET, packFrames, type BakeClip } from './bake';
import { rects, sendRows } from './atlasRows';
import { computeTemplate, templateKit, type TemplateSpec, type TemplateResult } from './templateBuild';
import { apart, dyesOf, lendDye, loud as loudOfColour, loudOf, linOf, packGain, wearDye, type Dye, type RGB } from '../wardrobe/dye';
import { crowdMaterial, ATLAS_ROWS, BONE_TEXELS, CROWD_PALETTE, FAR_CLOTH, PALETTE_ACCENTS } from './crowdMaterial';
import { occupantClass, OCCUPANT_CLASS_ROLE } from '../wardrobe/outfit';
/** the time a frame gives to new near bodies: 3 ms, on a slow machine a fifteenth of its frame, or with three frames a second ten people would wait minutes for theirs */
export const raiseMs = (frame: number) => Math.max(3, Math.min(200, frame / 15));
/** A palette index from a hash in [0,1): accents (the last PALETTE_ACCENTS) 5% in all, the rest even; not `avoid`. */
export function paletteIndex(u: number, avoid = -1): number {
  const n = CROWD_PALETTE.length, base = n - PALETTE_ACCENTS;
  let k = u < 0.05 ? base + Math.floor((u / 0.05) * PALETTE_ACCENTS) : Math.floor(((u - 0.05) / 0.95) * base);
  if (k === avoid) k = (k + 5) % base;
  return Math.min(n - 1, k);
}
const CLOTH_COLOURS = [...CROWD_PALETTE, ...FAR_CLOTH].map((h) => linOf(h)), Y = (c: RGB) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** the next palette entry that is no skin colour on this skin (outfit.ts dressed: such cloth is none from afar), and none on anybody's when the garment above it is */
export function offSkin(i: number, skin: RGB, far: number, above = -1): number {
  const anyones = above >= 0 && likeSkin(above);
  for (let n = 0; n < CROWD_PALETTE.length; n++) { const k = (i + n) % CROWD_PALETTE.length; if (k !== above && apart(linOf(CROWD_PALETTE[k]), skin) >= far && !(anyones && likeSkin(k)) && (!n || !STRONG[k])) return k; } return i;
}
const SKINS = ['#e0bfa8', '#c69b80', '#a87c60', '#876042', '#634738'].map(linOf), LIKE_SKIN = CROWD_PALETTE.map((h) => SKINS.some((t) => apart(linOf(h), t) < 18));
/** nobody is moved onto a strong colour: after a tan comes an oxblood, and one in nine wore red (oversight, 31 Dec) */
const STRONG = CROWD_PALETTE.map((h, k) => k >= CROWD_PALETTE.length - PALETTE_ACCENTS || loudOfColour(linOf(h)) === 'red');
export const likeSkin = (k: number) => LIKE_SKIN[k];
/** a known person's cloth in the far ring, which has only the palette: the entry nearest in colour, and how much lighter or darker */
export function farCloth(c: RGB): [number, number] {
  let best = 0, bv = 1, bd = Infinity;
  CLOTH_COLOURS.forEach((p, k) => { const v = Math.min(1.8, Math.max(0.35, Y(c) / Y(p))), d = apart(c, p.map((q) => q * v) as RGB) + 4 * Math.abs(Math.log(v)); if (d < bd) { bd = d; best = k; bv = v; } });
  return [best, bv];
}
import { cutFor } from '../face/cuts';
import { pedSheet } from '../hair';
import { SHELL_STYLES, headLive, stitched, tintFor, type HeadLibrary, type HeadAsset } from '../heads/rocketbox';
import { generateAppearance, type Appearance } from '../body/appearance';
import type { HandPropKind } from '../weaponRig';
import { Character, type GroundFn } from '../Character';
import { hash2 } from '../util/rng';
import { MeshoptSimplifier } from 'meshoptimizer';
import { mergeHair } from './lodPrep';
import { grownSeed } from './behind';
import { CLOTHS, SHAPES, umbrellaMesh } from './umbrella';
import { tableware, WARE } from './tableware';
import { JOINT_INDEX as JI } from '../rig';
import { BakedPool, CROWD_BAKE, JOBS_MAX, onSkirtBones, type BakedMesh, type PictureLoader } from './bakedPool';
import { CrowdBatch, peopleTexture, EMPTY_HANDS } from './crowdBatch';
import { pickNear, TurnGate, DWELL_MS, type NearCand } from './nearPick';
// the far LOD's decimation (meshoptimizer, MIT): ready a moment after load; templates finished before that keep LOD3
let simplifierReady = false;
void MeshoptSimplifier.ready.then(() => { simplifierReady = true; }).catch(() => {});
/** far-ring triangle budget per person (sim's profile: LOD3's ~1.8k tris at 9-30 px tall were mostly sub-pixel). ?fartris= */
const MID_ALL = typeof location !== 'undefined' && location.search.includes('midall');
const FAR_ALL = typeof location !== 'undefined' && location.search.includes('farall');
const FAR_GENERAL = typeof location !== 'undefined' && location.search.includes('fargen=') ? +new URLSearchParams(location.search).get('fargen')! : 2;
const MID_GENERAL = typeof location !== 'undefined' && location.search.includes('midgen=') ? +new URLSearchParams(location.search).get('midgen')! : 6;
/** mid-ring budget per person (13-50 m: 30-110 px tall). ?midtris= (0: the template's LOD2 as built) */
const MID_TRIS = typeof location !== 'undefined' && location.search.includes('midtris=') ? +new URLSearchParams(location.search).get('midtris')! : 3000;
const MID_ERR = typeof location !== 'undefined' && location.search.includes('miderr=') ? +new URLSearchParams(location.search).get('miderr')! : 0.01;
const FAR_TRIS = typeof location !== 'undefined' && location.search.includes('fartris=') ? +new URLSearchParams(location.search).get('fartris')! : 300;
import { shadowWarm } from '../render/shadowWarm';
import { ensureKits, loadGarmentData, readyGarment, readyGarmentData, acquireKit, releaseKit } from '../build/rbGarment';
import { SHADOW_ONLY_LAYER } from '../../render/warmup';
import { mhHairFor, mhHairsLoaded, requestMhHair, NPC_MH_HAIR } from '../build/hairMap';
import { type ArchetypeRegistry } from '../archetypes';
import { personSeed, writtenPerson, KIND } from '../persons';
import { gazeAngle, gazeStep } from './gaze';
import { isLeaning, leanOf, seatLift, tableWay } from '../anim/seated';
import { adultTrade, atDeuce, castStreet, castRoom, facesSoon, fitsAdultPlace, isBar, streetMix, farthest, otherClothes, roomRole, twinsSoon } from './casting';
import { adultSeed, SMOOTH_HEADS, smoothFace, TALL, YOUNG_HEADS } from '../body/adult';
import { knockedDown, onTheirFront, RUN_FALL } from './fall';
import { releaseMesh, releaseObject } from '../render/release';

export interface AgentView {
  id: number; archetype: string; variant: number; x: number; y: number; z: number; yaw: number; speed: number; state: string;
  /** sim PedView.carry: what the ped holds ('frank', 'pretzel', 'coffee', 'newspaper', ...); '' or undefined = nothing */
  carry?: string;
  /** sim occupancy (OccView.pose): 'lie' on a bed, 'sit', 'stand', ... (street peds: undefined) */
  pose?: string; /** pose 'sit': the seat's top above y (m) */ seat?: number; /** as built, world heights: it goes before `seat` and y */ sitting?: { top: number; floor: number; table?: number; /** room for a plate and for a cup on it: metres ahead, metres to their right */ plate?: [number, number]; cup?: [number, number] };
  /** sim PedView.startled: true for a moment after a bang; an upper-body start over whatever they are doing */
  startled?: boolean;
  /** sim PedView: the spot they look at (NaN: nothing in particular) */
  lookX?: number; lookZ?: number;
  /** sim PedView: an umbrella up */
  umbrella?: boolean;
  /** sim PedView: they still mean to fetch what they dropped (after onBag) */
  dropped?: boolean;
}

const GAZE = new THREE.Vector3(), NO_GEO = new THREE.InstancedBufferGeometry(), FULL_SHADOWS = typeof location !== 'undefined' && location.search.includes('crowdshadow=full'), NEAR_WHOLE = typeof location !== 'undefined' && location.search.includes('nearwhole'), KEEP_OLD = typeof location !== 'undefined' && location.search.includes('crowdkeep=1');

/**
 * Street vendors and their customers (sim: docs/SIM_PROGRESS.md "Street vendors"). One mapping for
 * both draw paths: `crowd` names a baked clip (bake.ts CROWD_SET), `near` an Animator action.
 * Continuous states come from AgentView (state, speed, carry); one-shots come from sim events
 * through CrowdRenderer.trigger(); continuous work the sim doesn't expose as a state (shining
 * while a customer waits) through hold().
 */
const EAT = /frank|hot ?dog|pretzel|knish|chestnut|food|sandwich|slice|pizza|apple|ice ?cream/i, DRINK = /coffee|cup|soda|tea|drink|bottle/i;
export const VENDOR_ONE_SHOTS: Record<string, { crowd: string; seconds: number }> = {
  vendor_serve: { crowd: 'serve', seconds: 3 }, vendor_call: { crowd: 'call', seconds: 2.4 }, vendor_shout: { crowd: 'shout', seconds: 2 },
  right_cart: { crowd: 'right_cart', seconds: 3 }, pay: { crowd: 'idle', seconds: 2 },
  // pedBumped responses: a stagger, or knocked down (then the sim's 'down' / 'getUp' states take over)
  stumble: { crowd: 'stumble', seconds: 1.1 }, fall_down: { crowd: 'fall', seconds: 0.9 },
  // a customer done eating drops the wrapper (trigger(id, 'toss_wrapper') when the carry ends)
  toss_wrapper: { crowd: 'toss', seconds: 1.3 },
};
/** The hand prop a near character holds for an action (and what the sim says it carries). */
export function propFor(action: string, carry?: string | null): HandPropKind | null {
  if (action === 'sweep') return 'broom';
  if (action === 'play_cards' || action === 'deal_cards' || action === 'monte_shuffle') return 'cards';
  if (action === 'exchange_details') return 'notepad';
  if (action === 'shine_shoes') return 'brush';
  if (action === 'toss_wrapper') return 'wrapper';
  if (action === 'eat_walk' || action === 'eat') return carry && /pretzel/i.test(carry) ? 'pretzel' : 'frank';
  if (action === 'sip_walk') return 'cup';
  return null;
}
const HOLD_CROWD: Record<string, string> = { shine_shoes: 'shine', shine_customer: 'shine_customer', monte_shuffle: 'shuffle', deal_cards: 'deal', duck_cart: 'duck', queue: 'queue', watch: 'watch' };
/** bending in to watch is for something low and close (a card game, a hydrant): one in three does it, the others stand and look. Two at a window bent the same way side by side (look critic, 30 Dec) */
const watcher = (a: AgentView) => hash2(a.variant, 0x3a7) % 3 === 0;
export function stateAction(kind: string, a: AgentView): { crowd: string; near: string } | null {
  const s = a.state.toLowerCase(), arch = a.archetype.toLowerCase(), moving = a.speed > 0.15;
  const bump = /^down/.test(s) || /getup|get_up|stumble|angry/.test(s);
  if (kind === 'vendor' && !bump && a.pose !== 'sit') {
    if (/cower|duck|hide/.test(s)) return { crowd: 'duck', near: 'duck_cart' };
    if (moving && /vendor|cart|push|arriv|clos/.test(s + arch) && /cart|vendor|grocer|news|flower/.test(arch)) return { crowd: 'push', near: 'push_cart' };
    if (!moving && /monte_dealer/.test(arch)) return { crowd: 'deal', near: 'deal_cards' };
    if (!moving && /^(vendor|serving)$/.test(s) && /cart_vendor|news_vendor|flower|grocer|npc\.vendor/.test(arch)) return { crowd: 'tend', near: 'vendor' };
  }
  // on a chair or a bench: the person's own way of sitting (the near name is completed from the template: does())
  if (a.pose === 'sit' && !bump && /^(bench|idle|act:sitstoop|vendor|serving)$/.test(s)) { const w = tableWay(a); return w ? { crowd: 'sit_high', near: `seat_${w}` } : { crowd: 'sit', near: 'seat' }; }
  // in bed (occupancy pose 'lie': its state is 'down'): the bed pose, not knocked down on the pavement
  if (a.pose === 'lie' && (/^down/.test(s) || s === 'idle')) return { crowd: 'lie_bed', near: 'lie_bed' };
  // bumps (sim MOVEMENT states): these win over everything else
  if (/^down/.test(s)) return { crowd: 'down', near: 'down' };
  if (/getup|get_up/.test(s)) return { crowd: 'get_up', near: 'get_up' };
  if (/stumble/.test(s)) return { crowd: 'stumble', near: 'stumble' };
  if (/angry/.test(s)) return { crowd: 'argue', near: 'angry' };
  if (/queue/.test(s)) return { crowd: 'queue', near: 'queue' };
  // sim acts (PedView state 'act:<name>'): fender-bender drivers and ambient scenarios
  if (s.startsWith('act:')) {
    const act = s.slice(4);
    const ACT: Record<string, { crowd: string; near: string }> = {
      inspect: { crowd: 'inspect', near: 'inspect' }, argue: { crowd: 'argue', near: 'argue' }, shove: { crowd: 'shove', near: 'shove' },
      stagger: { crowd: 'stumble', near: 'stumble' }, exchangedetails: { crowd: 'details', near: 'exchange_details' },
      sitstoop: { crowd: 'stoop', near: 'sit_stoop' }, playcards: { crowd: 'cards', near: 'play_cards' }, watch: watcher(a) ? { crowd: 'watch', near: 'watch' } : { crowd: 'idle', near: '' },
      sitgrass: { crowd: 'sit_grass', near: 'sit_grass' }, liegrass: { crowd: 'lie_bed', near: 'lie_bed' },
      cooloff: { crowd: 'cooloff', near: 'cooloff' }, slumped: { crowd: 'slumped', near: 'slumped' }, sweep: { crowd: 'sweep', near: 'sweep' },
      pickup: { crowd: 'pick_up', near: 'pick_up' }, smoke: { crowd: 'smoke', near: 'smoke' }, talk: { crowd: 'talk', near: 'talk:neutral' }, // (readPaper: when there is a paper to hold; lean: sim has no distance to the wall)
      // how bystanders take a shot, a gun, a blow, a car, somebody lying there (sim's list of 24 December)
      flinch: { crowd: 'flinch', near: 'flinch' }, hands_up: { crowd: 'hands_up', near: 'hands_up_still' }, cower: { crowd: 'cower', near: 'cower' }, duck: { crowd: 'crouch', near: 'duck' }, hit: { crowd: 'flinch', near: 'hit_head_front' }, hold_face: { crowd: 'hold_face', near: 'hold_face' },
      back_off: { crowd: 'walk_back', near: 'back_off' }, dive: { crowd: 'dive', near: 'dive' }, stare: { crowd: 'idle', near: '' }, point: { crowd: 'point', near: 'point' }, shout: { crowd: 'argue', near: 'shout_at' }, kneel: { crowd: 'kneel', near: 'kneel_by' }, gawk: { crowd: 'gawk', near: 'gawk' }, tell: { crowd: 'talk', near: 'tell' }, listen: { crowd: 'idle', near: 'listen' },
    };
    if (ACT[act]) return ACT[act];
  }
  if (s === 'hail' && !moving) return { crowd: 'hail', near: 'hail_cab' };
  if (a.umbrella && a.speed < 2.4) return { crowd: moving ? 'walk_umb' : 'idle_umb', near: 'umbrella' };
  if (s === 'drunk' && moving) return { crowd: 'walk_drunk', near: '' };
  if (/monte/.test(s) || (/^watch/.test(s) && watcher(a))) return { crowd: 'watch', near: 'watch' };
  if (moving && a.speed < 2.0 && a.carry) {
    if (EAT.test(a.carry)) return { crowd: 'walk_eat', near: 'eat_walk' };
    if (DRINK.test(a.carry)) return { crowd: 'walk_sip', near: 'sip_walk' };
    // a newspaper is drawn by the outfit's prop under the arm; no clip needed
  }
  return null;
}

/** What someone with a bag in the right hand does: nobody smokes or hails with a briefcase before their face (they stand); under an umbrella, eating
 *  or drinking the bag is put away (`tuck`) */
const RIGHT_BAG = new Set(['briefcase', 'shoppingBag', 'paperBag', 'umbrella', 'envelope', 'book', 'lunchPail', 'lunchBag', 'rolledPaper', 'parcel', 'coffee', 'jacketOverArm']);
export const withBag = (crowd: string | undefined, bag: boolean): 'no' | 'tuck' | null => (!bag || !crowd ? null : /^(smoke|hail|gawk|hold_face|point)$/.test(crowd) ? 'no' : /^(walk_umb|idle_umb|walk_eat|walk_sip|sit|sit_high|stoop|sit_grass|lie_bed)$/.test(crowd) ? 'tuck' : null);

interface Template {
  /** the baked mid body (bakedPool.ts), also in lods */ baked?: Template['lods'][number]; /** its shape in the batch (crowdBatch.ts) */ shape?: number; /** the baked body holds something */ holds?: boolean; /** in the right hand: a bag */ bag?: boolean; /** its body in the shadow batch, and how much taller or shorter it is */ shadow?: number; shadowScale?: number;
  archetype?: string;
  index: number; appearance: Appearance; outfit: Outfit; kind: string; /** how they sit (anim/seated.ts SEATS) */ seat: number;
  clips: BakeClip[]; frameBase: number; height: number; /** family|sex: the mid/far stand-in bucket */ bucket: string; /** first frame of each clip (prefix sums) */ clipOff: number[]; /** clip index by name */ clipIdx: Map<string, number>;
  lods: { mesh: THREE.Mesh; geo: THREE.InstancedBufferGeometry; attrs: THREE.InstancedBufferAttribute[]; count: number; tris: number; /** freeOld: its geometry is gone */ freed?: boolean }[];
}
interface AgentState { /** waiting for the cut on their head since */ cutSince?: number; /** plays `look` instead of idle */ looking?: boolean; /** camera distance this frame */ d?: number; /** the last frame it was in view, nearer than a dot */ seen?: number; /** nothing fit to be drawn as yet */ hide?: boolean; /** the frame it was in the near ring */ nearFrame?: number;
  /** nearPick.ts: in view / beside it / behind; built, held a slot, when, since when; this frame's slot, or kept hidden without one */ view?: 0 | 1 | 2; built?: boolean; held?: boolean; heldAt?: number; since?: number; slot?: boolean; keep?: boolean; keepFrame?: number; phase: number; clip: number; tpl: number; lastX: number; lastZ: number; y?: number; vx: number; vz: number; near: Character | null; pending: boolean; headId?: string | null; head?: HeadAsset | null;
  /** the agent's own archetype is a garment worker (draws the hand cart) */
  cartOk?: boolean;
  oneShot?: { action: string; until: number; start: number } | null; hold?: string | null; /** a colour of theirs that shows from afar */ loud?: string; /** their near body put its bag away for the table; and looked at it */ atTable?: boolean; ate?: boolean; nearAction?: string; startled?: boolean; gaze?: number; /** fell forward, running */ prone?: boolean; /** what they held lies on the ground; the sim has been told where; it means them to fetch it */ dropped?: boolean; bagTold?: boolean; fetching?: boolean; picking?: boolean;
  /** the near build's outfit signature (variety rule) */ outfitSig?: string | null;
  /** the LOD its near Character was requested at */ nearLod?: number;
  /** its near build's seed (the variety rule's pick), and a LOD 0 rebuild in flight (promotion at conversation range) */ seed?: number; upgrading?: boolean; /** the archetype its near body was built as */ arch?: string; /** the sim's state last frame */ simState?: string;
  /** near build: request number, when it was asked for, and not before (after a failure) */ req?: number; pendingAt?: number; retryAt?: number;
  /** per-frame caches (sim's crowd profile: setAgents did all of this every frame): the wanted template, the clip for a
   *  (state, speed band, carry, hold, template) key, and the instance colours for the current template */
  /** at an adult place (looked at every 16 frames) */ core?: boolean; want?: number; /** the colour of their clothes (wardrobe/dye.ts): which, packed for the batch, and for whom it was picked */ dyeK?: number; dye?: Dye | null; dyeU?: number; dyeL?: number; dyeFor?: number; /** in a borrowed body: whose, and what makes its clothes theirs (dye.ts lendDye) */ lentBy?: number; lentU?: number; lentL?: number; kOk?: boolean; kState?: string; kBand?: number; kCarry?: string | null; kHold?: string | null; kTpl?: number; colTpl?: number; col?: Float32Array; frame?: number }

// templates: distinct baked people (body, face, outfit, animation set); per-instance tints (iC/iD) vary each further.
// Oversight: 12 templates for 247 peds read as clones. 20 on phones (low), 40 / 60 / 72 on desktop tiers.
const QUALITY = {
  // occLod0: how many interior occupants may build at LOD 0 at once (High/Ultra only: perf, Low's heap is the P0)
  low: { templates: 20, actions: 6, near: 3, spare: 0, nearR: 9, midR: 30, farR: 90, occLod0: 0 },
  medium: { templates: 40, actions: 8, near: 6, spare: 2, nearR: 11, midR: 40, farR: 130, occLod0: 0 },
  high: { templates: 60, actions: 8, near: 10, spare: 5, nearR: 13, midR: 50, farR: 170, occLod0: 6 },
  ultra: { templates: 72, actions: 8, near: 14, spare: 7, nearR: 15, midR: 60, farR: 220, occLod0: 6 },
} as const;

/** Template pools per archetype family (generic uniforms, no insignia). */
const FAMILIES: { kind: string; archetype?: string; share: number }[] = [
  { kind: 'police', archetype: 'beat_cop', share: 0.08 },
  { kind: 'worker', archetype: 'worker_handcart', share: 0.12 },
  { kind: 'vendor', archetype: 'vendor', share: 0.06 },
  { kind: 'general', share: 0.74 },
];
/** The templates someone of a family may wear on the street. Not the indoor staff's (kind 'general' too): a third of the walkers at
 *  Madison Square had a nurse's, a teller's or an usher's body, in random colours, among the pool's people */
export function templatesOf(plan: readonly { kind: string; archetype?: string }[], family: string): number[] {
  return plan.map((p, i) => (p.kind === family && !p.archetype?.includes('occupant.') ? i : -1)).filter((i) => i >= 0);
}
const FAM_KINDS = new Set(FAMILIES.map((f) => f.kind)).size;
/** ?oldoccorder: occupant class templates wait their turn at the end of the queue (before the demand bump) */
/** ?dye=0: nobody's clothes change colour; ?oldfar: the far ring's colours by chance (comparison) */
const DYES = !(typeof location !== 'undefined' && location.search.includes('dye=0')), OLD_FAR = typeof location !== 'undefined' && location.search.includes('oldfar');
const OLD_OCC_ORDER = typeof location !== 'undefined' && location.search.includes('oldoccorder');
/** interior occupants within this distance of the camera build at LOD 0 (?occlod0r= m), at most the quality's occLod0 at once (?occlod0max= overrides, 0 = off) */
const qn = (k: string, d: number) => { const v = typeof location !== 'undefined' ? new URLSearchParams(location.search).get(k) : null; return v !== null ? +v : d; };
const OCC_LOD0_R = qn('occlod0r', 8), OCC_LOD0_MAX = qn('occlod0max', -1);
/** street peds of the near ring come up to LOD 0 within this distance of the camera (?nearlod0r= m, 0 = off), under the same
 *  cap as the occupants: LOD 1's coarse face read as flat facets at conversation range (oversight on board 125) */
const NEAR_LOD0_R = qn('nearlod0r', 4);
/** ?nearbydist: full-detail bodies by distance alone, as before nearPick.ts; ?nearspare= bodies kept hidden beyond the tier's count */
const NEAR_BY_DIST = typeof location !== 'undefined' && location.search.includes('nearbydist'), NEAR_SPARE = qn('nearspare', -1);
/** Baked people beyond the tier's templates (?crowdpeople= the whole number): they bring their walks and their baked body, no template
 *  body is ever built for them, and they join when both are in */
/** people fetched before the player takes over (about 0.13 MB each); the rest follow, nearest first */
const BEFORE_PLAY = 24;
const MORE_PEOPLE = { low: 0, medium: 44, high: 76, ultra: 114 } as const, // 74, 120 and 167 in all (oversight: nobody twice within 25 m, 2026-12-25)
   PEOPLE = qn('crowdpeople', 0);
/** columns of ATLAS_ROWS frames for so many bodies: about 710 frames each (their own captured walk, the core clips, a share of the rest) */
export const atlasCols = (bodies: number) => Math.ceil((bodies * 750) / ATLAS_ROWS) + 1;
/** two copies of one baked person are kept this far apart when the pool allows (m) */

const NEAR_TIMEOUT_MS = qn('neartimeout', 20) * 1000, OLD_NEAR_ID = typeof location !== 'undefined' && location.search.includes('oldnearid');
// street vendors first: 'cart_vendor' must not land in the handcart workers (they have no vendor clips)
const FAMILY_JOB: Record<string, string> = { police: 'npc.beat_cop', worker: 'npc.worker_handcart', vendor: 'npc.cart_vendor' };
const familyOf = (arch: string) => (roomRole(arch) ? 'general' : /cop|police|patrol/.test(arch) ? 'police' : /vendor|grocer|flower_seller|news_vendor|shoeshine|peddler|monte_dealer/.test(arch) ? 'vendor' : /handcart|cart|garment|worker|porter|delivery/.test(arch) && !/night_worker|strip_worker/.test(arch) ? 'worker' : 'general'); // (a cab fare's night worker and a strip worker are not garment workers: sim)

export class CrowdRenderer {
  readonly object = new THREE.Group();
  private body: BodyModel; private lib: AnimLibrary;
  private q: (typeof QUALITY)[keyof typeof QUALITY];
  private templates: Template[] = [];
  private toBuild: number[] = [];
  private readonly bumped = new Set<number>();
  private atlas: THREE.DataTexture;
  private atlasData: Uint16Array;
  /** when the template pool completed (ms; setAgents runs far less often than frames in the engine): the atlas's CPU copy is released once a crowd mesh has drawn after its
   *  last change (engine heap snapshot: ~9 MB resident after upload). Nothing reads it on the CPU afterwards; a lost
   *  context can't re-upload it. (texture.onUpdate never fired for this atlas under the WebGL2 backend.) */
  private poolDoneAt = -1;
  /** added to agent yaw: π for the sim's convention (standing figures were drawn facing backwards: sim report) */
  private yawOff = 0;
  /** a crowd mesh has been drawn since the atlas last changed (its upload happens in that draw) */
  private atlasDrawn = false;
  /** a real template mesh has drawn: the warm stand-ins go then (not at the first template's arrival: perf) */
  private realDrawn = false;
  private atlasFrames = 0;
  private material: THREE.MeshStandardNodeMaterial;
  private materialFar: THREE.MeshStandardNodeMaterial;
  private agents = new Map<number, AgentState>();
  private camera: THREE.Camera | null = null;
  private lastT = performance.now();
  private worker: Worker | null = null;
  private workerReady = false;
  private animsReady = false;
  private workerFailed = false;
  private tplInFlight = 0;
  private warmMeshes: THREE.Mesh[] = [];
  private tplSent = new Map<number, number>();
  private nearPool = new Map<number, Character>();
  private heads: HeadLibrary | null = null;
  private getGround: () => GroundFn | null;
  private max: number;
  private carts: THREE.InstancedMesh;
  /** Measurements for the stress test (ms, counts). */
  /** Tell the renderer which camera drives LOD and culling (call each frame, e.g. on camera cuts). Without it,
   *  the camera that last drew the crowd's own meshes is used (a frame late, and none until something draws). */
  setCamera(cam: THREE.Camera) { this.camera = cam; this.cameraSet = true; }
  private cameraSet = false;
  /** Pending near-ring builds (tests wait for 0). */
  /**
   * Template bake readiness, for the engine's scene reveal (castReady): 'street' once every family has a template (every
   * ped then draws as its own kind of person; before the first template arrives the crowd draws nothing: sim's empty
   * W 22nd frame), 'pool' once the whole plan is baked. Templates don't depend on where the player is, so a teleport
   * needs no new bake; only the near ring's full Characters build (pendingBuilds).
   */
  readiness() {
    const fams = new Set<string>(); for (const t of this.templates) if (t) fams.add(t.kind);
    const planned = this.plan.length, have = this.stats.templatesReady;
    return { templates: have, planned, families: fams.size, familiesPlanned: FAM_KINDS, street: fams.size >= FAM_KINDS, pool: have >= planned, nearPending: this.pendingBuilds };
  }
  /** Resolves when readiness()[level] is true (polled on template arrival; resolves at once if already so). */
  whenReady(level: 'street' | 'pool' = 'street'): Promise<void> {
    if (this.readiness()[level]) return Promise.resolve();
    return new Promise((res) => this.readyWaiters.push({ level, res }));
  }
  private readyWaiters: { level: 'street' | 'pool'; res: () => void }[] = [];
  private flushReady() { if (!this.readyWaiters.length) return; const r = this.readiness(); this.readyWaiters = this.readyWaiters.filter((w) => (r[w.level] ? (w.res(), false) : true)); }
  /** has everyone who should be a full body right now got theirs? For pictures: hold the street still, then wait for ten frames of yes (tools/look/holdStill.ts) */
  get nearDone(): boolean { for (const st of this.agents.values()) if (st.pending || st.upgrading || (st.slot && !st.near)) return false; return true; }
  get pendingBuilds() { let n = 0; for (const st of this.agents.values()) if (st.pending) n++; return n; }
  /** the engine's FrameProfile.mark (x15 crowd probe): setAgents charges 'crowd:plan' (per-agent distances and rings),
   *  'crowd:agents' (near/mid/far per agent, near-ring Character updates included: their share is stats.nearMs) and
   *  'crowd:upload' (instance buffers). Mark the frame's previous section just before setAgents. */
  profMark: ((name: string) => void) | null = null;
  readonly stats = { /** answers of the build worker to an earlier question */ nearStale: 0, /** the walk table: times all of it went to the card, rows sent alone */ atlasWhole: 0, atlasRows: 0, /** the longest a near body kept one frame (ms) */ nearSliceMaxMs: 0, /** twins parted (partTwins) */ parted: 0, finishMaxMs: 0, poolJoinMaxMs: 0, shadowShapes: 0, shadowTris: 0, nearLod0: 0, atlasWait: '', overflow: 0, atlasReleased: false, p1Ms: 0, p2Ms: 0, p3Ms: 0, nearMs: 0, midTris: 0, farTris: 0, simplified: 0, instDraws: 0, nearDraws: 0, nearTris: 0, shadowDraws: 0, kitTemplates: 0, cpuMs: 0, near: 0, mid: 0, far: 0, culled: 0, draws: 0, tris: 0, templatesReady: 0, templateMs: 0, atlasFrames: 0, templateGeoKB: 0, bakedReady: 0, batchShapes: 0, nearBuilds: 0, nearAsked: 0, nearShown: 0, nearKept: 0, nearFailed: 0, nearRetries: 0, nearUpgrades: 0, headRebuilds: 0, nearHeads: {} as Record<string, number> };

  constructor(body: BodyModel, lib: AnimLibrary, opts: { max: number; quality: keyof typeof QUALITY; ground: () => GroundFn | null; baseUrl?: string; archetypes?: ArchetypeRegistry; bodyUrl?: string; nearLod?: number; heads?: HeadLibrary | null; /** modelled garment kits for templates (geometry preloaded by the factory) */ kits?: boolean; /** three's KTX2 loader, for the baked pool's pictures */ pictures?: Promise<PictureLoader | null>; /** agent yaw in the sim's convention, forward = (-sin, -cos) (PedView/OccupantView); ours is (sin, cos) */ simYaw?: boolean }) {
    this.kitBase = (opts.baseUrl ?? import.meta.env.BASE_URL) + 'characters/rbg/'; this.kits = !!opts.kits; this.yawOff = opts.simYaw ? Math.PI : 0;
    this.object.name = 'crowd'; this.object.userData.crowdStats = this.stats; this.object.userData.crowd = this; /* tools/crowd/probe.ts */ this.object.userData.crowdReady = () => this.readiness(); this.object.userData.crowdWhenReady = (l?: 'street' | 'pool') => this.whenReady(l); // read by tools/characters/game_shot.ts
    this.heads = opts.heads ?? null;
    this.nearLod = opts.nearLod ?? 1;
    this.registry = opts.archetypes ?? null;
    this.body = body; this.lib = lib; this.max = opts.max; this.getGround = opts.ground;
    this.q = QUALITY[opts.quality];
    // the walk table, sized to the tier's bodies: 23 bones x 2 texels x 8 B a frame. High, 120 people on the street: 54 MB
    const occN = Object.keys(OCCUPANT_CLASS_ROLE).length * (opts.quality === 'low' ? 1 : 2);
    const base = Math.round(this.q.templates * FAMILIES[3].share), pool = CROWD_BAKE && opts.quality !== 'low' && typeof Worker !== 'undefined', more = !pool ? 0 : PEOPLE ? Math.max(0, PEOPLE - base) : MORE_PEOPLE[opts.quality];
    this.poolWant = base + more;
    const cols = atlasCols(this.q.templates + occN + (pool ? more + JOBS_MAX : 0));
    this.atlasData = new Uint16Array(cols * NB * BONE_TEXELS * ATLAS_ROWS * 4);
    this.atlas = new THREE.DataTexture(this.atlasData, cols * NB * BONE_TEXELS, ATLAS_ROWS, THREE.RGBAFormat, THREE.HalfFloatType);
    this.atlas.minFilter = this.atlas.magFilter = THREE.NearestFilter;
    this.material = roomLitCrowd(crowdMaterial(this.atlas));
    this.materialFar = roomLitCrowd(crowdMaterial(this.atlas, { far: !(typeof location !== 'undefined' && location.search.includes('farblend')) }));
    // warm-up stand-ins: one degenerate triangle per crowd material, with a template's exact vertex layout, so the engine's
    // warm pass (src/render/warmup.ts) links both programs (and the mid one's shadow variant) at title. Before, they linked at the
    // crowd's first draw: 2 x 1.7 s main-thread stalls in perf's High intro trace. Removed when the first template lands
    for (const far of [false, true]) {
      const geo = new THREE.InstancedBufferGeometry(), v = (n: number) => new THREE.BufferAttribute(new Float32Array(3 * n), n);
      for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2], ['uv1', 3], ['cA', 3], ['cB', 3], ['m0', 4], ['m1', 4], ['slot', 1], ['cj', 4], ['cw', 4]] as [string, number][]) geo.setAttribute(name, v(n));
      geo.setIndex(new THREE.BufferAttribute(Uint16Array.from([0, 1, 2]), 1));
      packVertexBuffers(geo);
      for (const n of ['iA', 'iB', 'iC', 'iD']) geo.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(4), 4));
      geo.instanceCount = 1;
      const m = new THREE.Mesh(geo, far ? this.materialFar : this.material);
      // the template meshes' exact flags too: they cast and receive shadows (mid and far alike), and receiveShadow is part of
      // the program key: without it the warm pass linked a different program and the real one linked late (perf: 2.6-3.7 s
      // crowd/Mesh links on High and Ultra after the arrival pass)
      m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.name = far ? 'crowdWarmFar' : 'crowdWarm';
      this.warmMeshes.push(m); this.object.add(m);
    }
    // template plan: families by share, varied sex/age, adults only
    let n = 0;
    // (with baked people for the street jobs, two generated bodies a job do: for the far ring, and until the baked ones are in)
    const count = (f: (typeof FAMILIES)[number]) => Math.min(pool && f.kind !== 'general' ? 2 : 99, Math.max(1, Math.round(this.q.templates * f.share)));
    const byFam: number[][] = FAMILIES.map((f) => Array.from({ length: count(f) }, () => n++));
    // build order round-robin by share (general first): templates arrive from the worker over seconds, and every ped
    // borrows a ready one meanwhile — built family by family, the opening street was all police
    const order: number[] = [];
    for (let k = 0; order.length < n; k++) for (const ids of [...byFam].sort((a, b) => b.length - a.length)) { const per = Math.max(1, Math.round(ids.length / Math.min(...byFam.map((x) => x.length)))); for (let r = 0; r < per; r++) { const id = ids[k * per + r]; if (id !== undefined) order.push(id); } }
    // each family's first template leads, so readiness 'street' (every family drawable) comes after ~4 bakes, not ~12
    const firsts = byFam.map((ids) => ids[0]).filter((x) => x !== undefined);
    this.toBuild.push(...firsts, ...order.filter((i) => !firsts.includes(i)));
    this.plan = [];
    for (const f of FAMILIES) for (let i = 0; i < count(f); i++) this.plan.push(f);
    // interior occupants (sim occupancy, npc.occupant.<role>): their work dress per class (nurses' whites, tellers' office
    // dress, ushers' jackets...), planned up front (the atlas's CPU copy goes once the pool is complete) and built last
    for (const [, role] of Object.entries(OCCUPANT_CLASS_ROLE)) for (let k = 0; k < (opts.quality === 'low' ? 1 : 2); k++) { this.toBuild.push(this.plan.length); this.plan.push({ kind: 'general', archetype: `npc.occupant.${role}` }); }
    // hand carts for garment workers (one instanced draw)
    this.carts = new THREE.InstancedMesh(cartGeometry(), new THREE.MeshStandardNodeMaterial({ color: 0x5a4a3a, roughness: 0.8 }), Math.max(8, Math.ceil(opts.max * 0.15)));
    this.carts.count = 0; this.carts.frustumCulled = false;
    this.object.add(this.carts);
    // camera: the engine calls setCamera(cam) each frame. Fallback when it doesn't: the crowd's own
    // template meshes report the camera that draws them (onBeforeRender below). There is no drawn
    // hook object: a 1 mm quad with its own material forced a synchronous pipeline build at the
    // first crowd draw (engine load trace: 0.55 s JS + 2.8 s blocking GetProgramiv).
    try {
      this.worker = new Worker(new URL('./buildWorker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e) => this.onWorker(e.data);
      if (this.kits) {
        // the worker fetches a kit's shape itself when the first person who wears it is built; until then that person stays at mid detail
        this.worker.postMessage({ type: 'kits', base: (opts.baseUrl ?? import.meta.env.BASE_URL) + 'characters/rbg/' });
      }
      this.worker.postMessage({ type: 'init', url: opts.bodyUrl ?? (opts.baseUrl ?? import.meta.env.BASE_URL) + 'characters/body.bin', strands: false, cards: opts.quality !== 'low' || (typeof location !== 'undefined' && location.search.includes('lowcards')) });
      if (CROWD_BAKE && opts.quality !== 'low') void this.loadPool((opts.baseUrl ?? import.meta.env.BASE_URL) + 'characters/crowd/', opts.pictures ?? Promise.resolve(null));
      // the template bakes need the animation library in the worker too
      this.worker.postMessage({ type: 'anims', url: (opts.baseUrl ?? import.meta.env.BASE_URL) + 'characters/anims.bin' });
    } catch { this.worker = null; }
  }
  private plan: { kind: string; archetype?: string; bare?: boolean }[];
  /** bare people whose walks are in, until their baked body joins */
  private waiting = new Map<number, Template>();
  /** how many general people the pool may bring: one per general template and the ones beyond (MORE_PEOPLE) */
  private poolWant = 0;
  private registry: ArchetypeRegistry | null;
  private nearLod: number;
  private kits = false;
  /** without a worker: where the kits lie, those on their way, and those that would not load */
  private kitBase = ''; private kitWait = new Set<string>(); private kitGone = new Set<string>();
  /** near people's draped clothes as meshes of their own, with maps (?flatkits: merged into the body, shape only) */
  private cloth = !(typeof location !== 'undefined' && location.search.includes('flatkits'));

  private planArch: (string | undefined)[] = [];
  private planCache = new Map<string, number[]>();
  private looks: ReturnType<CrowdRenderer['personOf']>[] | null = null;
  /** Template index for an agent over the full plan: its archetype's templates, else its family's, else general. */
  /** bars seen so far, by squares of 25 m: whoever is at the bar shows where one is, and it stays one */
  private bars = new Set<string>();
  private noteBars(list: readonly AgentView[]) { for (const a of list) if (isBar(a.archetype)) (this.bars ??= new Set()).add(`${Math.floor(a.x / 25)},${Math.floor(a.z / 25)}`); }
  /** by the movie houses, on Eighth Avenue, round a bar, or in the trade (casting.ts): nobody short, nobody with a smooth face */
  private adultPlace(a: AgentView, /** cast this far out already: who walks in belongs there */ more = 60): boolean {
    if (adultTrade(a.archetype) || atDeuce(a.x, a.z, more)) return true; if (!this.bars?.size) return false;
    const i = Math.floor(a.x / 25), k = Math.floor(a.z / 25); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) if (this.bars.has(`${i + u},${k + v}`)) return true; return false;
  }
  private tallCache = new Map<number, boolean>();
  private templateTall(i: number) { let t = this.tallCache.get(i); if (t === undefined) { const s = this.templateSpec(i).seed; const b = generateAppearance(s); this.tallCache.set(i, (t = b.stature >= TALL && !smoothFace({ sex: b.sex, age: b.age, headId: null }))); } return t; } // (a template has our own face)
  /** may this body stand at an adult place? */
  private fitsPlace(i: number): boolean { const p = this.personOf(i); return p ? fitsAdultPlace(p) : this.templateTall(i); }
  private wantedTemplate(a: AgentView): number {
    let ids = this.planCache.get(a.archetype);
    if (!ids && a.archetype.includes('occupant.')) {
      // occupants: the templates of their role's class (a triage nurse wears a nurse's template)
      const cls = occupantClass(a.archetype);
      if (cls) { for (let i = 0; i < this.plan.length; i++) this.planArch[i] ??= this.templateSpec(i).arch; const byC = this.plan.map((_, i) => i).filter((i) => (this.planArch[i] ?? '').includes('occupant.') && occupantClass(this.planArch[i]!) === cls); if (byC.length) { ids = byC; this.planCache.set(a.archetype, ids); } }
    }
    if (!ids) {
      for (let i = 0; i < this.plan.length; i++) this.planArch[i] ??= this.templateSpec(i).arch;
      const byA = this.plan.map((_, i) => i).filter((i) => this.planArch[i] === a.archetype || this.planArch[i] === `npc.${a.archetype}`);
      const fam = familyOf(a.archetype);
      // baked people with this very job; else those with the family's usual one (a mounted officer looks like a beat cop, not a template)
      const jobs = (job?: string) => (job ? this.plan.map((_, i) => i).filter((i) => this.personOf(i)?.job === job) : []), own = jobs(a.archetype.startsWith('npc.') ? a.archetype : `npc.${a.archetype}`), usual = own.length ? own : jobs(FAMILY_JOB[fam]);
      // (nobody in a job's clothes plays anyone else)
      const plain = (l: number[]) => l.filter((i) => !this.personOf(i)?.job);
      // with the baked people everybody walking by may be any of them: held to those photographed as 'a shopper' half the street was the same thirty
      const street = this.pool && fam === 'general' && !roomRole(a.archetype) ? plain(templatesOf(this.plan, 'general')).filter((i) => this.poolIdx.has(i)) : [];
      ids = usual.length ? usual : street.length ? street : byA.length ? byA : plain(templatesOf(this.plan, fam));
      if (!ids.length) ids = plain(templatesOf(this.plan, 'general'));
      this.planCache.set(a.archetype, ids);
    }
    // people in a room fit what they do there (casting.ts); the classes in uniform have their own bodies above
    const role = this.pool && roomRole(a.archetype); if (role && !occupantClass(a.archetype) && !this.personOf(ids[0])?.job) { const l = castRoom(role, a.variant, this.looks ??= this.plan.map((_, i) => this.personOf(i))); if (l.length) ids = l; }
    let wide: number[] | undefined; if (!role && this.pool && /^(npc\.)?(commuter|gc_commuter|shopper|loiterer)$/.test(a.archetype)) { wide = ids; ids = castStreet(ids, a.variant, this.looks ??= this.plan.map((_, i) => this.personOf(i)), streetMix(a.x, a.z, this.hour)); }
    if (this.adultPlace(a)) { const fit = (l: number[]) => l.filter((i) => { return this.fitsPlace(i); }), l = fit(ids), w = wide && fit(wide); if (l.length) ids = l; else if (w?.length) ids = w; else { const any = fit(this.plan.map((_, i) => i).filter((i) => !this.personOf(i)?.job && this.plan[i].kind === 'general')); if (any.length) ids = any; } wide = w; }
    const k0 = hash2(a.variant, 0x51) % ids.length;
    return this.pool && ids.some((i) => this.poolIdx.has(i)) ? this.farthestCopy(a, ids, k0, wide) : ids[k0];
  }

  /** the baked people (?crowdbake=0: none), one per general template; null until pool.json is in */
  private pool: BakedPool | null = null;
  private poolWait = false;
  private poolIdx = new Map<number, number>();
  private materialBaked: THREE.MeshStandardNodeMaterial | null = null;
  /** open umbrellas in the batch, by cloth; where each template's fist is in each frame of its umbrella clips; the atlas's one frame at rest */
  private umbrellas: number[] = []; private grips = new Map<number, { f0: number; xyz: Float32Array }>(); private restFrame = -1;
  private umbrellaAt(id: number, x: number, y: number, z: number) { const s = this.umbrellas; if (s.length) this.batch!.push(s[hash2(id, 0x0b) % s.length], x, y, z, (hash2(id, 7) % 628) / 100, this.restFrame, this.restFrame, 0, 1); }
  /** plates, cups and glasses in the batch (tableware.ts WARE), set down before whoever eats or drinks at a table */
  private ware: number[] = [];
  private serve(a: AgentView) {
    if (!this.ware.length || a.sitting?.table === undefined || a.pose !== 'sit') return; const w = a.yaw + this.yawOff, s = Math.sin(w), k = Math.cos(w);
    for (const [ware, ahead, right] of tableware(a.archetype, hash2(a.id, 0x7a), a.sitting)) this.batch!.push(this.ware[ware], a.x + s * ahead - k * right, a.sitting.table, a.z + k * ahead + s * right, w + (hash2(a.id, 0x31 + ware) % 100) / 100, this.restFrame, this.restFrame, 0, 1);
  }
  private does(T: Template, a: AgentView) { const r = a.id === this.pusher && a.speed > 0.15 && !/^down|get_?up|stumble/i.test(a.state) ? { crowd: 'push', near: 'push_rack' } : stateAction(T.kind, a); return r && (withBag(r.crowd, !!T.bag) === 'no' || (r.crowd === 'sit_grass' && T.outfit.bottom.kind === 'skirt')) ? null : r?.near === 'seat' ? { crowd: r.crowd, near: `seat_${T.seat}` } : r?.crowd === 'sit_high' ? { crowd: r.crowd, near: `seat_${+r.near.slice(5) + 2 * leanOf(T.appearance.seed)}` } : r; }
  private umbrellaOf(a: AgentView, T: Template, f0: number, f1: number, t: number) {
    const g = this.grips.get(T.index); if (!g) return; const at = (f: number, c: number) => g.xyz[(T.frameBase + f - g.f0) * 3 + c], m = (c: number) => at(f0, c) + (at(f1, c) - at(f0, c)) * t, w = a.yaw + this.yawOff, s = Math.sin(w), k = Math.cos(w), x = m(0), z = m(2);
    this.umbrellaAt(a.id, a.x + x * k + z * s, a.y + m(1), a.z + z * k - x * s);
  }
  /** draw the baked mid bodies (off: the old ones, same people and places: boards) */
  bakedOn = true;
  /** holds every walk cycle where it is (boards: the same frame twice) */
  frozen = false;
  /** the baked ring as one object; ?crowdbatch=0: one instanced draw per body (both exist with ?crowdbatch=both, for boards) */
  private batch: CrowdBatch | null = null;
  batchOn = !(typeof location !== 'undefined' && location.search.includes('crowdbatch=0'));
  private personOf(i: number): BakedPool['people'][0] | null { const k = this.poolIdx.get(i); return k === undefined ? null : this.pool!.people[k]; }
  private async loadPool(base: string, pictures: Promise<PictureLoader | null>) {
    this.poolWait = true;
    try {
      const loader = await pictures; if (!loader) throw new Error('no compressed textures here');
      const gen = this.plan.map((p, i) => (p.kind === 'general' && !p.archetype ? i : -1)).filter((i) => i >= 0), pool = await new BakedPool(base, loader).list(this.poolWant);
      // people beyond the general templates, and those with a job: a slot of their own each, no template body (nothing is built before poolWait goes)
      const spare = gen.length - pool.people.filter((p) => !p.job).length; if (spare > 0) gen.length -= spare;
      pool.people.forEach((p, k) => { if (k < gen.length && !p.job) return; gen[k] = this.plan.length; this.toBuild.push(this.plan.length); this.plan.push({ kind: p.job ? familyOf(p.job) : 'general', archetype: p.job, bare: true }); });
      pool.people.forEach((_, k) => { this.poolIdx.set(gen[k], k); this.poolTpl[k] = gen[k]; }); this.pool = pool;
      this.planArch = []; this.planCache.clear(); this.looks = null;
      for (const st of this.agents.values()) st.want = undefined; // (who stands for whom is decided over the people who are there now)
      this.poolWait = false; // (the templates only need to know who they are)
      await pool.open(); this.poolHave.push(pool.next()!); this.materialBaked = roomLitCrowd(crowdMaterial(this.atlas, { baked: pool.texture! }));
      if (this.batchOn) { const people = peopleTexture(this.max), sum = (f: 'verts' | 'tris') => pool.people.reduce((t, p) => t + p[f], 0); const U = [...SHAPES.map(umbrellaMesh), ...WARE.map((w) => w())]; this.batch = new CrowdBatch(this.max, 3 + sum('verts') + U.reduce((t, u) => t + u.pos.length / 3, 0), 3 + sum('tris') * 3 + U.reduce((t, u) => t + u.idx.length, 0), crowdMaterial(this.atlas, { baked: pool.texture!, people }), people); this.batch.visible = false; this.batch.drawnBy = (r) => { this.gpu = r; this.atlasDrawn = true; }; this.batch.warm(); const ids = U.map((u) => this.batch!.addShape(u, 0)); this.umbrellas = CLOTHS.map((c) => ids[SHAPES.indexOf(c)]); this.ware = ids.slice(SHAPES.length); this.restFrame = this.atlasFrames++; { const e = new Float32Array(NB * 12); for (let j = 0; j < NB; j++) e[j * 12] = e[j * 12 + 5] = e[j * 12 + 10] = 1; this.writeAtlas(packFrames(e, 1, false), this.restFrame, 1); } this.object.add(this.batch); shadowWarm(this.batch); }
      // everyone's shadow comes from a few simple bodies on the engine's shadow-only layer: a sixth of the triangles, six draws a pass
      if (this.batch && pool.shadows.length && !FULL_SHADOWS) {
        const people = peopleTexture(this.max), S = pool.shadows, b = (this.shadowBatch = new CrowdBatch(this.max, 3 + S.reduce((t, s) => t + s.body.verts, 0), 3 + S.reduce((t, s) => t + s.body.tris * 3, 0), crowdMaterial(this.atlas, { people, shadow: true }), people));
        b.name = 'crowdShadows'; b.receiveShadow = false; b.warm(); this.shadowShapes = S.map((s) => b.addShape(s.mesh, 0)); b.visible = false; b.layers.set(SHADOW_ONLY_LAYER); this.object.add(b); shadowWarm(b); this.batch.castShadow = false;
      }
      this.poolOpen = true;
    } catch (e) { console.warn('characters: baked crowd pool', e); }
    this.poolWait = false;
  }
  /** false: the drawn bodies cast their own shadows (boards) */
  shadowOn = true;
  private shadowBatch: CrowdBatch | null = null; private shadowShapes: number[] = [];
  private poolOpen = false;
  private poolTpl: number[] = [];
  private poolHave: number[] = [];
  private skirts = new Map<number, TemplateResult['skirt']>();
  /** the hour of the day (0..24), told by the game each frame */ hour = 12;
  private inPlay = !(typeof location !== 'undefined' && location.search.includes('crowdhold')); // (test pages never say it: main.ts holds and lets go)
  /** the player has not taken over yet: only the first BEFORE_PLAY people are fetched until beginPlay() */
  holdForPlay() { this.inPlay = false; }
  beginPlay() { this.inPlay = true; }
  /** of the people still to be fetched, the one whose nearest stand-in is nearest the camera */
  private nearestFirst = (left: readonly number[]): number => {
    const d = new Map<number, number>(); for (const s of this.agents.values()) if (s.want !== undefined) { const k = this.poolIdx.get(s.want); if (k !== undefined) d.set(k, Math.min(d.get(k) ?? Infinity, s.d ?? 1e6)); }
    let best = left[0], bd = Infinity; for (const k of left) { const q = d.get(k) ?? 1e7; if (q < bd) { bd = q; best = k; } } return best;
  };
  /** Once a frame: the pool's people come in after the street can be drawn (readiness 'street'), at most one picture and one mesh
   *  a frame. Someone whose template or picture is still missing is drawn as the template body (same person, same clothes) */
  private joinPool() {
    const pool = this.pool; if (!pool || !this.poolOpen) return;
    if (this.stats.bakedReady >= pool.people.length) { this.freeOld(); return; }
    if (!this.readiness().street) return;
    pool.stream(this.inPlay ? Infinity : BEFORE_PLAY, this.nearestFirst); const t0 = performance.now(), got = pool.next(); if (got !== null) this.poolHave.push(got);
    const n = this.poolHave.findIndex((k) => this.templates[this.poolTpl[k]] ?? this.waiting.get(this.poolTpl[k]));
    if (n >= 0) {
      const k = this.poolHave.splice(n, 1)[0], i = this.poolTpl[k], T = this.templates[i] ?? this.waiting.get(i)!, m = pool.mesh(k), skirt = this.skirts.get(i);
      if (skirt) onSkirtBones(m, skirt); this.skirts.delete(i);
      T.holds = !!m.held?.some((h) => h > 0); if (this.batch) T.shape = this.batch.addShape(m, k);
      { const w = pool.people[k], s = pool.shadows[w.sh ?? -1]; if (s) { T.shadow = this.shadowShapes[w.sh!]; T.shadowScale = (w.H ?? s.body.H) / s.body.H; } }
      if (!this.batch || (typeof location !== 'undefined' && location.search.includes('crowdbatch=both'))) { const l = this.bakedLod(m, k); T.lods.push(l); T.baked = l; this.object.add(l.mesh); shadowWarm(l.mesh); }
      if (this.waiting.delete(i)) { this.templates[i] = T; this.stats.templatesReady = this.templates.filter(Boolean).length; }
      this.stats.bakedReady++;
    }
    if (got !== null || n >= 0) { const ms = performance.now() - t0; this.stats.poolJoinMaxMs = Math.max(this.stats.poolJoinMaxMs, +ms.toFixed(2)); }
  }
  private oldFreed = 0;
  /** Everyone is in: the template bodies nobody is drawn as any more go (one person a frame). Their mid mesh always, their far
   *  mesh unless it is one of the silhouettes the far ring uses. ?crowdkeep=1 keeps them (boards of old against new) */
  private freeOld() {
    if (KEEP_OLD || !this.batch || !this.batchOn || this.oldFreed >= this.poolTpl.length || this.stats.templatesReady < this.plan.length) return;
    const T = this.templates[this.poolTpl[this.oldFreed++]]; if (!T || T.shape === undefined) return;
    const free = (l: Template['lods'][0]) => { if (l.freed) return; releaseMesh(l.mesh); l.mesh.geometry = l.geo = NO_GEO; l.attrs = []; l.count = 0; l.freed = true; };
    free(T.lods[0]); const m = this.midSet.get(T.bucket); if (m) this.midSet.set(T.bucket, m.filter((t) => t !== T));
    const f = this.farSet.get(T.bucket); if (f?.length && !f.includes(T)) free(T.lods[1]);
    if (this.oldFreed === this.poolTpl.length) this.countGeo();
  }
  private countGeo() {
    const seen = new Set<ArrayBufferLike>(); let b = 0;
    for (const T of this.templates) if (T) for (const l of T.lods) { for (const at of Object.values(l.geo.attributes) as any[]) { const arr = at.array ?? at.data?.array; if (arr && !seen.has(arr.buffer)) { seen.add(arr.buffer); b += arr.byteLength; } } if (l.geo.index) b += l.geo.index.array.byteLength; }
    this.stats.templateGeoKB = Math.round(b / 1024);
  }
  private bakedLod(m: BakedMesh, layer: number) {
    const geo = new THREE.InstancedBufferGeometry(), n = m.pos.length / 3;
    for (const [k, a, c] of [['position', m.pos, 3], ['normal', m.nrm, 3], ['uv', m.uv, 2], ['cj', m.ji, 4], ['cw', m.jw, 4], ['cut', m.cut, 1], ['layer', new Float32Array(n).fill(layer), 1]] as [string, Float32Array, number][]) geo.setAttribute(k, new THREE.BufferAttribute(a, c));
    geo.setIndex(new THREE.BufferAttribute(m.idx, 1)); packVertexBuffers(geo);
    const attrs = ['iA', 'iB', 'iC', 'iD'].map((k) => { const at = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); at.setUsage(THREE.DynamicDrawUsage); if (k < 'iC') geo.setAttribute(k, at); return at; });
    geo.instanceCount = 0; const mesh = new THREE.Mesh(geo, this.materialBaked!); mesh.name = 'crowdBaked'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false;
    return { mesh, geo, attrs, count: 0, tris: m.idx.length / 3 };
  }

  /** the pool person, if the archetype could be them: written kinds (persons.ts KIND) say which sex and ages */
  private fits<P extends { sex: number; age: number }>(archetype: string, p: P | null): P | null {
    const k = KIND[archetype.replace(/^npc\./, '')]; return p && (!k || ((k.sex === undefined || (p.sex >= 0.5 ? 1 : 0) === k.sex) && p.age >= k.age[0] && p.age <= k.age[1] && (!k.tall || fitsAdultPlace(p as never)))) ? p : null;
  }
  /** Pool people have one look each: someone new takes the first person (from their own hash on) with no copy within COPY_R,
   *  else the one whose nearest copy is furthest away. Once per agent, when the renderer first sees it. */
  /** A street that fills at once (loading, a jump across town): whoever stands nearest is chosen first, so that the doubles there have to be are far off. In the
   *  order of the list they stood next to each other in front of the camera */
  private casting = new Map<number, { x: number; y: number; z: number; want: number; vx: number; vz: number }>();
  private castNearest(list: readonly AgentView[]) {
    this.casting.clear(); this.noteBars(list); if (!this.pool || !this.poolIdx.size) return; let n = 0; for (const a of list) if (!this.agents.has(a.id)) n++; if (n < 12) return;
    const d = (a: AgentView) => Math.hypot(a.x - this.cp.x, a.z - this.cp.z); for (const a of list.filter((q) => !this.agents.has(q.id)).sort((p, q) => d(p) - d(q))) { const [vx, vz] = this.walkOf(a, undefined); this.casting.set(a.id, { x: a.x, y: a.y, z: a.z, want: this.wantedTemplate(a), vx, vz }); }
  }
  private farthestCopy(a: AgentView, all: number[], k0: number, wide?: number[]): number {
    // a kind with a sex and an age range takes only pool people who fit it (any, if none does: the near ring then builds its own)
    const fit = KIND[a.archetype.replace(/^npc\./, '')] ? all.filter((i) => this.fits(a.archetype, this.personOf(i))) : all, ids = fit.length ? fit : all;
    const others = function* (this: CrowdRenderer) { for (const [id, s] of this.agents) { if (s.want !== undefined && id !== a.id) yield { x: s.lastX, z: s.lastZ, y: s.y ?? a.y, want: s.want, vx: s.vx, vz: s.vz }; } for (const c of this.casting.values()) yield c; }, me = this.agents.get(a.id), v = this.walkOf(a, me);
    return farthest(ids, k0, a.x, a.y, a.z, others.call(this), (i) => this.personOf(i)?.headId, v[0], v[1], wide);
  }
  private dyeCache = new Map<number, Dye[]>();
  /** the colours a pool person's clothes come in, their own first; only for people baked with the mask of their cloth */
  private dyesFor(i: number): Dye[] {
    let l = this.dyeCache.get(i); if (l) return l; const p = this.personOf(i);
    l = p?.cloth && (!p.job || p.job === 'npc.rain_pedestrian') && DYES ? dyesOf(generateOutfit(p.seed ^ 0x5bd1e995, { sex: p.sex, age: p.age, archetype: p.archetype }), p.seed, p.sex < 0.5, generateAppearance(p.seed).skin.tone) : []; this.dyeCache.set(i, l); return l;
  }
  /** what somebody of the pool wears, with the dye on it: for the time they stand in another's body. null: nobody of the pool */
  private clothesOf(st: AgentState): Outfit | null {
    const p = this.personOf(st.want ?? -1); return p && wearDye(generateOutfit(p.seed ^ 0x5bd1e995, { sex: p.sex, age: p.age, archetype: p.archetype }), st.dye);
  }
  /** the dye for the body they are drawn as: their own, or on a borrowed one what gives it their colours */
  private lend(st: AgentState, T: Template) {
    if (st.lentBy === T.index) return; st.lentBy = T.index; st.lentU = st.dyeU; st.lentL = st.dyeL; if (T.index === st.want) return;
    const o = DYES && this.personOf(T.index)?.cloth ? this.clothesOf(st) : null, d = o && lendDye(T.outfit, o, T.appearance?.skin.tone); st.lentU = packGain(d?.upper); st.lentL = packGain(d?.lower);
  }
  /** copies of one person near each other wear different colours */
  private loudCache = new Map<number, string[]>();
  /** the loud colour of each of their clothes: their own first, then the dyes */
  private loudFor(i: number): string[] {
    let l = this.loudCache.get(i); if (l) return l; const p = this.personOf(i)!, o = () => generateOutfit(p.seed ^ 0x5bd1e995, { sex: p.sex, age: p.age, archetype: p.archetype });
    l = [null, ...this.dyesFor(i)].map((d) => loudOf(wearDye(o(), d))); this.loudCache.set(i, l); return l;
  }
  private dress(a: AgentView, st: AgentState) {
    const want = (st.dyeFor = st.want!), l = this.poolIdx.has(want) && !writtenPerson(a.archetype) ? this.dyesFor(want) : []; st.dyeK = 0; st.colTpl = undefined;
    if (l.length) { const copies: { c: number; d: number }[] = []; for (const [id, s] of this.agents) if (id !== a.id && s.dyeFor === want) copies.push({ c: s.dyeK ?? 0, d: Math.hypot(s.lastX - a.x, s.lastZ - a.z) }); st.dyeK = otherClothes(l.length + 1, hash2(a.variant, 0xd7e) % (l.length + 1), copies); }
    // the same loud colour within twenty metres: another of their clothes, a quiet one if there is
    if (this.pool && this.poolIdx.has(want)) {
      const L = this.loudFor(want), near = new Set<string>(); for (const [id, s] of this.agents) if (id !== a.id && s.loud && Math.hypot(s.lastX - a.x, s.lastZ - a.z) < 20) near.add(s.loud);
      if (L[st.dyeK] && near.has(L[st.dyeK])) for (let k = 1; k <= l.length; k++) { const c = (st.dyeK + k) % (l.length + 1); if (!near.has(L[c])) { st.dyeK = c; break; } }
      st.loud = L[st.dyeK] ?? '';
    } else st.loud = '';
    st.lentBy = undefined; st.dye = st.dyeK ? l[st.dyeK - 1] : null; st.dyeU = packGain(st.dye?.upper); st.dyeL = packGain(st.dye?.lower);
  }
  /** where someone is going: measured, or for a newcomer the way they face at their speed */
  private walkOf(a: AgentView, st: AgentState | undefined): [number, number] { if (st) return [st.vx, st.vz]; const f = a.yaw + this.yawOff; return [Math.sin(f) * a.speed, Math.cos(f) * a.speed]; }

  private twinAt = 0;
  /** People walk, so two copies of one person can meet. Whoever of them nobody can see (out of view a few seconds, or down the street where the simple bodies are) is
   *  someone else when next seen. A few are looked at each frame, at most one changes. */
  private partTwins(list: readonly AgentView[], frame: number) {
    if (!this.pool || !this.poolIdx.size || !this.cameraSet || !list.length) return;
    for (let k = 0; k < Math.min(8, list.length); k++) {
      const a = list[this.twinAt++ % list.length], st = this.agents.get(a.id); if (!st || st.want === undefined || st.pending || st.dropped || a.pose || !this.poolIdx.has(st.want)) continue;
      if (frame - (st.seen ?? -1e9) < 90) continue;
      const me = this.personOf(st.want); if (!me || writtenPerson(a.archetype)) continue;
      let twin = false; for (const [id, s] of this.agents) { if (id === a.id || s.want === undefined) continue; const same = s.want === st.want, dx = s.lastX - a.x, dz = s.lastZ - a.z; if (same ? twinsSoon(dx, dz, s.vx - st.vx, s.vz - st.vz) : !!me.headId && this.personOf(s.want)?.headId === me.headId && facesSoon(dx, dz, s.vx - st.vx, s.vz - st.vz)) { twin = true; break; } }
      if (!twin && !(this.adultPlace(a) && !me.job && !fitsAdultPlace(me))) continue;
      const w = this.wantedTemplate(a); if (w !== st.want && this.templates[w]) { if (st.near) { st.near.dispose(); st.near = null; st.headId = null; st.head = null; st.upgrading = false; } st.want = w; st.kOk = false; st.seed = undefined; this.stats.parted++; } return;
    }
  }

  /** The template plan entry: seed, archetype, outfit context (main thread: the archetype registry lives here). */
  private templateSpec(i: number): TemplateSpec & { arch: string } {
    const fam = this.plan[i], who = this.pool ? this.personOf(i) : null;
    // a pool person: the seed and archetype their pictures and their near body are built from
    if (who) return { i, bare: fam.bare, seed: who.seed, kind: fam.kind, ctx: { archetype: who.archetype }, police: false, actions: this.q.actions, kits: this.kits, arch: who.archetype };
    const seed = adultSeed(hash2(0x7e3a, i * 7919 + 17));
    // general templates take turns dressing as registered narrative archetypes (street ones, by density)
    let arch = fam.archetype;
    const street = this.registry?.all.filter((d) => !d.scripted && (d.density?.day ?? 0) + (d.density?.night ?? 0) > 0) ?? [];
    if (fam.kind === 'general' && street.length && !fam.archetype) arch = street[i % street.length].id;
    const ctx = (this.registry?.outfitContext(arch) ?? { archetype: arch }) as Record<string, unknown>;
    return { i, seed: grownSeed(seed, arch, fam.archetype ? 'own' : 'scan'), kind: fam.kind, ctx, police: fam.kind === 'police', actions: this.q.actions, kits: this.kits, arch: arch ?? fam.kind };
  }

  /**
   * Templates are built in the worker (crowd/templateBuild.ts: ~175 ms each, assembly + animation bake), a few in flight
   * at a time; the main thread only writes the atlas and makes the instanced draws. Without a worker: one per call on the
   * main thread (and all at once on the very first call, as before).
   */
  private buildTemplates(budgetMs: number) {
    if (this.poolWait) return;
    if (this.worker && this.workerReady && this.animsReady) {
      while (this.toBuild.length && this.tplInFlight < 2) {
        const i = this.toBuild.shift()!, sp = this.templateSpec(i);
        this.tplInFlight++; this.tplSent.set(i, performance.now());
        const { arch: _a, ...spec } = sp; void _a;
        this.worker.postMessage({ type: 'template', spec, soon: this.bumped.has(i) || this.templates.length < 8, lodp: { mid: MID_TRIS, far: FAR_TRIS, err: MID_ERR } });
      }
      return;
    }
    if (this.worker && !this.workerFailed) return; // the worker is still loading: wait for it
    const t0 = performance.now();
    while (this.toBuild.length && performance.now() - t0 < budgetMs) {
      const i = this.toBuild[0], sp = this.templateSpec(i), kit = templateKit(sp);
      if (kit && !readyGarmentData(kit)) { if (!this.kitWait.has(kit)) { this.kitWait.add(kit); void loadGarmentData(this.kitBase, kit).catch((e) => { console.warn('characters: kit', kit, e); this.kitGone.add(kit); }); } if (!this.kitGone.has(kit)) return; }
      this.toBuild.shift();
      const tb = performance.now();
      const r = computeTemplate(this.body, this.lib, sp, (id) => readyGarmentData(id));
      this.finishTemplate(sp, r, performance.now() - tb);
    }
  }

  private finishTemplate(sp: TemplateSpec & { arch?: string }, r: TemplateResult, ms: number) {
    const arch = sp.arch ?? this.templateSpec(sp.i).arch;
    if (r.kit) this.stats.kitTemplates = (this.stats.kitTemplates ?? 0) + 1;
    const frameBase = this.atlasFrames;
    this.writeAtlas(r.table, frameBase, r.baked.frames);
    this.atlasFrames += r.baked.frames;
    const lods: Template['lods'] = sp.bare ? [0, 1].map(() => ({ mesh: new THREE.Mesh(NO_GEO, this.material), geo: NO_GEO, attrs: [], count: 0, tris: 0, freed: true })) : r.lods.map((a, k) => this.instancedLod(a as unknown as Assembled, k > 0 ? FAR_TRIS : MID_TRIS));
    this.simplified += (r as { simplified?: number }).simplified ?? 0;
    // shadows from the near and mid rings only: every far draw re-ran its 24-fetch skinning per cascade (sim's profile);
    // a 9-30 px figure's shadow isn't worth a cascade pass. ?farshadow keeps them
    for (let k = 1; k < lods.length; k++) lods[k].mesh.castShadow = typeof location !== 'undefined' && location.search.includes('farshadow');
    if (!sp.bare) for (const l of lods) { this.object.add(l.mesh); shadowWarm(l.mesh); }
    if (this.batch || this.poolIdx.size) {
      // the fist in the umbrella clips, frame by frame (character space)
      let o = 0, f0 = -1, n = 0; for (const c of r.baked.clips) { if (/_umb$/.test(c.name)) { if (f0 < 0) f0 = o; n = o + c.frames - f0; } o += c.frames; }
      if (f0 >= 0) { const xyz = new Float32Array(n * 3), D = r.baked.data, h = CROWD_INDEX[JI.hand_r] * 12, [gx, gy, gz] = r.grip; for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) { const q = (f0 + k) * NB * 12 + h + c * 4; xyz[k * 3 + c] = D[q] * gx + D[q + 1] * gy + D[q + 2] * gz + D[q + 3]; } this.grips.set(sp.i, { f0: frameBase + f0, xyz }); }
    }
    const clipOff: number[] = []; { let o = 0; for (const c of r.baked.clips) { clipOff.push(o); o += c.frames; } }
    const clipIdx = new Map<string, number>(); r.baked.clips.forEach((c, k) => { if (!clipIdx.has(c.name)) clipIdx.set(c.name, k); });
    const T: Template = { index: sp.i, archetype: arch, appearance: r.appearance, outfit: r.outfit, bag: r.outfit.props.some((p) => RIGHT_BAG.has(p)), seat: r.seat, kind: sp.kind as Template['kind'], clips: r.baked.clips, frameBase, height: r.appearance.stature, lods, clipOff, clipIdx, bucket: `${arch?.includes('occupant.') ? `occ:${occupantClass(arch)}` : sp.kind}|${r.appearance.sex < 0.5 ? 'f' : 'm'}` }; // occupants stand in only for their own class (a nurse never borrows a civilian's mid LOD)
    if (sp.bare) this.waiting.set(sp.i, T); else this.templates[sp.i] = T;
    if (r.skirt && this.poolIdx.has(sp.i)) this.skirts.set(sp.i, r.skirt); // (joinPool gives the template its baked body)
    this.stats.templateMs = +(this.stats.templateMs + ms).toFixed(1);
    this.stats.atlasFrames = this.atlasFrames;
    this.countGeo();
    this.stats.templatesReady = this.templates.filter(Boolean).length;
    this.poolDoneAt = -1;
    this.flushReady();
  }

  /** the renderer that draws the crowd, once it has */
  private gpu: unknown = null;
  private writeAtlas(table: Uint16Array<ArrayBuffer>, frameBase: number, frames: number) {
    const W = this.atlas.image.width, list = rects(table, frameBase, frames, ATLAS_ROWS, NB * BONE_TEXELS);
    if (list.some((q) => q.x + q.w > W)) { console.warn('characters: crowd atlas full'); return; }
    if (!this.atlasData.length) return; // released (a template after the pool completed: not expected)
    // (the copy here is for the first upload, and for a card that takes only whole ones)
    for (const q of list) for (let y = 0; y < q.h; y++) this.atlasData.set(q.data.subarray(y * q.w * 4, (y + 1) * q.w * 4), ((q.y + y) * W + q.x) * 4);
    if (sendRows(this.gpu, this.atlas, list)) { this.stats.atlasRows += frames; return; } this.stats.atlasWhole++;
    this.atlas.needsUpdate = true; this.atlasDrawn = false;
  }

  /** One instanced draw for a template LOD: geometry with crowd skin indices and merged hair. */
  private instancedLod(a: Assembled, targetTris = 0) {
    // the worker merges the hair and simplifies (lodPrep: perf measured 198 ms in this handler on the main thread); a
    // template built here (no worker) is prepared the same way
    const prepared = (a as { prepared?: boolean }).prepared;
    const g = prepared ? a.main : mergeHair(a.main, a.hair);
    if (!prepared && targetTris > 0 && simplifierReady && g.index.length / 3 > targetTris * 1.2) {
      // vertices stay as they are (their attributes: slot, colours, skin); only the triangles are rebuilt. Across UV and
      // garment seams (Permissive), then sloppy if the budget still isn't met
      const idx = Uint32Array.from(g.index);
      // mid (13-50 m, a figure up to ~110 px): garment edges stay where they are (LockBorder), a tight error bound. Collapsing
      // across the seams (Permissive) let inner layers through as dark patches on light shirts and trousers (board 111a)
      const far = targetTris === FAR_TRIS;
      let [out] = far ? MeshoptSimplifier.simplify(idx, g.position, 3, targetTris * 3, 0.05, ['Permissive']) : MeshoptSimplifier.simplify(idx, g.position, 3, targetTris * 3, MID_ERR, ['LockBorder']);
      if (far && out.length / 3 > targetTris * 1.5) [out] = MeshoptSimplifier.simplifySloppy(idx, g.position, 3, null, targetTris * 3, 0.2);
      if (out.length >= 3) { g.index = out; this.simplified++; }
    }
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(g.position, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(g.normal, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2));
    geo.setAttribute('uv1', new THREE.BufferAttribute(g.uv1, 3));
    geo.setAttribute('cA', new THREE.BufferAttribute(g.cA, 3));
    geo.setAttribute('cB', new THREE.BufferAttribute(g.cB, 3));
    geo.setAttribute('m0', new THREE.BufferAttribute(g.m0, 4));
    geo.setAttribute('m1', new THREE.BufferAttribute(g.m1, 4));
    geo.setAttribute('slot', new THREE.BufferAttribute(g.slot, 1));
    const cj = new Float32Array(g.vertexCount * 4);
    for (let i = 0; i < g.vertexCount * 4; i++) cj[i] = CROWD_INDEX[crowdJoint(g.skinIndex[i])];
    geo.setAttribute('cj', new THREE.BufferAttribute(cj, 4));
    geo.setAttribute('cw', new THREE.BufferAttribute(g.skinWeight, 4));
    geo.setIndex(new THREE.BufferAttribute(g.vertexCount < 65536 ? Uint16Array.from(g.index) : g.index, 1));
    // 11 per-vertex buffers + 4 per-instance went past WebGPU's 8: the per-vertex ones share one interleaved buffer
    packVertexBuffers(geo);
    const attrs = ['iA', 'iB', 'iC', 'iD'].map((n) => { const at = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); at.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, at); return at; });
    geo.instanceCount = 0;
    const mesh = new THREE.Mesh(geo, targetTris > 0 && targetTris === FAR_TRIS ? this.materialFar : this.material);
    mesh.onBeforeRender = (r, _s, cam) => { this.gpu = r; if (!this.cameraSet) this.camera = cam; this.atlasDrawn = true; this.realDrawn = true; };
    // the per-vertex data is static once drawn (uploaded): its interleaved CPU copy goes (perf: 27 MB on the High route); the
    // per-instance attributes are rewritten every frame and stay. ?keepcpu keeps all
    if (!(typeof location !== 'undefined' && location.search.includes('keepcpu'))) mesh.onAfterRender = () => {
      mesh.onAfterRender = () => {};
      // bounds stored before the positions go (engine: 18 Low crowd meshes had none, and a later raycast, Box3.setFromObject
      // or cull would compute NaN from the empty array). They are the template's rest-pose bounds: the instances are placed
      // by the per-instance attributes in the shader, which is why the mesh is never frustum-culled
      if (!geo.boundingBox) geo.computeBoundingBox();
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      for (const at of Object.values(geo.attributes)) { const ia = at as THREE.InterleavedBufferAttribute; if (ia.isInterleavedBufferAttribute && ia.data.array.length) (ia.data as { array: ArrayLike<number> }).array = new Float32Array(0); }
    };
    mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
    return { mesh, geo, attrs, count: 0, tris: g.index.length / 3 };
  }

  /** Near-ring build: pick a Rocketbox head (no repeats among the near ring), then build headless in the worker. */
  /** an outfit's look at a glance: what makes two peds read as clones (uniforms are meant to match: none) */
  private static outfitSig(seed: number, archetype: string): string | null {
    const app = generateAppearance(seed), o = generateOutfit(seed ^ 0x5bd1e995, { sex: app.sex, age: app.age, archetype });
    if (o.uniform) return null;
    // what reads as "the same person" across a street: the dominant garment's colour family (a dress, else the outer
    // layer, else the top) and the hair (style and colour family). Exact hex never matched (colours are jittered per
    // ped), so near-identical clones walked side by side (oversight: no adjacent clones by dress colour + hair).
    const main = o.dress ? o.bottom.fabric : o.outer?.fabric ?? o.top.fabric;
    return `${app.sex < 0.5 ? 'f' : 'm'}|${CrowdRenderer.bucket(main.color)}|${main.pattern === 'solid' ? 's' : 'p'}|${app.hair.style}|${CrowdRenderer.bucket(app.hair.color)}`;
  }
  /** Colour family: lightness in 4 bands, hue in 8 sectors (greys by lightness alone). */
  private static bucket(hex: string): string {
    const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    const lb = Math.min(3, Math.floor(l * 4));
    if (d < 0.08) return `g${lb}`;
    const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return `${Math.floor(h / 0.75) % 8}${lb}`;
  }

  /** a pool person on a common head wears a cut that is fetched apart (face/groom.ts): not built until it is here, or they would come near bald. After 6 s without it they come as they are */
  private cutHere(who: { seed: number; headId?: string | null } | null, st: AgentState): boolean {
    if (!who?.headId?.startsWith('ict_') || !this.heads?.cutReady) return true; const app = generateAppearance(who.seed);
    if (pedSheet(app.hair, app.sex < 0.5) || SHELL_STYLES.has(app.hair.style) || !cutFor('', app) || this.heads.cutReady(app)) return true; // (pedSheet: hair grown on the spot, nothing to fetch)
    const t = performance.now(); st.cutSince ??= t; return t - st.cutSince > 6000;
  }
  private requestNear(a: AgentView, st: AgentState) {
    // variety: no two near peds within 20 m in the same outfit. The build seed came from the sim's variant alone, and
    // two peds sharing a variant stood side by side in identical striped shirts (UI cutscene board 1)
    const taken = new Set<string>();
    for (const s of this.agents.values()) {
      if (s === st || !s.outfitSig || !(s.near || s.pending)) continue;
      if (Math.hypot(s.lastX - a.x, s.lastZ - a.z) > 20) continue;
      taken.add(s.outfitSig);
    }
    // a pool person is the same person in every ring: their seed, archetype and head, whatever the sim's variant
    // a written person (persons.ts) is always themselves, never a pool person or a re-roll
    const own = hash2(a.variant, 0xc0ffee), fixed = !!writtenPerson(a.archetype), mine = this.pool && !fixed ? this.fits(a.archetype, this.personOf(st.want ?? -1)) : null, who = mine && this.adultPlace(a, 0) && !fitsAdultPlace(mine) ? null : mine;
    let seed = who ? who.seed : personSeed(a.archetype, own), sig = CrowdRenderer.outfitSig(seed, who?.archetype ?? a.archetype);
    if (!who && !fixed) for (let k = 1; k < 6 && sig && taken.has(sig); k++) { seed = hash2(a.variant, 0xc0ffee + k * 7919); sig = CrowdRenderer.outfitSig(seed, a.archetype); }
    // the kinds (muggers, movers...) keep a body each, of the right sex and age: after the re-roll, which could undo it
    // and nobody anyone would take for under 25, or for a girl from behind (body/adult.ts, behind.ts): the next person of the same sex who isn't
    if (!who && !fixed) { const k = grownSeed(seed, a.archetype, this.adultPlace(a) ? (this.heads ? 'scan' : 'own') : undefined); if (k !== seed) { seed = k; sig = CrowdRenderer.outfitSig(seed, a.archetype); } }
    if (sig && who && st.dyeK) sig += `|${st.dyeK}`;
    if (!this.cutHere(who, st)) { st.pending = false; st.retryAt = performance.now() + 250; return; }
    st.outfitSig = sig; st.seed = seed; this.stats.nearAsked++;
    // interior occupants close to the camera build at LOD 0: rooms are seen at 1-4 m, where LOD 1's coarse garments read
    // as faceted shells (oversight on board 115). Within OCC_LOD0_R of the camera and at most OCC_LOD0_MAX at a time
    let lod = this.nearLod;
    const max0 = OCC_LOD0_MAX >= 0 ? OCC_LOD0_MAX : this.q.occLod0;
    if (a.archetype?.includes('occupant.') && this.nearLod > 0 && max0 > 0) {
      const d = Math.hypot(a.x - this.cp.x, a.z - this.cp.z);
      let n0 = 0; for (const s of this.agents.values()) if ((s.near || s.pending) && s.nearLod === 0) n0++;
      if (d < OCC_LOD0_R && n0 < max0) lod = 0;
    }
    st.nearLod = lod; this.stats.nearLod0 = [...this.agents.values()].filter((s) => (s.near || s.pending) && s.nearLod === 0).length + (lod === 0 ? 1 : 0);
    // the head loads asynchronously and the sim reuses its PedView objects: by the time post() runs, `a` can be another ped.
    // Read then, the build went out under that ped's id: its reply was dropped and this one stayed pending (drawn at mid
    // detail, centimetres from the camera) for the rest of its life. ?oldnearid restores it for comparison
    const id0 = a.id, arch0 = (st.arch = who?.archetype ?? a.archetype), req = (st.req = ++this.reqNo); st.pendingAt = performance.now();
    const post = (head: HeadAsset | null) => {
      if (this.agents.get(id0) !== st || !st.pending || st.req !== req) return; // left the ring, or asked again meanwhile
      st.head = head; st.pendingAt = performance.now();
      this.worker!.postMessage({ type: 'build', cloth: this.cloth, id: OLD_NEAR_ID ? a.id : id0, req, seed, dye: who ? st.dye : null, archetype: arch0, lod, head: head ? { landmarks: head.meta.landmarks, neckMinY: head.meta.neckMinY, neckRing: head.meta.neckRing, face: head.meta.face, packed: stitched(head.meta) } : null, mhHairs: !head && NPC_MH_HAIR ? mhHairsLoaded() : [] });
    };
    if (!this.heads) { post(null); return; }
    const used = new Set<string>(roomRole(a.archetype) || this.adultPlace(a) ? [...YOUNG_HEADS, ...SMOOTH_HEADS] : YOUNG_HEADS);
    for (const s of this.agents.values()) if (s.headId && (s.near || s.pending)) used.add(s.headId);
    const id = who ? who.headId : this.heads.pick(generateAppearance(seed), used);
    st.headId = id;
    if (!id) { post(null); return; }
    this.heads.load(id).then(post, () => { st.headId = null; post(null); });
  }

  private reqNo = 0;
  private embody(m: any, head: HeadAsset | null, lod: number): Character {
    return new Character(this.body, this.lib, { seed: m.appearance.seed, overrides: head ? { rbHead: head, headTint: tintFor(head, m.appearance.skin.tone) } : undefined }, { lod, prebuilt: m.asm, appearance: m.appearance, outfit: m.outfit, prebuiltHead: head ? m.head : undefined, deferBuild: true });
  }
  /** near bodies under way: assembled by the worker, put together here a few ms a frame. In one go each was one long frame, a third of all the work at Times Square (perf, 31 Dec).
   *  Until theirs is whole a person stays the body they were. ?nearwhole */
  private raisedAt = 0;
  private raising: { ch: Character; st: AgentState; id: number; req: number; /** held while it waits: the body takes its own hold when it dresses */ kit?: string; whole: () => void }[] = [];
  private queue(m: any, st: AgentState, ch: Character, whole: () => void) { const kit = m.outfit?.modelled?.id as string | undefined; if (kit) acquireKit(kit); this.raising.push({ ch, st, id: m.id, req: m.req, kit, whole }); if (NEAR_WHOLE) this.raise(1e9); }
  private raise(ms: number) {
    const until = performance.now() + ms, off = () => { const q = this.raising.shift()!; if (q.kit) releaseKit(q.kit); }, live = (q: (typeof this.raising)[number]) => this.agents.get(q.id) === q.st && q.st.req === q.req && (q.st.pending || q.st.upgrading);
    for (const q of this.raising) if (q.st.req === q.req) q.st.pendingAt = performance.now(); // (the worker has answered: its time limit is not for the wait here)
    while (this.raising.length) {
      const q = this.raising[0]; if (!live(q)) { q.ch.dispose(); off(); continue; } // (left the ring, or asked again)
      const t = performance.now(); let done = false; try { done = q.ch.buildFor(Math.max(0, until - t)); } catch (e) { console.warn(`characters: near body ${q.id} failed`, e); off(); this.stats.nearFailed++; q.st.pending = q.st.upgrading = false; q.st.retryAt = performance.now() + 5000; try { q.ch.dispose(); } catch { /* half a body */ } continue; }
      this.stats.nearSliceMaxMs = Math.max(this.stats.nearSliceMaxMs, +(performance.now() - t).toFixed(1));
      if (done) { off(); q.whole(); } if (performance.now() >= until) return;
    }
  }

  private onWorker(m: any) {
    if (m.type === 'ready') { this.workerReady = true; return; }
    if (m.type === 'animsReady') { this.animsReady = true; return; }
    if (m.type === 'animsFailed') { this.workerFailed = true; return; }
    if (m.type === 'template') {
      this.tplInFlight--;
      const sent = this.tplSent.get(m.spec.i) ?? performance.now(); this.tplSent.delete(m.spec.i);
      const tf = performance.now();
      this.finishTemplate(m.spec, m.result as TemplateResult, m.ms ?? performance.now() - sent);
      this.stats.finishMaxMs = Math.max(this.stats.finishMaxMs, +(performance.now() - tf).toFixed(1));
      return;
    }
    if (m.type === 'buildFailed') {
      // no silent losses: say which person, and ask again after a pause
      const st = this.agents.get(m.id); this.stats.nearFailed++; console.warn(`characters: near build ${m.id} (seed ${m.seed}) failed: ${m.error}`);
      if (st && st.req === m.req) { st.pending = false; st.upgrading = false; st.retryAt = performance.now() + 5000; }
      return;
    }
    if (m.type !== 'built') return;
    // draped clothes are drawn with their own maps: they load first (the body came without any clothes in it)
    if (m.outfit?.modelled && !readyGarment(m.outfit.modelled.id)) {
      if (m.kitAsked) { this.cloth = false; const s = this.agents.get(m.id); if (s) { s.pending = false; s.upgrading = false; s.retryAt = performance.now() + 5000; } console.warn(`characters: near ring: kit ${m.outfit.modelled.id} did not load; clothes without maps from now on`); return; }
      m.kitAsked = true; void ensureKits([m.outfit.modelled.id]).then(() => this.onWorker(m)); return;
    }
    // the authored hair for this style starts loading now: the next near ped with it gets it (build/hairMap.ts)
    if (NPC_MH_HAIR && m.appearance) { const hid = mhHairFor(m.appearance.hair.style, m.appearance.sex < 0.5, !!m.outfit?.glasses); if (hid) requestMhHair(hid); }
    const st = this.agents.get(m.id);
    // an answer to an earlier question is nobody's body: whoever left the ring while a finer body was on its way and came back got that one, made for a
    // head that was not here yet, and walked without any (oversight, 25 Dec: a dark purple suit with a briefcase on W 30th St)
    if (st && st.req !== m.req) { this.stats.nearStale++; return; }
    if (st?.upgrading && m.head && !(st.head && headLive(st.head))) { st.upgrading = false; return; }
    if (st?.upgrading) {
      // the LOD 0 rebuild of a near ped: it replaces the LOD 1 character in place (the next setAgents positions it and
      // replays its action); dropped if the ped left the near ring meanwhile
      if (!st.near) { st.upgrading = false; return; }
      const ch = this.embody(m, m.head && st.head ? st.head : null, 0);
      this.queue(m, st, ch, () => {
        st.upgrading = false; if (!st.near) { ch.dispose(); return; } ch.setGround(this.getGround());
        ch.object.position.copy(st.near.object.position); ch.object.quaternion.copy(st.near.object.quaternion);
        this.object.remove(st.near.object); st.near.dispose(); st.near = ch; st.nearLod = 0; st.nearAction = undefined; if (st.dropped) ch.setCarried(false);
        this.object.add(ch.object); shadowWarm(ch.object); this.stats.nearUpgrades++;
      });
      return;
    }
    if (!st || !st.pending) return;
    // its head was evicted and released while the body was in the worker (it was assembled headless for it): build again
    if (m.head && !(st.head && headLive(st.head))) { st.pending = false; st.head = null; st.headId = null; this.stats.headRebuilds++; return; }
    const ch = this.embody(m, m.head && st.head ? st.head : null, st.nearLod ?? this.nearLod); st.pendingAt = performance.now();
    this.queue(m, st, ch, () => {
      st.pending = false; ch.setGround(this.getGround());
      st.near = ch; if (st.dropped) ch.setCarried(false);
      st.nearAction = undefined; // a new body plays nothing yet: with the old one's action still noted, someone seated came back standing (gameplay)
      this.object.add(ch.object); shadowWarm(ch.object); this.stats.nearBuilds++;
    });
  }

  /** this frame's state per list entry (one agents lookup per agent per frame) */
  private readonly frameStates: AgentState[] = [];
  private readonly cp = new THREE.Vector3();
  private readonly frustum = new THREE.Frustum();
  private readonly pv = new THREE.Matrix4();
  private readonly sphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
  private readonly cartM = new THREE.Matrix4();
  private frameNo = 0;
  private readyN = -1;
  private ready: Template[] = [];
  private byFamily = new Map<string, Template[]>();
  private byArch = new Map<string, Template[]>();
  private nearCands: AgentState[] = [];
  private readonly turnGate = new TurnGate();
  private fastTurn = false;
  private farSet = new Map<string, Template[]>();
  private midSet = new Map<string, Template[]>();
  /** the mid-ring stand-in: a larger set than the far ring's (?midall: every template keeps its own mid LOD) */
  private midOf(T: Template, variant: number, core = false): Template {
    if (MID_ALL) return T;
    const b = this.midSet.get(T.bucket);
    return b?.length && !b.includes(T) ? this.standIn(b, variant >>> 5, core) : T;
  }
  private simplified = 0;
  /** the far-ring stand-in for a template: same family and sex (?farall: every template keeps its own far LOD) */
  private farOf(T: Template, variant: number, core = false): Template {
    if (FAR_ALL) return T;
    const b = this.farSet.get(T.bucket);
    return b?.length ? this.standIn(b, variant >>> 3, core) : T;
  }
  /** at an adult place the stand-in fits it too */
  private standIn(b: Template[], k: number, core: boolean): Template { const f = core ? b.filter((t) => this.fitsPlace(t.index)) : b; return f.length ? f[k % f.length] : b[k % b.length]; }
  private clock = 0;
  /** Is the person drawn for this ped a woman? For voices: they must match the body on screen, and who plays whom is decided here (casting.ts), not by
   *  the ped's numbers. null: not drawn (yet) */
  isWoman(id: number): boolean | null {
    const st = this.agents.get(id); if (!st) return null;
    const app = st.near?.appearance ?? this.personOf(st.want ?? -1) ?? this.templates[st.tpl]?.appearance; return app ? app.sex < 0.5 : null;
  }
  /** Open umbrellas within r metres of (x, z): the middle of the canopy (rain patters on them: audio) */
  umbrellasNear(x: number, z: number, r: number): { x: number; y: number; z: number }[] {
    const out: { x: number; y: number; z: number }[] = [];
    for (const id of this.umbrellaIds) { const st = this.agents.get(id); if (st && Math.hypot(st.lastX - x, st.lastZ - z) <= r) out.push({ x: st.lastX, y: (st.y ?? 0) + (this.templates[st.tpl]?.height ?? 1.7) + 0.25, z: st.lastZ }); }
    return out;
  }
  private umbrellaIds = new Set<number>();
  /** A sim event's one-shot on a ped (vendorServed -> 'vendor_serve', vendorCall -> 'vendor_call', vendorShout -> 'vendor_shout', vendorAct right_cart -> 'right_cart', a paying customer -> 'pay'). */
  trigger(id: number, action: string) {
    const st = this.agents.get(id), def = VENDOR_ONE_SHOTS[action];
    if (!st || !def) return;
    st.oneShot = { action, until: this.clock + def.seconds, start: this.clock };
    if (st.near) {
      const ch = st.near, p = propFor(action);
      if (p) ch.holdProp(p);
      void ch.animator.play(action, { blendIn: 0.15 }).then(() => { if (p && st.near === ch) ch.holdProp(null); }).catch(() => {});
    }
  }
  /** somebody has just been pushed over from behind (gameplay's tackle): he goes down on his front, however slowly he walked */
  pushedForward(id: number) { this.pushed.set(id, this.clock); }
  /** this one pushes a rack while he walks (engine/Burden.ts draws it): a man of the story who is no garment worker of the sim's own */
  pusher: number | null = null;
  private readonly pushed = new Map<number, number>();
  /** Off their feet: forward from a run (onto the front), else as before. What they hold falls: near, onto the ground; further off it is just gone */
  private knockDown(id: number, st: AgentState) {
    const pushed = this.pushed.get(id); this.pushed.delete(id); st.prone = Math.hypot(st.vx, st.vz) >= RUN_FALL || (pushed !== undefined && this.clock - pushed < 1); const ch = st.near;
    ch?.dropCarried([st.vx, 0, st.vz]); st.dropped = true; st.bagTold = st.fetching = st.picking = false;
    if (!ch || !st.prone) { this.trigger(id, 'fall_down'); return; }
    st.oneShot = { action: 'fall_down', until: this.clock + VENDOR_ONE_SHOTS.fall_down.seconds, start: this.clock };
    st.nearAction = 'down_prone'; // (fall_run goes on into it by itself)
    void ch.animator.play('fall_run', { blendIn: 0.08 }).catch(() => {});
  }
  /** Someone knocked down let go of what they held, and it lies at x, z (sim.bagDropped): the sim may send them back for it */
  onBag: ((id: number, x: number, z: number) => void) | null = null;
  /** the bag's part of a frame: say once where it lies; when the sim no longer means them to fetch it after a pick-up, it is in the hand again (left behind, it stays where it is) */
  private bag(a: AgentView, st: AgentState, T: Template) {
    if (!st.bagTold) {
      const at = st.near ? st.near.droppedAt() : null; if (st.near && !at && !(T.holds && this.clock > (st.oneShot?.until ?? 0) + 2)) return;
      if (!st.near && !T.holds) { st.bagTold = true; return; }
      st.bagTold = true; const w = a.yaw + this.yawOff; this.onBag?.(a.id, at ? at.x : a.x + Math.sin(w) * 1.3, at ? at.z : a.z + Math.cos(w) * 1.3); return;
    }
    if (a.dropped) { st.fetching = true; if (/^act:pickup/i.test(a.state)) st.picking = true; }
    else if (st.fetching) { if (st.picking) { st.dropped = false; st.near?.takeBack(); } st.fetching = st.picking = false; }
  }
  /** Continuous work the sim doesn't carry as a state (shoeshine: 'shine_shoes' while a customer waits); null releases it. */
  hold(id: number, action: string | null) {
    const st = this.agents.get(id); if (!st) return;
    st.hold = action && HOLD_CROWD[action] ? action : null;
  }

  setAgents(list: readonly AgentView[]) {
    const t0 = performance.now();
    if (this.warmMeshes.length && this.realDrawn) { for (const m of this.warmMeshes) releaseMesh(m); this.warmMeshes = []; }
    const now = t0, dt = this.frozen ? 0 : Math.min(0.1, (now - this.lastT) / 1000); this.lastT = now;
    this.clock += dt;
    if (this.toBuild.length) this.buildTemplates(this.templates.length ? 6 : 1e9);
    this.joinPool();
    // release the atlas's CPU copy a few frames after the pool is complete (its last needsUpdate has been drawn by then)
    if (this.atlasData.length) this.stats.atlasWait = this.toBuild.length ? 'toBuild' : this.tplInFlight ? 'inFlight' : !this.stats.templatesReady ? 'noTemplates' : this.poolDoneAt < 0 || performance.now() - this.poolDoneAt < 2000 ? 'time' : !this.atlasDrawn ? 'notDrawn' : '';
    if (!this.toBuild.length && !this.tplInFlight && this.atlasData.length && this.stats.templatesReady > 0 && (this.poolDoneAt < 0 ? (this.poolDoneAt = performance.now(), false) : performance.now() - this.poolDoneAt > 2000) && this.atlasDrawn && !(typeof location !== 'undefined' && location.search.includes('keepatlas'))) {
      this.atlasData = new Uint16Array(0); (this.atlas.image as { data: unknown }).data = null; this.stats.atlasReleased = true;
    }
    // the ready templates and their family/archetype maps: rebuilt only when a template arrives
    if (this.stats.templatesReady !== this.readyN) {
      this.readyN = this.stats.templatesReady;
      this.ready = this.templates.filter(Boolean);
      // far-ring silhouettes: a few templates per family and sex (general 2 each, the rest 1); stable as the pool fills
      this.farSet.clear(); this.midSet.clear();
      for (const t of this.ready) { const k = t.bucket, lim = t.lods[0].freed ? 0 : t.kind === 'general' ? MID_GENERAL : 2; const b = this.midSet.get(k) ?? []; if (b.length < lim) { b.push(t); this.midSet.set(k, b); } }
      for (const t of this.ready) { const k = t.bucket, lim = t.lods[1].freed ? 0 : t.kind === 'general' ? FAR_GENERAL : 1; const b = this.farSet.get(k) ?? []; if (b.length < lim) { b.push(t); this.farSet.set(k, b); } }
      this.byFamily.clear(); this.byArch.clear();
      for (const t of this.ready) { const k = t.kind; if (t.archetype?.includes('occupant.') || (t.outfit.uniform && k === 'general')) continue; if (!this.byFamily.has(k)) this.byFamily.set(k, []); this.byFamily.get(k)!.push(t); }
      for (const t of this.ready) if (t.archetype) { if (!this.byArch.has(t.archetype)) this.byArch.set(t.archetype, []); this.byArch.get(t.archetype)!.push(t); }
    }
    const ready = this.ready, byFamily = this.byFamily, byArch = this.byArch;
    if (!ready.length) return;
    const cam = this.camera;
    const cp = this.cp, frustum = this.frustum;
    if (cam) { cam.getWorldPosition(cp); cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); }
    for (const t of ready) for (const l of t.lods) l.count = 0;
    this.batch?.begin(); this.shadowBatch?.begin();
    let near = 0, shown = 0, kept = 0, mid = 0, far = 0, culled = 0, carts = 0, nearMs = 0;
    const frame = ++this.frameNo;
    // nearest agents get full characters
    const nearCands = this.nearCands; nearCands.length = 0;
    const sphere = this.sphere;
    const states = this.frameStates; states.length = 0;
    this.castNearest(list); { const n = performance.now(), last = this.raisedAt; this.raisedAt = n; if (this.raising.length) this.raise(raiseMs(n - last)); }
    let coreNew = false;
    for (const a of list) {
      let st = this.agents.get(a.id);
      // the template this agent is meant to wear, chosen over the whole PLAN (stable while the pool fills from the worker);
      // until it is built the agent borrows a ready one of its archetype/family, then switches once (it stayed on the
      // borrowed one before: with worker builds the whole street wore the first few templates)
      let want = st?.want ?? this.casting.get(a.id)?.want ?? this.wantedTemplate(a); this.casting.delete(a.id); if (st) st.want = want;
      // an interior occupant whose class template is still queued (built last: High queues ~70 before them) has it moved
      // to the head of the queue, once: a room's staff read in their work dress seconds after the pool starts, not minutes
      if (!this.templates[want] && !this.bumped.has(want) && a.archetype.includes('occupant.') && !OLD_OCC_ORDER) {
        this.bumped.add(want); const qi = this.toBuild.indexOf(want); if (qi > 0) { this.toBuild.splice(qi, 1); this.toBuild.unshift(want); }
      }
      // at an adult place itself nobody is drawn who doesn't fit it, not even in a body lent while theirs is loading (tests/crowd-place.test.ts)
      if (!st || (frame + a.id) % 16 === 0 || st.core === undefined) { const core = this.adultPlace(a, 2) && !writtenPerson(a.archetype); if (st) st.core = core; else coreNew = core; } const core = st ? st.core! : coreNew;
      if (st && core && !this.fitsPlace(want)) { const w = this.wantedTemplate(a); if (w !== want && this.fitsPlace(w)) { if (st.near) { st.near.dispose(); st.near = null; st.headId = null; st.head = null; st.upgrading = false; } st.pending = false; st.want = want = w; st.kOk = false; st.seed = undefined; } }
      const wrong = (i: number) => core && !this.fitsPlace(i);
      if (!st || st.tpl !== want || !this.templates[st.tpl] || wrong(st.tpl)) {
        // until their own body is in they borrow one: of the same work, else a passer-by's. Never a uniform (policemen are built among the
        // first: they sat at the machines of a sewing loft). With nothing fit to lend they are not drawn yet
        const own = byArch.get(a.archetype) ?? byArch.get(`npc.${a.archetype}`) ?? [], all = own.length ? own : byFamily.get(familyOf(a.archetype)) ?? byFamily.get('general') ?? [], fit = core ? all.filter((t) => this.fitsPlace(t.index)) : all, lend = fit.length || !core ? fit : (byFamily.get('general') ?? []).filter((t) => this.fitsPlace(t.index)), mine = wrong(want) ? null : this.templates[want], hide = !mine && !lend.length;
        const tpl = mine ?? (lend.length ? lend[hash2(a.variant, 0x51) % lend.length] : ready[0]);
        if (!st) { st = { phase: (hash2(a.id, 3) % 1000) / 1000, clip: 0, tpl: tpl.index, lastX: a.x, lastZ: a.z, vx: 0, vz: 0, near: null, pending: false, want, hide, core }; [st.vx, st.vz] = this.walkOf(a, undefined); this.agents.set(a.id, st); }
        if (!this.templates[st.tpl] || (st.tpl !== want && mine) || (st.hide && !hide) || wrong(st.tpl)) st.tpl = tpl.index; st.hide = hide;
      }
      if (st.dyeFor !== st.want) this.dress(a, st);
      st.frame = frame;
      // knocked down (tackled, shot, bumped): the sim only says 'down'; the fall is ours to play, once
      if (knockedDown(st.simState, a.state, a.pose)) this.knockDown(a.id, st);
      else if (st.prone && !/^down|get_?up/i.test(a.state)) st.prone = false;
      if (st.dropped && this.templates[st.tpl]) this.bag(a, st, this.templates[st.tpl]);
      st.simState = a.state;
      if (dt > 0) { const k = Math.min(1, dt * 6); st.vx += ((a.x - st.lastX) / dt - st.vx) * k; st.vz += ((a.z - st.lastZ) / dt - st.vz) * k; }
      st.lastX = a.x; st.lastZ = a.z; st.y = a.y; if (a.umbrella) this.umbrellaIds.add(a.id); else this.umbrellaIds.delete(a.id);
      states.push(st);
      const d = cam ? Math.hypot(a.x - cp.x, a.z - cp.z) : 0;
      st.d = d;
      if (d <= this.q.nearR) nearCands.push(st); else st.slot = st.keep = false;
    }
    const tP1 = performance.now(); this.profMark?.('crowd:plan');
    // (sorted in place, by distance; ties keep list order as before. Per-frame Set and candidate objects gone: setAgents p95)
    if (NEAR_BY_DIST || !cam) {
      nearCands.sort((x, y) => x.d! - y.d!);
      for (let k = 0; k < Math.min(this.q.near, nearCands.length); k++) nearCands[k].nearFrame = frame;
    } else {
      // who fills the screen: in view, then within 25 degrees of it, then behind (nearPick.ts)
      const e = cam.matrixWorld.elements, fl = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / fl, fz = -e[10] / fl; this.fastTurn = this.turnGate.update(Math.atan2(fx, fz), now); const pc = cam as THREE.PerspectiveCamera;
      const edge = Math.cos(Math.min(Math.PI, (pc.isPerspectiveCamera ? Math.atan(Math.tan((pc.fov * Math.PI) / 360) * pc.aspect) : 0.7) + 0.45));
      for (const st of nearCands) {
        const x = st.lastX - cp.x, z = st.lastZ - cp.z, l = Math.hypot(x, z) || 1; sphere.center.set(st.lastX, (st.y ?? cp.y - 0.8) + 0.9, st.lastZ);
        st.view = frustum.intersectsSphere(sphere) ? 2 : (x * fx + z * fz) / l > edge ? 1 : 0; st.built = !!st.near; st.heldAt ??= 0;
      }
      if (!this.fastTurn) pickNear(nearCands as unknown as NearCand[], this.q.near, NEAR_SPARE >= 0 ? NEAR_SPARE : this.q.spare);
      for (const st of nearCands) { st.held = !!st.slot; if (st.slot) { st.nearFrame = frame; st.heldAt = now; st.since ??= now; } else { st.since = undefined; if (st.keep) st.keepFrame = frame; } }
    }
    let li = 0;
    for (const a of list) {
      const st = states[li++];
      const T = this.templates[st.tpl];
      const d = st.d!, isNear = st.nearFrame === frame;
      // one frustum test per agent (it ran twice for every agent not culled by distance)
      sphere.center.set(a.x, a.y + 0.9, a.z);
      const visible = !cam || frustum.intersectsSphere(sphere); if (visible && d < this.q.midR + 4) st.seen = frame;
      if (!isNear && (!st.near || st.keepFrame === frame) && (d > this.q.farR || (cam && !visible))) { culled++; st.pending = false; if (st.near) { st.near.object.visible = false; kept++; } continue; }
      // --- near ring: full character ---
      if (isNear) {
        // a request whose reply never came (NEAR_TIMEOUT_MS after it went to the worker): ask again
        if (st.pending && now - (st.pendingAt ?? now) > NEAR_TIMEOUT_MS) { st.pending = false; this.stats.nearRetries++; }
        if (!st.near && !st.pending && now >= (st.retryAt ?? 0) && (NEAR_BY_DIST || (!this.fastTurn && now - (st.since ?? now) >= DWELL_MS)) && this.worker && this.workerReady && this.stats.nearBuilds - this.nearPool.size < 1e9) {
          st.pending = true;
          this.requestNear(a, st);
        }
        if (st.near) {
          if (NEAR_LOD0_R > 0 && (st.nearLod ?? this.nearLod) > 0 && !st.upgrading && st.seed !== undefined && d < NEAR_LOD0_R && this.workerReady) {
            const max0 = OCC_LOD0_MAX >= 0 ? OCC_LOD0_MAX : this.q.occLod0;
            let n0 = 0; for (const s of this.agents.values()) if ((s.near || s.pending) && (s.nearLod === 0 || s.upgrading)) n0++;
            if (n0 < max0) {
              st.upgrading = true;
              const head = st.head;
              this.worker!.postMessage({ type: 'build', cloth: this.cloth, id: a.id, req: st.req, seed: st.seed, dye: st.seed === this.personOf(st.want ?? -1)?.seed ? st.dye : null, archetype: st.arch ?? a.archetype, lod: 0, head: head ? { landmarks: head.meta.landmarks, neckMinY: head.meta.neckMinY, neckRing: head.meta.neckRing, face: head.meta.face, packed: stitched(head.meta) } : null, mhHairs: !head && NPC_MH_HAIR ? mhHairsLoaded() : [] });
            }
          }
          st.near.object.position.set(a.x, a.y + seatLift(a), a.z);
          st.near.setLocomotion({ velocity: [st.vx, 0, st.vz], grounded: true, heading: a.yaw + this.yawOff, mode: a.speed > 4 ? 'sprint' : a.speed > 2.2 ? 'run' : 'walk' });
          // continuous vendor/customer states (one-shots are started by trigger())
          // falling: the fall plays out before the lying pose takes over
          // (it hands over to lying a moment before it ends: a clip fades back to standing over its last 0.2 s)
          const want = st.oneShot?.action === 'fall_down' && this.clock < st.oneShot.until - 0.25 ? st.nearAction ?? '' : onTheirFront(st.hold ?? this.does(T, a)?.near ?? '', st.prone);
          if (want !== (st.nearAction ?? '')) {
            if (st.nearAction) st.near.animator.stop();
            if (want) {
              // a jump aside goes the way the sim moves them; what is over by itself is not looped, and starts at once
              const left = st.vx * Math.cos(a.yaw + this.yawOff) - st.vz * Math.sin(a.yaw + this.yawOff), act = want === 'dive' ? (left >= 0 ? 'dive_l' : 'dive_r') : want, once = reactsOnce(act) || /^(hit_|get_up|pick_up)/.test(act);
              void st.near.animator.play(act, { loop: !once, blendIn: want === 'get_up_prone' ? 0.2 : once && !want.startsWith('get_up') ? 0.08 : 0.3 }).catch(() => {});
            }
            st.nearAction = want;
            st.near.holdProp(propFor(want, a.carry)); const table = isLeaning(want); st.near.animator.tableUp = table && a.sitting?.table !== undefined ? a.sitting.table - a.sitting.top : undefined; if ((T.bag || T.holds || table || st.atTable) && !st.dropped) st.near.setCarried(!(table || (T.bag && /^(umbrella|eat_walk|sip_walk|sit_stoop|seat_\d)$/.test(want)))); /* (at a table both arms lie on it: a bag in either hand hung in the air over the counter) */ st.atTable = table;
          }
          if (a.startled && !st.startled) void st.near.animator.play('startle', { loop: false, blendIn: 0.06 }).catch(() => {}); st.startled = a.startled; st.near.animator.scared = a.speed > 1.5 && /flee|panic|scared/.test(a.state);
          st.near.setDrunk(a.state === 'drunk' ? 1 : 0);
          // the head turns to whoever the sim says (not lying down, falling or getting up)
          const facing = a.yaw + this.yawOff, g0 = st.gaze ?? 0, g1 = (st.gaze = gazeStep(g0, (st.oneShot && this.clock < st.oneShot.until) || /^down|get_?up|dead/i.test(a.state) || a.pose === 'lie' ? null : gazeAngle(a.x, a.z, facing, a.lookX, a.lookZ), dt));
          // at a table with nobody to look at: most of the time the eyes are down on what stands there, now and then up at the room (everybody stared ahead: oversight, 30 Dec)
          const own = !g1 && st.atTable && a.sitting?.table !== undefined, up = own && (this.clock * 0.11 + st.phase * 7) % 1 > 0.72, side = (((st.phase * 97) | 0) % 2 ? 0.45 : -0.45);
          if (own) st.near.lookAt(up ? GAZE.set(a.x + Math.sin(facing + side) * 3, a.sitting!.top + 0.72, a.z + Math.cos(facing + side) * 3) : GAZE.set(a.x + Math.sin(facing) * 0.42, a.sitting!.table!, a.z + Math.cos(facing) * 0.42));
          else if (g1) st.near.lookAt(GAZE.set(a.x + Math.sin(facing + g1) * 4, a.y + T.height * 0.93, a.z + Math.cos(facing + g1) * 4)); else if (g0 || st.ate) st.near.lookAt(null); st.ate = own;
          if (visible) { const tn = performance.now(); st.near.update(dt); nearMs += performance.now() - tn; if (this.batch) this.serve(a); if (a.umbrella && st.nearAction === 'umbrella' && this.batch) { const h = st.near.jointWorld('hand_r'), m = st.near.jointWorld('middle_01_r'); this.umbrellaAt(a.id, h.x * 0.35 + m.x * 0.65, h.y * 0.35 + m.y * 0.65, h.z * 0.35 + m.z * 0.65); } }
          st.near.object.visible = visible;
          near++; if (visible) shown++;
          continue;
        }
      } else if (st.near && st.keepFrame === frame) { st.near.object.visible = false; kept++; } // its slot went to someone more visible: the body waits, hidden, and the mid body draws
      else if (st.near) { st.near.dispose(); st.near = null; st.headId = null; st.head = null; st.upgrading = false; }
      st.pending = st.pending && isNear;
      if (!visible || d > this.q.farR || st.hide) { culled++; continue; }
      // --- instanced: pick a baked clip from state and speed ---
      let ci = this.pickClip(T, a, st); if (st.looking) { if (T.clips[ci].name === 'idle') ci = T.clipIdx.get('look') ?? ci; else st.looking = false; }
      const c = T.clips[ci];
      if (c.speed) st.phase += (dt * (a.speed / Math.abs(c.speed))) / c.cycle; else st.phase += dt / c.cycle;
      // waiting (for the light, for somebody): between two stretches of standing, a look along the street
      if (st.phase >= 1 && st.looking) { st.looking = false; st.phase = 0; ci = this.pickClip(T, a, st); }
      else if (st.phase >= 1 && c.name === 'idle' && hash2(a.id, frame) & 1 && /wait|loiter|hail/i.test(a.state) && T.clipIdx.has('look')) { st.looking = true; st.phase = 0; }
      st.phase = c.loop ? st.phase - Math.floor(st.phase) : Math.min(1, st.phase); // (once: it stays at its end)
      const isMid = d <= this.q.midR, ay = a.y + seatLift(a);
      // far: a silhouette stand-in plays the same clip (by name) at the same phase; the palette keeps the variety
      const inBatch = isMid && this.bakedOn && this.batchOn && T.shape !== undefined, own = inBatch || (isMid && this.bakedOn && !!T.baked); // baked: the person's own body, no stand-in
      const TD = own ? T : isMid ? this.midOf(T, a.variant >>> 0, st.core) : this.farOf(T, a.variant >>> 0, st.core);
      const cD = TD === T ? ci : TD.clipIdx.get(c.name) ?? TD.clipIdx.get(c.speed > 0 ? 'walk' : 'idle') ?? 0;
      const cc = TD.clips[cD];
      const off = TD.clipOff[cD];
      const fp = cc.loop ? st.phase * cc.frames : Math.min(st.phase, 1) * (cc.frames - 1), f0 = Math.floor(fp) % cc.frames, f1 = cc.loop ? (f0 + 1) % cc.frames : Math.min(f0 + 1, cc.frames - 1);
      if (inBatch) {
        this.lend(st, T);
        if (this.batch!.push(T.shape!, a.x, ay, a.z, a.yaw + this.yawOff, TD.frameBase + off + f0, TD.frameBase + off + f1, fp - Math.floor(fp), st.dropped || c.name === 'sit_high' || withBag(c.name, !!T.bag) === 'tuck' ? 1 + EMPTY_HANDS : 1, st.lentU, st.lentL)) { mid++; this.serve(a); if (a.umbrella && c.name.endsWith('_umb')) this.umbrellaOf(a, T, off + f0, off + f1, fp - Math.floor(fp)); if (this.shadowBatch && T.shadow !== undefined) this.shadowBatch.push(T.shadow, a.x, ay, a.z, a.yaw + this.yawOff, TD.frameBase + off + f0, TD.frameBase + off + f1, fp - Math.floor(fp), T.shadowScale!); } else { culled++; this.stats.overflow++; }
        continue;
      }
      let lod = own ? T.baked! : TD.lods[isMid ? 0 : 1];
      if (lod.freed) lod = TD.lods[isMid ? 1 : 0]; // (freeOld)
      if (lod.freed) { culled++; continue; }
      // instance buffers hold `max` per LOD: past that (a list longer than the renderer was made for) the agent is counted, not drawn
      if (lod.count >= this.max) { culled++; this.stats.overflow++; continue; }
      if (isMid) mid++; else far++;
      const i = lod.count++;
      // garment colours from the 1974 palette by variant hash (uniforms keep their template colours: index -1); computed
      // once per agent and template (9 hashes per agent per frame before)
      if (st.colTpl !== T.index || !st.col) {
        const v = a.variant >>> 0, h = (k: number) => ((hash2(v, k) % 10000) / 10000);
        const uni = T.kind === 'police' || !!T.outfit.uniform;
        const sk = linOf(TD.appearance?.skin.tone ?? '#99715a'), top = uni ? -1 : offSkin(paletteIndex(h(1)), sk, 20), bot = uni ? -1 : offSkin(paletteIndex(h(3), top), sk, 17, top), coat = uni ? -1 : offSkin(paletteIndex(h(5), top), sk, 20, top);
        st.col = Float32Array.of(top, 0.82 + h(2) * 0.32, bot, 0.82 + h(4) * 0.3, coat, 0.82 + h(6) * 0.3, (h(7) - 0.5) * 0.25, 0, 1 + h(9) * 0.03); // (never shorter than they were made)
        // a pool person keeps their own clothes, skin and height far away: with colours by chance a man in a navy suit came nearer and was in brown
        if (this.poolIdx.has(T.index) && !uni && !OLD_FAR) {
          const lent = T.index !== st.want ? this.clothesOf(st) : null, o = (lent && wearDye({ ...T.outfit }, lendDye(T.outfit, lent, T.appearance?.skin.tone))) || (st.dye && T.index === st.want ? wearDye({ ...T.outfit }, st.dye) : T.outfit), c = (f?: { color: string }) => (f ? farCloth(linOf(f.color)) : null), tp = c(o.top.fabric)!, bt = c(o.bottom.fabric)!, ot = c((o.outer ?? o.top).fabric)!;
          const tone = (q: Template) => Y(linOf(q.appearance.skin.tone)); st.col.set([tp[0], tp[1], bt[0], bt[1], ot[0], ot[1], Math.min(2.5, Math.max(0.25, tone(T) / Math.max(1e-3, tone(TD)))) - 1, 0, T.height / TD.height]);
        }
        st.colTpl = T.index;
      }
      const o = i * 4, A0 = lod.attrs[0].array as Float32Array, A1 = lod.attrs[1].array as Float32Array, A2 = lod.attrs[2].array as Float32Array, A3 = lod.attrs[3].array as Float32Array, col = st.col;
      A0[o] = a.x; A0[o + 1] = ay; A0[o + 2] = a.z; A0[o + 3] = a.yaw + this.yawOff;
      A1[o] = TD.frameBase + off + f0; A1[o + 1] = TD.frameBase + off + f1; A1[o + 2] = fp - Math.floor(fp); A1[o + 3] = col[8];
      A2[o] = col[0]; A2[o + 1] = col[1]; A2[o + 2] = col[2]; A2[o + 3] = col[3];
      A3[o] = col[4]; A3[o + 1] = col[5]; A3[o + 2] = col[6]; A3[o + 3] = 0;
      // the hand cart only for a garment worker of the sim's own (not a walker wearing a borrowed worker template while the
      // pool bakes: a row of unattended racks on the Flatiron plaza, oversight's prow_plaza board; sim, engine)
      st.cartOk ??= familyOf(a.archetype) === 'worker' && !/delivery/.test(a.archetype); // (delivery drivers wear the worker look, but no garment rack: sim)
      if (T.kind === 'worker' && st.cartOk && a.speed > 0.2 && carts < this.carts.instanceMatrix.count) {
        { const yw = a.yaw + this.yawOff; this.cartM.makeRotationY(yw).setPosition(a.x + Math.sin(yw) * 0.9, a.y, a.z + Math.cos(yw) * 0.9); }
        this.carts.setMatrixAt(carts++, this.cartM);
      }
    }
    this.partTwins(list, frame);
    const tP2 = performance.now(); this.profMark?.('crowd:agents');
    this.carts.count = carts; this.carts.instanceMatrix.needsUpdate = true;
    let draws = carts ? 1 : 0, tris = 0, midTris = 0, farTris = 0;
    for (const t of ready) for (const l of t.lods) {
      l.geo.instanceCount = l.count;
      l.mesh.visible = l.count > 0;
      if (l.count) { draws++; tris += l.tris * l.count; if (l === t.lods[0] || l === t.baked) midTris += l.tris * l.count; else farTris += l.tris * l.count; for (const at of l.attrs) { at.needsUpdate = true; at.clearUpdateRanges(); at.addUpdateRange(0, l.count * 4); } }
    }
    if (this.batch) { this.batch.commit(); const b = this.batch.drawn; if (b.people) { draws++; tris += b.tris; midTris += b.tris; } this.stats.batchShapes = b.shapes; }
    if (this.shadowBatch) { this.shadowBatch.commit(); if (!this.shadowOn) this.shadowBatch.visible = false; this.batch!.castShadow = !this.shadowOn; this.stats.shadowShapes = this.shadowBatch.drawn.shapes; this.stats.shadowTris = this.shadowBatch.drawn.tris; }
    states.length = 0; // (don't hold on to agents that leave)
    const instDraws = draws; let nearDraws = 0, nearTris = 0, shadowDraws = 0;
    for (const t of ready) for (const l of t.lods) if (l.count && l.mesh.castShadow) shadowDraws++;
    // one walk: forget the agents that left the list, count the near ring's draws, triangles and heads. (Counted here, not on
    // demand: a worker reply between two frames changes the near ring, and readers must see the frame's numbers)
    const heads: Record<string, number> = {};
    for (const [id, st] of this.agents) {
      if (st.frame !== frame) { st.near?.dispose(); this.agents.delete(id); this.umbrellaIds.delete(id); continue; }
      if (!st.near) continue;
      if (st.nearFrame === frame) { const ns = st.near.stats; draws += ns.draws; tris += ns.tris; nearDraws += ns.draws; nearTris += ns.tris; } // (a spare body, kept hidden, draws nothing)
      const k = st.headId ? (st.headId.startsWith('ict_') ? 'ict' : 'rocketbox') : 'ours'; heads[k] = (heads[k] ?? 0) + 1;
    }
    this.profMark?.('crowd:upload');
    Object.assign(this.stats, { cpuMs: performance.now() - t0, near, nearShown: shown, nearKept: kept, mid, far, culled, draws, tris, nearHeads: heads, instDraws, nearDraws, nearTris, shadowDraws, midTris, farTris, simplified: this.simplified, nearMs, p1Ms: tP1 - t0, p2Ms: tP2 - tP1, p3Ms: performance.now() - tP2 });
  }

  private pickClip(T: Template, a: AgentView, st: AgentState): number {
    const idx = (n: string) => T.clipIdx.get(n) ?? -1;
    // the clip only changes with state, speed band, carry, hold or template: cached on that key (sim's profile: ~15 regexes
    // and several findIndex per agent per frame)
    if (!st.oneShot) {
      const sp = a.speed, band = sp <= 0.15 ? 0 : sp < 1.05 ? 1 : sp < 1.55 ? 2 : sp < 2.0 ? 3 : sp < 2.2 ? 4 : sp < 2.4 ? 5 : sp < 4.8 ? 6 : 7;
      if (st.kOk && st.kState === a.state && st.kBand === band && st.kCarry === a.carry && st.kHold === st.hold && st.kTpl === T.index && st.clip >= 0 && st.clip < T.clips.length) return st.clip;
      st.kOk = true; st.kState = a.state; st.kBand = band; st.kCarry = a.carry; st.kHold = st.hold; st.kTpl = T.index;
    } else st.kOk = false;
    const s = a.state.toLowerCase();
    let name: string;
    // sim one-shot (vendor events): played once from its start, then back to the state mapping
    if (st.oneShot && this.clock < st.oneShot.until) {
      const i = idx(st.prone && st.oneShot.action === 'fall_down' ? 'fall_run' : VENDOR_ONE_SHOTS[st.oneShot.action].crowd);
      if (i >= 0) { if (i !== st.clip) st.clip = i; st.phase = Math.min(0.999, (this.clock - st.oneShot.start) / T.clips[i].cycle); return i; }
    } else if (st.oneShot) st.oneShot = null;
    const va = st.hold ? { crowd: HOLD_CROWD[st.hold], near: st.hold } : this.does(T, a);
    if (va?.crowd && idx(va.crowd) >= 0) name = onTheirFront(va.crowd, st.prone);
    else if (a.speed > 0.15 && !/sit|lean|cower/.test(s)) {
      name = a.speed < 1.05 ? 'walk_slow' : a.speed < 1.55 ? 'walk' : a.speed < 2.4 ? 'walk_brisk' : a.speed < 4.8 ? 'run' : 'sprint';
      if (T.kind === 'worker' && a.speed < 2.2 && /cart|push|work|deliver/.test(s + a.archetype)) name = 'push';
    } else {
      const map: [RegExp, string][] = [[/argu|fight|shout/, 'argue'], [/talk|chat|convers/, 'talk'], [/smok/, 'smoke'], [/read|paper/, 'read'], [/stoop/, 'stoop'], [/sit|bench/, 'sit'], /* (leaning takes a wall: every second person waiting at the light leaned on nothing) */ [/lean/, 'lean'], [/loiter|wait/, 'idle'],
        [/hail|cab|taxi/, 'hail'], [/cower|panic|hide/, 'cower'], [/rubber|watch|gawk|look/, 'rubberneck'], [/wave|turn_back|block|barric/, 'wave_off'], [/push|cart/, 'push']];
      name = map.find(([r, n]) => r.test(s) && withBag(n, !!T.bag) !== 'no')?.[1] ?? ((a.variant % 4 === 0) ? 'idle_heat' : 'idle');
    }
    let i = idx(name);
    // an action this template didn't bake (CORE_CLIPS + a share of the rest): the nearest it has
    if (i < 0) { const sub: Record<string, string> = { flinch: 'cower', hands_up: 'idle', crouch: 'cower', hold_face: 'idle', walk_back: 'walk_slow', dive: 'stumble', point: 'talk', kneel: 'cower', gawk: 'idle', smoke: 'idle_heat', read: 'idle', sit: 'idle', sit_high: 'sit', lean: 'idle', hail: 'talk', rubberneck: 'idle', watch: 'idle', queue: 'idle', wave_off: 'talk', argue: 'talk', shove: 'talk', details: 'talk', cooloff: 'idle_heat' }; i = idx(sub[name] ?? (name.startsWith('walk') ? 'walk_slow' : 'idle')); }
    if (i !== st.clip) { st.clip = i; if (!T.clips[i].loop) st.phase = 0; else if (T.clips[i].speed === 0) st.phase = (hash2(a.id, i) % 100) / 100; }
    return i >= 0 ? i : 0;
  }

  dispose() {
    this.worker?.terminate();
    for (const st of this.agents.values()) st.near?.dispose();
    for (const t of this.templates) if (t) for (const l of t.lods) l.geo.dispose();
    releaseObject(this.object); this.atlas.dispose(); this.pool?.texture?.dispose(); this.object.removeFromParent();
  }
}
void CROWD_SET;

/** Crowds draw hair opaque: the outermost shell gives the silhouette and colour. */

function cartGeometry(): THREE.BufferGeometry {
  // a garment-district rolling rack: base, two uprights, top bar, hanging dress shapes
  const parts: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); parts.push(g); };
  box(1.1, 0.04, 0.5, 0, 0.12, 0);
  box(0.03, 1.5, 0.03, -0.53, 0.85, 0); box(0.03, 1.5, 0.03, 0.53, 0.85, 0);
  box(1.1, 0.03, 0.03, 0, 1.6, 0);
  for (let i = 0; i < 7; i++) box(0.06, 1.0, 0.36, -0.42 + i * 0.14, 1.05, 0);
  for (const x of [-0.5, 0.5]) for (const z of [-0.22, 0.22]) box(0.06, 0.1, 0.06, x, 0.05, z);
  const merged = mergeGeos(parts);
  merged.rotateY(Math.PI / 2);
  return merged;
}
function mergeGeos(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [], nrm: number[] = [], idx: number[] = [];
  let base = 0;
  for (const g of gs) {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), ix = g.getIndex()!;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nrm.push(n.getX(i), n.getY(i), n.getZ(i)); }
    for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + base);
    base += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setIndex(idx);
  return out;
}
