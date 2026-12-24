/** HELP, under System: the help cards the player has met, to read again, in the words for the hands he plays with now. */
import type { UiHost } from '../../shared/uiHost';
import type { NavItem } from '../MenuNav';
import type { Tab } from './PauseHub';
import { LESSONS, keyName, wordsOf, type Met } from '../lessons';
import { esc } from '../util';

export class HelpTab implements Tab {
  id = 'help'; label = 'HELP'; group = 'System';
  el = document.createElement('div');
  constructor(private host: UiHost, private met: () => Record<string, Met>) { this.el.className = 'u-scroll u-help'; }
  open(setNav: (items: NavItem[], keep?: boolean) => void) {
    const inp = this.host.input, on = inp.activeDevice === 'touch' ? 'touch' as const : inp.activeDevice === 'kbm' ? 'keys' as const : 'pad' as const, met = this.met();
    const glyph = (a: string) => keyName(inp.glyph(a as Parameters<typeof inp.glyph>[0], on === 'keys' ? 'mouse' : 'pad')), list = LESSONS.filter((l) => (met[l.verb]?.n ?? 0) > 0 || met[l.verb]?.done);
    this.el.innerHTML = list.length ? `<ul>${list.map((l) => { const [a, b] = wordsOf(l, on, glyph); return `<li><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}</li>`; }).join('')}</ul>` : '<p class="none">What you learn on the street is kept here.</p>';
    setNav([]);
  }
}
