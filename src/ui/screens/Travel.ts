/**
 * Where to? The two paid ways across town, one screen: down a subway entrance (a token, the stops the lines from here
 * reach) and in the back of a cab (what the meter will run to). The stops are a list on the left, as on a platform sign,
 * and on our own map on the right; either picks. Gameplay decides what is offered and does the ride (host.travel); the
 * screen shows it, then holds the black while you're under way and says where and when you come up.
 */
import { said } from '../said';
import type { TravelOffer, TravelStop, UiHost } from '../../shared/uiHost';
import type { Input } from '../../input/Input';
import type { NavItem } from '../MenuNav';
import type { MapModel } from '../map/MapModel';
import { AerialMap } from '../map/AerialMap';
import { F_UI } from '../fonts';
import { Modal } from './Modal';
import { cantRide, fare, hour, mins, purse } from '../travelWords';
import { esc } from '../util';

/** Our map with the stops on it: nothing else can be picked, and the road there runs through the stops between. */
class StopMap extends AerialMap {
  offer: TravelOffer | null = null; picked = '';
  onStop?: (id: string) => void;
  override tap(sx: number, sy: number) {
    let best = '', bd = 30;
    for (const s of this.offer?.stops ?? []) { const [x, y] = this.toScreen(s.x, s.z), d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; best = s.id; } }
    if (best) this.onStop?.(best);
  }
  /** All the stops and the place you stand, in view. */
  frame() {
    const o = this.offer; if (!o) return;
    const P = [o.from, ...o.stops], x0 = Math.min(...P.map((p) => p.x)), x1 = Math.max(...P.map((p) => p.x)), z0 = Math.min(...P.map((p) => p.z)), z1 = Math.max(...P.map((p) => p.z));
    const W = this.canvas.clientWidth || 800, H = this.canvas.clientHeight || 600;
    this.centerOn((x0 + x1) / 2, (z0 + z1) / 2, Math.min(1.2, W / (x1 - x0 + 260), H / (z1 - z0 + 260)));
  }
  override draw(force = false) {
    const was = this.dirtyKey; super.draw(force);
    const o = this.offer; if (!o || (!force && was === this.dirtyKey)) return;
    const g = this.g, to = o.stops.find((s) => s.id === this.picked), [fx, fy] = this.toScreen(o.from.x, o.from.z);
    g.save(); g.lineCap = g.lineJoin = 'round';
    if (to?.line) { // under the avenue; a cab goes by the streets, so it gets no line
      const via = o.stops.filter((s) => s.line === to.line && s.id !== to.id && (s.z - o.from.z) * (s.z - to.z) < 0).sort((a, b) => Math.abs(a.z - o.from.z) - Math.abs(b.z - o.from.z));
      for (const [w, c] of [[8, 'rgba(0,0,0,.7)'], [4, '#fff1d8']] as const) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(fx, fy); for (const s of [...via, to]) g.lineTo(...this.toScreen(s.x, s.z)); g.stroke(); }
    }
    for (const s of o.stops) {
      const [x, y] = this.toScreen(s.x, s.z), on = s.id === this.picked;
      g.beginPath(); g.arc(x, y, on ? 9 : 6, 0, 7); g.fillStyle = on ? '#ffbe14' : '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#000'; g.stroke();
    }
    g.beginPath(); g.rect(fx - 6, fy - 6, 12, 12); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#000'; g.stroke();
    if (to) {
      const [x, y] = this.toScreen(to.x, to.z); const k = this.k; g.font = `700 ${14 * k}px ${F_UI}`; g.textBaseline = 'middle';
      const w = g.measureText(to.name).width, left = x + w + 30 > this.canvas.clientWidth, bx = left ? x - w - 28 : x + 14, h = 13 * k;
      g.fillStyle = '#0a1326'; g.fillRect(bx, y - h, w + 14, 2 * h); g.fillStyle = '#fff1d8'; g.fillText(to.name, bx + 7, y + 1);
    }
    g.restore();
  }
}

export class Travel extends Modal {
  private offer: TravelOffer | null = null;
  private map: StopMap; private list = document.createElement('div'); private veil = document.createElement('div');
  private riding = false; private line = '';
  constructor(input: Input, private host: UiHost, model: MapModel, heroes: { name: string; x: number; z: number }[]) {
    super(input, 'u-travel');
    this.map = new StopMap(model, host.streets, heroes); this.map.baseUrl = host.baseUrl;
    this.map.onStop = (id) => { const i = this.offer?.stops.findIndex((s) => s.id === id) ?? -1; if (i < 0) return; if (this.map.picked === id) this.go(this.offer!.stops[i]); else this.nav.focus(i); };
    this.list.className = 'tv-list'; this.veil.className = 'tv-veil'; document.body.appendChild(this.veil);
    this.root.append(this.list, this.map.canvas);
    host.on('travel', () => this.openTravel());
    addEventListener('resize', () => { if (this.open) { this.map.frame(); this.map.draw(true); } });
  }
  openTravel() {
    const o = this.host.travel?.offer(); if (!o || this.riding) return;
    this.offer = o; this.line = ''; this.map.offer = o; const p = this.host.player();
    this.map.player = { x: p.x, z: p.z, yaw: p.heading ?? p.yaw, lead: p.lead }; this.map.picked = o.stops[0]?.id ?? '';
    this.show(); this.render(); this.map.frame(); this.map.draw(true);
  }
  private render(keep = false) {
    const o = this.offer!, cash = this.host.inventory().cash, items: NavItem[] = []; let line = '';
    const rows = o.stops.map((s, i) => {
      const head = s.lineName && s.lineName !== line ? `<h3>${esc((line = s.lineName))}${s.nextMin === undefined ? '' : `<small>next train ${s.nextMin < 0.75 ? 'now' : `in ${mins(s.nextMin)}`}</small>`}</h3>` : '';
      return `${head}<button class="tv-row${cantRide(o, s, cash) ? ' short' : ''}" data-i="${i}"><span><b>${esc(s.name)}</b>${s.note ? `<small>${esc(s.note)}</small>` : ''}</span><em class="a-num">${o.mode === 'cab' ? `<b>${fare(s.cents)}</b>` : ''}${mins(s.minutes)}</em></button>`;
    }).join('');
    this.list.innerHTML = `<header><h2>${esc(o.mode === 'cab' ? 'Where to?' : o.from.name)}</h2><p>${esc(purse(o, cash))}</p></header><div class="tv-rows">${rows || '<p class="tv-none">No trains from here tonight.</p>'}</div>
      ${this.line ? `<p class="tv-line">${esc(this.line)}</p>` : ''}<button class="tv-leave">${o.mode === 'cab' ? 'Never mind' : 'Back up the stairs'}</button>`;
    this.list.querySelectorAll<HTMLElement>('.tv-row').forEach((el) => { const s = o.stops[Number(el.dataset.i)];
      items.push({ el, activate: () => this.go(s), focus: () => { this.map.picked = s.id; this.map.draw(true); } }); });
    items.push({ el: this.list.querySelector('.tv-leave') as HTMLElement, activate: () => this.back() });
    this.setNav(items, keep);
  }
  private go(s: TravelStop) {
    const o = this.offer; if (!o || this.riding) return;
    const no = cantRide(o, s, this.host.inventory().cash); if (no) { this.line = no; this.render(true); return; }
    void this.ride(o, s);
  }
  /** Black, the ride, the stop's name and the hour, and up into the street. A cab you ride in the world takes no black. */
  private async ride(o: TravelOffer, s: TravelStop) {
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)), dark = o.mode === 'subway' || !!o.skip;
    this.riding = true;
    try {
      if (dark) { this.veil.innerHTML = ''; this.veil.classList.add('on'); await wait(420); }
      const r = await this.host.travel!.go(s.id);
      if (!r.ok) { this.line = said(r.text) ?? 'Not from here.'; this.render(true); return; }
      this.hide();
      if (dark) { const c = this.host.clock(); this.veil.innerHTML = `<div><b>${esc(s.name)}</b><span class="a-num">${esc(hour(c.minutes))}</span></div>`; await wait(1500); }
    } catch (e) { console.warn('travel: the ride failed', e); this.line = 'Not from here.'; if (this.open) this.render(true); } finally { this.veil.classList.remove('on'); this.riding = false; }
  }
  override update(dt: number) { if (!this.open || this.riding) return; super.update(dt); if (this.open) this.map.draw(); }
  protected override back() { this.hide(); }
  override hide(silent = false) { if (this.open && !this.riding) this.host.travel?.cancel(); super.hide(silent); }
}
