import { lookOf } from '../lookName';
/** The baked light comes with the HDR look, which it was tuned for (oversight, 2026-12-25): ?gi=0 keeps it off, ?gi=1 forces it, on Low and in the film
 *  look too. Low goes without: on the software renderer the look alone is free there, the bake takes 21% more a frame (timing chat, 9bcaf1b92).
 *  Where a block has no bake the old lights stay. Read once at the start: a look switched during play keeps the light it started with. */
export const wantsBake = (p: URLSearchParams, low: boolean): boolean => p.get('gi') === '1' || (!low && p.get('gi') !== '0' && lookOf(p) === 'hdr');
