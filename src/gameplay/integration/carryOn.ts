/**
 * "Carry on" after a failed mission leaves the job (UI board 15, oversight batch 9, engine request 26).
 * GTA's convention: the marker comes back, and the player walks back into it. The mission runtime asks
 * `blocks()` before an auto or enter_interior start. The decline holds until the player has been more than
 * `awayM` from the fail spot, or `holdMin` game minutes have passed. A retry clears it. Pure, so the engine's
 * MissionRuntime takes it with a three-line patch (docs/requests/patches/26_carry_on.md).
 */
export class CarryOnGuard {
  static AWAY_M = 30;
  static HOLD_MIN = 120;
  private declined: { id: string; x: number; z: number; minute: number; left: boolean } | null = null;
  /** the player chose Carry on (or the fail screen closed without a retry): absolute game minute = day*1440+minutes */
  decline(id: string, x: number, z: number, minute: number) { this.declined = { id, x, z, minute, left: false }; }
  /** a retry, or the mission began by other means (talk, debug) */
  clear(id?: string) { if (!id || this.declined?.id === id) this.declined = null; }
  /** should mission `id`'s auto start wait? Leaving the area once is enough; the next entry begins it. */
  blocks(id: string, x: number, z: number, minute: number) {
    const d = this.declined; if (!d || d.id !== id) return false;
    if (Math.hypot(x - d.x, z - d.z) > CarryOnGuard.AWAY_M) d.left = true;
    if (d.left || minute - d.minute >= CarryOnGuard.HOLD_MIN) { this.declined = null; return false; }
    return true;
  }
  serialize() { return this.declined ? { ...this.declined } : null; }
  restore(s: unknown) { const x = s as CarryOnGuard['declined']; this.declined = x && typeof x.id === 'string' ? { ...x } : null; }
}
