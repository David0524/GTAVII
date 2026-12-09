/**
 * Beds and waits (gameplay request 24): the engine's side of sleeping and passing time.
 *  - Interiors place `bed` and `wait` markers (src/interiors/spec.ts). Standing at one shows "Sleep" / "Wait" on the
 *    use key, which opens UI's SleepMenu (a bed only counts in the active lead's own home, content/homes.json).
 *  - UI's `sleep` / `wait` actions run gameplay's rules (`canSleep`, `sleep(hour)`, `wait(hours)`) under a fade.
 *  - Gameplay's skipped hours reach the world clock through one listener (`bindSkips`), so mission windows open.
 *    Hospital and custody stay with `respawnAt` (one owner each); live play is the engine's own clock.
 */

export type RestMarker = { type: string; x: number; y: number; z: number; name?: string };
export type RestSpot = { kind: 'bed' | 'wait'; name: string; x: number; z: number };

/** The nearest bed or wait marker within `r` metres (same floor: |dy| < 1.6). A bed outside the lead's home is skipped. */
export function nearestRest(markers: readonly RestMarker[], p: { x: number; y: number; z: number }, atHome: boolean, r = 1.6): RestSpot | null {
  let best: RestSpot | null = null, bd = r * r;
  for (const m of markers) {
    if (m.type !== 'wait' && !(m.type === 'bed' && atHome)) continue;
    if (Math.abs(m.y - p.y) > 1.6) continue;
    const d = (m.x - p.x) ** 2 + (m.z - p.z) ** 2;
    if (d < bd) { bd = d; best = { kind: m.type as 'bed' | 'wait', name: m.name ?? m.type, x: m.x, z: m.z }; }
  }
  return best;
}

/**
 * Is the player in the active lead's home? `ins` is Interiors.inside(); homes from content/homes.json with `parent`
 * from content/interiors.json. A home built inside its parent hero (Teddy's 9F is the cell `room_9F` of the Corwin
 * lobby build) counts when the player is in that parent within `bedR` metres of a bed marker.
 */
export function isHome(ins: { interiorId: string; cell: string } | null, lead: string, homes: readonly { lead: string; interior: string; parent?: string }[], bedDist = Infinity, bedR = 4) {
  if (!ins) return false;
  const h = homes.find((x) => x.lead === lead);
  if (!h) return false;
  if (ins.cell === h.interior || ins.interiorId === h.interior) return true;
  return !!h.parent && ins.interiorId === h.parent && bedDist < bedR;
}
/** Horizontal distance to the nearest bed marker on the player's floor. */
export function bedDistance(markers: readonly RestMarker[], p: { x: number; y: number; z: number }) {
  let d = Infinity;
  for (const m of markers) if (m.type === 'bed' && Math.abs(m.y - p.y) <= 1.6) d = Math.min(d, Math.hypot(m.x - p.x, m.z - p.z));
  return d;
}

/** Gameplay's refusal codes in words for the sleep menu. */
export const CANT_REST: Record<string, string> = {
  mission: 'Not now: there is work to finish.',
  pursuit: 'Not with the law on your tail.',
  police: "Not while they're still looking for you.",
  notHome: 'You can only sleep in your own bed.',
};

/** Hours from `nowMin` to 'HH:MM', rolling to tomorrow; a time equal to now is a full day. */
export function hoursUntil(nowMin: number, until: string) {
  const [h, m] = until.split(':').map(Number);
  const d = ((h * 60 + (m || 0) - Math.floor(nowMin)) % 1440 + 1440) % 1440;
  return (d || 1440) / 60;
}

type Skip = { hours: number; how: string };
/** Forward gameplay's skips (sleep, wait, mission time, cab rides, gym) to the world clock. Returns an unsubscribe. */
export function bindSkips(clock: { on(ev: 'timeAdvanced', cb: (e: Skip) => void): unknown }, advance: (gameMinutes: number) => void) {
  return clock.on('timeAdvanced', (e: Skip) => { if (e.how !== 'live' && e.how !== 'hospital' && e.how !== 'custody' && e.hours > 0) advance(e.hours * 60); });
}

/** A plain black fade owned by the engine: down, run `mid` under black, hold, then up. */
export function fadeThrough(mid: () => void, o: { down?: number; hold?: number; up?: number } = {}) {
  const down = o.down ?? 600, hold = o.hold ?? 700, up = o.up ?? 900;
  if (typeof document === 'undefined') { mid(); return Promise.resolve(); }
  const el = document.createElement('div');
  el.style.cssText = `position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:39;transition:opacity ${down}ms ease-in`;
  document.body.appendChild(el);
  return new Promise<void>((res) => {
    requestAnimationFrame(() => { el.style.opacity = '1'; });
    setTimeout(() => {
      try { mid(); } catch (e) { console.error('[rest]', e); }
      setTimeout(() => {
        el.style.transition = `opacity ${up}ms ease-out`; el.style.opacity = '0';
        setTimeout(() => { el.remove(); res(); }, up + 50);
      }, hold);
    }, down + 30);
  });
}
