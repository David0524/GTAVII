import * as THREE from 'three/webgpu';
import { webgl2AfterLoss } from './graphicsLoss';
import { loopLights } from '../render/lightLoop';

export interface RendererInfo { renderer: THREE.WebGPURenderer; backend: 'webgpu' | 'webgl2' }

type Limits = Record<string, number>;
const WANTED: Limits = { maxInterStageShaderVariables: 16, maxVertexBuffers: 8 }; // WebGPU's defaults

/** The limits worth asking for: only where the adapter offers more than the default (asking for more than it has fails).
 *  The two-sided garment shader needs 17 varyings with front_facing; at the default 16 its pipeline failed, and on a
 *  synchronous build WebGPU then threw the whole scene pass away (PERF and oversight, 23 Dec). */
export function limitsToRequest(have: Partial<Limits> | undefined): Limits {
  const out: Limits = {};
  for (const [k, base] of Object.entries(WANTED)) if ((have?.[k] ?? 0) > base) out[k] = have![k]!;
  return out;
}
async function adapterLimits(): Promise<Limits> {
  try {
    const gpu = (navigator as unknown as { gpu: { requestAdapter(o: object): Promise<{ limits: Limits } | null> } }).gpu;
    return limitsToRequest((await gpu.requestAdapter({ powerPreference: 'high-performance' }))?.limits);
  } catch { return {}; }
}

/** WebGL2 was asked for (?webgl=1), or this session lost its graphics before play and moved to it. */
export const webglForced = () => new URLSearchParams(location.search).has('webgl') || webgl2AfterLoss();

/** WebGPU first; WebGL2 backend when WebGPU is unavailable or ?webgl=1 is set. */
export async function createRenderer(container: HTMLElement, pixelRatio: number, opts: { timestamps?: boolean } = {}): Promise<RendererInfo> {
  const params = new URLSearchParams(location.search);
  const forceWebGL = webglForced() || !('gpu' in navigator);
  // GPU timestamps for the device perf report (?hud=1 or ?gpu=1); WebGPU only where 'timestamp-query' exists
  const trackTimestamp = (params.get('hud') === '1' || params.get('gpu') === '1' || params.has('bench')) && params.get('gpu') !== '0' || !!opts.timestamps; // ?bench also times passes // ?gpu=0: A/B the query cost
  const requiredLimits = forceWebGL ? {} : await adapterLimits();
  const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL, powerPreference: 'high-performance', trackTimestamp, requiredLimits });
  await renderer.init();
  if (params.get('lights') === 'loop') loopLights(renderer);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia("(pointer: coarse)").matches ? 1.5 : 2) * pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);
  const backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'webgpu' : 'webgl2';
  return { renderer, backend };
}
