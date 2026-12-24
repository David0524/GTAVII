/**
 * Table management (SIDE_AUDIT: The Buyers' Banquet, "seat the buyers at the right table"). Guests have people they
 * want to sit with and people they won't sit with (a feud); tables have seats. Seat everyone so that no feud shares a
 * table and the guests who matter (`key`) sit at the host's table. The likes and feuds are found out in the room
 * (Read the Room tells); the plan is checked here. Pure.
 */
export interface Guest { id: string; name?: string; likes?: string[]; feuds?: string[]; key?: boolean }
export interface Table { id: string; seats: number; host?: boolean }
export interface SeatingResult { ok: boolean; unseated: string[]; feuds: [string, string][]; keyMissing: string[]; happiness: number }

export class Seating {
  readonly at = new Map<string, string>(); // guest -> table
  constructor(readonly guests: Guest[], readonly tables: Table[]) {}
  seat(guest: string, table: string) {
    const t = this.tables.find((x) => x.id === table); if (!t || !this.guests.some((g) => g.id === guest)) return false;
    const used = [...this.at.entries()].filter(([g, tb]) => tb === table && g !== guest).length;
    if (used >= t.seats) return false;
    this.at.set(guest, table); return true;
  }
  unseat(guest: string) { return this.at.delete(guest); }
  check(): SeatingResult {
    const unseated = this.guests.filter((g) => !this.at.has(g.id)).map((g) => g.id);
    const feuds: [string, string][] = [];
    let happiness = 0;
    for (const g of this.guests) {
      const t = this.at.get(g.id); if (!t) continue;
      for (const f of g.feuds ?? []) if (this.at.get(f) === t) { const pair: [string, string] = g.id < f ? [g.id, f] : [f, g.id]; if (!feuds.some(([x, y]) => x === pair[0] && y === pair[1])) feuds.push(pair); } // a feud counts from either side
      for (const l of g.likes ?? []) if (this.at.get(l) === t) happiness++;
    }
    const host = this.tables.find((t) => t.host)?.id;
    const keyMissing = this.guests.filter((g) => g.key && host && this.at.get(g.id) !== host).map((g) => g.id);
    return { ok: !unseated.length && !feuds.length && !keyMissing.length, unseated, feuds, keyMissing, happiness };
  }
}
