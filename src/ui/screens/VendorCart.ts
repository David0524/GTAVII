/**
 * A street vendor's cart (board 16): the short menu GTA gives at a hot-dog stand, in our own voice. A small card by the
 * cart's side of the screen, not a shop screen: what he's selling (three or four things, the price on each), what's in
 * your pocket, and a line from him. Buy one and it's eaten or pocketed on the spot (gameplay applies it); the card says
 * so and goes. Closed, short of cash, or he won't serve you: the card says that instead. The world stays live behind it.
 */
import type { UiHost } from '../../shared/uiHost';
import type { UiEvents } from '../../shared/uiEvents';
import type { Input } from '../../input/Input';
import type { NavItem } from '../MenuNav';
import { Modal } from './Modal';
import { esc, money } from '../util';

const CART: Record<string, string> = {
  hot_dog: 'Hot dog cart', pretzel_knish: 'Pretzels and knishes', italian_ice: 'Italian ices', nut_roaster: 'Hot nuts', coffee_cart: 'Coffee cart',
  fruit_stand: 'Fruit stand', flower_stand: 'Flower stand', newsstand: 'Newsstand', shoeshine: 'Shoeshine', peddler: 'Peddler',
};
const THANKS = ['There you go.', 'Enjoy.', 'Next.', 'Come again.'];
const usd = (c: number) => (c === 0 ? 'On the house' : money(c / 100));

export class VendorCart extends Modal {
  private menu: UiEvents['vendorMenu'] | null = null;
  private line = '';
  private closeAt = 0; private t = 0;
  constructor(input: Input, private host: UiHost) {
    super(input, 'u-vendor');
    host.on('vendorMenu', (m) => this.openMenu(m));
    host.on('money', () => { if (this.open && !this.closeAt) this.render(); });
  }
  openMenu(m: UiEvents['vendorMenu']) {
    this.menu = m; this.closeAt = 0; this.t = 0;
    this.line = m.refuses ? 'Not you. Keep walking.' : m.open === false ? 'Closed up. Try tomorrow.' : m.regular ? 'The usual?' : '';
    this.show(); this.render();
  }
  private render() {
    const m = this.menu!; const cash = this.host.inventory().cash, items: NavItem[] = [];
    const shut = m.refuses || m.open === false;
    this.root.innerHTML = `<div class="vc-card"><div class="vc-head"><b>${esc(CART[m.kind] ?? 'Street cart')}</b><span class="a-num">${money(cash)}</span></div>
      ${this.line ? `<p class="vc-line">${esc(this.line)}</p>` : ''}
      <div class="vc-list">${shut ? '' : m.goods.map((g, i) => `<button class="vc-row${(g.affordable ?? cash * 100 >= g.cents) ? '' : ' short'}" data-i="${i}"><span>${esc(g.name)}</span><b class="a-num">${g.perk && g.listCents ? `<s>${usd(g.listCents)}</s> ` : ''}${usd(g.cents)}</b></button>`).join('')}</div>
      <button class="vc-leave">Leave</button></div>`;
    this.root.querySelectorAll<HTMLElement>('.vc-row').forEach((b) => {
      const g = m.goods[Number(b.dataset.i)];
      items.push({ el: b, activate: () => {
        if (this.closeAt) return;
        if (!(g.affordable ?? this.host.inventory().cash * 100 >= g.cents)) { this.line = `That's ${usd(g.cents)}. You're short.`; this.render(); return; }
        const ok = this.host.vendorBuy?.(m.vendor, g.id) ?? false;
        this.line = ok ? THANKS[Math.floor(Math.random() * THANKS.length)] : 'He shakes his head.';
        this.render(); if (ok) this.closeAt = this.t + 1.4;
      } });
    });
    items.push({ el: this.root.querySelector('.vc-leave') as HTMLElement, activate: () => this.hide() });
    this.setNav(items);
  }
  update(dt: number) {
    if (!this.open) return;
    this.t += dt;
    if (this.closeAt && this.t > this.closeAt) { this.hide(); return; }
    super.update(dt);
  }
  protected back() { this.hide(); }
}
