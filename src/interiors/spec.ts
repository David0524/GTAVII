/**
 * Built interior: what the worker returns for one interior (pure data, transferable).
 *
 * Local frame: x along the frontage (unit u), z into the building (unit n), y up from the
 * ground-floor level. World = origin + u*x + up*y + n*z. The runtime places the group with that
 * basis (three.js handles the mirrored case when u x n points down).
 */
export interface MeshArrays {
  position: Float32Array; normal: Float32Array; color: Float32Array; uv: Float32Array;
  /** x pattern id, y pattern param, z grime/wear 0..1, w emissive strength */
  pat: Float32Array;
  /** rgb baked lamp irradiance, a baked window (sky/street) light */
  light: Float32Array;
  /** Ultra: lightmap atlas uv per vertex (texel centres), (-1,-1) where the vertex keeps its baked light (cylinders, corners) */
  uv2?: Float32Array;
  /** Ultra, worker-internal: the planar quads to chart (15 floats each: p, a, b, n, first vertex, na, nb); dropped before transfer */
  charts?: number[];
  index: Uint32Array;
}
export interface CellOut {
  id: number;
  name: string;
  /** local AABB [minX,minY,minZ,maxX,maxY,maxZ] */
  box: [number, number, number, number, number, number];
  opaque: MeshArrays;
  glass: MeshArrays | null;
  /** floor index (0 ground) for power/brownout groups and debug */
  level: number;
  /** outdoor cell (roof dressing): visible whenever the interior is resident and in range, not via portals */
  outdoor?: boolean;
  /** lit by a projection screen (Velvet Moon auditorium): its screen spill is baked into the window channel (light.w) and
   *  the runtime drives that channel with the screen's colour times the projector state (Interiors.screen().setPlaying) */
  screenLit?: boolean;
  /** a scene that turns this cell's lamps out while its flags hold (M18: the vault at 3 AM). The cell is also screenLit: the
   *  lights marked `screen` are the ones left burning, baked apart, and `spill` is their color. Variants in it follow. */
  darkWhen?: { when: VariantWhen; spill: [number, number, number] };
  /** bake: scale on the cell's bounce fill and warm floor (below 1: darker between practicals, stronger pools) */
  fill?: number;
  /** bake: scale on the window (daylight / street) channel; below 1 lets the cell's practicals dominate at dusk */
  win?: number;
  /** lamp level at full daylight, as a fraction of the night level (1 or absent = lamps the same all day). A home whose
   *  lamps are off by day (Teddy's 9F: the airshaft light only at 07:00, the fringed lamp at 23:00) */
  lampDay?: number;
  /** first cell only: the lamps' level while the shop is shut at night (default 0.35, the window display left on) */
  lampShut?: number;
  /** day look of such a cell (oversight 10 Dec: 07:00 read darker than 23:00): the window light's colour multiplier
   *  (a cool airshaft) and a flat ambient fill added in proportion to daylight (soft, poolless morning light) */
  winTint?: [number, number, number];
  dayAmb?: number;
  /** content interior id (content/interiors.json) of a child unit built inside its parent hero (Teddy's room 9F ->
   *  'interior.corwin_9f'); absent for cells that belong to the hero itself. Interiors.inside() reports it as `unit`. */
  unit?: string;
  /** irradiance volume (engine request 9) for people and glTF props in this cell: probe (i, j, k) sits at origin + (i, j, k) * cell
   *  in local interior coordinates (apply `frame` like any other local point), 5 cm inside the box at its faces;
   *  data is RGBA float, x fastest then y then z: lamp RGB (bounce fill included) + window light in A, linear, the
   *  same channels as MeshArrays.light. Spacing 0.25 m, doubled until a cell has at most 65,536 probes; 1.5 m on Low (people only). */
  irradiance?: { origin: [number, number, number]; cell: number; dims: [number, number, number]; data: Float32Array;
    /** from a light file (roomLight.ts), not the quick bake */ traced?: boolean;
    /** where the light comes from at each probe, eight values a probe, -127..127: toward the lamps (3) and toward the windows (3), length = the share that has a direction; then for lamps and windows how much more of the soft light falls from above than rises from below (runtime/peopleLight.ts) */ dirs?: Int8Array };
  /** window sun patches (kit/sun.ts): floor decals drawn with the multiplicative sun material */
  sun?: MeshArrays;
  /** story-state decor (content/foreshadow.json): drawn only while the parent cell `of` is visible and `when` holds */
  variant?: { id: string; of: number; when: VariantWhen };
}
/** quest: show 'before' (quest unmet) or 'after' (quest done); all/none: flags (content/flags.json). All given parts must hold. */
export interface VariantWhen { /** by the shop's own hours: true only while it is shut, false only while it is open */ shut?: boolean; /** distance level: 'near' while the player is inside the unit or about to enter it, 'far' otherwise (Interiors.tickInterior) */ lod?: 'near' | 'far'; quest?: string; show?: 'before' | 'after'; all?: string[]; none?: string[]; /** game dates, inclusive ('1974-08-01'): content dateVariants */ from?: string; until?: string }
/** A rectangular opening between two cells (or a cell and the street, b = -1). Local coords. */
export interface PortalOut {
  a: number; b: number;
  /** 4 corners, counter-clockwise seen from cell a */
  pts: [number, number, number][];
}
export interface ColliderOut {
  /** cuboid: centre, half extents, yaw about local y (radians), optional pitch about local x for ramps */
  c: [number, number, number]; h: [number, number, number]; yaw: number; pitch?: number;
  /** cover objects for combat (counters, booths, pillars) */
  cover?: boolean;
  /** breakable prop class for the gameplay contract */
  breakable?: 'glass' | 'bottle' | 'chair' | 'table';
}
export interface DoorOut {
  id: string;
  /** hinge position (local), leaf width/height, closed yaw (local), swing sign */
  hinge: [number, number, number]; w: number; h: number; yaw: number; swing: 1 | -1;
  locked: boolean; cellA: number; cellB: number;
  /** street door (on the facade) */
  street: boolean;
  /** glazed upper panel */
  glazed: boolean;
  /** door leaf mesh in the leaf's own frame (hinge at origin, leaf along +x) */
  mesh: MeshArrays;
  /** key item id that unlocks it (keys are inventory items) */
  key?: string;
}
/** yaw = heading in the interior's local frame, 0 = facing local -z (engine heading convention). */
/** An NPC role slot (sim spawns occupants; roles staff_* / public_* / resident_*; yaw = facing (sin, cos)). Sim 9 Dec:
 *  pose sit: y = seat top, yaw = facing out of the seat; lie: y = mattress top, yaw = head-to-foot; lean: against the
 *  thing at the slot's back. line/order: a queue (order 0 is served next), served by the slot whose serves = line.
 *  prio 1 = must be filled whenever the room is shown. tag: animation/prop hint. walk: slot ids the occupant visits. */
export interface SlotOut { id: string; role: string; x: number; y: number; z: number; yaw: number; hours?: [string, string];
  pose?: 'stand' | 'sit' | 'lie' | 'lean' | 'queue'; line?: string; order?: number; serves?: string; prio?: 1 | 2 | 3; tag?: string; walk?: string[];
  /** the occupant stands inside an enclosed kiosk (token booth, information booth, newsstand) whose collider covers it: spawn without collision */
  booth?: boolean;
  /** sit: the seat top above the root (the root, x/y/z, is the FLOOR at the seat: the characters' seated clips put the hips
   *  0.4-0.7 m above it, 6-14 cm back toward a seat back 0.25 m behind; lie: the root is the mattress top) */
  seat?: number;
  /** sit, measured on the finished room (kit/seats.ts), all in the interior's own frame: the seat's real top, the floor under it, and the
   *  top of the counter, bar or table before the sitter (none within reach: absent). The hips go on `top`, whatever y and seat say */
  sitting?: { top: number; floor: number; table?: number;
    /** where there is room on that top for a plate (0.25 across) and a cup (0.15 with its saucer): [meters ahead of the root along yaw, meters to the
     *  sitter's right]. Their undersides stand at `table`. Absent: the top is too narrow there or something of the room stands in the way */
    plate?: [number, number]; cup?: [number, number] } }
export type SlotOpts = Omit<SlotOut, 'id' | 'role' | 'x' | 'y' | 'z' | 'yaw'>;
/** Gameplay/economy/time hooks. register/safe = robbery; burglary = apartment/office loot; stash = hidden storage;
 *  bed/wait = sleep or pass time; tv = playback surface; service = barber/tailor service point; deposit_box = bank. */
export type MarkerType = 'shop' | 'register' | 'safe' | 'burglary' | 'stash' | 'hide' | 'payphone' | 'wardrobe' | 'bed' | 'wait' | 'tv' | 'service' | 'deposit_box' | 'spawn' | 'prop' | 'collectible' | 'camera' | /** a place food is served at (foodSpots.ts) */ 'food';
/** A ground cut-out over a below-grade opening: the street/sidewalk mesh and collider are removed inside poly. kind
 *  subway_stair: the engine adds the kiosk railings and globe lamps around it, leaving `open` (the walk-in end) clear. */
export interface ShaftOut { cell: number; from: [number, number, number]; normal: [number, number, number]; dir: [number, number, number]; length: number; box: [number, number]; color: [number, number, number]; density: number; sunGated: boolean }
export interface BelowOut { kind: 'subway_stair' | 'cellar'; poly: [number, number][]; open?: [number, number, number, number]; y: number }
export interface MarkerOut {
  id: string; type: MarkerType; x: number; y: number; z: number; name?: string;
  /** shop counters: the narrative/gameplay shop id (content/shops.json, e.g. 'shop.krause_hardware'); the marker is the
   *  customer's standing spot, facing the counter along yaw (UI ShopDoors opens the counter within ~1.5 m) */
  shop?: string;
  /** payphones: stand-facing heading (slots convention), the handset (ring sound source), and when gameplay may ring it
   *  ([from, to] local time; the 'payphone rings as the lead walks past' activity and scripted calls). Absent = never rings. */
  yaw?: number; src?: [number, number, number]; ring?: [string, string];
  /** camera marks (cutscenes): pitch in degrees, negative looks down; yaw as above */
  pitch?: number;
}
/**
 * Stealth markup for gameplay's stealth verbs (local frame; Interiors.stealth() returns world space).
 * post: a watcher stands here facing yaw (heading, 0 = -z, the elevator convention). patrol: ordered points, named per
 * point. zone: a restricted circle. Names are the narrative's (content/missions/*.json gatedVariant.watchers).
 */
export interface StealthOut {
  posts: { name: string; x: number; y: number; z: number; yaw: number; props?: string[] }[];
  patrols: { name: string; loop: boolean; points: { name: string; x: number; y: number; z: number }[] }[];
  zones: { name: string; x: number; y: number; z: number; r: number; restricted: boolean }[];
}
/** A surface the generated-art packs can fill (menu, poster, sign, photo, packaging, calendar). Local frame, facing (nx,nz). */
export interface ArtSlotOut { id: string; /** how much daylight from the street windows reaches the card (artShade.ts; default 0): added by day in the window's colour */ sky?: number; /** the card wraps the front of a cylinder of this radius standing at (x, y, z) (can and bottle labels); w is the flat label's width */ curve?: number; /** how much of the room's light reaches the card (0..1.2, default 1): paper in a dark room is not white (cards draw unlit) */ shade?: number; use: 'menu' | 'poster' | 'sign' | 'photo' | 'packaging' | 'calendar' | 'notice'; /** world mover id: the slot shows only while that bank is dead (engine moverDead()) */ mover?: string; /** content/brands.json id the art pack draws for this slot (parody brands only) */ brand?: string; /** narrative prompt-queue id (assets/prompts/sources/interiors.json) for bespoke art */ art?: string; /** copy the renderer sets on a blank art id (Grand Central slats and gate plates: artCards.slatCardTexture) */ text?: string; /** set when the slot belongs to story-state decor: show only while this holds */ when?: VariantWhen; w: number; h: number; x: number; y: number; z: number; nx: number; nz: number; /** 1 = the slot lies flat facing up (paper on a floor or desk; nx = nz = 0), its top edge toward heading `yaw` */ ny?: 1; /** flat slots only: engine heading convention, top edge points along (-sin yaw, -cos yaw) */ yaw?: number }
export interface LightOut { x: number; y: number; z: number; color: [number, number, number]; intensity: number; kind: 'bulb' | 'tube' | 'neon' | 'window' | 'shade'; cell: number; /** a bulb inside a paper lampshade: strong up and down through its openings, dim through the paper */ shade?: boolean; flicker?: number; /** screen spill: baked into its own cell's window channel, switched with the projector */ screen?: boolean; /** shadow-candidate rank for 'shade' lights (engine picks the 2 per cell nearest the camera; higher wins ties) */ priority?: number }
export interface MoverOut {
  /** vertical elevator cab: shaft position (local x,z), stops (local y), cab size */
  id: string; x: number; z: number; stops: number[]; w: number; d: number;
  /** direction the cab doors face (out of the cab into the hall), engine heading convention: 0 = facing -z */
  yaw: number;
  /** dial labels parallel to stops (default L, 2, 3...) */
  labels?: string[];
  /** story state where the bank is dead (no prompt, car stalled at deadStop): all flags set and none of `none` set */
  deadWhen?: { all: string[]; none?: string[] };
  /** index into stops where the dead car sits */
  deadStop?: number;
  /** local y of the dead car's floor when it hangs between served stops (M19: stalled at 3); overrides deadStop for the cab render and its roof collider */
  deadY?: number;
  mesh: MeshArrays;
}

/**
 * Traversal markup (ENGINE_REQUESTS "From interiors: 10", proposed contract, MOVEMENT.md). Mirrors the proposed shared
 * type until the engine places it in src/shared; coordinates here are interior-local (the runtime maps them to world).
 */
export type TraversalKind = 'drop_ladder' | 'ladder' | 'fe_platform' | 'fe_stair' | 'sill' | 'ledge' | 'roof_gap' | 'hatch' | 'vault' | 'fence';
export interface TraversalMark {
  kind: TraversalKind;
  a: [number, number, number]; b: [number, number, number];
  n?: [number, number]; w?: number; h?: number;
  /** ladder, drop_ladder (movement's LadderSpec, characters/anim/Ladder.ts): a is the middle of the ladder at its foot, b where one stands after getting
   *  off, n points from the ladder to the climber. Metres: the first rung over a (0.3), between rungs (0.3), rungs or rails above the place one gets
   *  off (0), the floor behind a parapet when b.y is its top, the pavement under a hanging ladder. Keep 0.6 m clear on the climber's side */
  first?: number; rung?: number; over?: number; land?: number; ground?: number;
  /** 1 locked, 2 noisy (police notice), 4 one-way down */
  flags?: number;
  /** narrative marker id for scripted beats (e.g. 'tv.corwin_shaft_ladder'); generic marks leave it out */
  name?: string;
}
/** A placed prop model (src/interiors/props/manifest.json key), interior-local. The runtime instances the GLB. */
export interface ModelOut { key: string; x: number; y: number; z: number; yaw: number; s?: number; cell: number }
export interface BuiltInterior {
  /** the shop this whole interior is (content/shops.json id): UI puts 'Go in' at the `${unitId}:street` door */
  shop?: string;
  /** furniture boxes that shadow the window sun patches (min xyz, max xyz per box; at most 12) */
  sunBoxes?: number[];
  /** Ultra: the baked lightmap atlas, w x h texels at the origin of a LM_W x LM_H layer (uv2 is normalised to the layer):
   *  lamp light RGBM8 (range LM_RANGE) and window light R8 (sqrt-encoded, range LM_WIN) */
  lightmap?: { w: number; h: number; rgbm: Uint8Array; win: Uint8Array; texel: number; /** rgbm and win hold compressed blocks (lightBlocks.ts) */ blocks?: boolean };
  /** debug builds only (BuildRequest.debug): prop AABBs and typed scale records for validate.ts */
  debug?: { contacts: [number, number, number, number, number, number][]; glass?: [number, number, number, number, number, number][]; records: { type: string; box: [number, number, number, number, number, number]; cell: number }[]; rails?: { a: [number, number, number]; b: [number, number, number]; cell: number }[] };
  id: string;
  kind: string;
  buildingId: number;
  frame: { ox: number; oy: number; oz: number; ux: number; uz: number; nx: number; nz: number };
  cells: CellOut[];
  portals: PortalOut[];
  colliders: ColliderOut[];
  doors: DoorOut[];
  slots: SlotOut[];
  /** a lunch counter's stools, taken or not: x, z, yaw toward the counter, seat height (gameplay: sitting down to eat) */
  stools?: [number, number, number, number][];
  markers: MarkerOut[];
  lights: LightOut[];
  movers: MoverOut[];
  art: ArtSlotOut[];
  traversal: TraversalMark[];
  /** below-grade openings in the street ground (ENGINE_REQUESTS 12), local x/z; buildIndex bakes them to public/data/interiors/below.json */
  below?: BelowOut[];
  /** volumetric sun shafts through windows (engine render/lightShaft.ts lightShaft(), sunGated): local frame like every point
   *  here. from = the window's centre, normal = into the room, box = the window's [width, height], dir = a default slant
   *  (into the room and down 35 degrees) for when the sun gate is off; engine re-aims by the sun through the window */
  shafts?: ShaftOut[];
  models: ModelOut[];
  stealth: StealthOut;
  /** interior volume (m^3) and reverb class for the audio stream */
  volume: number; reverb: string;
  /** smoke/dust haze density per metre of view distance (0 = clear); the material fogs toward a lamp-lit haze colour */
  haze?: number;
  /** a television that is on: the middle of its screen and where it faces (local x, y, z, nx, nz); it lights the room in time with its picture (High and Ultra) */
  tv?: [number, number, number, number, number] | null;
  /** local AABB of everything */
  box: [number, number, number, number, number, number];
  stats: { verts: number; tris: number; genMs: number; bakeMs: number; cells: number; /** prop primitives per cell (art-pass density metric) */ props?: number[] };
}
