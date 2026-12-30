/**
 * The garage (gameplay bc6518e: carModsView / installMod / respray), Design A: the car you brought in as the hero
 * (the real render when the host has carThumb, else the drawn profile), its plate and paint; the jobs as dense rows
 * (fitted ones marked), and the body shop's respray as square swatches with the quick or the quality job.
 */
import { said } from '../said';
import type { Input } from '../../input/Input';
import type { UiHost } from '../../shared/uiHost';
import { Modal } from './Modal';
import type { NavItem } from '../MenuNav';
import { esc, money } from '../util';
import { carProfile } from './carProfile';
import { carArt, hydrateCarArt } from './carThumb';

const PAINTS: [string, string][] = [['Harvest gold', '#c8902c'], ['Avocado', '#6f7a3a'], ['Maroon', '#6e1f2a'], ['Sky blue', '#6fa3c8'], ['Midnight green', '#1f3a30'], ['Black', '#141414'], ['White', '#ece9e1'], ['Candy apple red', '#a3201f']];

export class Garage extends Modal {
  private car = '';
  private tier: 'quick' | 'quality' = 'quick';
  private msg = '';
  constructor(input: Input, private host: UiHost) { super(input, 'dimbg u-garage'); host.on('money', () => { if (this.open) this.render(true); }); }
  openGarage(car?: string) {
    const cars = this.host.cars?.() ?? []; if (!this.host.garage || !cars.length) return;
    this.car = car ?? cars[0].id; this.msg = ''; this.show(); this.render();
  }
  private render(keep = false) {
    const G = this.host.garage!, c = (this.host.cars?.() ?? []).find((x) => x.id === this.car); if (!c) return;
    const mods = G.mods(c.id), cash = this.host.inventory().cash, items: NavItem[] = [];
    const price = G.resprayPrice?.(this.tier);
    const paint = PAINTS.find(([n]) => n.toLowerCase() === c.colour.toLowerCase())?.[1] ?? '#777';
    this.root.innerHTML = `<div class="gr-a">
      <header class="gr-head"><div><span class="a-label">Garage · body shop</span><h2 class="a-voice">${esc(c.name)}</h2><span class="gr-sub">${c.year} · ${esc(c.colour)} · ${esc(c.plate)}</span></div>
        <div class="gr-cash"><span class="a-label">In your pocket</span><b class="a-num">${money(cash)}</b></div><button class="u-btn gr-leave">Leave</button></header>
      <div class="gr-car">${carArt(carProfile(c.name, paint), c.model, 'three-quarter')}</div>
      <section class="gr-jobs"><h4 class="a-label">Work on her · ${mods.length}</h4>${mods.map((m) => `<div class="gr-job${m.installed ? ' done' : ''}" data-id="${esc(m.id)}"><div><b>${esc(m.name)}</b>${m.note ? `<span>${esc(m.note)}</span>` : ''}</div><em class="a-num">${m.installed ? 'Fitted' : money(m.price)}</em></div>`).join('')}</section>
      <section class="gr-paint"><h4 class="a-label">Respray</h4>
        <div class="gr-tiers"><button data-t="quick" class="${this.tier === 'quick' ? 'on' : ''}">Quick job</button><button data-t="quality" class="${this.tier === 'quality' ? 'on' : ''}">Quality job</button>${price ? `<b class="a-num">${money(price)}</b>` : ''}</div>
        <div class="gr-sws">${PAINTS.map(([n, hex]) => `<button class="gr-sw${n.toLowerCase() === c.colour.toLowerCase() ? ' cur' : ''}" data-c="${esc(n)}"><i style="background:${hex}"></i><span>${esc(n)}</span></button>`).join('')}</div>
        ${this.msg ? `<p class="gr-msg">${esc(this.msg)}</p>` : ''}</section></div>`;
    this.root.querySelectorAll<HTMLElement>('.gr-job:not(.done)').forEach((r) => items.push({ el: r, activate: () => { const res = G.install(c.id, r.dataset.id!); this.msg = said(res.text) ?? (res.ok ? 'Done. She runs better already.' : 'Not today.'); this.render(true); } }));
    this.root.querySelectorAll<HTMLElement>('.gr-tiers button').forEach((b) => items.push({ el: b, activate: () => { this.tier = b.dataset.t as 'quick' | 'quality'; this.render(true); } }));
    this.root.querySelectorAll<HTMLElement>('.gr-sw:not(.cur)').forEach((b) => items.push({ el: b, activate: () => { const res = G.respray(c.id, b.dataset.c!, this.tier); this.msg = said(res.text) ?? (res.ok ? `${this.tier === 'quick' ? 'Ready tonight' : 'Ready in two days'}: ${b.dataset.c}.` : 'Not today.'); this.render(true); } }));
    items.push({ el: this.root.querySelector('.gr-leave') as HTMLElement, activate: () => this.hide() });
    this.setNav(items, keep);
    hydrateCarArt(this.root, this.host);
  }
}
