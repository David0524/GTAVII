/**
 * Do lamp shadows jump while one moves? Replays the choice of maps (src/render/own/lampPick.ts) at 60 frames a second with the city's real lamps:
 * npx tsx tools/engine/drive.mts. Reported: the largest step a lamp's shadow makes in one frame, how near a lamp was when its shadow began to come or
 * go, and the largest step of the shadows of people and cars.
 */
import fs from 'node:fs'; import { setTerrainData } from '../../src/shared/terrain'; import { placeStreetLights } from '../../src/world/StreetLights'; import { nearestLamps } from '../../src/render/lampSpots'; import { freeLive, freeSlot, nextMap, stepLive, stepMaps } from '../../src/render/own/lampPick';
const t = fs.readFileSync('public/data/terrain.bin'); setTerrainData(t.buffer.slice(t.byteOffset, t.byteOffset + t.byteLength) as ArrayBuffer);
const poles = placeStreetLights(JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8'))), lamps = poles.map((p) => ({ x: p.x - Math.sin(p.yaw) * 2.45, y: p.y + 8.38, z: p.z - Math.cos(p.yaw) * 2.45, ax: 0, az: 0, kind: 0 as const, jitter: 0 }));
const drive = (name: string, from: [number, number], to: [number, number], kmh: number, maps: number, live: number, redraw: number) => {
  const L = Math.hypot(to[0] - from[0], to[1] - from[1]), v = kmh / 3.6, dt = 1 / 60, slots = Array.from({ length: maps }, freeSlot), lives = Array.from({ length: live }, freeLive); let want: number[] = [], clock = 0, step = 0, comes = 1e9, goes = 1e9, jump = 0, late = 0, frames = 0; const was = new Map<number, number>(); let liveWas = new Map<number, number>();
  for (let s = 0, f = 0; s < L; s += v * dt, f++) {
    const x = from[0] + ((to[0] - from[0]) * s) / L, z = from[1] + ((to[1] - from[1]) * s) / L, far = (id: number) => Math.hypot(lamps[id].x - x, lamps[id].z - z);
    if ((clock -= dt) <= 0) { clock = 0.25; want = nearestLamps(lamps, x, z, maps, 120); } stepMaps(slots, want, dt); const k = nextMap(slots, want, f, 20); if (k >= 0) { slots[k].drawn = true; slots[k].age = 0; }
    const near = want.filter((id) => far(id) < 45).map((id) => slots.findIndex((q) => q.id === id && q.drawn)).filter((q) => q >= 0).slice(0, live); for (const m of lives) if (m.of >= 0 && !slots[m.of].drawn) Object.assign(m, freeLive()); stepLive(lives, near, redraw, dt);
    const now = new Map(lives.filter((m) => m.of >= 0).map((m) => [slots[m.of].id, m.fade]));
    if (f > 180) { frames++;
      for (const q of slots) if (q.id >= 0) { const b = was.get(q.id); if (b !== undefined) { step = Math.max(step, Math.abs(q.fade - b)); if (b === 0 && q.fade > 0) comes = Math.min(comes, far(q.id)); if (b === 1 && q.fade < 1) goes = Math.min(goes, far(q.id)); } }
      for (const id of new Set([...now.keys(), ...liveWas.keys()])) jump = Math.max(jump, Math.abs((now.get(id) ?? 0) - (liveWas.get(id) ?? 0))); if (want.slice(0, 4).some((id) => (slots.find((q) => q.id === id)?.fade ?? 0) < 1)) late++; }
    liveWas = now;
    was.clear(); for (const q of slots) if (q.id >= 0) was.set(q.id, q.fade); }
  const m = (d: number) => (d > 1e8 ? 'never' : `${d.toFixed(0)} m`); console.log(`${name.padEnd(34)} largest step ${step.toFixed(3)} | shadow comes at ${m(comes)}, goes at ${m(goes)} | movers' largest step ${jump.toFixed(3)} | one of the nearest 4 not fully there: ${((100 * late) / frames).toFixed(1)}% of frames`);
};
const TIERS: [string, [number, number, number]][] = [['High', [24, 4, 2]], ['Ultra', [28, 6, 3]], ['Medium', [12, 2, 1]]];
for (const [tier, a] of TIERS) { drive(`${tier}, walk down Fifth, 5 km/h`, [-20, -500], [-20, -100], 5, ...a); drive(`${tier}, drive down Fifth, 50 km/h`, [-20, -1500], [-20, -30], 50, ...a); drive(`${tier}, W 23rd, 100 km/h`, [-1300, -31], [200, -31], 100, ...a); }
