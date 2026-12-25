/**
 * The cab's floor indicator while the screen is dark (engine Elevators, stage 1): a 1970s half-moon dial, drawn
 * our way (DESIGN_A): a hairline arc with the stops set round it in Heros Cn, an amber needle that sweeps with the
 * cab, the floor you're passing big in Franklin underneath, and which way you're going as a label. It sits above the
 * engine's black fade. The engine drives it each frame:  ui.elevator.set({ stops: ['L','2',…], at: 3.4, dir: 1 })
 * where `at` is the fractional stop index; set(null) hides it.
 */
import { esc } from '../util';

export interface ElevatorDialState { stops: string[]; at: number; dir: 1 | -1 | 0 }

const SWEEP = 150; // degrees of arc used, centred on straight up

export class ElevatorDial {
  readonly el = document.createElement('div');
  private key = '';
  private needle!: SVGGElement;
  private big!: HTMLElement;
  private dirEl!: HTMLElement;
  private shown = -1;

  constructor(parent: HTMLElement = document.body) { this.el.className = 'u-elev'; this.el.style.display = 'none'; parent.appendChild(this.el); }

  private angle(i: number, n: number) { return n <= 1 ? 0 : -SWEEP / 2 + (SWEEP * i) / (n - 1); }

  private build(stops: string[]) {
    const R = 120, n = stops.length, cx = 150, cy = 150;
    const pt = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const [ax, ay] = pt(-SWEEP / 2, R), [bx, by] = pt(SWEEP / 2, R);
    // label every stop when there are few; otherwise the ends and every few, ticks on all
    const every = n <= 12 ? 1 : Math.ceil(n / 10);
    const ticks = stops.map((s, i) => {
      const d = this.angle(i, n), [x1, y1] = pt(d, R - 7), [x2, y2] = pt(d, R), [lx, ly] = pt(d, R - 22);
      const lab = i % every === 0 || i === n - 1 ? `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${esc(s)}</text>` : '';
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>${lab}`;
    }).join('');
    this.el.innerHTML = `<div class="dial"><svg viewBox="0 0 300 172" aria-hidden="true">
        <path class="arc" d="M${ax.toFixed(1)} ${ay.toFixed(1)} A${R} ${R} 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)}"/>
        <g class="ticks">${ticks}</g>
        <g class="needle"><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R + 12}"/><rect x="${cx - 5}" y="${cy - 5}" width="10" height="10"/></g>
      </svg>
      <div class="read"><span class="a-label dir"></span><b class="a-voice big"></b></div></div>`;
    this.needle = this.el.querySelector('.needle')!; this.big = this.el.querySelector('.big')!; this.dirEl = this.el.querySelector('.dir')!;
    this.shown = -1;
  }

  /** a film or a menu has the screen */
  covered = false;
  set(s: ElevatorDialState | null) {
    if (this.covered || !s || !s.stops.length) { if (this.el.style.display !== 'none') { this.el.classList.remove('on'); this.el.style.display = 'none'; } return; }
    const key = s.stops.join('|');
    if (key !== this.key) { this.key = key; this.build(s.stops); }
    if (this.el.style.display === 'none') { this.el.style.display = ''; requestAnimationFrame(() => this.el.classList.add('on')); }
    const n = s.stops.length, at = Math.max(0, Math.min(n - 1, s.at));
    this.needle.setAttribute('transform', `rotate(${this.angle(at, n).toFixed(2)} 150 150)`);
    const near = Math.round(at);
    if (near !== this.shown) { this.shown = near; this.big.textContent = s.stops[near]; }
    const d = s.dir > 0 ? 'Going up' : s.dir < 0 ? 'Going down' : '';
    if (this.dirEl.textContent !== d) this.dirEl.textContent = d;
  }
}
