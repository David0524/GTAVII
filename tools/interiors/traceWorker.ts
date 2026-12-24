import { parentPort, workerData } from 'node:worker_threads';
import { gather, type Scene } from './trace';
const { S, sites } = workerData as { S: Scene; sites: Float32Array };
// sites are dealt out in blocks, so near and far, lit and dark ones mix evenly over the threads
parentPort!.on('message', (m: { mode: 'direct' | 'bounce'; rays: number; list: Int32Array; prev: Float32Array; out: Float32Array; seed: number; bad?: Float32Array; dir?: Float32Array; next: Int32Array }) => {
  const N = m.list.length, B = 512; for (;;) { const k = Atomics.add(m.next, 0, 1) * B; if (k >= N) break; gather(S, sites, m.list, k, Math.min(N, k + B), m.mode, m.rays, m.prev, m.out, m.seed + k, m.bad, m.dir); }
  parentPort!.postMessage('done');
});
