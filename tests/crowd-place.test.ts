/**
 * Round the movie houses of W 42nd Street, on Eighth Avenue, round bars and in the adult trade nobody can be drawn who might be taken for young (oversight, 31 Dec):
 * nobody under 1.68 m, no smooth face, no hem above 11 cm below the knee. The real setAgents runs with the real plan of each quality level, the real pool, and more and more
 * bodies loaded; every frame each person there is looked up the way they are drawn: own body, borrowed body, stand-in, full body.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { CrowdRenderer } from '../src/characters/crowd/CrowdRenderer';
import { adultTrade, atDeuce, fitsAdultPlace } from '../src/characters/crowd/casting';
import { outfitOf } from '../src/characters/crowd/behind';
import { SMOOTH_HEADS, smoothFace, TALL } from '../src/characters/body/adult';
import { generateAppearance } from '../src/characters/body/appearance';
import { generateOutfit } from '../src/characters/wardrobe/outfit';
import { ONE, personSeed } from '../src/characters/persons';

const people = JSON.parse(fs.readFileSync('public/characters/crowd/pool.json', 'utf8')).people as { i: number; seed: number; archetype: string; sex: number; age: number; headId: string | null; job?: string }[];
const kinds = fs.readdirSync('content/npc_archetypes').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(`content/npc_archetypes/${f}`, 'utf8'))).map((d) => d.id as string).filter((id) => id && !ONE[id.replace(/^npc\./, '')]);
const rand = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** what of somebody is wrong at such a place */
const wrong = (seed: number, archetype: string | undefined, headId: string | null | undefined, o = outfitOf(seed, archetype)) => {
  const a = generateAppearance(seed), out: string[] = []; if (a.stature < TALL - 1e-6) out.push(`${a.stature.toFixed(2)} m`); if (headId ? SMOOTH_HEADS.has(headId) : smoothFace({ sex: a.sex, age: a.age, headId: headId as null })) out.push('a smooth face');
  if (a.sex < 0.5 && (o.bottom.kind === 'shorts' || (o.bottom.kind === 'skirt' && o.bottom.length < 0.11 - 1e-6))) out.push(`${o.bottom.kind} ${(o.bottom.length * 100).toFixed(0)} cm below the knee`); return out.join(', ');
};

class NoWorker { onmessage = null; static posted: any[] = []; postMessage(m: any) { NoWorker.posted.push(m); } terminate() {} }
function crowd(quality: 'low' | 'medium' | 'high' | 'ultra') {
  (globalThis as any).Worker = NoWorker; NoWorker.posted.length = 0;
  const pictures = Promise.resolve(null), r = new CrowdRenderer({ joints: [] } as never, { clips: {} } as never, { max: 400, quality, ground: () => null, baseUrl: '/', pictures, simYaw: true }) as any;
  r.toBuild = []; r.workerReady = true; r.buildTemplates = r.pumpTemplates = () => {};
  if (quality !== 'low') { // as loadPool sets them out: one of the pool a general template, the rest and the jobs in places of their own
    const want = people.filter((p) => p.job || true).slice(0, 200), gen = r.plan.map((p: any, i: number) => (p.kind === 'general' && !p.archetype ? i : -1)).filter((i: number) => i >= 0); let g = 0; r.pool = { people: want };
    want.forEach((p, k) => { let i = !p.job && g < gen.length ? gen[g++] : -1; if (i < 0) { i = r.plan.length; r.plan.push({ kind: p.job === 'npc.beat_cop' ? 'police' : p.job && /vendor|seller/.test(p.job) ? 'vendor' : 'general', archetype: p.job, bare: true }); } r.poolIdx.set(i, k); r.poolTpl[k] = i; }); r.planArch = []; r.planCache.clear(); r.looks = null;
  }
  return r;
}
function ready(r: any, i: number) {
  if (r.templates[i]) return; const s = r.templateSpec(i), app = generateAppearance(s.seed), clip = (name: string, speed: number) => ({ name, speed, cycle: 1, frames: 10, loop: true }), clips = [clip('idle', 0), clip('walk', 1.4), clip('walk_slow', 0.9), clip('run', 3.5), clip('talk', 0)];
  const lod = () => ({ mesh: { visible: false, castShadow: false }, geo: { instanceCount: 0 }, attrs: [0, 1, 2, 3].map(() => new THREE.InstancedBufferAttribute(new Float32Array(1600), 4)), count: 0, tris: 300 });
  r.templates[i] = { index: i, kind: s.kind, archetype: s.arch, bucket: `${s.kind}|${app.sex < 0.5 ? 'f' : 'm'}`, clips, frameBase: 0, clipOff: [0, 10, 20, 30, 40], clipIdx: new Map(clips.map((c, k) => [c.name, k])), lods: [lod(), lod()], appearance: app, outfit: generateOutfit((s.seed ^ 0x5bd1e995) >>> 0, { sex: app.sex, age: app.age, ...s.ctx }), height: app.stature };
  const b = r.templates[i].bucket; for (const m of [r.midSet, r.farSet]) { const l = m.get(b) ?? []; if (l.length < 3) m.set(b, [...l, r.templates[i]]); }
}
for (const quality of ['low', 'medium', 'high', 'ultra'] as const) test(`nobody at an adult place who might be taken for young: ${quality}, while the bodies load and after`, () => {
  const realNow = performance.now, R = rand(7); let clock = 1000; performance.now = () => (clock += 0.01); const bad = new Map<string, number>(); let seen = 0, hidden = 0, asked = 0;
  try {
    const r = crowd(quality), all = r.plan.map((_: unknown, i: number) => i).sort(() => R() - 0.5), street = ['npc.commuter', 'npc.shopper', 'npc.loiterer', 'npc.gc_commuter']; r.setCamera(new THREE.PerspectiveCamera(70, 1.7, 0.1, 500)); const cam = r.camera as THREE.PerspectiveCamera;
    const peds: any[] = []; let id = 1; const bar = { x: -300, z: -300 };
    const add = () => { const u = R(), inBar = u < 0.15, a = inBar ? 'npc.occupant.public_bar' : u < 0.65 ? street[Math.floor(R() * 4)] : kinds[Math.floor(R() * kinds.length)], at = inBar ? [bar.x + R() * 8, bar.z + R() * 8] : u < 0.3 ? [bar.x + (R() - 0.5) * 30, bar.z + (R() - 0.5) * 30] : [-1030 + R() * 560, -1700 + R() * 300]; peds.push({ id: id++, archetype: a, variant: Math.floor(R() * 1e6), x: at[0], y: 0, z: at[1], yaw: R() * 6.28, speed: inBar ? 0 : 1.3 + R() * 1.6, state: inBar ? 'idle' : 'walk', dir: R() * 6.28 }); };
    for (let f = 0; f < 700; f++) {
      clock += 16; if (f % 4 === 0 && f < 400) for (let k = 0; k < 4 && all.length; k++) ready(r, all.pop()!); if (!r.templates.some((t: unknown) => t)) continue;
      for (let i = peds.length - 1; i >= 0; i--) if (R() < 0.004) peds.splice(i, 1); while (peds.length < 160) add(); for (const p of peds) { p.x += Math.sin(p.dir) * p.speed / 60; p.z += Math.cos(p.dir) * p.speed / 60; }
      const w = f % 200 < 150 ? [-880 + (f % 50) * 6, -1550] : [bar.x, bar.z + 12]; cam.position.set(w[0], 1.7, w[1]); cam.rotation.y = f / 30;
      NoWorker.posted.length = 0; r.setAgents(peds);
      const say = (how: string, a: any, why: string) => { if (why) { const k = `${how} ${a.archetype}: ${why}`; bad.set(k, (bad.get(k) ?? 0) + 1); } };
      const there = (a: any) => adultTrade(a.archetype) || atDeuce(a.x, a.z) || Math.hypot(a.x - bar.x - 4, a.z - bar.z - 4) < 15;
      for (const a of peds) {
        const st = r.agents.get(a.id); if (!st || !there(a)) continue; if (st.hide) { hidden++; continue; } seen++;
        const T = r.templates[st.tpl], p = r.personOf(st.tpl), look = (X: any) => { const q = r.personOf(X.index); return wrong(q?.seed ?? X.appearance.seed, q?.archetype, q ? q.headId : null, X.outfit); };
        say(st.tpl === st.want ? 'own' : 'borrowed', a, look(T)); if (!p) for (const [how, X] of [['mid', r.midOf(T, a.variant, st.core)], ['far', r.farOf(T, a.variant, st.core)]] as const) say(how, a, look(X)); if (st.col && !p && st.col[8] < 1) say('far', a, 'made smaller');
      }
      for (const m of NoWorker.posted) if (m.type === 'build') { const a = peds.find((x) => x.id === m.id), st = r.agents.get(m.id); if (a && there(a)) { asked++; const who = r.personOf(st.want); say('full', a, wrong(m.seed, m.archetype, who && who.seed === m.seed ? who.headId : 'x')); } }
    }
  } finally { performance.now = realNow; delete (globalThis as any).Worker; }
  console.log(`${quality}: ${seen} looks at people there, ${asked} full bodies asked for, ${hidden} not drawn yet`); assert.ok(seen > 5000); assert.ok(hidden < seen * 0.25, `${hidden} hidden`); assert.deepEqual([...bad].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`), []);
});
test('the written people of the trade, and enough of the pool for such places', () => {
  for (const id of Object.keys(ONE)) if (adultTrade(`npc.${id}`)) assert.equal(wrong(personSeed(`npc.${id}`, 1), `npc.${id}`, 'x'), '', id);
  const fit = people.filter((p) => !p.job && fitsAdultPlace(p as never)); assert.ok(fit.length >= 40, `${fit.length}`); assert.ok(fit.filter((p) => p.sex < 0.5).length >= 8); for (const p of fit) assert.equal(wrong(p.seed, p.archetype, p.headId), '', `${p.i}`);
});
