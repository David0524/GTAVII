/**
 * The people in a room when a gun goes off or fists fly (barks.indoor_fear): at most two speak, a second or more apart, the rest are quiet; one more
 * line 6 to 20 s after it is over. Staff lines come from someone who works there, the others from anybody else (sim's occupants, where they stand);
 * a room whose people nobody knows says nothing. A blow first and a shot later is two events; ten shots are one.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import { hyp } from '../core/hyp';
import { setTimeoutAudio } from './ambience';
import { worksHere } from './roomTone';

export type FearRoom = 'lobby' | 'bar' | 'diner' | 'shop' | 'ward' | 'station';
export type FearSay = (context: string, who: 'staff' | 'guest', at: () => Vec3) => Promise<boolean>;
interface Person { id: number; x: number; y: number; z: number; role?: string; state?: string }
const ROOMS: [RegExp, FearRoom | null][] = [
  [/apartment$|tenement|home|sro|loft|church|roof|basement|vault|garage|gallery|carmen|grand_central_lower|auditorium/, null], // homes, a church, cellars: none of these lines fit
  [/_er$|hospital/, 'ward'], [/precinct|station_house/, 'station'],
  [/shamrock|arden|velvet_moon|corner_pocket|pool_hall|union_hall|ballroom|teletrack|(^|_)bar$/, 'bar'], [/diner|lunch|coffee|cafeteria|deli$/, 'diner'],
  [/lobby|hotel|concourse|waiting_room|office|corwin|fifth_ave_tower|ticker|telegraph|toy_center|gym/, 'lobby'], [/./, 'shop'],
];
/** Which of narrative's six rooms this one is (null: nobody speaks). The hero's id says more than its kind. */
export function fearRoom(kind: string | null, id?: string | null): FearRoom | null { if (!kind) return null; const k = id?.startsWith('interior.') ? id.slice(9) : kind; return ROOMS.find(([re]) => re.test(k))![1]; }

export class IndoorFear {
  private did = new Set<'gun' | 'fight'>(); private overAt = Infinity; private place = ''; private sim: { occupants?: readonly Person[] } | null = null; private last = -1;
  stats = { lines: 0, after: 0 };
  constructor(private env: Env, private say: FearSay) {}
  bindSim(sim: { occupants?: readonly Person[] }) { this.sim = sim; }
  bindGameplay(gp: { on(type: string, cb: (e: any) => void): void }) {
    gp.on('shot', (e: { jammed?: boolean; origin?: Vec3 }) => { if (e?.origin && !e.jammed) this.danger('gun', e.origin); });
    gp.on('hit', (e: { melee?: string; blocked?: boolean; point?: Vec3; from?: Vec3 }) => { const at = e?.point ?? e?.from; if (e?.melee && at) this.danger('fight', at); });
  }
  private here() { return `${this.env.interior}|${this.env.interiorId}`; }
  /** The people who could speak: in this room, on their feet, and not one of the two it is about (within 0.8 m of the blow or the gun). */
  private folk(not?: Vec3): Person[] { const l = this.env.vm.listener.position; return (this.sim?.occupants ?? []).filter((p) => hyp(p.x - l[0], p.z - l[2]) < 25 && Math.abs(p.y - l[1] + 1.6) < 3 && !/down|dead|ko/.test(p.state ?? '') && !(not && hyp(p.x - not[0], p.z - not[2]) < 0.8)); }

  danger(kind: 'gun' | 'fight', at: Vec3) {
    const env = this.env, room = fearRoom(env.interior, env.interiorId); if (!room) return; const l = env.vm.listener.position; if (hyp(at[0] - l[0], at[2] - l[2]) > 25 || Math.abs(at[1] - l[1]) > 4) return;
    const place = this.here(); if (place !== this.place) { this.did.clear(); this.place = place; } this.overAt = env.ctx.currentTime + env.rng.range(6, 20);
    if (this.did.has(kind) || (kind === 'fight' && this.did.has('gun'))) return; this.did.add(kind);
    const folk = this.folk(at), pick = (l: Person[]) => (l.length ? l[Math.min(l.length - 1, (env.rng.next() * l.length) | 0)] : null), works = (p: Person) => !!p.role && worksHere(p.role), a = pick(folk); if (!a) return;
    const rest = folk.filter((p) => p !== a), b = pick(rest.filter((p) => works(p) !== works(a))) ?? pick(rest); // staff and guest, if there are both
    let wait = env.rng.range(0.5, 1.1); for (const p of [a, b]) { if (p) this.speak(`${room}.${kind}`, p, wait, place); wait += env.rng.range(1.8, 3.2); }
  }
  private speak(context: string, p: Person, wait: number, place: string) { setTimeoutAudio(this.env, wait, () => { if (this.here() !== place) return; void this.say(context, p.role && worksHere(p.role) ? 'staff' : 'guest', () => [p.x, p.y + 1.5, p.z]).then((ok) => { if (ok) this.stats.lines++; }); }); }
  update() {
    const t = this.env.ctx.currentTime; if (t < this.last + 0.25) return; this.last = t; if (!this.did.size) return;
    if (this.here() !== this.place) { this.did.clear(); this.overAt = Infinity; return; } if (t < this.overAt) return;
    this.did.clear(); this.overAt = Infinity; const room = fearRoom(this.env.interior, this.env.interiorId), f = this.folk(); if (room && f.length) { this.stats.after++; this.speak(`${room}.after`, f[(this.env.rng.next() * f.length) | 0], 0, this.place); }
  }
}
