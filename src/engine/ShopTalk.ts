/**
 * The people in shops, lobbies and halls talk (narrative's content/barks/shops.json: '<role>.<greet|idle|wanted|bruised|
 * sharp|bad_driving>'). One who serves greets the player coming up to him; in between, somebody near says something. What
 * the player looks like comes first: with the police after him, hurt, or well dressed. No line of a bag comes again until
 * all of it has been heard. Pure but for the clock it is given; main.ts supplies the people and plays the line.
 */
import { draw, type Heard } from '../mission/failLines';

export interface ShopPerson { id: number; role: string; pose: string; x: number; y: number; z: number }
export interface Bark { context?: string; emotion?: string; text: string }
export interface ShopLine { id: number; role: string; speaker: string; text: string; emotion: string; at: [number, number, number] }
export type Look = 'wanted' | 'bruised' | 'sharp' | 'bad_driving' | null;

const GREET_M = 3.2, HEAR_M = 7, GAP_S = 7, IDLE_S: [number, number] = [16, 34], AGAIN_S = 600, FLOOR_M = 1.8;
export const isStaff = (role: string) => role.startsWith('staff_') || !/^(public_|customer|guest|lobby_wait|moviegoer|member|parishioner|pool_player|boxer|sleeper|resident|browser|buyer|visitor|diner|hotel_guest|waiting|bettor|commuter|traveler)/.test(role);
/** the role as the lines name it: the sim's staff_cashier is their cashier */
const plain = (role: string) => role.replace(/^(staff|public)_/, '');

export class ShopTalk {
  private bags = new Map<string, { id: string; text: string; emotion?: string }[]>();
  private greeted = new Map<number, number>();
  private last = -Infinity; private nextIdle = 0; private t = 0; private lastWho = -1;
  constructor(shops: readonly Bark[], service: readonly Bark[], passerby: readonly Bark[], private heard: Heard = {}, private rnd: () => number = Math.random) {
    const add = (pre: string, L: readonly Bark[]) => L.forEach((l, i) => { const k = pre + (l.context ?? ''); (this.bags.get(k) ?? this.bags.set(k, []).get(k)!).push({ id: `${i}`, text: l.text, emotion: l.emotion }); });
    add('', shops); add('service.', service); add('passerby.', passerby);
  }
  private line(p: ShopPerson, what: string) {
    const k = [`${plain(p.role)}.${what}`, isStaff(p.role) ? `service.${what}` : `passerby.${what}`].find((x) => this.bags.has(x));
    return k ? draw(this.bags.get(k), `shop.${k}`, this.heard, this.rnd) as { text: string; emotion?: string } | null : null;
  }
  /** `quiet`: a scene, a choice or a chase is on, and nobody chats. Null: nothing to say now. */
  update(dt: number, people: readonly ShopPerson[], me: { x: number; y: number; z: number }, look: Look, quiet: boolean): ShopLine | null {
    this.t += dt; if (quiet) { this.nextIdle = Math.max(this.nextIdle, this.t + 5); return null; }
    if (this.t - this.last < GAP_S) return null;
    const near = people.filter((p) => p.pose !== 'lie' && p.role !== 'sleeper' && Math.abs(p.y - me.y) < FLOOR_M).map((p) => ({ p, d: Math.hypot(p.x - me.x, p.z - me.z) })).filter((q) => q.d < HEAR_M).sort((a, b) => a.d - b.d);
    if (!near.length) { this.nextIdle = Math.max(this.nextIdle, this.t + 4); return null; }
    const g = near.find((q) => q.d < GREET_M && isStaff(q.p.role) && this.t - (this.greeted.get(q.p.id) ?? -Infinity) > AGAIN_S);
    if (g) { this.greeted.set(g.p.id, this.t); const l = (look && this.line(g.p, look)) || this.line(g.p, 'greet'); if (l) return this.say(g.p, l); }
    if (this.t < this.nextIdle) return null;
    const who = near.find((q) => q.p.id !== this.lastWho) ?? near[0], l = (look && this.rnd() < 0.35 && this.line(who.p, look)) || this.line(who.p, 'idle'); this.wait();
    return l ? this.say(who.p, l) : null;
  }
  private wait() { this.nextIdle = this.t + IDLE_S[0] + this.rnd() * (IDLE_S[1] - IDLE_S[0]); }
  private say(p: ShopPerson, l: { text: string; emotion?: string }): ShopLine {
    this.last = this.t; this.lastWho = p.id; this.wait(); if (this.greeted.size > 400) this.greeted.clear();
    return { id: p.id, role: p.role, speaker: `npc.occupant.${p.role}`, text: l.text, emotion: l.emotion ?? 'neutral', at: [p.x, p.y + (p.pose === 'sit' ? 1.15 : 1.6), p.z] };
  }
}
