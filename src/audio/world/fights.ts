/**
 * Hand-to-hand fights, from gameplay's `melee` event (one event, `kind` says what): the swing, what it lands on and with
 * what, a block, coats grabbed and wrenched, a body into a wall or a car, the fall, a bottle breaking in the hand; and
 * street furniture broken (`propBroken`) and a hydrant let loose (`geyser`).
 *
 * Fists are dull: most of a real punch is a thud under cloth, not a crack. Heads are harder and brighter than ribs, a
 * heavy goes lower and louder, a blocked blow is forearm and sleeve. No voices: grunts and barks are gameplay's.
 */
import type { Env } from '../env';
import type { Vec3 } from '../config';
import { Rng } from '../worklets/dsp';

interface Fighters { get(id: string): { pos?: Vec3 | { x: number; y: number; z: number }; weapon?: { id?: string } } | undefined }
type Gp = { on(type: string, cb: (e: any) => void): void; melee?: { fighters?: Fighters } };
type With = 'fist' | 'wood' | 'metal' | 'glass' | 'blade';
const withOf = (id = ''): With => /bottle|glass/.test(id) ? 'glass' : /knife|blade|razor|switch|shears|cleaver|hook/.test(id) ? 'blade' : /bat|stick|club|cue|board|wood/.test(id) ? 'wood' : /pipe|iron|crowbar|wrench|brass|knuckle|hammer|chain/.test(id) ? 'metal' : 'fist';
/** What a body is driven into, by the collider's name or material. */
const surfaceFam = (s = ''): [string, number, number] => /glass|window|booth/.test(s) ? ['glass', 0.5, 1] : /car|veh|metal|fence|gate|trash|meter|call_box|hydrant|locker/.test(s) ? ['impact.fender', 0.8, 0.95] : /wood|door|bar|table|counter|shelf|crate/.test(s) ? ['impact.wood', 0.9, 0.75] : ['impact.brick', 0.35, 0.8];

export class Fights {
  private rng = new Rng(9091); private gp: Gp | null = null;
  stats = { swings: 0, hits: 0, blocked: 0, slams: 0, falls: 0, grabs: 0, props: 0 };
  constructor(private env: Env, private hydrant: (x: number, z: number, open: boolean) => void) {}
  bindGameplay(gp: Gp) {
    this.gp = gp; gp.on('melee', (e) => { if (e?.kind) this.melee(e); });
    gp.on('propBroken', (e) => { if (e?.at) this.prop(e.type, e.at); });
    gp.on('geyser', (e) => { if (e?.at) this.hydrant(e.at[0], e.at[2], !!e.on); });
  }
  private at(id: string | undefined, h = 1.2): Vec3 {
    const p = id !== undefined ? this.gp?.melee?.fighters?.get(id)?.pos : undefined; if (p) return Array.isArray(p) ? [p[0], p[1] + h, p[2]] : [p.x, p.y + h, p.z];
    const l = this.env.vm.listener, q = l.position, f = l.forward; return [q[0] + f[0] * 2, q[1] - 0.4, q[2] + f[2] * 2]; // (unknown: in front of the camera, where the player is)
  }
  private one(fam: string, at: Vec3, gain: number, rate = 1, delay = 0) { this.env.oneShot(fam, { category: 'impact', at, gain, priority: 7, rate: rate * this.rng.range(0.93, 1.07), delay: delay || undefined }); }

  melee(e: { kind: string; id?: string; attacker?: string; target?: string; attack?: string; duration?: number; region?: string; blocked?: boolean; counter?: boolean; damage?: number; surface?: string; how?: string; weapon?: string; light?: boolean; defender?: string }) {
    if (!this.env.live) return; const heavy = e.attack === 'heavy' || !!e.counter, kick = e.attack === 'kick', w = withOf(e.weapon ?? this.gp?.melee?.fighters?.get(e.attacker ?? e.id ?? '')?.weapon?.id);
    switch (e.kind) {
      case 'windup': { // the sleeve goes with the arm; the swing's air arrives as the blow does
        if (e.attack === 'grapple') return; this.stats.swings++; const p = this.at(e.id), d = Math.max(0, (e.duration ?? 0.2) - 0.07);
        this.one('foley.cloth', p, heavy ? 0.05 : 0.03, heavy ? 1 : 1.2); this.one('fight.swing', p, (heavy || kick ? 0.16 : 0.08) * (w === 'fist' ? 1 : 1.5), (heavy ? 0.85 : 1.1) * (w === 'fist' ? 1 : 0.85), d); return; }
      case 'hit': {
        const p = this.at(e.target, e.region === 'head' ? 1.6 : /^leg/.test(e.region ?? '') ? 0.6 : 1.2), head = e.region === 'head', k = 0.55 + 0.45 * Math.min(1, (e.damage ?? 8) / 22);
        if (e.blocked) { this.stats.blocked++; this.one('fight.block', p, 0.6 * k, heavy ? 0.88 : 1.05); if (w === 'wood' || w === 'metal') this.one(`impact.${w}`, p, 0.22 * k, 1.3); return; }
        this.stats.hits++;
        this.one(head ? 'fight.head' : 'fight.body', p, (heavy || kick ? 1.5 : 0.95) * (head ? 1.6 : 1) * k, heavy ? 0.84 : kick ? 0.78 : 1.06);
        if (w === 'wood') this.one('impact.wood', p, 1.1 * k, 1.15); else if (w === 'metal') this.one('impact.metal', p, 0.22 * k, 1.5); else if (w === 'glass') this.one('crash.lamp', p, 0.3 * k, 0.8); else if (w === 'blade') this.one('foley.cloth', p, 0.35, 1.5);
        this.one('foley.cloth', p, 0.045, 0.95, 0.02); return; }
      case 'slam': { this.stats.slams++; const p = this.at(e.target, 1.1), [fam, g, r] = surfaceFam(e.surface); this.one('fight.body', p, 0.9, 0.72); this.one(fam, p, g, r, 0.01); this.one('foley.cloth', p, 0.2, 0.9); return; }
      case 'knockdown': case 'takedown': this.stats.falls++; this.one('foley.ragdoll', this.at(e.id ?? e.target, 0.1), 0.6, 1, e.kind === 'knockdown' ? 0.28 : 0.1); return;
      case 'grab': this.stats.grabs++; this.one('fight.grab', this.at(e.target), 0.4); return;
      case 'release': this.one('fight.grab', this.at(e.target), 0.28, 1.15); if (e.how === 'knee') this.one('fight.body', this.at(e.target, 1), 0.75, 0.9); return;
      case 'parried': this.one('fight.block', this.at(e.defender), 0.5, 1.2); return;
      case 'guardBroken': this.one('fight.block', this.at(e.id), 0.6, 0.8); return;
      case 'dodge': this.one('foley.cloth', this.at(e.id), 0.22, 1.1); this.scuff(this.at(e.id, 0.05), 2); return;
      case 'stagger': this.scuff(this.at(e.id ?? e.target, 0.05), e.light ? 1 : 3); return;
      case 'weaponBroken': { const p = this.at(e.id); if (w === 'glass') this.one('glass', p, 0.45, 1.15); else this.one('impact.wood', p, 0.6, 0.9); return; }
    }
  }
  /** Shoes catching their balance on the pavement. */
  private scuff(p: Vec3, n: number) { const fam = `step.${this.env.interior ? 'wood' : 'concrete'}`; for (let k = 0; k < n; k++) this.env.oneShot(fam, { category: 'footstep', at: p, gain: 0.32 - 0.05 * k, priority: 5, rate: this.rng.range(0.85, 1.05), delay: 0.04 + k * this.rng.range(0.13, 0.19) }); }
  prop(type: string, at: Vec3) {
    this.stats.props++; const p: Vec3 = [at[0], at[1] + 0.8, at[2]];
    if (/glass/.test(type)) { this.one('glass', p, 1.1, 0.78); this.one('glass', p, 0.7, 1, 0.12); }
    else if (/booth/.test(type)) { this.one('glass', p, 0.8, 0.95); this.one('impact.metal', p, 0.5, 0.8); }
    else if (/newsstand/.test(type)) { this.one('impact.wood', p, 0.9, 0.7); this.one('paper.crumple', p, 0.6, 0.8, 0.1); }
    else if (/hydrant/.test(type)) this.one('impact.metal', p, 1, 0.6);
    else { this.one('impact.metal', p, 0.8, /trash/.test(type) ? 0.8 : 1.1); if (/trash/.test(type)) this.one('impact.fender', p, 0.6, 1.2, 0.08); if (/meter/.test(type)) this.env.oneShot('vendor.change', { category: 'impact', at: p, gain: 0.6, delay: 0.15 }); }
  }
}
