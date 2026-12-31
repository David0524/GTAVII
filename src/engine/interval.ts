/** A dip to black between two talks in one room, for who has said goodbye and is still at the table: the picture goes dark, they are gone, it comes back. */
export const DIP = { out: 0.5, dark: 0.35, in: 0.6 } as const;
/** the talks that begin after one: Gloria leaves on "Walk the nurse to the elevator!", and only then does Ma hear about Carl's money (narrative, 30 Dec) */
export const AFTER_GOODBYE: ReadonlySet<string> = new Set(['mission.yes#o3']);
export function createInterval(d: { fade(a: number): void; gone(): void }) {
  let key = '', t = 0, on = false, swept = false;
  return {
    /** the talk is about to begin: true while it has to wait */
    ask(k: string): boolean { if (!AFTER_GOODBYE.has(k)) return false; if (key !== k) { key = k; t = 0; on = true; swept = false; } return t < DIP.out + DIP.dark; },
    /** every frame; `now`: the step he is at (another one, and the next time it dips again) */
    update(dt: number, now: string) {
      if (on) { t += Math.min(dt, 0.1); if (!swept && t >= DIP.out + 0.12) { swept = true; d.gone(); }
        const back = t - DIP.out - DIP.dark; d.fade(back > 0 ? Math.max(0, 1 - back / DIP.in) : Math.min(1, t / DIP.out)); if (back >= DIP.in) { on = false; d.fade(0); } }
      if (key && now !== key) { key = ''; if (on) { on = false; d.fade(0); } }
    },
  };
}
