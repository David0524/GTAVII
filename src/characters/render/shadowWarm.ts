/**
 * The engine's shadow-pass warm-up hook (engine 3ff1631b: queueShadowWarm in src/render/warmup.ts). The engine hands it to
 * the factory (factory.setShadowWarm); characters call shadowWarm(root) on every new body root before it is shown, so
 * its Physical / SSS / hair shadow programs link behind the frame instead of on its first drawn frame (PERF soak:
 * 311 and 378 ms late frames on crowd first draws). A no-op until set.
 */
import type * as THREE from 'three/webgpu';

let hook: ((root: THREE.Object3D) => void) | null = null;
export function setShadowWarmHook(fn: ((root: THREE.Object3D) => void) | null) { hook = fn; }
export function shadowWarm(root: THREE.Object3D) { try { hook?.(root); } catch { /* never let a warm-up fail a spawn */ } }
