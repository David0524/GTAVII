/**
 * The renderer's own state at the start of a frame. three keeps the render target, the MRT set and the call depth on the
 * renderer. If a pass throws, or an async compile is interrupted, they stay as they were, and the next frame's final
 * picture goes into the scene pass's target instead of the canvas: the game runs on, the picture doesn't move.
 *
 * An async compile holds its own state on the renderer while it builds a shader. three steps out of it when it yields, but
 * not while it waits for a shader another compile is building: frames drawn meanwhile took the compile's MRT set and call
 * depth. draw() steps out for the frame and goes back in afterwards, as three's own yield does.
 *
 * Stepping out also puts back the target and MRT set the compile was STARTED with. PostFX.compileForFrame starts one with
 * the scene pass's target set, so that the programs match the frame's: from then on every yield left that target set, and
 * the picture froze with the game running (23 Dec: parked cars promoted near the player, WebGPU and WebGL with parallel
 * compile). Between renders nothing is set, so that is what a yield leaves now.
 */
import type * as THREE from 'three/webgpu';

type State = { getRenderTarget(): unknown; setRenderTarget(t: null): void; getMRT(): unknown; setMRT(m: null): void; _callDepth?: number; _precompilationState?: unknown; _finishPreCompile?(): void; _beginPreCompile?(s: unknown): void };

export interface FrameStateGuard { draw(f: () => void): void; stats: { target: number; mrt: number; depth: number; paused: number } }

/** Draw a frame through draw(): an async compile under way is paused for it, and whatever is not at rest is reset. */
export function frameStateGuard(renderer: THREE.WebGPURenderer, log: (m: string) => void = (m) => console.warn(m)): FrameStateGuard {
  const r = renderer as unknown as State, stats = { target: 0, mrt: 0, depth: 0, paused: 0 }, rest = r._callDepth;
  const finish = r._finishPreCompile;
  if (finish) r._finishPreCompile = function () { finish.call(r); if (r._callDepth === rest) { r.setRenderTarget(null); r.setMRT(null); } };
  const clean = () => {
    const t = r.getRenderTarget(), m = r.getMRT(), d = r._callDepth;
    if (t) { stats.target++; r.setRenderTarget(null); if (stats.target <= 3) log(`[render] a render target was left set (${(t as { texture?: { name?: string } }).texture?.name || 'unnamed'}); reset`); }
    if (m) { stats.mrt++; r.setMRT(null); }
    if (rest !== undefined && d !== rest) { stats.depth++; r._callDepth = rest; if (stats.depth <= 3) log(`[render] the call depth was left at ${d}; reset`); }
  };
  return {
    stats,
    draw(f) {
      const compile = r._precompilationState ?? null;
      if (compile) { stats.paused++; r._finishPreCompile!(); }
      clean();
      try { f(); } finally { if (compile) r._beginPreCompile!(compile); }
    },
  };
}
