import type { VendorProps, VendorView } from '../vehicles';
import { onFilmGround, type FilmGround } from '../shared/filmGround';
import { VENDOR_SPECS, type VendorPropId } from '../vehicles/props/vendorModels';

/**
 * The street vendors' carts and stands. The sim keeps the vendors and gameplay sells their goods; the carts themselves
 * (vehicles' VendorProps) were never made in the game, so the hot dog man sold from thin air (playtest, 24 Dec).
 *
 * Only carts near the player exist: the props are physics bodies, and the ground under them has colliders near the
 * player alone (a cart made over missing ground would stand at height 0). One new cart a frame.
 */
export interface VendorSim { readonly vendorViews: readonly VendorView[]; vendorCartMoved(id: string, x: number, z: number, yaw: number): boolean; on(type: 'cartRighted', cb: (e: { id: string }) => void): unknown }
export interface CartGame { cartHit(id: string, o: { by: 'player' | 'car' | 'npc'; speed: number; driving?: boolean }): boolean }
type Props = Pick<VendorProps, 'sync' | 'update' | 'on' | 'shove' | 'right' | 'dispose'> & Partial<Pick<VendorProps, 'sweep'>>;

/** how far carts are drawn: one is 4 to 21 draws (vehicles is asked to join them), so nearer than their own farthest shape (4 x 18, 30, 40, 55 m) */
export const CART_REACH: Record<string, number> = { low: 50, medium: 80, high: 110, ultra: 160 };
const KEEP = 25;

export class VendorCarts {
  private readonly near: VendorView[] = [];
  private readonly held = new Set<string>();
  private readonly gone = new Set<string>();
  /** a cart gameplay already counts as fallen is not reported again */
  private falling = '';
  constructor(private readonly props: Props, private readonly sim: VendorSim, private readonly o: {
    reach: number;
    /** is there solid ground to stand on yet? */
    ground(x: number, z: number): boolean;
    game(): CartGame | null;
  }) {
    props.on('cartHit', (e) => {
      if (e.id === this.falling) return;
      const mine = e.by === 'player'; // the driver's name of the car the player drives (Driving)
      o.game()?.cartHit(e.id, { by: mine ? 'player' : e.byVehicle ? 'car' : 'npc', speed: e.speed, driving: !!e.byVehicle });
    });
    props.on('cartMoved', (e) => { sim.vendorCartMoved(e.id, e.x, e.z, e.yaw); });
    sim.on('cartRighted', (e) => props.right(e.id));
  }

  private ground: FilmGround | null = null;
  /** A film is made on this ground: no cart stands on it and nothing off one lies there, at once (the sim's own answer may be a few frames away). */
  film(g: FilmGround | null) { this.ground = g; if (g) this.props.sweep?.((x, z) => onFilmGround(g, x, z, 0.3)); }

  get count() { return this.near.length; }

  /** Gameplay: a cart went over. By a car the bodies have done it; someone on foot needs the push. */
  overturned(id: string, by: string, from: { x: number; z: number }) {
    if (by === 'car') return;
    const v = this.near.find((n) => n.id === id); if (!v) return;
    this.falling = id;
    try { this.props.shove(id, from, this.push(v)); } finally { this.falling = ''; }
  }
  private push(v: VendorView) { return (VENDOR_SPECS[v.prop as VendorPropId]?.mass ?? 100) * 5; }

  /** Before the physics step. */
  sync(p: { x: number; z: number }) {
    const { near, held, gone } = this, r = this.o.reach; let made = false;
    near.length = 0; gone.clear(); for (const id of held) gone.add(id);
    for (const v of this.sim.vendorViews) {
      if (!v.prop || (v.prop !== 'stand_news' && onFilmGround(this.ground, v.cartX, v.cartZ, 0.6))) continue;
      const d = Math.hypot(v.cartX - p.x, v.cartZ - p.z), has = held.has(v.id);
      if (d > (has ? r + KEEP : r)) continue;
      if (!has) { if (made || !this.o.ground(v.cartX, v.cartZ)) continue; made = true; held.add(v.id); }
      near.push(v); gone.delete(v.id);
    }
    for (const id of gone) held.delete(id);
    this.props.sync(near);
  }
  /** After it. */
  update(dt: number) { this.props.update(dt); }
  dispose() { this.props.dispose(); }
}
