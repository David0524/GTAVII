/**
 * Characters workstream public API (see docs/briefs/CHARACTERS_BRIEF.md, "Integration contract").
 *
 *   const factory = await createCharacterFactory({ quality: 'high' });
 *   const ch = factory.spawn(scene, { seed: 42, archetype: 'commuter' });
 *   // each frame: ch.object.position.copy(controllerFeet); ch.setLocomotion({...}); ch.update(dt);
 *   const crowd = factory.createCrowdRenderer(400); scene.add(crowd.object); crowd.setAgents(sim.peds);
 *
 * Extensions beyond the contract (all optional): factory.setGround(fn) for foot IK and footstep
 * surfaces, Character.setHandTarget(), Character.stop(), Character.jointWorld().
 */
import { ensureKits, loadGarment, setKitLoader } from './build/rbGarment';
import { ktx2Loader, loadTexture } from '../render/Textures';
import { pickTier } from '../render/textureTiers';
import { setStrandLod } from './build/assemble';
import { setCardHair } from './build/hair';
import { NUM_JOINTS } from './rig';
import { mhHairFor, mhHairWarmMesh } from './build/mhHair';
import { weaponMesh } from './build/weapons';
import { warmMeshes } from './render/warmMeshes';
import { setMhHairLoader, NPC_MH_HAIR } from './build/hairMap';
import { setShadowWarmHook, shadowWarm } from './render/shadowWarm';
import { CROWD_KITS } from './wardrobe/kits';
import * as THREE from 'three/webgpu';
import { smoothPixel } from './render/perObject';
import { hairSheet, loadHairAtlas, setHairAtlasBase, setHairHashed, setHairLow } from './hair';
import { BodyModel } from './body/BodyModel';
import { AnimLibrary } from './anim/AnimLibrary';
import { registerAuthored } from './anim/authored';
import { Character, type CharacterDesc, type GroundFn } from './Character';
import { HEROES } from './heroes';
import { CrowdRenderer, type AgentView } from './crowd/CrowdRenderer';
import { charUniforms, setFabricMaps, setSkinMaps, setHandMap, hairStrandsReady } from './render/materials';
import { ArchetypeRegistry, personSeed, type ArchetypeDef } from './archetypes';
import { castBuild, type CastEntry } from './cast';
import { cutFor, faceHairFor } from './face/cuts';
import { loadGroom, readyGroom, setGroomHalf } from './face/groom';
import { loadFaceShapes, readyShapes } from './face/FaceRig';
import { streetCut, type Appearance } from './body/appearance';
import { lowCut, SMOOTH_HEADS, YOUNG_HEADS } from './body/adult';
import { generateAppearance } from './body/appearance';
import { headLive, setHeadColour, HeadLibrary, SHELL_STYLES, fitTint, tintFor, type HeadAsset } from './heads/rocketbox';
export type { CastEntry } from './cast';
export { CAST_PROPS, PROP_DEFAULT_BONE, type CastPropId } from './props/castProps';
export type { ArchetypeDef } from './archetypes';

export type { CharacterDesc, GroundFn } from './Character';
export { Character } from './Character';
export type Quality = 'low' | 'medium' | 'high' | 'ultra';

export interface CharacterFactory {
  spawn(scene: THREE.Object3D, desc: CharacterDesc): Character;
  /** spawn(), with the build in stages, each its own main-thread task (cast loads, dialogue givers, late cast: perf's
   *  50 ms task target). The character joins `scene` only when complete. Rejects with an AbortError, the character
   *  disposed, if `signal` aborts mid-build (the requester went away). Sync spawn() stays for what must exist this frame. */
  spawnAsync(scene: THREE.Object3D, desc: CharacterDesc, o?: { signal?: AbortSignal }): Promise<Character>;
  createCrowdRenderer(maxInstances: number): { setAgents(list: readonly AgentView[]): void; object: THREE.Object3D; update?(dt: number, camera: THREE.Camera): void; dispose?(): void; /** template bake readiness (scene reveal): 'street' = every family drawable, 'pool' = all baked */ readiness(): ReturnType<CrowdRenderer['readiness']>; whenReady(level?: 'street' | 'pool'): Promise<void>; /** the crowd's people beyond the first few are fetched only once the player has taken over */ holdForPlay?(): void; beginPlay?(): void };
  setGround(fn: GroundFn | null): void;
  /** The engine's shadow-pass warm-up (queueShadowWarm): called on every new character and crowd template root before it is shown. */
  setShadowWarm(fn: ((root: THREE.Object3D) => void) | null): void;
  /** Narrative archetypes (content/npc_archetypes/*.json): palette, wardrobe and props drive generation. */
  registerArchetypes(defs: ArchetypeDef[]): void;
  /** Narrative cast sheets (content/cast/*.json); spawn them with { hero: 'char.x' }. */
  /** Narrative cast sheets. Resolves once their pool heads are loaded (spawning earlier works, with our generated head). */
  registerCast(entries: CastEntry[]): Promise<void>;
  /** Heat 0..1 (sweat, slumped idles) and wetness 0..1 (rain): set from time of day / weather. */
  setClimate(c: { heat?: number; wetness?: number }): void;
  /**
   * Ambient acts (Microsoft Rocketbox mocap, MIT; 34 clips at 15 fps, ~1.1 MB gzipped), loaded on demand:
   * sitting at a chair/table, newspaper, payphone talk/listen, drinking, umbrella, knock/try/listen at a
   * door, conversation gestures, shrug, laugh, drunk idles, waiting, yawn, documents, camera. Resolves
   * with the clip names (rb_*), usable with animator.setIdle / play once loaded. Safe to call repeatedly.
   */
  loadAmbientClips(): Promise<string[]>;
  readonly quality: Quality;
  readonly body: BodyModel;
  readonly anims: AnimLibrary;
  /**
   * Puts one triangle for each material and vertex layout people are drawn with (render/warmMeshes.ts) into `group` so the caller can
   * compile them (renderer.compileAsync) before they first appear. Resolves to a disposer.
   */
  warmup(group: THREE.Object3D): Promise<() => void>;
  /** Rocketbox head library (null on Low). */
  readonly heads: HeadLibrary | null;
  /**
   * Cine LOD: loads what `{ hero, cine: true }` spawns of these cast ids need for hero detail. Call it during the card before
   * a cutscene. On Low: the full body, their heads (1024 KTX2 maps, LOD1 where indexed), their kits at 1K KTX2, authored hair.
   * Other tiers build heroes at full detail already and resolve at once. A cine spawn before it resolves builds at the tier's
   * usual detail (warned).
   */
  preloadCine(castIds: readonly string[]): Promise<void>;
  /** After the cutscene: drops the Low cine pipeline (the full body model, about 10 MB of JS heap, and its head library).
   *  Characters still alive keep what they were built from; the next preloadCine loads it again. No-op on other tiers. */
  releaseCine(): void;
  /** Loads these leads' and cast members' heads (and the cast's authored hair). spawnAsync awaits it; call it before a
   *  synchronous spawn (cutscenes: ActorHost.preload), else the member is built with our generated head (warned). */
  ensureCastHeads(ids: readonly string[]): Promise<void>;
}

/**
 * Network only (no GPU, no decoding): fetches the files createCharacterFactory will need into the
 * HTTP cache, so the factory finds them warm. Safe to call at boot; failures are ignored.
 */
/** kits loaded but drawn by no character, kept for reuse before eviction (build/rbGarment.ts) */
const KIT_POOL: Partial<Record<Quality, number>> = { medium: 3, high: 4, ultra: 6 };

const GENHEAD = typeof location !== 'undefined' && location.search.includes('genhead');
/** ?lowheads: being measured (31 Dec) */ const LOW_HEADS = typeof location !== 'undefined' && location.search.includes('lowheads');
const LIVE_STRANGERS = !(typeof location !== 'undefined' && location.search.includes('nofaces'));
export async function prefetchCharacterAssets(quality: Quality, baseUrl?: string): Promise<void> {
  const base = (baseUrl ?? import.meta.env.BASE_URL) + 'characters/', tag = quality === 'low' ? 'lo' : 'hi';
  const get = (u: string) => fetch(u, { cache: 'force-cache' }).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  const files = [quality === 'low' ? 'body_low.bin' : 'body.bin', 'anims.bin', `fabric_a_${tag}.webp`, `fabric_b_${tag}.webp`, `skins_${tag}.webp`];
  const jobs: Promise<unknown>[] = files.map((f) => get(base + f));
  if (quality !== 'low') {
    // the new game's lead only (Teddy): the other leads load when built, and their 2048 WebP masters were fetched at boot
    // whether or not they appeared (lead_delphine_n in M1, 9.4 texture blocker). KTX2 tier files where shipped (the tier
    // this quality loads), else the WebP
    jobs.push(fetch(base + 'rb/index.json', { cache: 'force-cache' }).then((r) => r.json()).then((ix: { heads: { id: string; lead: string | null; tex?: string; noOpacity?: boolean; tiers?: string[] }[] }) =>
      Promise.all(ix.heads.filter((h) => h.id === 'lead_teddy').flatMap((h) => {
        const tex = h.tex ?? h.id, maps = h.noOpacity ? ['c', 'n'] : ['c', 'n', 'o'];
        return [get(base + 'rb/' + `${h.id}.bin`), ...maps.map((m) => h.tiers?.includes(m)
          ? fetch(base + `rb/${tex}_${m}.json`, { cache: 'force-cache' }).then((r) => r.json()).then((j: { tiers: number[] }) => { const t = pickTier(j.tiers, quality as never); return t ? get(base + `rb/${tex}_${m}.${t}.ktx2`) : null; }).catch(() => null)
          : get(base + `rb/${tex}_${m}.webp`))];
      })))
      .catch(() => undefined));
  }
  await Promise.all(jobs);
}

/** Nick wears the cast's common head type, which can speak (oversight on board F3, 24 Dec; ?oldnick: his photo head). Teddy too, with his new hair (oversight
 *  on boards F5 and F6; ?oldteddy: his photo head). */
const LQ = typeof location !== 'undefined' ? location.search : '';
const ICT_LEADS: Record<string, string> = { ...(LQ.includes('oldnick') ? {} : { nick: 'lead_nick_ict_a' }), ...(LQ.includes('oldteddy') ? {} : { teddy: 'lead_teddy_ict_a' }) };
export const leadHead = (lead: string) => ICT_LEADS[lead] ?? `lead_${lead}`;

/** opts.renderer (optional): enables KTX2 head textures (GPU-compressed; ~4-8x less VRAM). Without it heads use WebP. */
export async function createCharacterFactory(opts: { quality: Quality; baseUrl?: string; renderer?: THREE.Renderer; /** load every lead and cast head up front (test pages); the game loads them on demand (ensureCastHeads) */ eagerHeads?: boolean }): Promise<CharacterFactory> {
  const base = (opts.baseUrl ?? import.meta.env.BASE_URL) + 'characters/';
  // mobile Low loads a reduced body (≈1 MB: far LOD vertices only, 32 shape components)
  const bodyFile = opts.quality === 'low' ? 'body_low.bin' : 'body.bin';
  // strand hair (the leads, the cast in close-ups): Ultra only (oversight on board 132: measured on board 136; Medium/High keep
  // cards and the authored hairs, inside their heap budget). ?nostrands: off on Ultra too (A/B)
  // Low: no card hair, the shells alone (?lowcards keeps them)
  setCardHair(opts.quality !== 'low' || (typeof location !== 'undefined' && location.search.includes('lowcards')));
  if (opts.quality === 'low') streetCut.of = lowCut;
  setStrandLod(opts.quality === 'ultra' && !(typeof location !== 'undefined' && location.search.includes('nostrands')));
  // Low: no head of the open world grows hair, so nothing is fetched until a cutscene asks (preloadCine), and those start at a third of the cards
  setHairAtlasBase(base); const hairAtlas = () => loadHairAtlas(base).then(() => undefined, (e) => console.warn('characters: hair atlas', e));
  if (opts.quality !== 'low') void hairAtlas(); setHairHashed(opts.quality === 'ultra' || (typeof location !== 'undefined' && location.search.includes('hairhash'))); setHairLow(opts.quality === 'low');
  // every network chain starts at once (engine load-time profiling: the serial awaits each waited
  // behind a frame on slow devices): body + anims, fabric maps, skin strip, head library + lead heads
  const tag = opts.quality === 'low' ? 'lo' : 'hi', tl = new THREE.TextureLoader();
  const coreP = Promise.all([BodyModel.load(base + bodyFile), AnimLibrary.load(base + 'anims.bin')]);
  // fabric detail maps (≈70 KB Low / 270 KB High; relief stays flat if they fail)
  const fabricP = Promise.all([tl.loadAsync(`${base}fabric_a_${tag}.webp`), tl.loadAsync(`${base}fabric_b_${tag}.webp`)]).then(([a, b]) => { a.name = `characters:fabric_a_${tag}`; b.name = `characters:fabric_b_${tag}`; setFabricMaps(a, b); }).catch((e) => console.warn('characters: fabric maps', e));
  // MakeHuman CC0 skin detail strip (18 tiles High, 6 Low, stacked vertically)
  const skinsP = tl.loadAsync(`${base}skins_${tag}.webp`).then((t) => {
    t.name = `characters:skins_${tag}`;
    t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
    const layers = Math.round((t.image as { height: number }).height / (t.image as { width: number }).width);
    setSkinMaps(t, layers);
  }).catch((e) => console.warn('characters: skin maps', e));
  const handP = opts.quality === 'low' ? Promise.resolve() : tl.loadAsync(`${base}hand_skin.webp`).then((t) => { t.name = 'characters:hand skin'; t.colorSpace = THREE.NoColorSpace; t.flipY = true; t.generateMipmaps = true; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; setHandMap(t); }).catch((e) => console.warn('characters: hand skin', e));
  // Rocketbox / ICT heads (Medium and above): the leads' heads are preloaded; the near-ring pool
  // loads on demand. Low keeps our generated heads everywhere.
  // one KTX2 loader for heads and garments (needs the initialised renderer; none on Low)
  const ktx2P = (async () => {
    if (opts.quality === 'low' || !opts.renderer) return null;
    // the engine's one KTX2 loader (src/render/Textures.ts: one transcoder, workers shared by every stream)
    try { return await ktx2Loader(opts.renderer); } catch (e) { console.warn('characters: KTX2 unavailable, WebP textures', e); return null; }
  })();
  // High and Ultra: a cast head's maps stand at 1024; the colour of the one to three people of a film goes to 2048 while it plays (preloadCine,
  // releaseCine), fetched behind it: the scene never waits for it. 4 MB a head less on the GPU otherwise. ?bigheads: 2048 for all, always
  const ALL_BIG = typeof location !== 'undefined' && location.search.includes('bigheads'), HI = opts.quality === 'high' || opts.quality === 'ultra';
  const headsP = (async () => {
    const leadHeads = new Map<string, HeadAsset>();
    if (opts.quality === 'low') return { heads: null, leadHeads };
    const ktx2 = await ktx2P;
    // head maps by KTX2 quality tier where shipped (tools/characters/head-ktx2.ts), so they stay compressed on the GPU (?notiers: the WebP masters, A/B)
    const tiered = ktx2 && opts.renderer && !(typeof location !== 'undefined' && location.search.includes('notiers')) ? (b: string) => loadTexture(opts.renderer!, b, { quality: HI && !ALL_BIG && b.includes('/lead_') ? 'medium' : opts.quality }) : null;
    if (opts.eagerHeads) HeadLibrary.CAP = Infinity; // (test pages load the whole cast's heads at once: at the game's cap the first ones were evicted before they were built)
    const heads = await new HeadLibrary(base + 'rb/', ktx2, tiered).init();
    // the passers-by's cuts, on the common heads (heads/rocketbox.ts pick): the four that dress most of them come first, the rest when met
    const asked = new Set<string>(), ask = (cut: string) => { if (asked.has(cut)) return; asked.add(cut); Promise.all([loadGroom(base, cut), loadFaceShapes(base + 'rb/')]).catch((e) => { asked.delete(cut); console.warn('[characters] cut', cut, e); }); };
    heads.cutReady = (app) => { const c = cutFor('', app); if (!c) return false; if (readyGroom(c.cut) && readyShapes()) return true; ask(c.cut); return false; };
    for (const c of ['sidePart', 'bobShort', 'shag', 'setCurls']) ask(c);
    // an evicted head leaves the cast map too (the next ensureCastHeads loads it again): it kept every member's head met
    heads.onEvict = (a) => { for (const [id, e] of castHeads) if (e?.asset === a) { castHeads.delete(id); castLoads.delete(id); } };
    // the leads' heads load when a lead is built (ensureCastHeads): up front all three uploaded their maps whoever was in the
    // scene (lead_delphine_n in M1, 9.4 texture blocker). Test pages keep the old up-front load (eagerHeads)
    if (opts.eagerHeads) await Promise.all(['teddy', 'nick', 'delphine'].map(async (n) => { const e = heads.lead(leadHead(n)); if (e) leadHeads.set(n, await heads.load(e.id)); })).catch((e) => console.warn('characters: lead heads', e));
    return { heads, leadHeads };
  })();
  // modelled garment kits (Medium: the half-size textures; Low keeps our pieces). Nothing up front: the crowd's worker
  // fetches each kit's shape when the first person who wears it is built (build/kitShape.ts). The textured kits load on demand (build/rbGarment.ts
  // requestKit/ensureKits): when a lead or cast member is loaded (ensureCastHeads), before a spawnAsync build, or on a
  // build's first ask. All 14 were loaded and uploaded at init, ~95 MB of compressed maps on High (9.4 texture blocker).
  // Kits no character draws stay loaded up to a tier-sized pool, then are evicted (least recently released first).
  const garmentsP = opts.quality === 'low' ? Promise.resolve() : (async () => {
    // KTX2 (GPU-compressed: ~4-8x less VRAM) when the renderer supports it; else WebP
    const ixP = fetch(base + 'rbg/index.json').then((r) => r.json()).catch(() => ({ garments: [] })) as Promise<{ garments: { id: string; ktx2?: string[] }[] }>;
    setKitLoader(async (id) => {
      const [ix, ktx2] = await Promise.all([ixP, ktx2P]);
      return loadGarment(base + 'rbg/', id, { quality: opts.quality, renderer: ktx2 && opts.renderer ? opts.renderer : undefined, ktx2: ix.garments.find((g) => g.id === id)?.ktx2 });
    }, opts.eagerHeads ? Infinity : KIT_POOL[opts.quality] ?? 4); // (test pages: every kit stays)
    // test pages keep the old up-front load
    if (opts.eagerHeads) await ensureKits([...CROWD_KITS, ...Object.values(HEROES).flatMap((f) => Object.values(f().wardrobeSets ?? {}).map((set) => set(1).modelled?.id))]);
  })();
  // authored hairs (build/hairMap.ts): loaded on first need (a near NPC with that style), KTX2 when supported (2048 RGBA
  // WebP is ~21 MB of VRAM each; ETC1S ~2.7 MB)
  // (Low: no authored hair either: its cards cut hard there too; the loader stays unset, so none ever loads)
  if (opts.quality !== 'low' || (typeof location !== 'undefined' && location.search.includes('lowcards'))) setMhHairLoader(async (id) => { const k = await ktx2P; return loadGarment(base + 'rbh/', id, { quality: opts.quality, renderer: k && opts.renderer ? opts.renderer : undefined, ktx2: ['c'] }); });
  const [[body, anims], , , { heads, leadHeads }] = await Promise.all([coreP, fabricP, skinsP, headsP, garmentsP, hairStrandsReady(), handP]);
  registerAuthored(anims);
  const leadOf = (hero: string) => (/teddy/.test(hero) ? 'teddy' : /delphine/.test(hero) ? 'delphine' : /nick/.test(hero) ? 'nick' : '');
  let ground: GroundFn | null = null;
  const archetypes = new ArchetypeRegistry();
  let ambientP: Promise<string[]> | null = null;
  const loadAmbientClips = () => {
    ambientP ??= fetch(base + 'anims_ambient.bin').then((r) => { if (!r.ok) throw new Error(`characters: anims_ambient.bin ${r.status}`); return r.arrayBuffer(); })
      .then(async (buf) => { const before = new Set(anims.byName.keys()); await anims.addContainerAsync(buf); return [...anims.byName.keys()].filter((k) => !before.has(k)); });
    return ambientP;
  };
  anims.wantAmbient = () => { loadAmbientClips().catch((e) => console.warn(e)); };
  /** Low: heads for the three nearest people, maps at half size, a third of the hair (setHairLow), nothing fetched before somebody is near */
  const lowLibrary = async () => {
    setGroomHalf(typeof location !== 'undefined' && location.search.includes('halfgroom')); const lib = await new HeadLibrary(base + 'rb/', null, null, { half: true, cap: 5 }).init(), asked = new Set<string>();
    lib.grows = (app) => SHELL_STYLES.has(app.hair.style) || !!cutFor('', app); // (the photographed heads bring painted hair: a gray woman came near and turned brunette)
    lib.cutReady = (app) => { const c = cutFor('', app); if (!c) return false; if (readyGroom(c.cut) && readyShapes()) return true; if (!asked.has(c.cut)) { asked.add(c.cut); Promise.all([loadGroom(base, c.cut), loadFaceShapes(base + 'rb/')]).catch(() => { asked.delete(c.cut); }); } return false; };
    return lib;
  };
  const cast = new Map<string, CastEntry>();
  const castHeads = new Map<string, { asset: HeadAsset; tint: [number, number, number] } | null>(), castHeadIds = new Set<string>();
  const heroLod = opts.quality === 'low' ? 2 : 0, pedLod = opts.quality === 'low' ? 2 : 1;
  // ---- cine LOD (oversight, approved): a cutscene's cast in shot at hero detail on every tier. On Low that is a second hero
  // pipeline, loaded only when a cutscene asks (preloadCine): the full body (kits, authored hair, card hair and the ICT neck
  // stitch all key on its vertex ids; body_low renumbers them), heads with 1024 KTX2 maps, kits at 1K KTX2. ?nocine: off
  // the cine pipeline's maps on Low: the 512 tiers (9.4 Low texture gate, PERF on fe5e9c27: at 1024 the cutscene cast's
  // heads, kits and hair put Low ~10 MB over its budget). ?cinetex=medium: the 1024 tiers
  const CINE_TEX = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('cinetex') === 'medium' ? 'medium' : 'low') as 'low' | 'medium';
  const lowCine = opts.quality === 'low' && !(typeof location !== 'undefined' && location.search.includes('nocine'));
  const CINE_LOD = typeof location !== 'undefined' && /[?&]cinelod=\d/.test(location.search) ? +new URLSearchParams(location.search).get('cinelod')! : 1;
  type CineCore = { body: BodyModel; heads: HeadLibrary; ktx2: Awaited<typeof ktx2P>; rbg: { garments: { id: string; ktx2?: string[] }[] } };
  let cineCoreP: Promise<CineCore> | null = null, cineBody: BodyModel | null = null;
  const cineHeads = new Map<string, { asset: HeadAsset; tint?: [number, number, number]; ourHair: boolean } | null>(), cineReady = new Set<string>(), cineWarned = new Set<string>();
  const cineCore = () => (cineCoreP ??= (async () => {
    const ktx2 = opts.renderer ? await ktx2Loader(opts.renderer).catch((e) => { console.warn('characters: cine KTX2 unavailable', e); return null; }) : null;
    const [b, lib, rbg] = await Promise.all([BodyModel.load(base + 'body.bin'), new HeadLibrary(base + 'rb/', ktx2, ktx2 && opts.renderer ? (b: string) => loadTexture(opts.renderer!, b, { quality: CINE_TEX }) : null).init(), fetch(base + 'rbg/index.json').then((r) => r.json() as Promise<CineCore['rbg']>).catch(() => ({ garments: [] }) as CineCore['rbg'])]);
    cineBody = b;
    return { body: b, heads: lib, ktx2, rbg };
  })());
  const releaseCine = () => { void grade([]); void cineCoreP?.then((c) => c.heads.releaseAll()); cineCoreP = null; cineBody = null; cineHeads.clear(); cineReady.clear(); cineWarned.clear(); };
  const preloadCine = async (ids: readonly string[]) => {
    // other tiers: the members' own heads (loaded on demand since 9.4); Low: the cine pipeline below
    if (!lowCine) { await ensureCastHeads(ids); void grade(ids.slice(0, 3)); return; }
    if (ids.some((id) => hairSheet(id))) await hairAtlas();
    const coreP = cineCore(), { heads: lib, ktx2, rbg } = await coreP;
    const renderer = ktx2 && opts.renderer ? opts.renderer : undefined;
    const ownHair = new Set(lib.index.filter((h) => h.ownHair).map((h) => h.id));
    await Promise.all(ids.map(async (id) => {
      // (ready with a head that has been let go since is not ready: every later ask got the same dead one, and Teddy kept a stranger's through M9's scene)
      const had = cineHeads.get(id); if (cineReady.has(id) && !(had && !headLive(had.asset))) return;
      cineReady.delete(id); cineHeads.delete(id);
      const b = HEROES[id]?.() ?? (cast.has(id) ? castBuild(cast.get(id)!) : null);
      if (!b) { console.warn(`characters: preloadCine: unknown cast ${id}`); return; }
      const lead = leadOf(id);
      // the same head the tiers above give them: the lead's, their own baked identity, else a pool match
      const own = (lead ? lib.lead(leadHead(lead)) : lib.lead(`lead_cast_${id.replace(/^char\./, '')}`))?.id;
      const hid = own ?? lib.pick(b.appearance, ownHair) ?? lib.pick(b.appearance, ownHair, true);
      const asset = hid ? await lib.load(lib.lod1(hid)).catch((e) => { console.warn('characters: cine head', hid, e); return null; }) : null;
      const packed = !!(asset?.meta as { packed?: boolean } | undefined)?.packed;
      if (cineCoreP !== coreP || (asset && !headLive(asset))) return; // (the cutscene pipeline was let go while this loaded: its heads go with it)
      if (hid && !asset) return; // (not ready: the next preload, or headLater, tries again)
      cineHeads.set(id, !asset ? null : lead ? { asset, tint: tintFor(asset, b.appearance.skin.tone, 0.45, 2.6), ourHair: !lib.lead(leadHead(lead))?.ownHair }
        : { asset, tint: own ? tintFor(asset, b.appearance.skin.tone, 0.45, 2.6) : tintFor(asset, b.appearance.skin.tone), ourHair: !!own || (!packed && !asset.hair) });
      const jobs: Promise<unknown>[] = [];
      // their kit (the outfit they're spawned in) at 1K KTX2
      const kit = b.outfit.modelled?.id;
      if (kit) jobs.push(loadGarment(base + 'rbg/', kit, { quality: CINE_TEX, renderer, ktx2: rbg.garments.find((g) => g.id === kit)?.ktx2 }).catch((e) => console.warn('characters: cine kit', kit, e)));
      // their authored card hair, for their own baked head
      const mh = own && !lead ? mhHairFor(b.appearance.hair.style, b.appearance.sex < 0.5, !!b.outfit?.glasses) : null;
      if (mh) jobs.push(loadGarment(base + 'rbh/', mh, { quality: CINE_TEX, renderer, ktx2: ['c'] }).catch((e) => console.warn('characters: cine hair', mh, e)));
      await Promise.all(jobs);
      if (cineCoreP === coreP) cineReady.add(id);
    }));
  };
  // the build worker for spawnAsync (the crowd's buildWorker, its own instance): assembles cast bodies off the main thread
  let castWorker: Worker | null = null, castSeq = 0;
  const castWaiting = new Map<number, { res: (r: any) => void; rej: (e: Error) => void; started: () => void }>();
  /** a request the worker hasn't started in this long (queue + a dead worker) is given up too */
  const CAST_QUEUE_TIMEOUT = 60_000;
  /** ms before a cast assemble is given up to the main thread (?casttimeout=; SwiftShader High assembles in ~1-2 s) */
  const CAST_TIMEOUT = (() => { const v = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('casttimeout')) : NaN; return Number.isFinite(v) && v > 0 ? v : 8000; })();
  const remoteAssemble = typeof Worker === 'undefined' || (typeof location !== 'undefined' && location.search.includes('noasyncworker')) ? undefined : (req: object) => {
    if (!castWorker) {
      castWorker = new Worker(new URL('./crowd/buildWorker.ts', import.meta.url), { type: 'module' });
      castWorker.onmessage = (e) => {
        const m = e.data, w = castWaiting.get(m.id);
        if (m.type === 'started') w?.started();
        else if (m.type === 'assembled') { w?.res(m); castWaiting.delete(m.id); }
        else if (m.type === 'assembleFailed') { w?.rej(new Error(`worker: ${m.error}`)); castWaiting.delete(m.id); }
      };
      // a worker that dies (load error, uncaught throw) fails every waiting build, and the next spawn starts a new one
      castWorker.onerror = (e) => { console.warn('[characters] cast worker error', e.message); for (const w of castWaiting.values()) w.rej(new Error(`worker error: ${e.message}`)); castWaiting.clear(); castWorker?.terminate(); castWorker = null; };
      castWorker.postMessage({ type: 'init', url: base + bodyFile, strands: opts.quality === 'ultra' && !(typeof location !== 'undefined' && location.search.includes('nostrands')), cards: opts.quality !== 'low' || (typeof location !== 'undefined' && location.search.includes('lowcards')) });
    }
    const id = ++castSeq;
    return new Promise<any>((res, rej) => {
      // queued: a long guard (a worker that never starts it); started: CAST_TIMEOUT for the assembly itself
      let t = setTimeout(() => { if (castWaiting.delete(id)) rej(new Error(`not started in ${CAST_QUEUE_TIMEOUT} ms`)); }, CAST_QUEUE_TIMEOUT);
      castWaiting.set(id, {
        res: (r) => { clearTimeout(t); res(r); }, rej: (e) => { clearTimeout(t); rej(e); },
        started: () => { clearTimeout(t); t = setTimeout(() => { if (castWaiting.delete(id)) rej(new Error(`no reply ${CAST_TIMEOUT} ms after it started`)); }, CAST_TIMEOUT); },
      });
      castWorker!.postMessage({ type: 'assemble', id, ...req });
    });
  };
  /** cast id -> its picked head (registerCast), loaded on demand */
  /** a person's cut and what it is laid on (face/groom.ts), before the build reads them; near detail only */
  const loadCut = async (id: string, app: Appearance) => { if (opts.quality === 'low') return; const want = [hairSheet(id) ? undefined : cutFor(id, app)?.cut, ...(faceHairFor(id, app)?.grow ?? [])].filter((x): x is string => !!x); if (want.length) await Promise.all([...want.map((x) => loadGroom(base, x)), loadFaceShapes(base + 'rb/')]).catch((e) => console.warn('[characters] cut', id, e)); };
  const castPick = new Map<string, { id: string; own: boolean } | null>(), castLoads = new Map<string, Promise<void>>(), headWarned = new Set<string>();
  /** Loads the heads (and the cast's authored hair) of these leads and cast members, once each; spawnAsync awaits it, and
   *  sync spawns (cutscenes) should be preceded by it (ActorHost.preload) */
  /** Somebody without a written name (a scene's bystander, an enemy, a person placed for a picture) gets the head the street would give them: the crowd's own choice and tint,
   *  never one that could pass for under 25. Until 31 Dec only the crowd asked, and all of these wore our generated head, in close-up too. ?genhead */
  const strangerHead = async (desc: CharacterDesc): Promise<CharacterDesc> => {
    if (!heads || opts.quality === 'low' || desc.overrides?.rbHead !== undefined || GENHEAD) return desc;
    const app = generateAppearance(desc.archetype ? personSeed(desc.archetype, desc.seed) : desc.seed), cut = SHELL_STYLES.has(app.hair.style) ? null : cutFor('', app), not = new Set<string>([...YOUNG_HEADS, ...SMOOTH_HEADS]);
    try {
      if (cut) await Promise.all([loadGroom(base, cut.cut), loadFaceShapes(base + 'rb/')]);
      for (const wait of [0, 300, 1000, 3000, 8000]) { // (the file may fail to come: asked for again)
        if (wait) await new Promise((r) => setTimeout(r, wait));
        const id = heads.always(app, not); if (!id) continue;
        const head = await heads.load(id).catch(() => null); if (head) return { ...desc, overrides: { ...desc.overrides, rbHead: head, headTint: fitTint(head, app.skin.tone) } };
      }
    } catch (e) { console.warn('[characters] a stranger\'s head', e); }
    return desc;
  };
  const ensureCastHeads = (ids: readonly string[]): Promise<void> => Promise.all(ids.map((id) => {
    // their garment kit (default outfit; spawnAsync adds an act's set), alongside the head; asked each time (the pool may
    // have evicted it since)
    const kitP = garmentsP.then(() => ensureKits([kitOf(id)]));
    let p = castLoads.get(id);
    if (p) return Promise.all([p, kitP]);
    p = (async () => {
      const hs = (await headsP).heads; if (!hs) return;
      const lead = leadOf(id);
      if (lead && HEROES[id]) { if (hs.lead(leadHead(lead))?.source.startsWith('ICT')) await loadCut(id, HEROES[id]().appearance); if (!leadHeads.has(lead)) { const e = hs.lead(leadHead(lead)); if (e) leadHeads.set(lead, await hs.load(e.id)); } return; }
      const pk = castPick.get(id), e = cast.get(id); if (!pk || !e || castHeads.has(id)) return;
      const app = castBuild(e).appearance, asset = await hs.load(pk.id); // (a failed load is thrown, warned about and asked for again: below)
      castHeads.set(id, asset ? { asset, tint: pk.own ? tintFor(asset, app.skin.tone, 0.45, 2.6) : tintFor(asset, app.skin.tone) } : null);
      // their authored card hair (build/mhHair.ts), before the build reads it (builds are synchronous)
      if (pk.own) await loadCut(id, app);
      const hid0 = pk.own && !(cutFor(id, app) && readyGroom(cutFor(id, app)!.cut)) ? mhHairFor(app.hair.style, app.sex < 0.5, !!castBuild(e).outfit?.glasses) : null;
      const hid = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('mhhair')) || hid0; if (hid) await loadGarment(base + 'rbh/', hid, { quality: opts.quality, renderer: (await ktx2P) && opts.renderer ? opts.renderer : undefined, ktx2: ['c'] }).catch((err) => console.warn('characters: hair', hid, err));
    })().catch((err) => { console.warn('characters: head', id, err); castLoads.delete(id); });
    castLoads.set(id, p);
    return Promise.all([p, kitP]);
  })).then(() => undefined);
  /** these people's colour maps at full size, everybody else's back at the standing one; each changes when its file is here (setHeadColour) */
  const fine = new Set<HeadAsset>(); let grading: Promise<void> = Promise.resolve();
  const grade = (ids: readonly string[]): Promise<void> => (grading = grading.then(async () => {
    if (!HI || ALL_BIG || !opts.renderer || !(await ktx2P)) return; const lh = (await headsP).leadHeads;
    const want = new Set(ids.map((id) => lh.get(leadOf(id)) ?? castHeads.get(id)?.asset).filter((a): a is HeadAsset => !!a && a.id.startsWith('lead_')));
    for (const a of new Set([...want, ...fine])) { if (want.has(a) === fine.has(a)) continue;
      const t = await loadTexture(opts.renderer, `${base}rb/${a.id}_c`, { quality: want.has(a) ? opts.quality : 'medium' }).catch(() => null); if (!t) continue; if (!headLive(a)) { t.dispose(); fine.delete(a); continue; }
      t.wrapS = a.color.wrapS; t.wrapT = a.color.wrapT; t.anisotropy = a.color.anisotropy; setHeadColour(a, t); if (want.has(a)) fine.add(a); else fine.delete(a); }
  }).catch((e) => console.warn('characters: head size', e)));
  /** a lead's or cast member's kit in an outfit set (default: their own outfit) */
  const kitOf = (id: string, set?: string): string | null => {
    const b = HEROES[id]?.() ?? (cast.has(id) ? castBuild(cast.get(id)!) : undefined);
    if (!b) return null;
    const gen = set ? b.wardrobeSets?.[set] : undefined;
    return (gen ? gen(1) : b.outfit)?.modelled?.id ?? null;
  };
  /**
   * A lead or cast member who was built without his head (a cutscene spawned him before it had loaded, or a load failed) keeps our
   * generated one only until it arrives: asked for again after 0.5, 2, 5, 12 and 30 s (the mission chat's film of M3: Teddy with a
   * stranger's head for four shots). ?nolatehead: the old behaviour
   */
  const headLater = (ch: Character, id: string, cine: boolean) => {
    if (typeof location !== 'undefined' && location.search.includes('nolatehead')) return;
    void (async () => {
      for (const wait of [0, 500, 2000, 5000, 12000, 30000]) {
        if (wait) await new Promise((r) => setTimeout(r, wait));
        if (ch.isDisposed) return;
        await (cine ? preloadCine([id]) : ensureCastHeads([id])).catch(() => undefined);
        const c = cine ? cineHeads.get(id) : undefined, l = leadHeads.get(leadOf(id)), k = castHeads.get(id);
        const got = c ? { rbHead: c.asset, headTint: c.tint, ourHair: c.ourHair, body: cineBody ?? undefined, lod: CINE_LOD }
          : !cine && l ? { rbHead: l, ourHair: !heads?.lead(`lead_${leadOf(id)}`)?.ownHair }
          : !cine && k ? { rbHead: k.asset, headTint: k.tint, ourHair: k.asset.meta.lead?.startsWith('lead_cast_') || (!(k.asset.meta as { packed?: boolean }).packed && !k.asset.hair) } : null;
        if (got && ch.adoptHead(got)) { console.info(`characters: ${id} took his own head late (${wait} ms round)`); return; }
      }
      if (!ch.isDisposed) console.warn(`characters: ${id} never got his own head`);
    })();
  };
  const spawnImpl = (scene: THREE.Object3D, desc: CharacterDesc, defer: boolean): { ch: Character; finish: () => void; cine: boolean } => {
      const askedHead = desc.overrides?.rbHead, askedId = desc.hero, askedCine = lowCine && !!desc.cine;
      if (desc.hero && desc.overrides?.rbHead === undefined && heads && !castLoads.has(desc.hero) && (HEROES[desc.hero] || castPick.get(desc.hero)) && !headWarned.has(desc.hero)) {
        headWarned.add(desc.hero); void ensureCastHeads([desc.hero]);
        console.warn(`characters: ${desc.hero} built before its head loaded (ensureCastHeads first): our generated head this time`);
      }
      const hero = desc.hero ? HEROES[desc.hero] ?? (cast.has(desc.hero) ? () => castBuild(cast.get(desc.hero!)!) : undefined) : undefined;
      if (desc.hero && !hero) console.warn(`characters: unknown hero ${desc.hero}`);
      const build = hero?.();
      // leads wear their Rocketbox-based heads unless a scene opts out (overrides.rbHead === false)
      const lh = desc.hero ? leadHeads.get(leadOf(desc.hero)) : undefined;
      // the leads keep our strand-card hair (it follows their sheets) over the head
      if (lh && desc.overrides?.rbHead === undefined) desc = { ...desc, overrides: { ourHair: !heads?.lead(leadHead(leadOf(desc.hero!)))?.ownHair, headTint: tintFor(lh, build!.appearance.skin.tone, 0.45, 2.6), ...desc.overrides, rbHead: lh } };
      // supporting cast: their pool head (registerCast), unless the scene picked one
      const ch0 = desc.hero && !lh ? castHeads.get(desc.hero) : undefined;
      // the sheet's hair, not the pool head's painted hair: our strand cards over the face, as on the leads (ICT shells keep their own)
      if (ch0 && desc.overrides?.rbHead === undefined) desc = { ...desc, overrides: { rbHead: ch0.asset, headTint: ch0.tint, ourHair: ch0.asset.meta.lead?.startsWith('lead_cast_') || (!(ch0.asset.meta as { packed?: boolean }).packed && !ch0.asset.hair), ...desc.overrides } };
      // cine on Low: the preloaded head on the full body; everything else on Low keeps our pieces (a kit a cutscene loaded is
      // in the shared garment cache, and must not dress the open-world Low lead)
      const cine = lowCine && !!desc.cine && !!desc.hero && cineReady.has(desc.hero) && !!cineBody;
      if (lowCine && desc.cine && desc.hero && !cine && !cineWarned.has(desc.hero)) { cineWarned.add(desc.hero); console.warn(`characters: cine spawn of ${desc.hero} before preloadCine resolved: Low detail`); }
      const chc = cine ? cineHeads.get(desc.hero!) : undefined;
      if (chc && desc.overrides?.rbHead === undefined) desc = { ...desc, overrides: { rbHead: chc.asset, ...(chc.tint ? { headTint: chc.tint } : {}), ourHair: chc.ourHair, ...desc.overrides } };
      if (opts.quality === 'low' && !cine && desc.overrides?.rbGarment === undefined) desc = { ...desc, overrides: { ...desc.overrides, rbGarment: false } };
      if (desc.overrides?.rbHead === false) { const { rbHead: _x, ...rest } = desc.overrides; void _x; desc = { ...desc, overrides: rest }; }
      const forceLod = typeof location !== 'undefined' && /[?&]lod=\d/.test(location.search) ? +new URLSearchParams(location.search).get('lod')! : null; // test: ?lod=N for every spawn
      if (desc.archetype) { const ps = personSeed(desc.archetype, desc.seed); if (ps !== desc.seed) desc = { ...desc, seed: ps }; }
      const ch = new Character(cine ? cineBody! : body, anims, desc, { lod: forceLod ?? (cine ? CINE_LOD : hero ? heroLod : pedLod), build, heat: charUniforms.heat.value, outfitCtx: archetypes.outfitContext(desc.archetype), deferBuild: defer });
      const due = !!askedId && !!hero && askedHead === undefined && !ch.hasHead && (askedCine || (!!heads && (!!HEROES[askedId] || !!castPick.get(askedId))));
      return { ch, finish: () => {
      if (due) headLater(ch, askedId!, askedCine);
      if (build && desc.act) ch.setWardrobe(`act${desc.act}`);
        ch.setGround(ground);
    scene.add(ch.object); shadowWarm(ch.object);
      }, cine };
  };
  return {
    quality: opts.quality, body, anims, heads, preloadCine, releaseCine,
    spawn(scene, desc) {
      // a synchronous build is one task: recorded with the staged ones for load probes (__charBuilds)
      const t0 = performance.now(), r = spawnImpl(scene, desc, false); r.finish();
      const g = globalThis as { __charBuilds?: unknown[] }; (g.__charBuilds ??= []).push({ name: r.ch.object.name + ' (sync)', at: Math.round(performance.now()), stages: 1, maxMs: Math.round(performance.now() - t0), maxTag: 'spawn', totalMs: Math.round(performance.now() - t0) });
      // a stranger built at once (a film's bystander) stands unseen until the head from the street is on, some tenths of a second
      if (!desc.hero && heads && !GENHEAD && desc.overrides?.rbHead === undefined) { const o = r.ch.object; o.visible = false; void strangerHead(desc).then((d) => { if (r.ch.isDisposed) return; const v = d.overrides as { rbHead?: HeadAsset; headTint?: [number, number, number] } | undefined; if (v?.rbHead && r.ch.adoptHead({ rbHead: v.rbHead, headTint: v.headTint })) { if (LIVE_STRANGERS) r.ch.setFace({}); o.visible = true; } else console.error(`characters: ${desc.archetype ?? desc.seed} is left out: no head came`); /* (never with the old head: oversight, 31 Dec) */ }); }
      return r.ch;
    },
    async spawnAsync(scene, desc, o) {
      if (!desc.hero) { desc = await strangerHead(desc); if (heads && desc.overrides?.rbHead === undefined && !GENHEAD) throw new Error(`characters: ${desc.archetype ?? desc.seed} is left out: no head came`); }
      if (desc.hero) await Promise.all([ensureCastHeads([desc.hero]), desc.act ? garmentsP.then(() => ensureKits([kitOf(desc.hero!, `act${desc.act}`)])) : null]);
      // the build in stages, each its own task (Character.buildAsync); the character joins the scene only when complete
      const r = spawnImpl(scene, desc, true);
      // the kits this outfit draws (a combatant's uniform, a composed look's kit) before the build reads them
      const want = r.ch.wantedKits();
      if (want.length) { await ensureKits(want); r.ch.adoptKits(); if (o?.signal?.aborted) { r.ch.dispose(); throw new DOMException('characters: spawnAsync aborted', 'AbortError'); } }
      // a cine body on Low is the full model; the worker holds body_low: assemble it here
      if (!(await r.ch.buildAsync(o?.signal, r.cine ? undefined : remoteAssemble))) throw new DOMException('characters: spawnAsync aborted', 'AbortError');
      r.finish(); if (!desc.hero && desc.overrides?.rbHead && LIVE_STRANGERS) { r.ch.setFace({}); await loadFaceShapes(base + 'rb/').catch(() => undefined); } return r.ch;
    },
    createCrowdRenderer(max) { return new CrowdRenderer(body, anims, { max, quality: opts.quality, ground: () => ground, archetypes, bodyUrl: base + bodyFile, nearLod: LOW_HEADS && opts.quality === 'low' ? 1 : pedLod, heads, lateHeads: LOW_HEADS && opts.quality === 'low' ? lowLibrary : undefined, pictures: ktx2P, kits: opts.quality !== 'low' && !/[?&]kits=0/.test(globalThis.location?.search ?? ''), simYaw: true }); },
    registerArchetypes(defs) { archetypes.register(defs); },
    registerCast(entries) {
      for (const e of entries) cast.set(e.id, e);
      // supporting cast in close-ups: a matched pool head (its own painted hair and scalp cards) per cast member, picked
      // once and kept (the same face in every scene); our generated head only where the pool has no fair match.
      // Picked here, loaded when the member is built (ensureCastHeads): loading every cast head up front uploaded 34 heads'
      // maps for a scene with two of them (9.4 texture blocker). Test pages load them all (eagerHeads)
      if (!heads) return Promise.resolve();
      for (const e of entries) {
        if (castPick.has(e.id) || HEROES[e.id]) continue;
        // ?genhead: our generated head for every cast member (review boards: the ICT bake beside what it replaced)
        if (typeof location !== 'undefined' && location.search.includes('genhead')) { castPick.set(e.id, null); continue; }
        // heads with baked scalp hair (ICT shells) would override the sheet's hair (a tall Afro on Delroy's short crop): not for the cast
        const ownHair = heads.index.filter((h) => h.ownHair).map((h) => h.id);
        const app = castBuild(e).appearance;
        // a baked identity of their own first (tools/characters/ict_leads.json cast_*: synthesised ICT shape with MakeHuman
        // CC0 skin detail); else a pool face not yet given to another member, then any, then a looser match: our generated
        // heads read as masks in close-ups (board 80: dark-ringed eyes, ashen)
        const own = heads.lead(`lead_cast_${e.id.replace(/^char\./, '')}`)?.id;
        const id = own ?? heads.pick(app, new Set([...castHeadIds, ...ownHair])) ?? heads.pick(app, new Set(ownHair)) ?? heads.pick(app, new Set(ownHair), true);
        if (typeof location !== 'undefined' && location.search.includes('castdbg')) console.log('CHAR castHead', e.id, id, JSON.stringify({ sex: app.sex, age: app.age, tone: app.skin.tone, macro: app.body.macro }));
        castPick.set(e.id, id ? { id, own: !!own } : null);
        if (id) castHeadIds.add(id);
      }
      return opts.eagerHeads ? ensureCastHeads(entries.map((e) => e.id)) : Promise.resolve();
    },
    ensureCastHeads,
    setGround(fn) { ground = fn; },
    setShadowWarm(fn) { setShadowWarmHook(fn); },
    async warmup(group) {
      // one triangle for every material and layout people are drawn with (render/warmMeshes.ts), for the engine to compile off-scene. Nine whole
      // people stood here: 6 to 9 s of building for these few programs. The maps are 1x1 (the real ones: 23.9 MB uploaded, 9.4 blocker, PERF bd78e2ce)
      const PH = smoothPixel([128, 128, 128, 255], 'characters:warmup 1x1');
      const mine: THREE.Object3D[] = [...warmMeshes(PH, opts.quality === 'low'), weaponMesh('revolver')];
      // the authored hair (hairMH): it loads on demand, so no warm ped has it, and its program and shadow linked in play
      if (NPC_MH_HAIR) mine.push(mhHairWarmMesh(PH, NUM_JOINTS));
      group.add(...mine);
      return () => { for (const o of mine) { o.removeFromParent(); if (o.name.startsWith('character:warm')) (o as THREE.Mesh).geometry.dispose(); } };
    },
    loadAmbientClips,
    setClimate(c) { if (c.heat !== undefined) charUniforms.heat.value = c.heat; if (c.wetness !== undefined) charUniforms.wetness.value = c.wetness; },
  };
}
export { describeOutfit, type OutfitDescription } from './wardrobe/describe';
