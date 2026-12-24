/**
 * Combat feedback in Design A (oversight, 2026-12-02: "GTA V/RDR2 restraint: minimal, brief, period-appropriate"):
 *  - hit marker: four short hairline ticks round the aim point, cream, ~140 ms; a head hit is a touch longer;
 *  - kill confirm: the ticks close in and turn red once (no X, no skull, no number);
 *  - downed (the incapacitated tier): the ticks go amber and hold a beat;
 *  - damage direction: a thin red arc at the frame edge pointing at whoever hit you, fading over ~1.2 s;
 *  - downed tint: when the player is downed, the frame drains toward a warm grey with a dark edge;
 *  - stealth: a slim arc under the aim point that fills with the most suspicious watcher's meter and turns to face him,
 *    with one caps word (CURIOUS / SEARCHING / SPOTTED); nothing on the radar (closer to RDR2 than GTA V).
 * Driven by `hit` / `combatNotice` events and the polled `host.stealth()` (gameplay 88cff28 stealthView()).
 */
import type { UiHost } from '../../shared/uiHost';

const SVGNS = 'http://www.w3.org/2000/svg';

export class CombatFeedback {
  readonly el = document.createElement('div');
  private ticks: HTMLElement;
  private arcs: HTMLElement;
  private meter: SVGPathElement;
  private meterWrap: HTMLElement;
  private meterLbl: HTMLElement;
  private tickT = 0; private tickDur = 0;
  private hurt: { el: SVGSVGElement; t: number; x: number; z: number }[] = [];
  private lastMeterKey = '';

  constructor(private host: UiHost) {
    this.el.className = 'u-combat';
    this.el.innerHTML = `<i class="cf-dot"></i><div class="cf-ticks"><i></i><i></i><i></i><i></i></div><div class="cf-arcs"></div>
      <div class="cf-stealth"><svg viewBox="-60 -60 120 120"><path class="track" d=""/><path class="fill" d=""/></svg><span class="a-label"></span></div>`;
    this.ticks = this.el.querySelector('.cf-ticks')!; this.arcs = this.el.querySelector('.cf-arcs')!;
    this.meterWrap = this.el.querySelector('.cf-stealth')!; this.meter = this.el.querySelector('.cf-stealth .fill')!; this.meterLbl = this.el.querySelector('.cf-stealth .a-label')!;
    (this.el.querySelector('.cf-stealth .track') as SVGPathElement).setAttribute('d', arcPath(48, -50, 50));
    host.on('hit', (e) => {
      if (e.byPlayer) this.marker(e.killed ? 'kill' : e.downed ? 'downed' : e.region === 'head' ? 'head' : 'hit');
      if (e.onPlayer && e.from) this.damageFrom(e.from.x, e.from.z);
    });
    host.on('combatNotice', (e) => { if (e.kind === 'downed' && e.onPlayer) document.body.classList.add('u-downed'); if (e.kind === 'revived') document.body.classList.remove('u-downed'); });
  }

  private marker(kind: 'hit' | 'head' | 'kill' | 'downed') {
    this.ticks.className = `cf-ticks on ${kind}`;
    void this.ticks.offsetWidth; // restart the CSS animation on rapid hits
    this.ticks.classList.add('go');
    this.tickT = 0; this.tickDur = kind === 'kill' ? 0.42 : kind === 'downed' ? 0.6 : kind === 'head' ? 0.2 : 0.14;
  }

  /** A red arc at the edge toward the shooter (bearing relative to the camera yaw), fading. */
  private damageFrom(x: number, z: number) {
    const svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('viewBox', '-100 -100 200 200'); svg.classList.add('cf-hurt');
    const p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', arcPath(92, -18, 18)); svg.appendChild(p);
    this.arcs.appendChild(svg); this.hurt.push({ el: svg, t: 0, x, z });
    if (this.hurt.length > 4) this.hurt.shift()!.el.remove();
  }

  private dot = false;
  update(dt: number) {
    const aim = !!this.host.aiming?.(); if (aim !== this.dot) { this.dot = aim; this.el.querySelector('.cf-dot')!.classList.toggle('on', aim); }
    if (this.tickDur) { this.tickT += dt; if (this.tickT > this.tickDur) { this.ticks.className = 'cf-ticks'; this.tickDur = 0; } }
    if (this.hurt.length) {
      const p = this.host.player();
      for (const h of [...this.hurt]) {
        h.t += dt;
        // bearing from the player to the shooter, relative to where the camera looks (0 = ahead = top of the frame)
        const world = Math.atan2(-(h.x - p.x), -(h.z - p.z)), rel = ((world - p.yaw) * 180) / Math.PI;
        h.el.style.transform = `rotate(${(-rel).toFixed(1)}deg)`; h.el.style.opacity = String(Math.max(0, 1 - h.t / 1.2));
        if (h.t > 1.2) { h.el.remove(); this.hurt.splice(this.hurt.indexOf(h), 1); }
      }
    }
    const s = this.host.stealth?.() ?? null;
    if (!s || !s.active || s.meter <= 0.02) { if (this.lastMeterKey) { this.meterWrap.classList.remove('on'); this.lastMeterKey = ''; } return; }
    const p = this.host.player();
    const rel = s.from ? (((Math.atan2(-(s.from.x - p.x), -(s.from.z - p.z)) - p.yaw) * 180) / Math.PI) : 0;
    const key = `${s.meter.toFixed(2)}|${s.state}|${rel.toFixed(0)}`;
    if (key === this.lastMeterKey) return; this.lastMeterKey = key;
    this.meterWrap.classList.add('on'); this.meterWrap.dataset.state = s.state;
    this.meter.setAttribute('d', arcPath(48, -50, -50 + 100 * Math.min(1, s.meter)));
    (this.meterWrap.querySelector('svg') as SVGSVGElement).style.transform = `rotate(${(-rel).toFixed(1)}deg)`;
    this.meterLbl.textContent = s.state === 'calm' ? '' : s.state === 'curious' ? 'Curious' : s.state === 'searching' ? 'Searching' : 'Spotted';
  }
}

/** SVG arc of radius r from a0 to a1 degrees (0 = up, clockwise), centred on the origin. */
function arcPath(r: number, a0: number, a1: number) {
  const pt = (a: number) => { const t = ((a - 90) * Math.PI) / 180; return `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`; };
  return `M${pt(a0)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(a1)}`;
}
