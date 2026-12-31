/**
 * CrowdRenderer.setAgents keeps each agent's position and near-ring numbers beside its state (no second lookup, no separate
 * position map, one stats walk). Runs the real setAgents over a churning crowd with stand-in templates, characters and
 * worker, and checks what it reports and requests against the original separate walks and position map.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { CrowdRenderer, raiseMs } from '../src/characters/crowd/CrowdRenderer';
import { TurnGate } from '../src/characters/crowd/nearPick';
import { adultSeed } from '../src/characters/body/adult';
import { KIND, personSeed } from '../src/characters/persons';
import { hash2 } from '../src/characters/util/rng';

const rand = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ARCH = ['npc.commuter', 'npc.beat_cop', 'worker_handcart', 'vendor', 'npc.tourist'];
const KINDS = ['general', 'police', 'worker', 'vendor', 'general'];

export function crowd(Cls: any) {
  const log: string[] = [], posted: any[] = [];
  const clip = (name: string, speed: number, k: number) => ({ name, speed, cycle: 1 + k * 0.1, frames: 10 + k });
  const templates = Array.from({ length: 10 }, (_, index) => {
    const clips = [clip('idle', 0, 1), clip('walk', 1.4, 2), clip('walk_slow', 0.9, 3), clip('run', 3.5, 4), clip('talk', 0, 5)];
    const lod = (tris: number) => ({ mesh: { visible: false, castShadow: tris > 2000 }, geo: { instanceCount: 0 }, attrs: [0, 1, 2, 3].map(() => new THREE.InstancedBufferAttribute(new Float32Array(400), 4)), count: 0, tris });
    return { index, kind: KINDS[index % 5], bucket: `${KINDS[index % 5]}|m`, clips, frameBase: index * 100, clipOff: [0, 10, 20, 30, 40], clipIdx: new Map(clips.map((c, i) => [c.name, i])), lods: [lod(3000), lod(300)], outfit: {}, height: 1.7 };
  });
  const r = Object.assign(Object.create(Cls.prototype), {
    templates, toBuild: [], warmMeshes: [], realDrawn: false, lastT: 0, clock: 0, atlasData: new Uint16Array(0), tplInFlight: 0, bumped: new Set(),
    stats: { templatesReady: 10, nearBuilds: 0, overflow: 0, nearLod0: 0 }, readyN: -1, ready: [], byFamily: new Map(), byArch: new Map(), farSet: new Map(), midSet: new Map(), simplified: 0,
    cp: new THREE.Vector3(), frustum: new THREE.Frustum(), pv: new THREE.Matrix4(), sphere: new THREE.Sphere(new THREE.Vector3(), 1.2), cartM: new THREE.Matrix4(), frameNo: 0, turnGate: new TurnGate(), nearCands: [], frameStates: [], lastPos: new Map(), poolIdx: new Map(), umbrellaIds: new Set(), dyeCache: new Map(), umbrellas: [], grips: new Map(), pool: null,
    raising: [], raisedAt: 0, agents: new Map(), planCache: new Map(ARCH.map((a, i) => [a, [i, i + 5]])), plan: [], planArch: [], yawOff: Math.PI, max: 100,
    q: { near: 6, spare: 2, nearR: 11, midR: 40, farR: 130, occLod0: 2 }, nearLod: 1, nearPool: new Map(), reqNo: 0, casting: new Map(), workerReady: true, worker: { postMessage: (m: any) => posted.push(m) }, heads: null,
    carts: new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial(), 12),
  });
  r.setCamera(new THREE.PerspectiveCamera(60, 1.7, 0.1, 500));
  return { r, log, posted };
}
/** what the worker's replies do between frames: pending agents get their character, with its own draw and triangle counts */
export function land(c: ReturnType<typeof crowd>, id: number) {
  const st = c.r.agents.get(id); if (!st?.pending) return;
  st.pending = false; const l = (s: string) => c.log.push(`${id} ${s}`);
  st.headId = [null, 'ict_3', 'rb_2'][id % 3];
  st.near = { object: new THREE.Object3D(), stats: { draws: 1 + (id % 3), tris: 5000 + id }, setLocomotion: (o: any) => l(JSON.stringify(o)), animator: { play: (a: string) => { l(`play ${a}`); return Promise.resolve(); }, stop: () => l('stop') }, holdProp: (p: any) => l(`prop ${p}`), setDrunk: () => {}, setFace: () => {}, update: (dt: number) => l(`update ${dt}`), dispose: () => l('dispose') };
}
/** a street that walks, streams in and out, and now and then teleports or lists an id twice */
export function street(seed: number) {
  const R = rand(seed), peds: any[] = []; let next = 1;
  return { R, step() {
    for (let i = peds.length - 1; i >= 0; i--) if (R() < 0.02) peds.splice(i, 1);
    while (peds.length < 70) { const k = next++, a = Math.floor(R() * 5); peds.push({ id: k, archetype: ARCH[a], variant: Math.floor(R() * 12), x: (R() - 0.5) * 60, y: 0, z: (R() - 0.5) * 60, yaw: R() * 6, speed: R() * 3, state: ['walk', 'talk', 'idle', 'drunk'][k % 4], carry: k % 7 === 0 ? 'coffee' : undefined }); }
    for (const p of peds) { p.x += (R() - 0.5) * 0.4; p.z += (R() - 0.5) * 0.4; if (R() < 0.005) p.x += 30; }
    const list = [...peds]; if (R() < 0.1) list.push({ ...peds[3], x: peds[3].x + 1 });
    return list;
  } };
}

test('setAgents reports and requests what the original walks did', () => {
  const realNow = performance.now; let clock = 1000; performance.now = () => (clock += 0.01);
  try {
    const c = crowd(CrowdRenderer), s = street(3), lastPos = new Map<number, [number, number]>();
    let nearSeen = 0, requests = 0, varied = 0;
    for (let f = 0; f < 600; f++) {
      clock += 16; const list = s.step(), cam = c.r.camera; cam.position.set(Math.sin(f / 90) * 12, 1.7, Math.cos(f / 70) * 12); cam.rotation.y = f / 60;
      const before = new Set(c.r.agents.keys()); c.log.length = 0; c.posted.length = 0;
      c.r.setAgents(list);
      // the position map
      for (const a of list) lastPos.set(a.id, [a.x, a.z]);
      const live = new Set(list.map((a) => a.id));
      for (const id of [...lastPos.keys()]) if (!live.has(id)) lastPos.delete(id);
      assert.deepEqual([...c.r.agents].map(([id, st]: any) => [id, st.lastX, st.lastZ]), [...c.r.agents.keys()].map((id: any) => [id, ...lastPos.get(id)!]));
      assert.deepEqual(new Set(c.r.agents.keys()), live, 'agents that left the list are forgotten');
      for (const id of before) if (!live.has(id)) assert.ok(!c.r.agents.has(id));
      // the original walks
      let draws = c.r.stats.instDraws, tris = c.r.stats.midTris + c.r.stats.farTris, nearDraws = 0, nearTris = 0; const heads: Record<string, number> = {};
      for (const st of c.r.agents.values()) if (st.near && st.nearFrame === c.r.frameNo) { draws += st.near.stats.draws; tris += st.near.stats.tris; nearDraws += st.near.stats.draws; nearTris += st.near.stats.tris; }
      for (const st of c.r.agents.values()) if (st.near) { const k = st.headId ? (st.headId.startsWith('ict_') ? 'ict' : 'rocketbox') : 'ours'; heads[k] = (heads[k] ?? 0) + 1; }
      const S = c.r.stats; assert.deepEqual({ draws: S.draws, tris: S.tris, nearDraws: S.nearDraws, nearTris: S.nearTris, heads: Object.entries(S.nearHeads) }, { draws, tris, nearDraws, nearTris, heads: Object.entries(heads) });
      nearSeen += nearDraws;
      // each near build's seed is one of the variety rule's picks for its variant (which one depends on the outfits within 20 m)
      const batch = new Map(c.posted.filter((m) => m.type === 'build' && m.lod === 1).map((m) => [m.id, m]));
      for (const m of batch.values()) {
        requests++; const st = c.r.agents.get(m.id), at = list.find((a) => a.id === m.id)!;
        assert.equal(m.seed, st.seed);
        const tries = [0, 1, 2, 3, 4, 5]
          .map((k) => { const q = personSeed(at.archetype, hash2(at.variant, 0xc0ffee + k * 7919)); return KIND[at.archetype.replace(/^npc\./, '')] ? q : adultSeed(q); }), k = tries.indexOf(m.seed); // (each kind keeps a body of the right sex and age: persons.ts; nobody reads as under 25: body/adult.ts)
        assert.ok(k >= 0); if (k > 0) varied++;
      }
      for (const id of [...c.r.agents.keys()]) if (s.R() < 0.3) land(c, id as number);
    }
    assert.ok(nearSeen > 100 && requests > 50 && varied > 0, `near ring exercised (${nearSeen}, ${requests}, ${varied})`);
  } finally { performance.now = realNow; }
});

test('near bodies are put together a few ms a frame, one after the other; who leaves meanwhile gets none', () => {
  const realNow = performance.now; let clock = 1000; performance.now = () => clock; const { r } = crowd(CrowdRenderer); r.raising = []; r.stats.nearSliceMaxMs = 0; r.stats.nearFailed = 0; r.object = new THREE.Object3D(); r.getGround = () => null;
  try {
    const gone: number[] = [], body = (id: number, ms: number) => ({ id, left: ms, object: new THREE.Object3D(), setGround() {}, setCarried() {}, dispose() { gone.push(id); }, buildFor(t: number) { const end = clock + t; do { clock += 1.5; this.left -= 1.5; if (this.left <= 0) return true; } while (clock < end); return false; } });
    r.embody = (m: any) => body(m.id, 20); for (const id of [1, 2, 3]) { r.agents.set(id, { req: id, pending: true, near: null }); r.onWorker({ type: 'built', id, req: id, outfit: {} }); }
    assert.ok(![1, 2, 3].some((id) => r.agents.get(id).near), 'nothing is built in the worker\'s message'); r.agents.get(2).pending = false; let frames = 0, most = 0;
    while (r.raising.length && frames < 100) { const t = clock; r.raise(3); for (const q of r.raising) assert.ok(clock - q.st.pendingAt < 10, 'nobody in the queue runs into the time limit'); most = Math.max(most, clock - t); frames++; }
    assert.equal(raiseMs(16), 3); assert.equal(raiseMs(42), 3); assert.equal(raiseMs(300), 20); assert.equal(raiseMs(1e6), 200);
    assert.ok(most <= 4.5, `${most} ms in one frame`); assert.ok(frames >= 9 && frames < 20, `${frames}`); assert.ok(r.agents.get(1).near && r.agents.get(3).near && !r.agents.get(1).pending); assert.equal(r.agents.get(2).near, null); assert.deepEqual(gone, [2]); assert.equal(r.stats.nearBuilds, 2);
    r.agents.set(4, { req: 4, pending: true, near: null }); r.embody = () => ({ object: new THREE.Object3D(), dispose() { gone.push(4); }, buildFor() { throw new Error('no'); } }); r.onWorker({ type: 'built', id: 4, req: 4, outfit: {} }); const w = console.warn; console.warn = () => {}; r.raise(3); console.warn = w; assert.equal(r.agents.get(4).pending, false); assert.ok(r.agents.get(4).retryAt > clock); assert.deepEqual(gone, [2, 4]);
  } finally { performance.now = realNow; }
});
