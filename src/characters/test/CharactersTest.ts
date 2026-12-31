/**
 * ?characters=1 test scenes (deterministic: ?t= simulates that many seconds at 60 Hz before the
 * capture; without it the scene runs live).
 *   scene=lineup  page=0|1   20 seeded pedestrians (10 per page) on a turntable (?yaw=deg)
 *   scene=leads   act=1..3   the three leads
 *   scene=course  shot=walkrun|curb|stairs|slope|turn|hail|ledge   locomotion course with foot IK
 *   scene=slide              foot-sliding measurement at three crowd speeds (report only)
 *   scene=crowd   n=400 quality=high|low                           crowd stress test + timings
 *   scene=move  the movement course (MOVEMENT.md): stand-in controller, traversals, steps
 *   zoom=1, lod=n, seed=n, dbg=n|nobump
 */
import * as THREE from 'three/webgpu';
import { NPC_MH_HAIR, MH_HAIR_IDS, loadMhHair } from '../build/hairMap';
import { normalGeometry, attribute, vec3, vec2, float, texture, uv } from 'three/tsl';
import { createRenderer } from '../../engine/renderer';
/** the test page's renderer (scene=warmup's compile and shadow pass) */
let testRenderer: any = null;
import { applyCover } from '../gameplayHooks';
import { createCharacterFactory, type CharacterFactory, type Character, type CastEntry } from '../index';
import { characterMaterial, surfaceNodes, skinMaps } from '../render/materials';
import { propFor, type AgentView } from '../crowd/CrowdRenderer';
import { hash2 } from '../util/rng';
import { generateAppearance } from '../body/appearance';
import { tintFor } from '../heads/rocketbox';
import type { WeaponKind } from '../build/weapons';

const qp = new URLSearchParams(location.search);
const num = (k: string, d: number) => (qp.has(k) ? +qp.get(k)! : d);
// ?t= captures are meant to repeat exactly: seed Math.random (animator idle phases etc.)
if (qp.has('t')) { let s = 0x9e3779b9 ^ num('rseed', 1); Math.random = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

const weaponTest = new Map<Character, { at?: [number, number, number]; crouch?: boolean; fire?: boolean }>();

export async function runCharactersTest() {
  const scene = qp.get('scene') ?? 'lineup';
  // ?progsize: every shader source the page compiles, in order (the program-size scene reads them per mesh)
  const shaderLog: { type: number; len: number }[] = [];
  if (qp.has('progsize') && typeof WebGL2RenderingContext !== 'undefined') {
    const P = WebGL2RenderingContext.prototype, ss = P.shaderSource, gp = P.getShaderParameter;
    P.shaderSource = function (sh, src) { const frag = (gp.call(this, sh, this.SHADER_TYPE) as number) === this.FRAGMENT_SHADER; shaderLog.push({ type: frag ? 1 : 0, len: src.length }); if (frag) ((globalThis as { __frags?: string[] }).__frags ??= []).push(src); return ss.call(this, sh, src); };
  }
  const { renderer, backend } = await createRenderer(document.getElementById('app')!, 1);
  testRenderer = renderer;
  const world = new THREE.Scene(); (window as unknown as { __charScene?: THREE.Scene }).__charScene = world;
  world.background = new THREE.Color(0x2a2522);
  world.fog = new THREE.Fog(0x2a2522, 60, 260);
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 400);
  // late-afternoon light: warm key, cool sky fill, back rim
  // &atmo=day|night|lamp: the engine's own atmosphere (sun, sky hemisphere, time of day; shadows on) instead of the studio
  // set, so seams and skin are judged under in-game light (oversight on board 109); lamp: night plus a warm interior bulb
  if (qp.has('atmo') && scene !== 'street') {
    const { Atmosphere } = await import('../../world/Atmosphere');
    const { setTime } = await import('../../world/Clock');
    const mode = qp.get('atmo');
    setTime(mode === 'day' ? '13:30' : '22:30');
    const atmo = new Atmosphere(world); atmo.envEnabled = false;
    try { atmo.enableShadows(renderer as unknown as THREE.WebGPURenderer, 2048); } catch { /* WebGL fallback: no shadows */ }
    atmo.update();
    if (mode === 'lamp') { const bulb = new THREE.PointLight(0xffc488, 6, 6, 2); bulb.position.set(0.9, 2.0, 1.2); bulb.castShadow = true; bulb.shadow.bias = -0.002; bulb.shadow.normalBias = 0.02; bulb.shadow.mapSize.set(1024, 1024); world.add(bulb); }
  } else
  if (scene !== 'street') { // the street scene uses the engine's atmosphere
  if (qp.has('facelight')) {
    // a cutscene close-up in a dim room (UI's faceLight.ts): a warm key 40 degrees to the side, a neutral fill by the lens
    world.add(new THREE.HemisphereLight(0xb8c4d8, 0x3a3026, 0.6));
    for (const [az, el, c, k] of [[40, 25, 0xffe2c0, 1.7], [-12, 8, 0xfff6ec, 0.5], [165, 30, 0xc8d8ff, 0.8]] as const) { const l = new THREE.DirectionalLight(c, k), a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; l.position.set(Math.sin(a) * Math.cos(e) * 5, 1.6 + Math.sin(e) * 5, Math.cos(a) * Math.cos(e) * 5); l.target.position.set(0, 1.6, 0); world.add(l, l.target); }
  } else if (qp.has('backlit')) {
    // backlit check (ears, nostrils, the rim of a cheek: where skin transmission and SSS show): a strong warm key from
    // behind and to the side, a weak cool fill from the front
    world.add(new THREE.HemisphereLight(0xb0bcd0, 0x30281f, 0.45));
    const key = new THREE.DirectionalLight(0xffdcb0, 4.0); key.position.set(-3, 2.2, -6); world.add(key);
    const fill = new THREE.DirectionalLight(0xc8d4ff, 0.35); fill.position.set(3, 2, 6); world.add(fill);
  } else {
  world.add(new THREE.HemisphereLight(0xc8d2e6, 0x4a3c30, 1.25));
  const sun = new THREE.DirectionalLight(0xffe8cc, 2.6); sun.position.set(4, 7, 6); world.add(sun);
  const rim = new THREE.DirectionalLight(0xc0d0ff, 1.0); rim.position.set(-5, 3, -6); world.add(rim);
  }
  }
  const quality = (qp.get('quality') ?? 'high') as 'low' | 'high';
  const tF = performance.now();
  if (qp.has('oldbump')) (globalThis as { __oldBump?: boolean }).__oldBump = true;
  if (qp.has('nolayer')) (globalThis as { __noLayer?: boolean }).__noLayer = true;
  // the test scenes spawn leads and cast synchronously: their heads load up front here (?lazyheads: the game's on-demand path)
  const factory = await createCharacterFactory({ quality, renderer: qp.has('noktx') ? undefined : renderer, eagerHeads: !qp.has('lazyheads') });
  const factoryMs = performance.now() - tF;
  if (qp.get('dbg') === 'n') { const mm = characterMaterial(); mm.colorNode = normalGeometry.mul(0.5).add(0.5); mm.normalNode = null; }
  if (qp.get('dbg') === 'skin2') { const mm = characterMaterial(); const u = attribute('uv1', 'vec3'); mm.colorNode = texture(skinMaps.strip, vec2(u.x, float(1).sub(u.y).add(5).div(18))).rgb.sub(0.5).mul(6).add(0.5); mm.normalNode = null; }
  if (qp.get('dbg') === 'skin3') { const mm = characterMaterial(); mm.colorNode = texture(skinMaps.strip, uv()).rgb; mm.normalNode = null; }
  if (qp.get('dbg') === 'uv1') { const mm = characterMaterial(); mm.colorNode = attribute('uv1', 'vec3').mul(vec3(1, 1, 1 / 18)); mm.normalNode = null; }
  if (qp.get('dbg') === 'skin') { const mm = characterMaterial(); mm.colorNode = surfaceNodes().skinDet; mm.normalNode = null; }
  if (qp.get('dbg') === 'm0') { const mm = characterMaterial(); mm.colorNode = surfaceNodes().m0.xyz; mm.normalNode = null; }
  if (qp.get('dbg') === 'col') { const mm = characterMaterial(); mm.colorNode = surfaceNodes().color; mm.normalNode = null; (mm as any).lightsNode = null; mm.emissiveNode = surfaceNodes().color; }
  if (qp.get('dbg') === 'fabric') { const mm = characterMaterial(); mm.colorNode = surfaceNodes().detail; mm.normalNode = null; }
  if (qp.get('dbg') === 'nobump') characterMaterial().normalNode = null;
  // dbg=slot: skin grey, top red, bottom blue, outer green, shoes yellow, accessories magenta (which piece is showing where)
  if (qp.get('dbg') === 'slot') { const mm = characterMaterial(); const sl = attribute('slot', 'float'); mm.colorNode = sl.lessThan(0.5).select(vec3(0.5), sl.lessThan(1.5).select(vec3(0.9, 0.1, 0.1), sl.lessThan(2.5).select(vec3(0.1, 0.2, 0.9), sl.lessThan(3.5).select(vec3(0.1, 0.8, 0.1), sl.lessThan(4.5).select(vec3(0.9, 0.9, 0.1), vec3(0.9, 0.1, 0.9)))))); mm.normalNode = null; }
  factory.setClimate({ heat: 0.7, wetness: num('wet', 0) });
  const report: any = { backend, scene, factoryMs: +factoryMs.toFixed(0), note: 'Headless timings are SwiftShader software rendering (no GPU): CPU-side numbers are meaningful, frame times are not.' };
  let tick: (dt: number) => void = () => {};
  if (scene === 'lineup' || scene === 'seeds' || scene === 'leads' || scene === 'shoes' || scene === 'hair' || scene === 'rocketbox' || scene === 'vendors' || scene === 'weapons' || scene === 'garments' || scene === 'cast' || scene === 'occupants' || scene === 'warmup') tick = await lineup(world, camera, factory, scene, report);
  else if (scene === 'course' || scene === 'slide') tick = course(world, camera, factory, report, scene === 'slide');
  else if (scene === 'crowd') tick = crowd(world, camera, factory, report);
  else if (scene === 'skirts') tick = await skirts(world, camera);
  else if (scene === 'tackle') tick = await tackle(world, camera, factory);
  else if (scene === 'progsize') {
    // ?scene=progsize&progsize=1&ids=char.x,...: per mesh, the programs its first compile adds (fragment / vertex chars) and
    // its material type: the heavy links engine's stats name (garment kits, duty belt, skin SSS). A program shared with an
    // earlier mesh adds nothing. &arch=npc.beat_cop,... adds archetype peds; &seeds=11,12 generated ones
    const castAll = [...(await import('./fixtures/cast_principals.json')).default, ...(await import('./fixtures/cast_secondary.json')).default] as CastEntry[];
    await factory.registerCast(castAll);
    const descs: { seed: number; hero?: string; archetype?: string }[] = [
      ...(qp.get('arch') ?? 'npc.beat_cop').split(',').filter(Boolean).map((a, i) => ({ seed: 11475 + i, archetype: a })),
      ...(qp.get('seeds') ?? '11').split(',').filter(Boolean).map((x) => ({ seed: +x })),
      ...(qp.get('ids') ?? 'char.teddy_arce,char.delphine_moore,char.carl_mayhew').split(',').filter(Boolean).map((h) => ({ seed: 1, hero: h })),
    ];
    camera.position.set(0, 1.5, 4); camera.lookAt(0, 1.2, 0);
    // &lights=N: N extra point lights (the game's street lamps): programs grow per light where lighting code is inlined
    for (let i = 0; i < num('lights', 0); i++) { const l = new THREE.PointLight(0xffc488, 2, 12, 2); l.position.set(i - 2, 3, 2); world.add(l); }
    const rows: Record<string, unknown>[] = [];
    for (const d of descs) {
      const ch = factory.spawn(world, d);
      const meshes: THREE.Mesh[] = []; ch.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
      for (const m of meshes) {
        const n0 = shaderLog.length;
        await (renderer as unknown as { compileAsync(o: THREE.Object3D, c: THREE.Camera, s?: THREE.Scene): Promise<void> }).compileAsync(m, camera, world).catch(() => undefined);
        const add = shaderLog.slice(n0), mat = m.material as THREE.Material;
        rows.push({ who: (d.hero ?? d.archetype ?? `ped ${d.seed}`), mesh: m.name || '(body)', mat: mat.type, matName: mat.name, progs: add.filter((x) => x.type === 1).length, fragK: +(add.filter((x) => x.type === 1).reduce((a, x) => a + x.len, 0) / 1000).toFixed(1), vertK: +(add.filter((x) => x.type === 0).reduce((a, x) => a + x.len, 0) / 1000).toFixed(1) });
      }
      if (!qp.has('show')) ch.object.visible = false; // &show: leave them drawn (a check of what was compiled)
    }
    // baselines: three's own materials on a sphere, in the same scene (what our graphs add is the difference)
    for (const [name, M] of [['MeshStandardNodeMaterial', THREE.MeshStandardNodeMaterial], ['MeshPhysicalNodeMaterial', THREE.MeshPhysicalNodeMaterial], ['MeshSSSNodeMaterial', THREE.MeshSSSNodeMaterial]] as const) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.1), new (M as unknown as new () => THREE.Material)()); world.add(m);
      const n0 = shaderLog.length;
      await (renderer as unknown as { compileAsync(o: THREE.Object3D, c: THREE.Camera, s?: THREE.Scene): Promise<void> }).compileAsync(m, camera, world).catch(() => undefined);
      const add = shaderLog.slice(n0); rows.push({ who: 'baseline', mesh: 'sphere', mat: name, progs: add.filter((x) => x.type === 1).length, fragK: +(add.filter((x) => x.type === 1).reduce((a2, x) => a2 + x.len, 0) / 1000).toFixed(1) });
      m.removeFromParent();
    }
    report.progsize = { rows, totalFrag: shaderLog.filter((x) => x.type === 1).length, totalFragK: +(shaderLog.filter((x) => x.type === 1).reduce((a, x) => a + x.len, 0) / 1000).toFixed(1) };
    console.log('CHAR progsize ' + JSON.stringify(report.progsize));
  }
  else if (scene === 'churn') {
    // ?scene=churn&n=8&k=12: spawn n peds (pool heads), draw, dispose, k times. The shared skin material's 'dispose' listeners
    // are one per live RenderObject drawn with it: they must return to the baseline after each release (?oldrelease: the leak)
    const n = +(qp.get('n') ?? 8), k = +(qp.get('k') ?? 12), mm = characterMaterial() as unknown as { _listeners?: Record<string, unknown[]> };
    const lis = () => mm._listeners?.dispose?.length ?? 0, heap = () => { (globalThis as { gc?: () => void }).gc?.(); const pm = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; return pm ? +(pm.usedJSHeapSize / 1048576).toFixed(1) : null; };
    camera.position.set(0, 1.6, 9); camera.lookAt(0, 1, 0);
    const pool = factory.heads?.pool ?? [], cycles: { live: number; after: number; heapMB: number | null }[] = [];
    for (let c = 0; c < k; c++) {
      const made = [];
      for (let i = 0; i < n; i++) {
        const e = pool[(c * n + i) % Math.max(1, pool.length)], asset = e ? await factory.heads!.load(e.id).catch(() => null) : null;
        const ch = factory.spawn(world, { seed: 100 + c * n + i, overrides: asset ? { rbHead: asset } : {} });
        ch.object.position.set((i - n / 2) * 0.9, 0, 0); made.push(ch);
      }
      renderer.render(world, camera); await new Promise((r) => requestAnimationFrame(r)); renderer.render(world, camera);
      const live = lis();
      for (const ch of made) ch.dispose();
      renderer.render(world, camera); await new Promise((r) => requestAnimationFrame(r));
      cycles.push({ live, after: lis(), heapMB: heap() });
    }
    report.churn = { n, k, old: qp.has('oldrelease'), headCache: (factory.heads as unknown as { cache: Map<string, unknown> } | null)?.cache.size, cycles };
    console.log('CHAR churn ' + JSON.stringify(report.churn));
  }
  else if (scene === 'turn') {
    // ?scene=turn&deg=180&rate=4&t=1.4: a lead standing, from t=1 s turned in place by deg at rate rad/s (sim's rate-limited
    // heading, sim 8a0cfffa: up to 7 rad/s). Shot at &t=: the turn stepper's feet (?oldturn: before it)
    const hero = qp.get('hero') ?? 'char.teddy_arce', deg = num('deg', 180), rate = num('rate', 4);
    const c = factory.spawn(world, { seed: 1, hero }); c.animator.setIdle('idle_relaxed');
    c.setGround(() => ({ y: 0 })); // (foot IK and its locks only run on ground, as in the game)
    const cam = qp.get('cam')?.split(',').map(Number) ?? [2.1, 1.0, 2.6];
    camera.position.set(cam[0], cam[1], cam[2]); camera.lookAt(0, 0.55, 0);
    let t = 0, heading = 0; const target = deg * Math.PI / 180;
    tick = (dt) => {
      t += dt;
      if (t > 1) { const rem = target - heading; heading += Math.sign(rem) * Math.min(Math.abs(rem), rate * dt); }
      c.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading, mode: 'walk' }); c.update(dt);
    };
  }
  else if (scene === 'castchurn') {
    // ?scene=castchurn&lazyheads&headcache=4&n=3&k=8: cast members through the game path (ensureCastHeads + spawnAsync), n per
    // cycle, disposed after a draw, k cycles over the cast. Reports what the head library and factory still hold and the
    // renderer's live textures per cycle: evicted heads must be released (perf soak: 70 MB of heads held at 30 min)
    const headStats = (await import('../heads/rocketbox') as { headStats?: { retired: number; disposed: number; held: () => number } }).headStats ?? { retired: -1, disposed: -1, held: () => -1 }; // (-1: a build without them, A/B)
    const all = [...(await import('./fixtures/cast_principals.json')).default, ...(await import('./fixtures/cast_secondary.json')).default, ...((d: unknown) => (Array.isArray(d) ? d : (d as { characters: unknown[] }).characters))((await import('./fixtures/cast_side.json')).default)] as CastEntry[];
    await factory.registerCast(all);
    const n = +(qp.get('n') ?? 3), k = +(qp.get('k') ?? 8), ids = all.map((e) => e.id).filter((id) => factory.heads?.lead(`lead_cast_${id.replace(/^char\./, '')}`));
    camera.position.set(0, 1.6, 6); camera.lookAt(0, 1, 0);
    const tex = () => (renderer as unknown as { info: { memory: { textures: number } } }).info.memory.textures;
    const cycles: unknown[] = [];
    for (let c = 0; c < k; c++) {
      const pick = ids.slice((c * n) % ids.length, (c * n) % ids.length + n);
      await factory.ensureCastHeads(pick);
      const made = [];
      for (const [i, id] of pick.entries()) { const ch = await factory.spawnAsync(world, { seed: 1, hero: id }); ch.object.position.set((i - n / 2) * 0.9, 0, 0); made.push(ch); }
      renderer.render(world, camera); await new Promise((r) => requestAnimationFrame(r));
      const live = tex();
      for (const ch of made) ch.dispose();
      cycles.push({ ids: pick.map((x) => x.replace('char.', '')), texLive: live, cache: (factory.heads as unknown as { cache: Map<string, unknown> } | null)?.cache.size, retired: headStats.retired, disposed: headStats.disposed, held: headStats.held() });
    }
    // past the grace period: every retired head no character holds has had its maps disposed
    await new Promise((r) => setTimeout(r, 16000)); renderer.render(world, camera);
    report.castchurn = { n, k, cap: (factory.heads?.constructor as { CAP?: number } | undefined)?.CAP, cycles, end: { texLive: tex(), retired: headStats.retired, disposed: headStats.disposed, held: headStats.held() } };
    console.log('CHAR castchurn ' + JSON.stringify(report.castchurn));
  }
  else if (scene === 'ride') {
    // mounted officer on a stand-in horse (vehicles' Horse has the real one: h.anchors() gives these same points). The saddle
    // trots (2.4 Hz, 3.5 cm) and pitches a little; &gait=walk slows it (1.6 Hz, 1.5 cm)
    const horse = new THREE.Group(); world.add(horse);
    const coat = new THREE.MeshStandardNodeMaterial({ color: 0x4a2e1c, roughness: 0.6 });
    const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 1.0, 6, 16), coat); barrel.rotation.x = Math.PI / 2; barrel.scale.set(1, 1, 1.18); barrel.position.set(0, 1.24, 0); horse.add(barrel);
    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.6, 4, 12), coat); neck.position.set(0, 1.55, 0.78); neck.rotation.x = -0.75; horse.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.5), coat); head.position.set(0, 1.78, 1.12); head.rotation.x = 0.5; horse.add(head);
    for (const [x, z] of [[-0.18, 0.55], [0.18, 0.55], [-0.18, -0.55], [0.18, -0.55]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.0, 8), coat); l.position.set(x, 0.55, z); horse.add(l); }
    const saddleM = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.5), new THREE.MeshStandardNodeMaterial({ color: 0x2a1a10, roughness: 0.5 })); horse.add(saddleM);
    const walk = qp.get('gait') === 'walk', fq = walk ? 1.6 : 2.4, amp = walk ? 0.015 : 0.035;
    let t = 0;
    const anchors = () => {
      const y = 1.53 + amp * Math.sin(t * fq * Math.PI * 2), pitch = (walk ? 0.01 : 0.025) * Math.sin(t * fq * Math.PI * 2 + 1);
      const saddle = new THREE.Matrix4().makeRotationX(pitch).setPosition(0, y, -0.05);
      saddleM.position.set(0, y - 0.02, -0.05); saddleM.rotation.x = pitch;
      return { saddle, stirrupL: new THREE.Vector3(0.33, y - 0.78, -0.02), stirrupR: new THREE.Vector3(-0.33, y - 0.78, -0.02), bitL: new THREE.Vector3(0.06, 1.7, 1.3), bitR: new THREE.Vector3(-0.06, 1.7, 1.3) };
    };
    const rider = factory.spawn(world, { seed: 7, archetype: 'npc.beat_cop' });
    rider.setRide(anchors);
    camera.position.set(qp.has('front') ? 0.4 : 3.4, 1.9, qp.has('front') ? 3.6 : 1.8); camera.lookAt(0, 1.4, 0.1);
    tick = (dt) => { t += dt; rider.update(dt); };
    report.ride = { gait: walk ? 'walk' : 'trot' };
  }
  else if (scene === 'street') tick = await (await import('./StreetTest')).street(world, camera, factory, report, qp);
  else if (scene === 'move') tick = (await import('./MoveCourse')).moveCourse(world, camera, factory, report, qp);
  else if (scene === 'ict') tick = await (await import('./IctTest')).ictScene(world, camera, report, qp);
  // ?sss=1: render through a post pipeline with the separable skin SSS (sss=0: the same pipeline, SSS off, for A/B)
  let draw = () => renderer.render(world, camera);
  if (qp.has('sss')) {
    const { skinSSS, sssUniforms } = await import('../render/skinSSS');
    const { skinPost, skinMRT } = await import('../render/skinLighting');
    skinMRT.enabled = true;
    const { pass, mrt, output, vec4: v4, renderOutput } = await import('three/tsl');
    const post = new THREE.PostProcessing(renderer as unknown as THREE.WebGPURenderer);
    const sp = pass(world, camera, { samples: 4 }); sp.setMRT(mrt({ output, sss: v4(0) }));
    const on = qp.get('sss') !== '0';
    sssUniforms.strength.value = on ? 1 : 0; skinPost.value = on ? 1 : 0;
    if (qp.has('sssw')) sssUniforms.width.value = num('sssw', 1);
    const col = qp.get('sssdbg') ? sp.getTextureNode('sss') : skinSSS(sp.getTextureNode('output'), sp.getTextureNode('sss'), sp.getTextureNode('depth'), camera);
    post.outputNode = col; void renderOutput;
    draw = () => post.render();
  }
  const simT = qp.has('t') ? num('t', 0) : -1;
  const frameMs: number[] = [];
  if (simT >= 0) {
    const steps = Math.round(simT * 60);
    for (let i = 0; i < steps; i++) tick(1 / 60);
    if (report.waitFor) { await report.waitFor(tick); delete report.waitFor; }
    // &seamcheck=1: open neck edges visible from 8 cameras (test/seamCheck.ts; tests/neck-seam.test.ts)
    if (qp.has('seamcheck')) {
      const { seamCheck } = await import('./seamCheck');
      const { JOINT_INDEX } = await import('../rig');
      report.seam = lineupChars.map((c) => {
        const bones = (c as any).bones as THREE.Bone[], neck = new THREE.Vector3();
        c.object.updateMatrixWorld(true);
        const a = bones[(JOINT_INDEX as any).neck_01].getWorldPosition(new THREE.Vector3()), h = bones[(JOINT_INDEX as any).Head].getWorldPosition(new THREE.Vector3());
        neck.copy(a).lerp(h, 0.3);
        const r = seamCheck(c.object, (c as any).meshes, neck, c.object.visible ? camera.position.clone() : undefined);
        if (r.probes?.length) seamTone.push({ hero: c.desc.hero ?? '', p: r.probes });
        if (qp.get('seamcheck') === 'show' && r.probes?.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(r.probes.flatMap((q) => q.slice(18, 21)), 3)); const pts = new THREE.Points(g, new THREE.PointsNodeMaterial({ color: 0x00ff40, size: 6, sizeAttenuation: false, depthTest: false })); pts.renderOrder = 1000; c.object.parent!.add(pts); }
        delete r.probes;
        // &seamcheck=show: the visible open edges drawn in red over the frame
        if (qp.get('seamcheck') === 'show') for (const [L, col] of [[r.lines, 0xff0000], [r.linesBody, 0x2080ff]] as const) { if (!L?.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); const ls = new THREE.LineSegments(g, new THREE.LineBasicNodeMaterial({ color: col, depthTest: false })); ls.renderOrder = 999; c.object.parent!.add(ls); }
        delete r.lines; delete r.linesBody;
        return { hero: c.desc.hero, ...r };
      });
    }
    (globalThis as any).__charLab = { THREE, renderer, world, camera, draw: () => draw(), chars: lineupChars }; // tools/hair/lab.ts: more views of the same scene
    draw(); // warm-up (shader compile)
    for (let i = 0; i < 3; i++) { const t0 = performance.now(); tick(1 / 60); draw(); frameMs.push(performance.now() - t0); }
    report.renderMsSoftware = frameMs;
    // static capture: stop rendering so the headless screenshot isn't starved by software frames
    // ?readback=1: the frame as a PNG in the report, copied off the canvas in the same task as the draw (headless WebGPU
    // never presents the canvas to a page screenshot): report.readback = { coverage (share of non-background pixels), png }
    if (qp.has('readback')) {
      // rendered into a target (same scene and camera) and read back: a WebGPU canvas is cleared once presented
      const W = 400, H = Math.round(400 * innerHeight / innerWidth), rt = new THREE.RenderTarget(W, H);
      const r = renderer as unknown as THREE.WebGPURenderer;
      r.setRenderTarget(rt); r.render(world, camera); r.setRenderTarget(null);
      const px = await r.readRenderTargetPixelsAsync(rt, 0, 0, W, H) as Uint8Array;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const cx = cv.getContext('2d')!, im = cx.createImageData(W, H);
      // WebGPU rows run top-down, WebGL bottom-up
      for (let y = 0; y < H; y++) { const sy = backend === 'webgpu' ? y : H - 1 - y; im.data.set(px.subarray(sy * W * 4, sy * W * 4 + W * 4), y * W * 4); }
      cx.putImageData(im, 0, 0);
      const d = im.data, bg = [0x2a, 0x25, 0x22]; let hit = 0;
      for (let k = 0; k < W * H; k++) if (Math.abs(d[k * 4] - bg[0]) + Math.abs(d[k * 4 + 1] - bg[1]) + Math.abs(d[k * 4 + 2] - bg[2]) > 24) hit++;
      report.readback = { coverage: +(hit / (W * H)).toFixed(4), png: cv.toDataURL('image/png') };
    }
    // &seamcheck=..&tone: the colour across the head's bottom edge where the camera sees it (CIE76 ΔE of 3×3 px means 6 mm
    // above vs below), against a control pair on the head's own skin 12/24 mm up: a tone break fails even with no open
    // edge (oversight: Albertine's throat line). Rendered to a 600 px wide target (same scene and camera).
    if (qp.has('tone') && seamTone.length) {
      const W = 600, H = Math.round(600 * innerHeight / innerWidth), rt = new THREE.RenderTarget(W, H);
      const r = renderer as unknown as THREE.WebGPURenderer;
      r.setRenderTarget(rt); r.render(world, camera); r.setRenderTarget(null);
      const px = await r.readRenderTargetPixelsAsync(rt, 0, 0, W, H) as Uint8Array;
      const at = (x: number, y: number, z: number) => {
        const v = new THREE.Vector3(x, y, z).project(camera); const sx = Math.round((v.x * 0.5 + 0.5) * W), sy0 = Math.round((v.y * 0.5 + 0.5) * H), sy = backend === 'webgpu' ? H - 1 - sy0 : sy0;
        let rr = 0, gg = 0, bb = 0, n = 0;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = sx + dx, Y = sy + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = (Y * W + X) * 4; rr += px[k]; gg += px[k + 1]; bb += px[k + 2]; n++; }
        return n ? [rr / n, gg / n, bb / n] : null;
      };
      const lab = (c: number[]) => { const l = c.map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); const X = (0.4124 * l[0] + 0.3576 * l[1] + 0.1805 * l[2]) / 0.9505, Y = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2], Z = (0.0193 * l[0] + 0.1192 * l[1] + 0.9505 * l[2]) / 1.089; const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]; };
      const dE = (a: number[] | null, b: number[] | null) => { if (!a || !b) return null; const A = lab(a), B = lab(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
      const med = (xs: number[]) => { const s2 = [...xs].sort((x, y) => x - y); return s2.length ? s2[Math.floor(s2.length / 2)] : 0; };
      const p90 = (xs: number[]) => { const s2 = [...xs].sort((x, y) => x - y); return s2.length ? s2[Math.floor(s2.length * 0.9)] : 0; };
      report.tone = seamTone.map(({ hero, p }) => {
        // per probe: the step across the seam beyond the larger of the two same-side steps (the skin's own gradient there)
        const seam: number[] = [], excess: number[] = [];
        for (const q of p) {
          const s1 = dE(at(q[0], q[1], q[2]), at(q[3], q[4], q[5])), h1 = dE(at(q[6], q[7], q[8]), at(q[9], q[10], q[11])), b1 = dE(at(q[12], q[13], q[14]), at(q[15], q[16], q[17]));
          if (s1 === null || h1 === null || b1 === null) continue;
          // a thin line on the seam (a crease, a lit lip): the seam point against the mean of its ±4 mm neighbours
          const a0 = at(q[0], q[1], q[2]), a1 = at(q[3], q[4], q[5]), mid = at(q[18], q[19], q[20]);
          const line = a0 && a1 && mid ? dE(mid, a0.map((x, k) => (x + a1[k]) / 2)) ?? 0 : 0;
          seam.push(s1); excess.push(Math.max(s1, line) - Math.max(h1, b1));
        }
        return { hero, n: seam.length, seamMed: +med(seam).toFixed(2), excessMed: +med(excess).toFixed(2), excessP90: +p90(excess).toFixed(2) };
      });
    }
    requestAnimationFrame(() => { draw(); (globalThis as { gc?: () => void }).gc?.(); const pm = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; if (pm) report.heapMB = +(pm.usedJSHeapSize / 1048576).toFixed(1); report.texRelease = { ...((globalThis as Record<string, unknown>).__charTexRelease as object ?? {}) }; (window as any).__CHAR = { ready: true, report }; });
  } else {
    const clock = new THREE.Timer();
    renderer.setAnimationLoop((t) => { clock.update(t); tick(Math.min(0.05, clock.getDelta())); draw(); });
    setTimeout(() => { (globalThis as { gc?: () => void }).gc?.(); const pm2 = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; if (pm2) report.heapMB = +(pm2.usedJSHeapSize / 1048576).toFixed(1); report.texRelease = { ...((globalThis as Record<string, unknown>).__charTexRelease as object ?? {}) }; (window as any).__CHAR = { ready: true, report }; }, 1500);
  }
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  document.getElementById('loading')?.remove();
}

function floor(world: THREE.Scene, size = 60, color = 0x4c4642) {
  const f = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardNodeMaterial({ color, roughness: 0.92 }));
  f.rotation.x = -Math.PI / 2; world.add(f);
}

// ------------------------------------------------------------------------------------------------
let lineupChars: Character[] = [];
const seamTone: { hero: string; p: number[][] }[] = [];
async function lineup(world: THREE.Scene, camera: THREE.PerspectiveCamera, factory: CharacterFactory, scene: string, report: any) {
  floor(world);
  if (qp.get('idle')?.startsWith('rb_') || qp.has('ambient')) report.ambient = await factory.loadAmbientClips();
  const chars: Character[] = lineupChars = [];
  const zoom = qp.get('zoom');
  if (scene === 'rocketbox') {
    // Faces A/B: each lead with its altered Rocketbox-based head beside the same lead with our
    // generated head; then (pool=1) generated pedestrians with their matched pool heads.
    const act = num('act', 1);
    if (!qp.has('pool')) for (const hero of ['char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas']) {
      // Delphine's candidate head isn't preloaded as a lead (no matching base); load it to compare
      // h_<lead>=<head id>: a candidate head for that lead (ICT boards for sign-off); our hair cards
      // unless the head grows its own
      const short = hero.split('.')[1].split('_')[0], hid = qp.get(`h_${short}`) ?? (short === 'delphine' ? qp.get('dhead') ?? 'lead_delphine' : null);
      const he = hid ? factory.heads?.index.find((h) => h.id === hid) : null;
      const cand = he && factory.heads ? { rbHead: await factory.heads.load(he.id), ourHair: !he.ownHair } : {};
      chars.push(factory.spawn(world, { seed: 1, hero, act, overrides: { hat: null, ...cand, ...(qp.has('rbhair') ? { ourHair: false } : {}), ...JSON.parse(qp.get('ov') ?? '{}') } }));
      chars.push(factory.spawn(world, { seed: 1, hero, act, overrides: { hat: null, rbHead: false } }));
    }
    if (qp.has('pool') && !qp.has('heads')) {
      chars.length = 0;
      const heads = factory.heads!;
      const used = new Set<string>();
      for (let i = 0, s = 0; chars.length < num('n', 8) && s < 400; s++) {
        const seed = hash2(4100, s), a = generateAppearance(seed);
        const id = heads.pick(a, used); if (!id) continue;
        used.add(id);
        const asset = await heads.load(id);
        chars.push(factory.spawn(world, { seed, overrides: { hat: null, rbHead: asset, headTint: tintFor(asset, a.skin.tone) } }));
        i++;
      }
    }
    if (qp.has('heads')) {
      // given pool heads (heads=ict: every ICT pool head), each on a generated pedestrian that fits
      // its tag (sex, age band, a hairstyle its scalp shells can show)
      for (const c of chars) c.object.removeFromParent();
      chars.length = 0;
      const heads = factory.heads!;
      const want = qp.get('heads') === 'ict' ? heads.pool.filter((h) => h.id.startsWith('ict_')).map((h) => h.id) : qp.get('heads')!.split(',');
      for (const [k, id] of want.entries()) {
        const e = heads.pool.find((h) => h.id === id); if (!e?.tag) continue;
        const others = new Set(heads.pool.map((h) => h.id).filter((x) => x !== id));
        let seed = 0, a = null as ReturnType<typeof generateAppearance> | null;
        for (let s = 0; s < 4000; s++) {
          const q = generateAppearance(hash2(7300 + k * 31, s)), cat = /afro/.test(q.hair.style) ? 'curly' : q.hair.style === 'bald' || q.hair.style === 'buzz' ? 'bald' : '';
          // (bald is rare in generation: any short-haired man of the band stands in, styled bald below)
          const catOk = cat === e.tag.hair || !id.startsWith('ict_') || (e.tag.hair === 'bald' && q.hair.style === 'short');
          if (!catOk) continue;
          // the same gate the crowd uses (sex, age, ancestry, tone after tint): only this head may pass
          const qq = e.tag.hair === 'bald' ? { ...q, hair: { ...q.hair, style: 'bald' as const } } : q;
          if (heads.pick(qq, others) === id) { seed = hash2(7300 + k * 31, s); a = q; break; }
        }
        // (no street person fits it exactly: anyone of its sex and age, so that the head itself can still be looked at)
        if (!a) { console.warn('no pedestrian for', id); for (let s = 0; s < 4000 && !a; s++) { const q = generateAppearance(hash2(7300 + k * 31, s)); if ((q.sex < 0.5) === (e.tag.sex < 0.5) && q.age >= e.tag.age[0] && q.age <= e.tag.age[1]) { seed = hash2(7300 + k * 31, s); a = q; } } }
        if (!a) continue;
        const asset = await heads.load(id);
        const hair = e.tag.hair === 'bald' && !/bald|buzz/.test(a.hair.style) ? { hair: { style: 'bald' } } : {};
        chars.push(factory.spawn(world, { seed, overrides: { hat: null, glasses: null, rbHead: asset, headTint: tintFor(asset, a.skin.tone), ...hair } }));
      }
    }

    report.heads = chars.map((c) => ({ hero: c.desc.hero, head: (c.desc.overrides?.rbHead as any)?.id ?? null, tris: c.stats.tris, draws: c.stats.draws, style: c.appearance.hair.style, meshes: (c as any).meshes?.map((m: any) => m.name || m.geometry?.index?.count / 3) }));
  } else if (scene === 'hair') {
    // every hair style on a head; women's and men's styles on matching seeds; hats off
    const styles = (qp.get('styles') ?? 'short,sidePart,slick,combOver,pompadour,feathered,shag,earLength,bob,flip,longStraight,ponytail,braid,updo,setCurls,afro,afroShort,curlyMid,cornrows,buzz').split(',');
    const W = ['bob', 'flip', 'longStraight', 'ponytail', 'braid', 'updo', 'setCurls', 'pageboy', 'pixie', 'centerPart', 'pressedCurl'];
    styles.forEach((style, i) => {
      const female = W.includes(style) || (style === 'shag' || style === 'feathered' || style === 'afro') && i % 2 === 1;
      const old = style === 'combOver' || style === 'setCurls' || style === 'pressedCurl';
      let seed = 900 + i * 53;
      for (let s = 0; s < 400; s++) { const a = generateAppearance(hash2(seed, s)); if ((a.sex < 0.5) === female && (old ? a.age > 50 : a.age < 45) && (style.startsWith('afro') || style === 'cornrows' || style === 'curlyMid' || style === 'pressedCurl' ? a.hair.texture > 0.7 : a.hair.texture < 0.5)) { seed = hash2(seed, s); break; } }
      const hair: Record<string, unknown> = { style };
      if (style === 'combOver') Object.assign(hair, { thinning: 0.8, recession: 0.7 });
      if (style !== 'combOver') Object.assign(hair, { thinning: 0, recession: female ? 0 : 0.2 });
      chars.push(factory.spawn(world, { seed, overrides: { hair, hat: null, glasses: null, facialHair: 'none' } }));
    });
  } else if (scene === 'shoes') {
    // every shoe type, on a seeded man/woman pair per type, bare legs for women so the heel pitch reads
    const kinds = (qp.get('kinds') ?? 'oxford,wingtip,loafer,sneaker,workBoot,boot,platform,pump,slipOn,sandal,clog').split(',');
    const W = ['pump', 'slipOn', 'sandal', 'clog'];
    kinds.forEach((kind, i) => {
      const shoes: Record<string, unknown> = { kind };
      if (kind === 'pump') Object.assign(shoes, { heel: 0.06, sole: 0.01 });
      if (kind === 'platform') Object.assign(shoes, { heel: 0.1, sole: 0.045, color2: '#c8b090', strap: true });
      if (kind === 'boot') Object.assign(shoes, { heel: 0.05, sole: 0.012, shaft: 1.18 });
      if (kind === 'workBoot') Object.assign(shoes, { heel: 0.025, sole: 0.02, shaft: 1.72, color: '#6a4a2a' });
      if (kind === 'sneaker') Object.assign(shoes, { color: '#2a3a6a', color2: '#d8d2c4', heel: 0.025, sole: 0.02 });
      if (kind === 'clog') Object.assign(shoes, { heel: 0.05, sole: 0.03 });
      if (kind === 'sandal') Object.assign(shoes, { heel: 0.03, sole: 0.012, color: '#8a5a34' });
      const female = W.includes(kind) || kind === 'boot' || kind === 'platform' && i % 2 === 0;
      // pick a seed of the right sex
      let seed = 500 + i * 37;
      for (let s = 0; s < 200; s++) { const a = generateAppearance(hash2(seed, s)); if ((a.sex < 0.5) === female && a.age < 55) { seed = hash2(seed, s); break; } }
      const ov: Record<string, unknown> = { shoes };
      if (female) Object.assign(ov, { bottom: { kind: 'skirt', length: 0, flare: 0.06 }, dress: false, outer: null, hosiery: 0 });
      else Object.assign(ov, { outer: null });
      chars.push(factory.spawn(world, { seed, overrides: ov }));
    });
  } else if (scene === 'seeds') {
    // plain generated pedestrians by seed (&s=299,366): the crowd's near-ring look for a given seed
    for (const sd of (qp.get('s') ?? '1').split(',').map(Number)) chars.push(factory.spawn(world, { seed: sd, ...(qp.get('arch') ? { archetype: qp.get('arch')! } : {}) })); // (&arch=npc.beat_cop: in that role)
  } else if (scene === 'cast') {
    // narrative's supporting cast (fixtures copied from content/cast), in the close-up set: pool heads + garment kits
    // (&ids=char.x,char.y picks; &plain=1: the old path, our generated head and pieces)
    const all = [...(await import('./fixtures/cast_principals.json')).default, ...(await import('./fixtures/cast_secondary.json')).default, ...((d: unknown) => (Array.isArray(d) ? d : (d as { characters: unknown[] }).characters))((await import('./fixtures/cast_side.json')).default)] as CastEntry[];
    await factory.registerCast(all);
    const ids = qp.get('ids')?.split(',') ?? ['char.carl_mayhew', 'char.odessa_pruitt', 'char.walter_hollis', 'char.vic_prentiss', 'char.delroy_tate', 'char.anna_moretti', 'char.bernard_ostrow', 'char.manny_soto', 'char.mi_sook_baek'];
    // &cine=1: cutscene detail (factory.preloadCine first)
    const cine = qp.has('cine');
    if (cine) { const t = performance.now(); await factory.preloadCine(ids); report.cinePreloadMs = Math.round(performance.now() - t); }
    // &async=1: factory.spawnAsync (staged build); the report lists each build stage's main-thread ms
    for (const id of ids) {
      const d = { seed: 1, hero: id, cine, overrides: { ...(qp.has('plain') ? { rbHead: false, rbGarment: false } : {}), ...JSON.parse(qp.get('ov') ?? '{}') } }; // &ov={"hat":{..}}: as the leads scene
      const c = qp.has('async') ? await factory.spawnAsync(world, d) : factory.spawn(world, d);
      chars.push(c);
      if (qp.has('async')) { (report.stages ??= {})[id] = (c.stats as { stagesMs?: number[] }).stagesMs; (report.stageTags ??= {})[id] = (c.stats as { stagesTag?: string[] }).stagesTag; }
    }
  } else if (scene === 'warmup') {
    // the factory's warm-up, as the engine runs it at title: report how long warmup(), and compileAsync take
    const g = new THREE.Group(); world.add(g);
    const t0 = performance.now(); const done = await factory.warmup(g); const t1 = performance.now();
    await testRenderer.compileAsync?.(world, camera); const t2 = performance.now();
    const t3 = performance.now(); // (shadow variants: the engine's warm pass draws with the real sun and cascades)
    let meshes = 0; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes++; });
    report.warmup = { spawnMs: Math.round(t1 - t0), compileMs: Math.round(t2 - t1), shadowMs: Math.round(t3 - t2), meshes };
    done();
  } else if (scene === 'occupants') {
    // interior occupants (sim occupancy roles, npc.occupant.<role>): one of each work role; &bed=1 adds a ward patient in bed
    // the authored hairs a near NPC takes (build/hairMap.ts): loaded before the spawns (the engine loads them on first need)
    if (NPC_MH_HAIR) await Promise.all(MH_HAIR_IDS.map((h) => loadMhHair(h)));
    const ids = qp.get('roles')?.split(',') ?? ['staff_nurse', 'staff_doctor', 'staff_orderly', 'staff_teller', 'staff_usher', 'staff_desk_clerk', 'staff_bellhop', 'staff_desk_sergeant', 'staff_guard', 'public_patient_bed'];
    ids.forEach((id, i) => {
      const c = factory.spawn(world, { seed: num('seed', 7) * 97 + i * 31, archetype: id === 'staff_desk_sergeant' ? 'npc.beat_cop' : `npc.occupant.${id}` });
      if (id === 'public_patient_bed') void c.animator.play('lie_bed', { loop: true, blendIn: 0.01 }).catch(() => {});
      chars.push(c);
    });
  } else if (scene === 'vendors') {
    // street vendors (sim archetypes): one of each, wardrobe presets from src/characters/wardrobe/outfit.ts
    const ids = ['cart_vendor', 'grocer', 'flower_seller', 'news_vendor', 'shoeshine', 'peddler', 'monte_dealer', 'monte_shill', 'monte_lookout'];
    // &anims=1: one work/customer clip per figure (posing check), looped; &t= picks the moment
    const clips = qp.get('clips')?.split(',') ?? ['vendor_serve', 'vendor_call', 'duck_cart', 'right_cart', 'shine_shoes', 'deal_cards', 'queue', 'watch', 'eat_walk'];
    ids.forEach((id, i) => {
      const c = factory.spawn(world, { seed: num('seed', 7) * 101 + i * 13, archetype: `npc.${id}` });
      if (id === 'monte_lookout') c.animator.setIdle('idle_pockets');
      if (qp.has('anims') && clips[i]) void c.animator.play(clips[i], { loop: true, blendIn: 0.01 }).catch(() => {});
      if (qp.has('anims') && clips[i]) c.holdProp(propFor(clips[i], qp.get('carry')));
      chars.push(c);
    });
    if (qp.has('anims')) report.vendorClips = clips;
  } else if (scene === 'weapons') {
    // firearms (weaponRig.ts): every weapon holstered, drawn, aimed (level, high, low), crouched,
    // in high cover and mid-recoil; &t= picks the moment (draws finish by 0.8 s; shots fire at 1.5 s)
    const S: { kind: WeaponKind; how: 'holster' | 'ready' | 'aim'; at?: [number, number, number]; crouch?: boolean; cover?: 'low' | 'high'; fire?: boolean; peek?: boolean; blind?: boolean }[] = [
      { kind: 'revolver', how: 'holster' }, { kind: 'revolver', how: 'ready' }, { kind: 'revolver', how: 'aim', at: [0, 1.5, 6] },
      { kind: 'pistol', how: 'aim', at: [1.5, 3.2, 5] }, { kind: 'snub', how: 'aim', at: [0, 0.3, 4], crouch: true },
      { kind: 'shotgun', how: 'holster' }, { kind: 'shotgun', how: 'ready' }, { kind: 'shotgun', how: 'aim', at: [0, 1.4, 8], fire: true },
      { kind: 'sawnoff', how: 'aim', at: [-1, 1.2, 5] }, { kind: 'pistol', how: 'aim', at: [2, 1.5, 6], cover: 'high' },
      { kind: 'smg', how: 'aim', at: [0, 1.4, 7] },
      // gameplay coverState: peek and blind fire, low and high (gameplayHooks.applyCover); w=11..14
      { kind: 'pistol', how: 'ready', cover: 'high', peek: true }, { kind: 'pistol', how: 'aim', at: [0, 1.4, 8], cover: 'high', blind: true },
      { kind: 'pistol', how: 'ready', cover: 'low', peek: true }, { kind: 'pistol', how: 'aim', at: [0, 1.4, 8], cover: 'low', blind: true },
    ];
    const only = qp.get('w')?.split(',').map(Number);
    S.forEach((w, i) => {
      if (only && !only.includes(i)) return;
      const c = factory.spawn(world, { seed: 1, hero: qp.get('hero') ?? 'char.teddy_arce' });
      c.setWeapon(w.kind);
      if (w.how !== 'holster') void c.draw();
      if (w.cover) applyCover(c, { height: w.cover, side: 'left', peek: w.peek, blind: w.blind });
      weaponTest.set(c, w);
      chars.push(c);
    });
  } else if (scene === 'garments') {
    // garment pipelines A/B: each lead in our procedural garments, then in a modelled garment base
    // (Rocketbox clothed body, restyled; g_<lead>=<id> picks another, gs=<json style>)
    const { loadGarment } = await import('../build/rbGarment');
    if (qp.has('creasedbg')) (globalThis as { __creaseDebug?: boolean }).__creaseDebug = true;
    const base = import.meta.env.BASE_URL + 'characters/rbg/';
    const sets: Record<string, [string, string]> = { 'char.teddy_arce': ['epilogue', 'teddy_suit'], 'char.delphine_moore': ['act2', 'delphine_coat'], 'char.nick_varelas': ['act2', 'nick_suit'] };
    const only = qp.get('leads')?.split(',');
    const style = JSON.parse(qp.get('gs') ?? '{"flare":0.03,"waist":1}');
    for (const [hero, [set, gid]] of Object.entries(sets)) {
      const short = hero.split('.')[1].split('_')[0];
      if (only && !only.includes(short)) continue;
      const a = factory.spawn(world, { seed: 1, hero, overrides: { hat: null, props: [], rbGarment: false } }); a.setWardrobe(set); a.animator.setIdle(qp.get('idle') ?? 'idle_relaxed');
      const ga = await loadGarment(base, qp.get(`g_${short}`) ?? gid);
      const b = factory.spawn(world, { seed: 1, hero, overrides: { hat: null, rbGarment: ga, garmentStyle: style, props: [] } }); b.setWardrobe(set); b.animator.setIdle(qp.get('idle') ?? 'idle_relaxed');
      const mid = qp.get(`m_${short}`) ?? `mh_${short}_${short === 'delphine' ? 'coat' : 'suit'}`;
      const gm = await loadGarment(base, mid);
      const c = factory.spawn(world, { seed: 1, hero, overrides: { hat: null, rbGarment: gm, garmentStyle: short === 'delphine' ? { ...style, legEase: 0.035 } : style, keepSlots: short === 'delphine' ? JSON.parse(qp.get('keep') ?? '[2]') : [], props: [] } }); c.setWardrobe(set); c.animator.setIdle(qp.get('idle') ?? 'idle_relaxed');
      const cols = (qp.get('cols') ?? 'p,r,m').split(',');
      for (const [k, ch] of [['p', a], ['r', b], ['m', c]] as const) if (cols.includes(k)) chars.push(ch); else ch.object.removeFromParent();
    }
    report.garments = chars.map((c) => {
      const ms = ((c as any).meshes as THREE.Mesh[]);
      const tex = new Set<THREE.Texture>();
      for (const m of ms) for (const mat of (Array.isArray(m.material) ? m.material : [m.material]) as any[]) for (const k of ['map', 'normalMap', 'roughnessMap']) if (mat[k]?.image) tex.add(mat[k]);
      const px = [...tex].reduce((a, x: any) => a + x.image.width * x.image.height, 0);
      return { hero: c.desc.hero, garment: (c.desc.overrides?.rbGarment as any)?.meta?.id ?? 'procedural', tris: c.stats.tris, draws: c.stats.draws, fit: c.garmentFit,
        meshes: ms.map((m) => ({ name: m.name || 'main', tris: (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, verts: m.geometry.attributes.position.count })),
        texMPix: +(px / 1e6).toFixed(2), textures: [...tex].map((x: any) => `${x.image.width}x${x.image.height}`) };
    });
  } else if (scene === 'leads') {
    const act = num('act', 1);
    // review shots: each lead in their own idle (relaxed weight shift, hands behind, hands in pockets)
    const idles: Record<string, string> = { 'char.teddy_arce': 'idle_relaxed', 'char.delphine_moore': 'idle_relaxed', 'char.nick_varelas': 'idle_relaxed' };
    // wset=a,b,c: a wardrobe set per lead (ours or gameplay's named sets, e.g. teddy.desk,delphine.day,nick.suit)
    const wsets = qp.get('wset')?.split(',');
    // &cine=1: cutscene detail (factory.preloadCine, then { cine: true }): on Low the full body, 1024 heads, kits, card hair
    const leadIds = ['char.teddy_arce', 'char.delphine_moore', 'char.nick_varelas'], cine = qp.has('cine');
    if (cine) { const t = performance.now(); await factory.preloadCine(leadIds); report.cinePreloadMs = Math.round(performance.now() - t); }
    for (const [i, hero] of leadIds.entries()) { const c = factory.spawn(world, { seed: 1, hero, act, cine, overrides: JSON.parse(qp.get('ov') ?? '{}') }); if (wsets?.[i]) c.setWardrobe(wsets[i]); c.animator.setIdle(idles[hero]); chars.push(c); }
    // acts=a,b,c: a looping act per lead (gameplay poses: hands_up, flag_down, cower, phone)
    qp.get('acts')?.split(',').forEach((a, i) => { if (a && chars[i]) chars[i].act(a); });
    // props=i:id[@bone],...: cutscene props on lead i (Character.attachProp)
    // present=1: both hands up in front of the chest (how a cutscene shows a prop)
    qp.get('props')?.split(',').forEach((s) => { const [i, rest] = s.split(':'); const [id, bone] = rest.split('@'); chars[+i]?.attachProp(id as never, bone || undefined); });
  } else {
    // &who=<seed>:<archetype>:<head id or ->,...: these people, as the near ring builds them (the look at everyone of the crowd's set)
    const who = qp.get('who')?.split(',').map((w) => w.split(':')); if (who) for (const [sd, arch, hd] of who) { const asset = hd && hd !== '-' && factory.heads ? await factory.heads.load(hd) : null; chars.push(factory.spawn(world, { seed: +sd, archetype: arch, ...(asset ? { overrides: { rbHead: asset, headTint: tintFor(asset, generateAppearance(+sd).skin.tone) } } : {}) } as never)); }
    const page = num('page', 0), per = who ? 0 : num('n', 10), seed0 = num('seed', 1974);
    // what players see on Medium and above: close pedestrians wear matched Rocketbox heads (rb=0: ours)
    const used = new Set<string>();
    for (let i = 0; i < per; i++) {
      const seed = hash2(seed0, page * per + i);
      const a = generateAppearance(seed), heads = num('rb', 1) && factory.heads;
      const id = heads ? heads.pick(a, used) : null;
      if (heads && id) { used.add(id); const asset = await heads.load(id); chars.push(factory.spawn(world, { seed, overrides: { rbHead: asset, headTint: tintFor(asset, a.skin.tone) } })); }
      else chars.push(factory.spawn(world, { seed }));
    }
  }
  // solo=i: only that one is shown (boards of one lead in a lineup scene)
  if (qp.has('solo')) chars.forEach((c, i) => { c.object.visible = i === num('solo', 0); });
  // &clip=Sitting_Idle_Loop: every character plays this full-body clip (UI cinematics' seated actors)
  if (qp.get('clip')) for (const [i, c] of chars.entries()) void c.play(qp.get('clip')!.split(',')[i % qp.get('clip')!.split(',').length], { loop: true, blendIn: 0.01 }).catch(() => {});
  // &seatrow=1: a theatre seat at each character (cushion 0.45 m, back 0.95 m, 0.25 m behind the seat point)
  if (qp.has('seatrow')) for (const c of chars) {
    const mat = new THREE.MeshStandardNodeMaterial({ color: 0x6a2428, roughness: 0.8 });
    const g = new THREE.Group();
    const cush = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.45), mat); cush.position.set(0, 0.4, -0.05);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.08), mat); back.position.set(0, 0.75, -0.3);
    g.add(cush, back); c.object.add(g);
  }
  const n = chars.length;
  const gap = scene === 'leads' ? 1.1 : scene === 'shoes' ? 0.5 : 0.85;
  if (scene === 'hair') {
    const per = num('cols', n), rowsN = Math.ceil(n / per);
    chars.forEach((c, i) => { const col = i % per, row = Math.floor(i / per); c.object.position.set((col - (per - 1) / 2) * 0.42, -row * 0.42 + (rowsN - 1) * 0.21, -row * 0.001); });
    if (zoom === 'head' || zoom === 'body' || zoom === 'p85' || zoom === 'p50') chars.forEach((c, i) => { c.object.position.set(0, 0, 0); c.object.visible = i === num('focus', 0); });
  } else chars.forEach((c, i) => { c.object.position.set(zoom ? 0 : (i - (n - 1) / 2) * gap, 0, 0); c.object.visible = (!zoom || i === num('focus', 0)) && (!qp.has('solo') || i === num('solo', 0)); });
  const yaw = THREE.MathUtils.degToRad(num('yaw', 0));
  const spin = qp.has('spin');
  if (zoom === 'hand') { camera.fov = 30; camera.updateProjectionMatrix(); camera.position.set(0.6, 0.95, 1.1); camera.lookAt(0.2, 0.8, 0); }
  else if (zoom === 'shoe') { camera.fov = 24; camera.updateProjectionMatrix(); camera.position.set(0.75, 0.22, 0.7); camera.lookAt(0.03, 0.06, 0.04); }
  else if (zoom === 'feet') { camera.fov = 30; camera.updateProjectionMatrix(); camera.position.set(0.5, 0.35, 1.3); camera.lookAt(0, 0.08, 0); }
  else if (zoom === 'head') { const hy = (chars[num('focus', 0)]?.appearance.stature ?? 1.7) - 0.13; camera.fov = 24; camera.position.set(0, hy + 0.06, 1.0); camera.lookAt(0, hy, 0); camera.updateProjectionMatrix(); }
  else if (zoom === 'body') { const st = chars[num('focus', 0)]?.appearance.stature ?? 1.7; camera.fov = 30; const a = [0, 0.75, 2.5, Math.PI, Math.PI / 2][num('q', 0)] ?? 0, d = Math.hypot(0.35, 3.6), a0 = Math.atan2(0.35, 3.6) + a; camera.position.set(Math.sin(a0) * d, st * 0.55, Math.cos(a0) * d); camera.lookAt(0, st * 0.5, 0); camera.updateProjectionMatrix(); } // &q: 0 front, 1 3/4, 3 back, 4 profile
  else if (zoom === 'p85') { // 85 mm portrait (16° vertical on full frame), head and shoulders; &q=1 for a 3/4 view
    const hy = (chars[num('focus', 0)]?.appearance.stature ?? 1.7) - 0.15, a = [0, 0.75, 2.5, Math.PI, Math.PI / 2][num('q', 0)] ?? 0, d = 1.35; camera.fov = 16; camera.position.set(Math.sin(a) * d, hy + 0.04, Math.cos(a) * d); camera.lookAt(0, hy, qp.has('oldp85') ? 0 : 0.07); camera.updateProjectionMatrix(); } // (aimed at the face, 7 cm in front of the head's centre: at 3/4 the face left the frame)
  else if (zoom === 'p50') { // 50 mm (27° vertical on full frame) at 2.1 m: the in-game conversation 3/4 (head to chest); &q as p85
    const hy = (chars[num('focus', 0)]?.appearance.stature ?? 1.7) - 0.2, a = [0, 0.75, 2.5, Math.PI, Math.PI / 2][num('q', 1)] ?? 0.75, d = num('d', 2.1); camera.fov = 27; camera.position.set(Math.sin(a) * d, hy + 0.05, Math.cos(a) * d); camera.lookAt(0, hy - 0.08, 0.05); camera.updateProjectionMatrix(); }
  else if (zoom) { camera.position.set(0, num('cy', 1.5), 1.7); camera.lookAt(0, num('ty', 1.4), 0); }
  else if (scene === 'hair') { camera.fov = 22; camera.position.set(0, 1.56, 0.5 + n * 0.42); camera.lookAt(0, 1.52, 0); camera.updateProjectionMatrix(); }
  else if (scene === 'shoes') { const d = 0.6 + n * 0.32; camera.fov = 22; camera.position.set(0, 0.45, d); camera.lookAt(0, 0.1, 0); camera.updateProjectionMatrix(); }
  else { const w = n * gap; camera.fov = 26; camera.position.set(0, 1.2, Math.max(5.5, w * 1.12 + 1.5)); camera.lookAt(0, 0.92, 0); camera.updateProjectionMatrix(); }
  // cam=x,y,z,tx,ty,tz[,fov]: explicit framing (boards)
  if (qp.get('cam')) { const c = qp.get('cam')!.split(',').map(Number); camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); if (c[6]) camera.fov = c[6]; camera.updateProjectionMatrix(); }
  // ?meshes: list the focus character's meshes (name, material type); ?hidemesh=a,b: hide meshes whose name contains one
  if (qp.has('meshes') || qp.get('hidemesh')) { const hide = (qp.get('hidemesh') ?? '').split(',').filter(Boolean); const c = chars[num('focus', 0)]; c?.object.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (qp.has('meshes')) console.log('CHAR mesh', m.name, (m.material as THREE.Material).type, (m.geometry.index?.count ?? 0) / 3); if (hide.some((h) => m.name.includes(h))) m.visible = false; }); }
  // hair height: the top of the hair draw (bind-pose bounds, idle pose is close) above the head joint (m): the coily crop's measure
  const hairSub = new Map<Character, number>();
  const hairTop = (c: Character) => { try {
    c.object.updateMatrixWorld(true);
    const box = new THREE.Box3();
    c.object.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as { hairWeightNode?: unknown }).hairWeightNode !== undefined) box.expandByObject(m); });
    // which part is highest (sub: 0 scalp shell, 1 beard, 2 brows/lashes, 4 cards, 5 face) — the debug for the crop
    let top = -1e9, sub = -1; c.object.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m.material as { hairWeightNode?: unknown }).hairWeightNode === undefined) return;
      const P = m.geometry.attributes.position, M1 = m.geometry.attributes.m1; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > top) { top = y; sub = M1 ? M1.getY(i) : -1; } } });
    hairSub.set(c, sub);
    return box.isEmpty() ? null : +(box.max.y - c.jointWorld('Head').y).toFixed(3);
  } catch (e) { return String(e).slice(0, 120); } };
  report.conform = (globalThis as { __conform?: unknown }).__conform;
  // ?cost: per character, what it costs to draw (tier sizing for the cutscene hero rule): draws, triangles, vertex and index
  // bytes, and the textures its materials reach (walked through their node graphs; compressed sizes where known)
  if (qp.has('cost')) {
    const texSeen = new Set<THREE.Texture>();
    const walk = (o: unknown, depth: number, out: Set<THREE.Texture>, seen: Set<unknown>) => { if (!o || typeof o !== 'object' || depth > 8 || seen.has(o)) return; seen.add(o); if ((o as THREE.Texture).isTexture) { out.add(o as THREE.Texture); return; } for (const k of Object.keys(o as object)) { if (k === 'parent' || k === 'children' || k === 'skeleton') continue; try { walk((o as Record<string, unknown>)[k], depth + 1, out, seen); } catch { /* getters */ } } };
    const texBytes = (t: THREE.Texture) => { const ct = t as THREE.CompressedTexture; if (ct.isCompressedTexture && ct.mipmaps?.length) return ct.mipmaps.reduce((a, m) => a + ((m as { data?: ArrayBufferView }).data?.byteLength ?? 0), 0); const im = t.image as { width?: number; height?: number; data?: ArrayBufferView } | undefined; if (im?.data) return im.data.byteLength; return im?.width && im?.height ? im.width * im.height * 4 * 1.33 : 0; };
    report.cost = chars.map((c) => {
      let draws = 0, tris = 0, geo = 0; const tex = new Set<THREE.Texture>();
      c.object.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return; draws++; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; const arrs = new Set<ArrayBufferView>(); for (const a of Object.values(g.attributes)) arrs.add((a as THREE.BufferAttribute).array as ArrayBufferView); if (g.index) arrs.add(g.index.array as ArrayBufferView); for (const a of arrs) geo += a.byteLength; /* (interleaved attributes share one array: counted once) */ for (const mat of Array.isArray(m.material) ? m.material : [m.material]) walk(mat, 0, tex, new Set()); });
      let tb = 0, own = 0; for (const t of tex) { const b = texBytes(t); tb += b; if (!texSeen.has(t)) own += b; texSeen.add(t); }
      const meshes: Record<string, unknown>[] = [];
      c.object.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return; const g = m.geometry; let gb = 0; { const arrs = new Set<ArrayBufferView>(); for (const at of Object.values(g.attributes)) arrs.add((at as THREE.BufferAttribute).array as ArrayBufferView); if (g.index) arrs.add(g.index.array as ArrayBufferView); for (const a of arrs) gb += a.byteLength; } const ts = new Set<THREE.Texture>(); for (const mat of Array.isArray(m.material) ? m.material : [m.material]) walk(mat, 0, ts, new Set()); let tbm = 0; for (const t of ts) tbm += texBytes(t); meshes.push({ name: m.name || '(body)', tris: Math.round((g.index ? g.index.count : g.attributes.position.count) / 3), verts: g.attributes.position.count, attrs: Object.keys(g.attributes).length, geoMB: +(gb / 1048576).toFixed(2), texMB: +(tbm / 1048576).toFixed(2), tex: [...ts].map((t) => { const im = t.image as { width?: number; height?: number } | undefined; return `${im?.width ?? '?'}x${im?.height ?? '?'}`; }) }); });
      return { hero: c.desc.hero ?? c.desc.archetype, lod: c.lod, draws, tris: Math.round(tris), geoMB: +(geo / 1048576).toFixed(2), texMB: +(tb / 1048576).toFixed(2), texNewMB: +(own / 1048576).toFixed(2), textures: tex.size, meshes };
    });
  }
  report.people = chars.map((c) => ({ hairTop: hairTop(c), hairTopSub: hairSub.get(c), seed: c.desc.seed, hero: c.desc.hero, sex: c.appearance.sex, age: c.appearance.age, hair: c.appearance.hair.style, facialHair: c.appearance.facialHair, top: c.outfit.top.kind, bottom: c.outfit.bottom.kind, outer: c.outfit.outer?.kind ?? null, shoes: c.outfit.shoes.kind, hat: c.outfit.hat?.kind ?? null, props: c.outfit.props, tris: c.stats.tris, draws: c.stats.draws, buildMs: +c.stats.buildMs.toFixed(1), strandTris: (() => { let t = 0; c.object.traverse((o) => { const m = o as THREE.Mesh; if (m.name === 'hairNear' && m.geometry) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return t; })(), strandMB: (() => { let b = 0; c.object.traverse((o) => { const m = o as THREE.Mesh; if (m.name === 'hairNear' && m.geometry) { for (const a of Object.values(m.geometry.attributes)) b += (a as THREE.BufferAttribute).array.byteLength; if (m.geometry.index) b += m.geometry.index.array.byteLength; } }); return +(b / 1048576).toFixed(1); })() }));
  // disarm=<start s> (leads scene): Teddy takes Nick's pistol (Character.disarm / disarmed); Delphine hidden
  const disarmAt = scene === 'leads' && qp.has('disarm') ? num('disarm', 0.9) : -1;
  if (disarmAt >= 0 && chars.length >= 3) {
    const [a, , v] = chars; chars[1].object.visible = false;
    a.object.position.set(0, 0, 0); v.object.position.set(0, 0, num('gap', 0.9));
    v.setWeapon('pistol'); void v.draw();
    // what gameplay does on the 'disarm' event: the gun changes hands
    a.on('disarm', () => { v.setWeapon(null); a.setWeapon('pistol', { inHand: true }); });
  }
  // leads: &do=<clip> holds a looping clip (Sitting_Idle_Loop, Driving_Loop), &gun=pistol aims it straight ahead
  if ((scene === 'leads' || scene === 'cast' || scene === 'seeds') && qp.get('do')) for (const c of chars) void c.play(qp.get('do')!, { loop: true, blendIn: 0.05 } as never).catch(() => undefined);
  if ((scene === 'leads' || scene === 'cast') && qp.get('gun')) for (const c of chars) { c.setWeapon(qp.get('gun') as never); void c.draw(); }
  let t = 0;
  return (dt: number) => {
    t += dt;
    if ((scene === 'leads' || scene === 'cast') && qp.get('gun')) for (const c of chars) c.setAim(new THREE.Vector3(c.object.position.x + Math.sin(yaw) * 6, 1.4, c.object.position.z + Math.cos(yaw) * 6));
    if (disarmAt >= 0) {
      const [a, , v] = chars;
      if (t - dt < disarmAt && t >= disarmAt) { void a.disarm(v); void v.disarmed(a); }
      if (t < disarmAt + 0.58) v.setAim(new THREE.Vector3(0, 1.4, 0));
      v.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: Math.PI, mode: 'walk' }); v.update(dt);
      a.setLocomotion({ velocity: [0, 0, 0], grounded: true, heading: 0, mode: 'walk' }); a.update(dt);
      return;
    }
    for (const c of chars) {
      const w = weaponTest.get(c);
      if (w?.at && t > 0.7) { const cy = Math.cos(yaw), sy = Math.sin(yaw); c.setAim(new THREE.Vector3(c.object.position.x + w.at[0] * cy + w.at[2] * sy, w.at[1], c.object.position.z - w.at[0] * sy + w.at[2] * cy)); }
      if (w?.fire && t - dt < 1.5 && t >= 1.5) c.fire();
      // walk=<m/s>: treadmill walk in place (garment deformation checks)
      const wv = num('walk', 0), hd = yaw + (spin ? t * 0.6 : 0);
      c.setLocomotion({ velocity: [Math.sin(hd) * wv, 0, Math.cos(hd) * wv], grounded: true, heading: hd, mode: w?.crouch || qp.has('crouch') ? 'crouch' : wv > 5 ? 'sprint' : wv > 2 ? 'run' : 'walk' });
      if (qp.has('present')) { const ch = c.jointWorld('spine_03'); c.setHandTarget('r', ch.clone().add(new THREE.Vector3(-0.12, -0.05, 0.32)), 1); c.setHandTarget('l', ch.clone().add(new THREE.Vector3(0.12, -0.05, 0.32)), 1); }
      // ?bindpose: no animation, every skeleton at its bind pose (does a defect come from posing or from the bind mesh)
      if (qp.has('bindpose')) c.object.traverse((o) => { const sk = (o as THREE.SkinnedMesh).skeleton; if ((o as THREE.SkinnedMesh).isSkinnedMesh && sk) sk.pose(); });
      else c.update(dt);
    }
    report.updateMs = chars.map((c) => +c.lastUpdateMs.toFixed(3));
    if ((globalThis as any).__conform) report.conform = (globalThis as any).__conform;
    if (qp.has('armprobe')) report.arm = chars.map((c) => { const o = c.object.position, r = (n: string) => c.jointWorld(n).sub(o).toArray().map((x) => +x.toFixed(3)); return { sh: r(`upperarm_${qp.get('armprobe')}`), el: r(`lowerarm_${qp.get('armprobe')}`), wr: r(`hand_${qp.get('armprobe')}`), head: r('Head') }; });
    if (weaponTest.size) report.weapons = chars.map((c) => ({ state: c.weaponState, ...c.weaponDebug() }));
    report.toneProbes = toneProbes(chars, camera);
  };
}

/**
 * Screen positions (0..1) of skin probes per visible character, for tools/characters/tone-check.py:
 * cheek (below the left eye), side of the neck (between jaw and neck base) and the back of the
 * right hand. Offsets are in the character's own frame.
 */
function toneProbes(chars: Character[], camera: THREE.PerspectiveCamera) {
  const v = new THREE.Vector3(), q = new THREE.Quaternion();
  const scr = (p: THREE.Vector3) => { const s = p.clone().project(camera); return [+(s.x * 0.5 + 0.5).toFixed(4), +(0.5 - s.y * 0.5).toFixed(4)]; };
  return chars.filter((c) => c.object.visible).map((c) => {
    c.object.getWorldQuaternion(q);
    const off = (p: THREE.Vector3, x: number, y: number, z: number) => p.clone().add(v.set(x, y, z).applyQuaternion(q));
    const eye = c.jointWorld('eye_l');
    const head = c.jointWorld('Head'), neck = c.jointWorld('neck_01');
    const mid = head.clone().lerp(neck, 0.55);
    const hand = c.jointWorld('hand_r').lerp(c.jointWorld('middle_01_r'), 0.6);
    return { hero: c.desc.hero ?? null, seed: c.desc.seed, rb: (c.desc.overrides?.rbHead as any)?.id ?? null, tone: c.appearance.skin.tone,
      cheek: scr(off(eye, 0.006, -0.03, 0.01)), neck: scr(off(mid, 0.03, 0, 0.035)), hand: scr(hand),
      // hands in pockets: nothing to measure (the probe would land on the garment)
      handHidden: /pockets/.test(c.animator.idleName) };
  });
}

// ------------------------------------------------------------------------------------------------
/** Course geometry: flat street, a 0.15 m curb, 6 stairs of 0.17 m, a 10% slope, a 1 m ledge. */
function courseGround(x: number, z: number): { y: number; surface: string } {
  if (z > -2 && z < 2 && x >= 2 && x < 6) return { y: 0.15, surface: 'concrete' }; // sidewalk past the curb at x=2
  if (z > -2 && z < 2 && x >= 8 && x < 8 + 6 * 0.3) return { y: Math.floor((x - 8) / 0.3 + 1) * 0.17, surface: 'stone' }; // stairs
  if (z > -2 && z < 2 && x >= 8 + 1.8 && x < 13) return { y: 1.02, surface: 'stone' };
  if (z >= 4 && z < 8) return { y: Math.max(0, (x - 2) * 0.1), surface: 'asphalt' }; // slope lane
  if (z <= -4 && z > -6 && x >= 4 && x < 5) return { y: 1.0, surface: 'brick' }; // ledge block
  return { y: 0, surface: 'asphalt' };
}
function courseMeshes(world: THREE.Scene) {
  floor(world, 80, 0x3a3634);
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0x8a8278, roughness: 0.85 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m = mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); world.add(b); };
  box(4, 0.15, 4, 4, 0.075, 0); // sidewalk + curb
  for (let i = 0; i < 6; i++) box(0.3, (i + 1) * 0.17, 4, 8 + i * 0.3 + 0.15, ((i + 1) * 0.17) / 2, 0);
  box(3.2, 1.02, 4, 8 + 1.8 + 1.6, 0.51, 0);
  const slope = new THREE.Mesh(new THREE.PlaneGeometry(30, 4), new THREE.MeshStandardNodeMaterial({ color: 0x4a4440, roughness: 0.9 }));
  slope.rotation.x = -Math.PI / 2; slope.rotation.order = 'YXZ';
  const ang = Math.atan(0.1);
  slope.geometry.rotateX(-Math.PI / 2); slope.rotation.set(0, 0, ang); slope.position.set(2 + 15 * Math.cos(ang), 15 * Math.sin(ang), 6); world.add(slope);
  box(1, 1, 2, 4.5, 0.5, -5, new THREE.MeshStandardNodeMaterial({ color: 0x7a3b2c, roughness: 0.9 }));
}

function course(world: THREE.Scene, camera: THREE.PerspectiveCamera, factory: CharacterFactory, report: any, slideOnly: boolean) {
  courseMeshes(world);
  factory.setGround(courseGround);
  const shot = qp.get('shot') ?? 'curb';
  const ch = factory.spawn(world, { seed: num('seed', 12345) });
  const footsteps: any[] = [];
  ch.on('footstep', (e) => footsteps.push({ foot: e.foot, surface: e.surface, x: +e.position.x.toFixed(2), y: +e.position.y.toFixed(3) }));
  report.footsteps = footsteps;
  // scripted paths per shot: position along x at a speed profile
  let x = 0, z = 0, heading = Math.PI / 2, t = 0;
  const speedAt = (tt: number): number => {
    switch (shot) {
      case 'walkrun': return tt < 1.5 ? 1.3 : Math.min(5.5, 1.3 + (tt - 1.5) * 2.2);
      case 'turn': return 0;
      case 'hail': return 0;
      case 'ledge': return 0;
      default: return 1.3;
    }
  };
  if (shot === 'curb') x = -1.5;
  if (shot === 'stairs') x = 5.2;
  if (shot === 'slope') { x = 3; z = 6; }
  if (shot === 'walkrun') x = -14;
  if (shot === 'ledge') { x = 4.5; z = -3.6; heading = Math.PI; }
  if (shot === 'hail') void ch.play('hail_cab');
  if (shot === 'ledge') void ch.play('climb_ledge');
  // camera framing per shot
  const frame = () => {
    if (shot === 'walkrun') { camera.position.set(x - 1, 1.4, 7); camera.lookAt(x, 0.9, 0); }
    else if (shot === 'turn' || shot === 'hail') { camera.position.set(2.2, 1.5, 3.2); camera.lookAt(0, 1.0, 0); }
    else if (shot === 'ledge') { camera.position.set(8, 1.8, -1); camera.lookAt(4.5, 0.9, -4.5); }
    else { camera.fov = 38; camera.updateProjectionMatrix(); camera.position.set(x + 0.3, 0.75, z + 3.6); camera.lookAt(x, 0.5, z); }
  };
  // foot sliding: world drift of each foot while its contact is planted
  const slide = { l: { last: null as THREE.Vector3 | null, drift: 0, time: 0 }, r: { last: null as THREE.Vector3 | null, drift: 0, time: 0 } };
  const speeds = [0.8, 1.3, 1.75];
  let speedIdx = 0, slideT = 0;
  const slideReport: any[] = [];
  if (slideOnly) { x = -20; }
  return (dt: number) => {
    t += dt;
    let v = speedAt(t);
    if (slideOnly) {
      v = speeds[speedIdx]; slideT += dt;
      if (slideT > 6) {
        slideReport.push({ speed: v, driftMmPerPlantedSecond: { l: +((slide.l.drift / Math.max(1e-3, slide.l.time)) * 1000).toFixed(1), r: +((slide.r.drift / Math.max(1e-3, slide.r.time)) * 1000).toFixed(1) } });
        report.footSliding = slideReport;
        slide.l = { last: null, drift: 0, time: 0 }; slide.r = { last: null, drift: 0, time: 0 };
        speedIdx = Math.min(speeds.length - 1, speedIdx + 1); slideT = 0;
      }
    }
    if (shot === 'turn') heading += dt * 1.6;
    x += Math.sin(heading) * v * dt; z += Math.cos(heading) * v * dt;
    const g = courseGround(x, z);
    ch.object.position.set(x, g.y, z);
    ch.setLocomotion({ velocity: [Math.sin(heading) * v, 0, Math.cos(heading) * v], grounded: true, heading, mode: v > 4 ? 'sprint' : v > 2 ? 'run' : 'walk' });
    ch.update(dt);
    if (slideOnly && slideT > 1.5) {
      for (const side of ['l', 'r'] as const) {
        const p = ch.jointWorld(`ball_${side}`);
        const s = slide[side];
        if (ch.animator.planted[side]) { if (s.last) { s.drift += Math.hypot(p.x - s.last.x, p.z - s.last.z); s.time += dt; } s.last = p.clone(); } else s.last = null;
      }
    }
    frame();
    report.updateMs = +ch.lastUpdateMs.toFixed(3);
    report.pos = [+x.toFixed(2), +z.toFixed(2)];
  };
}

// ------------------------------------------------------------------------------------------------
/** Crowd stress test: replays a synthetic "recorded" sim walk (the sim isn't merged yet). */
function crowd(world: THREE.Scene, camera: THREE.PerspectiveCamera, factory: CharacterFactory, report: any) {
  floor(world, 400, 0x3c3836);
  const n = num('n', 400);
  const cr = factory.createCrowdRenderer(n);
  { const t0 = performance.now(); void cr.whenReady('street').then(() => { report.crowdStreetReadyMs = Math.round(performance.now() - t0); }); void cr.whenReady('pool').then(() => { report.crowdPoolReadyMs = Math.round(performance.now() - t0); }); }
  world.add(cr.object);
  (cr as any).setCamera(camera);
  // sidewalks: 6 parallel 4 m-wide strips along Z, agents walk both ways; some stand (talk, smoke, wait, hail)
  const agents: AgentView[] = [];
  const states = ['walk', 'walk', 'walk', 'walk', 'walk', 'walk', 'talk', 'wait', 'smoke', 'read', 'hail', 'lean', 'sit'];
  for (let i = 0; i < n; i++) {
    const h = (k: number) => (hash2(i, k) % 100000) / 100000;
    const lane = Math.floor(h(1) * 6);
    const state = states[Math.floor(h(2) * states.length)];
    const moving = state === 'walk';
    const dir = h(3) < 0.5 ? 1 : -1;
    const archetype = h(4) < num('cops', 0.06) ? 'beat_cop' : h(4) < 0.16 ? 'worker_handcart' : h(4) < 0.2 ? 'vendor' : h(4) < 0.6 ? 'commuter' : 'shopper';
    agents.push({ id: i + 1, archetype, variant: hash2(i, 99), x: (lane - 2.5) * 9 + (h(5) - 0.5) * 3, y: 0, z: (h(6) - 0.5) * 220, yaw: dir > 0 ? 0 : Math.PI, speed: moving ? 0.8 + h(7) * 1.1 : 0, state });
  }
  if (qp.has('occ')) {
    // &occ=1: interior occupants at mid range (crowd templates per role class; patients in bed: pose 'lie', state 'down')
    const roles = ['staff_nurse', 'staff_triage_nurse', 'staff_doctor', 'staff_orderly', 'staff_teller', 'staff_cashier', 'staff_usher', 'staff_desk_clerk', 'staff_bellhop', 'staff_guard', 'staff_concession', 'public_patient_bed', 'public_patient_bed', 'public_patient_bed'];
    roles.forEach((r, k) => Object.assign(agents[k], { archetype: `npc.occupant.${r}`, x: -9 + k * 1.4, z: -2, y: r === 'public_patient_bed' ? 0.55 : 0, yaw: r === 'public_patient_bed' ? Math.PI / 2 : 0, speed: 0, state: r === 'public_patient_bed' ? 'down' : 'idle', pose: r === 'public_patient_bed' ? 'lie' : 'stand' }));
    report.occAgents = roles.length;
  }
  if (qp.has('vendors')) {
    // &vendors=1: a stall cluster in front of the camera (near ring + baked mid ring): a monte dealer
    // with a crowd leaning in, a cart vendor with a queue, a vendor ducking, eaters walking past
    const put = (i: number, archetype: string, x: number, z: number, yaw: number, state: string, speed = 0, carry = '') => Object.assign(agents[i], { archetype, x, z, yaw, state, speed, carry, y: 0 });
    let i = 0;
    for (const zc of [12, -6]) { // one cluster near (in the full-character ring), one at mid range (baked clips)
      put(i++, 'npc.monte_dealer', -2, zc, 0, 'vendor');
      for (let k = 0; k < 4; k++) put(i++, 'commuter', -2 + Math.cos(k * 1.3 + 0.4) * 0.9, zc + 0.9 + Math.sin(k * 1.3 + 0.4) * 0.5, Math.PI, 'watch');
      put(i++, 'npc.cart_vendor', 3, zc, Math.PI / 2, 'vendor');
      for (let k = 0; k < 3; k++) put(i++, 'shopper', 4.2 + k * 0.75, zc + 0.2, -Math.PI / 2, 'queue');
      put(i++, 'npc.grocer', 6.5, zc - 2, 0, 'cower');
      put(i++, 'commuter', 0.5, zc + 3, 0, 'walk', 1.1, 'frank');
      put(i++, 'shopper', 1.5, zc + 4, Math.PI, 'walk', 1.0, 'coffee');
      put(i++, 'commuter', -5, zc + 2, 0.5, 'down'); put(i++, 'shopper', -6.5, zc + 1, -0.5, 'getUp'); put(i++, 'commuter', -4, zc - 1.5, 0, 'angry');
    }
    report.vendorAgents = i;
  }
  camera.fov = 40; camera.updateProjectionMatrix();
  camera.position.set(num('cx', 3), num('cy', 3.2), num('cz', 24)); camera.lookAt(0, 1.2, -10);
  const cpu: number[] = [];
  let frames = 0;
  // near-ring characters are built in a worker: let them arrive before a static capture
  report.waitFor = async (tick: (dt: number) => void) => {
    cpu.length = 0; frames = 0;
    for (let i = 0; i < 150; i++) tick(1 / 60);
    const measured = { ...report.crowd };
    const tw0 = performance.now();
    for (let i = 0; i < 1200; i++) {
      tick(1 / 60);
      await new Promise((r) => setTimeout(r, 50));
      if (i > 20 && (cr as any).pendingBuilds === 0 && (cr as any).stats.near > 0 && !(cr as any).toBuild.length && !(cr as any).tplInFlight) break;
    }
    // measured again with the template pool full (the numbers above are from the first frames, pool still filling)
    { const c: number[] = []; for (let i = 0; i < 120; i++) { const t = performance.now(); tick(1 / 60); c.push(performance.now() - t); } c.sort((a, b) => a - b);
      const tt0 = performance.now(); let nm = 0; const pp = [0, 0, 0]; for (let i = 0; i < 300; i++) { tick(1 / 60); const q = (cr as any).stats; nm += q.nearMs; pp[0] += q.p1Ms; pp[1] += q.p2Ms; pp[2] += q.p3Ms; } const tightMs = +((performance.now() - tt0) / 300).toFixed(3), nearUpdMs = +(nm / 300).toFixed(3);
      const s = (cr as any).stats; report.crowdFull = { tightMs, nearUpdMs, phasesMs: pp.map((x) => +(x / 300).toFixed(3)), cpuMedMs: +c[60].toFixed(3), cpuP95Ms: +c[114].toFixed(3), draws: s.draws, tris: s.tris, near: s.near, mid: s.mid, far: s.far, culled: s.culled, instDraws: s.instDraws, nearDraws: s.nearDraws, nearTris: s.nearTris, shadowDraws: s.shadowDraws, templatesReady: s.templatesReady, midTris: s.midTris, farTris: s.farTris, simplified: s.simplified, nearHeads: s.nearHeads, nearUpgrades: s.nearUpgrades, nearLod0: s.nearLod0, finishMaxMs: s.finishMaxMs, atlasReleased: s.atlasReleased, dbg: { toBuild: (cr as any).toBuild.length, inFlight: (cr as any).tplInFlight, done: (cr as any).poolDoneAt, drawn: (cr as any).atlasDrawn, ver: (cr as any).atlas.version, len: (cr as any).atlasData.length } }; }
    report.crowd = { ...measured, nearAtCapture: (cr as any).stats.near, nearBuilds: (cr as any).stats.nearBuilds, templatesReady: (cr as any).stats.templatesReady, templateMs: (cr as any).stats.templateMs, atlasFrames: (cr as any).stats.atlasFrames, templateGeoKB: (cr as any).stats.templateGeoKB, kitTemplates: (cr as any).stats.kitTemplates, poolWallS: +((performance.now() - tw0) / 1000).toFixed(1) };
  };
  return (dt: number) => {
    for (const a of agents) {
      if (a.speed > 0) { a.z += Math.cos(a.yaw) * a.speed * dt; if (a.z > 110) a.z -= 220; if (a.z < -110) a.z += 220; }
    }
    const t0 = performance.now();
    cr.setAgents(agents);
    cpu.push(performance.now() - t0);
    frames++;
    const s = (cr as any).stats;
    if (frames > 30) {
      const w = cpu.slice(30).sort((a, b) => a - b);
      report.crowd = { agents: n, ...s, cpuAvgMs: +(w.reduce((a, b) => a + b, 0) / w.length).toFixed(3), cpuP95Ms: +w[Math.floor(w.length * 0.95)].toFixed(3), framesMeasured: w.length };
    }
  };
}

/** Someone running is brought down (sim's timing): &s=seed &t=seconds after the hit (negative: before) &v=m/s. The root slows to a stop over 0.6 s,
 *  the hands let go, 4 s on the ground, then up. &by=char.nick_varelas: with the one who shoves him, touching at 0. Seen from behind and a little to the side, as the player who made the tackle; &side=1 profile */
async function tackle(world: THREE.Scene, camera: THREE.PerspectiveCamera, factory: CharacterFactory) {
  floor(world, 60, 0x55504a); const v = num('v', 5), end = num('t', 0.4), h = 1 / 60, RUN = 1.5, SLOW = 0.6, c = factory.spawn(world, { seed: num('s', 14), archetype: qp.get('arch') ?? undefined }); c.setGround((() => ({ y: 0 })) as never);
  let z = -v * RUN, hit = false, up = false; const N = Math.round((RUN + end) / h);
  const by = qp.get('by') ? factory.spawn(world, { hero: qp.get('by')!, seed: 1 }) : null, REACH = num('reach', 0.62); by?.setGround((() => ({ y: 0 })) as never); let zb = -v * RUN - REACH, go = false;
  for (let f = 0; f < N; f++) { const t = f * h - RUN, sp = t < 0 ? v : v * Math.max(0, 1 - t / SLOW); z += sp * h; c.object.position.z = z;
    if (t >= 0 && !hit) { hit = true; c.dropCarried([0, 0, v]); void c.play('fall_run', { blendIn: 0.08 }).catch(() => {}); }
    if (by) { // (he closes at the runner's speed, starts the shove 0.2 s before the touch, then has under half his speed left and runs it out over 1.1 s, so he stops at the feet of the fallen man)
      const vb = t < 0 ? v : v * 0.42 * Math.max(0, 1 - t / 1.1); zb += vb * h; by.object.position.z = zb; by.object.position.x = 0.02; if (t >= -0.2 && !go) { go = true; void by.play('shove_run', { blendIn: 0.08 }).catch(() => {}); }
      by.setLocomotion({ velocity: [0, 0, vb], heading: 0, grounded: true, mode: vb > 2 ? 'run' : 'walk' }); by.update(h); }
    if (t >= 4 && !up) { up = true; void c.play('get_up_prone', { blendIn: 0.2 }).catch(() => {}); }
    c.setLocomotion({ velocity: [0, 0, t < 0 ? v : 0], heading: 0, grounded: true, mode: t < 0 ? 'run' : 'walk' }); c.update(h); if (f % 6 === 0) await Promise.resolve(); }
  camera.fov = 40; if (qp.has('side')) { camera.position.set(4.6, 1.1, z); camera.lookAt(0, 0.7, z); } else { camera.position.set(0.9, 1.65, -2.4 + Math.min(0, z)); camera.lookAt(0, 0.75, 1.0 + Math.min(0, z)); } camera.updateProjectionMatrix();
  return () => {};
}
/** Crowd women as the near ring builds them (kit or our pieces merged into the body mesh), walking on the spot:
 *  &s=<seeds> &v=<m/s> &side=1 profile, else 3/4 front; &act=sit plays an action; &t=<s>. The clock is stepped at 60 Hz whatever the frame rate. */
async function skirts(world: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const [{ BodyModel }, { AnimLibrary }, { registerAuthored }, { Character: Ch }, { loadGarmentData }, ap, { generateOutfit }, { kitFor }, { assemble }, { lin }] = await Promise.all([import('../body/BodyModel'), import('../anim/AnimLibrary'), import('../anim/authored'), import('../Character'), import('../build/rbGarment'), import('../body/appearance'), import('../wardrobe/outfit'), import('../wardrobe/kits'), import('../build/assemble'), import('../build/garments')]);
  const get = (u: string) => fetch(u).then((r) => r.arrayBuffer()), base = import.meta.env.BASE_URL + 'characters/';
  const body = new BodyModel(await get(base + 'body.bin')), lib = new AnimLibrary(); lib.addContainer(await get(base + 'anims.bin')); registerAuthored(lib);
  const v = num('v', 1.3), archs = qp.get('arch')?.split(','), /* &arch=butcher,...: written people (persons.ts) */ { personSeed } = await import('../persons'), seeds = archs ? archs.map((a) => personSeed(a, 7)) : (qp.get('s') ?? '5,20,41,44').split(',').map(Number), list: Character[] = [];
  for (const [i, seed] of seeds.entries()) {
    const app0 = ap.generateAppearance(seed), outfit = generateOutfit(seed ^ 0x5bd1e995, { sex: app0.sex, age: app0.age, archetype: archs?.[i] }), appearance = ap.dutyFit(app0, outfit.uniform);
    const kc = kitFor(outfit, appearance.sex, seed), g = kc ? await loadGarmentData(base + 'rbg/', kc.id) : null;
    const colour = (slot: number) => { const f = slot === 1 ? outfit.top.fabric : slot === 2 ? outfit.bottom.fabric : slot === 3 ? (outfit.outer?.fabric ?? outfit.top.fabric) : slot === 5 ? outfit.tie : null; return f ? lin(f.color) as [number, number, number] : null; };
    if (qp.has('clip')) {
      // the mid ring's template instead (LOD 2), one frame of its baked atlas put on the CPU: &clip=walk|sit...&ph=0..1
      const [{ computeTemplate }, { CROWD_INDEX, NB }, { crowdJoint }, { toGeometry }, { characterMaterial }] = await Promise.all([import('../crowd/templateBuild'), import('../crowd/bake'), import('../rig'), import('../render/meshes'), import('../render/materials')]), { prepareLod } = await import('../crowd/lodPrep');
      const T = computeTemplate(body, lib, { i: 0, seed, kind: 'general', ctx: {}, police: false, actions: 99, kits: true }, () => g ?? undefined), m = (await prepareLod(T.lods[0].main, T.lods[0].hair, 3000, { mid: 3000, far: 300, err: 0.01 })).g, D = T.baked.data; // (as the street draws it: hair merged, 3000 triangles)
      let f0 = 0; for (const c of T.baked.clips) { if (c.name === qp.get('clip')) { f0 += Math.floor(num('ph', 0) * c.frames); break; } f0 += c.frames; }
      const P = Float32Array.from(m.position), Nn = Float32Array.from(m.normal);
      for (let k = 0; k < m.vertexCount; k++) for (let q = 0; q < 3; q++) { let x = 0, y = 0; for (let c = 0; c < 4; c++) { const w0 = m.skinWeight[k * 4 + c]; if (!w0) continue; const o = (f0 * NB + CROWD_INDEX[crowdJoint(m.skinIndex[k * 4 + c])]) * 12 + q * 4; x += w0 * (D[o] * P[k * 3] + D[o + 1] * P[k * 3 + 1] + D[o + 2] * P[k * 3 + 2] + D[o + 3]); y += w0 * (D[o] * Nn[k * 3] + D[o + 1] * Nn[k * 3 + 1] + D[o + 2] * Nn[k * 3 + 2]); } m.position[k * 3 + q] = x; m.normal[k * 3 + q] = y; }
      const mesh = new THREE.Mesh(toGeometry(m), characterMaterial()); mesh.position.x = (i - (seeds.length - 1) / 2) * 1.1; mesh.rotation.y = qp.has('side') ? Math.PI / 2 : 0.6; world.add(mesh); continue;
    }
    const asm = assemble(body, body.evaluate({ ...appearance.body, stature: appearance.stature }), appearance, outfit, 1, false, { ...(kc && g ? { kit: { g, lod: 1, keep: kc.keep, style: kc.style, colour } } : {}), noStrands: true });
    const c = new Ch(body, lib, { seed }, { lod: 1, prebuilt: asm, appearance, outfit } as never); c.setGround((() => ({ y: 0 })) as never);
    c.object.position.set((i - (seeds.length - 1) / 2) * 1.1, 0, 0); world.add(c.object); list.push(c);
  }
  if (qp.get('act')) for (const c of list) void c.play(qp.get('act')!).catch(() => {});
  const yaw = qp.has('side') ? Math.PI / 2 : 0.6, w = seeds.length * 0.62;
  camera.fov = num('fov', 22); camera.position.set(0, 0.85, 3 + w * 2.6); camera.lookAt(0, num('look', 0.78), 0); camera.updateProjectionMatrix();
  const N = Math.round(num('t', 3) * 60), h = 1 / 60;
  // planted feet are held to the world: the walk moves on, and the group is brought back for the shot
  for (const c of list) { const dx = Math.sin(yaw) * v * h, dz = Math.cos(yaw) * v * h; c.object.position.x -= dx * N; c.object.position.z -= dz * N; for (let f = 0; f < N; f++) { c.object.position.x += dx; c.object.position.z += dz; c.setLocomotion({ velocity: [dx / h, 0, dz / h], grounded: true, heading: yaw, mode: 'walk' }); c.update(h); } }
  return () => {};
}
