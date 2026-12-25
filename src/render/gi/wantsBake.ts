import { lookOf } from '../lookName';
/** The baked light comes with the HDR look, which it was tuned for (oversight, 2026-12-25): ?gi=0 keeps it off, ?gi=1 forces it in the film look too.
 *  Where a block has no bake the old lights stay. Read once at the
 *  start: a look switched during play keeps the light it started with. */
export const wantsBake = (p: URLSearchParams): boolean => p.get('gi') === '1' || (p.get('gi') !== '0' && lookOf(p) === 'hdr');
