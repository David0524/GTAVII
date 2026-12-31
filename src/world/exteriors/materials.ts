/**
 * Exteriors material table (pure data): which CC0 set each kit material key samples, its tile, and runtime knobs.
 * Texture bases are the encoder outputs (tools/exteriors/materials.ts, engine's KTX2 tiers). `set: null` = untextured.
 */
import type { MatKey } from './kit';

export interface ExtMat {
  set: string | null; tile: number;
  /** linear multiply on albedo (after the set's encode tint) */
  tint?: [number, number, number];
  color?: [number, number, number];
  /** windows: the paint of every frame, in place of the street's mixture */ sash?: [number, number, number];
  roughness?: number; roughMul?: number; metalness?: number;
  /** large-scale 1974 weathering on textured masonry (0..1): soot patches, rain-washed streaks, a tone that drifts storey by storey */
  weather?: number;
  /** the wall is laid piece by piece beyond the set's own reach: length and height of one brick or block (m), how strong (1), and the set's measured average (MEAN) */
  grain?: [number, number]; grainAmp?: number; mean?: readonly [number, number, number];
  /** set in blocks: a mortar joint round each, every block fired its own shade; how dark the joints are. Size: `grain` */
  blocks?: number;
  /** paint over the set's metal: no metalness from the map, roughness at least 0.4 */
  enamel?: boolean;
  normalScale?: number; doubleSide?: boolean;
  /** night: vertex colour is a lit flag → warm emissive × street-lights wave */
  litEmissive?: [number, number, number];
  /** special shading: interior-mapped glass (room depth, extra half width, floor/ceiling heights from the pane bottom), decals, stripes */
  kind?: 'clockhand' | 'polish' | 'nickel' | 'farwall' | 'window' | 'shop' | 'clear' | 'walkgrime' | 'spikes' | 'streak' | 'awning' | 'gate' | 'lettering' | 'rustic' | 'roadgrime' | 'roadpatch' | 'manhole' | 'paint' | 'neon' | 'globe' | 'hoopcard' | 'spill' | 'pavespill' | 'bag' | 'nosing' | 'rail' | 'halo' | 'well' | 'woodpaint' | 'decal' | 'stained';
  /** a plain RGBA image (atlas) instead of a KTX2 set: the master, and loadTexture's last fallback */
  png?: string;
  /** what is printed at full white hangs under a newsstand's lamp and takes its light after dusk */
  standLamp?: boolean;
  room?: { depth: number; extraHalf: number; floor: number; ceil: number };
}
/** The KTX2 base for a png atlas (tools/exteriors/atlasKtx2.ts writes <base>.512/.1024.ktx2 + <base>.json beside the
 *  png): what engine passes to loadTexture() so Low gets 512 and nothing goes up as RGBA8 (9.4 blocker, PERF bd78e2ce). */
export const atlasBase = (def: ExtMat): string | null => (def.png ? def.png.replace(/\.png$/, '') : null);
const atlasCache = new Map<string, Promise<unknown>>();
/** One texture per atlas base, named, for every material that samples it ('signs' and 'ghostad' share signs2.png and
 *  uploaded it twice). `load` is the host's tier-picking loader, e.g. (b) => host.loadTexture(b). */
export function extAtlas<T extends { name: string }>(def: ExtMat, load: (base: string) => Promise<T>): Promise<T> | null {
  const base = atlasBase(def); if (!base) return null;
  let p = atlasCache.get(base) as Promise<T> | undefined;
  if (!p) { p = load(base).then((t) => { t.name = `ext:${base.split('/').pop()}`; return t; }); atlasCache.set(base, p); }
  return p;
}
/** Facade tints = a real clean reflectance / the texture's measured mean (tools/gi/albedo.json on claude/baked-light-74): brick 26%, sooty
 *  brick 22%, limestone 49%, brownstone 17%, dark stone 22%, enamel and painted piers 10 to 11%, slate 9%, iron 7%. Soot is applied once,
 *  as streaks and patches (nodes.ts weather, the streak decals). Too dark on screen is exposure's or the light's business, not paint's. */
export const EXT_MATS: Record<MatKey, ExtMat> = {
  brick: { set: 'textures/exteriors/brick_red_pressed', tile: 1.4, tint: [1.86, 2.49, 2.62], normalScale: 1.2, weather: 1, grain: [0.215, 0.0725], grainAmp: 1, mean: [0.199, 0.0862, 0.0513] },
  brick_soot: { set: 'textures/exteriors/brick_sooty', tile: 1.0, tint: [2.82, 3.85, 3.95], weather: 1, grain: [0.215, 0.0725], grainAmp: 0.85, mean: [0.0957, 0.0558, 0.0443] },
  stone: { set: 'textures/exteriors/stone_trim', tile: 1.2, tint: [1.37, 1.91, 2.33], roughMul: 1.05, normalScale: 0.5 },
  terracotta: { set: 'textures/exteriors/terracotta_unglazed', tile: 0.9, tint: [0.75, 0.62, 0.55], roughness: 0.8 },
  slate: { set: 'textures/exteriors/slate_roof', tile: 3.0, tint: [0.379, 0.43, 0.481] },
  iron: { set: 'textures/exteriors/iron_black', tile: 1.0, tint: [3.2, 3.15, 2.85], roughMul: 0.9, doubleSide: true },
  roof: { set: 'textures/materials/tar_roof', tile: 3.0, tint: [0.7, 0.7, 0.7] },
  shopfront: { set: 'textures/materials/cast_iron_painted', tile: 1.5, tint: [0.158, 0.267, 0.232], roughMul: 0.75, weather: 0.35, enamel: true }, // storefront frames and bulkheads: green enamel over cast iron and wood, glossier than masonry, chipped and grimed (0.21 0.3 0.24 with the map's metalness read near-black by day)
  sash: { set: null, tile: 1, color: [0.19, 0.15, 0.11], roughness: 0.55, doubleSide: true },
  glass: { set: null, tile: 1, color: [0, 0, 0], roughness: 0.08, metalness: 0.0, litEmissive: [1.0, 0.68, 0.36], kind: 'window', room: { depth: 4.2, extraHalf: 1.1, floor: -0.85, ceil: 2.6 } },
  redglass: { set: null, tile: 1, color: [0, 0, 0], roughness: 0.08, metalness: 0.0, litEmissive: [1.0, 0.68, 0.36], kind: 'window', room: { depth: 4.2, extraHalf: 1.1, floor: -0.85, ceil: 2.6 }, sash: [0.2, 0.05, 0.036] }, // the Empire State's windows: frames in the red of 1931, by 1974 dull and chalky
  shopglass: { set: null, tile: 1, color: [0, 0, 0], roughness: 0.06, metalness: 0.0, litEmissive: [1.0, 0.8, 0.55], kind: 'shop', room: { depth: 7.5, extraHalf: 0.4, floor: -0.55, ceil: 3.3 } },
  acunit: { set: 'textures/materials/cast_iron_painted', tile: 1.2, tint: [0.86, 0.82, 0.72], roughMul: 1.0, enamel: true, weather: 0.35 } /* lighter beige enamel: must read against the brick at 40 m */,
  awning: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.92, kind: 'awning', doubleSide: true },
  gate: { set: null, tile: 1, kind: 'gate' }, // galvanized slats gone dull (nodes.ts)
  brownstone: { set: 'textures/materials/brownstone', tile: 1.6, tint: [2.73, 3.38, 3.48], roughMul: 1.0, weather: 0.9, grain: [0.9, 0.35], grainAmp: 0.5 }, // 1850s Italianate fronts: weathered, spalled
  brick_paint: { set: 'textures/exteriors/brick_painted', tile: 1.8, tint: [0.293, 0.389, 0.555], roughMul: 0.95, weather: 0.6, grain: [0.215, 0.0725], grainAmp: 0.35 },
  lettering: { set: null, tile: 1, png: 'textures/exteriors/signs/lettering.png', roughness: 0.25, metalness: 0.8, kind: 'lettering' },
  limestone: { set: 'textures/exteriors/limestone_ashlar', tile: 1.5, weather: 0.5, grain: [1.2, 0.55], grainAmp: 0.45, mean: [0.3864, 0.3448, 0.2759], tint: [1.37, 1.43, 1.53], roughMul: 1.0, normalScale: 0.35, kind: 'rustic' },
  limestone_smooth: { set: 'textures/exteriors/limestone_ashlar', tile: 1.5, weather: 0.45, grain: [1.1, 0.5], grainAmp: 0.4, mean: [0.3864, 0.3448, 0.2759], blocks: 0.32, tint: [1.4, 1.46, 1.53], roughMul: 1.0, normalScale: 0.35 },
  esbstone: { set: 'textures/exteriors/esb_limestone', tile: 14.4, tint: [1.02, 0.935, 0.775], mean: [0.55, 0.55, 0.55], roughMul: 1.0, normalScale: 0.7, weather: 0.35 }, // the Empire State's smooth Indiana limestone, four courses of 0.9 m to a floor (tools/exteriors/church_textures.py)
  nickel: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.34, metalness: 0.88, kind: 'nickel' }, // the Empire State's chrome-nickel strips and, where uv.x is over 900, its dull aluminum spandrels (one panel a unit of uv)
  polish: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.27, metalness: 0.88, kind: 'polish' }, // a grand doorway: bronze; polished granite where uv.x is over 900; the lit hall's marble and floor where it is under -900 (nodes.ts)
  marble: { set: 'textures/exteriors/marble_ashlar', tile: 6, tint: [1.808, 1.826, 1.852], mean: [0.553, 0.548, 0.54], roughMul: 1.0, normalScale: 0.8, weather: 0.45 }, // coursed ashlar, half a meter a course (tools/exteriors/church_textures.py); the tint brings its average to 1, so the vertex color is the stone's own
  stained: { set: null, tile: 1, png: 'textures/exteriors/signs/stained.png', roughness: 0.22, kind: 'stained' }, // leaded church windows, four pictures side by side: vertex red is how bright the glass is by day, green how bright the lamps behind it are there
  terracotta_buff: { set: 'textures/exteriors/terracotta_glazed_buff', tile: 0.9, weather: 0.8, grain: [0.96, 0.48], grainAmp: 0.4, mean: [0.7414, 0.6788, 0.4762], tint: [0.78, 0.8, 0.96], roughness: 0.55, blocks: 0.55 }, // cream to light buff glaze, clean 0.58 / 0.54 / 0.46 (red/blue 1.27, beside the limestone's 1.29); it was ochre at 2.4
  roadgrime: { set: null, tile: 1, color: [0.025, 0.022, 0.02], kind: 'roadgrime' },
  roadpatch: { set: 'textures/exteriors/asphalt_patched', tile: 2.2, color: [0.1, 0.098, 0.095], roughness: 0.85, kind: 'roadpatch' },
  manhole: { set: null, tile: 1, color: [0.07, 0.065, 0.06], roughness: 0.45, metalness: 0.55, kind: 'manhole' },
  clearglass: { set: null, tile: 1, color: [0.02, 0.022, 0.024], roughness: 0.04, kind: 'clear' },
  kiosk: { set: null, tile: 1, color: [0.1, 0.18, 0.11], roughness: 0.7 }, // flat newsstand green (the peeling-paint set read as camouflage at 10 m)
  papers: { set: null, tile: 1, png: 'textures/exteriors/signs/papers.png', roughness: 0.85, standLamp: true },
  hydrant: { set: 'textures/exteriors/iron_black', tile: 0.6, tint: [1.4, 1.4, 1.35], roughMul: 0.8, metalness: 0.2 },
  mailbox: { set: 'textures/materials/cast_iron_painted', tile: 0.8, tint: [0.1, 0.17, 0.36], roughMul: 0.9, enamel: true },
  wire: { set: 'textures/exteriors/iron_black', tile: 0.5, tint: [1.1, 1.1, 1.1], roughMul: 0.7, metalness: 0.6, doubleSide: true },
  walkgrime: { set: null, tile: 1, color: [0.03, 0.028, 0.026], kind: 'walkgrime' },
  vault: { set: 'textures/exteriors/iron_black', tile: 0.5, tint: [1.3, 1.25, 1.2], roughMul: 0.7, metalness: 0.5, kind: 'gate' },
  signs: { set: null, tile: 1, png: 'textures/exteriors/signs/signs2.png', roughness: 0.6 },
  clockhand: { set: null, tile: 1, color: [0.03, 0.03, 0.032], roughness: 0.45, kind: 'clockhand' }, // a tower clock's hands, turned in the vertex shader by the game's clock
  farwall: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.88, kind: 'farwall' }, // a whole front from past ~250 m: walls with their windows drawn (far.ts)
  ghostad: { set: null, tile: 1, png: 'textures/exteriors/signs/wallads.png', roughness: 0.9, kind: 'lettering' },
  /** shadow proxy: never drawn in colour; casts in the shadow cascades in place of the detailed hero meshes */
  shadow: { set: null, tile: 1, color: [0, 0, 0] },
  relief: { set: null, tile: 1, color: [0, 0, 0] }, // casters only (facade.ts shadowProxy): the wall planes round the openings, for the shadow in a window's reveal
  shadowiron: { set: null, tile: 1, color: [0, 0, 0] }, // casters only: fire escapes as a few slats and rails, for fronts farther off
  spikes: { set: null, tile: 1, color: [0.22, 0.22, 0.21], roughness: 0.35, metalness: 0.8, kind: 'spikes', doubleSide: true },
  paint: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.74, metalness: 0.1, kind: 'paint' }, // painted cast iron and sheet steel: colour × grime in the vertex colour, chips to rust and primer
  upperletters: { set: null, tile: 1, png: 'textures/exteriors/signs/upperletters.png', roughness: 0.3, metalness: 0.75, kind: 'lettering' }, // loft gold leaf, inside the glass
  fascia: { set: null, tile: 1, png: 'textures/exteriors/signs/fascia.png', roughness: 0.55 }, // painted shop fascia boards
  neon: { set: null, tile: 1, png: 'textures/exteriors/signs/neon.png', kind: 'neon' }, // window neon: tube mask in alpha, colour in the vertex colour
  globe: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.15, kind: 'globe' }, // lamp globes (alarm box, subway): glass colour in the vertex colour, lit after dusk
  hoopcard: { set: null, tile: 1, color: [0.03, 0.03, 0.03], roughness: 0.6, kind: 'hoopcard', doubleSide: true }, // park hoop fence as an alpha card (Low, distance)
  winsigns: { set: null, tile: 1, png: 'textures/exteriors/signs/winsigns.png', roughness: 0.9, metalness: 0, kind: 'lettering' }, // hand-lettered cards taped inside shop glass
  storysign: { set: null, tile: 1, png: 'textures/exteriors/signs/story.png', roughness: 0.6, metalness: 0, kind: 'lettering' }, // the story's own signs, whole pictures (storySigns.ts); vertex red over 2: it lights up after dark
  bronze: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.34, metalness: 0.85 }, // polished bronze or steel at a door: the vertex color is the metal's own
  roofkit: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.85, standLamp: true }, // rooftop kit: plain vertex colour (one draw a chunk), seen from far
  rail: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.4, metalness: 0.9, kind: 'rail' }, // steel pipe handrail: polished on top by hands
  halo: { set: null, tile: 1, color: [1, 0.74, 0.45], kind: 'halo' }, // additive glow on the tile round a caged bulb
  subwaygraf: { set: null, tile: 1, png: 'textures/exteriors/signs/subwaygraf.png', roughness: 0.5, kind: 'decal' }, // tags, a torn poster, enamel signs on the stair tile
  nosing: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.28, metalness: 0.85, kind: 'nosing' }, // worn steel stair nosings: polished where walked, darker at the ends
  bag: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.3, kind: 'bag' }, // polyethylene refuse bags: glossy, crinkled
  pavespill: { set: null, tile: 1, color: [1, 0.7, 0.42], kind: 'pavespill' }, // shop-window light thrown on the pavement (additive, night)
  spill: { set: null, tile: 1, color: [1, 0.62, 0.3], kind: 'spill' }, // window-light spill on the brick round lit windows (additive)
  well: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.6, kind: 'well' }, // subway stair well: paint × grime, after-dusk glow from the caged bulbs (uv.x = distance)
  woodpaint: { set: null, tile: 1, color: [1, 1, 1], roughness: 0.55, kind: 'woodpaint' }, // painted oak slats (park bench): grain, worn to bare wood
  propsigns: { set: null, tile: 1, png: 'textures/exteriors/signs/propsigns.png', roughness: 0.45 },
  streak: { set: null, tile: 1, color: [0.03, 0.026, 0.022], kind: 'streak' },
};

/** keys no tier draws today: superseded by 'paint' or 'propsigns', and the shadow proxy (tests/drawnKeys.test.ts checks this list) */
const UNUSED: readonly MatKey[] = ['kiosk', 'hydrant', 'mailbox', 'walkgrime', 'shadow', 'relief', 'shadowiron'];
const NOT_AT: Record<0 | 1 | 2, readonly MatKey[]> = {
  0: ['spill'], 1: ['spikes', 'spill'],
  2: ['sash', 'bronze', 'marble', 'esbstone', 'polish', 'stained', 'storysign', 'roofkit', 'acunit', 'awning', 'gate', 'streak', 'lettering', 'roadgrime', 'vault', 'signs', 'spikes', 'upperletters', 'neon', 'winsigns', 'spill'],
};
/** The materials a tier really draws (heroes, street and park props, road dressing), for warming only those: Ultra 52,
 *  High and Medium 51, Low 35. Listed from the builders' output (2026-12-23); a new part must be checked against it. */
export function drawnKeys(lod: 0 | 1 | 2): MatKey[] {
  const no = new Set<MatKey>([...UNUSED, ...NOT_AT[lod]]);
  return (Object.keys(EXT_MATS) as MatKey[]).filter((k) => !no.has(k));
}
