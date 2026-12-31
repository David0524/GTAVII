/**
 * Signal heads for the engine's traffic-signal props (docs/requests/sim.md, item 9).
 *
 * The sim decides which junctions are signalised (OSM traffic_signals POIs plus synthesized ones at real
 * grid crossings), so the engine should place heads from this list, not from the raw POIs: a head where
 * the sim has no signal would show a light the cars ignore.
 *
 *  - `signalHeads()` is static (call once after load): one vehicle head per signalised approach arm and
 *    one pedestrian head at each end of each signalised crosswalk.
 *  - `signalStates(out)` fills a Uint8Array, one byte per head, each frame (a function of sim time only,
 *    so it can't drift from what the cars do). Brownouts (`setSignalPower`) read as dark.
 */
import { hyp } from './geom';
import { WalkKind } from './laneFormat';
import type { Network } from './network';
import { PED_SPEED, Sig } from './network';

export const enum SignalState {
  Dark = 0, Red = 1, Yellow = 2, Green = 3,
  DontWalk = 4, DontWalkFlash = 5, Walk = 6,
}

export interface SignalHead {
  /** index into the signalStates array */
  index: number;
  kind: 'vehicle' | 'ped';
  junction: number;
  arm: number;
  /** vehicle: kerb corner on the right of the approach at the stop line; ped: crosswalk end */
  x: number; z: number;
  /** vehicle: the other corner of the approach (one-way avenues also had far-left heads) */
  altX?: number; altZ?: number;
  /** yaw the lenses face (towards approaching drivers / across the crosswalk); heading = (-sin yaw, -cos yaw) */
  faceYaw: number;
  /** stop line centre of the approach (vehicle heads) */
  stopX?: number; stopZ?: number;
  /** street the head governs */
  street: string;
}


export function buildSignalHeads(net: Network): SignalHead[] {
  const g = net.g, out: SignalHead[] = [];
  g.junctions.forEach((J, j) => {
    if (!net.isSignalled(j)) return;
    J.arms.forEach((A, k) => {
      if (A.phase < 0) return;
      const street = net.roadName(A.road);
      const cwId = net.crosswalkOfJunctionArm.get(j * 16 + k);
      const cw = cwId !== undefined && g.walkEdges[cwId].kind === WalkKind.Crosswalk ? g.walkEdges[cwId] : null;
      // vehicle head: from the approach lanes that end here
      const lanes = net.approachLanes.get(j * 16 + k) ?? [];
      if (lanes.length) {
        let sx = 0, sz = 0, dx = 0, dz = 0;
        for (const l of lanes) {
          const p = g.links[l].pts, n = p.length;
          sx += p[n - 2]; sz += p[n - 1];
          const ex = p[n - 2] - p[n - 4], ez = p[n - 1] - p[n - 3], el = hyp(ex, ez) || 1;
          dx += ex / el; dz += ez / el;
        }
        sx /= lanes.length; sz /= lanes.length;
        const dl = hyp(dx, dz) || 1; dx /= dl; dz /= dl;
        const rx = -dz, rz = dx; // right of travel
        let x: number, z: number, ax: number, az: number;
        if (cw) {
          const p = cw.pts, n = p.length;
          const e0 = [p[0], p[1]], e1 = [p[n - 2], p[n - 1]];
          const r0 = (e0[0] - sx) * rx + (e0[1] - sz) * rz;
          [x, z] = r0 > 0 ? e0 : e1; [ax, az] = r0 > 0 ? e1 : e0;
        } else {
          const w = g.links[lanes[0]].width * lanes.length / 2 + 3.4;
          x = sx + rx * w; z = sz + rz * w; ax = sx - rx * w; az = sz - rz * w;
        }
        out.push({ index: out.length, kind: 'vehicle', junction: j, arm: k, x, z, altX: ax, altZ: az, faceYaw: Math.atan2(dx, dz), stopX: sx, stopZ: sz, street });
      }
      // pedestrian heads at both ends of the crosswalk across this arm, facing across
      if (cw) {
        const p = cw.pts, n = p.length;
        const ends: [number, number, number, number][] = [[p[0], p[1], p[n - 2], p[n - 1]], [p[n - 2], p[n - 1], p[0], p[1]]];
        for (const [x, z, ox, oz] of ends) {
          // lenses face the people waiting at the other end: heading from the far end towards this one
          out.push({ index: out.length, kind: 'ped', junction: j, arm: k, x, z, faceYaw: Math.atan2(-(x - ox), -(z - oz)) + Math.PI, street });
        }
      }
    });
  });
  return out;
}

function headState(net: Network, h: SignalHead, t: number): SignalState {
  if (!net.isSignal(h.junction)) return SignalState.Dark;
  const ph = net.g.junctions[h.junction].arms[h.arm].phase;
  const s = net.phaseState(h.junction, ph, t);
  if (h.kind === 'vehicle') return s === Sig.Green ? SignalState.Green : s === Sig.Yellow ? SignalState.Yellow : SignalState.Red;
  const left = net.walkLeft(h.junction, h.arm, t); if (left <= 0) return SignalState.DontWalk;
  return left >= clearance(net, h) ? SignalState.Walk : SignalState.DontWalkFlash;
}
/** seconds to green a walker needs to start across: the crossing plus 2 s */
const clearance = (net: Network, h: SignalHead) => net.walkLen[net.crosswalkOfJunctionArm.get(h.junction * 16 + h.arm)!] / PED_SPEED + 2;

/**
 * Writes the state of every head, one byte each at its index. Between two changes of a junction's lights its heads keep
 * their bytes, so each junction is worked out again only when its next change is due, when a brownout changes the dark
 * set, or when time goes back. Around a change (within EPS, where rounding decides which side t falls on) it is worked
 * out every call, so the bytes are always those of a full pass.
 */
export class SignalWriter {
  private readonly state: Uint8Array;
  private readonly groups: { heads: SignalHead[]; until: number }[] = [];
  private t = NaN; private version = -1;
  /** the earliest `until` of all groups */
  private due = -Infinity;
  constructor(readonly net: Network, heads: readonly SignalHead[]) {
    const byJ = new Map<number, SignalHead[]>(); let n = 0;
    for (const h of heads) { n = Math.max(n, h.index + 1); const l = byJ.get(h.junction); if (l) l.push(h); else byJ.set(h.junction, [h]); }
    this.state = new Uint8Array(n);
    for (const hs of byJ.values()) this.groups.push({ heads: hs, until: -Infinity });
  }
  /** `out` holds at least one byte per head. */
  write(t: number, out: Uint8Array) {
    const net = this.net, version = net.dark.version;
    const all = version !== this.version || !(t >= this.t);
    if (all || !(t < this.due)) {
      const eps = Math.max(1e-6, Math.abs(t) * 1e-12);
      let due = Infinity;
      for (const g of this.groups) {
        if (all || !(t < g.until)) this.refresh(g, t, eps);
        if (!(g.until >= due)) due = g.until;
      }
      this.due = due; this.version = version;
    }
    this.t = t;
    out.set(this.state);
  }
  private refresh(g: { heads: SignalHead[]; until: number }, t: number, eps: number) {
    const net = this.net; let left = Infinity;
    for (const h of g.heads) {
      this.state[h.index] = headState(net, h, t);
      if (!net.isSignal(h.junction)) continue; // dark until the dark set changes
      const ph = net.g.junctions[h.junction].arms[h.arm].phase; if (ph < 0) continue; // no phase: never changes
      left = Math.min(left, net.steadyFor(h.junction, ph, t, eps, h.kind === 'ped' ? clearance(net, h) : undefined));
      if (h.kind === 'ped') for (const f of net.walkToo.get(h.junction * 16 + h.arm) ?? []) left = Math.min(left, net.steadyFor(h.junction, f, t, eps, clearance(net, h)));
    }
    g.until = left > 0 ? t + left - eps : t;
  }
}
