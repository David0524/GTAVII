import * as THREE from 'three/webgpu';
import type { ModelSpec } from './gen/spec';
import type { GeneratedModel } from './gen/body';
import { CAR_FLOOR, COACH_DOOR, CUSHION_DOWN, PASSENGER, stepRange } from './gen/body';
import { SLOTS } from './gen/builder';

/**
 * Where a body and its hands go to get in and out, per seat, measured on the modeled car (docs/VEHICLES_DOORS.md).
 * Everything is in the car's own space: +x is its right, y is up from the road at rest, and it faces -z.
 * `vehicle.object.localToWorld(...)` turns a point into the world; `handleAt` gives a point on the door as it swings.
 */
export type P3 = [number, number, number];
export interface DoorData {
  seat: 'driver' | 'passenger' | 'rearLeft' | 'rearRight';
  side: 'left' | 'right';
  /**
   * hinged: a door that swings (Vehicle.setDoor). open: a doorway without a door (walk-in vans). folding: a coach's front
   * door, two leaves that turn inward together (setDoor too; everyone gets on there, the driver included). none: no way in.
   */
  kind: 'hinged' | 'open' | 'folding' | 'none';
  /** The hinge line (vertical, at its middle height) and the most it opens, radians. The rear edge swings outward. */
  hinge: P3; maxOpen: number;
  /** The outside pull, door shut: the middle of the grip. */
  handle: P3;
  /** The inside pull, door shut. */
  pull: P3;
  /** The doorway: front and rear edge (z), the sill's top (y), the height under the roof (y), and how far out the skin is (|x|). */
  opening: { z0: number; z1: number; sill: number; top: number; x: number };
  /** Where to stand to open it, on the road, facing the car: behind the door's swing. */
  stand: P3;
  /** The hip joint of someone seated, facing ahead (-z), and the cushion's top under it. */
  hip: P3; cushion: number;
  /** Where the soles rest, left and right: on the pedals for the driver, on the floor for the others. */
  feet: [P3, P3]; floor: number;
}

/** The angle of a fully open door (Vehicle.updateDoors: setDoor's 0..1 times this). */
export const DOOR_SWING = 1.22;
/** A door's rotation about its hinge at fully open, signed. */
export const doorTurn = (d: { side: 1 | -1; turn?: number }) => d.turn ?? d.side * DOOR_SWING;
const CHROME = SLOTS.indexOf('chrome');

/** The grip's middle, found on the door's own chrome: the outermost piece below the belt, in the door's rear third. */
function grip(geo: THREE.BufferGeometry, side: 1 | -1, z0: number, z1: number, belt: number): P3 | null {
  const p = geo.getAttribute('position'), ix = geo.index!, seen: number[] = [];
  let out = 0;
  for (const g of geo.groups) if (g.materialIndex === CHROME) for (let k = g.start; k < g.start + g.count; k++) {
    const i = ix.getX(k), y = p.getY(i), z = p.getZ(i);
    if (y > belt - 0.035 || y < belt - 0.13 || z < z1 - 0.32 || z > z1 - 0.02 || z < z0) continue;
    seen.push(i); out = Math.max(out, p.getX(i) * side);
  }
  const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
  for (const i of seen) if (p.getX(i) * side > out - 0.012) { const y = p.getY(i), z = p.getZ(i); lo[0] = Math.min(lo[0], y); hi[0] = Math.max(hi[0], y); lo[1] = Math.min(lo[1], z); hi[1] = Math.max(hi[1], z); }
  return seen.length ? [side * out, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2] : null;
}

/** A coach: one doorway for all, up two steps at the front right. */
function coachData(spec: ModelSpec, g: GeneratedModel): DoorData[] {
  const [a, c] = g.doors, z0 = a.z0, z1 = c.z1, zm = (z0 + z1) / 2, x = a.hinge[0], floor = COACH_DOOR.floor;
  return (['driver', 'passenger'] as const).map((seat) => {
    const hip: P3 = [...spec.seats[seat]];
    return {
      seat, side: 'right', kind: 'folding', hinge: [...a.hinge] as P3, maxOpen: a.turn!,
      handle: [x - COACH_DOOR.well - 0.03, 1.35, z1 + 0.05], pull: [x - 0.05, 1.05, (a.z0 + a.z1) / 2], // the pole beside the steps; the push bar
      opening: { z0, z1, sill: COACH_DOOR.step, top: g.doors[0].hinge[1] * 2 - COACH_DOOR.step, x },
      stand: [x + 0.5, 0, zm], hip, cushion: hip[1] - 0.05,
      feet: [[hip[0] - 0.1, floor, hip[2] - 0.5], [hip[0] + 0.1, floor, hip[2] - 0.5]], floor,
    };
  });
}

export function doorData(spec: ModelSpec, g: GeneratedModel): DoorData[] {
  if (g.doors[0]?.turn !== undefined) return coachData(spec, g);
  const car = PASSENGER.has(spec.cls), step = stepRange(spec), d = spec.seats.driver, mid = spec.sF + spec.wheelbase / 2;
  const four = car && spec.cls !== 'coupe';
  const floor = car ? spec.sillY + CAR_FLOOR : step ? spec.sillY + 0.3 : spec.sillY + 0.055;
  const seats: DoorData['seat'][] = four ? ['driver', 'passenger', 'rearLeft', 'rearRight'] : ['driver', 'passenger'];
  return seats.map((seat) => {
    const rear = seat === 'rearLeft' || seat === 'rearRight';
    const hip: P3 = rear ? [(seat === 'rearLeft' ? -1 : 1) * Math.abs(d[0]), d[1], d[2] + 0.95] : [...spec.seats[seat as 'driver' | 'passenger']];
    const sx: 1 | -1 = hip[0] < 0 ? -1 : 1;
    let door: GeneratedModel['doors'][number] | null = null, bd = Infinity;
    for (const x of g.doors) if (x.side === sx) { const dz = hip[2] < x.z0 ? x.z0 - hip[2] : hip[2] > x.z1 ? hip[2] - x.z1 : 0; if (dz < bd) { bd = dz; door = x; } }
    // one door per side on a two-door's front row only; a rear row without a door of its own climbs past the front seat
    const z0 = door?.z0 ?? (step ? step[0] - mid : hip[2] - 0.55), z1 = door?.z1 ?? (step ? step[1] - mid : hip[2] + 0.45), x = g.halfW;
    const handle = (door && grip(door.geo, sx, z0, z1, spec.beltY)) ?? [sx * (x + 0.01), spec.beltY - 0.07, z1 - 0.16];
    const pedalZ = car ? hip[2] - 0.48 : hip[2] - 0.55;
    const drv = seat === 'driver', footX = drv ? [-0.13, 0.08] : [-0.1, 0.1];
    const ankle = rear ? hip[2] - 0.42 : drv ? pedalZ : hip[2] - 0.5;
    return {
      seat, side: sx < 0 ? 'left' : 'right', kind: door ? 'hinged' : step ? 'open' : 'none',
      hinge: door ? [...door.hinge] as P3 : [sx * x, (spec.sillY + spec.beltY) / 2, z0], maxOpen: door ? DOOR_SWING : 0,
      handle, pull: [sx * (Math.abs(handle[0]) - 0.12), spec.beltY - 0.07, hip[2] - 0.35],
      opening: { z0, z1, sill: spec.sillY, top: spec.gh.roofY - 0.06, x },
      stand: [sx * (x + 0.45), 0, z1 + 0.1], hip, cushion: car ? hip[1] - CUSHION_DOWN : hip[1] - 0.05,
      feet: footX.map((fx) => [hip[0] + fx, floor, ankle] as P3) as [P3, P3], floor,
    };
  });
}

/** A point on a door (its shut place, car space) with the door `open` of the way (0..1). */
export function onDoor(d: DoorData, p: Readonly<P3>, open: number): P3 {
  const a = (d.side === 'right' ? 1 : -1) * open * d.maxOpen, x = p[0] - d.hinge[0], z = p[2] - d.hinge[2], c = Math.cos(a), s = Math.sin(a);
  return [d.hinge[0] + x * c + z * s, p[1], d.hinge[2] - x * s + z * c];
}
