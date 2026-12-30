/**
 * Modal screen base for in-play overlays (shop counter, lead picker, weapon selector, dialogue
 * choices). Owns its MenuNav; closes on back/pause; the HUD hides while one is open.
 */
import type { Input } from '../../input/Input';
import { MenuNav, type NavItem } from '../MenuNav';
import { glyph } from '../Prompts';

export class Modal {
  readonly root = document.createElement('div');
  readonly nav: MenuNav;
  open = false;
  onClose?: () => void;
  static current: Modal | null = null;
  /** a screen let go of the mouse itself: the browser says so a moment later, and that is not the player's Esc (a quick tap
   *  of the weapon wheel opened the map) */
  static letGo = false;
  private tookMouse = false;
  /** a screen that made way for another one still owes the player his mouse: the last screen of the row gives it back
   *  (the booking, then "The next morning.": he stood outside and could not turn until he clicked) */
  private static owed = false;

  constructor(protected input: Input, cls: string) {
    this.nav = new MenuNav(input);
    this.root.className = `u-screen ${cls}`;
    this.root.style.display = 'none';
    document.body.appendChild(this.root);
  }
  protected show() {
    Modal.current?.hide(true);
    Modal.current = this; this.open = true; this.root.style.display = ''; this.root.classList.add('modal-open'); document.body.classList.add('u-modal');
    if (document.pointerLockElement) { Modal.letGo = true; this.tookMouse = true; document.exitPointerLock?.(); }
    else if (Modal.owed) this.tookMouse = true;
    Modal.owed = false;
  }
  hide(silent = false) {
    if (!this.open) return;
    this.open = false; this.root.style.display = 'none'; this.root.classList.remove('modal-open'); document.body.classList.remove('u-modal');
    if (Modal.current === this) Modal.current = null;
    // the mouse goes back to the game with the screen that took it (allowed without a click: the page let go, not the player)
    if (this.tookMouse) { this.tookMouse = false; if (silent) { Modal.owed = true; setTimeout(() => this.settle(), 0); } else this.input.capture(); }
    if (!silent) this.onClose?.();
  }
  /** nobody took the screen's place: the mouse goes back to the game now ("Wait until 9:00 PM" is followed by a film, not by a screen, and
   *  he could not turn until he clicked) */
  private settle() { if (Modal.owed && !Modal.current) { Modal.owed = false; this.input.capture(); } }
  setNav(items: NavItem[], keep = false) { this.nav.set(items, keep); }
  /** Footer prompts that follow the active device. */
  footer(extra: [string, string][] = []): string {
    const st = this.input.promptStyle;
    if (st === 'touch') return extra.length ? extra.map(([, l]) => `<span>${l}</span>`).join('') : '';
    return [[glyph('confirm', st), 'Select'], [glyph('back', st), 'Back'], ...extra].map(([g, l]) => `<span>${g} ${l}</span>`).join('');
  }
  update(dt: number) {
    if (!this.open) return;
    if (this.input.pressed('pause')) { this.hide(); return; }
    if (this.nav.update(dt) === 'back') this.back();
  }
  protected back() { this.hide(); }
}
