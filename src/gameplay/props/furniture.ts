import type { PropType } from './props';

/**
 * The city's street furniture as gameplay props (request 6: the pipeline's public/data/furniture.json,
 * `items: [type, x, z, yaw][]`, the same file the engine's StreetFurniture draws).
 *
 *  - Call boxes and payphones are report points city-wide from the start: a witness anywhere can run to
 *    the nearest one, whether or not the player is near it.
 *  - The breakable props themselves (collider, cover, fire fuel, hit points) stream in around the player:
 *    within STREAM.radius they exist, past STREAM.drop they are dropped (a dropped broken prop comes back
 *    whole, as RESET_TIME would have done). The set is recomputed when the player has moved STREAM.rescan m.
 *  - Bus-stop poles are not props.
 */
export type FurnitureItem = [string, number, number, number];
export const FURNITURE_TYPE: Record<string, PropType | null> = {
  callbox: 'call_box', payphone: 'phone_booth', hydrant: 'hydrant', mailbox: 'mailbox', meter: 'parking_meter',
  newsstand: 'newsstand', trash: 'trash_can', busstop: null,
};
export const STREAM = { radius: 150, drop: 210, rescan: 25 } as const;

export interface FurnitureSpec { id: string; type: PropType; x: number; z: number; yaw: number }

export class FurnitureStream {
  readonly specs: FurnitureSpec[] = [];
  readonly live = new Set<string>();
  private lastX = Infinity; private lastZ = Infinity;
  constructor(items: FurnitureItem[]) {
    items.forEach(([kind, x, z, yaw], i) => {
      const type = FURNITURE_TYPE[kind]; if (!type) return;
      this.specs.push({ id: `furn.${kind}.${i}`, type, x, z, yaw });
    });
  }
  /** the report points (call boxes and payphones), registered once for the whole city */
  reportPoints() { return this.specs.filter((s) => s.type === 'call_box' || s.type === 'phone_booth'); }
  /** Returns what to add and drop for a player at (px, pz); nothing until the player has moved STREAM.rescan m. */
  update(px: number, pz: number, force = false): { add: FurnitureSpec[]; drop: string[] } {
    if (!force && Math.hypot(px - this.lastX, pz - this.lastZ) < STREAM.rescan) return { add: [], drop: [] };
    this.lastX = px; this.lastZ = pz;
    const add: FurnitureSpec[] = [], drop: string[] = [];
    const r2 = STREAM.radius ** 2, d2 = STREAM.drop ** 2;
    for (const s of this.specs) {
      const q = (s.x - px) ** 2 + (s.z - pz) ** 2;
      if (q <= r2 && !this.live.has(s.id)) { this.live.add(s.id); add.push(s); }
      else if (q > d2 && this.live.has(s.id)) { this.live.delete(s.id); drop.push(s.id); }
    }
    return { add, drop };
  }
}
