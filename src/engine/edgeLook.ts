/**
 * Before a leap over a shaft the camera looks down into it. From behind his back a roof edge and the lower roof beyond it are one dark plane (M8: the shaft
 * beside the Arden, 16 m deep, could not be seen from anywhere on the run-up), and a fall kills. The nearer he comes, facing it, the more the view tilts;
 * over on the other side it comes back up. Who looks round himself keeps his own view for a while. Pure: main.ts asks it once a frame.
 */
type V3 = readonly number[];
export interface Gap { kind?: string; a: V3; b: V3; /** how long the edge is, along it (m) */ w?: number }
/** the tilt right at the edge (rad); from how far off it begins and where it is whole (m from the take-off mark); how fast it comes and goes (1/s); how long a player's own look holds (s) */
export const TILT = 0.95, FROM = 6, FULL = 1.6, RATE = 4.5, OWN = 2.5;
/** no camera looks further down than this (ThirdPersonCamera's own limit) */
const LOWEST = -1.1;

/** 0..1: how much the drop before him matters now. `yaw`: the camera's (0 looks up -z) */
export function edgeAhead(p: { x: number; y: number; z: number }, yaw: number, g: Gap): number {
  const dx = g.b[0] - g.a[0], dz = g.b[2] - g.a[2], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, rx = p.x - g.a[0], rz = p.z - g.a[2], on = rx * ux + rz * uz, off = Math.abs(rx * uz - rz * ux);
  if (off > (g.w ?? 4) / 2 || on > L || on < -FROM || p.y < Math.min(g.a[1], g.b[1]) - 0.6 || p.y > g.a[1] + 3 || (-Math.sin(yaw)) * ux + (-Math.cos(yaw)) * uz < 0.5) return 0;
  return on >= -FULL ? 1 : (on + FROM) / (FROM - FULL);
}

export function createEdgeLook() {
  let added = 0, own = 0;
  return {
    get added() { return added; },
    /** what to add to the camera's pitch this frame. `looked`: seconds since the player moved the camera himself; `pitch`: the camera's as it is */
    update(dt: number, looked: number, p: { x: number; y: number; z: number }, yaw: number, gaps: readonly Gap[] | null | undefined, pitch = 0): number {
      own = Math.max(0, own - dt); if (looked < 0.1) { own = OWN; added = 0; return 0; } // his own look: it stays as he has it, and nothing is taken back later
      let want = 0; if (own <= 0 && gaps) for (const g of gaps) if (g.kind === 'roof_gap') want = Math.max(want, edgeAhead(p, yaw, g));
      const to = Math.min(0, Math.max(-TILT * want, LOWEST - (pitch - added))), next = added + (to - added) * (1 - Math.exp(-RATE * dt)), d = Math.abs(next) < 1e-4 && want === 0 ? -added : next - added; added += d; return d || 0;
    },
  };
}
