/**
 * One animated person: meshes (≤ 2 draws), skeleton, animator and procedural layers
 * (foot IK with locking on curbs/stairs/slopes, look-at, hand IK, seat pose).
 * Position is owned by the engine (Rapier controller): set `object.position` each frame and
 * call setLocomotion() with the controller's velocity; the character turns to `heading`.
 */
import type { Look } from './render/perObject';
import { ROOM_PEOPLE, roomLit } from './render/roomPeople';
import { dutyBelt } from './build/dutyBelt';
import { shellCardsSteps } from './build/shellCards';
import { stageTag, tag } from './slice';
import * as THREE from 'three/webgpu';
import { criticalSpring } from '../shared/spring';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { BodyModel } from './body/BodyModel';
import { generateAppearance, dutyFit, type Appearance } from './body/appearance';
import { dropProp, stepDropped, type DroppedProp } from './props/dropped';
import { buildSkeleton } from './body/skeleton';
import { SkirtBones } from './anim/SkirtBones';
import { attachCastProp, PROP_DEFAULT_BONE, type CastPropId } from './props/castProps';
import { beltLook } from './build/belt';
import { outfitSlotColour, outfitSlotPattern, uniformKit, kitFor } from './wardrobe/kits';
import { composeLook, GAMEPLAY_SETS, type LookPiece } from './wardrobe/looks';
import { acquireKit, ensureKits, kitStats, fitGarmentSteps, garmentMeshSteps, readyGarment, releaseKit, requestKit, type GarmentAsset, type GarmentStyle } from './build/rbGarment';
import { generateOutfit, type Outfit, type OutfitContext } from './wardrobe/outfit';
import { scalpHairMesh, scalpCapMeshSteps, hairlineWispsMeshSteps } from './heads/scalpHair';
import { mhHairFor, mhHairMeshSteps, pressUnderHat, strandDepth, frontFeather } from './build/mhHair';
import { KIND } from './build/MeshBuilder';
import { hairOverClothesSteps } from './build/hairOverClothes';
import { NPC_MH_HAIR, requestMhHair } from './build/hairMap';
import { beardMeshSteps, hairMeshSteps, hairSheet, pedSheet } from './hair';
import { BEARDS, earFront } from './hair/beard';
import { NO_JAW, jawShade, beardShade, SHELL_STYLES, acquireHead, headLive, releaseHead, neckColour, stitched, neckProfile, neckSampler, builtNeckSampler, garmentNeckSampler, headFaceExtents, fitHead, headMeshSteps, lashMesh, headWithHairMeshSteps, conformHairToSteps, liftHairOffScalpSteps, type HeadAsset, type HeadMeshOpts, type NeckData } from './heads/rocketbox';
import { PLAIN_NECK, beardOf, carveNeck, type NeckForm } from './face/neck';
import { assemble, type Assembled } from './build/assemble';
import { createSkinnedMeshes, packVertexBuffersSteps, hairSkinnedMeshSteps, toGeometry } from './render/meshes';
import { characterMaterial } from './render/materials';
import { releaseMesh, releaseObject } from './render/release';
import { hashString } from './util/rng';
import { Animator, ACTIONS, GAIT_CLIP, type LocoInput } from './anim/Animator';
import { Meal, type MealMoment, type MealPlace } from './Meal';
import { LEAD_WALK, LEAD_RESTS, LEAD_HABITS, carries } from './anim/walks';
import type { AnimLibrary } from './anim/AnimLibrary';
import { snapRim } from './heads/rimSnap';
import { denseNeck } from './build/neckDense';
import { hideSkinUnderSteps, OLD_SKIN_HIDE } from './build/skinHide';
import { rigSkirt, seatSkirt, OLD_SKIRT, type SkirtRig } from './build/skirtRig';
import { strapOver } from './build/strapOver';
import { clearCollar } from './build/collarClear';
import { FaceActor, type FaceInput } from './face/FaceActor';
import { restOf } from './face/rest';
import { FaceRig, loadFaceShapes, readyShapes } from './face/FaceRig';
import { groomMesh, joinGrooms, readyGroom, type Groom } from './face/groom';
import { cutFor, faceHairFor } from './face/cuts';
import type { ClimbPose } from './anim/Ladder';
import { twoBoneIK, rotateWorld, KNEE_SOFT, alignToNormal, setFootWorld, OLD_ALIGN, worldPos } from './anim/IK';
import { JOINT_INDEX as JI } from './rig';
import { WeaponRig, handProp, aimBroom, type HandPropKind, type CoverState, type WeaponState } from './weaponRig';
import type { WeaponKind } from './build/weapons';

/** Gameplay weapon ids to mesh kinds (by name: snub, revolver, shotgun/coach/pump, sawn, smg/tommy, automatic/pistol). */
export function weaponKindOf(id: string | null): WeaponKind | null {
  if (!id) return null;
  const s = id.toLowerCase();
  if (/fist|unarmed|none|bat|knife|club|pipe/.test(s)) return null;
  if (/snub|detective|bulldog/.test(s)) return 'snub';
  if (/sawn|sawed|coach|double/.test(s)) return 'sawnoff';
  if (/shotgun|pump|riot/.test(s)) return 'shotgun';
  if (/smg|tommy|submachine|grease|machine/.test(s)) return 'smg';
  if (/revolver|service|magnum|\.38|357/.test(s)) return 'revolver';
  return 'pistol';
}

/** disarm(): the held wrist at the start, the gun grip's offset from it, the disarmer's right */
interface DisarmPath { wrist: THREE.Vector3; gunOff: THREE.Vector3; right: THREE.Vector3 }
/** what hangs from the right hand */
const RIGHT_HAND = ['briefcase', 'shoppingBag', 'paperBag', 'umbrella', 'envelope', 'book', 'lunchPail', 'lunchBag', 'rolledPaper', 'parcel', 'coffee'];
/** Some borrowed heads have a bun or ponytail modelled into the scalp itself (Tina's, Carmen's): whatever stands more than a centimetre out
 *  behind a skull's own curve is drawn in to it, under the grown hair. Until those people have heads of their own. */
function flattenBun(geo: THREE.BufferGeometry, eye: number, cx: number) {
  const P = geo.attributes.position as THREE.BufferAttribute; let top = -Infinity, front = -Infinity; for (let v = 0; v < P.count; v++) { const y = P.getY(v), z = P.getZ(v); if (Math.abs(P.getX(v) - cx) < 0.012) { if (y > top) top = y; if (y > eye + 0.04 && y < eye + 0.06) front = Math.max(front, z); } }
  const s = Math.min(1.25, (top - eye) / 0.106), cz = front - 0.095 * s, cy = eye + 0.015 * s; if (!Number.isFinite(s) || !Number.isFinite(cz)) return;
  const hung = new Uint8Array(P.count);
  for (let v = 0; v < P.count; v++) {
    const dx = (P.getX(v) - cx) / (0.086 * s), dy = (P.getY(v) - cy) / s, dz = P.getZ(v) - cz; if (dz > 0) continue;
    const back = dy > -0.06 ? 0.1 * Math.sqrt(Math.max(0, 1 - Math.min(1, dx * dx) - (dy / 0.128) ** 2)) : 0.088 + Math.max(-0.12, dy + 0.06) * 0.45; if (-dz > (back + 0.01) * s) { if (dy < -0.05 || -dz > (back + 0.012) * s) hung[v] = 1; P.setZ(v, cz - back * s); }
  }
  // what stood well clear of the skull or hung below it: its triangles go (the scalp's own skin or the hair's tone is under them)
  const I = geo.index!, keep: number[] = []; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2); if (!(hung[a] || hung[b] || hung[c])) keep.push(a, b, c); }
  if (keep.length < I.count) geo.setIndex(keep);
  P.needsUpdate = true;
}
export interface CharacterDesc { seed: number; archetype?: string; hero?: string; act?: number; overrides?: Record<string, unknown>; /** a cutscene's cast in shot: hero detail on every tier (factory.preloadCine first; on Low the full body, 1024 heads, kits, card hair) */ cine?: boolean }
export type GroundFn = (x: number, z: number) => { y: number; surface?: string } | null;
export interface FootstepEvent { type: 'footstep'; foot: 'l' | 'r'; position: THREE.Vector3; surface: string; speed: number; character: Character }
export interface ContactEvent { type: 'contact'; hand?: string; what?: string; position: THREE.Vector3; character: Character }

export interface CharacterBuild {
  appearance: Appearance;
  outfit: Outfit;
  wardrobeSets?: Record<string, (seed: number) => Outfit>;
}

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _n = new THREE.Vector3(), _m4 = new THREE.Matrix4();
// footIK scratch (lever 3a: the per-frame path allocates nothing; footIK runs to completion per character, so one set is shared)
type FootTarget = { pos: THREE.Vector3; n: THREE.Vector3; q: THREE.Quaternion; w: number; yaw: number | null; fy: number };
const _ikT: Record<'l' | 'r', FootTarget> = { l: { pos: new THREE.Vector3(), n: new THREE.Vector3(), q: new THREE.Quaternion(), w: 1, yaw: null, fy: 0 }, r: { pos: new THREE.Vector3(), n: new THREE.Vector3(), q: new THREE.Quaternion(), w: 1, yaw: null, fy: 0 } };
const _ikTargets: Record<'l' | 'r', FootTarget | null> = { l: null, r: null }, _ikErrs: Record<'l' | 'r', number> = { l: 0, r: 0 };
/** how fast (m/s) a stretched leg lets go of the spot its foot has left */
const GIVE_WAY = 0.75;
const [_ca, _cb, _cc, _cd, _ce, _cf, _cg, _cl, _ct] = Array.from({ length: 9 }, () => new THREE.Vector3()), [_cq, _cq2, _cq3, _cq4] = Array.from({ length: 4 }, () => new THREE.Quaternion()), _cm = new THREE.Matrix4(), _cm2 = new THREE.Matrix4();
const _fp = new THREE.Vector3(), _knee = new THREE.Vector3();
const stepDur = (r: number) => Math.max(0.18, Math.min(0.36, 0.36 - 0.026 * Math.abs(r)));
const OLD_MARKS = typeof location !== 'undefined' && location.search.includes('oldmarks');
const OLD_SWING = typeof location !== 'undefined' && location.search.includes('oldswing');
/** The stock walk swings the arms wide already: with a gait swing of 1.2 and up the hands came to 70% of the height, an arm out into the
 *  next person at a stroll. The same mapping as the crowd's baked rings (crowd/templateBuild.ts crowdSwing), so nobody's walk changes
 *  as they come near. ?oldswing */
const calmSwing = (swing: number) => Math.min(0.85, 0.3 + 0.42 * swing);
const OLD_STANCE = typeof location !== 'undefined' && location.search.includes('oldstance');
const OLD_LOCK = typeof location !== 'undefined' && location.search.includes('oldlock');
const OLD_STAIR = typeof location !== 'undefined' && location.search.includes('oldstair');
const OLD_TURN = typeof location !== 'undefined' && location.search.includes('oldturn');
/** sync spawns wait hidden this long for their kit (?nokithide: shown on our pieces at once, as before) */
const KIT_HIDE_MS = 1500, OLD_KIT_HIDE = typeof location !== 'undefined' && location.search.includes('nokithide');
/** turn stepper thresholds: a planted foot this far (m) or this turned (rad) from its stance steps */
const STEP_POS = 0.08, STEP_YAW = 25 * Math.PI / 180, PIVOT = 38 * Math.PI / 180;
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const _qa = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
/** turns the foot about world up so its heel-to-ball line has this world yaw */
function yawFootTo(foot: THREE.Bone, ball: THREE.Bone, yaw: number) {
  foot.updateMatrixWorld(true);
  const f = worldPos(foot, _v), b = worldPos(ball, _v2);
  const d = wrapA(yaw - Math.atan2(b.x - f.x, b.z - f.z)); if (Math.abs(d) < 1e-4) return;
  // world rotation about up, expressed in the foot's parent frame: q_local' = q_parent^-1 * R * q_parent * q_local
  foot.parent!.getWorldQuaternion(_qa); _qb.setFromAxisAngle(_up, d);
  foot.quaternion.premultiply(_qc.copy(_qa).invert().multiply(_qb).multiply(_qa));
  foot.updateMatrixWorld(true);
}

/** vehicles' Horse.anchors() (world space): what a rider needs of it */
export interface RideAnchors { saddle: THREE.Matrix4 | null; stirrupL?: THREE.Vector3 | null; stirrupR?: THREE.Vector3 | null; bitL?: THREE.Vector3 | null; bitR?: THREE.Vector3 | null }

/** The rider's (or anyone's) right with +y up: fwd × up = (-fwd.z, 0, fwd.x). (fwd.z, 0, -fwd.x) is the LEFT; with it the
 * mounted rider's forearms crossed and each hand took the opposite rein (vehicles' Horse test, oversight). */
export function rightOf(fwd: { x: number; z: number }): THREE.Vector3 { return new THREE.Vector3(-fwd.z, 0, fwd.x).normalize(); }

/** Full-body clips that sit the character down (their hips are kept over the root: see the pose application). */
export const SIT_CLIP = /^(Sitting_|sit_)/;
/** seated: the hips this far behind the seat point (m), and the recline per bone (rad; + leans back), the neck and head
 * turning the other way so the head ends upright (tools/characters/scratch/sitprobe.ts measured the clips) */
/** rad a meter the nose goes down as the head comes up: judged, half a degree a centimeter, a place some 1.1 m ahead. ?oldnod */
const NOD = 0.87, OLD_NOD = typeof location !== 'undefined' && location.search.includes('oldnod');
const SIT_BACK = 0.11;
/** sitting down: the feet stand this far ahead of the seated body's root (m); onto a counter's stool: turned this far from the counter (150 degrees: the knees pass the next stool's edge, his back is to the seat) */
export const SIT_AHEAD = 0.36, STOOL_TURN = 2.62;
/** the finger bones that close round a grip (gripHand) */
const _flat = new THREE.Quaternion();
const GRIP_JOINTS: { l?: number[]; r?: number[] } = {};
const SIT_RECLINE: [number, number][] = [[JI.spine_01, -0.2], [JI.spine_02, -0.2], [JI.spine_03, -0.17], [JI.neck_01, 0.26], [JI.Head, 0.2]];

/** Foot IK ignores ground hits more than this above the character's base (m). */
export const FOOT_IK_MAX_STEP = 0.45;

const _lq = new THREE.Quaternion(), HEAD_TIP = typeof location !== 'undefined' && location.search.includes('headtip');

const MH_HAIR_OUT = -(typeof location !== 'undefined' && location.search.includes('hairout=') ? +new URLSearchParams(location.search).get('hairout')! : 3) / 1000;
/** our neck's reach above a baked (ICT) head's seam ring, tucked under its neck (m; ?ictband= mm). 10 mm with assemble's
 *  level top (board 148: at 22 mm, now that the top is no longer cut low in steps, our neck stood out of the head's
 *  narrower neck under the chin as a flat slab; ?oldnecktop restores 22 with the stepped cut) */
const ICT_BAND = (typeof location !== 'undefined' && location.search.includes('ictband=') ? +new URLSearchParams(location.search).get('ictband')! : typeof location !== 'undefined' && location.search.includes('oldnecktop') ? 22 : 10) / 1000;
const NECK_SHADE = typeof location !== 'undefined' && location.search.includes('neckshade=') ? +new URLSearchParams(location.search).get('neckshade')! : 0.015;
/** the lowest point of a garment */
const hemOf = (P: Float32Array) => { let y = Infinity; for (let i = 1; i < P.length; i += 3) if (P[i] < y) y = P[i]; return y; };
const NO_FACE = typeof location !== 'undefined' && location.search.includes('noface'), FACE_HAIR = /^groomFace$|brow|beard|moust|shell/i;
const UNDER_HEAD = new Set(['lead_teddy_ict_a']);
/** how far the eyes go by themselves before the head comes along (rad); how fast it comes (1/s: about half a second for a turn) */
const GAZE_EYES = 0.19, GAZE_HEAD = 8;
/** the most the hips are raised to straighten the leg somebody stands on (m) */
const STAND_UP = 0.035;
/** the fastest a knee bends with the foot in the air (rad a second), about twice what people's do */
const KNEE_FAST = 14;
export class Character {
  readonly object = new THREE.Group();
  desc: CharacterDesc;
  appearance: Appearance;
  outfit: Outfit;
  lod: number;
  private model: BodyModel;
  private lib: AnimLibrary;
  private asm!: Assembled;
  private bones!: THREE.Bone[];
  private skeleton!: THREE.Skeleton;
  /** loose cloth below the hips on spring bones (dress and coat skirts; anim/SkirtBones.ts) */
  skirt: SkirtBones | null = null;
  /** the body mesh's own skirt (build/skirtRig.ts): on its bones, or on the legs while seated */
  private skirtSeat: { rig: SkirtRig; geo: THREE.BufferGeometry; sit: boolean; hung: { j: Uint16Array; w: Float32Array } } | null = null;
  garmentFit: { ms: number; pushed: number; maxPush: number } | null = null;
  private meshes: THREE.SkinnedMesh[] = [];
  private restPelvis!: [number, number, number];
  animator!: Animator;
  private loco: LocoInput = { velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' };
  private yaw = 0;
  private lookTarget: THREE.Vector3 | null = null;
  private handTargets: Record<'l' | 'r', THREE.Vector3 | null> = { l: null, r: null };
  private handW: Record<'l' | 'r', number> = { l: 1, r: 1 };
  private seat: THREE.Matrix4 | null = null;
  private listeners: Record<string, ((e: any) => void)[]> = {};
  private ground: GroundFn | null = null;
  private footLock: Record<'l' | 'r', { pos: THREE.Vector3; w: number; was: boolean; yaw: number; len: number; /** left over at release */ ox: number; oz: number; /** a step in flight, as drawn last */ sx: number; sz: number; sy: number; lift: number; step: { t: number; dur: number; from: THREE.Vector3; fromYaw: number } | null }> = { l: { pos: new THREE.Vector3(), w: 0, was: false, yaw: 0, len: 0, ox: 0, oz: 0, sx: 0, sz: 0, sy: 0, lift: 0, step: null }, r: { pos: new THREE.Vector3(), w: 0, was: false, yaw: 0, len: 0, ox: 0, oz: 0, sx: 0, sz: 0, sy: 0, lift: 0, step: null } };
  /** turn stepper weight (0 walking, 1 standing) and time since the last foot landed */
  private standW = 0; private sinceStep = 1; private sinceTurn = 9; private lastYawIK = 0; private yawRateIK = 0; private turnFoot: 'l' | 'r' | null = null; private sinceTurnStart = 1;
  private pelvisDrop = 0;
  private sitBlend = 0;
  /** Step smoothing: autostep moves the capsule instantly; the body absorbs it and springs back. */
  stepSmoothing = true;
  private stepOff = 0; private stepVel = 0; private lastRootY: number | null = null;
  private stairT = 0; private stairRise = 0; private stairSign = 0; private lastStepAt = -10; private clock = 0;
  private wardrobeSets: CharacterBuild['wardrobeSets'];
  private outfitCtx?: Partial<OutfitContext>;
  /** CPU time of the last update (ms), for budgets. */
  lastUpdateMs = 0;
  private rbFit: ReturnType<typeof fitHead> | null = null;
  private rbNeck: ReturnType<typeof neckProfile> | null = null;
  private prebuiltHead: { joints: Float32Array; neck: NeckData } | null = null;
  readonly stats = { tris: 0, hairTris: 0, draws: 0, buildMs: 0 };

  constructor(model: BodyModel, lib: AnimLibrary, desc: CharacterDesc, opts: { lod: number; build?: CharacterBuild; outfitCtx?: Partial<OutfitContext>; heat?: number; prebuilt?: Assembled; appearance?: Appearance; outfit?: Outfit; prebuiltHead?: { joints: Float32Array; neck: NeckData }; /** factory.spawnAsync: build later, in stages (buildAsync) */ deferBuild?: boolean }) {
    this.model = model; this.lib = lib; this.desc = desc; this.lod = opts.lod;
    void this.lib;
    // the library head this character draws: held while it lives (an evicted head's maps go when nobody holds it); one the
    // library already disposed can't be drawn: our generated head instead
    { const rb = desc.overrides?.rbHead as HeadAsset | false | undefined;
      if (rb && !headLive(rb)) { console.warn(`[characters] ${desc.hero ?? 'ped'}: head ${rb.id} was released before this build: our generated head`); const { rbHead: _r, headTint: _t, ...rest } = desc.overrides!; void _r; void _t; this.desc = desc = { ...desc, overrides: rest }; opts = { ...opts, prebuiltHead: undefined }; }
      else if (rb) { acquireHead(rb); this.headHeld = rb; } }
    this.appearance = (opts.build?.appearance ?? (opts as { appearance?: Appearance }).appearance) ?? generateAppearance(desc.seed);
    this.outfit = (opts.build?.outfit ?? (opts as { outfit?: Outfit }).outfit) ?? generateOutfit(desc.seed ^ 0x5bd1e995, { sex: this.appearance.sex, age: this.appearance.age, archetype: desc.archetype, ...opts.outfitCtx });
    // police and guards: the heaviest tenth trimmed (body/appearance.ts dutyFit); a passed-in appearance is taken as given
    if (!(opts.build?.appearance ?? (opts as { appearance?: Appearance }).appearance)) this.appearance = dutyFit(this.appearance, this.outfit.uniform);
    if (typeof location !== 'undefined' && location.search.includes('nohat')) this.outfit = { ...this.outfit, hat: null }; // (debug: hair under hats)
    if (typeof location !== 'undefined' && location.search.includes('hairdbg')) console.log('CHAR HAIRDBG', desc.archetype, JSON.stringify(this.appearance.hair));
    // generated uniforms close up (LOD 0-1) wear their modelled kit where one exists and is loaded (not on Low): wardrobe/kits.ts
    if (!opts.build?.outfit && this.outfit.uniform && this.outfit.modelled === undefined && this.lod <= 1) { const k = uniformKit(this.outfit, this.appearance.sex); this.uniformWant = k && !requestKit(k.id) ? k : null; if (k && readyGarment(k.id)) this.outfit = { ...this.outfit, modelled: { id: k.id, keep: k.keep, style: k.style } }; }
    // street people from a seed wear their kit too (the crowd's own builds say so in the outfit they pass)
    if (!opts.build?.outfit && !(opts as { outfit?: Outfit }).outfit && !this.outfit.uniform && this.outfit.modelled === undefined && this.lod <= 1 && desc.overrides?.rbGarment === undefined) { const k = kitFor(this.outfit, this.appearance.sex, desc.seed); if (k) this.outfit = { ...this.outfit, modelled: { id: k.id, keep: k.keep, style: k.style } }; }
    // evaluation: a substituted Rocketbox head sets the body's skin tone to match its texture
    const toneOv = desc.overrides?.skinTone as string | undefined;
    if (toneOv) { const t = toneOv; const l = ['1', '3', '5'].map((i) => parseInt(t.slice(+i, +i + 2), 16) / 255); const lum = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; this.appearance = { ...this.appearance, skin: { ...this.appearance.skin, tone: t, melanin: Math.min(1, Math.max(0, 1 - lum * 1.6)) } }; }
    // desc.overrides.hair / facialHair: appearance overrides (tests, cast tweaks)
    if (desc.overrides?.hair) this.appearance = { ...this.appearance, hair: { ...this.appearance.hair, ...(desc.overrides.hair as object) } };
    if (desc.overrides?.facialHair) this.appearance = { ...this.appearance, facialHair: desc.overrides.facialHair as Appearance['facialHair'] };
    // desc.overrides: shallow per-slot outfit overrides, e.g. { shoes: { kind: 'pump' } } (tests, cutscenes)
    this.applyOutfitOverrides();
    this.outfitCtx = opts.outfitCtx;
    this.wardrobeSets = opts.build?.wardrobeSets;
    this.object.name = `character:${desc.hero ?? desc.archetype ?? 'ped'}:${desc.seed}`; this.object.userData.melanin = this.appearance.skin.melanin;   // (roomLight.ts)
    // named characters' pipelines jump the engine's link queue (src/render/asyncLinks.ts userData.linkPriority; ignored where absent)
    if (desc.hero) this.object.userData.linkPriority = 1;
    this.prebuiltHead = opts.prebuiltHead ?? null;
    this.heat0 = opts.heat ?? 0.6;
    // deferBuild (factory.spawnAsync): the build runs later in stages (buildAsync), each its own task
    if (opts.deferBuild) { this.deferredPrebuilt = opts.prebuilt; this.deferred = opts.prebuilt ? this.buildSteps(opts.prebuilt) : null; this.deferredPending = true; return; }
    this.build(opts.prebuilt);
    this.afterBuild();
  }

  private deferred: Generator<void> | null = null;
  /** kits load on demand (build/rbGarment.ts requestKit): a uniform kit asked for but not loaded yet, the kit this build
   *  draws (held against the pool's eviction) and the one a build went without (rebuilt with it once it lands) */
  private uniformWant: ReturnType<typeof uniformKit> | null = null;
  private kitHeld: string | null = null;
  private kitWait: string | null = null;
  private disposed = false;
  private headHeld: HeadAsset | null = null;
  private staging = false;
  /** the kits this character's outfit wants (spawnAsync loads them before the build) */
  wantedKits(): string[] { return [this.outfit.modelled?.id, this.uniformWant?.id].filter((x): x is string => !!x); }
  /** takes up a uniform kit that has loaded since the constructor; true if the outfit changed */
  adoptKits(): boolean {
    const k = this.uniformWant;
    if (!k || !readyGarment(k.id) || this.outfit.modelled !== undefined) return false;
    this.uniformWant = null; this.outfit = { ...this.outfit, modelled: { id: k.id, keep: k.keep, style: k.style } };
    return true;
  }
  /** a build drew our pieces for want of a kit: rebuild with it when it lands (if this outfit still wants it) */
  private waitForKit(id: string) {
    if (this.kitWait === id) return;
    this.kitWait = id;
    // a character never yet seen (a sync spawn) stays hidden until its kit lands, up to KIT_HIDE_MS (oversight: a late swap
    // beats an invisible character); one already on screen (a wardrobe change) keeps our pieces until then
    if (!this.everShown && !OLD_KIT_HIDE) this.kitHideUntil = performance.now() + KIT_HIDE_MS;
    void ensureKits([id]).then(() => {
      const show = () => { this.kitHideUntil = 0; };
      if (this.disposed || this.kitWait !== id || this.deferredPending || this.staging) { if (this.kitWait === id) this.kitWait = null; show(); return; }
      this.kitWait = null;
      const adopted = this.adoptKits();
      if (!readyGarment(id) || (!adopted && this.outfit.modelled?.id !== id)) { show(); return; }
      this.build(); this.applyHands(); show();
    });
  }
  /** performance.now() until which the character is hidden for its kit (0: shown); set once it has been drawn */
  private kitHideUntil = 0; private everShown = false; private hiddenForKit = false;
  private deferredPending = false;
  private deferredPrebuilt: Assembled | undefined;
  /** What the build worker needs to assemble this body exactly as build() would (final appearance and outfit after the
   *  overrides, the head's fit metadata, the garment kit's options): plain, cloneable data */
  /** the strand hair LOD only for heroes and cast (a substituted head): a generic NPC rarely gets the close-up that draws it,
   *  and undrawn it never freed (perf: 74 MB on the High route) */
  /** authored MakeHuman hair for a generated head at LOD 0-1 (build/hairMap.ts; oversight on board 132): its id once
   *  loaded (asking for it starts the load; until then our shells and cards) */
  private get npcMhHair(): string | null {
    if (!NPC_MH_HAIR || this.lod > 1 || this.desc.hero || this.desc.overrides?.rbHead || this.desc.overrides?.ourHair) return null;
    const id = mhHairFor(this.appearance.hair.style, this.appearance.sex < 0.5, !!this.outfit.glasses);
    return id && requestMhHair(id) && readyGarment(id) ? id : null;
  }
  private get noStrands() { return !(this.desc.hero || this.desc.overrides?.rbHead || (typeof location !== 'undefined' && location.search.includes('npcstrands'))); }
  assembleRequest() {
    const rb = this.desc.overrides?.rbHead as HeadAsset | undefined;
    const gar = this.garmentAsset();
    const mg = gar ? (gar.meta.kind === 'mh' ? { mhHide: gar.hide, hung: !!gar.hung, openNeck: gar.meta.hang !== undefined, keepSlots: (this.desc.overrides?.keepSlots as number[] | undefined) ?? this.outfit.modelled?.keep ?? [], clipKeptAbove: /coat/.test(gar.meta.id), keepShape: true } : { noGarments: true, keepShape: true }) : {};
    if (this.desc.cine) (mg as { cards?: boolean }).cards = true; // card hair on any tier (cutscene cast)
    const meta = rb?.meta as (HeadAsset['meta'] & { packed?: boolean }) | undefined;
    return { appearance: this.appearance, outfit: this.outfit, lod: this.lod, ictBand: ICT_BAND, keepHair: !!this.desc.overrides?.ourHair, mg: { ...mg, ...(!rb && this.npcMhHair ? { noScalpHair: true, keepShape: true } : {}), noStrands: this.noStrands },
      head: meta ? { landmarks: meta.landmarks, neckMinY: meta.neckMinY, neckRing: meta.neckRing, face: meta.face, packed: stitched(meta) } : null };
  }
  private heat0 = 0.6;
  /**
   * Runs a deferred build in stages with a yield to the event loop between them (assemble; skeleton and body meshes;
   * the head; its hair; the garment kit), then finishes construction. Resolves false if `signal` aborted first (the
   * character is then disposed). perf: a cast spawn was one ~190 ms task.
   */
  async buildAsync(signal?: AbortSignal, remote?: (req: ReturnType<Character['assembleRequest']>) => Promise<{ asm: Assembled; head: { joints: Float32Array; neck: NeckData | null } | null }>): Promise<boolean> {
    if (!this.deferredPending) return true;
    this.deferredPending = false;
    // the body and garments assembled in the build worker (factory.spawnAsync): the heaviest stage leaves the main thread
    if (!this.deferred && remote) {
      // a worker that fails, errors or stalls must not lose the character (P0: Mayhew never appeared): the same build on
      // the main thread instead, with a loud warning
      const r = await remote(this.assembleRequest()).catch((e) => { console.warn(`[characters] ${this.object.name}: worker assemble failed (${(e as Error)?.message ?? e}); building on the main thread`); return null; });
      if (signal?.aborted) { this.dispose(); return false; }
      if (r) { this.prebuiltHead = r.head ? { joints: r.head.joints, neck: r.head.neck as NeckData } : null; this.deferred = this.buildSteps(r.asm); }
    }
    const it = this.deferred ?? this.buildSteps(this.deferredPrebuilt);
    this.deferred = null;
    const stages: number[] = [], tags: string[] = [];
    // the tag is module-wide (several builds interleave): cleared before each slice, this build's last one if unset
    let last = 'body';
    const step = () => { tag(''); return it.next(); };
    // stages share a task up to SLICE_MS and the build always yields between slices: finishing "in one task" past a deadline
    // blocked the main thread for tens of seconds on SwiftShader with several builds past it at once (engine 4f9f6196: the
    // castReady poll starved, the card cap missed; 9.4 blocker). The starvation that deadline answered (Mayhew 170 s: one
    // stage per setTimeout(0), each waiting behind a slow frame) is answered by the yield itself: scheduler.yield() /
    // a MessageChannel post resumes ahead of timers and doesn't take the 4 ms nested-timer clamp.
    const SLICE_MS = 6, t0 = performance.now();
    let slice = t0, warned = false;
    this.staging = true;
    try {
    for (let t = performance.now(), r = step(); !r.done; t = performance.now(), r = step()) {
      stages.push(+(performance.now() - t).toFixed(1)); last = stageTag || last; tags.push(last);
      const now = performance.now();
      if (now - slice < SLICE_MS) continue;
      if (!warned && now - t0 > BUILD_DEADLINE_MS) { warned = true; console.warn(`[characters] ${this.object.name}: staged build still running after ${BUILD_DEADLINE_MS} ms (sliced, ${stages.length} stages so far)`); }
      await yieldTask(); slice = performance.now();
      if (signal?.aborted) { this.dispose(); return false; }
    }
    } finally { this.staging = false; }
    const ta = performance.now(); this.afterBuild(); stages.push(+(performance.now() - ta).toFixed(1));
    (this.stats as { stagesMs?: number[]; stagesTag?: string[] }).stagesMs = stages;
    (this.stats as { stagesTag?: string[] }).stagesTag = [...tags, 'afterBuild'];
    // every staged build's worst single stage (a task it can't split), for load probes (__charBuilds; newgame.ts prints them)
    { let mi = 0; for (let i = 1; i < stages.length; i++) if (stages[i] > stages[mi]) mi = i;
      const g = globalThis as { __charBuilds?: unknown[] }; (g.__charBuilds ??= []).push({ name: this.object.name, at: Math.round(performance.now()), stages: stages.length, maxMs: stages[mi], maxTag: [...tags, 'afterBuild'][mi], totalMs: Math.round(performance.now() - t0) }); }
    return true;
  }

  private afterBuild() {
    const formal = !!this.outfit.outer && (this.outfit.outer.kind === 'suitJacket' || this.outfit.outer.kind === 'sportCoat') || !!this.outfit.tie;
    this.animator = new Animator(this.lib, this.restPelvis, { stride: this.appearance.gait.stride, swing: OLD_SWING ? this.appearance.gait.swing : calmSwing(this.appearance.gait.swing), bounce: this.appearance.gait.bounce, slump: this.appearance.slump, age: this.appearance.age, heat: this.heat0, formal, girth: armGirth(this.appearance), weight: this.appearance.body.macro.weight, sex: this.appearance.sex > 0.5 ? 'm' : 'f', carry: carries(this.outfit.props), skirt: this.outfit.dress || this.outfit.bottom.kind === 'skirt', rest: { seed: hashString(`${this.desc.hero ?? ''}${this.desc.seed}`) >>> 3, shift: true } });
    // the leads' own walks, and the cast's from their sheets' words (cast.ts); the two with a cane wait for the cane
    { const g = (this.appearance.gait as { walk?: string }).walk, w = LEAD_WALK[this.desc.hero ?? ''] ?? (g === 'walk_cane_r' ? 'walk_limp_r' : g); if (w) this.animator.setWalk(w);
      // an officer on his beat: hands behind his back or loose at his sides, and so he stands
      else if (this.outfit.uniform === 'police') { if (this.desc.seed % 5 < 3 && this.lib.byName.has('walk_handsback')) this.animator.setWalk('walk_handsback'); this.animator.restNames = this.desc.seed & 1 ? ['rest_behind', 'rest_plain', 'rest_behind'] : ['rest_plain', 'rest_behind']; } if (LEAD_RESTS[this.desc.hero ?? '']) this.animator.restNames = LEAD_RESTS[this.desc.hero!]; this.animator.ownHabit = LEAD_HABITS[this.desc.hero ?? ''] ?? ''; }
    // idle_pockets / idle_hands_behind need a hand-placement pass before they're used by default
    this.animator.setRestJoints(this.asm.joints);
    this.applyHands();
  }

  private build(prebuilt?: Assembled) { for (const _ of this.buildSteps(prebuilt)) void _; }

  private *buildSteps(prebuilt?: Assembled): Generator<void> {
    const t0 = performance.now();
    if (prebuilt) {
      this.asm = prebuilt;
      const rb = this.desc.overrides?.rbHead as HeadAsset | undefined;
      if (rb && this.prebuiltHead) {
        this.rbFit = fitHead(rb, this.prebuiltHead.joints);
        // ICT heads stitch onto our neck (profile measured in the build worker)
        this.rbNeck = stitched(rb.meta) ? neckSampler(this.prebuiltHead.neck) : null;
      }
    }
    else {
      const shape = this.model.evaluate({ ...this.appearance.body, ...(this.desc.overrides?.rbHead ? { headOwn: 1 } : {}), stature: this.appearance.stature });
      const rb = this.desc.overrides?.rbHead as HeadAsset | undefined;
      this.rbFit = rb ? fitHead(rb, shape.joints) : null;
      // ICT heads (packed): our body keeps its own neck and the head's neck is stitched onto it.
      // Pulling our neck in to ICT's thinner neck left a lit ledge above the collar where the skin
      // flared back out to the shoulders. Rocketbox heads keep the body-side conform.
      const ict = !!(rb && stitched(rb.meta));
      const gar = this.garmentAsset();
      const mg = gar ? (gar.meta.kind === 'mh' ? { mhHide: gar.hide, hung: !!gar.hung, openNeck: gar.meta.hang !== undefined, keepSlots: (this.desc.overrides?.keepSlots as number[] | undefined) ?? this.outfit.modelled?.keep ?? [], clipKeptAbove: /coat/.test(gar.meta.id), keepShape: true } : { noGarments: true, keepShape: true }) : {};
    if (this.desc.cine) (mg as { cards?: boolean }).cards = true; // card hair on any tier (cutscene cast)
      this.asm = assemble(this.model, shape, this.appearance, this.outfit, this.lod, false, this.rbFit ? { headCutY: this.rbFit.cutY, headRing: this.rbFit.ringY, ...(ict ? { headBand: ICT_BAND, neckPull: { ringR: this.rbFit.ringR, axis: this.rbFit.neckAxis } } : { headRingR: this.rbFit.ringR, headAxis: this.rbFit.neckAxis }), keepHair: !!this.desc.overrides?.ourHair, headFace: headFaceExtents(rb!, this.rbFit), ...(ict && this.desc.overrides?.ourHair ? { keepShape: true } : {}), ...mg, noStrands: this.noStrands } : { ...mg, ...(this.npcMhHair ? { noScalpHair: true, keepShape: true } : {}), noStrands: this.noStrands });
      this.rbNeck = ict && this.rbFit ? neckProfile(this.asm.fitBody?.pos ?? shape.pos, shape.joints, this.rbFit.neckBottom - 0.012, this.rbFit.neckBottom + 0.08, this.rbFit.ringY) : null;
    }
    yield; // (assemble done)
    for (const m of this.meshes) releaseMesh(m);
    const { bones, skeleton, root } = buildSkeleton(this.asm.joints);
    this.bones = bones; this.skeleton = skeleton;
    // a rebuild (wardrobe change) replaces the bones: re-equip the weapon on the new ones
    if (this.wrig) { const k = this.wrig.def?.kind ?? null, st = this.wrig.state, cover = this.wrig.cover; this.wrig.dispose(); this.wrig = null; if (k) { this.rig().setWeapon(k); this.rig().cover = cover; if (st === 'drawn' || st === 'drawing') void this.rig().draw(); } }
    const rb = this.desc.overrides?.rbHead as HeadAsset | undefined;
    // packed (ICT) heads draw on their own; with the sheet's hair (the cast's own identities) our hair is conformed to the
    // head's scalp and drawn beside it (the merged head+hair draw reads Rocketbox textures only)
    const packedRB = !!(rb && (rb.meta as { packed?: boolean }).packed);
    // grown hair (hair/index.ts): on this head's own scalp, in place of every older path
    // (a cast body without a head of its own, as Low's play has them, grows it on our generated head)
    const ped = !this.desc.hero && this.lod <= 1, grown = !rb || this.rbFit ? hairSheet(this.desc.hero) ?? (ped ? pedSheet(this.appearance.hair, this.appearance.sex < 0.5) : null) : null;
    const passer = !this.desc.hero && !!rb && /^ict_/.test(rb.id);
    // a 1974 cut grown on the head's own scalp (face/groom.ts); ?oldcuts: the hair before it
    const pick = !grown && packedRB && this.rbFit && this.lod <= 1 ? cutFor(this.desc.hero ?? (passer && !SHELL_STYLES.has(this.appearance.hair.style) ? '' : undefined), this.appearance) : null, groom = pick ? readyGroom(pick.cut) : null, shapes = groom ? readyShapes() : null, cutOn = !!(pick && groom && shapes);
    const sepHair = !grown && !cutOn && !!(packedRB && this.rbFit && this.desc.overrides?.ourHair && this.asm.hair);
    const merge = !grown && !packedRB && !!(rb && this.rbFit && this.desc.overrides?.ourHair && this.asm.hair);
    // a finer neck where a written head sits on it: twice halved for the cast, once for a passer-by near you. ?coarseneck
    if (packedRB && this.rbFit && this.lod === 0 && !(typeof location !== 'undefined' && location.search.includes('coarseneck')) && !(this.asm.main as { dense?: boolean }).dense) {
      const F = this.rbFit, L = rb!.meta.landmarks, e = F.map(L.LEye[0], L.LEye[1], L.LEye[2]), y1 = e[1] + this.asm.lift - 0.1 * F.s, zc = F.map(L.Head[0], L.Head[1], L.Head[2])[2]; (this.asm.main as { dense?: boolean }).dense = true;
      for (let k = this.desc.hero ? 2 : 1, d = 0.2; k > 0; k--, d -= 0.03) this.asm.stats.tris += denseNeck(this.asm.main, KIND.skin, (x, y, z) => y < y1 && y > y1 - d && Math.abs(x) < 0.11 && z > zc - 0.09);
    }
    // a skirt drawn in the body's own mesh (the near ring's kits and our pieces): on skirt bones of its own (build/skirtRig.ts)
    this.skirt?.skeleton.dispose(); this.skirt = null;
    const rig = this.outfit.bottom.kind === 'skirt' && !OLD_SKIRT && !this.garmentAsset() ? rigSkirt(this.asm.main, this.asm.joints, 'near', this.asm.hang) : null;
    if (rig) { const pj = JI.pelvis * 3, J = this.asm.joints, pv = rig.skin.pivot; this.skirt = new SkirtBones(bones, skeleton, [pv[0] - J[pj], pv[1] - J[pj + 1], pv[2] - J[pj + 2]], rig.skin, 0, rig.slots, rig.low); }
    const { main, hair: hair0 } = createSkinnedMeshes(this.asm.main, (grown && !this.asm.scalpless) || merge || sepHair || cutOn ? null : this.asm.hair, this.skirt?.skeleton ?? skeleton, root);
    this.skirtSeat = rig ? { rig, geo: main.geometry, sit: false, hung: { j: new Uint16Array(rig.seated.j.length), w: new Float32Array(rig.seated.w.length) } } : null;
    let hair = hair0;
    // the neck seam: below the head's stitch our body skin is pinker and glossier than the head's neck texture (a
    // visible band under the collar in close-ups). Over the 12 cm below the stitch, take the head's neck colour
    // (neckColour) and shed our redness and sheen.
    if (rb && this.rbFit) {
      const g = main.geometry, P = g.attributes.position, A = g.attributes.cA, B = g.attributes.cB, M1 = g.attributes.m1, M0 = g.attributes.m0;
      // (packed heads: the band also sheds our skin detail, materials.ts neckBand; ?oldneckband: colour only)
      const band = !(typeof location !== 'undefined' && location.search.includes('oldneckband'));
      const tint = (this.desc.overrides?.headTint as [number, number, number] | undefined) ?? [1, 1, 1];
      const nl = neckColour(rb, this.appearance.skin.tone, tint);
      const y1 = this.rbFit.neckBottom + this.asm.lift, y0 = y1 - 0.12;
      if (A && B && M1 && nl.every(Number.isFinite)) for (let v = 0; v < P.count; v++) {
        if (M1.getX(v) !== 0) continue; // skin only
        const y = P.getY(v); if (y < y0) continue;
        const w = Math.min(1, (y - y0) / (y1 - y0)), ws = w * w * (3 - 2 * w), jaw = 1 - NECK_SHADE * Math.max(0, Math.min(1, (y - y1 + 0.045) / 0.045)); // (jaw: the head's own neck lies in the shade its jaw is baked with; ours eases out of it)
        A.setXYZ(v, (A.getX(v) + (nl[0] - A.getX(v)) * ws) * jaw, (A.getY(v) + (nl[1] - A.getY(v)) * ws) * jaw, (A.getZ(v) + (nl[2] - A.getZ(v)) * ws) * jaw);
        B.setX(v, B.getX(v) * (1 - ws)); M1.setW(v, M1.getW(v) * (1 - 0.7 * ws));
        if (band && M0 && M0.getW(v) <= 0) M0.setW(v, -ws);
      }
      if (A) A.needsUpdate = true; if (B) B.needsUpdate = true; if (M1) M1.needsUpdate = true; if (band && M0) M0.needsUpdate = true;
    }
    if (hair) hair.name = 'hair';
    this.meshes = hair ? [main, hair] : [main];
    yield; // (skeleton and body meshes)
    // a generated head built without its scalp hair (asm.scalpless): the authored hair, fitted to this body like the garments
    // (our head is MakeHuman's, so it sits on the scalp without a conform), pressed under a hat, with its root-to-tip depth
    if (!rb && !grown && this.asm.scalpless && this.asm.fitBody) {
      const hid = mhHairFor(this.appearance.hair.style, this.appearance.sex < 0.5, !!this.outfit.glasses), mg3 = hid ? readyGarment(hid) : undefined;
      if (mg3) {
        tag('npc hair fit');
        const fit = yield* fitGarmentSteps(mg3, { ...this.asm.fitBody, skinJ: this.model.skinJ, skinW: this.model.skinW }, {});
        yield; // (npc hair fit)
        const lp = Float32Array.from(fit.pos); for (let v = 0; v < lp.length / 3; v++) lp[v * 3 + 1] += this.asm.lift;
        if (this.outfit.hat) pressUnderHat(lp, this.asm.main, JI.Head, KIND.cloth, main.geometry.attributes.position as unknown as { array: Float32Array; needsUpdate: boolean });
        // the head's skin, for the depth from the scalp
        const M = this.asm.main, hv: number[] = [];
        for (let v = 0; v < M.position.length / 3; v++) if (Math.round(M.m1[v * 4]) === KIND.skin && M.skinIndex[v * 4] === JI.Head && M.skinWeight[v * 4] > 0.6) hv.push(M.position[v * 3], M.position[v * 3 + 1], M.position[v * 3 + 2]);
        tag('npc hair mesh');
        const mh = yield* mhHairMeshSteps(mg3, fit, lp, this.appearance.hair.color, this.appearance.hair.grey, skeleton, main.bindMatrix, hv.length > 300 ? strandDepth(lp, Float32Array.from(hv)) : undefined, frontFeather(lp, [this.asm.face.headCenter[0], this.asm.face.browY + this.asm.lift, this.asm.face.headCenter[2]]));
        mh.name = 'hairMH';
        this.meshes.push(mh);
        yield; // (npc hair mesh)
      }
    }
    if (!rb && (grown || (this.lod <= 1 && BEARDS.test(this.appearance.facialHair)))) {
      const M = this.asm.main, ff = this.asm.face, up = this.asm.lift, H = JI.Head, skin = (v: number) => { if (Math.round(M.m1[v * 4]) !== KIND.skin) return false; let w = 0; for (let c = 0; c < 4; c++) if (M.skinIndex[v * 4 + c] === H) w += M.skinWeight[v * 4 + c]; return w > 0.4; };
      const opt = { seed: this.desc.seed, skeleton, bindMatrix: main.bindMatrix, headJ: H, neckJ: JI.neck_01, press: this.outfit.hat ? (p: Float32Array) => { pressUnderHat(p, M, H, KIND.cloth); } : undefined }, views: ((r: unknown, c: THREE.Camera) => void)[] = [];
      if (grown) {
        tag('grown hair'); const kind = new Uint8Array(M.vertexCount); for (let v = 0; v < kind.length; v++) kind[v] = skin(v) ? 0 : 1; yield;
        const gh = yield* hairMeshSteps({ pos: M.position, idx: M.index, skinIdx: M.index.length, kind, eyeY: (ff.eyeL[1] + ff.eyeR[1]) / 2 + up, centre: [ff.headCenter[0], ff.headCenter[1] + up, ff.headCenter[2]] }, grown, { ...opt, lite: this.lod >= 2, ped }); this.meshes.push(...gh.meshes); this.asm.hairNear = null; views.push(gh.view); yield;
      }
      if (this.lod <= 1 && BEARDS.test(this.appearance.facialHair)) {
        tag('beard'); const b = yield* beardMeshSteps({ pos: M.position, nrm: M.normal, idx: M.index, skinJ: M.skinIndex, skinW: M.skinWeight, skin: (v) => Math.round(M.m1[v * 4]) === KIND.skin, face: ff, lift: up }, { kind: this.appearance.facialHair, color: this.appearance.facialHairColor, grey: Math.min(1, this.appearance.hair.grey * 1.15), coily: this.appearance.hair.texture > 0.6 }, { ...opt, press: undefined });
        if (b) { this.meshes.push(...b.meshes); views.push(b.view); } yield;
      }
      if (views.length) { const br = main.onBeforeRender; main.onBeforeRender = (r, sn, cam, ...rest) => { br.call(main, r, sn, cam, ...rest); for (const f of views) f(r, cam); }; }
    }
    // ICT: weld onto our neck as built (?shapeneck: the shape profile, the old stitch)
    tag('neck samplers');
    const neckS = this.rbNeck && this.rbFit && rb && stitched(rb.meta) && !(typeof location !== 'undefined' && location.search.includes('shapeneck')) ? builtNeckSampler(this.asm.main, this.asm.lift, this.rbFit.neckBottom - 0.03, this.rbFit.neckBottom + 0.1, this.rbNeck, this.asm.neckCut) : this.rbNeck;
    const collarS = neckS && this.rbNeck && this.rbFit ? garmentNeckSampler(this.asm.main, this.asm.lift, this.rbFit.neckBottom - 0.03, this.rbFit.neckBottom + 0.1, this.rbNeck) : undefined;
    yield; // (neck samplers)
    // the head's band lies on our neck as the samplers saw it; our skin from 11 mm under the ring (the head's dropped edge) up then steps 4 mm in, over 6 mm, under it, so the
    // two never cross: where the band's pull fades the head returns to its own neck, and ours showed through it in teeth
    // under the jaw (Jimmy, Janos; ?neckdbg: body pixels in the head's band). Below the head's edge our neck is untouched
    // (no step at the edge). OFF by default (?bodyin=4): it cleared the teeth (Jimmy 444 -> 87 px of our skin in the head's
    // band) but opened the seam test's edges from low cameras (Mi-sook, Albertine, Odessa), even at 2 mm. ?bodyinlo= (mm)
    const BODYIN = (typeof location !== 'undefined' && location.search.includes('bodyin=') ? +new URLSearchParams(location.search).get('bodyin')! : packedRB ? 0 : 8) / 1000; // (the Rocketbox heads: their neck is coarse, and ours cut through its flat facets)
    const BODYIN_LO = (typeof location !== 'undefined' && location.search.includes('bodyinlo=') ? +new URLSearchParams(location.search).get('bodyinlo')! : packedRB ? 11 : 13) / 1000;
    if (neckS && this.rbFit && BODYIN > 0 && !(typeof location !== 'undefined' && (location.search.includes('nobodyin') || location.search.includes('oldnecktop')))) {
      const g = main.geometry, P = g.attributes.position, M1 = g.attributes.m1, lift = this.asm.lift, ring = this.rbFit.ringY;
      const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      if (M1) for (let v = 0; v < P.count; v++) {
        if (M1.getX(v) !== 0) continue; // skin only
        const x = P.getX(v), y = P.getY(v) - lift, z = P.getZ(v), r = ring(x, z), w = sm(r - BODYIN_LO, r - BODYIN_LO + 0.006, y);
        if (!(w > 0) || y > r + 0.05) continue;
        const s2 = neckS(x, y, z) as { cx: number; cz: number }, dx = x - s2.cx, dz = z - s2.cz, d = Math.hypot(dx, dz);
        if (!(d > 0.01)) continue;
        const nd = d - BODYIN * w; P.setX(v, s2.cx + (dx / d) * nd); P.setZ(v, s2.cz + (dz / d) * nd);
      }
      P.needsUpdate = true;
    }
    const hopts: HeadMeshOpts & { hairTight: number } = { age: this.appearance.age, neck: neckS ?? undefined, collar: collarS, lift: this.asm.lift, tint: this.desc.overrides?.headTint as [number, number, number] | undefined, bodyTone: this.appearance.skin.tone, noCards: !!this.desc.overrides?.ourHair || (!!grown && !packedRB), bareScalp: !!grown, roots: passer && cutOn ? new THREE.Color(this.appearance.hair.color).lerp(new THREE.Color(0xb8b4ae), this.appearance.hair.grey * 0.8).toArray() : undefined, hairTight: this.appearance.hair.style === 'slick' ? 0.005 : 0 };
    if (packedRB && this.rbFit && !NO_JAW) { // the jaw's shade on the neck, on the body's skin and on the head's strip alike
      const F = this.rbFit, up = this.asm.lift, L = rb!.meta.landmarks, e = F.map(L.LEye[0], L.LEye[1], L.LEye[2]), h = F.map(L.Head[0], L.Head[1], L.Head[2]), jaw: [number, number, number, number, number] = [e[1] + up - 0.11 * F.s, h[2] - 0.005, e[2], 0.5, beardOf(this.desc.hero, this.appearance)]; hopts.jaw = jaw;
      const P = main.geometry.attributes.position, M1 = main.geometry.attributes.m1, C = main.geometry.attributes.cA;
      if (P && M1 && C) { for (let v = 0; v < P.count; v++) { if (Math.round(M1.getX(v)) !== KIND.skin) continue; const y = P.getY(v); if (y > jaw[0] + 0.02 || y < jaw[0] - 0.22) continue; const k = jawShade(jaw, y, P.getZ(v)), b = beardShade(jaw, y); if (k < 0.999 || b[0] < 0.999) C.setXYZ(v, C.getX(v) * k * b[0], C.getY(v) * k * b[1], C.getZ(v) * k * b[2]); } C.needsUpdate = true; }
      yield;
    }
    // leads: head + our hair in one draw; near ring: head (with its own hair cards) as the second draw
    if (merge) { tag('merged head+hair'); const hh = yield* headWithHairMeshSteps(rb!, this.rbFit!, this.asm.hair!, skeleton, main.bindMatrix, hopts); hh.name = 'headHair'; this.meshes.push(hh); }
    else if (rb && this.rbFit) {
      tag('head');
      const hm = yield* headMeshSteps(rb, this.rbFit, skeleton, main.bindMatrix, hopts);
      this.meshes.push(hm); this.faceOn = { mesh: hm, head: rb, scale: this.rbFit.s };
      // our skin under the head: wherever it pokes out through the head's skin (above the head's bottom edge, where the
      // band's pull has faded and ICT's thinner neck returns), it is pulled in to 1 mm inside the head, measured on the head
      // as built. Where the head already covers it nothing moves, so no gap opens at the edge (the uniform ?bodyin step
      // opened the seam test's low cameras). Stitch gate: "our skin in the head's band". On for Teddy's new head, whose open collar showed our neck in patches through his; on for all it opened edges on Mi-sook and Odessa (neck-seam test). ?underhead = all
      if (packedRB && hopts.jaw && !PLAIN_NECK) { // cords, throat and lines of the neck, on the body's skin and on the head's strip alike (before their rims are joined)
        const j = hopts.jaw, A = this.appearance, M1 = main.geometry.attributes.m1, lift = this.asm.lift, ringOf = this.rbFit.ringY, form: NeckForm = { y: j[0], z: j[1], man: A.sex > 0.5 ? 1 : 0, old: Math.min(1, Math.max(0, (A.age - 30) / 35)), lean: Math.min(1, Math.max(0, 1 - ((A.body.macro.weight ?? 0.5) - 0.3) / 0.4)), uneven: ((this.desc.seed >>> 3) % 200) / 100 - 1 };
        const rim = collarS && ((x: number, y: number, z: number) => { const c = collarS(x, y - lift, z); return c.r > 0 ? c.r - 0.0015 : 0; }), kind = rb.kind;
        if (M1) carveNeck(main.geometry, form, (v) => Math.round(M1.getX(v)) === KIND.skin, rim, (x, z) => ringOf(x, z) + lift); carveNeck(hm.geometry, form, (v) => !kind[v], rim); yield;
      }
      if (packedRB && neckS && (UNDER_HEAD.has(rb.id) || (typeof location !== 'undefined' && location.search.includes('underhead')))) { tag('under head'); clampUnderHead(main.geometry, hm.geometry, neckS, this.asm.lift, this.rbFit.ringY); }
      if (packedRB && neckS && !(typeof location !== 'undefined' && location.search.includes('oldrim'))) { const ring = this.rbFit.ringY, lift = this.asm.lift; snapRim(main.geometry, hm.geometry, (x, y, z) => neckS(x, y - lift, z) as { cx: number; cz: number }, (x, z) => ring(x, z) + lift + 0.012); }
      yield; // (the head)
      { // brows, moustache, sideburns: grown like the hair, moving with the face (FaceRig.ride)
        const fh0 = packedRB && this.lod <= 1 ? faceHairFor(this.desc.hero, this.appearance) : null, fh = fh0 && grown ? { ...fh0, grow: fh0.grow.filter((g) => !/^(sideburns|moustache|beard)$/.test(g)) } : fh0, gs = fh?.grow.map(readyGroom), S = readyShapes();
        if (fh && S && gs!.length && gs!.every((g) => g)) { tag('brows'); const m = groomMesh(joinGrooms(gs as Groom[]), S, rb, hm.geometry.attributes.position.array as Float32Array, this.rbFit.s, { colour: fh.colour, grey: fh.grey, gap: fh.gap }, skeleton, main.bindMatrix, gs!.length > 1 ? 1 : fh.share); m.name = 'groomFace'; m.castShadow = false; this.meshes.push(m); yield; }
      }
      if (grown) {
        tag('grown hair');
        const F = this.rbFit, up = this.asm.lift, L = rb.meta.landmarks, eye = (F.map(L.LEye[0], L.LEye[1], L.LEye[2])[1] + F.map(L.REye[0], L.REye[1], L.REye[2])[1]) / 2 + up, hc = F.map(L.Head[0], L.Head[1], L.Head[2]);
        if (!packedRB) flattenBun(hm.geometry, eye, hc[0]);
        const gh = yield* hairMeshSteps({ pos: hm.geometry.attributes.position.array, idx: rb.idx, skinIdx: rb.meta.skinIdx, kind: rb.kind, hairW: rb.hair, eyeY: eye, centre: [hc[0], hc[1] + up, hc[2]] }, grown,
          { seed: this.desc.seed, skeleton, bindMatrix: main.bindMatrix, headJ: JI.Head, neckJ: JI.neck_01, press: this.outfit.hat ? (p) => { pressUnderHat(p, this.asm.main, JI.Head, KIND.cloth); } : undefined, ped });
        // sideburns and stubble grown on the skin itself, hair by hair (hair/beard.ts), and carried by the moving face
        const fk = this.appearance.sex >= 0.5 && BEARDS.test(this.appearance.facialHair) && !faceHairFor(this.desc.hero, this.appearance)?.grow.includes('pencil') ? this.appearance.facialHair : this.desc.hero === 'char.nick_varelas' || this.desc.hero === 'nick' ? 'stubble' : null;
        if (fk && packedRB && this.lod <= 1) {
          tag('stubble'); const at = (l: ArrayLike<number>) => { const q = F.map(l[0], l[1], l[2]); return [q[0], q[1] + up, q[2]]; }, g = hm.geometry, E = [at(L.LEye), at(L.REye)], nose = at(L.MNose), ul = at(L.MUpperLip), ll = at(L.MBottomLip), my = (ul[1] + ll[1]) / 2, ed = E[0][0] - E[1][0], K = Math.abs(ed) / 0.064, n = g.attributes.position.count;
          const face = { eyeL: E[0], eyeR: E[1], eyeDist: Math.abs(ed), noseTip: nose, mouth: [ul[0], my, ul[2]], chin: [ul[0], my - 0.043 * K, ll[2]], headCenter: [ul[0], E[0][1], nose[2] - 0.067 * K], headRadius: 0.117 * K * 0.92, browY: E[0][1] + Math.abs(ed) * 0.32, noseBase: ul[1] + (nose[1] - ul[1]) * 0.45 };
          const sj = new Uint16Array(n * 4), sw = new Float32Array(n * 4), aj = g.attributes.skinIndex, aw = g.attributes.skinWeight; for (let v = 0; v < n; v++) for (let c = 0; c < 4; c++) { sj[v * 4 + c] = aj.getComponent(v, c); sw[v * 4 + c] = aw.getComponent(v, c); } yield;
          const b = yield* beardMeshSteps({ pos: g.attributes.position.array, nrm: g.attributes.normal.array, idx: rb.idx.subarray(0, rb.meta.skinIdx), skinJ: sj, skinW: sw, skin: (v) => !rb.kind[v], face, lift: 0, ear: earFront(g.attributes.position.array, (v) => !rb.kind[v], E[0][1], nose[2]), lips: Math.abs(at(L.LMouthCorner)[0] - at(L.RMouthCorner)[0]) / 2, thick: /(jimmy_brannock|janos_tibor|yiannis_doukas|delroy_tate|marcus_teague)$/.test(this.desc.hero ?? '') }, { kind: fk, color: fk === 'stubble' ? '#463e38' : grown.color, grey: fk === 'stubble' ? 0.5 : grown.grey ?? 0, coily: false, rides: true }, { seed: this.desc.seed, skeleton, bindMatrix: main.bindMatrix, headJ: JI.Head, neckJ: JI.neck_01 });
          if (b) { this.meshes.push(...b.meshes); const b0 = main.onBeforeRender; main.onBeforeRender = (r, sn, cam, ...rest) => { b0.call(main, r, sn, cam, ...rest); b.view(r, cam); }; } yield;
        }
        this.meshes.push(...gh.meshes); this.asm.hairNear = null;
        const br = main.onBeforeRender; main.onBeforeRender = (r, sn, cam, ...rest) => { br.call(main, r, sn, cam, ...rest); gh.view(r, cam); };
      } else if (cutOn) {
        tag('cut'); const hp = hm.geometry.attributes.position.array as Float32Array, h = this.appearance.hair, gm = groomMesh(groom!, shapes!, rb, hp, this.rbFit.s, { colour: pick!.colour ?? h.color, grey: pick!.grey ?? h.grey, gloss: pick!.gloss, curly: pick!.curly }, skeleton, main.bindMatrix, passer ? (this.lod ? 0.3 : 0.5) : 1);   // (a passer-by: fewer, wider locks)
        if (this.outfit.hat) pressUnderHat(gm.geometry.attributes.position.array as Float32Array, this.asm.main, JI.Head, KIND.cloth);
        this.meshes.splice(1, 0, gm); this.asm.hairNear = null; yield; // (cut)
      }
      if (sepHair) {
        const hp = hm.geometry.attributes.position.array as Float32Array;
        // authored card hair (MakeHuman CC0, build/mhHair.ts) where the style has one and it is loaded: fitted to our
        // body, conformed to the head's scalp like ours; it replaces both our card LODs (?ourcards keeps ours), so ours
        // is only conformed without it (it was built and thrown away: ~70 ms of the hair stage)
        const mhId = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('mhhair')) || ((this.desc.overrides?.mhHair as string | undefined) ?? mhHairFor(this.appearance.hair.style, this.appearance.sex < 0.5, !!this.outfit.glasses));
        const mg2 = mhId && !(typeof location !== 'undefined' && /ourcards|[?&]locks/.test(location.search)) ? readyGarment(mhId) : undefined;
        if (mg2 && this.asm.fitBody) {
          tag('hair fit');
          const fit = yield* fitGarmentSteps(mg2, { ...this.asm.fitBody, skinJ: this.model.skinJ, skinW: this.model.skinW }, {});
          yield; // (mh hair fit)
          const lp = Float32Array.from(fit.pos); for (let v = 0; v < lp.length / 3; v++) lp[v * 3 + 1] += this.asm.lift;
          tag('hair conform');
          const conf = (yield* conformHairToSteps({ position: lp, vertexCount: lp.length / 3 }, hp, rb, this.rbFit, this.asm.lift, MH_HAIR_OUT)).position; // a few mm proud: the forehead poked through the hairline
          tag('hair lift'); yield* liftHairOffScalpSteps(conf, mg2.idx, hp, rb, this.rbFit, this.asm.lift);
          yield; // (mh hair conform)
          if (this.outfit.hat && !(typeof location !== 'undefined' && location.search.includes('nohatpress'))) pressUnderHat(conf, this.asm.main, JI.Head, KIND.cloth);
          tag('hair mesh');
          hair = yield* mhHairMeshSteps(mg2, fit, conf, this.appearance.hair.color, this.appearance.hair.grey, skeleton, main.bindMatrix, strandDepth(conf, hp));
          // layered strand cards over the shell (build/shellCards.ts; ?shellcards while it's compared)
          if (typeof location !== 'undefined' && location.search.includes('shellcards')) { tag('shell cards'); const sc = yield* shellCardsSteps(hair.geometry, this.appearance, skeleton, main.bindMatrix, { hat: !!this.outfit.hat }); if (sc) this.meshes.push(sc); }
          this.asm.hairNear = null;
          yield; // (mh hair mesh)
        } else {
          hair = yield* hairSkinnedMeshSteps(yield* conformHairToSteps(this.asm.hair!, hp, rb, this.rbFit, this.asm.lift, hopts.hairTight), skeleton, main.bindMatrix);
          hair.name = 'hair';
          yield; // (hair conform)
        }
        this.meshes.splice(1, 0, hair);
        if (this.asm.hairNear) { this.asm.hairNear = yield* conformHairToSteps(this.asm.hairNear, hp, rb, this.rbFit, this.asm.lift, hopts.hairTight); yield; } // (near conform)
        // the opaque cap on the head's own scalp, under both hair LODs (?nocap to compare)
        if (rb.hair && !(typeof location !== 'undefined' && location.search.includes('nocap'))) { tag('cap'); const cm = yield* scalpCapMeshSteps(rb, this.rbFit, this.appearance, skeleton, main.bindMatrix, this.asm.lift); if (cm) { cm.name = 'hairCap'; this.meshes.push(cm); } yield; /* (cap) */ tag('wisps'); const wm = yield* hairlineWispsMeshSteps(rb, this.rbFit, this.appearance, skeleton, main.bindMatrix, this.asm.lift); if (wm) { wm.name = 'hairWisps'; this.meshes.push(wm); } }
      }
    }
    // strand hair LOD (close-ups): a second hair draw, switched with the card hair by on-screen size (main's onBeforeRender)
    const far = merge ? this.meshes.find((m) => m.name === 'headHair') ?? this.meshes[this.meshes.length - 1] : hair;
    if (this.asm.hairNear && far && !(typeof location !== 'undefined' && /nostrandlod|[?&]locks/.test(location.search))) {
      tag('near hair');
      const near: THREE.SkinnedMesh = merge ? yield* headWithHairMeshSteps(rb!, this.rbFit!, this.asm.hairNear, skeleton, main.bindMatrix, hopts) : yield* hairSkinnedMeshSteps(this.asm.hairNear, skeleton, main.bindMatrix);
      near.name = 'hairNear';
      this.meshes.push(near);
      near.visible = false;
      let useNear = false;
      const wp = new THREE.Vector3();
      const prevBR = main.onBeforeRender;
      main.onBeforeRender = (renderer, _scene, camera, ...rest) => {
        prevBR.call(main, renderer, _scene, camera, ...rest);
        // metres per pixel at the character: strands (~0.5 mm) hold up while a pixel covers under ~1.1 mm
        const cam = camera as THREE.PerspectiveCamera;
        if (!cam.isPerspectiveCamera) return;
        main.getWorldPosition(wp);
        const h = (renderer as unknown as { domElement?: HTMLCanvasElement }).domElement?.height || 1080;
        const mpp = (wp.distanceTo(cam.position) * 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)) / (h * (cam.zoom || 1));
        useNear = useNear ? mpp < 0.0013 : mpp < 0.0011;
        near.visible = useNear; far.visible = !useNear;
      };
    }
    // heads that carry their own scalp-hair weights (ICT) grow the hair from their own scalp
    if (rb && this.rbFit && !grown && !merge && !sepHair && !cutOn && rb.hair) { tag('scalp hair'); const sh = scalpHairMesh(rb, this.rbFit, this.appearance, skeleton, main.bindMatrix, this.asm.lift, this.lod); if (sh) { sh.name ||= 'scalpHair'; this.meshes.push(sh); } }
    yield; // (hair)
    tag('garments');
    // modelled garments (build/rbGarment.ts): fitted to this body, a textured draw of their own
    const ga = this.garmentAsset();
    {
      // hold the kit this build draws (the pool evicts only kits no build holds); a kit still loading: rebuilt when it lands
      const own = ga && !this.desc.overrides?.rbGarment ? ga.meta.id : null;
      if (own !== this.kitHeld) { if (own) acquireKit(own); if (this.kitHeld) releaseKit(this.kitHeld); this.kitHeld = own; }
      const want = this.desc.overrides?.rbGarment === undefined ? this.outfit.modelled?.id ?? this.uniformWant?.id : undefined;
      if (want && !ga) this.waitForKit(want);
    }
    if (ga && this.asm.fitBody) {
      tag('kit fit');
      const fb = this.asm.fitBody, fit = yield* fitGarmentSteps(ga, { ...fb, skinJ: this.model.skinJ, skinW: this.model.skinW }, { ...((this.desc.overrides?.garmentStyle as GarmentStyle | undefined) ?? this.outfit.modelled?.style ?? {}), ...(this.desc.overrides?.noSkirt ? { skirt: 0 } : {}) });
      // the collar round this neck (our skin's and the head's own); a tie stays where its knot is
      if (ga.hung && !(typeof location !== 'undefined' && location.search.includes('oldcollar'))) {
        const J0 = this.asm.joints, nj = JI.neck_01 * 3, hm = this.faceOn?.mesh, m1 = main.geometry.attributes.m1, hk = hm?.geometry.attributes.hkind, q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('collargap')?.split(',').map((x) => +x / 1000) : undefined;
        clearCollar(fit.pos, this.asm.lift, [J0[nj], J0[nj + 1], J0[nj + 2]], [{ geo: main.geometry, skin: (v) => !m1 || m1.getX(v) === 0 }, ...(hm ? [{ geo: hm.geometry, skin: (v: number) => !hk || hk.getX(v) === 0 }] : [])], { front: q?.[0] ?? 0.002, back: q?.[1] ?? 0.006 });
        if (this.outfit.props.includes('shoulderBag')) strapOver(main.geometry, fit.pos, ga.idx, this.asm.lift, [J0[JI.spine_03 * 3], J0[JI.spine_03 * 3 + 1], J0[JI.spine_03 * 3 + 2]], ...(fit.follow ? [fit.follow.sj, fit.follow.sw] as const : [ga.sj, Float32Array.from(ga.sw, (x) => x / 255)] as const));
      }
      this.skirt?.skeleton.dispose(); this.skirt = null;
      if (fit.skin) { const pj = JI.pelvis * 3; this.skirt = new SkirtBones(bones, skeleton, [fit.skin.pivot[0] - fb.joints[pj], fit.skin.pivot[1] - fb.joints[pj + 1], fit.skin.pivot[2] - fb.joints[pj + 2]], fit.skin, this.asm.lift, undefined, undefined, fit.skin.hung); }
      // skin under the kit's cloth: a mesh of its own here, so assemble could not look (the cast in tees and jeans: skin came through
      // both at every bend). ?oldskinhide
      if (!OLD_SKIN_HIDE) {
        tag('kit skin hide'); const tris0 = this.asm.main.triangleCount, J = this.asm.joints;
        const h = yield* hideSkinUnderSteps(this.asm.main, J, { pos: fit.pos, nrm: fit.nrm, idx: ga.idx, lift: this.asm.lift, seam: this.rbFit ? (x, z) => this.rbFit!.ringY(x, z) + this.asm.lift : undefined, openNeck: ga.meta.hang !== undefined, ...(fit.skin ? {} : { sj: fit.follow?.sj ?? ga.sj, sw: fit.follow?.sw ?? Float32Array.from(ga.sw, (x) => x / 255) }), minY: ga.meta.hang && !/slacks/.test(ga.meta.id) ? hemOf(fit.pos) + this.asm.lift + 0.12 : fit.skin || this.outfit.dress || this.outfit.bottom.kind === 'skirt' ? (J[JI.thigh_l * 3 + 1] + J[JI.thigh_r * 3 + 1]) / 2 : undefined }); // (under a draped skirt the thighs go too, down to 12 cm above its hem, as in build/skirtRig.ts: patches of them came through its front)
        if (h.dropped) { const m = this.asm.main; main.geometry.setIndex(new THREE.BufferAttribute(m.vertexCount < 65536 ? Uint16Array.from(m.index) : m.index, 1)); this.asm.stats.tris -= tris0 - m.triangleCount; }
      }
      let uniformTrims: THREE.SkinnedMesh | null = null;
      // uniform kits (build/dutyBelt.ts): the duty belt (police with holster and cuff case), the tie ended at the belt, its knot and
      // the collar points; before the kit's mesh, which takes the tucked tie
      if ((this.outfit.uniform === 'police' || this.outfit.uniform === 'guard') && ga.slot) { tag('duty belt'); const b = dutyBelt(fit.pos, ga.slot, this.asm.lift, this.outfit.uniform === 'police', [fb.joints[JI.pelvis * 3], fb.joints[JI.pelvis * 3 + 2]], { shirt: this.outfit.top.fabric.color, tie: this.outfit.tie?.color ?? null }, fb.joints, !!ga.hung); if (b) { const bm = new THREE.SkinnedMesh(toGeometry(b), characterMaterial()); bm.bind(skeleton, main.bindMatrix); bm.frustumCulled = false; bm.castShadow = true; bm.name = 'dutyBelt'; uniformTrims = bm; } }
      tag('kit mesh'); yield;
      this.meshes.push(yield* garmentMeshSteps(ga, fit, this.asm.lift, this.skirt?.skeleton ?? skeleton, main.bindMatrix, this.outfit.modelled?.ownColour ? undefined : outfitSlotColour(this.outfit), this.outfit.modelled?.ownColour ? undefined : outfitSlotPattern(this.outfit), this.outfit.modelled?.ownColour ? null : beltLook(this.outfit)));
      this.garmentFit = fit.stats;
      if (typeof location !== 'undefined' && location.search.includes('nokitmesh')) this.meshes[this.meshes.length - 1].visible = false; // ?nokitmesh (with &oldskinhide): the body under the kit
      // the trims join the body's geometry (same material, skeleton and attributes): as their own mesh they linked a second
      // copy of the body program (the same code with its functions emitted in another order: 54k chars on the test set,
      // 140k in the game, engine's link stats "dutyBelt"). ?oldbelt: the separate mesh
      if (uniformTrims) {
        const merged = OLD_BELT ? null : mergeGeometries([main.geometry, uniformTrims.geometry], false);
        if (merged) { main.geometry.dispose(); main.geometry = merged; uniformTrims.geometry.dispose(); } else this.meshes.push(uniformTrims);
      }
      this.asm.stats.tris += ga.idx.length / 3;
    }
    // hair below the neck lies on the clothes, not through them
    { const J = this.asm.joints, k = JI.neck_01 * 3, hairs = this.meshes.filter((m) => /^hair($|MH|Near|Groom)/.test(m.name)) as THREE.SkinnedMesh[]; if (J && hairs.length) { tag('hair over clothes'); yield* hairOverClothesSteps([main, ...this.meshes.filter((m) => m !== main && /^garment/.test(m.name))] as THREE.SkinnedMesh[], hairs, [J[k], J[k + 1], J[k + 2]], main.bindMatrix); } }
    // one interleaved vertex buffer per mesh (WebGPU's 8-buffer pipeline limit: see packVertexBuffers)
    tag('pack'); yield;
    for (const m of this.meshes) { yield* packVertexBuffersSteps(m.geometry); this.object.add(m); yield; }
    if (this.faceOn && this.lod === 0) { const l = lashMesh(this.faceOn.mesh, this.faceOn.head); if (l) { this.meshes.push(l); this.object.add(l); } }
    if (ROOM_PEOPLE) for (const m of this.meshes) for (const q of [m.material].flat()) roomLit(q as THREE.Material);   // before their first draw: no compile when one walks in
    const p = bones[JI.pelvis].position;
    this.restPelvis = [p.x, p.y, p.z];
    this.stats.tris = this.asm.stats.tris + this.asm.stats.hairTris;
    this.stats.hairTris = this.asm.stats.hairTris;
    this.stats.draws = this.meshes.reduce((n, m) => n + (Array.isArray(m.material) ? m.material.length : 1), 0);
    if (rb) this.stats.tris += rb.idx.length / 3;
    // cutscene props follow the new bones
    for (const [b, p] of this.castProps ?? []) { p.obj.removeFromParent(); this.object.updateMatrixWorld(true); p.obj = attachCastProp(p.id, this.bones, b, p.offset, p.rot); }
    this.stats.buildMs = performance.now() - t0;
    if (typeof location !== 'undefined' && location.search.includes('hairdbg')) console.log('CHAR MESHES', this.meshes.map((m) => `${m.name || '?'}:${m.geometry.attributes.position.count}`).join(' '), 'asm.hair', !!this.asm.hair, 'rb', !!this.desc.overrides?.rbHead);
    // CPU copies (perf: the Low heap budget). Assemble's arrays are duplicates once the meshes are packed (packVertexBuffers
    // copied them into interleaved buffers); after build only lift, joints and stats are read. The hair draws (the strand
    // LOD above all: 49-97 MB retained on Low) drop their own arrays after their first draw: the GPU keeps the data, and
    // nothing reads hair geometry back (no raycasts against hair). ?keepcpu keeps everything.
    if (!(typeof location !== 'undefined' && location.search.includes('keepcpu'))) {
      const a = this.asm as { main: unknown; hair: unknown; hairNear: unknown; fitBody: unknown; neckCut: unknown };
      a.main = null; a.hair = null; a.hairNear = null; a.fitBody = null; a.neckCut = null;
      for (const m of this.meshes) if (/^hair/.test(m.name)) releaseAfterFirstDraw(m);
    }
  }

  // --- things in the hand (newspaper, bags, briefcase: part of the body mesh) -------------------------------------------
  private carriedOff: { at: number; tri: number[] }[] = []; private dropped: DroppedProp[] = [];
  /** Show or hide what is held in the hands (outfit props; not a shoulder bag). Hidden, the hands let go. */
  setCarried(visible: boolean) {
    const R = this.asm.carried; if (!R?.length || visible === !this.carriedOff.length) return;
    const g = this.meshes[0]?.geometry, ix = g?.index; if (!ix) return; const I = ix.array as Uint16Array | Uint32Array;
    if (!visible) { for (let i = 0; i < I.length; i += 3) { const v = I[i]; if (!R.some((r) => v >= r.v0 && v < r.v1)) continue; this.carriedOff.push({ at: i, tri: [I[i], I[i + 1], I[i + 2]] }); I[i + 1] = I[i + 2] = I[i]; } }
    else { for (const o of this.carriedOff) { I[o.at] = o.tri[0]; I[o.at + 1] = o.tri[1]; I[o.at + 2] = o.tri[2]; } this.carriedOff.length = 0; }
    ix.needsUpdate = true;
    if (visible) this.applyHands(); else this.animator?.setHands('relaxed', 'relaxed');
  }
  /** What is held leaves the hands, falls to the ground and lies there (a tackle, a fall); the hands stay empty until
   *  setCarried(true). vel: the carrier's velocity as it lets go. */
  dropCarried(vel: [number, number, number] = [0, 0, 0]) {
    const R = this.asm.carried, body = this.meshes[0] as THREE.SkinnedMesh | undefined; if (!R?.length || this.carriedOff.length || !body?.geometry.index) return;
    this.object.updateMatrixWorld(true);
    for (const [n, r] of R.entries()) { const d = dropProp(body, r, vel, n); if (d) { this.dropped.push(d); (this.object.parent ?? this.object).add(d.mesh); } }
    this.setCarried(false);
  }
  /** Where what was dropped lies, once it lies still; null: nothing dropped, or still falling. */
  droppedAt(): THREE.Vector3 | null { const d = this.dropped; return d.length && d.every((q) => q.rest) ? d[0].bone.position : null; }
  /** What was dropped is in the hands again. */
  takeBack() { for (const d of this.dropped) d.end(); this.dropped.length = 0; this.setCarried(true); }
  /** Hands follow the props: handles are gripped, a cigarette is pinched, otherwise relaxed. */
  private applyHands() {
    const p = this.outfit.props;
    const l = p.some((x) => x === 'handbag' || x === 'tote' || x === 'newspaper') ? 'grip' : 'relaxed';
    const r = p.includes('cigarette') ? 'pinch' : p.some((x) => RIGHT_HAND.includes(x)) ? 'grip' : 'relaxed';
    this.animator?.setHands(l, r);
  }

  /** Engine controller input. heading: yaw about +Y (radians); the rest pose faces +Z. */
  setLocomotion(s: LocoInput) { this.loco = s; }
  private markV: [number, number, number] = [0, 0, 0]; private markP: THREE.Vector3 | null = null;
  /** An actor carried along marks (cutscenes: the root is placed each frame, velocity 0, a walk clip looping) walks at the
   * speed it really moves: its steps cover the ground, start and stop with it, and it has the gameplay walk. Played as a
   * clip the feet skated and it kept marching in place on its last mark. ?oldmarks */
  private markVelocity(dt: number): [number, number, number] {
    const l = this.loco.velocity, full = this.animator.playing('full'), p = this.object.position;
    if (OLD_MARKS || !full || !GAIT_CLIP.test(full) || l[0] || l[1] || l[2]) { this.animator.marks = false; this.markP = null; return l; }
    if (!this.markP) { this.markP = p.clone(); this.markV[0] = this.markV[2] = 0; return this.markV; }
    const dx = p.x - this.markP.x, dz = p.z - this.markP.z; this.markP.copy(p);
    if (dt <= 0) return this.markV;
    const v = Math.sqrt(dx * dx + dz * dz) / dt, cut = v > 9; // faster than a sprint: a cut to another mark
    this.markV[0] = cut ? 0 : dx / dt; this.markV[2] = cut ? 0 : dz / dt;
    if (!cut && v > 0.05) this.animator.marks = true; // (a walk clip on a root that never moved, a viewer's treadmill, plays as is)
    return this.markV;
  }

  // --- firearms (weaponRig.ts) ------------------------------------------------------------------
  private wrig: WeaponRig | null = null;
  private rig() { return (this.wrig ??= new WeaponRig(this.bones, this.object, this.animator, (t, e) => this.emit(t, e))); }
  /** Equip a weapon, holstered (right hip / across the back / under the coat), or null to unequip. */
  /** opts.inHand: equipped straight into the right hand (a taken gun, a pickup), drawn, no holster reach. */
  setWeapon(kind: WeaponKind | null, opts: { inHand?: boolean } = {}) {
    this.rig().setWeapon(kind); this.animator.setHands('relaxed', kind && opts.inHand ? 'grip' : 'relaxed');
    if (kind && opts.inHand) this.rig().inHand();
  }
  /** Draw (0.55 s handgun, 0.8 s long gun): resolves when the gun is in hand at low-ready. */
  draw() { this.animator.setHands('relaxed', 'grip'); return this.rig().draw(); }
  /** Holster: resolves when it is put away. */
  holster() { return this.rig().holster().then(() => this.animator.setHands('relaxed', 'relaxed')); }
  /** Aim at a world point (null lowers to low-ready), or setAim(on, pitch): along the heading at a
   * camera pitch (radians, + up). Upper body only: walk, crouch and cover keep the legs. */
  setAim(target: THREE.Vector3 | null | boolean, pitch = 0) { if (typeof target === 'boolean') this.rig().setAimPitch(target, pitch); else this.rig().setAim(target); }
  /** Engine contract: the gameplay weapon id (weapon.revolver_service, weapon.shotgun_pump, ...; fists or
   * null = none). Equips the matching mesh and draws it (holsters the old one first). */
  setHeldWeapon(id: string | null) {
    const kind = weaponKindOf(id);
    if (kind === (this.wrig?.def?.kind ?? null)) return;
    const swap = () => { this.setWeapon(kind); if (kind) void this.draw(); };
    if (this.wrig && (this.wrig.state === 'drawn' || this.wrig.state === 'drawing')) void this.holster().then(swap); else swap();
  }
  /** Melee: `blow` in the time a quick press gives it. */
  melee(kind: 'light' | 'heavy' = 'light') { return this.blow(kind, kind === 'heavy' ? 0.4 : 0.13); }
  /**
   * A blow that lands `windup` seconds from now (the rules' wind-up). light: jab and cross in turn; heavy: a swing from far out; kick: the sole at the belt; shove (and grapple): both
   * palms. On the feet with the whole body while he stands, arms and trunk alone while he walks. A 'contact' event comes at the moment it lands. After it: the guard, if it is up.
   */
  blow(kind: 'light' | 'heavy' | 'kick' | 'shove' | 'grapple', windup = 0.3) {
    if (!this.lib.byName.has('fight_guard')) return this.animator.play(kind === 'light' ? 'punch_light' : 'punch_heavy');
    const n = kind === 'light' ? this.blowN++ : 0, [clip, land, load] = kind === 'light' ? (n % 2 ? ['fight_punch_cross', 0.4, 0.18] : ['fight_punch_jab', 0.2, 0.05]) as [string, number, number] : ({ heavy: ['fight_punch_haymaker', 0.4, 0.14], kick: ['fight_kick', 0.42, 0.1], shove: ['fight_shove', 0.28, 0.08], grapple: ['fight_shove', 0.28, 0.08] } as const)[kind];
    // in a hurry it begins loaded: a blow from nothing takes 0.4 s in life, a button must not
    const at = Math.max(0, Math.min(load, land - windup)), speed = Math.max(0.4, Math.min(2.2, (land - at) / Math.max(0.05, windup))), d = this.lib.clips[this.lib.get(clip)].info.duration;
    this.fightLeft = (d - at) / speed - 0.06; return this.animator.play(clip, { at, speed, layer: this.fightLayer = this.fightLegs(), over: true, hold: this.guard, blendIn: Math.min(0.14, windup * 0.6) });
  }
  /** Fists up between blows, for as long as the fight lasts. */
  setGuard(on: boolean) { if (on === this.guard) return; this.guard = on; if (!on) { this.animator.stop(this.fightLayer); this.fightLeft = 0; } }
  private guard = false; private blowN = 0; private fightLeft = 0; private fightLayer: 'full' | 'upper' = 'full';
  private fightLegs(): 'full' | 'upper' { const v = this.loco.velocity; return Math.hypot(v[0], v[2]) > (this.fightLayer === 'full' ? 0.35 : 0.2) || !this.loco.grounded || this.loco.mode === 'crouch' ? 'upper' : 'full'; }
  private guardStep(dt: number) {
    if (!this.guard) return; this.fightLeft -= dt; const legs = this.fightLegs(), now = this.animator.playing(this.fightLayer), down = this.animator.grounding || !!this.seat || !!this.ride;
    if (down || (now && !/^(fight_|hit_)/.test(now))) return; // on the ground, or something else has him
    if (this.fightLeft > 0 && legs === this.fightLayer && now) return; if (now === 'fight_guard' && legs === this.fightLayer) return;
    if (legs !== this.fightLayer) this.animator.stop(this.fightLayer); this.fightLayer = legs; this.fightLeft = 0;
    void this.animator.play('fight_guard', { loop: true, layer: legs, over: !!now, blendIn: 0.22 });
  }
  /** A shot: recoil, and a 'shot' event { muzzle, dir } (ballistics and FX are the caller's). False if not drawn. */
  fire() { return this.wrig?.fire() ?? false; }
  /**
   * Reload, upper body. A revolver: cylinder out, cases struck out, loaded, closed, with a 'reload' event { step: 'open' | 'eject' | 'round' | 'load' | 'close' } at each.
   * `seconds`: how long the rules give it (a speedloader takes 4 s in life). `rounds`: loose ones, two from the pocket at a time, about 0.9 s each: six take 7.5 s
   * (stopReload after any of them keeps what is in). Other guns: the magazine clip.
   */
  async reload(opts: { seconds?: number; rounds?: number } = {}) {
    if (!/revolver|snub/.test(this.wrig?.def?.kind ?? '') || !this.lib.byName.has('reload_loader')) return this.animator.play('reload');
    if (!opts.rounds) return this.animator.play('reload_loader', { speed: 4 / (opts.seconds ?? 2.6), blendIn: 0.36 });
    const pairs = Math.ceil(opts.rounds / 2), speed = opts.seconds ? (1.45 + pairs * 1.7 + 0.95) / opts.seconds : 1;
    void this.animator.play('reload_open', { speed, hold: true, blendIn: 0.36 }); this.reloadLeft = 1.45 / speed; this.reloadPlan = { speed, pairs };
  }
  /** Enough rounds: close the cylinder now. */
  stopReload() { if (this.reloadPlan) { this.reloadPlan.pairs = 0; this.reloadLeft = Math.min(this.reloadLeft, 0.05); } }
  private reloadLeft = 0; private reloadPlan: { speed: number; pairs: number } | null = null;
  private reloadStep(dt: number) {
    const R = this.reloadPlan; if (!R) return; if (!/^reload/.test(this.animator.playing('upper') ?? '')) { this.reloadPlan = null; return; } // something else took the hands
    this.reloadLeft -= dt; if (this.reloadLeft > 0) return;
    if (R.pairs > 0) { void this.animator.play('reload_rounds', { speed: R.speed, loop: true, over: true, blendIn: 0.1 }); this.reloadLeft = (R.pairs * 1.7) / R.speed; R.pairs = 0; }
    else { void this.animator.play('reload_close', { speed: R.speed, over: true, blendIn: 0.1 }); this.reloadPlan = null; }
  }
  /** Muzzle position and barrel direction in world space, or null when no gun is in hand. */
  muzzle(pos?: THREE.Vector3, dir?: THREE.Vector3) { return this.wrig?.muzzle(pos, dir) ?? null; }
  /** In cover (low: crouched until aiming; high: leans out to `side` when aiming), or null. */
  setCover(c: CoverState | null) { this.rig().cover = c; }
  get weaponState(): WeaponState { return this.wrig?.state ?? 'none'; }

  // --- hit reactions (gameplay `hit {region}`) ------------------------------------------------------
  private snap = { a: 0, v: 0, axis: new THREE.Vector3(1, 0, 0) };
  private hitN = 0;
  /**
   * A hit on `region` (head, torso, arm_l/r, leg_l/r). `from`: the shot's direction of travel (world),
   * for front/back and the head snap; `heavy`: a big calibre or a close shotgun. Variety: torso hits
   * pick among flinches, knockbacks and (from behind) a forward throw; heavy leg hits drop to that
   * knee and leave a limp (setLimp). Upper-body reactions keep the legs moving.
   */
  hit(region: 'head' | 'torso' | 'arm_l' | 'arm_r' | 'leg_l' | 'leg_r', opts: { from?: THREE.Vector3; heavy?: boolean; /** hit by a hand or a foot, not a bullet: which blow */ blow?: string } = {}) {
    if (opts.blow && this.struck(region, opts)) return;
    const n = this.hitN++, fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const fromBehind = !!opts.from && opts.from.dot(fwd) > 0.3; // travelling the way we face: hit in the back
    const play = (a: string) => void this.animator.play(a, { blendIn: 0.05 }).catch(() => {});
    if (region === 'head') {
      play('hit_head_upper');
      // the head snaps away from the shot (a damped spring about the axis across the shot)
      const d = opts.from ? opts.from.clone().setY(0).normalize() : fwd.clone().negate();
      this.snap.axis.copy(new THREE.Vector3(0, 1, 0).cross(d).normalize()); this.snap.v += opts.heavy ? 14 : 9;
    } else if (region === 'torso') {
      if (fromBehind) play('hit_back');
      else if (opts.heavy) play('hit_knockback');
      else play(n % 3 === 2 ? 'flinch' : 'hit_chest');
    } else if (region === 'arm_l' || region === 'arm_r') play(`hit_arm_${region.slice(-1)}`);
    else {
      const sd = region.slice(-1) as 'l' | 'r';
      if (opts.heavy) { play(`knee_drop_${sd}`); this.setLimp(sd, 0.9); }
      else { play('stumble'); this.setLimp(sd, Math.max(this.animator.limp?.amount ?? 0, 0.45)); }
    }
  }
  /** Struck by hand: by where it lands and where it comes from, with a step to catch himself. False: not on his feet, or no clip. */
  private struck(region: string, o: { from?: THREE.Vector3; heavy?: boolean; blow?: string }): boolean {
    if (!this.lib.byName.has('hit_belly') || !/^(head|torso)$/.test(region) || this.fightLegs() === 'upper' || this.animator.grounding || this.seat || this.ride) return false;
    const f = o.from?.clone().setY(0).normalize(), ahead = f ? f.x * Math.sin(this.yaw) + f.z * Math.cos(this.yaw) : -1, left = f ? f.x * Math.cos(this.yaw) - f.z * Math.sin(this.yaw) : 0;
    // a swing lands on his left cheek (the other's right hand) and turns the head to his right, unless it came from the side
    const clip = ahead > 0.5 ? 'hit_from_behind' : region === 'torso' ? 'hit_belly' : left > 0.6 ? 'hit_head_side_l' : left < -0.6 || o.heavy ? 'hit_head_side_r' : 'hit_head_front', d = this.lib.clips[this.lib.get(clip)].info.duration, speed = o.heavy ? 1 : 1.35;
    this.fightLayer = 'full'; this.fightLeft = d / speed - 0.1; void this.animator.play(clip, { speed, over: true, hold: this.guard, layer: 'full', blendIn: 0.06 }); return true;
  }
  /** Limp on a leg (0..1), or null. */
  setLimp(side: 'l' | 'r' | null, amount = 0.6) { this.animator.limp = side ? { side, amount: Math.max(0, Math.min(1, amount)) } : null; }
  /** Downed: kneeling and pleading, crawling (the caller moves the root slowly), lying, or null (get up). */
  setDowned(mode: 'plead' | 'crawl' | 'lie' | null) {
    this.animator.stop();
    if (mode) void this.animator.play(mode === 'lie' ? 'down' : mode, { loop: true, blendIn: 0.35 }).catch(() => {});
    else void this.animator.play('get_up', { blendIn: 0.2 }).catch(() => {});
  }

  // --- hand props for actions (near characters): a broom (sweep), a hand of cards, a notepad ----
  private prop: { kind: string; mesh: THREE.Object3D } | null = null;
  // --- cutscene props (UI's props lane): one per bone; kept across wardrobe rebuilds ------------------------------
  private castProps = new Map<string, { id: CastPropId; offset?: readonly number[]; rot?: readonly number[]; obj: THREE.Object3D }>();
  /**
   * A 1974 prop on a bone (props/castProps.ts): `id` null removes what that bone holds (bone omitted: everything).
   * bone defaults per prop (hand_r for bills, hand_l for the ledger and the handset, Head for spectacles, spine_03 for
   * the pocket notice). Hand bones use the grip frame; offset (m) and rot (rad, XYZ) adjust it.
   */
  attachProp(id: CastPropId | null, bone?: string, offset?: readonly number[], rot?: readonly number[]) {
    if (!id) {
      for (const [b, p] of this.castProps) if (!bone || b === bone) { p.obj.removeFromParent(); this.castProps.delete(b); }
      return null;
    }
    const b = bone ?? PROP_DEFAULT_BONE[id];
    this.castProps.get(b)?.obj.removeFromParent();
    this.object.updateMatrixWorld(true);
    const obj = attachCastProp(id, this.bones, b, offset, rot);
    this.castProps.set(b, { id, offset, rot, obj });
    return obj;
  }
  holdProp(kind: HandPropKind | null) {
    if ((this.prop?.kind ?? null) === kind) return;
    this.prop?.mesh.removeFromParent(); this.prop = null;
    if (!kind) return;
    const mesh = handProp(kind, this.bones);
    if (kind === 'broom') this.object.add(mesh);
    this.prop = { kind, mesh };
  }
  /** Drunk (0..1): heading wobble, a lateral roll and the loose upper body (drunk_sway). */
  setDrunk(amount: number) {
    const was = this.animator.drunk > 0;
    this.animator.drunk = amount;
    if (amount > 0 && !was) void this.animator.play('drunk_sway', { loop: true, blendIn: 0.4 }).catch(() => {});
    if (amount <= 0 && was) this.animator.stop('upper');
  }
  /** test metrics (scene=weapons) */
  weaponDebug() { return this.wrig?.debug() ?? null; }
  play(action: string, opts?: Parameters<Animator['play']>[1]): Promise<void> { return this.animator.play(action, opts); }
  /** A looping act (hands_up, flag_down, cower, phone, ...) until stopAct; errors (an unknown act) are logged, not thrown. */
  act(name: string) { void this.animator.play(name, { loop: true, blendIn: 0.2 }).catch((e) => console.warn(e)); }
  /** Ends the act if it's still the one playing on its layer. */
  stopAct(name: string) { const l = ACTIONS[name]?.layer; if (l && this.animator.playing(l) === name) this.animator.stop(l); }
  // --- paired: disarm (gameplay's disarm verb) ---------------------------------------------------------------------
  private pair: { kind: 'disarm' | 'disarmed'; other: Character; t: number; dur: number; fired: boolean; path: DisarmPath } | null = null;
  /**
   * Take `victim`'s gun: step in, the left hand on its wrist and the right on the gun, wrench it round, pull it back to
   * the chest. Emits 'disarm' { from: victim } at 0.6 s: swap the weapon then (victim.setWeapon(null); this.setWeapon(kind)).
   * Call victim.disarmed(this) in the same frame. Resolves at 1.1 s.
   */
  disarm(victim: Character) {
    const wrist = victim.jointWorld('hand_r'), gun = victim.muzzle()?.pos.clone() ?? wrist.clone();
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    // one shared path for both hands (each side IKs to it), so they meet whichever character updates first
    const path: DisarmPath = { wrist, gunOff: gun.sub(wrist).multiplyScalar(0.55), right: new THREE.Vector3(-fwd.z, 0, fwd.x) };
    this.pair = { kind: 'disarm', other: victim, t: 0, dur: 1.1, fired: false, path };
    return this.animator.play('disarm', { blendIn: 0.08 });
  }
  /** The other side of disarm(): the gun hand is held and wrenched along the disarmer's path, then a stumble back, hands up. */
  disarmed(by: Character) {
    const path = by.pair?.kind === 'disarm' ? by.pair.path : { wrist: this.jointWorld('hand_r'), gunOff: new THREE.Vector3(), right: new THREE.Vector3(1, 0, 0) };
    this.pair = { kind: 'disarmed', other: by, t: 0, dur: 1.4, fired: false, path };
    return this.animator.play('disarmed', { blendIn: 0.08 });
  }
  private pairIK(dt: number) {
    const p = this.pair; if (!p) return;
    p.t += dt;
    const bell = (a: number, b: number, c: number, d: number) => (p.t <= a || p.t >= d ? 0 : p.t < b ? (p.t - a) / (b - a) : p.t <= c ? 1 : (d - p.t) / (d - c));
    // the held wrist: still until the wrench turns it down and across (to the disarmer's right)
    const tw = bell(0.3, 0.5, 0.6, 0.75), held = p.path.wrist.clone().addScaledVector(p.path.right, 0.1 * tw).add(new THREE.Vector3(0, -0.12 * tw, 0));
    if (p.kind === 'disarm') {
      const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
      this.setHandTarget('l', held, bell(0.08, 0.22, 0.6, 0.85));
      // right hand: on the gun, then (once it's ours) back to the chest at low ready
      const chest = this.jointWorld('spine_03').addScaledVector(fwd, 0.3).addScaledVector(right, 0.12).add(new THREE.Vector3(0, -0.12, 0));
      const k = Math.min(1, Math.max(0, (p.t - 0.6) / 0.25));
      this.setHandTarget('r', held.clone().add(p.path.gunOff).lerp(chest, k), bell(0.12, 0.26, 0.9, 1.1));
      if (!p.fired && p.t >= 0.6) { p.fired = true; this.emit('disarm', { from: p.other, by: this, character: this }); }
    } else this.setHandTarget('r', held, bell(0.15, 0.22, 0.6, 0.75));
    if (p.t >= p.dur) { this.pair = null; this.setHandTarget('l', null); this.setHandTarget('r', null); }
  }
  /** A melee blow taken on the guard: a short upper-body flinch, no limp, no head snap. */
  blockImpact() { void this.animator.play('block_impact', { blendIn: 0.04 }).catch(() => {}); }
  stop() { this.animator.stop(); }
  lookAt(target: THREE.Vector3 | null) { if (target && this.lookTarget) this.lookTarget.copy(target); else this.lookTarget = target ? target.clone() : null; this.animator.glances = !target; }
  /** speech, expression and blinks (docs/CUTSCENE_PERFORMANCE.md: ActorFrame.visemes, expr, blinks). The first call loads the face shapes;
   *  heads without them (Rocketbox, generated) ignore it. Cutscene bodies start by themselves, so nobody stares. ?noface */
  setFace(f: FaceInput) {
    (this.faceActor ??= new FaceActor(this.desc.seed, restOf(this.desc.hero))).input = f;
    const on = this.faceOn; if (!on || this.faceFor === on.mesh || !(on.head.meta as { packed?: boolean }).packed || NO_FACE) return;
    this.faceFor = on.mesh; this.faceRig = null;
    void loadFaceShapes(import.meta.env.BASE_URL + 'characters/rb/').then((S) => {
      if (this.disposed || this.faceFor !== on.mesh || this.faceOn !== on) return;
      const r = new FaceRig(S, on.mesh, on.head, on.scale); for (const m of this.meshes) if (m !== on.mesh && FACE_HAIR.test(m.name)) r.ride(m, m.userData.grownOn); this.faceRig = r;
    }).catch((e) => console.warn('[characters] face shapes', e));
  }
  /** the face's shape weights now (jawOpen, mouthPucker, eyeBlink_L...), null while it has none: checks and tools */
  get faceWeights(): Readonly<Record<string, number>> | null { return this.faceRig?.weights ?? null; }
  private faceOn: { mesh: THREE.SkinnedMesh; head: HeadAsset; scale: number } | null = null; private faceFor: THREE.SkinnedMesh | null = null;
  private faceActor: FaceActor | null = null; faceRig: FaceRig | null = null;
  private faceLayer(dt: number) {
    if (this.desc.cine && this.faceOn && this.faceFor !== this.faceOn.mesh) this.setFace(this.faceActor?.input ?? {});
    if (this.faceActor && this.faceRig && this.faceFor === this.faceOn?.mesh) {
      const w = this.faceActor.update(dt, [this.bones[JI.eye_l], this.bones[JI.eye_r]]); this.faceRig.set(w);
      const o = this.faceOn!.mesh.userData.look as Look | undefined; if (o) o.mouth = Math.min(1, Math.max(0, ((w.jawOpen ?? 0) + 0.5 * ((w.mouthLowerDown_L ?? 0) + (w.mouthUpperUp_L ?? 0)) + 0.35 * (w.mouthFunnel ?? 0) + 0.3 * Math.max(0, (w.mouthSmile_L ?? 0) - 0.4) - 0.04) / 0.16)); // how far the lips part: the light the teeth get
    }
  }
  /**
   * On a ladder (anim/Ladder.ts, LadderClimb.at()): call it every frame before update; null when off it. The body goes where the climb says
   * and its hands and feet onto the rungs; while `free` grows it becomes the ordinary standing body again.
   */
  setClimb(p: ClimbPose | null) {
    this.animator.steps = !p;
    if (p && !this.climb) { this.resetFootLocks(); void this.play('ladder_hold', { loop: true, hold: true, blendIn: 0.25 }).catch(() => {}); this.climbing = true; }
    if (this.climbing && (!p || p.loose)) { this.climbing = false; this.animator.stop('full'); }
    else if (p && !this.climbing && !p.loose) { this.climbing = true; void this.play('ladder_hold', { loop: true, hold: true, blendIn: 0.25 }).catch(() => {}); }
    if (!p && this.climb) { this.resetFootLocks(); this.loco = { ...this.loco, heading: this.climb.yaw }; }
    this.climb = p;
  }
  /** the shoulders over the soles (m): LadderClimb takes it to choose which rungs are in reach */
  get shoulderHeight() { const J = this.asm.joints, i = JI.upperarm_l * 3 + 1; return J[i]; }
  private climb: ClimbPose | null = null; private climbing = false;
  private kneeWas = { l: new THREE.Quaternion(), r: new THREE.Quaternion() };
  private climbLimbs() {
    const C = this.climb!, on = 1 - C.free, J = this.asm.joints, yaw = _cq.setFromAxisAngle(_v.set(0, 1, 0), this.yaw), fwd = _cf.set(0, 0, 1).applyQuaternion(yaw), left = _cl.set(1, 0, 0).applyQuaternion(yaw);
    const turn = (j: number, ax: THREE.Vector3, a: number) => rotateWorld(this.bones[j], _cq2.setFromAxisAngle(ax, a * on));
    for (const [j, k] of [[JI.spine_01, 0.45], [JI.spine_02, 0.35], [JI.spine_03, 0.2]] as const) { turn(j, left, C.lean * k); turn(j, _up, C.twist * k); turn(j, fwd, C.tip * k); }
    turn(JI.neck_01, left, -C.lean * 0.75); turn(JI.neck_01, _up, -C.twist * 0.7);
    for (const s of ['l', 'r'] as const) {
      const x = s === 'l' ? 1 : -1, F = C.feet[s], H = C.hands[s], j = (n: string, o: THREE.Vector3) => { const i = JI[`${n}_${s}`] * 3; return o.set(J[i], J[i + 1], J[i + 2]); };
      const wf = F.w * on, wh = H.w * on;
      if (wf > 0.01) {
        // the ball of the foot on the rung, the toes a little up, the knee bent outward past the rails
        const thigh = this.bones[JI[`thigh_${s}`]], calf = this.bones[JI[`calf_${s}`]], foot = this.bones[JI[`foot_${s}`]], q = _cq2.setFromAxisAngle(_v.set(0, 1, 0), this.yaw + x * 0.14).multiply(_cq3.setFromAxisAngle(_v.set(1, 0, 0), -0.1));
        const ball = j('ball', _ca), sole = ball.y, off = ball.sub(j('foot', _cb)).applyQuaternion(q), at = _ct.copy(F.p); at.y += sole; at.sub(off);
        twoBoneIK(thigh, calf, foot, at, worldPos(calf, _cb).addScaledVector(fwd, 0.5).addScaledVector(left, x * 0.32), wf, KNEE_SOFT);
        const p = foot.parent!.getWorldQuaternion(_cq4).invert(); foot.quaternion.slerp(p.multiply(q), wf); foot.updateMatrixWorld(true);
      }
      if (wh > 0.01) {
        // the fingers over the rung from below, the palm to the ladder
        const up = this.bones[JI[`upperarm_${s}`]], lo = this.bones[JI[`lowerarm_${s}`]], hand = this.bones[JI[`hand_${s}`]], along = j('middle_01', _ca).sub(j('hand', _cb)).normalize(), kn = j('index_01', _cb).sub(j('pinky_01', _cc)), palm = _cc.crossVectors(along, kn).normalize(); if (palm.x * x > 0) palm.negate();
        const A = _cd.copy(_up).multiplyScalar(0.82).addScaledVector(fwd, 0.57), B = _ce.copy(fwd).multiplyScalar(0.82).addScaledVector(_up, -0.57);
        _cm.makeBasis(along, palm, _cb.crossVectors(along, palm)); _cm2.makeBasis(A, B, _cg.crossVectors(A, B)); const q = _cq2.setFromRotationMatrix(_cm2.multiply(_cm.transpose()));
        const at = _ct.copy(H.p).addScaledVector(A, -0.088).addScaledVector(B, -0.028);
        twoBoneIK(up, lo, hand, at, worldPos(lo, _cg).addScaledVector(left, x * 0.35).addScaledVector(_up, -0.5).addScaledVector(fwd, -0.15), wh, 0.006);
        const p = hand.parent!.getWorldQuaternion(_cq4).invert(); hand.quaternion.slerp(p.multiply(q), wh); hand.updateMatrixWorld(true);
      }
    }
  }
  /** Hand IK target in world space; weight blends from the animated hand (0) to the target (1). */
  setHandTarget(side: 'l' | 'r', target: THREE.Vector3 | null, weight = 1) { this.handTargets[side] = target ? target.clone() : null; this.handW[side] = weight; }
  /**
   * Vehicle seat pose (world matrix). null = stand up.
   * opts.hip: the pose is the seat point the hips rest on (forward = the car's forward); the root is
   * then placed so the drive clip's pelvis (0.514 m up, 0.296 m back from the root at rest-pelvis
   * height 0.873 m, scaled to this body) lands on it. Without it, the pose is the root itself (the
   * engine's original contract: root dropped 0.38 m under the seat).
   */
  setSeat(pose: THREE.Matrix4 | null, opts: { hip?: boolean; clip?: string; loop?: boolean; blendIn?: number; speed?: number; /** in a car: the cabin floor's height in the world. The heels rest on it, the legs out ahead (the seat clips sit as on a chair and put the shoes through it) */ floor?: number } = {}) {
    // getting in through a door: remember where the body stood, for the moment in which it goes from there to the clip (any other seat is taken at once)
    const moving = /^(car|cab)_/.test(opts.clip ?? '');
    if (pose && !this.seat) this.seatFrom = !moving ? null : { p: this.object.position.clone(), yaw: this.yaw };
    this.seat = pose ? pose.clone() : null;
    this.seatHip = !!opts.hip; this.seatFloor = opts.floor ?? null;
    if (!pose) { if (!/^(car|cab)_exit/.test(this.seatClip)) this.seatLast = null; this.seatClip = ''; this.animator.stop('full'); this.setWheel(null); return; }
    // called every frame with the car's seat: the clip starts once, not again each frame (it never got past its first frames)
    const clip = opts.clip ?? 'drive'; if (clip === this.seatClip && this.animator.playing('full') === clip) return;
    const was = this.seatClip; this.seatClip = clip; void this.play(clip, { loop: opts.loop ?? !/^(car|cab)_/.test(clip), hold: true, over: !!was, blendIn: opts.blendIn, speed: opts.speed }).catch(() => {});
  }
  private seatClip = '';
  private seatFrom: { p: THREE.Vector3; yaw: number } | null = null;
  /** what seatRoot last wrote and what stood there before (an owner that places the body only once must not see it creep) */
  private seatPut: THREE.Vector3 | null = null; private seatPut0: THREE.Vector3 | null = null;
  private seatLast: { p: THREE.Vector3; yaw: number } | null = null;
  /**
   * Getting in and out: a seat clip carries the hips a metre from the root, so while it fades in or out the root goes with it. The hips are
   * put where the fade between "standing there" and "the clip here" has them; without it the body swings out and back.
   */
  private seatRoot(px: number, pz: number) {
    const last = this.seatLast, a = this.seat ? this.seatFrom : last && { p: this.seatPut?.equals(this.object.position) ? this.seatPut0! : this.object.position.clone(), yaw: this.yaw }, b = this.seat ? { p: this.object.position, yaw: this.yaw } : last; if (!a || !b) return;
    const w = Math.min(1, this.animator.fullWeight); if (this.seat && w > 0.995) this.seatFrom = null; if (!this.seat && w < 0.01) { this.object.position.copy(a.p); this.seatLast = this.seatPut = null; return; }
    let d = b.yaw - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const yaw = a.yaw + d * w, rot = (t: number, x = px, z = pz) => [x * Math.cos(t) + z * Math.sin(t), -x * Math.sin(t) + z * Math.cos(t)];
    // the standing body's share of the hips keeps its own facing, the clip's share the seat's
    const ox = this.animator.ownPelvis[0] * (1 - w), oz = this.animator.ownPelvis[2] * (1 - w), O = rot(a.yaw, ox, oz), C = rot(b.yaw, px - ox, pz - oz), S = [O[0] + C[0], O[1] + C[1]], N = rot(yaw);
    if (this.seat) this.seatLast = { p: b.p.clone(), yaw: b.yaw };
    const x = a.p.x + (b.p.x - a.p.x) * w + S[0] - N[0], y = a.p.y + (b.p.y - a.p.y) * w, z = a.p.z + (b.p.z - a.p.z) * w + S[1] - N[1]; this.object.position.set(x, y, z); this.object.rotation.set(0, yaw, 0); if (!this.seat) { this.seatPut0 = a.p; this.seatPut = this.object.position.clone(); }
  }
  /**
   * A hand on a thing that moves by itself (a car's door: its handle, its inside pull): `at` is the grip in the world, told every frame; null lets go.
   * The hand gets there in a fifth of a second and leaves in a third, and only as far as the arm goes; `what` names the grip: from one to another it goes over in 0.28 s.
   */
  setGrip(side: 'l' | 'r', at: THREE.Vector3 | null, what = '') { const g = this.grips[side]; if (!at) { if (g.on) { g.on = false; worldPos(this.bones[JI.spine_03], g.off); g.off.subVectors(g.at, g.off); } return; } if (!g.on && g.w > 0.001) g.what = '?'; g.on = true; if (g.w < 0.001) { g.off.set(0, 0, 0); g.t = 1; } else if (what !== g.what) { g.off.copy(g.at).sub(at); g.t = 0; } g.what = what; g.goal.copy(at); }
  /** both hands have the wheel (setWheel) */
  private get wheelOn() { return !!this.wheel; }
  private grips = { l: { on: false, w: 0, t: 1, lean: 0, what: '', at: new THREE.Vector3(), goal: new THREE.Vector3(), off: new THREE.Vector3() }, r: { on: false, w: 0, t: 1, lean: 0, what: '', at: new THREE.Vector3(), goal: new THREE.Vector3(), off: new THREE.Vector3() } };
  private gripHand(dt: number) {
    for (const s of ['l', 'r'] as const) {
      const g = this.grips[s]; g.w = Math.min(1, Math.max(0, g.w + (g.on ? dt / 0.25 : -dt / 0.34))); if (g.w <= 0) { g.lean = 0; continue; }
      if (!g.on) worldPos(this.bones[JI.spine_03], g.at).add(g.off); /* (let go: it goes along with him) */ else g.t = Math.min(1, g.t + dt / 0.28), g.at.copy(g.goal).addScaledVector(g.off, 1 - g.t * g.t * (3 - 2 * g.t));
      const up = this.bones[JI[`upperarm_${s}`]], lo = this.bones[JI[`lowerarm_${s}`]], ha = this.bones[JI[`hand_${s}`]], sh = worldPos(up, new THREE.Vector3()), el = worldPos(lo, new THREE.Vector3()), arm = sh.distanceTo(el) + el.distanceTo(worldPos(ha, new THREE.Vector3())), palm = 0.085 * this.object.scale.y;
      // what the arm lacks the trunk gives: he leans to it, up to 35 degrees
      { const low = this.bones[JI.spine_01], turn = sh.clone().sub(worldPos(low, new THREE.Vector3())).cross(g.at.clone().sub(sh).normalize()), lever = turn.length(), lack = sh.distanceTo(g.at) - palm - arm * 0.97, want = lever > 0.08 ? Math.min(0.62, Math.max(0, lack / lever)) * g.w : 0; g.lean += (want - g.lean) * Math.min(1, dt * 12);
        if (g.lean > 0.002 && lever > 0.08) { turn.divideScalar(lever); for (const j of [JI.spine_01, JI.spine_02, JI.spine_03]) { const b = this.bones[j], pq = b.parent!.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(turn.clone().applyQuaternion(pq.invert()), g.lean / 2.3)); b.updateMatrixWorld(true); } worldPos(up, sh); worldPos(lo, el);
          // the other arm goes on hanging while he leans
          const other = this.bones[JI[`upperarm_${s === 'l' ? 'r' : 'l'}`]], pq = other.parent!.getWorldQuaternion(new THREE.Quaternion()); if (!this.grips[s === 'l' ? 'r' : 'l'].on && !this.wheelOn) { other.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(turn.clone().applyQuaternion(pq.invert()), -g.lean * 0.9)); other.updateMatrixWorld(true); } } }
      const dir = g.at.clone().sub(sh), far = dir.length() - palm; dir.normalize(); const e = g.w * g.w * (3 - 2 * g.w) * Math.min(1, Math.max(0, 1 - (far - arm) / 0.4)); if (e <= 0) continue; // out of reach: let go
      const q = ha.getWorldQuaternion(new THREE.Quaternion()), down = new THREE.Vector3(0, -0.35, 0).add(el);
      twoBoneIK(up, lo, ha, g.at.clone().addScaledVector(dir, -palm), down, e);
      ha.quaternion.copy(ha.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); ha.updateMatrixWorld(true); 
      // the fingers go over the grip and close, the thumb's side up and in
      const body = this.object.getWorldQuaternion(new THREE.Quaternion()), out = s === 'l' ? 1 : -1, F = this.animator.fistPose.q; this.turnHand(s, dir, new THREE.Vector3(-0.75 * out, 0.66, 0).applyQuaternion(body), e * 0.8);
      for (const j of (GRIP_JOINTS[s] ??= Object.keys(JI).filter((n) => new RegExp(`^(index|middle|ring|pinky|thumb)_0[123]_${s}$`).test(n)).map((n) => (JI as Record<string, number>)[n]))) { const k = j * 4; this.bones[j].quaternion.slerp(new THREE.Quaternion(F[k], F[k + 1], F[k + 2], F[k + 3]), e * 0.72); this.bones[j].updateMatrixWorld(true); }
    }
  }
  private seatHip = false; private seatFloor: number | null = null; private floorW = 0;
  private floorFeet(dt: number) {
    const on = this.seat && this.seatFloor !== null && !/^(car|cab)_/.test(this.seatClip); if (!on) { this.floorW = 0; return; }
    this.floorW += (1 - this.floorW) * Math.min(1, dt * 9); const q = this.object.quaternion, fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q), out = new THREE.Vector3(1, 0, 0).applyQuaternion(q), rear = this.seatClip !== 'drive';
    for (const s of ['l', 'r'] as const) {
      const th = this.bones[JI[`thigh_${s}`]], ca = this.bones[JI[`calf_${s}`]], fo = this.bones[JI[`foot_${s}`]], hip = worldPos(th, new THREE.Vector3()), knee = worldPos(ca, new THREE.Vector3()), L = hip.distanceTo(knee) + knee.distanceTo(worldPos(fo, new THREE.Vector3())), sg = s === 'l' ? 1 : -1;
      const y = this.seatFloor! + this.asm.joints[JI[`foot_${s}`] * 3 + 1], reach = Math.sqrt(Math.max(0.05, (L * (rear ? 0.76 : 0.87)) ** 2 - (hip.y - y) ** 2)), at = hip.clone().addScaledVector(fwd, reach).addScaledVector(out, sg * 0.05); at.y = y;
      twoBoneIK(th, ca, fo, at, knee.clone().addScaledVector(fwd, 0.2).addScaledVector(out, sg * 0.08).add(new THREE.Vector3(0, 0.8, 0)), this.floorW);
      // heel down, toes up toward the pedals
      const pitch = rear ? -0.12 : -0.5, want = new THREE.Quaternion().setFromAxisAngle(out, pitch).multiply(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sg * 0.1)), now = fo.getWorldQuaternion(new THREE.Quaternion());
      const ball = worldPos(this.bones[JI[`ball_${s}`]], new THREE.Vector3()).sub(worldPos(fo, new THREE.Vector3())).normalize(), line = new THREE.Vector3(0, -0.42, 0.9).normalize().applyQuaternion(want), turn = new THREE.Quaternion().setFromUnitVectors(ball, line), P = fo.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
      fo.quaternion.slerp(P.multiply(turn.multiply(now)), this.floorW); fo.updateMatrixWorld(true);
    }
  }
  /**
   * Mounted (police horse, vehicles' Horse: h.anchors() each frame, world space). The pelvis sits on the saddle seat and
   * follows it (the horse's gait is the bounce); the rider faces from the saddle towards the bit rings; legs reach the
   * stirrups (two-bone IK); both hands hold the reins low over the withers: riderHands() is the point to hand to
   * horse.reinsTo. null dismounts (stand-up is the engine's: place the character beside the horse).
   *   ch.setRide(() => horse.anchors()); ...each frame: horse.reinsTo = ch.riderHands();
   */
  setRide(src: (() => RideAnchors) | null) {
    this.ride = src ? { src, lag: 0, lagV: 0, prevY: null, prevV: 0 } : null;
    if (src) void this.play('ride', { loop: true }); else { this.animator.stop('full'); this.setHandTarget('l', null); this.setHandTarget('r', null); }
  }
  /** The hands' rein grip (world), while mounted. */
  riderHands(out = new THREE.Vector3()): THREE.Vector3 | null { return this.ride ? out.copy(this.rideGrip) : null; }
  private ride: { src: () => RideAnchors; lag: number; lagV: number; prevY: number | null; prevV: number } | null = null;
  private rideGrip = new THREE.Vector3();
  private rideFrame(dt: number) {
    const r = this.ride!, a = r.src();
    if (!a.saddle) return;
    const seat = new THREE.Vector3().setFromMatrixPosition(a.saddle);
    // forward: from the seat towards the bit rings (the horse's own axes stay its business); else the saddle's z
    const fwd = new THREE.Vector3();
    if (a.bitL && a.bitR) fwd.addVectors(a.bitL, a.bitR).multiplyScalar(0.5).sub(seat); else fwd.setFromMatrixColumn(a.saddle, 2);
    fwd.y = 0; if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, 1); fwd.normalize();
    this.yaw = Math.atan2(fwd.x, fwd.z);
    this.object.rotation.set(0, this.yaw, 0);
    // the body's lag behind the saddle's vertical motion (a damped spring): the rider absorbs the gait, the head steadier
    if (dt > 0) {
      const vy = r.prevY === null ? 0 : (seat.y - r.prevY) / dt, ay = (vy - r.prevV) / dt;
      r.prevY = seat.y; r.prevV = vy;
      const w = 9; r.lagV += (-w * w * r.lag - 2 * 0.6 * w * r.lagV - Math.max(-30, Math.min(30, ay)) * 0.002) * dt; r.lag += r.lagV * dt;
    }
    // pelvis onto the seat: shift the root by the difference (the clip shapes the body, the saddle places it)
    const k = this.restPelvis[1] / (this.lib.restPelvisHeight || 0.873);
    this.object.updateMatrixWorld(true);
    const pel = new THREE.Vector3().setFromMatrixPosition(this.bones[JI.pelvis].matrixWorld);
    const want = seat.clone().add(new THREE.Vector3(0, 0.09 * k, 0)).addScaledVector(fwd, -0.02 * k);
    this.object.position.add(want.sub(pel));
    this.object.updateMatrixWorld(true);
    // spine absorbs: a little pitch from the lag
    const sp = this.bones[JI.spine_02]; sp.rotateX(Math.max(-0.12, Math.min(0.12, r.lag * 2.5))); sp.updateMatrixWorld(true);
    // legs to the stirrups, knees forward
    for (const [s, st] of [['l', a.stirrupL], ['r', a.stirrupR]] as const) {
      if (!st) continue;
      const thigh = this.bones[JI[`thigh_${s}`]], calf = this.bones[JI[`calf_${s}`]], foot = this.bones[JI[`foot_${s}`]];
      const knee = new THREE.Vector3().setFromMatrixPosition(calf.matrixWorld).addScaledVector(fwd, 0.4);
      // the ball of the foot in the stirrup: the ankle sits a little above and behind the tread
      twoBoneIK(thigh, calf, foot, st.clone().add(new THREE.Vector3(0, 0.07 * k, 0)).addScaledVector(fwd, -0.05 * k), knee);
    }
    // hands: low over the withers, a fist's width apart
    const right = rightOf(fwd);
    this.rideGrip.copy(seat).add(new THREE.Vector3(0, 0.3 * k, 0)).addScaledVector(fwd, 0.34 * k);
    this.setHandTarget('l', this.rideGrip.clone().addScaledVector(right, -0.06 * k), 1);
    this.setHandTarget('r', this.rideGrip.clone().addScaledVector(right, 0.06 * k), 1);
  }
  private wheel: { center: THREE.Vector3; axis: THREE.Vector3; up: THREE.Vector3; radius: number } | null = null;
  private steer = 0;
  /**
   * Hands on a steering wheel (world space): centre, axis (the wheel's normal, pointing at the
   * driver), up (12 o'clock) and rim radius. steer -1..1 (left..right) turns the grips around the
   * rim by up to ±90°. Call every frame with the vehicle's steer (or once, and setSteer()). null = off.
   */
  setWheel(w: { center: THREE.Vector3; axis: THREE.Vector3; up: THREE.Vector3; radius: number } | null, steer = this.steer) {
    this.wheel = w ? { center: w.center.clone(), axis: w.axis.clone().normalize(), up: w.up.clone().normalize(), radius: w.radius } : null;
    this.steer = steer;
    if (!w) { this.setHandTarget('l', null); this.setHandTarget('r', null); }
  }
  setSteer(steer: number) { this.steer = Math.max(-1, Math.min(1, steer)); }
  private wheelHands() {
    const w = this.wheel; if (!w) return;
    const right = new THREE.Vector3().crossVectors(w.up, w.axis).normalize();
    const up = new THREE.Vector3().crossVectors(w.axis, right).normalize();
    // ten to two, turned with the wheel; the hand joint sits a little toward the driver of the grip
    const turn = -this.steer * Math.PI / 2;
    for (const [side, a0] of [['l', Math.PI * (150 / 180)], ['r', Math.PI * (30 / 180)]] as const) {
      const a = a0 + turn;
      const p = w.center.clone().addScaledVector(right, Math.cos(a) * w.radius).addScaledVector(up, Math.sin(a) * w.radius).addScaledVector(w.axis, 0.035);
      this.handTargets[side] = p; this.handW[side] = 1;
    }
  }
  setGround(fn: GroundFn | null) { this.ground = fn; }
  private lastRootPos: THREE.Vector3 | null = null;
  /**
   * Forget planted-foot locks and the foot-IK / step history: call after placing or warping the character (spawn,
   * cutscene placement, teleport). Also done automatically when the root moves more than 1 m in one update.
   */
  resetFootLocks() {
    for (const side of ['l', 'r'] as const) { const L = this.footLock[side]; L.w = 0; L.was = false; L.step = null; }
    this.pelvisDrop = 0; this.stepOff = 0; this.stepVel = 0; this.lastRootY = null;
    this.lastRootPos = null;
  }
  /** Move the character to a world position (and heading, radians) as a teleport: foot locks and IK history reset. */
  teleport(x: number, y: number, z: number, yaw?: number) {
    this.object.position.set(x, y, z);
    if (yaw !== undefined) this.yaw = yaw;
    this.resetFootLocks();
    this.lastRootPos = new THREE.Vector3(x, y, z);
  }
  /** The modelled garment kit this outfit wears (a test override, else the outfit's own, if loaded); rbGarment: false opts out */
  private garmentAsset(): GarmentAsset | undefined {
    const o = this.desc.overrides?.rbGarment;
    if (o === false) return undefined;
    if (o) return o as GarmentAsset;
    return this.outfit.modelled ? requestKit(this.outfit.modelled.id) : undefined;
  }

  /** desc.overrides: shallow per-slot outfit overrides; they survive wardrobe changes */
  private applyOutfitOverrides() {
    if (this.desc.overrides) for (const [k, v] of Object.entries(this.desc.overrides)) if ((k in this.outfit || k === 'modelled') && k !== 'hair' && k !== 'rbHead' && k !== 'skinTone' && k !== 'headTint' && k !== 'ourHair' && k !== 'rbGarment') {
      const cur = (this.outfit as unknown as Record<string, unknown>)[k];
      (this.outfit as unknown as Record<string, unknown>)[k] = v && typeof v === 'object' && !Array.isArray(v) && cur && typeof cur === 'object' ? { ...cur, ...v } : v;
    }
  }

  /** A composed look from gameplay's clothing catalogue (wardrobe/looks.ts): garment ids + witness colour words over the current outfit. */
  setLook(pieces: LookPiece[]) {
    const { outfit, wig } = composeLook(this.outfit, pieces, this.appearance.sex, this.desc.seed);
    this.outfit = outfit;
    if (wig) this.appearance = { ...this.appearance, hair: { ...this.appearance.hair, color: wig } };
    this.applyOutfitOverrides();
    this.build();
    this.applyHands();
  }

  /** draws a library head (not our generated one) */
  get isDisposed() { return this.disposed; }
  get hasHead() { return !!this.headHeld; }
  /**
   * A named character built before its head was there takes it once it is (index.ts headLater): rebuilt in place, pose, clothes and
   * props kept. body, lod: a cutscene's full-detail body on Low. False: gone meanwhile, still being built, or the head is no longer alive.
   */
  adoptHead(o: { rbHead: HeadAsset; headTint?: [number, number, number]; ourHair?: boolean; body?: BodyModel; lod?: number }): boolean {
    if (this.disposed || this.deferredPending || this.staging || !headLive(o.rbHead)) return false;
    const { rbGarment, ...rest } = (this.desc.overrides ?? {}) as Record<string, unknown>, keep = o.body ? rest : { ...rest, ...(rbGarment === undefined ? {} : { rbGarment }) }; // (the full body wears its kit)
    this.desc = { ...this.desc, overrides: { ...keep, rbHead: o.rbHead, ...(o.headTint ? { headTint: o.headTint } : {}), ourHair: o.ourHair } as CharacterDesc['overrides'] };
    acquireHead(o.rbHead); if (this.headHeld) releaseHead(this.headHeld); this.headHeld = o.rbHead; this.prebuiltHead = null;
    if (o.body) { this.model = o.body; this.lod = o.lod ?? this.lod; }
    this.build(); this.animator.setRestJoints(this.asm.joints); this.applyHands(); return true;
  }

  setWardrobe(set: string) {
    // gameplay's named sets (teddy.desk, leisure.tan, ...) compose over the lead's default outfit
    if (!this.wardrobeSets?.[set] && GAMEPLAY_SETS[set]) { this.outfit = this.wardrobeSets?.default ? this.wardrobeSets.default(this.desc.seed) : this.outfit; this.setLook(GAMEPLAY_SETS[set]); return; }
    const gen = this.wardrobeSets?.[set];
    this.outfit = gen ? gen(this.desc.seed) : generateOutfit(this.desc.seed ^ (set.length * 0x9e3779b9), { sex: this.appearance.sex, age: this.appearance.age, archetype: this.desc.archetype, ...this.outfitCtx });
    this.applyOutfitOverrides();
    this.build();
    this.applyHands();
  }
  on(type: 'footstep' | 'contact' | 'hail' | 'shot' | 'disarm', cb: (e: any) => void) { (this.listeners[type] ??= []).push(cb); }
  private emit(type: string, e: any) { for (const cb of this.listeners[type] ?? []) cb(e); }

  update(dt: number) {
    if (this.kitHideUntil || this.hiddenForKit) {
      if (this.kitHideUntil && performance.now() > this.kitHideUntil) { this.kitHideUntil = 0; kitStats.capHits++; console.warn(`[characters] ${this.object.name}: kit not loaded within ${KIT_HIDE_MS} ms: shown on our pieces until it lands`); }
      const hide = this.kitHideUntil > 0;
      if (hide !== this.hiddenForKit) { this.hiddenForKit = hide; for (const m of this.meshes) m.visible = !hide; }
    }
    if (!this.hiddenForKit) this.everShown = true;
    const t0 = performance.now();
    const rawDt = dt; dt = Math.min(dt, 0.1);
    if (this.ride) {
      this.animator.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: this.yaw, mode: 'walk' }, dt);
    } else if (this.seat) {
      this.seat.decompose(this.object.position, this.object.quaternion, _v);
      if (this.seatHip) {
        // root under and in front of the seat point: the drive clip's pelvis offset, scaled to this body
        const k = this.restPelvis[1] / (this.lib.restPelvisHeight || 0.873);
        this.object.position.add(new THREE.Vector3(0, -0.514 * k, 0.296 * k).applyQuaternion(this.object.quaternion));
      }
      this.yaw = new THREE.Euler().setFromQuaternion(this.object.quaternion, 'YXZ').y;
      this.animator.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: this.yaw, mode: 'walk' }, dt);
    } else if (this.climb) {
      this.object.position.copy(this.climb.root); this.yaw = this.climb.yaw; this.object.rotation.set(0, this.yaw, 0); this.stepOff = this.stepVel = 0;
      this.animator.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: this.yaw, mode: 'walk' }, dt);
    } else {
      // turn towards the requested heading (smoothed; fast when running)
      const wob = this.animator.drunk ? this.animator.drunk * (Math.sin(this.clock * 1.3) * 0.28 + Math.sin(this.clock * 0.41) * 0.18) : 0;
      let d = this.sat?.stool ? 0 : this.loco.heading + wob - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 12);
      this.object.rotation.set(0, this.yaw, 0);
      // low cover: crouched behind it until aiming (then up over it)
      const mode = this.wrig?.wantsCrouch() ? 'crouch' as const : this.wrig?.cover?.height === 'low' && this.loco.mode === 'crouch' && this.wrig.state === 'drawn' && this.animator.gun.aim ? 'walk' as const : this.loco.mode;
      this.animator.setLocomotion({ ...this.loco, velocity: this.markVelocity(rawDt), mode, heading: this.yaw }, dt);
    }
    // steps (kerbs, stoops, stairs): the controller snaps the capsule up or down up to 0.4 m in
    // one frame. Keep the body where it was and let a critically damped spring (about 0.25 s)
    // carry it over, while foot IK plants each foot on the true ground: a dip and recover, no pop.
    this.clock += dt;
    // a teleport or warp (the root jumped > 1 m in one update, e.g. newGame moving the lead 120 m, a cine cut placing an
    // actor): drop the foot locks and IK history, or the planted feet reach back to the old spot and fold the legs
    // (engine: feet 0.61 m up, kneeling at spawn)
    { const p = this.object.position; if (this.lastRootPos && Math.sqrt((p.x - this.lastRootPos.x) ** 2 + (p.y - this.lastRootPos.y) ** 2 + (p.z - this.lastRootPos.z) ** 2) > 1) { this.resetFootLocks(); this.lookSnap = true; } (this.lastRootPos ??= new THREE.Vector3()).copy(p); }
    const rootY = this.object.position.y;
    if (this.lastRootY !== null && this.loco.grounded && !this.seat && !this.ride && !this.climb && this.stepSmoothing) {
      const dy = rootY - this.lastRootY;
      if (Math.abs(dy) > 0.02 && Math.abs(dy) < 0.45) {
        this.stepOff -= dy;
        // two risers' height within 0.9 s of one another in the same direction: a staircase (stair gait). Small edges in the pavement one after another are none:
        // people along the kerb leaned and lifted their knees as if climbing
        this.stairRise = this.clock - this.lastStepAt < 0.9 && Math.sign(dy) === this.stairSign ? this.stairRise + Math.abs(dy) : Math.abs(dy); if (this.stairRise > 0.22) this.stairT = 1;
        this.stairSign = Math.sign(dy); this.lastStepAt = this.clock;
      }
    }
    this.lastRootY = rootY;
    // exact critically damped step (stable at any dt): the explicit form diverged once w*dt > 1, i.e.
    // on any 70+ ms frame (load hitches, software rendering), flinging the skinned body ~1e11 m up
    [this.stepOff, this.stepVel] = criticalSpring(this.stepOff, this.stepVel, 14, dt);
    this.stairT = Math.max(0, this.stairT - dt / 0.9);
    this.animator.stair = this.stairT * this.stairSign;
    this.reloadStep(dt); this.guardStep(dt);
    if (!this.animator.hipSide && this.meshes.length) this.animator.hipSide = this.hipSide();
    this.animator.update(dt);
    // apply pose
    const pose = this.animator.pose;
    for (let j = 0; j < this.bones.length; j++) this.bones[j].quaternion.fromArray(pose.q, j * 4);
    // a sitting clip played free-standing (UI cinematics: an actor placed at a theatre seat plays Sitting_Idle_Loop): the
    // clip puts the pelvis ~0.34 m behind the root, so an actor placed AT the seat sat inside the seat back and read as a
    // bust on top of it (board_cine_09, P0). Keep the hips over the root while seated: place the root on the seat point.
    const full = this.seat || this.ride ? null : this.animator.playing('full');
    this.sitBlend += ((full && SIT_CLIP.test(full) ? 1 : 0) - this.sitBlend) * Math.min(1, dt * 5);
    // ...and sitting back: moviegoers sit back in the seat, they don't perch on its front edge leaning forward (oversight,
    // board 96 side view). The hips go SIT_BACK behind the seat point (the seat back is 0.25 m behind it: the cinematics
    // contract, tests/seated.test.ts), the spine reclines against the back, the neck and head come back to upright
    const stout = 0.028 * Math.min(1, Math.max(0, (this.stoutness - 0.7) / 0.3)); // (a thick back meets it sooner)
    const px = pose.pelvis[0] + (this.restPelvis[0] - pose.pelvis[0]) * this.sitBlend, pz = pose.pelvis[2] + (this.restPelvis[2] - SIT_BACK + stout - pose.pelvis[2]) * this.sitBlend;
    this.bones[JI.pelvis].position.set(px, pose.pelvis[1] + this.asm.lift * 0 + this.pelvisDrop + this.stepOff, pz);
    if (this.seat ? this.seatFrom : this.seatLast) this.seatRoot(px, pz); else if (this.seat) (this.seatLast ??= { p: new THREE.Vector3(), yaw: 0 }).p.copy(this.object.position), this.seatLast.yaw = this.yaw;
    this.object.updateMatrixWorld(true);
    if (this.sitBlend > 0.01) {
      const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(this.object.getWorldQuaternion(new THREE.Quaternion())), q = new THREE.Quaternion(), pq = new THREE.Quaternion();
      const tilt = (j: number, ang: number) => { const b = this.bones[j]; b.parent!.getWorldQuaternion(pq); const la = ax.clone().applyQuaternion(pq.invert()); b.quaternion.premultiply(q.setFromAxisAngle(la, ang * this.sitBlend)); b.updateMatrixWorld(true); };
      for (const [j, k] of SIT_RECLINE) tilt(j, k);
    }
    // procedural layers
    if (this.risen) this.riseOut(dt);
    if (this.sat) this.sitStep(dt);
    else if (this.ride) this.rideFrame(dt);
    else if (this.climb) this.climbLimbs();
    else if (!this.seat && this.sitBlend < 0.5 && !full?.startsWith('seat_')) this.footIK(dt); // seated: the clip places the feet (IK planted them back under the hips)
    if (this.risen && !this.sat) this.riseFeet();
    this.floorFeet(dt);
    this.wrig?.update(dt);
    // head snap from a head hit (critically damped spring, ~0.4 s)
    if (Math.abs(this.snap.a) > 1e-4 || Math.abs(this.snap.v) > 1e-3) {
      const w = 16; this.snap.v += (-w * w * this.snap.a - 2 * w * this.snap.v) * dt; this.snap.a += this.snap.v * dt;
      for (const [b, k] of [[JI.neck_01, 0.4], [JI.Head, 0.6]] as const) {
        const bone = this.bones[b]; const pq = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
        bone.quaternion.premultiply(pq.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(this.snap.axis, this.snap.a * k)).multiply(pq));
        bone.updateMatrixWorld(true);
      }
    }
    if (this.prop?.kind === 'broom') aimBroom(this.prop.mesh, this.bones, this.object);
    this.wheelHands(); this.gripHand(dt);
    this.pairIK(dt);
    this.handIK();
    this.headSteady(dt); this.lookAtLayer(dt); this.levelHead();
    this.faceLayer(dt);
    this.skirt?.update(this.bones, dt);
    if (this.skirtSeat && this.skirt) { const S = this.skirtSeat, l = this.skirt.lapNow, sit = S.sit ? l > 0.25 : l > 0.6; if (sit !== S.sit) { S.sit = sit; seatSkirt(S.geo, S.rig, sit, S.hung); } }
    // events
    for (const e of this.animator.drainEvents()) {
      if (e.type === 'footstep' && e.foot) {
        const b = this.bones[JI[`ball_${e.foot}`]];
        const pos = worldPos(b, new THREE.Vector3());
        const g = this.ground?.(pos.x, pos.z);
        if (g) pos.y = g.y; // the sound source is the contact point on the ground
        this.emit('footstep', { type: 'footstep', foot: e.foot, position: pos, surface: g?.surface ?? 'concrete', speed: e.speed ?? 0, character: this } satisfies FootstepEvent);
      } else if (e.type === 'contact') {
        const hand = e.data?.foot ? (`ball_${e.data.foot}` as 'ball_r') : e.data?.hand === 'l' ? 'hand_l' : 'hand_r';
        this.emit('contact', { type: 'contact', hand: e.data?.hand, what: e.data?.what, position: worldPos(this.bones[JI[hand]], new THREE.Vector3()), character: this } satisfies ContactEvent);
      } else if (e.type === 'reload' || e.type === 'stroke') this.emit(e.type, { type: e.type, ...e.data, position: worldPos(this.bones[JI[e.data?.hand === 'l' ? 'hand_l' : 'hand_r']], new THREE.Vector3()), character: this });
      else if (e.type === 'hail') this.emit('hail', { type: 'hail', character: this, position: this.object.position.clone() });
    }
    for (const d of this.dropped) if (!d.rest) stepDropped(d, dt, this.ground);
    this.lastUpdateMs = performance.now() - t0;
  }

  /** Feet onto the ground (curbs 0.15 m, stairs, slopes), pelvis lowered to reach, planted feet locked. */
  private footIK(dt: number) {
    if (!this.ground) return;
    const lift = this.asm.lift;
    let need = 0;
    const targets = _ikTargets; targets.l = targets.r = null;
    // standing turn stepper: planted feet hold their spot AND their yaw while the body turns over them; a foot left more than
    // STEP_POS or STEP_YAW off its stance lifts and steps to it (the other foot down; the turn side's foot first). Without it
    // the idle's feet stayed locked where they were: a 90° turn left the legs wrung 98° round until the ped walked off
    // (tools/characters/turn-feet.ts). ?oldturn: the old behaviour
    this.standW += ((this.animator.standing && !OLD_TURN ? 1 : 0) - this.standW) * Math.min(1, dt * 8);
    // the body's own yaw rate this frame (the animator's is smoothed: it read 1.5 rad/s while the body already turned at 6,
    // and a step timed for 1.5 let the planted foot be carried 20 cm)
    const yawRate = dt > 0 ? wrapA(this.yaw - this.lastYawIK) / dt : 0; this.lastYawIK = this.yaw;
    this.yawRateIK += (yawRate - this.yawRateIK) * Math.min(1, dt * 30);
    const stand = this.standW > 0.5, turnRate = this.yawRateIK, root = this.object.position;
    const errs = _ikErrs; errs.l = errs.r = 0;
    this.sinceStep += dt; this.sinceTurn = Math.abs(turnRate) > 0.6 ? 0 : this.sinceTurn + dt;
    // a new turn (after 0.4 s without one) opens with the turn side's foot
    if (this.sinceTurn > 0.4) { this.turnFoot = null; this.sinceTurnStart = 1; }
    for (const side of ['l', 'r'] as const) {
      const foot = this.bones[JI[`foot_${side}`]], ball = this.bones[JI[`ball_${side}`]];
      const fp = worldPos(foot, _fp), bp = worldPos(ball, _v2);
      const restAnkle = this.asm.joints[JI[`foot_${side}`] * 3 + 1]; // ankle height above the sole incl. shoe lift
      const gh = this.ground(fp.x, fp.z), gt = this.ground(bp.x, bp.z);
      if (!gh) continue;
      const rootY = this.object.position.y;
      // animated height of the ankle above the character's base plane
      const raised = Math.max(0, this.pelvisDrop), animAbove = fp.y - raised - rootY - restAnkle; // (the hips raised over a standing leg do not lift the feet)
      // a hit far above the character's own base (a rail, a ledge, a car roof beside him) is not ground for a standing foot:
      // the IK lifted Teddy's foot 0.7 m onto the prow rail in M32. Anything over one high step (0.45 m) falls back to the
      // base plane; the step-up itself is the controller's job, not the foot IK's.
      const ghY = gh.y - rootY > FOOT_IK_MAX_STEP ? rootY : gh.y, gtY = gt ? (gt.y - rootY > FOOT_IK_MAX_STEP ? rootY : gt.y) : ghY;
      const groundY = Math.max(ghY, gtY);
      // a foot over ground higher than the body's (the one behind going down, the one ahead going up) only has to clear that
      // tread: the clip's full lift on top of it folded the knee to 114-131 degrees, a heel at the seat. ?oldstair
      const high = OLD_STAIR ? 0 : Math.min(1, Math.max(0, (groundY - rootY) / 0.2));
      // (falling or getting up on a pointed foot: the toe stays on the ground, not 4 cm in it)
      const toe = this.animator.grounding ? groundY + 0.015 - (bp.y - fp.y) : -Infinity;
      const desired = Math.max(toe, groundY + restAnkle + Math.max(0, animAbove) * (1 - 0.75 * high));
      // slope normal from heel/toe heights
      _n.set(0, 1, 0);
      if (gt) { const dz = _v.subVectors(bp, fp); const l = Math.sqrt(dz.x * dz.x + dz.z * dz.z) || 1; const slope = (gt.y - gh.y) / l; _n.set(-dz.x / l * slope, 1, -dz.z / l * slope).normalize(); }
      const lock = this.footLock[side];
      // the animated foot's yaw (heel to ball); a foot pointing steeply down has no such line, only a few mm of noise: then the body's own way
      // (caught so in mid-swing by a halt, the pivot below threw the foot 6 to 10 cm in one frame)
      const flat2 = (bp.x - fp.x) ** 2 + (bp.z - fp.z) ** 2, steep = !OLD_LOCK && flat2 < 0.25 * bp.distanceToSquared(fp), fy = steep ? this.yaw + (side === 'l' ? 0.15 : -0.15) : Math.atan2(bp.x - fp.x, bp.z - fp.z);
      const planted = this.animator.planted[side] || stand;
      if (planted && !lock.was) { lock.pos.set(fp.x, desired, fp.z); lock.yaw = fy; }
      // let go, the foot swings on with what was left between it and its spot, and that fades (held to the spot itself while it swung
      // away, the leg was pulled straight and the knee snapped: 1000 degrees a second for a captured 450). ?oldlock
      if (!planted && !OLD_LOCK) { if (lock.was) { lock.ox = lock.pos.x - fp.x; lock.oz = lock.pos.z - fp.z; }
        // (a leg already stretched to its spot gives that way sooner: it stayed straight for four frames and then bent at once)
        const hp = worldPos(this.bones[JI[`thigh_${side}`]], _knee), full = this.bones[JI[`calf_${side}`]].position.length() + this.bones[JI[`foot_${side}`]].position.length(), far = Math.hypot(fp.x + lock.ox * lock.w - hp.x, desired - hp.y, fp.z + lock.oz * lock.w - hp.z);
        const k = Math.min(1, Math.max(0, (far / full - 0.95) / 0.045)); const o = Math.hypot(lock.ox, lock.oz), give = 1 - Math.min(0.45, (GIVE_WAY * dt) / Math.max(1e-4, o)) * k; lock.ox *= give; lock.oz *= give;
        lock.pos.set(fp.x + lock.ox, desired, fp.z + lock.oz); }
      lock.was = planted;
      // setting off with a foot still in the air: it goes on from there (sent back to where it had lifted, it jumped 17 cm)
      if (!stand && lock.step) { if (!OLD_LOCK) { lock.pos.set(lock.sx, desired, lock.sz); lock.yaw = fy; lock.lift = Math.max(0, lock.sy); } lock.step = null; }
      lock.w += ((planted ? 1 : 0) - lock.w) * Math.min(1, dt * 14);
      const T = _ikT[side], tp = T.pos.set(fp.x, desired, fp.z);
      let yawT: number | null = null;
      if (stand && lock.step) {
        // a step in flight: from where it lifted to the stance it will land in (the animated foot, carried ahead by the turn
        // still to come during the step), heel arcing ~6 cm over the ground
        // (a turn that speeds up mid-step quickens the step)
        const S = lock.step; S.dur = Math.min(S.dur, stepDur(turnRate)); S.t = Math.min(1, S.t + dt / S.dur);
        // lift, carry, place: the foot clears the ground before it travels and lands after (travel over the middle 84%; a
        // smoothstep over the whole step dragged it along the ground at both ends)
        const tm = Math.min(1, Math.max(0, (S.t - 0.08) / 0.84)), e = tm * tm * (3 - 2 * tm), ahead = turnRate * (1 - S.t) * S.dur * 0.8;
        const ox = fp.x - root.x, oz = fp.z - root.z, c = Math.cos(ahead), sn = Math.sin(ahead);
        const lx = root.x + ox * c + oz * sn, lz = root.z - ox * sn + oz * c;
        // the swing goes round the body (angle and distance about the root), not straight across: a straight line through the
        // stance crossed the stepping foot over the planted one on a 180° turn
        const fx = S.from.x - root.x, fz = S.from.z - root.z, r0 = Math.sqrt(fx * fx + fz * fz), r1 = Math.sqrt((lx - root.x) ** 2 + (lz - root.z) ** 2);
        const a0 = Math.atan2(fx, fz), a = a0 + wrapA(Math.atan2(lx - root.x, lz - root.z) - a0) * e, r = r0 + (r1 - r0) * e;
        tp.set(root.x + Math.sin(a) * r, desired + Math.sin(Math.PI * S.t) * Math.min(0.055, 0.02 + 0.15 * Math.sqrt((lx - S.from.x) ** 2 + (lz - S.from.z) ** 2)), root.z + Math.cos(a) * r);
        yawT = S.fromYaw + wrapA(fy + ahead - S.fromYaw) * e; lock.sx = tp.x; lock.sz = tp.z; lock.sy = tp.y - desired;
        if (S.t >= 1) {
          lock.pos.set(tp.x, desired, tp.z); lock.yaw = yawT; lock.step = null; this.sinceStep = 0;
          const g = this.ground?.(tp.x, tp.z);
          this.emit('footstep', { type: 'footstep', foot: side, position: new THREE.Vector3(tp.x, g?.y ?? desired, tp.z), surface: g?.surface ?? 'concrete', speed: 0.3, character: this } satisfies FootstepEvent);
        }
      } else if (lock.w > 0.01) {
        // a fast turn outruns the steps: the planted foot is carried round rather than the leg wringing round past PIVOT
        if (stand) {
          const tw = wrapA(lock.yaw - fy);
          if (Math.abs(tw) > PIVOT) {
            // the excess swivels the foot on its ball
            // (the foot as drawn last frame, after IK flattened it: the animated pose's shorter heel-to-ball line let the ball
            // slide a few cm per pivot)
            const len = lock.len || Math.sqrt((bp.x - fp.x) ** 2 + (bp.z - fp.z) ** 2), ny = fy + Math.sign(tw) * PIVOT;
            const bx = lock.pos.x + Math.sin(lock.yaw) * len, bz = lock.pos.z + Math.cos(lock.yaw) * len;
            const nx = bx - Math.sin(ny) * len, nz = bz - Math.cos(ny) * len;
            const sideX = Math.cos(this.yaw), sideZ = -Math.sin(this.yaw), want = side === 'l' ? 1 : -1; // +x of the body is its left
            // nearing the hips' line, the foot in the air lands now (within ~50 ms) so this one can step: pushing it back out
            // slid it 10-12 cm on a fast 180°, carrying it round the centre 11-33 cm
            const lat = ((nx - root.x) * sideX + (nz - root.z) * sideZ) * want;
            const other = this.footLock[side === 'l' ? 'r' : 'l'].step;
            if (lat < 0.06 && other) other.dur = Math.min(other.dur, other.t * other.dur + 0.05);
            lock.yaw = ny; lock.pos.x = nx; lock.pos.z = nz;
          }
        }
        tp.lerp(_v.set(lock.pos.x, desired, lock.pos.z), lock.w); if (stand) yawT = lock.yaw;
      }
      if (lock.lift > 1e-3) { tp.y += lock.lift; lock.lift *= Math.exp(-dt * 9); }
      // (just after a turn, a tighter stance: the last step squares the feet up. Not otherwise: idle_relaxed's weight shift
      // moves a foot ~6 cm and stepped every cycle)
      // (and on a fast turn the next foot goes as soon as it lags: at 7 rad/s, waiting for 25° left the planted foot to be
      // carried round 30 cm before its step)
      const ar = Math.abs(turnRate), settled = ar < 0.3 && this.sinceTurn < 1.5 ? 0.7 : ar > 1 ? 1 / (1 + (ar - 1) / 2) : 1;
      if (stand && !lock.step) errs[side] = Math.sqrt((lock.pos.x - fp.x) ** 2 + (lock.pos.z - fp.z) ** 2) / (STEP_POS * settled) + Math.abs(wrapA(lock.yaw - fy)) / (STEP_YAW * settled);
      foot.getWorldQuaternion(T.q); T.n.copy(_n); T.w = 1; T.yaw = yawT; T.fy = fy; targets[side] = T;
      need = Math.min(need, desired - fp.y + raised);
      void lift;
    }
    // moving feet pass beside each other, never through: side by side they keep a shoe's width between the ankles, the foot in the
    // air giving way (a sideways drift crossed them, a slow walk brushed them: tools/characters/feet-cross.ts). ?oldstance
    const tl = targets.l as FootTarget | null, tr = targets.r as FootTarget | null;
    if (!stand && !OLD_STANCE && tl && tr) {
      const sx = Math.cos(this.yaw), sz = -Math.sin(this.yaw), L = tl.pos, R = tr.pos, dx = L.x - R.x, dz = L.z - R.z; // (+x of the body is its left)
      const lat = dx * sx + dz * sz, fore = Math.abs(dx * -sz + dz * sx), min = 0.125 * Math.min(1, Math.max(0, (0.42 - fore) / 0.12)), miss = min - lat;
      if (miss > 0) {
        const wl = this.footLock.l.w, wr = this.footLock.r.w, kl = Math.abs(wl - wr) < 0.05 ? 0.5 : wl < wr ? 1 : 0;
        L.x += sx * miss * kl; L.z += sz * miss * kl; R.x -= sx * miss * (1 - kl); R.z -= sz * miss * (1 - kl);
        if (kl > 0.4) { this.footLock.l.pos.x += sx * miss * kl; this.footLock.l.pos.z += sz * miss * kl; } if (kl < 0.6) { this.footLock.r.pos.x -= sx * miss * (1 - kl); this.footLock.r.pos.z -= sz * miss * (1 - kl); }
      }
    }
    // which leg the walk should set off on: the standing one is the one ahead, or the one not in the air
    { const l = this.footLock.l, r = this.footLock.r, z = (l.pos.x - r.pos.x) * Math.sin(this.yaw) + (l.pos.z - r.pos.z) * Math.cos(this.yaw); this.animator.standsOn = l.step ? 'r' : r.step ? 'l' : z >= 0 ? 'l' : 'r'; }
    // start a step: the foot furthest off its stance, once the other is down and has been for a moment
    if (stand && !this.footLock.l.step && !this.footLock.r.step && this.sinceStep > (Math.abs(turnRate) > 3 ? 0.02 : 0.06)) {
      const lead: 'l' | 'r' = turnRate > 0 ? 'l' : 'r'; // turning left (+yaw) opens with the left foot
      // on a turn the feet take turns, the turn side's first, each as soon as it lags (half the threshold): picking the foot
      // furthest off let the outside foot step twice while the turn side's was carried round 10 cm (fast 180°)
      const turning = Math.abs(turnRate) > 1;
      if (turning && this.sinceTurnStart > 0.4 && !this.turnFoot) this.turnFoot = lead;
      const pick = turning && this.turnFoot ? (errs[this.turnFoot] >= 0.5 ? this.turnFoot : null)
        : errs.l >= 1 || errs.r >= 1 ? (errs.l > errs.r * 1.15 ? 'l' : errs.r > errs.l * 1.15 ? 'r' : lead) : null;
      if (pick && turning) this.turnFoot = pick === 'l' ? 'r' : 'l';
      if (pick) { const L = this.footLock[pick]; L.step = { t: 0, dur: stepDur(turnRate), from: L.pos.clone(), fromYaw: L.yaw }; L.sx = L.pos.x; L.sz = L.pos.z; L.sy = 0; }
    }
    // lower the pelvis so the lower foot can reach (never raise above the animated height)
    let targetDrop = Math.max(-0.35, need);
    // standing, the leg that carries the weight is all but straight: the filmed stands, on other people's legs, left both knees bent 17 to 28 degrees (a centimeter of the hips' height is ten degrees there)
    if (stand && need > -0.005 && this.animator.calmStand > 0.01) {
      let up = STAND_UP; const knee = Math.cos(((5 + 7 * Math.min(1, Math.max(0, (this.appearance.age - 58) / 14))) * Math.PI) / 180);
      for (const side of ['l', 'r'] as const) {
        const t = targets[side]; if (!t || this.footLock[side].step) continue;
        const h = worldPos(this.bones[JI[`thigh_${side}`]], _v), k = worldPos(this.bones[JI[`calf_${side}`]], _v2), A = h.distanceTo(k), B = k.distanceTo(worldPos(this.bones[JI[`foot_${side}`]], _knee)), len2 = A * A + B * B + 2 * A * B * knee, flat = (h.x - t.pos.x) ** 2 + (h.z - t.pos.z) ** 2;
        up = Math.min(up, t.pos.y + Math.sqrt(Math.max(0.01, len2 - flat)) - (h.y - this.pelvisDrop));
      }
      targetDrop = Math.max(targetDrop, up * this.animator.calmStand);
    }
    this.pelvisDrop += (targetDrop - this.pelvisDrop) * Math.min(1, dt * 10);
    this.bones[JI.pelvis].position.y = this.animator.pose.pelvis[1] + this.pelvisDrop + this.stepOff;
    this.bones[JI.pelvis].updateMatrixWorld(true);
    for (const side of ['l', 'r'] as const) {
      const t = targets[side]; if (!t) continue;
      const thigh = this.bones[JI[`thigh_${side}`]], calf = this.bones[JI[`calf_${side}`]], foot = this.bones[JI[`foot_${side}`]];
      // the knee points between the body's facing and the planted foot's (a foot held round by the stepper turns the knee with it)
      const ky = t.yaw === null ? this.yaw : this.yaw + wrapA(t.yaw - t.fy) * 0.5;
      const kneeFwd = worldPos(calf, _knee); kneeFwd.x += Math.sin(ky) * 0.5; kneeFwd.z += Math.cos(ky) * 0.5;
      twoBoneIK(thigh, calf, foot, t.pos, kneeFwd, t.w, OLD_LOCK ? 0 : KNEE_SOFT * this.object.scale.y);
      if (OLD_ALIGN) alignToNormal(foot, t.n, 0.8); else setFootWorld(foot, t.q, t.n, 0.8);
      if (t.yaw !== null) yawFootTo(foot, this.bones[JI[`ball_${side}`]], t.yaw);
      { foot.updateMatrixWorld(true); const f = worldPos(foot, _v), b = worldPos(this.bones[JI[`ball_${side}`]], _v2); this.footLock[side].len = Math.sqrt((b.x - f.x) ** 2 + (b.z - f.z) ** 2); }
    }
    // a leg let go of nearly straight: a centimeter less reach bent its knee 9 degrees in one frame
    for (const side of ['l', 'r'] as const) {
      const calf = this.bones[JI[`calf_${side}`]], was = this.kneeWas[side], turn = calf.quaternion.angleTo(was), most = KNEE_FAST * dt;
      if (this.footLock[side].w < 0.6 && turn > most && turn < 0.8 && this.loco.grounded && this.animator.walksCaptured) { calf.quaternion.copy(_cq.copy(was).slerp(calf.quaternion, most / turn)); calf.updateMatrixWorld(true); }
      was.copy(calf.quaternion);
    }
  }

  /** how far the belly and what is worn over it stand out ahead of the hips, at the height hands are folded (m); measured once on the drawn body */
  private bellyOut = -1;
  private belly(y: number) {
    if (this.bellyOut >= 0) return this.bellyOut; const J = this.asm.joints, pz = J[JI.pelvis * 3 + 2]; let m = 0.1;
    for (const me of this.meshes) { const P = me.geometry.attributes.position; if (!P) continue; for (let i = 0; i < P.count; i += 3) { const up = P.getY(i) - y, x = Math.abs(P.getX(i)); if (up > -0.05 && up < 0.2 && x < 0.2) m = Math.max(m, P.getZ(i) - pz - Math.max(0, up - 0.05) * 0.35 - Math.max(0, x - 0.09) * 0.4); } } // (the forearms come down over the belly's widest part, a hand's breadth higher than the hands)
    return (this.bellyOut = Math.min(0.42, m));
  }
  /** hands folded in front: brought together over this body's own belly, one across the other's wrist */
  private foldHands() {
    const wl = this.animator.clasp('l'), wr = this.animator.clasp('r'); if (wl < 0.01 && wr < 0.01) return; const hips = worldPos(this.bones[JI.pelvis], _ca), hl = worldPos(this.bones[JI.hand_l], _cb), hr = worldPos(this.bones[JI.hand_r], _cc), y = (hl.y + hr.y) / 2;
    const f = _v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), left = _v2.set(f.z, 0, -f.x), out = this.belly(y - this.object.position.y) + 0.035, side = ((hl.x + hr.x) / 2 - hips.x) * left.x + ((hl.z + hr.z) / 2 - hips.z) * left.z;
    for (const s of ['l', 'r'] as const) {
      const w = s === 'l' ? wl : wr; if (w < 0.01) continue; const x = s === 'l' ? 1 : -1, up = this.bones[JI[`upperarm_${s}`]], lo = this.bones[JI[`lowerarm_${s}`]], hand = this.bones[JI[`hand_${s}`]], keep = hand.getWorldQuaternion(_cq4.clone());
      const at = _ct.copy(hips).addScaledVector(f, out + (s === 'r' ? 0.03 : 0)).addScaledVector(left, side * 0.3 + x * 0.068); at.y = y + (s === 'r' ? 0.012 : -0.008);
      twoBoneIK(up, lo, hand, at, worldPos(lo, _cg).addScaledVector(left, x * 0.3).addScaledVector(_up, -0.35).addScaledVector(f, -0.1), w); const p = hand.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(); hand.quaternion.copy(p.multiply(keep)); hand.updateMatrixWorld(true);
    }
  }
  /** the right hand at the left cuff, bracelet or ring */
  private touchHands() {
    const T = this.animator.touch(); if (T.w < 0.01) return; const f = _v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)), left = _v2.set(f.z, 0, -f.x), h = worldPos(this.bones[JI.hand_l], _ca), hips = worldPos(this.bones[JI.pelvis], _cb);
    // the left hand first, to the middle, where the other can reach it without leaning over
    { const x = (h.x - hips.x) * left.x + (h.z - hips.z) * left.z; if (x > 0.07) { const u = this.bones[JI.upperarm_l], l = this.bones[JI.lowerarm_l], hd = this.bones[JI.hand_l], keep = hd.getWorldQuaternion(new THREE.Quaternion()); h.addScaledVector(left, 0.07 - x).addScaledVector(f, 0.05 * Math.min(1, (x - 0.07) / 0.1)); twoBoneIK(u, l, hd, h, worldPos(l, _cg).addScaledVector(left, 0.3).addScaledVector(_up, -0.4), T.w); const p = hd.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(); hd.quaternion.copy(p.multiply(keep)); hd.updateMatrixWorld(true); worldPos(hd, h); } }
    const e = worldPos(this.bones[JI.lowerarm_l], _cb), back = e.sub(h).normalize();
    const up = this.bones[JI.upperarm_r], lo = this.bones[JI.lowerarm_r], hand = this.bones[JI.hand_r], keep = hand.getWorldQuaternion(new THREE.Quaternion()), at = _ct.copy(h).addScaledVector(back, T.along).addScaledVector(f, 0.045).addScaledVector(left, -0.085); at.y += 0.02;
    twoBoneIK(up, lo, hand, at, worldPos(lo, _cg).addScaledVector(left, -0.3).addScaledVector(_up, -0.4), T.w); const p = hand.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(); hand.quaternion.copy(p.multiply(keep)); hand.updateMatrixWorld(true);
  }
  /** where the trousers' side is at the hip (their pockets) and the shirt's front at the breastbone, on the drawn body at rest (m) */
  private cloth: { of: unknown; side: number; /** the front of the hip where the pocket opens */ open: number; y: number; front: number; my: number } | null = null;
  /** how far out the hips go as dressed, from the thigh's joint down to where the fingers hang (jacket and skirt included), for the arms to pass beside them */
  private hipSide() {
    const J = this.asm.joints, y = J[JI.thigh_l * 3 + 1], z0 = J[JI.pelvis * 3 + 2], far = J[JI.lowerarm_l * 3] - 0.06; let side = 0;
    for (const me of this.meshes) { const P = me.geometry.attributes.position; if (!P || /hair/i.test(me.name)) continue; for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), v = P.getY(i); if (x < far && v < y + 0.05 && v > y - 0.17 && Math.abs(P.getZ(i) - z0) < 0.07) side = Math.max(side, x); } }
    return side;
  }
  private clothAt() {
    const of = this.meshes[0]?.geometry; if (this.cloth?.of === of && this.cloth) return this.cloth; const J = this.asm.joints, y = J[JI.thigh_l * 3 + 1] + 0.01, z0 = J[JI.pelvis * 3 + 2], my = J[JI.neck_01 * 3 + 1] - 0.16; let side = 0.13, open = 0.05, front = J[JI.spine_03 * 3 + 2] + 0.08;
    for (const me of this.meshes) { const P = me.geometry.attributes.position; if (!P || /hair/i.test(me.name)) continue; for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), v = P.getY(i), z = P.getZ(i); if (x < 0.26 && Math.abs(v - y) < 0.02 && Math.abs(z - z0) < 0.09) side = Math.max(side, x); if (x < 0.025 && Math.abs(v - my) < 0.02) front = Math.max(front, z); } }
    for (const me of this.meshes) { const P = me.geometry.attributes.position; if (!P || /hair/i.test(me.name)) continue; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y) < 0.025 && Math.abs(Math.abs(P.getX(i)) - side * 0.88) < 0.015) open = Math.max(open, P.getZ(i)); }
    return (this.cloth = { of, side, open: Math.min(open, z0 + 0.16), y, front, my });
  }
  /** a hand turned so that its fingers point along `dir` and its knuckles, little finger to index, along `across` */
  private turnHand(s: 'l' | 'r', dir: THREE.Vector3, across: THREE.Vector3, w: number) {
    const hand = this.bones[JI[`hand_${s}`]]; hand.updateMatrixWorld(true); const h = worldPos(hand, _cg), basis = (d: THREE.Vector3, a: THREE.Vector3) => { const x = d.clone().normalize(), z = new THREE.Vector3().crossVectors(x, a).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z)); };
    const now = basis(worldPos(this.bones[JI[`middle_01_${s}`]], new THREE.Vector3()).sub(h), worldPos(this.bones[JI[`index_01_${s}`]], new THREE.Vector3()).sub(worldPos(this.bones[JI[`pinky_01_${s}`]], new THREE.Vector3()))), was = hand.getWorldQuaternion(new THREE.Quaternion()), to = basis(dir, across).multiply(now.invert()).multiply(was);
    const p = hand.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(); hand.quaternion.copy(p.multiply(was.slerp(to, w))); hand.updateMatrixWorld(true);
  }
  /** what the right hand holds, brought to this person's own mouth: the end of a frank past the thumb, a pretzel's far edge, a cup's rim */
  private biteHand() {
    const w = this.animator.placed.mouth; if (w < 0.01) return; const k = this.object.scale.y, q = this.object.getWorldQuaternion(new THREE.Quaternion()), rot = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c).applyQuaternion(q).normalize(), what = this.prop?.kind;
    // fingers, knuckles (little finger to index); how far the bite lies from the wrist along fingers, knuckles and out of the palm
    const [F, K, at] = what === 'cup' ? [rot(0.8, 0.1, 0.45), rot(0.12, 0.86, -0.5), [0.07, 0.046, 0.03]] as const : what === 'pretzel' ? [rot(0.5, 0.4, -0.72), rot(0.1, 0.85, 0.45), [0.13, 0, 0.02]] as const : [rot(0.62, 0.72, 0.1), rot(0.6, 0.0, -0.8), [0.09, 0.08, 0.036]] as const;
    K.addScaledVector(F, -K.dot(F)).normalize(); const P = new THREE.Vector3().crossVectors(K, F), head = this.bones[JI.Head].getWorldQuaternion(new THREE.Quaternion()), m = worldPos(this.bones[JI.eye_l], new THREE.Vector3()).add(worldPos(this.bones[JI.eye_r], new THREE.Vector3())).multiplyScalar(0.5).add(new THREE.Vector3(0, this.lipsAt().y * k, (this.lipsAt().z + 0.002) * k).applyQuaternion(head));
    if (what === 'cup') m.addScaledVector(rot(0, 0.25, 1), 0.034);
    else m.y -= 0.012 * k;
    m.addScaledVector(F, -at[0]).addScaledVector(K, -at[1]).addScaledVector(P, -at[2]); const up = this.bones[JI.upperarm_r], lo = this.bones[JI.lowerarm_r];
    twoBoneIK(up, lo, this.bones[JI.hand_r], m, worldPos(up, new THREE.Vector3()).addScaledVector(rot(-0.5, -0.8, 0.1), 0.5), w); this.turnHand('r', F, K, w);
  }
  /**
   * Something small shared between people (M32's pretzel). `character.play('tear_ring' | 'give_piece' | 'take_piece' | 'eat_piece')`; 'contact' comes at the moment the ring gives
   * (what: 'tear', 1.35 s), the piece is let go (0.86 s) or taken (0.80 s), and at the bite. `giveTo(other)` plays both sides so that the two hands meet. What is held hangs from `pinchAt`.
   */
  giveTo(other: Character) {
    const a = worldPos(this.bones[JI.upperarm_r], new THREE.Vector3()), b = worldPos(other.bones[JI.upperarm_r], new THREE.Vector3()), at = a.clone().lerp(b, 0.5); at.y = Math.min(a.y, b.y) - 0.27; this.meet = at; other.meet = at.clone();
    return Promise.all([this.play('give_piece'), other.play('take_piece')]).then(() => { this.meet = other.meet = null; });
  }
  /** where the right hand meets another's in give_piece and take_piece (world); null: half a meter ahead, a little to the right */
  meet: THREE.Vector3 | null = null;
  /** the point between thumb and first finger, in the world: +z on past the fingertips, +y out over the thumb's side of the hand */
  pinchAt(s: 'l' | 'r', out = new THREE.Matrix4()): THREE.Matrix4 {
    const end = (n: string) => { const a = worldPos(this.bones[JI[`${n}_02_${s}` as keyof typeof JI]], new THREE.Vector3()), b = worldPos(this.bones[JI[`${n}_03_${s}` as keyof typeof JI]], new THREE.Vector3()); return b.addScaledVector(b.clone().sub(a), 0.8); };
    const i = end('index'), t = end('thumb'), p = i.clone().add(t).multiplyScalar(0.5), z = p.clone().sub(worldPos(this.bones[JI[`hand_${s}`]], new THREE.Vector3())).normalize(), y = worldPos(this.bones[JI[`index_01_${s}`]], new THREE.Vector3()).sub(worldPos(this.bones[JI[`pinky_01_${s}`]], new THREE.Vector3())); y.addScaledVector(z, -y.dot(z)).normalize(); return out.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z).setPosition(p);
  }
  /** a hand put so that its pinch is at a point: fingers along F, knuckles (little finger to index) along K */
  private pinchTo(s: 'l' | 'r', p: THREE.Vector3, F: THREE.Vector3, K: THREE.Vector3, w: number) {
    const up = this.bones[JI[`upperarm_${s}`]], lo = this.bones[JI[`lowerarm_${s}`]], hand = this.bones[JI[`hand_${s}`]], was = [up, lo, hand].map((b) => b.quaternion.clone()), q = this.object.getWorldQuaternion(new THREE.Quaternion()), pole = worldPos(up, new THREE.Vector3()).add(new THREE.Vector3(s === 'l' ? 0.35 : -0.35, -0.6, -0.15).applyQuaternion(q)), at = p.clone().addScaledVector(F, -0.1), M = new THREE.Matrix4();
    for (let n = 0; n < 4; n++) { twoBoneIK(up, lo, hand, at, pole, 1); this.turnHand(s, F, K, 1); at.add(p).sub(new THREE.Vector3().setFromMatrixPosition(this.pinchAt(s, M))); } twoBoneIK(up, lo, hand, at, pole, 1); this.turnHand(s, F, K, 1);
    if (w < 1) { [up, lo, hand].forEach((b, i) => { b.quaternion.copy(was[i].slerp(b.quaternion, w)); }); up.updateMatrixWorld(true); }
  }
  /** the fingers of a hand closed, this far */
  private fist(s: 'l' | 'r', w: number) {
    const F = this.animator.fistPose.q; for (const j of (GRIP_JOINTS[s] ??= Object.keys(JI).filter((n) => new RegExp(`^(index|middle|ring|pinky|thumb)_0[123]_${s}$`).test(n)).map((n) => (JI as Record<string, number>)[n]))) { const i = j * 4; this.bones[j].quaternion.slerp(new THREE.Quaternion(F[i], F[i + 1], F[i + 2], F[i + 3]), w); this.bones[j].updateMatrixWorld(true); }
  }
  /** a pole that stands 0.32 m ahead (engine/marchSigns.ts): the hands close round it, whatever the body under them does */
  private poleHands() {
    { const c = this.animator.playedW('rally_call'); if (c > 0.01) this.fist('r', c); }
    const w2 = this.animator.playedW('pole_two'), w1 = this.animator.playedW('pole_one'); if (w1 + w2 < 0.01) return; const k = this.object.scale.y, q = this.object.getWorldQuaternion(new THREE.Quaternion()), rot = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c).applyQuaternion(q), o = worldPos(this.object, new THREE.Vector3()), sh = worldPos(this.bones[JI.upperarm_r], new THREE.Vector3()).y - o.y;
    for (const s of ['l', 'r'] as const) {
      const w = s === 'l' ? w2 : Math.max(w1, w2); if (w < 0.01) continue; const x = s === 'l' ? 1 : -1, at = o.clone().add(rot(0, 0, 0.32)); at.y += Math.max(1.04, sh * (s === 'l' ? 0.95 : w1 > w2 ? 0.86 : 0.77)); // (the signs' poles end at a meter over the ground)
      const F = rot(-x * 0.62, 0.1, 0.78).normalize(), K = rot(x * 0.05, 1, -0.1).normalize(), P = s === 'r' ? new THREE.Vector3().crossVectors(K, F) : new THREE.Vector3().crossVectors(F, K), up = this.bones[JI[`upperarm_${s}`]], lo = this.bones[JI[`lowerarm_${s}`]], hand = this.bones[JI[`hand_${s}`]];
      twoBoneIK(up, lo, hand, at.addScaledVector(F, -0.082 * k).addScaledVector(P, -0.034 * k), worldPos(up, new THREE.Vector3()).add(rot(x * 0.35, -0.6, -0.1)), w); this.turnHand(s, F, K, w);
      this.fist(s, w);
    }
  }
  private shareHands() {
    const H = this.animator.share; if (H.w < 0.01) return; const k = this.object.scale.y, q = this.object.getWorldQuaternion(new THREE.Quaternion()), rot = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c).applyQuaternion(q), sm = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, t = H.t;
    if (H.name === 'tear_ring') {
      const w = H.w * sm(0.05, 0.6, t) * (1 - sm(1.85, 2.45, t)); if (w < 0.01) return; const C = this.clothAt(), J = this.asm.joints, chest = this.bones[JI.spine_03], mid = worldPos(chest, new THREE.Vector3()).add(rot(0, C.my - J[JI.spine_03 * 3 + 1] - 0.13, C.front - J[JI.spine_03 * 3 + 2] + 0.2).multiplyScalar(k));
      // a ring 14 cm across: the right hand turns it and draws; at 1.35 s it gives, the hand runs on a little and comes to rest
      const strain = sm(0.8, 1.3, t), gives = sm(1.33, 1.43, t), back = sm(1.45, 1.8, t), half = 0.066 + 0.008 * strain, far = half + 0.075 * gives - 0.03 * back, twist = (0.55 * strain) * (1 - back * 0.6);
      this.pinchTo('l', mid.clone().add(rot(half, 0, 0).multiplyScalar(k)), rot(-0.62, 0.05, 0.6).normalize(), rot(0.1, 0.98, -0.1 - 0.25 * strain).normalize(), w);
      this.pinchTo('r', mid.clone().add(rot(-far, 0.012 * gives * (1 - back), 0).multiplyScalar(k)), rot(0.62, 0.05 + 0.1 * twist, 0.6).normalize(), rot(-0.1, 0.98 - 0.3 * twist, -0.1 + twist).normalize(), w);
      return;
    }
    if (H.name === 'eat_piece') { const w = H.w * sm(0.55, 1.05, t) * (1 - sm(1.45, 1.95, t)); if (w < 0.01) return; const L = this.lipsAt(), head = this.bones[JI.Head].getWorldQuaternion(new THREE.Quaternion()), m = worldPos(this.bones[JI.eye_l], new THREE.Vector3()).add(worldPos(this.bones[JI.eye_r], new THREE.Vector3())).multiplyScalar(0.5).add(new THREE.Vector3(0, L.y * k, (L.z + 0.03) * k).applyQuaternion(head)); this.pinchTo('r', m, rot(0.5, 0.68, -0.42).normalize(), rot(-0.6, 0.15, -0.6).normalize(), w); return; }
    const gives = H.name === 'give_piece', w = H.w * sm(0.1, 0.74, t) * (1 - sm(gives ? 0.93 : 0.98, 1.5, t)); if (w < 0.01) return;
    const at = this.meet?.clone() ?? this.object.localToWorld(new THREE.Vector3(gives ? -0.35 : -0.05, 1.08, 0.42)), to = at.clone().sub(worldPos(this.bones[JI.upperarm_r], new THREE.Vector3())).setY(0).normalize(); at.addScaledVector(to, -0.011);
    // the trunk turns to them, and leans by what the arm lacks
    { const f = rot(0, 0, 1), yaw = Math.atan2(to.x, to.z) - Math.atan2(f.x, f.z), y = Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(yaw), Math.cos(yaw)) * 0.7)) * w, sh = worldPos(this.bones[JI.upperarm_r], new THREE.Vector3()), arm = sh.distanceTo(worldPos(this.bones[JI.lowerarm_r], new THREE.Vector3())) + worldPos(this.bones[JI.lowerarm_r], new THREE.Vector3()).distanceTo(worldPos(this.bones[JI.hand_r], new THREE.Vector3())) + 0.13 * k;
      const bend = (j: number, axis: THREE.Vector3, r: number) => { const b = this.bones[j], pq = b.parent!.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis.clone().applyQuaternion(pq.invert()), r)); b.updateMatrixWorld(true); }, Y = new THREE.Vector3(0, 1, 0); for (const j of [JI.spine_01, JI.spine_02, JI.spine_03]) bend(j, Y, y / 3); bend(JI.neck_01, Y, -y * 0.3);
      worldPos(this.bones[JI.upperarm_r], sh); const lack = Math.min(0.62, Math.max(0, (sh.distanceTo(at) - arm * 0.74) / 0.42)) * w, over = new THREE.Vector3().crossVectors(Y, at.clone().sub(sh).setY(0).normalize()); if (lack > 0.002) { for (const j of [JI.spine_01, JI.spine_02, JI.spine_03]) bend(j, over, lack / 2.4); bend(JI.neck_01, over, -lack * 0.5); } }
    // the giver's palm looks up a little, the taker comes from above
    const side = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), to); this.pinchTo('r', at, to.clone().add(new THREE.Vector3(0, gives ? 0.12 : -0.18, 0)).normalize(), side.multiplyScalar(gives ? -0.45 : 0.55).add(new THREE.Vector3(0, 0.8, 0)).normalize(), w);
  }
  private backAt: { of: unknown; y: number; z: number } | null = null;
  /** hands behind the back: one holds the other's wrist, low, on this body's own back (the filmed arms, on other shoulders, left them a foot apart) */
  private backHands() {
    const w = this.animator.placed.behind; if (w < 0.01) return; const J = this.asm.joints, k = this.object.scale.y, of = this.meshes[0]?.geometry, hips = this.bones[JI.pelvis], q = hips.getWorldQuaternion(new THREE.Quaternion()), rot = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c).applyQuaternion(q);
    if (this.backAt?.of !== of || !this.backAt) { const y = J[JI.thigh_l * 3 + 1] + 0.03 + 0.09 * Math.min(1, Math.max(0, (this.appearance.body.macro.weight - 0.55) / 0.3)); /* (higher on a big man: his arms do not reach round lower) */ let z = J[JI.pelvis * 3 + 2] - 0.08; for (const me of this.meshes) { const P = me.geometry.attributes.position; if (!P || /hair/i.test(me.name)) continue; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 0.14 && Math.abs(P.getY(i) - y) < 0.06) z = Math.min(z, P.getZ(i)); } this.backAt = { of, y, z: Math.max(z, J[JI.pelvis * 3 + 2] - 0.3) }; }
    const B = this.backAt, y = B.y - J[JI.pelvis * 3 + 1], z = B.z - J[JI.pelvis * 3 + 2], at = worldPos(hips, new THREE.Vector3());
    for (const s of ['l', 'r'] as const) {
      const x = s === 'l' ? 1 : -1, up = this.bones[JI[`upperarm_${s}`]], lo = this.bones[JI[`lowerarm_${s}`]], p = at.clone().add(rot(x * (s === 'l' ? 0.05 : 0.075), y + (s === 'l' ? -0.01 : 0.02), z - (s === 'l' ? 0.03 : 0.055)).multiplyScalar(k));
      twoBoneIK(up, lo, this.bones[JI[`hand_${s}`]], p, worldPos(up, new THREE.Vector3()).add(rot(x * 0.4, -0.3, -0.35)), w); this.turnHand(s, rot(-x * 0.75, -0.62, -0.05), rot(-x * 0.6, 0.75, 0), w);
    }
  }
  /** hands in the trouser pockets, and the fingers at the medal under the shirt: on this body, whatever its hips and chest are */
  private placeHands() {
    const P = this.animator.placed, J = this.asm.joints, k = this.object.scale.y, trousers = !this.outfit.outer && !this.outfit.dress && this.outfit.bottom.kind !== 'skirt';
    if (trousers) for (const s of ['l', 'r'] as const) {
      const w = P[s]; if (w < 0.01) continue; const x = s === 'l' ? 1 : -1, C = this.clothAt(), hips = this.bones[JI.pelvis], q = hips.getWorldQuaternion(new THREE.Quaternion()), rot = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c).applyQuaternion(q);
      const at = worldPos(hips, new THREE.Vector3()).add(rot(x * C.side * 0.9, C.y - J[JI.pelvis * 3 + 1], C.open - J[JI.pelvis * 3 + 2] - 0.01).multiplyScalar(k)), up = this.bones[JI[`upperarm_${s}`]], lo = this.bones[JI[`lowerarm_${s}`]];
      twoBoneIK(up, lo, this.bones[JI[`hand_${s}`]], at, worldPos(up, new THREE.Vector3()).add(rot(x * 0.42, -0.3, -0.3)), w); /* (the fingers lie along the thigh: it swings, and the hand with it) */ this.bones[JI[`thigh_${s}`]].getWorldQuaternion(q); this.turnHand(s, rot(-x * 0.14, -1, -0.24), rot(-x * 0.5, 0, 1), w);
    }
    if (P.medal > 0.01) {
      const C = this.clothAt(), chest = this.bones[JI.spine_03], q = chest.getWorldQuaternion(new THREE.Quaternion()), rot = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c).applyQuaternion(q), up = this.bones[JI.upperarm_r], lo = this.bones[JI.lowerarm_r], dir = rot(0.8, 0.55, -0.22).normalize();
      const at = worldPos(chest, new THREE.Vector3()).add(rot(-J[JI.spine_03 * 3], C.my - J[JI.spine_03 * 3 + 1], C.front + 0.012 - J[JI.spine_03 * 3 + 2]).multiplyScalar(k)).addScaledVector(dir, -0.15 * k);
      twoBoneIK(up, lo, this.bones[JI.hand_r], at, worldPos(up, new THREE.Vector3()).add(rot(-0.22, -0.5, -0.05)), P.medal); this.turnHand('r', dir, rot(-0.55, 0.8, 0.1), P.medal);
    }
  }
  private sat: { at: THREE.Vector3; from: THREE.Vector3; clip: string; t: number; dur: number; /** for the feet, which go to where they rest once he sits and come back before he gets up (s) */ feet: number; dir: 1 | -1; told?: () => void; /** how he stood when he began to sit down, as drawn */ stood: { q: Float32Array; pelvis: Float32Array };
    /** a stool at a counter: the way of sitting there, its axis, the root facing the counter, the yaw he backs onto it with and the turn from there to the counter; x: how far round (0 the aisle, 1 the counter) */
    stool?: { clip: string; axis: THREE.Vector3; root: THREE.Vector3; yaw: number; by: number; x: number; hands: boolean } } | null = null;
  /** the last of getting up, let go over a moment: standing by itself holds the arms and the hips a little otherwise */
  private risen: { t: number; pel: THREE.Vector3; q: THREE.Quaternion[]; /** where the feet stood */ feet: Record<'l' | 'r', { p: THREE.Vector3 }> } | null = null;
  private riseOut(dt: number) { const R = this.risen!; R.t += dt; const x = Math.min(1, R.t / 0.55), e = 1 - x * x * (3 - 2 * x); if (x >= 1 || this.loco.velocity[0] ** 2 + this.loco.velocity[2] ** 2 > 0.3) { this.risen = null; return; } this.bones.forEach((o, j) => { if (!/^(thigh|calf|foot|ball)/.test(o.name)) o.quaternion.slerp(R.q[j], e); }); const p = this.bones[JI.pelvis], w = worldPos(p, new THREE.Vector3()).lerp(R.pel, e); p.position.copy(this.object.worldToLocal(w)); this.object.updateMatrixWorld(true); }
  /** the feet to where standing by itself has them: a small step, one after the other (they jumped there in one frame) */
  private riseFeet() {
    const R = this.risen!; for (const s of ['l', 'r'] as const) {
      const F = R.feet[s], th = this.bones[JI[`thigh_${s}`]], ca = this.bones[JI[`calf_${s}`]], fo = this.bones[JI[`foot_${s}`]], now = worldPos(fo, new THREE.Vector3()); const n = F.p.distanceTo(now);
      const x = Math.min(1, Math.max(0, (R.t - (s === 'l' ? 0 : 0.2)) / 0.33)), e = x * x * (3 - 2 * x); if (x >= 1 || n < 1e-4) continue; const at = now.lerp(F.p, 1 - e); at.y += Math.min(0.03, n * 0.3) * Math.sin(Math.PI * x);
      const q = fo.getWorldQuaternion(new THREE.Quaternion()); twoBoneIK(th, ca, fo, at, worldPos(ca, new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.3).applyQuaternion(this.object.quaternion)), 1); fo.quaternion.copy(fo.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); fo.updateMatrixWorld(true);
    }
  }
  /** sitting, or on the way down or up */
  get sits() { return this.sat ? (this.sat.t < this.sat.dur || (this.sat.dir > 0 && this.sat.stool && this.sat.stool.x < 1) ? (this.sat.dir > 0 ? 'down' : 'up') : 'sat') : null; }
  /**
   * He sits down on a chair, a bench or a stool: standing with his back to it (his root a foot's length ahead of the seat's, SIT_AHEAD), he leans, the hips go back and down, and
   * once he sits the feet come to where they rest. `at`: the root of the seated body (interiors' seats: the floor under the front of the seat, y raised by crowd's seatLift);
   * `clip`: the way of sitting (seat_0 ..). standUp: the same way up, the trunk first. Timing and angles: docs/refs/movement-keyed.md, section 9.
   */
  sitDown(at: THREE.Vector3, clip = 'seat_0', told?: () => void, /** a stool that turns, at a counter: the yaw he faces the counter with. He backs onto it from where he stands (`stoolSpot`), then his knees come round; up again the other way */ counter?: number) {
    const aim = clip; if (counter !== undefined) clip = 'seat_0';
    const stood = { q: new Float32Array(this.bones.length * 4), pelvis: new Float32Array(this.bones[JI.pelvis].position.toArray()) }; this.bones.forEach((b, j) => b.quaternion.toArray(stood.q, j * 4));
    if (!this.lib.byName.has(clip) && clip.startsWith('seat_')) return false; // (the ways of sitting come with the crowd: anim/seated.ts)
    this.sat = { stood, at: at.clone(), from: this.object.position.clone(), clip, t: 0, feet: 0, dur: 1.75 + 0.6 * this.stiff, dir: 1, told }; if (counter !== undefined) {
      const z = this.restPelvis[2] - 0.065 /* (the hips on the seat: seated.ts, between a chair's 9 cm back and a stool's 4) */, axis = at.clone().add(new THREE.Vector3(Math.sin(counter), 0, Math.cos(counter)).multiplyScalar(z * this.object.scale.y)), by = wrapA(counter - this.yaw);
      this.sat.stool = { clip: aim, axis, root: at.clone(), yaw: this.yaw, by, x: 0, hands: false }; this.sat.at.set(axis.x - Math.sin(this.yaw) * z * this.object.scale.y, at.y, axis.z - Math.cos(this.yaw) * z * this.object.scale.y);
    }
    this.animator.keepStand = true; this.animator.steps = false; this.risen = null; this.resetFootLocks(); void this.play(clip, { loop: true, hold: true, blendIn: 0.01 }).catch(() => {}); return true;
  }
  standUp(told?: () => void) { const S = this.sat; if (!S) return; S.dir = -1; S.t = 0; this.animator.plain(); S.dur = 1.7 + 0.9 * this.stiff; S.feet = 0; S.told = told; if (S.stool) S.stool.hands = false; }
  /** Where to stand, and facing which way, before `sitDown` on a stool at a counter: in the aisle, his back to the seat, a little to the side he comes from (+1: his left as he will sit). */
  static stoolSpot(at: { x: number; z: number }, counter: number, side: 1 | -1 = 1) {
    const yaw = counter + side * STOOL_TURN, z = -0.05; return { x: at.x + Math.sin(counter) * z + Math.sin(yaw) * (SIT_AHEAD - z), z: at.z + Math.cos(counter) * z + Math.cos(yaw) * (SIT_AHEAD - z), yaw };
  }
  /** On the stool, between the aisle and the counter: the feet leave the floor, the seat turns under him, the hands come to the counter. The time it takes is judged by eye: nothing measured was found. */
  private stoolTurn(dt: number) {
    const S = this.sat!, K = S.stool!, down = S.dir > 0, was = K.x; K.x = Math.min(1, Math.max(0, K.x + (S.dir * dt) / (1.25 + 0.5 * this.stiff)));
    const E = (a: number, b: number) => { const x = Math.min(1, Math.max(0, (K.x - a) / (b - a))); return x * x * x * (10 - 15 * x + 6 * x * x); };
    if (down ? !K.hands && K.x > 0.4 : !K.hands) { K.hands = true; const c = down ? K.clip : 'seat_0'; S.clip = c; void this.play(c, { loop: true, hold: true, over: true, blendIn: 0.7 }).catch(() => {}); }
    // the feet as they stand on the floor, before anything turns
    const P = S.dir > 0 ? S.stood : this.animator.upright, pel = this.bones[JI.pelvis], keep = this.bones.map((b) => b.quaternion.clone()), kp = pel.position.clone(), foot = (n: 'l' | 'r') => ({ p: worldPos(this.bones[JI[`foot_${n}`]], new THREE.Vector3()), q: this.bones[JI[`foot_${n}`]].getWorldQuaternion(new THREE.Quaternion()) });
    this.object.position.copy(S.from); this.object.rotation.set(0, K.yaw, 0); this.bones.forEach((b, j) => b.quaternion.fromArray(P.q as ArrayLike<number> as number[], j * 4)); pel.position.fromArray(P.pelvis as ArrayLike<number> as number[]); this.object.updateMatrixWorld(true); const floor = { l: foot('l'), r: foot('r') };
    this.bones.forEach((b, j) => b.quaternion.copy(keep[j])); pel.position.copy(kp);
    this.yaw = K.yaw + K.by * E(0.12, 0.96); this.object.rotation.set(0, this.yaw, 0); const k = this.object.scale.y, off = new THREE.Vector3(kp.x * k, 0, kp.z * k).applyQuaternion(this.object.quaternion), e = E(0.5, 1);
    this.object.position.set(K.axis.x - off.x, S.at.y, K.axis.z - off.z).lerp(K.root, e); this.object.updateMatrixWorld(true);
    // the shoulders go first, a little; the head with them
    const lead = Math.sign(K.by) * S.dir * 0.09 * Math.sin(Math.PI * E(0, 0.9)); for (const j of [JI.spine_02, JI.spine_03, JI.neck_01]) { const o = this.bones[j], pq = o.parent!.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0).applyQuaternion(pq.invert()), lead)); o.updateMatrixWorld(true); }
    const ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(this.object.quaternion);
    for (const s of ['l', 'r'] as const) {
      const first = (s === 'l') === K.by > 0, w = 1 - (first ? E(0, 0.42) : E(0.06, 0.5)); if (w < 1e-3) continue; const lap = this.bones[JI[`thigh_${s}`]].worldToLocal(worldPos(this.bones[JI[`hand_${s}`]], new THREE.Vector3())), b = foot(s), th = this.bones[JI[`thigh_${s}`]], ca = this.bones[JI[`calf_${s}`]], fo = this.bones[JI[`foot_${s}`]], knee = worldPos(ca, new THREE.Vector3()).addScaledVector(ahead, 0.3).add(new THREE.Vector3(0, 0.2, 0));
      twoBoneIK(th, ca, fo, b.p.clone().lerp(floor[s].p, w), knee, 1); fo.quaternion.copy(fo.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(b.q.clone().slerp(floor[s].q, w))); fo.updateMatrixWorld(true);
      // the hands lie on the thighs, wherever those go
      const side = new THREE.Vector3(s === 'l' ? 0.35 : -0.35, -0.2, -0.3).applyQuaternion(this.object.quaternion), up = this.bones[JI[`upperarm_${s}`]], ha = this.bones[JI[`hand_${s}`]], hq = ha.getWorldQuaternion(new THREE.Quaternion());
      twoBoneIK(up, this.bones[JI[`lowerarm_${s}`]], ha, th.localToWorld(lap), worldPos(up, new THREE.Vector3()).add(side), Math.min(1, w * 3)); ha.quaternion.copy(ha.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hq)); ha.updateMatrixWorld(true);
    }
    // whatever part of a hand is over the counter (its edge a hand's length ahead of him) is above its top
    const top = K.root.y + 0.77, fx = Math.sin(K.yaw + K.by), fz = Math.cos(K.yaw + K.by), sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
    for (const s of ['l', 'r'] as const) {
      let up = 0; for (const n of ['hand', 'middle_02', 'middle_03', 'thumb_03', 'pinky_03']) { const p = worldPos(this.bones[JI[`${n}_${s}` as keyof typeof JI]], new THREE.Vector3()), z = (p.x - K.root.x) * fx + (p.z - K.root.z) * fz; up = Math.max(up, sm((z - 0.0) / 0.13) * (top + (n === 'hand' ? 0.012 : 0) - p.y)); }
      if (up < 1e-3) continue; const ua = this.bones[JI[`upperarm_${s}`]], ha = this.bones[JI[`hand_${s}`]], hq = ha.getWorldQuaternion(new THREE.Quaternion()), at = worldPos(ha, new THREE.Vector3()); at.y += up;
      twoBoneIK(ua, this.bones[JI[`lowerarm_${s}`]], ha, at, worldPos(ua, new THREE.Vector3()).add(new THREE.Vector3(s === 'l' ? 0.35 : -0.35, -0.2, -0.3).applyQuaternion(this.object.quaternion)), 1); ha.quaternion.copy(ha.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hq)); ha.updateMatrixWorld(true);
    }
    if (down && K.x >= 1 && was < 1) S.told?.();
  }
  /** 0 young and light .. 1 old or very heavy: slower, and leaning further forward */
  private get stiff() { const m = this.appearance.body.macro; return Math.min(1, Math.max(0, (this.appearance.age - 45) / 30) + Math.max(0, m.weight - 0.7)); }
  private sitStep(dt: number) {
    const K = this.sat!.stool; if (K && (this.sat!.dir > 0 ? this.sat!.t >= this.sat!.dur : K.x > 0)) { this.stoolTurn(dt); return; }
    const S = this.sat!, A = S.dir > 0 ? S.stood : this.animator.upright, B = this.animator.pose, was = S.t < S.dur; S.t = Math.min(S.dur, S.t + dt); const down = S.dir > 0;
    const E = (a: number, b: number, at = u) => { const x = Math.min(1, Math.max(0, (at - a) / (b - a))); return x * x * x * (10 - 15 * x + 6 * x * x); };
    let u = 0; const pel = this.bones[JI.pelvis], put = (P: { q: ArrayLike<number>; pelvis: ArrayLike<number> }, root: THREE.Vector3) => { this.object.position.copy(root); for (let j = 0; j < this.bones.length; j++) this.bones[j].quaternion.set(P.q[j * 4], P.q[j * 4 + 1], P.q[j * 4 + 2], P.q[j * 4 + 3]); pel.position.set(P.pelvis[0], P.pelvis[1], P.pelvis[2]); this.object.updateMatrixWorld(true); const f = (n: string) => ({ p: worldPos(this.bones[JI[n]], new THREE.Vector3()), q: this.bones[JI[n]].getWorldQuaternion(new THREE.Quaternion()) }); const knee = (n: 'l' | 'r') => worldPos(this.bones[JI[`calf_${n}`]], new THREE.Vector3()).sub(worldPos(this.bones[JI[`thigh_${n}`]], new THREE.Vector3())); return { l: f('foot_l'), r: f('foot_r'), h: f('pelvis'), kl: knee('l'), kr: knee('r') }; };
    const a = put(A, S.from), b = put(B, S.at), left = new THREE.Vector3(1, 0, 0).applyQuaternion(this.object.quaternion), ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(this.object.quaternion);
    if (!K && !S.feet) { S.feet = Math.min(0.95, Math.max(0.3, 0.2 + 1.5 * Math.max(a.l.p.distanceTo(b.l.p), a.r.p.distanceTo(b.r.p)))); S.dur += S.feet * (down ? 1.1 : 0.75); }
    // the trunk's own share of the time, the feet's after it or before
    const main = S.dur - S.feet * (down ? 1.1 : 0.75), sec = S.t; u = Math.min(1, Math.max(0, down ? sec / main : (sec - S.feet * 0.75) / main));
    // how far the hips are back, and down; the arms; how the trunk leans; when each foot goes over
    const back = down ? E(0.04, 0.66) : 1 - E(0.22, 0.74), low = down ? E(0.13, 0.8) : 1 - E(0.32, 0.93), arms = down ? E(0.3, 0.95) : 1 - E(0.3, 0.85), lean = (down ? (32 + 8 * this.stiff) * E(0.02, 0.46) * (1 - E(0.6, 1)) : (38 + 10 * this.stiff) * E(0.02, 0.36) * (1 - E(0.42, 0.95))) * (Math.PI / 180), f0 = main * 0.88, foot = down ? { l: E(f0, f0 + S.feet, sec), r: E(f0 + S.feet * 0.35, S.dur, sec) } : { r: 1 - E(0, S.feet, sec), l: 1 - E(S.feet * 0.35, S.feet * 1.35, sec) }; if (K) foot.l = foot.r = 0; // (on a stool they stay on the floor until he turns)
    if (S.t >= S.dur && down && !K) { if (was) S.told?.(); return; } // (he sits: the clip has him)
    const table = S.clip === 'seat_6'; // (at a counter the hands lie on it, not on the legs)
    const hold = down ? E(0.42, 0.8) : 1 - E(0.36, 0.66), rest = {} as Record<'l' | 'r', THREE.Vector3>; for (const s of ['l', 'r'] as const) { const h = worldPos(this.bones[JI[`hand_${s}`]], new THREE.Vector3()); rest[s] = table ? h : this.bones[JI[`thigh_${s}`]].worldToLocal(h); }
    for (let j = 0; j < this.bones.length; j++) { _cq4.set(A.q[j * 4], A.q[j * 4 + 1], A.q[j * 4 + 2], A.q[j * 4 + 3]); this.bones[j].quaternion.copy(_cq4.slerp(this.bones[j].quaternion, arms)); }
    const at = a.h.p.clone().lerp(b.h.p, back); at.y = a.h.p.y + (b.h.p.y - a.h.p.y) * low; pel.position.copy(this.object.worldToLocal(at)); pel.quaternion.copy(this.object.quaternion.clone().invert().multiply(a.h.q.clone().slerp(b.h.q, low))); this.object.updateMatrixWorld(true);
    const tilt = (j: number, r: number) => { const o = this.bones[j], pq = o.parent!.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(left.clone().applyQuaternion(pq.invert()), r)); o.updateMatrixWorld(true); };
    tilt(JI.pelvis, lean * 0.45); for (const j of [JI.spine_01, JI.spine_02, JI.spine_03]) tilt(j, lean * 0.18); tilt(JI.neck_01, -lean * 0.3); tilt(JI.Head, -lean * 0.15);
    for (const s of ['l', 'r'] as const) {
      const k = foot[s], F = a[s].p.clone().lerp(b[s].p, k); F.y += 0.05 * Math.sin(Math.PI * k) * Math.min(1, a[s].p.distanceTo(b[s].p) / 0.08); const th = this.bones[JI[`thigh_${s}`]], ca = this.bones[JI[`calf_${s}`]], fo = this.bones[JI[`foot_${s}`]], x = s === 'l' ? 1 : -1;
      twoBoneIK(th, ca, fo, F, worldPos(th, new THREE.Vector3()).add(a[s === 'l' ? 'kl' : 'kr'].clone().addScaledVector(ahead, 0.4).addScaledVector(left, x * 0.04).lerp(b[s === 'l' ? 'kl' : 'kr'].clone().add(new THREE.Vector3(0, 0.3, 0)).addScaledVector(ahead, 0.1), Math.max(k, low))), 1); fo.quaternion.copy(fo.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(a[s].q.clone().slerp(b[s].q, k))); fo.updateMatrixWorld(true);
    }
    // the hands on the thighs while they are something to lean on
    for (const s of ['l', 'r'] as const) { if (hold < 0.01) continue; const up = this.bones[JI[`upperarm_${s}`]], lo = this.bones[JI[`lowerarm_${s}`]], ha = this.bones[JI[`hand_${s}`]], keep = ha.getWorldQuaternion(new THREE.Quaternion()); twoBoneIK(up, lo, ha, table ? rest[s] : this.bones[JI[`thigh_${s}`]].localToWorld(rest[s].clone()), worldPos(up, new THREE.Vector3()).addScaledVector(left, s === 'l' ? 0.35 : -0.35).addScaledVector(ahead, -0.3).add(new THREE.Vector3(0, -0.2, 0)), hold); ha.quaternion.copy(ha.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(keep)); ha.updateMatrixWorld(true); }
    if (S.t >= S.dur && !down) { const h = worldPos(pel, new THREE.Vector3()); this.object.position.copy(S.from); this.object.updateMatrixWorld(true); pel.position.copy(this.object.worldToLocal(h)); this.object.updateMatrixWorld(true); this.sat = null; this.risen = { t: 0, feet: { l: { p: worldPos(this.bones[JI.foot_l], new THREE.Vector3()) }, r: { p: worldPos(this.bones[JI.foot_r], new THREE.Vector3()) } }, pel: worldPos(pel, new THREE.Vector3()), q: this.bones.map((o) => o.quaternion.clone()) }; this.animator.keepStand = false; this.animator.steps = true; this.animator.stop('full'); this.animator.cut(S.clip); this.resetFootLocks(); this.lookSnap = false; S.told?.(); }
  }
  /** from between the eyes to where the lips meet, on this person's own head at rest, on the face's middle line (m) */
  private lips: { of: unknown; y: number; z: number } | null = null;
  private lipsAt() {
    const of = this.meshes[0]?.geometry; if (this.lips?.of === of && this.lips) return this.lips; const J = this.asm.joints, ey = J[JI.eye_l * 3 + 1], ez = J[JI.eye_l * 3 + 2], N = 44, H = 0.001, top = ey - 0.056, F = new Float32Array(N).fill(-1), X = 0.0011;
    // the face as seen from straight ahead: the first surface at each millimeter of height
    for (const me of this.meshes) {
      const P = me.geometry.attributes.position, I = me.geometry.index; if (!P || !I || /hair|beard|lash|eye/i.test(me.name)) continue;
      for (let t = 0; t < I.count; t += 3) {
        const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2), ay = P.getY(a), by = P.getY(b), cy = P.getY(c), hi = Math.max(ay, by, cy), lo = Math.min(ay, by, cy); if (hi < top - N * H || lo > top) continue; const ax = P.getX(a), bx = P.getX(b), cx = P.getX(c); if (Math.min(ax, bx, cx) > X || Math.max(ax, bx, cx) < X) continue;
        const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-12) continue;
        for (let k = Math.max(0, Math.ceil((top - hi) / H)); k < N && top - k * H >= lo; k++) { const y = top - k * H, u = ((by - cy) * (X - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (X - cx) + (ax - cx) * (y - cy)) / d; if (u < 0 || v < 0 || u + v > 1) continue; F[k] = Math.max(F[k], u * P.getZ(a) + v * P.getZ(b) + (1 - u - v) * P.getZ(c) - ez); }
      }
    }
    // the mouth is the one narrow dent there: 5 mm above and below it the lips stand out
    let best = 0.001, y = -0.073, z = 0.03; for (let k = 5; k < N - 5; k++) { const a = Math.max(...F.slice(k - 5, k)), b = Math.max(...F.slice(k + 1, k + 6)), dent = Math.min(a, b) - F[k]; if (F[k] > -0.5 && dent > best) { best = dent; y = top - k * H - ey; z = Math.min(a, b); } }
    return (this.lips = { of, y, z });
  }
  private meal: Meal | null = null; private mealTold: ((m: MealMoment) => void) | null = null;
  /**
   * He eats at the counter he sits at (Meal.ts): fork, mouth, cup. Returns the meal: every frame after update its `fork` and `cup` are where the things are, `loaded`
   * whether there is food on the tines; `told` hears bite, mouth, sip, cup_down and done. Null ends it: he lays the fork down first.
   */
  eat(place: MealPlace | null, told?: (m: MealMoment) => void) { if (!place) { this.meal?.stop(); return this.meal; } this.mealTold = told ?? null; this.animator.pinch = 0; this.mealClock = this.clock; return (this.meal = new Meal(place, this.yaw)); }
  private mealClock = 0; private mealLooked = false;
  private eating() {
    const dt = this.clock - this.mealClock; this.mealClock = this.clock; const M = this.meal!, k = this.object.scale.y, q = this.object.getWorldQuaternion(new THREE.Quaternion()), left = new THREE.Vector3(1, 0, 0).applyQuaternion(q), ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(q), still = worldPos(this.bones[JI.hand_l], new THREE.Vector3());
    // the left forearm lies on the counter's edge, the hand flat beside the plate; while the fork loads, its fingers go to the rim and hold it
    const st = M.steady * M.steady * (3 - 2 * M.steady);
    { const e = M.w * M.w * (3 - 2 * M.w), side = M.place.plate.clone().addScaledVector(left, 0.262 - 0.03 * st).addScaledVector(ahead, -0.17 + 0.035 * st); side.y += (0.034 + 0.018 * st) * k; still.lerp(side, e); }
    // the trunk goes to the food; the neck keeps the face from going down with it
    const tilt = (j: number, deg: number) => { const b = this.bones[j], pq = b.parent!.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(left.clone().applyQuaternion(pq.invert()), (deg * Math.PI) / 180)); b.updateMatrixWorld(true); };
    for (const j of [JI.spine_01, JI.spine_02, JI.spine_03]) tilt(j, (M.lean * M.w) / 3); tilt(JI.neck_01, -M.lean * M.w * 0.55);
    const own = this.lookTarget; if (M.look) this.lookTarget = M.look; this.lookAtLayer(dt); this.mealLooked = true; this.lookTarget = own;
    const head = this.bones[JI.Head].getWorldQuaternion(new THREE.Quaternion()), eyes = worldPos(this.bones[JI.eye_l], new THREE.Vector3()).add(worldPos(this.bones[JI.eye_r], new THREE.Vector3())).multiplyScalar(0.5), mouth = eyes.add(new THREE.Vector3(0, this.lipsAt().y * k, this.lipsAt().z * k).applyQuaternion(head));
    M.update(dt, mouth); for (const e of M.drain()) this.mealTold?.(e); this.animator.pinch = M.w * (M.held ? 1 : 0.8); this.animator.curl = 1 - this.flatFork; if (this.faceOn) this.setFace({ visemes: M.chew > 0.004 ? { aa: Math.min(1, M.chew * 1.6) } : {}, blinks: true, mix: M.grind + Math.abs(M.side) > 0.004 ? { jawOpen: 0.26 * M.grind, mouthClose: 0.21 * M.grind, [M.side > 0 ? 'jawLeft' : 'jawRight']: 0.3 * Math.abs(M.side), cheekSquint_: 0.1 * M.grind, mouthPress_: 0.12 } : undefined });
    { const up = this.bones[JI.upperarm_l], lo = this.bones[JI.lowerarm_l], hand = this.bones[JI.hand_l], keep = hand.getWorldQuaternion(new THREE.Quaternion()); twoBoneIK(up, lo, hand, still, still.clone().addScaledVector(left, 0.03).addScaledVector(ahead, -0.35).add(new THREE.Vector3(0, -0.3, 0)), 1); hand.quaternion.copy(hand.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(keep)); hand.updateMatrixWorld(true); this.turnHand('l', ahead.clone().addScaledVector(left, -0.42 - 0.2 * st).add(new THREE.Vector3(0, 0.1 - 0.02 * st, 0)), left.clone().negate().addScaledVector(ahead, -0.42 - 0.2 * st), M.w);
      // (the hand at rest beside the plate: the fingers a little bent, as they hang, not spread flat like on a scanner)
      for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (const n of [1, 2, 3]) { const b = this.bones[JI[`${f}_0${n}_l` as keyof typeof JI]]; b.quaternion.slerp(_flat, M.w * (f === 'thumb' ? 0.4 : n === 1 ? 0.3 : 0.22)); b.updateMatrixWorld(true); }
      // no fingertip in the counter: the wrist comes up by what the lowest one lacks
      let deep = 9; for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) { const a = worldPos(this.bones[JI[`${f}_02_l` as keyof typeof JI]], new THREE.Vector3()), b = worldPos(this.bones[JI[`${f}_03_l` as keyof typeof JI]], new THREE.Vector3()); deep = Math.min(deep, b.y + 0.85 * (b.y - a.y) - M.place.plate.y - 0.007 * k); }
      if (deep < 0) { const q = hand.getWorldQuaternion(new THREE.Quaternion()); still.y -= deep * M.w; twoBoneIK(up, lo, hand, still, still.clone().addScaledVector(left, 0.03).addScaledVector(ahead, -0.35).add(new THREE.Vector3(0, -0.3, 0)), 1); hand.quaternion.copy(hand.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); hand.updateMatrixWorld(true); } }
    // the hand about the thing: a fork lies along thumb and first finger, a cup hangs by its handle beside the palm
    const z = new THREE.Vector3(0, 0, 1).applyQuaternion(M.tool.q), y = new THREE.Vector3(0, 1, 0).applyQuaternion(M.tool.q), cup = M.held === 'cup' || (!M.held && M.tool.p.distanceTo(M.cup.p) < M.tool.p.distanceTo(M.fork.p));
    this.cupHand += ((cup ? 1 : 0) - this.cupHand) * Math.min(1, dt * 7); const c = this.cupHand;
    const up = this.bones[JI.upperarm_r], lo = this.bones[JI.lowerarm_r], hand = this.bones[JI.hand_r], sh = worldPos(up, new THREE.Vector3()), pole = sh.clone().addScaledVector(left, -0.1 * k).add(new THREE.Vector3(0, -0.5 * k, 0)) /* (stools stand 0.60 m apart: the elbows stay in) */, was = [up, lo, hand].map((b) => b.quaternion.clone()), at = new THREE.Vector3();
    // round the handle the hand is free to roll: as far as keeps it in line with the forearm (never past 100 degrees)
    const low = Math.min(1, Math.max(0, 1 - (M.tool.p.y - M.place.plate.y - 0.05) / 0.06)), over = (0.35 + 0.9 * low), across = 1.01 - 0.85 * low * Math.min(1, Math.max(0, 1.5 - Math.abs(z.y) / 0.25)), tip0 = 1.05 * Math.min(1, Math.max(0, (M.tool.p.y - M.place.plate.y - 0.05) / 0.24)), cupF = new THREE.Vector3().crossVectors(z, y).multiplyScalar(Math.cos(tip0)).addScaledVector(y, Math.sin(tip0)), cupK = new THREE.Vector3().crossVectors(cupF, z).multiplyScalar(Math.cos(over)).addScaledVector(z, Math.sin(over)); // (up at the mouth the hand tips up round the handle, or the wrist would have to break)
    // (near the counter the palm looks down, or the fingers would be in it; a fork lying flat is taken from above, along the fingers)
    const arm = new THREE.Vector3(), hold = (roll: number) => { const K = y.clone().applyAxisAngle(z, roll), F = new THREE.Vector3().crossVectors(K, z).multiplyScalar(-Math.sin(across)).addScaledVector(z, Math.cos(across)).multiplyScalar(1 - c).addScaledVector(cupF, c).normalize(); return { K: K.lerp(cupK, c).normalize(), F }; };
    { twoBoneIK(up, lo, hand, M.tool.p, pole, 1); arm.copy(M.tool.p).sub(worldPos(lo, new THREE.Vector3())).normalize(); let best = 9, at = 0; for (let r = -1.7; r <= 1.71; r += 0.1) { const H = hold(r), v = H.F.angleTo(arm) + 0.12 * Math.abs(r) + 3 * low * Math.max(0, H.K.z * H.F.x - H.K.x * H.F.z + 0.9); if (v < best) { best = v; at = r; } } this.gripRoll += (at - this.gripRoll) * (M.w < 0.05 ? 1 : Math.min(1, dt * 6)); }
    this.flatFork = low * (1 - c) * Math.min(1, Math.max(0, 1.5 - Math.abs(z.y) / 0.25)); const { K, F } = hold(this.gripRoll);
    const tip = (f: string) => { const a = worldPos(this.bones[JI[`${f}_02_r`]], new THREE.Vector3()), b = worldPos(this.bones[JI[`${f}_03_r`]], new THREE.Vector3()); return b.clone().add(b.clone().sub(a).multiplyScalar(0.8)); };
    for (let n = 0; n < 3; n++) { this.turnHand('r', F, K, 1); const grip = tip('thumb').add(tip('index')).multiplyScalar(0.5); if (c > 0) grip.lerp(worldPos(this.bones[JI.index_02_r], new THREE.Vector3()).lerp(worldPos(this.bones[JI.index_03_r], new THREE.Vector3()), 0.5), c); /* (a cup: the first finger is through the handle) */ at.copy(worldPos(hand, new THREE.Vector3())).add(M.tool.p).addScaledVector(z, 0.02 * (1 - c)).sub(grip); twoBoneIK(up, lo, hand, at, pole, 1); } this.turnHand('r', F, K, 1);
    // near the counter the three free fingers fold: beside the cup's handle and on the way between cup and fork they would be in it
    this.foldFree += ((M.held === 'fork' && this.steadyFork(M) ? 0.72 : low) * (1 - this.flatFork) /* (the palm down on a fork just laid there: folding would push them through the counter) */ - this.foldFree) * Math.min(1, dt * 9);
    if (this.foldFree > 0.01) for (const f of ['middle', 'ring', 'pinky']) for (const n of [1, 2, 3]) { const j = JI[`${f}_0${n}_r` as keyof typeof JI], q = this.animator.fistPose.q; this.bones[j].quaternion.slerp(new THREE.Quaternion(q[j * 4], q[j * 4 + 1], q[j * 4 + 2], q[j * 4 + 3]), this.foldFree * M.w * (f === 'middle' ? (c < 0.5 && M.held === 'fork' ? 0.5 : 0.84) : 0.95) /* (the fork lies on the middle finger's side; the other two are in the palm) */); this.bones[j].updateMatrixWorld(true); }
    if (M.w < 1) { const e = M.w * M.w * (3 - 2 * M.w); [up, lo, hand].forEach((b, i) => { b.quaternion.copy(was[i].slerp(b.quaternion, e)); b.updateMatrixWorld(true); }); }
    if (M.done) { this.meal = null; this.animator.pinch = 0; }
  }
  private foldFree = 0; private steadyFork(M: Meal) { return this.cupHand < 0.05 && M.w > 0.9; }
  private cupHand = 0; private gripRoll = 0; private flatFork = 0;
  private handIK() {
    if (this.meal) { this.eating(); return; }
    this.foldHands();
    this.touchHands();
    this.placeHands();
    this.backHands();
    this.biteHand(); this.shareHands(); this.poleHands();
    for (const side of ['l', 'r'] as const) {
      const t = this.handTargets[side]; if (!t) continue;
      const up = this.bones[JI[`upperarm_${side}`]], lo = this.bones[JI[`lowerarm_${side}`]], hand = this.bones[JI[`hand_${side}`]];
      const elbowPole = worldPos(lo, new THREE.Vector3()).add(new THREE.Vector3(side === 'l' ? 0.5 : -0.5, -0.4, -0.3).applyQuaternion(this.object.quaternion));
      if (this.handW[side] > 0.001) twoBoneIK(up, lo, hand, t, elbowPole, this.handW[side]);
    }
  }

  /**
   * Nobody upright holds their head tipped far to a shoulder: up to about 8 degrees as the clip has it, past that less and less, never over 14
   * (the captured listeners bend to 26 and stay there: Delphine in M13 and M17 as if her neck were broken). ?headtip: as captured
   */
  private levelHead() {
    if (HEAD_TIP) return;
    const head = this.bones[JI.Head], neck = this.bones[JI.neck_01]; if (!head || !neck) return;
    if (_v.set(0, 1, 0).applyQuaternion(this.bones[JI.spine_03].getWorldQuaternion(_lq)).y < 0.88) return; // bent over, falling, lying
    head.getWorldQuaternion(_lq); const r = Math.asin(Math.max(-1, Math.min(1, _v.set(1, 0, 0).applyQuaternion(_lq).y))), a = Math.abs(r), k = 0.14, most = 0.245;
    if (a <= k) return;
    const back = -Math.sign(r) * (a - k - (most - k) * Math.tanh((a - k) / (most - k)));
    const axis = _v2.set(0, 0, 1).applyQuaternion(_lq); axis.y = 0; if (axis.lengthSq() < 0.1) return; axis.normalize();
    rotateWorld(neck, _lq.setFromAxisAngle(axis, back * 0.6)); rotateWorld(head, _lq.setFromAxisAngle(axis, back * 0.4));
  }

  /**
   * Looking at something, as people do it: the eyes jump there at once, the head follows a moment later and only when they would have to stay turned (over about ten degrees),
   * the chest last and only for a big turn; let go, the head goes back by itself. The head's own movement in what is played (a nod, a shake) stays in it.
   * (It was one blend for all three: head and eyes moved off together, and with nothing to look at the head jumped back.)
   */
  private gaze = { on: 0, yaw: 0, pitch: 0, vy: 0, vp: 0, goalY: 0, goalP: 0, chest: 0, vc: 0, ownY: 0, ownP: 0, eye: new THREE.Quaternion(), fresh: true };
  private get stoutness() { return (this.appearance.body.macro as { weight?: number }).weight ?? 0.5; }
  /**
   * Walking, the head is not carried like a cup: as it comes up the nose goes down, so that the face stays on one place ahead (Hirasaki 1999: above 1.2 m/s closely, below hardly).
   * The captured heads nodded at any moment. What they do slowly stays theirs, the quick part follows how high the head is just now, stairs and slopes included.
   */
  private headOn = { w: 0, p: 0, y: 0 };
  private headSteady(dt: number) {
    const S = this.headOn, v = Math.hypot(this.loco.velocity[0], this.loco.velocity[2]), t = Math.min(1, Math.max(0, (v - 0.8) / 0.5)), on = OLD_NOD || this.sat || this.seat || this.ride || this.climb || !this.loco.grounded || v > 2.6 ? 0 : t * t * (3 - 2 * t), head = this.bones[JI.Head];
    head.updateMatrixWorld(true); const f = _v.set(0, 0, 1).applyQuaternion(head.getWorldQuaternion(_cq)), p = -Math.asin(Math.max(-1, Math.min(1, f.y))), y = head.matrixWorld.elements[13];
    if (S.w < 0.001) { S.p = p; S.y = y; } const k = 1 - Math.exp(-dt / 0.6); S.p += (p - S.p) * k; S.y += (y - S.y) * k; S.w += (on - S.w) * Math.min(1, dt * 4); if (S.w < 0.001) return;
    const d = Math.max(-0.12, Math.min(0.12, S.p + NOD * Math.max(-0.08, Math.min(0.08, y - S.y)) - p)) * S.w * 0.85, left = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    for (const [j, w] of [[JI.neck_01, 0.4], [JI.Head, 0.6]] as const) rotateWorld(this.bones[j], _cq.setFromAxisAngle(left, d * w));
  }
  private lookAtLayer(dt: number) {
    if (this.mealLooked) { this.mealLooked = false; return; } // (eating looks first, so that the fork goes to the mouth where it is)
    const G = this.gaze, head = this.bones[JI.Head], T = this.lookTarget, still = !T && Math.abs(G.yaw) + Math.abs(G.pitch) + Math.abs(G.chest) + Math.abs(G.vy) < 0.004;
    if (still) { G.fresh = true; G.yaw = G.pitch = G.chest = G.vy = G.vp = G.vc = 0; G.eye.identity(); return; }
    head.updateMatrixWorld(true); const f = _v.set(0, 0, 1).applyQuaternion(head.getWorldQuaternion(_cq)), ay = wrapA(Math.atan2(f.x, f.z) - this.yaw), ap = Math.asin(Math.max(-1, Math.min(1, f.y)));
    const slow = G.fresh ? 1 : Math.min(1, dt * 2.6); G.ownY += (ay - G.ownY) * slow; G.ownP += (ap - G.ownP) * slow;
    if (T) {
      const to = _v2.subVectors(T, worldPos(head, _ca)); to.y -= 0.07; const l = to.length() || 1, ty = Math.max(-1.4, Math.min(1.4, wrapA(Math.atan2(to.x, to.z) - this.yaw))), tp = Math.max(-0.6, Math.min(0.6, Math.asin(to.y / l)));
      if (G.fresh) { G.goalY = G.ownY; G.goalP = G.ownP; }
      const oy = ty - G.goalY, op = tp - G.goalP; if (Math.abs(oy) > GAZE_EYES) G.goalY = ty - Math.sign(oy) * 0.05; if (Math.abs(op) > GAZE_EYES * 0.7) G.goalP = tp - Math.sign(op) * 0.04;
    }
    const wantY = T ? G.goalY - G.ownY : 0, wantP = T ? G.goalP - G.ownP : 0, far = Math.max(0, Math.abs(wantY) - 0.35), wantC = Math.sign(wantY) * far * 0.45;
    // springs without overshoot; small steps, for slow machines
    if (this.lookSnap && T) { G.yaw = wantY; G.pitch = wantP; G.chest = wantC; G.vy = G.vp = G.vc = 0; }
    else for (let n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n, k = 0; k < n; k++) { const a = GAZE_HEAD, c = GAZE_HEAD * 0.45; G.vy += (a * a * (wantY - G.yaw) - 2 * a * G.vy) * h; G.yaw += G.vy * h; G.vp += (a * a * (wantP - G.pitch) - 2 * a * G.vp) * h; G.pitch += G.vp * h; G.vc += (c * c * (wantC - G.chest) - 2 * c * G.vc) * h; G.chest += G.vc * h; }
    this.lookSnap = false; const y = G.yaw - G.chest;
    for (const [j, dy, dp] of [[JI.spine_03, G.chest, 0], [JI.neck_01, y * 0.42, G.pitch * 0.4], [JI.Head, y * 0.58, G.pitch * 0.6]] as const) {
      const bone = this.bones[j], q = _cq.setFromAxisAngle(_up, dy); if (dp) q.multiply(_cq2.setFromAxisAngle(_v.set(1, 0, 0).applyQuaternion(bone.getWorldQuaternion(_cq3)), -dp)); rotateWorld(bone, q);
    }
    // the eyes: what is left, at once (a jump of the eye takes 30 to 60 ms), never past where eyes go
    const L = this.bones[JI.eye_l], ef = _v.set(0, 0, 1).applyQuaternion(L.getWorldQuaternion(_cq)), inHead = _cq4.identity();
    if (T) { const m = worldPos(L, _ca).add(worldPos(this.bones[JI.eye_r], _cb)).multiplyScalar(0.5), et = _v2.subVectors(T, m).normalize(), a = ef.angleTo(et), hq = head.getWorldQuaternion(_cq3); inHead.setFromUnitVectors(ef, et).slerp(_cq2.identity(), a > 0.55 ? 1 - 0.55 / a : 0); inHead.premultiply(hq.clone().invert()).multiply(hq); }
    G.eye.slerp(inHead, G.fresh && T ? 1 : 1 - Math.exp(-dt / 0.022)); G.fresh = false; const hq = head.getWorldQuaternion(_cq3), w = _cq2.copy(hq).multiply(G.eye).multiply(hq.invert());
    // (each eye on the target itself: near things are looked at with both)
    for (const e of [L, this.bones[JI.eye_r]]) rotateWorld(e, w);
  }
  /** the next look is taken at once (a cut in a scene) */
  lookSnap = false;

  /** World position of a joint (props, cameras, audio). */
  jointWorld(name: string, out = new THREE.Vector3()) { return worldPos(this.bones[JI[name]], out); }

  dispose() {
    this.disposed = true;
    for (const d of this.dropped) d.end(); this.dropped.length = 0;
    if (this.kitHeld) { releaseKit(this.kitHeld); this.kitHeld = null; }
    if (this.headHeld) { releaseHead(this.headHeld); this.headHeld = null; }
    releaseObject(this.object); // every draw under the ped (head, hair, garments, props, weapon) lets go of its render objects
    this.wrig?.dispose(); this.prop?.mesh.removeFromParent();
    for (const m of this.meshes) releaseMesh(m);
    this.skeleton?.dispose(); // a build cancelled before its skeleton (Continue changes the lead): this threw, and the card lifted on an unposed body
    this.object.removeFromParent();
    this.listeners = {};
    void _m4;
  }
}

/** Gives the main thread back (frames, input, the castReady poll) and resumes promptly: scheduler.yield() where it exists,
 *  else a MessageChannel message (a task without the nested-timer clamp, ahead of setTimeout's queue). */
let yieldChannel: MessageChannel | null = null;
const yieldWaiters: (() => void)[] = [];
export function yieldTask(): Promise<void> {
  const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (s?.yield) return s.yield();
  if (typeof MessageChannel !== 'undefined' && typeof document !== 'undefined') {
    // created on first use, browsers only (in Node an open port with a handler keeps the process alive)
    if (!yieldChannel) { yieldChannel = new MessageChannel(); yieldChannel.port1.onmessage = () => yieldWaiters.shift()?.(); }
    const ch = yieldChannel;
    return new Promise((r) => { yieldWaiters.push(r); ch.port2.postMessage(0); });
  }
  return new Promise((r) => setTimeout(r, 0));
}
const OLD_BELT = typeof location !== 'undefined' && location.search.includes('oldbelt');
/** a staged build (buildAsync) still running after this long warns once (?builddeadline= ms); it keeps slicing */
const BUILD_DEADLINE_MS = (() => { const v = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('builddeadline')) : NaN; return Number.isFinite(v) && v > 0 ? v : 6000; })();

/**
 * Pulls our skin in under an ICT head (see the call). Head skin (hkind 0) radii about the neck axis are binned by angle
 * (64) and height (2 mm) as the minimum per bin, with the head's lowest skin point per angle as its edge. Our skin vertices
 * above edge + 1 mm (ramped over 2 mm) and up to 40 mm over the ring, whose radius exceeds the bin's head radius - 1 mm, go
 * to that radius. Bins the head doesn't reach leave the vertex alone. Positions in the shared bind space of both meshes.
 */
function clampUnderHead(body: THREE.BufferGeometry, head: THREE.BufferGeometry, neckS: (x: number, y: number, z: number) => unknown, lift: number, ring: (x: number, z: number) => number) {
  const HP = head.attributes.position, HK = head.attributes.hkind, P = body.attributes.position, M1 = body.attributes.m1;
  if (!HP || !P || !M1) return;
  const NA = 64, DH = 0.002, IN = 0.001, DEEP = 0.004, UP = 0.012; // (1 mm at the edge, 4 mm from 12 mm above it: turned to the side, the two necks twist a little differently and 1 mm let ours through)
  const ang = (dx: number, dz: number) => ((Math.round(((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * NA) % NA) + NA) % NA;
  const axis = (x: number, y: number, z: number) => neckS(x, y, z) as { cx: number; cz: number };
  let y0 = Infinity, y1 = -Infinity;
  for (let v = 0; v < HP.count; v++) if (!HK || HK.getX(v) < 0.5) { const y = HP.getY(v) - lift; if (y < y0) y0 = y; }
  y1 = y0 + 0.06;
  const NH = Math.ceil((y1 - y0) / DH) + 1, rmin = new Float32Array(NA * NH).fill(Infinity), edge = new Float32Array(NA).fill(Infinity);
  for (let v = 0; v < HP.count; v++) {
    if (HK && HK.getX(v) >= 0.5) continue;
    const x = HP.getX(v), y = HP.getY(v) - lift, z = HP.getZ(v); if (y > y1) continue;
    const c = axis(x, y, z), dx = x - c.cx, dz = z - c.cz, r = Math.hypot(dx, dz), a = ang(dx, dz), h = Math.floor((y - y0) / DH);
    if (r < rmin[h * NA + a]) rmin[h * NA + a] = r;
    if (y < edge[a]) edge[a] = y;
  }
  let moved = 0;
  for (let v = 0; v < P.count; v++) {
    if (M1.getX(v) !== 0) continue; // skin only
    const x = P.getX(v), y = P.getY(v) - lift, z = P.getZ(v);
    if (y < y0 || y > Math.min(y1, ring(x, z) + 0.04)) continue;
    const c = axis(x, y, z), dx = x - c.cx, dz = z - c.cz, d = Math.hypot(dx, dz); if (!(d > 0.01)) continue;
    const a = ang(dx, dz), e = edge[a]; if (!Number.isFinite(e)) continue;
    const w = Math.min(1, Math.max(0, (y - e - IN) / DH)); if (!(w > 0)) continue;
    const h = Math.floor((y - y0) / DH); let rh = Infinity;
    for (const hh of [h - 1, h, h + 1]) if (hh >= 0 && hh < NH) rh = Math.min(rh, rmin[hh * NA + a]);
    const inn = IN + (DEEP - IN) * Math.min(1, Math.max(0, (y - e - 0.002) / UP)); if (!Number.isFinite(rh) || d <= rh - inn) continue;
    const nd = d + (rh - inn - d) * w; P.setX(v, c.cx + (dx / d) * nd); P.setZ(v, c.cz + (dz / d) * nd); moved++;
  }
  if (moved) P.needsUpdate = true;
  if (typeof location !== 'undefined' && location.search.includes('underheaddbg')) console.log(`CHAR underhead moved ${moved}`);
}

/** Arm abduction for wide hips / heavy bodies (radians, +Z lifts the left arm away from the body). */
export function armGirth(a: Appearance): number {
  const m = a.body.macro;
  // (at most 0.08: past that the arms stand off a big man like a wrestler's; his belly is before him, not beside)
  return Math.min(0.08, Math.max(0, (m.weight - 0.45) * 0.35 + (1 - m.sex) * 0.05 + (m.muscle - 0.5) * 0.12));
}

/** Drops a mesh's vertex arrays once it has drawn (uploaded): counts stay (the attribute keeps its count), the index stays
 *  (draw ranges read it). For meshes nothing reads back: Character's hair draws. */
function releaseAfterFirstDraw(m: THREE.Mesh) {
  const prev = m.onAfterRender;
  m.onAfterRender = function (this: THREE.Mesh, ...args: Parameters<THREE.Mesh['onAfterRender']>) {
    prev.apply(this, args);
    m.onAfterRender = prev;
    // bounds first, and the counts zeroed with the arrays: a count left over the empty array read undefined, and a later
    // computeBoundingBox/Sphere or raycast (gameplay's bot frame check) got NaN (engine report). Draws read the index.
    if (!m.geometry.index) return;
    m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere();
    for (const k of Object.keys(m.geometry.attributes)) {
      const at = m.geometry.attributes[k] as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
      if ((at as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) { const d = (at as THREE.InterleavedBufferAttribute).data; if (d.array.length) { (d as { array: ArrayLike<number> }).array = new Float32Array(0); (d as { count: number }).count = 0; } }
      else if ((at as THREE.BufferAttribute).array.length) { (at as { array: ArrayLike<number> }).array = new ((at as THREE.BufferAttribute).array.constructor as Float32ArrayConstructor)(0); (at as { count: number }).count = 0; }
    }
  };
}
