/**
 * Nobody walks without a head (oversight, 25 Dec: a man on W 30th St, High). A body made for a scanned head has no head of its own, so it must only ever be
 * put together with that head. Five minutes of a churning street run through the real near ring (requests, head loads, answers, upgrades, people leaving and
 * coming back), with a slow worker and slow, sometimes evicted heads; every body that would appear is counted.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { CrowdRenderer } from '../src/characters/crowd/CrowdRenderer';
import { crowd, street } from './perfCrowdAgents.test';

test('five minutes of coming and going: no body without its head', async () => {
  const realNow = performance.now; let clock = 1000; performance.now = () => clock; const R = Math.random;
  let rs = 7; const rnd = () => { rs = (Math.imul(rs, 1103515245) + 12345) >>> 0; return (rs >>> 8 & 0xffffff) / 0x1000000; };
  try {
    const c = crowd(CrowdRenderer), s = street(5), jobs: { at: number; m: any }[] = [], loads: { at: number; go: () => void }[] = []; let bodies = 0, headless = 0, wrong = 0;
    c.r.reqNo = 0; c.r.stats.nearStale = 0; c.r.stats.headRebuilds = 0; c.r.stats.nearUpgrades = 0; c.r.stats.nearFailed = 0; c.r.object = new THREE.Group(); c.r.cloth = true; c.r.getGround = () => null; c.r.garments = null;
    c.r.heads = { always: (a: { seed: number }) => (a.seed % 5 ? `head_${a.seed % 7}` : null), load: (id: string) => new Promise((res) => loads.push({ at: clock + 50 + rnd() * 3000, go: () => res({ id, meta: { landmarks: [], face: {}, neckRing: [], heads: 1 } }) })) };
    c.r.worker.postMessage = (m: any) => { if (m.type === 'build') jobs.push({ at: clock + (rnd() < 0.35 ? 12000 + rnd() * 26000 : 80 + rnd() * 2500), m }); };
    c.r.embody = (m: any, head: { id: string } | null, lod: number) => { bodies++; if (m.head && !head) headless++; if (!m.head && head) wrong++; if (m.head && head && m.made !== head.id) wrong++; return { object: new THREE.Object3D(), stats: { draws: 1, tris: 9 }, appearance: m.appearance, outfit: m.outfit, lod, left: 1 + Math.floor(rnd() * 25), buildFor() { return --this.left <= 0; }, setGround() {}, setCarried() {}, setLocomotion() {}, animator: { play: () => Promise.resolve(), stop() {} }, holdProp() {}, setDrunk() {}, setFace() {}, lookAt() {}, update() {}, dispose() {}, jointWorld: () => new THREE.Vector3() }; };
    const made = new Map<any, string>();
    // twenty of the walkers go up and down past the near ring's edge: they leave it and come back while something is still being built for them
    const back = Array.from({ length: 20 }, (_, k) => ({ id: 9000 + k, archetype: 'npc.commuter', variant: k, x: 0, y: 0, z: 0, yaw: 0, speed: 1.4, state: 'walk' }));
    for (let f = 0; f < 300 * 10; f++) {
      clock += 100; back.forEach((p, k) => { const t = f / 10 + k * 7; p.x = Math.sin(k * 2.4) * (9 + 8 * Math.sin(t / (2 + k * 0.15))); p.z = -Math.abs(Math.cos(k * 2.4)) * (9 + 8 * Math.sin(t / (2 + k * 0.15))) - 1; }); c.r.setAgents([...back, ...s.step()]);
      for (let i = loads.length - 1; i >= 0; i--) if (loads[i].at <= clock) { loads[i].go(); loads.splice(i, 1); } await Promise.resolve(); await Promise.resolve();
      for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].at <= clock) { const { m } = jobs[i]; jobs.splice(i, 1); c.r.onWorker({ type: 'built', id: m.id, req: m.req, asm: {}, head: m.head ? {} : null, made: m.head ? c.r.agents.get(m.id)?.headId : null, appearance: { seed: m.seed, sex: 0, skin: { tone: 0 }, hair: { style: 'short' } }, outfit: {} }); }
      for (const [, st] of c.r.agents) if (st.near && !made.has(st.near)) made.set(st.near, st.headId ?? '');
    }
    console.log(`${bodies} bodies in five minutes, ${c.r.stats.nearStale} late answers thrown away, ${headless} without a head`); assert.ok(bodies > 100, `${bodies}`); assert.equal(headless, 0); assert.equal(wrong, 0); assert.equal(c.r.stats.nearFailed, 0); assert.ok(c.r.stats.nearBuilds > 60, `${c.r.stats.nearBuilds} whole`); assert.ok(c.r.stats.nearStale > 0);
  } finally { performance.now = realNow; Math.random = R; }
});
