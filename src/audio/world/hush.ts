/**
 * After a shot or a blow the people of the place make no small talk for two minutes (missions 3 and oversight, 24 Dec: Nick has just laid out three men
 * and the garage's dispatcher says "Fender or fare?"). Within 30 m of where it happened; what people say about the violence itself, story lines and
 * the police radio go on (the radio has its own rule against jokes, dispatch.ts).
 */
export const HUSH_S = 120, HUSH_M = 30;
/** Whole pools that are small talk, and the contexts that are in any pool. Everything not named here is a reaction, a service or a warning and stays. */
const POOLS = new Set(['vendor_calls', 'door_calls', 'daily_change', 'foreshadow']);
const TALK = new Set(['idle', 'greet', 'greet_known', 'rain', 'heat', 'night', 'brownout', 'morning', 'sold_out', 'blackout', 'bruised', 'sharp', 'delphine', 'nick', 'teddy', 'warm', 'plain', 'complain', 'cant_sleep', 'pigeon_commodore']);
export const smallTalk = (pool: string, context: string): boolean => POOLS.has(pool.replace(/^barks\./, '')) || TALK.has(context.slice(context.lastIndexOf('.') + 1));

export class Hush {
  private at: { x: number; z: number; t: number }[] = []; held = 0;
  constructor(private now: () => number) {}
  /** Something violent happened here. */
  mark(x: number, z: number) { const t = this.now(), near = this.at.find((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 9); if (near) { near.t = t; return; } this.at = this.at.filter((q) => t - q.t < HUSH_S); this.at.push({ x, z, t }); if (this.at.length > 24) this.at.shift(); }
  quiet(x: number, z: number): boolean { const t = this.now(); for (const q of this.at) if (t - q.t < HUSH_S && (q.x - x) ** 2 + (q.z - z) ** 2 < HUSH_M * HUSH_M) return true; return false; }
  bindGameplay(gp: { on(type: string, cb: (e: any) => void): void }) {
    gp.on('shot', (e: { jammed?: boolean; origin?: number[] }) => { if (e?.origin && !e.jammed) this.mark(e.origin[0], e.origin[2]); });
    gp.on('hit', (e: { blocked?: boolean; point?: number[]; from?: number[] | null }) => { const p = e?.point ?? e?.from; if (p && !e.blocked) this.mark(p[0], p[2]); });
  }
}
