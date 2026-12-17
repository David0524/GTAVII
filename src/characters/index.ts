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
import { loadGarment, loadGarmentData, readyGarment } from './build/rbGarment';
import { ktx2Loader } from '../render/Textures';
import { setStrandLod } from './build/assemble';
import { setCardHair } from './build/hair';
import { mhHairFor } from './build/mhHair';
import { setMhHairLoader } from './build/hairMap';
import { setShadowWarmHook, shadowWarm } from './render/shadowWarm';
import { CROWD_KITS } from './wardrobe/kits';
import * as THREE from 'three/webgpu';
import { BodyModel } from './body/BodyModel';
import { AnimLibrary } from './anim/AnimLibrary';
import { registerAuthored } from './anim/authored';
import { Character, yieldTask, type CharacterDesc, type GroundFn } from './Character';
import { HEROES } from './heroes';
import { CrowdRenderer, type AgentView } from './crowd/CrowdRenderer';
import { charUniforms, setFabricMaps, setSkinMaps, hairStrandsReady } from './render/materials';
import { ArchetypeRegistry, type ArchetypeDef } from './archetypes';
import { castBuild, type CastEntry } from './cast';
import { HeadLibrary, tintFor, type HeadAsset } from './heads/rocketbox';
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
  createCrowdRenderer(maxInstances: number): { setAgents(list: readonly AgentView[]): void; object: THREE.Object3D; update?(dt: number, camera: THREE.Camera): void; dispose?(): void; /** template bake readiness (scene reveal): 'street' = every family drawable, 'pool' = all baked */ readiness(): ReturnType<CrowdRenderer['readiness']>; whenReady(level?: 'street' | 'pool'): Promise<void> };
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
   * Builds one of each material variant (generated pedestrian, Rocketbox lead with strand hair, ICT
   * lead, a Rocketbox and an ICT pool head, a weapon and a hand prop) into `group` so the caller can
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
}

/**
 * Network only (no GPU, no decoding): fetches the files createCharacterFactory will need into the
 * HTTP cache, so the factory finds them warm. Safe to call at boot; failures are ignored.
 */
export async function prefetchCharacterAssets(quality: Quality, baseUrl?: string): Promise<void> {
  const base = (baseUrl ?? import.meta.env.BASE_URL) + 'characters/', tag = quality === 'low' ? 'lo' : 'hi';
  const get = (u: string) => fetch(u, { cache: 'force-cache' }).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  const files = [quality === 'low' ? 'body_low.bin' : 'body.bin', 'anims.bin', `fabric_a_${tag}.webp`, `fabric_b_${tag}.webp`, `skins_${tag}.webp`];
  const jobs: Promise<unknown>[] = files.map((f) => get(base + f));
  if (quality !== 'low') {
    jobs.push(fetch(base + 'rb/index.json', { cache: 'force-cache' }).then((r) => r.json()).then((ix: { heads: { id: string; lead: string | null; tex?: string; ownHair?: boolean; noOpacity?: boolean }[] }) =>
      // the card opacity map only where the head ships one (Nick's has no cards: it 404'd on every boot, engine report)
      Promise.all(ix.heads.filter((h) => h.lead && /^lead_(teddy|nick|delphine)$/.test(h.id)).flatMap((h) => [`${h.id}.bin`, ...(h.noOpacity ? ['c', 'n'] : ['c', 'n', 'o']).map((m) => `${h.tex ?? h.id}_${m}.webp`)].map((f) => get(base + 'rb/' + f))))).catch(() => null));
  }
  await Promise.all(jobs);
}

/** opts.renderer (optional): enables KTX2 head textures (GPU-compressed; ~4-8x less VRAM). Without it heads use WebP. */
export async function createCharacterFactory(opts: { quality: Quality; baseUrl?: string; renderer?: THREE.Renderer }): Promise<CharacterFactory> {
  const base = (opts.baseUrl ?? import.meta.env.BASE_URL) + 'characters/';
  // mobile Low loads a reduced body (≈1 MB: far LOD vertices only, 32 shape components)
  const bodyFile = opts.quality === 'low' ? 'body_low.bin' : 'body.bin';
  // strand hair (the leads, the cast in close-ups): Ultra only (oversight on board 132: measured on board 136; Medium/High keep
  // cards and the authored hairs, inside their heap budget). ?nostrands: off on Ultra too (A/B)
  // Low: no card hair, the shells alone (?lowcards keeps them)
  setCardHair(opts.quality !== 'low' || (typeof location !== 'undefined' && location.search.includes('lowcards')));
  setStrandLod(opts.quality === 'ultra' && !(typeof location !== 'undefined' && location.search.includes('nostrands')));
  // every network chain starts at once (engine load-time profiling: the serial awaits each waited
  // behind a frame on slow devices): body + anims, fabric maps, skin strip, head library + lead heads
  const tag = opts.quality === 'low' ? 'lo' : 'hi', tl = new THREE.TextureLoader();
  const coreP = Promise.all([BodyModel.load(base + bodyFile), AnimLibrary.load(base + 'anims.bin')]);
  // fabric detail maps (≈70 KB Low / 270 KB High; relief stays flat if they fail)
  const fabricP = Promise.all([tl.loadAsync(`${base}fabric_a_${tag}.webp`), tl.loadAsync(`${base}fabric_b_${tag}.webp`)]).then(([a, b]) => setFabricMaps(a, b)).catch((e) => console.warn('characters: fabric maps', e));
  // MakeHuman CC0 skin detail strip (18 tiles High, 6 Low, stacked vertically)
  const skinsP = tl.loadAsync(`${base}skins_${tag}.webp`).then((t) => {
    t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
    const layers = Math.round((t.image as { height: number }).height / (t.image as { width: number }).width);
    setSkinMaps(t, layers);
  }).catch((e) => console.warn('characters: skin maps', e));
  // Rocketbox / ICT heads (Medium and above): the leads' heads are preloaded; the near-ring pool
  // loads on demand. Low keeps our generated heads everywhere.
  // one KTX2 loader for heads and garments (needs the initialised renderer; none on Low)
  const ktx2P = (async () => {
    if (opts.quality === 'low' || !opts.renderer) return null;
    // the engine's one KTX2 loader (src/render/Textures.ts: one transcoder, workers shared by every stream)
    try { return await ktx2Loader(opts.renderer); } catch (e) { console.warn('characters: KTX2 unavailable, WebP textures', e); return null; }
  })();
  const headsP = (async () => {
    const leadHeads = new Map<string, HeadAsset>();
    if (opts.quality === 'low') return { heads: null, leadHeads };
    const ktx2 = await ktx2P;
    const heads = await new HeadLibrary(base + 'rb/', ktx2).init();
    await Promise.all(['teddy', 'nick', 'delphine'].map(async (n) => { const e = heads.lead(`lead_${n}`); if (e) leadHeads.set(n, await heads.load(e.id)); })).catch((e) => console.warn('characters: lead heads', e));
    return { heads, leadHeads };
  })();
  // the leads' modelled garment kits (every wardrobe set; Medium: the half-size textures). Low keeps our pieces.
  const garmentsP = opts.quality === 'low' ? Promise.resolve() : (async () => {
    const ids = new Set<string>();
    for (const f of Object.values(HEROES)) for (const set of Object.values(f().wardrobeSets ?? {})) { const m = set(1).modelled; if (m) ids.add(m.id); }
    // composed looks (gameplay's clothing) may put a lead in any kit
    for (const id of CROWD_KITS) ids.add(id);
    // KTX2 (GPU-compressed: ~4-8x less VRAM) when the renderer supports it; else WebP
    const ix = await fetch(base + 'rbg/index.json').then((r) => r.json()).catch(() => ({ garments: [] })) as { garments: { id: string; ktx2?: string[] }[] };
    const ktx2 = await ktx2P;
    // crowd templates: the kits' geometry only (vertex-coloured from each outfit)
    await Promise.all(CROWD_KITS.map((id) => loadGarmentData(base + 'rbg/', id).catch((e) => console.warn('characters: kit', id, e))));
    await Promise.all([...ids].map((id) => {
      const maps = ix.garments.find((g) => g.id === id)?.ktx2;
      return loadGarment(base + 'rbg/', id, { quality: opts.quality, renderer: ktx2 && opts.renderer ? opts.renderer : undefined, ktx2: maps }).catch((e) => console.warn('characters: garment', id, e));
    }));
  })();
  // authored hairs (build/hairMap.ts): loaded on first need (a near NPC with that style), KTX2 when supported (2048 RGBA
  // WebP is ~21 MB of VRAM each; ETC1S ~2.7 MB)
  // (Low: no authored hair either: its cards cut hard there too; the loader stays unset, so none ever loads)
  if (opts.quality !== 'low' || (typeof location !== 'undefined' && location.search.includes('lowcards'))) setMhHairLoader(async (id) => { const k = await ktx2P; return loadGarment(base + 'rbh/', id, { quality: opts.quality, renderer: k && opts.renderer ? opts.renderer : undefined, ktx2: ['c'] }); });
  const [[body, anims], , , { heads, leadHeads }] = await Promise.all([coreP, fabricP, skinsP, headsP, garmentsP, hairStrandsReady()]);
  registerAuthored(anims);
  const leadOf = (hero: string) => (/teddy/.test(hero) ? 'teddy' : /delphine/.test(hero) ? 'delphine' : /nick/.test(hero) ? 'nick' : '');
  let ground: GroundFn | null = null;
  const archetypes = new ArchetypeRegistry();
  let ambientP: Promise<string[]> | null = null;
  const cast = new Map<string, CastEntry>();
  const castHeads = new Map<string, { asset: HeadAsset; tint: [number, number, number] } | null>(), castHeadIds = new Set<string>();
  const heroLod = opts.quality === 'low' ? 2 : 0, pedLod = opts.quality === 'low' ? 2 : 1;
  // ---- cine LOD (oversight, approved): a cutscene's cast in shot at hero detail on every tier. On Low that is a second hero
  // pipeline, loaded only when a cutscene asks (preloadCine): the full body (kits, authored hair, card hair and the ICT neck
  // stitch all key on its vertex ids; body_low renumbers them), heads with 1024 KTX2 maps, kits at 1K KTX2. ?nocine: off
  const lowCine = opts.quality === 'low' && !(typeof location !== 'undefined' && location.search.includes('nocine'));
  const CINE_LOD = typeof location !== 'undefined' && /[?&]cinelod=\d/.test(location.search) ? +new URLSearchParams(location.search).get('cinelod')! : 1;
  type CineCore = { body: BodyModel; heads: HeadLibrary; ktx2: Awaited<typeof ktx2P>; rbg: { garments: { id: string; ktx2?: string[] }[] } };
  let cineCoreP: Promise<CineCore> | null = null, cineBody: BodyModel | null = null;
  const cineHeads = new Map<string, { asset: HeadAsset; tint?: [number, number, number]; ourHair: boolean } | null>(), cineReady = new Set<string>(), cineWarned = new Set<string>();
  const cineCore = () => (cineCoreP ??= (async () => {
    const ktx2 = opts.renderer ? await ktx2Loader(opts.renderer).catch((e) => { console.warn('characters: cine KTX2 unavailable', e); return null; }) : null;
    const [b, lib, rbg] = await Promise.all([BodyModel.load(base + 'body.bin'), new HeadLibrary(base + 'rb/', ktx2, 1024).init(), fetch(base + 'rbg/index.json').then((r) => r.json() as Promise<CineCore['rbg']>).catch(() => ({ garments: [] }) as CineCore['rbg'])]);
    cineBody = b;
    return { body: b, heads: lib, ktx2, rbg };
  })());
  const releaseCine = () => { cineCoreP = null; cineBody = null; cineHeads.clear(); cineReady.clear(); cineWarned.clear(); };
  const preloadCine = async (ids: readonly string[]) => {
    if (!lowCine) return;
    const { heads: lib, ktx2, rbg } = await cineCore();
    const renderer = ktx2 && opts.renderer ? opts.renderer : undefined;
    const ownHair = new Set(lib.index.filter((h) => h.ownHair).map((h) => h.id));
    await Promise.all(ids.map(async (id) => {
      if (cineReady.has(id)) return;
      const b = HEROES[id]?.() ?? (cast.has(id) ? castBuild(cast.get(id)!) : null);
      if (!b) { console.warn(`characters: preloadCine: unknown cast ${id}`); return; }
      const lead = leadOf(id);
      // the same head the tiers above give them: the lead's, their own baked identity, else a pool match
      const own = (lead ? lib.lead(`lead_${lead}`) : lib.lead(`lead_cast_${id.replace(/^char\./, '')}`))?.id;
      const hid = own ?? lib.pick(b.appearance, ownHair) ?? lib.pick(b.appearance, ownHair, true);
      const asset = hid ? await lib.load(lib.lod1(hid)).catch((e) => { console.warn('characters: cine head', hid, e); return null; }) : null;
      const packed = !!(asset?.meta as { packed?: boolean } | undefined)?.packed;
      cineHeads.set(id, !asset ? null : lead ? { asset, ourHair: !lib.lead(`lead_${lead}`)?.ownHair }
        : { asset, tint: own ? tintFor(asset, b.appearance.skin.tone, 0.6, 1.6) : tintFor(asset, b.appearance.skin.tone), ourHair: !!own || (!packed && !asset.hair) });
      const jobs: Promise<unknown>[] = [];
      // their kit (the outfit they're spawned in) at 1K KTX2
      const kit = b.outfit.modelled?.id;
      if (kit) jobs.push(loadGarment(base + 'rbg/', kit, { quality: 'medium', renderer, ktx2: rbg.garments.find((g) => g.id === kit)?.ktx2 }).catch((e) => console.warn('characters: cine kit', kit, e)));
      // their authored card hair, for their own baked head
      const mh = own && !lead ? mhHairFor(b.appearance.hair.style, b.appearance.sex < 0.5, !!b.outfit?.glasses) : null;
      if (mh) jobs.push(loadGarment(base + 'rbh/', mh, { quality: 'medium', renderer, ktx2: ['c'] }).catch((e) => console.warn('characters: cine hair', mh, e)));
      await Promise.all(jobs);
      cineReady.add(id);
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
      castWorker.postMessage({ type: 'init', url: base + bodyFile, strands: opts.quality === 'ultra' && !(typeof location !== 'undefined' && location.search.includes('nostrands')) });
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
  const spawnImpl = (scene: THREE.Object3D, desc: CharacterDesc, defer: boolean): { ch: Character; finish: () => void; cine: boolean } => {
      const hero = desc.hero ? HEROES[desc.hero] ?? (cast.has(desc.hero) ? () => castBuild(cast.get(desc.hero!)!) : undefined) : undefined;
      if (desc.hero && !hero) console.warn(`characters: unknown hero ${desc.hero}`);
      const build = hero?.();
      // leads wear their Rocketbox-based heads unless a scene opts out (overrides.rbHead === false)
      const lh = desc.hero ? leadHeads.get(leadOf(desc.hero)) : undefined;
      // the leads keep our strand-card hair (it follows their sheets) over the head
      if (lh && desc.overrides?.rbHead === undefined) desc = { ...desc, overrides: { ourHair: !heads?.lead(`lead_${leadOf(desc.hero!)}`)?.ownHair, ...desc.overrides, rbHead: lh } };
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
      const ch = new Character(cine ? cineBody! : body, anims, desc, { lod: forceLod ?? (cine ? CINE_LOD : hero ? heroLod : pedLod), build, heat: charUniforms.heat.value, outfitCtx: archetypes.outfitContext(desc.archetype), deferBuild: defer });
      return { ch, finish: () => {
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
      return r.ch;
    },
    async spawnAsync(scene, desc, o) {
      // the build in stages, each its own task (Character.buildAsync); the character joins the scene only when complete
      const r = spawnImpl(scene, desc, true);
      // a cine body on Low is the full model; the worker holds body_low: assemble it here
      if (!(await r.ch.buildAsync(o?.signal, r.cine ? undefined : remoteAssemble))) throw new DOMException('characters: spawnAsync aborted', 'AbortError');
      r.finish(); return r.ch;
    },
    createCrowdRenderer(max) { return new CrowdRenderer(body, anims, { max, quality: opts.quality, ground: () => ground, archetypes, bodyUrl: base + bodyFile, nearLod: pedLod, heads, kits: opts.quality !== 'low' && !/[?&]kits=0/.test(globalThis.location?.search ?? ''), simYaw: true }); },
    registerArchetypes(defs) { archetypes.register(defs); },
    registerCast(entries) {
      for (const e of entries) cast.set(e.id, e);
      // supporting cast in close-ups: a matched pool head (its own painted hair and scalp cards) per cast member, picked
      // once and kept (the same face in every scene); our generated head only where the pool has no fair match
      if (!heads) return Promise.resolve();
      return Promise.all(entries.map(async (e) => {
        if (castHeads.has(e.id) || HEROES[e.id]) return;
        // ?genhead: our generated head for every cast member (review boards: the ICT bake beside what it replaced)
        if (typeof location !== 'undefined' && location.search.includes('genhead')) { castHeads.set(e.id, null); return; }
        // heads with baked scalp hair (ICT shells) would override the sheet's hair (a tall Afro on Delroy's short crop): not for the cast
        const ownHair = heads.index.filter((h) => h.ownHair).map((h) => h.id);
        const app = castBuild(e).appearance;
        // a face of its own if the pool has one; else share a pool face (cast members rarely share a frame), then a looser
        // match: our generated heads read as masks in close-ups (board 80: dark-ringed eyes, ashen)
        // a baked identity of their own first (tools/characters/ict_leads.json cast_*: synthesised ICT shape with MakeHuman
        // CC0 skin detail; the pool had no fair match for them and our generated head read as a doll)
        const own = heads.lead(`lead_cast_${e.id.replace(/^char\./, '')}`)?.id;
        const id = own ?? heads.pick(app, new Set([...castHeadIds, ...ownHair])) ?? heads.pick(app, new Set(ownHair)) ?? heads.pick(app, new Set(ownHair), true);
        if (typeof location !== 'undefined' && location.search.includes('castdbg')) console.log('CHAR castHead', e.id, id, JSON.stringify({ sex: app.sex, age: app.age, tone: app.skin.tone, macro: app.body.macro }));
        if (!id) { castHeads.set(e.id, null); return; }
        castHeadIds.add(id);
        const asset = await heads.load(id).catch(() => null);
        castHeads.set(e.id, asset ? { asset, tint: own ? tintFor(asset, app.skin.tone, 0.6, 1.6) : tintFor(asset, app.skin.tone) } : null);
        // their authored card hair (build/mhHair.ts), loaded before the first spawn (builds are synchronous)
        const hid0 = own ? mhHairFor(app.hair.style, app.sex < 0.5, !!castBuild(e).outfit?.glasses) : null;
        const hid = (typeof location !== 'undefined' && new URLSearchParams(location.search).get('mhhair')) || (own ? hid0 : null); if (hid) await loadGarment(base + 'rbh/', hid, { quality: opts.quality, renderer: (await ktx2P) && opts.renderer ? opts.renderer : undefined, ktx2: ['c'] }).catch((err) => console.warn('characters: hair', hid, err));
      })).then(() => undefined);
    },
    setGround(fn) { ground = fn; },
    setShadowWarm(fn) { setShadowWarmHook(fn); },
    async warmup(group) {
      // one of each material variant a session will meet, for the engine to compile off-scene
      const made: Character[] = [];
      // one spawn per task (each 120-600 ms on SwiftShader): back to back they made 1.2-1.9 s tasks under the castReady card
      const add = async (d: CharacterDesc) => { await yieldTask(); const c = (this as CharacterFactory).spawn(group, d); made.push(c); return c; };
      await add({ seed: 11 }); await add({ seed: 12, hero: 'char.teddy_arce' }); await add({ seed: 13, hero: 'char.delphine_moore' });
      if (heads) {
        for (const e of [heads.pool.find((h) => !h.id.startsWith('ict_')), heads.pool.find((h) => h.id.startsWith('ict_'))]) {
          if (!e) continue;
          try { const a = await heads.load(e.id); await add({ seed: 14, overrides: { rbHead: a, headTint: [1, 1, 1] } }); } catch (err) { console.warn('characters: warmup head', err); }
        }
      }
      const armed = await add({ seed: 15 }); armed.setWeapon('revolver'); armed.holdProp('cards');
      // and what perf's trace still linked at first sight: a combatant (the beat cop's uniform and hair), a cast member on a
      // modelled suit kit (otto_krause's mh_teddy_suit, and its card material), an interior occupant at LOD 0
      await add({ seed: 16, archetype: 'npc.beat_cop' });
      const suit = readyGarment('mh_teddy_suit'); if (suit) await add({ seed: 17, overrides: { rbGarment: suit } });
      await add({ seed: 18, archetype: 'npc.occupant.staff_nurse' });
      made.forEach((c, i) => { c.object.position.set(i * 0.01, 0, 0); c.update(1 / 60); });
      return () => { for (const c of made) c.dispose(); };
    },
    loadAmbientClips() {
      ambientP ??= fetch(base + 'anims_ambient.bin').then((r) => { if (!r.ok) throw new Error(`characters: anims_ambient.bin ${r.status}`); return r.arrayBuffer(); })
        .then(async (buf) => { const before = new Set(anims.byName.keys()); await anims.addContainerAsync(buf); return [...anims.byName.keys()].filter((k) => !before.has(k)); });
      return ambientP;
    },
    setClimate(c) { if (c.heat !== undefined) charUniforms.heat.value = c.heat; if (c.wetness !== undefined) charUniforms.wetness.value = c.wetness; },
  };
}
export { describeOutfit, type OutfitDescription } from './wardrobe/describe';
