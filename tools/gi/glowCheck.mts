/** Checks the bake worker's rectangle lights on a bare floor (tests/giGlow.test.ts): prints E on the floor under a 9 x 5 m underside 3.5 m up, the exact value, above it and to the side. */
import { Worker } from 'node:worker_threads';
import { buildBvh } from './bvh';
import { makeTable } from './surfels';
const sF = (n: number) => new Float32Array(new SharedArrayBuffer(n * 4)), sU = (n: number) => new Uint8Array(new SharedArrayBuffer(n));
const P = Float32Array.from([-40, 0, -40, -40, 0, 40, 40, 0, 40, 40, 0, -40]), I = Uint32Array.from([0, 1, 2, 0, 2, 3]), H = 3.5, a = 4.5, b = 2.5;
const pts = [[0, 0, 0], [0, 6, 0], [7, 0, 0]], ns = pts.length, sPoints = sF(ns * 24), sCount = sU(ns).fill(1), normal = sF(6); for (let t = 0; t < 2; t++) normal[t * 3 + 1] = 1;
pts.forEach(([x, y, z], i) => sPoints.set([x, y, z, 0, 1, 0], i * 24)); sPoints[24 + 4] = -1; // the second one hangs above the rectangle, facing down at its back
const shared = { bvh: buildBvh(P, I), flags: sU(2), normal, table: makeTable(8, [-9, 9, -9, 9, 14]), sPoints, sCount, sLeaf: sU(ns), hits: new Int32Array(new SharedArrayBuffer(ns * 512 * 4)), surfelRays: 512, sSky: sF(ns), sSun: sF(0), suns: [], sLamp: sF(ns * 3), lamps: [], sShop: sF(ns * 3), shops: [[0, H, 0, a, 0, 0, 0, 0, b, 0, -1, 0, 1, 1, 1]], sOut: sF(0), sPrev: sF(0), direct: sF(0), albedo: sF(ns * 3), layers: 0, missOut: [], pPos: sF(0), probeRays: 1, pSky: sF(0), pA: sF(0), pB: sF(0), pC: sF(0), pValid: sU(0) };
const w = new Worker(new URL('./worker.mts', import.meta.url), { workerData: shared });
await new Promise<void>((res, rej) => { w.on('error', rej); w.on('message', () => res()); w.postMessage({ kind: 'surfels', a: 0, b: ns }); }); await w.terminate();
// E under the middle of a 2a x 2b rectangle at height H, radiance 1: four corner terms (Lambert)
const A = a / H, B = b / H, corner = (A / Math.hypot(1, A)) * Math.atan(B / Math.hypot(1, A)) + (B / Math.hypot(1, B)) * Math.atan(A / Math.hypot(1, B)), fade = (1 - (H * H) / 225) ** 2;
console.log(JSON.stringify({ under: shared.sShop[0], exact: 4 * 0.5 * corner * fade, above: shared.sShop[3], side: shared.sShop[6] }));
