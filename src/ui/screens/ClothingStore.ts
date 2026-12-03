/**
 * Clothing store (gameplay bc6518e: clothingView / previewLook / buyPiece / wearLook / collectTailoring), Design A.
 * Left: the slots as a rail. Centre: that slot's pieces as dense ruled rows (tier, price, tailoring days, fit), with
 * the colourways as square swatches under the chosen one. Right: the mirror: what people on the street will read off
 * the look you're trying (gameplay's witness words, the hero), the price of what's new, and the decision.
 * Tailored pieces are ordered, not handed over: the screen says when they're ready and collects them when they are.
 */
import type { Input } from '../../input/Input';
import type { UiHost, ClothingPiece, ClothingSlot } from '../../shared/uiHost';
import { Modal } from './Modal';
import type { NavItem } from '../MenuNav';
import { esc, money } from '../util';

const SLOT_LABEL: Record<ClothingSlot, string> = { full: 'Suits & dresses', outer: 'Coats & jackets', top: 'Shirts & tops', bottom: 'Trousers & skirts', shoes: 'Shoes', hat: 'Hats', hair: 'Hair', eyes: 'Glasses' };
const SLOTS: ClothingSlot[] = ['full', 'outer', 'top', 'bottom', 'shoes', 'hat', 'eyes', 'hair'];

export class ClothingStore extends Modal {
  private shop = '';
  private slot: ClothingSlot = 'outer';
  private pick: { piece: string; colour: string } | null = null;
  private toastMsg = '';
  onToast?: (t: string) => void;
  constructor(input: Input, private host: UiHost) { super(input, 'dimbg u-clothes'); host.on('money', () => { if (this.open) this.render(true); }); }

  openStore(shop: string) {
    if (!this.host.clothing) return;
    this.shop = shop; this.pick = null; this.toastMsg = '';
    const v = this.host.clothing.view(shop);
    const first = SLOTS.find((s) => v.pieces.some((p) => p.slot === s)); if (first) this.slot = first;
    this.show(); this.render();
  }

  private render(keep = false) {
    const C = this.host.clothing!, v = C.view(this.shop), cash = this.host.inventory().cash;
    const slots = SLOTS.filter((s) => v.pieces.some((p) => p.slot === s));
    const pieces = v.pieces.filter((p) => p.slot === this.slot);
    // the mirror is never empty: the line's first piece is up until you pick another (oversight: a void at 1080p)
    if ((!this.pick || !pieces.some((p) => p.id === this.pick!.piece)) && pieces[0]) this.pick = { piece: pieces[0].id, colour: pieces[0].colours[0]?.colour ?? '' };
    const cur = this.pick ? v.pieces.find((p) => p.id === this.pick!.piece) ?? null : null;
    const look = this.pick ? C.preview([this.pick]) : [];
    const items: NavItem[] = [];
    this.root.innerHTML = `<div class="cs-a">
      <header class="cs-head"><div><span class="a-label">${esc(v.keeper && !v.name.includes(v.keeper) ? v.keeper : 'Clothier')}</span><h2 class="a-voice">${esc(v.name)}</h2></div>
        <div class="cs-cash"><span class="a-label">In your pocket</span><b class="a-num">${money(cash)}</b></div><button class="u-btn cs-leave">Leave</button></header>
      <nav class="cs-slots">${slots.map((s) => `<button data-s="${s}" class="${s === this.slot ? 'on' : ''}"><span>${SLOT_LABEL[s]}</span><i>${v.pieces.filter((p) => p.slot === s).length}</i></button>`).join('')}</nav>
      <section class="cs-list">${pieces.map((p) => row(p, this.pick)).join('') || '<p class="cs-empty">Nothing in this line today.</p>'}</section>
      <aside class="cs-mirror">
        <span class="a-label">In the mirror</span>
        ${cur ? `<div class="cs-cloth" style="--cloth:${swatch(this.pick!.colour)}"><i class="weave"></i>${garment(cur.slot)}</div><h3 class="a-voice">${esc(cur.name)}</h3><p class="cs-col">${esc(label(cur, this.pick!.colour))}</p>` : '<h3 class="a-voice cs-dim">Nothing in this line today</h3>'}
        ${look.length ? `<p class="cs-reads"><span>Reads as</span> ${look.map((w) => esc(w.trim())).filter(Boolean).join(' · ')}</p>` : ''}
        ${cur ? `<div class="cs-price"><span class="a-label">${cur.days ? `Tailored · ready in ${cur.days} day${cur.days > 1 ? 's' : ''}` : 'Off the rail'}</span><b class="a-num">${owned(cur, this.pick!.colour) ? 'Yours' : money(cur.price)}</b></div>` : ''}
        <div class="cs-btns"></div>
        ${v.tailoring?.length ? `<div class="cs-orders"><span class="a-label">At the tailor's</span>${v.tailoring.map((o) => `<div class="cs-order"><b>${esc(o.name)}</b><span>${o.ready ? 'Ready' : `Ready ${esc(o.readyLabel)}`}</span></div>`).join('')}</div>` : ''}
        ${this.toastMsg ? `<p class="cs-msg">${esc(this.toastMsg)}</p>` : ''}
      </aside></div>`;
    this.root.querySelectorAll<HTMLElement>('.cs-slots button').forEach((b) => items.push({ el: b, activate: () => { this.slot = b.dataset.s as ClothingSlot; this.pick = null; this.render(); } }));
    this.root.querySelectorAll<HTMLElement>('.cs-row').forEach((r) => {
      const p = pieces.find((x) => x.id === r.dataset.id)!;
      items.push({ el: r, activate: () => { this.pick = { piece: p.id, colour: this.pick?.piece === p.id ? this.pick.colour : p.colours[0]?.colour ?? '' }; this.toastMsg = ''; this.render(true); } });
      r.querySelectorAll<HTMLElement>('.cs-sw').forEach((sw) => items.push({ el: sw, activate: () => { this.pick = { piece: p.id, colour: sw.dataset.c! }; this.render(true); } }));
    });
    const btns = this.root.querySelector('.cs-btns')!;
    if (cur && this.pick) {
      const have = owned(cur, this.pick.colour);
      const add = (label: string, cls: string, fn: () => void) => { const b = document.createElement('button'); b.className = `u-btn ${cls}`; b.textContent = label; btns.appendChild(b); items.push({ el: b, activate: fn }); };
      if (!have) add(cur.days ? `Order · ${money(cur.price)}` : `Buy · ${money(cur.price)}`, 'primary', () => {
        const r = C.buy(this.shop, cur.id, this.pick!.colour);
        this.toastMsg = r === 'owned' ? 'Wrapped. It\'s yours.' : r === 'ordered' ? `Measured. Ready in ${cur.days} day${cur.days > 1 ? 's' : ''}.` : REASON[r] ?? r;
        this.render(true);
      });
      if (have) add('Wear it out', 'primary', () => { C.wear([this.pick!], { inShop: true }); this.toastMsg = 'You walk out in it.'; this.render(true); });
    }
    if (v.tailoring?.some((o) => o.ready)) { const b = document.createElement('button'); b.className = 'u-btn'; b.textContent = 'Collect from the tailor'; btns.appendChild(b); items.push({ el: b, activate: () => { C.collect(this.shop); this.toastMsg = 'Collected.'; this.render(true); } }); }
    const leave = this.root.querySelector('.cs-leave') as HTMLElement; items.push({ el: leave, activate: () => this.hide() });
    this.setNav(items, keep);
  }
}

/** The colourway as the player reads it: gameplay's label (US spelling), else the id. */
const label = (p: ClothingPiece, colour: string) => p.colours.find((c) => c.colour === colour)?.label ?? colour;
const owned = (p: ClothingPiece, colour: string) => !!p.colours.find((c) => c.colour === colour)?.owned;
const REASON: Record<string, string> = { no_money: 'Not enough on you.', closed: 'They\'re closing up.', no_fit: 'Nothing in your size.' };
function row(p: ClothingPiece, pick: { piece: string; colour: string } | null) {
  const on = pick?.piece === p.id;
  return `<div class="cs-row${on ? ' on' : ''}" data-id="${esc(p.id)}">
    <div class="cs-name"><b>${esc(p.name)}</b><span>${esc(p.tier)}${p.days ? ` · tailored, ${p.days} day${p.days > 1 ? 's' : ''}` : ''}${p.fits === false ? ' · <em>not your size</em>' : ''}</span></div>
    <b class="cs-p a-num">${p.colours.some((c) => c.owned) ? '<small>own one</small>' : ''}${money(p.price)}</b>
    ${on ? `<div class="cs-sws">${p.colours.map((c) => `<button class="cs-sw${c.colour === pick!.colour ? ' on' : ''}${c.owned ? ' own' : ''}" data-c="${esc(c.colour)}" title="${esc(c.label ?? c.colour)}"><i style="background:${swatch(c.colour)}"></i><span>${esc(c.label ?? c.colour)}</span></button>`).join('')}</div>` : ''}
  </div>`;
}
/** Period cloth colours by name; anything unknown reads as a mid grey rather than inventing a colour. */
const SW: Record<string, string> = { navy: '#1f2a44', charcoal: '#36383c', camel: '#b08a5a', brown: '#5a3e2b', tan: '#a8865c', olive: '#5d5f38', burgundy: '#5e1f2a', cream: '#e8dfc8', white: '#ece9e1', black: '#141414', grey: '#77787a', 'powder blue': '#9cb8d4', rust: '#9a4a26', mustard: '#c49a2c', 'bottle green': '#1f4232', plaid: '#6b4a3a', denim: '#3b4e6b', maroon: '#5c1c22', 'harvest gold': '#c8902c', avocado: '#6f7a3a' };
/** The garment drawn on the cloth, by slot (a tailor's chalk outline, not an icon): suit, coat, shirt, trousers, shoes, hat. */
const GARMENT: Partial<Record<ClothingSlot, string>> = {
  full: 'M20 18 L38 10 L50 30 L62 10 L80 18 L88 60 L76 62 L76 92 L24 92 L24 62 L12 60 Z M38 10 L46 44 L50 30 L54 44 L62 10 M50 44 V92',
  outer: 'M22 14 L40 8 L50 26 L60 8 L78 14 L88 64 L78 66 L78 96 L22 96 L22 66 L12 64 Z M40 8 L46 40 L50 26 L54 40 L60 8 M22 58 H78',
  top: 'M24 20 L40 12 L50 22 L60 12 L76 20 L86 50 L74 52 L74 90 L26 90 L26 52 L14 50 Z M40 12 L44 26 L50 22 L56 26 L60 12 M50 22 V90',
  bottom: 'M30 10 H70 L74 92 H56 L50 40 L44 92 H26 Z M30 18 H70',
  shoes: 'M14 62 C14 50 30 48 40 50 L58 56 C72 58 86 60 86 70 V74 H14 Z M14 70 H86',
  hat: 'M14 64 C30 56 70 56 86 64 C70 72 30 72 14 64 Z M32 61 C32 36 40 28 50 31 C60 28 68 36 68 61 M32 53 H68',
};
const garment = (slot: ClothingSlot) => GARMENT[slot] ? `<svg class="cs-garment" viewBox="0 0 100 100" aria-hidden="true"><path d="${GARMENT[slot]}"/></svg>` : '';
const swatch = (c: string) => SW[c.toLowerCase()] ?? '#808080';
