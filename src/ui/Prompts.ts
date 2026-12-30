/**
 * Button-prompt glyphs that follow the active device (keyboard keycaps, Xbox-style lettered buttons,
 * PlayStation-style shape buttons, touch labels). Drawn with CSS/SVG: generic shapes and letters,
 * no console-maker logos.
 */
import { DEFAULT_KEYS, padButton, type ButtonAction, type Input } from '../input/Input';
import { settings } from '../settings/Settings';

type Style = 'xbox' | 'playstation' | 'keyboard' | 'touch';

/** by button number (Gamepad.ts Btn): what is printed on it */
const PAD_FACE: { xbox: string; ps: string }[] = [['A', 'cross'], ['B', 'circle'], ['X', 'square'], ['Y', 'triangle'], ['LB', 'L1'], ['RB', 'R1'], ['LT', 'L2'], ['RT', 'R2'], ['VIEW', 'CREATE'], ['MENU', 'OPTIONS'], ['L3', 'L3'], ['R3', 'R3'], ['↑', '↑'], ['↓', '↓'], ['←', '←'], ['→', '→']].map(([xbox, ps]) => ({ xbox, ps }));
/** the triggers are read as such, not through the layout */
const TRIGGER: Partial<Record<ButtonAction, number>> = { aim: 6, fire: 7, sink: 6, rise: 7 };
const KEY_LABEL: Partial<Record<ButtonAction | 'crouch' | 'vehicle', string>> = {
  crouch: 'CTRL', vehicle: 'F',
  sprint: 'SHIFT', jump: 'SPACE', use: 'F', confirm: 'ENTER', back: 'ESC', photo: 'P', map: 'M', pause: 'ESC', hud: 'F3', rise: 'E', sink: 'Q', tabPrev: '[', tabNext: ']',
};
const XBOX_COLORS: Record<string, string> = { A: '#5fb548', B: '#d9473b', X: '#3f7fd6', Y: '#e8b92e' };
const PS_SHAPES: Record<string, string> = {
  cross: '<path d="M6 6L18 18M18 6L6 18" stroke="#7fa7e6" stroke-width="2.4" stroke-linecap="round"/>',
  circle: '<circle cx="12" cy="12" r="6.5" fill="none" stroke="#e5686a" stroke-width="2.3"/>',
  square: '<rect x="6" y="6" width="12" height="12" fill="none" stroke="#e48fc4" stroke-width="2.3"/>',
  triangle: '<path d="M12 5.5L19 17.5H5Z" fill="none" stroke="#4fcba9" stroke-width="2.2" stroke-linejoin="round"/>',
};

export const PROMPT_CSS = `
.t74-key { display:inline-flex; align-items:center; justify-content:center; min-width:1.7em; height:1.7em; padding:0 .4em;
  border:1.5px solid currentColor; border-radius:.3em; font:700 .72em/1 var(--f-ui); letter-spacing:.04em;
  vertical-align:middle; box-sizing:border-box; opacity:.95 }
.t74-face { display:inline-flex; width:1.75em; height:1.75em; border-radius:50%; background:#111c; border:1.5px solid #ffffff55;
  align-items:center; justify-content:center; vertical-align:middle; font:700 .8em/1 var(--f-ui) }
.t74-face svg { width:100%; height:100% }
.t74-pill { display:inline-flex; align-items:center; justify-content:center; height:1.6em; padding:0 .5em; border-radius:.8em;
  background:#111c; border:1.5px solid #ffffff55; font:700 .68em/1 var(--f-ui); letter-spacing:.05em; vertical-align:middle }
`;

/** The key the player has this action on now (a rebinding in Settings changes the prompt too). */
function keyName(action: ButtonAction): string {
  const code = settings.get('bindings')?.[action]?.keys?.[0] ?? DEFAULT_KEYS[action]?.[0];
  if (!code) return KEY_LABEL[action as keyof typeof KEY_LABEL] ?? action.toUpperCase();
  const NAMED: Record<string, string> = { BracketLeft: '[', BracketRight: ']', Backquote: '`', Backspace: 'BKSP', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Minus: '-', Equal: '=' };
  if (NAMED[code]) return NAMED[code];
  const n = code.replace(/^Key/, '').replace(/^Digit/, '').replace(/(Left|Right)$/, '').replace(/^Arrow/, '').replace(/^Mouse0$/, 'LMB').replace(/^Mouse2$/, 'RMB').replace(/^Control$/, 'CTRL').replace(/^Escape$/, 'ESC');
  return n.toUpperCase();
}

export function glyph(action: ButtonAction, style: Style): string {
  if (style === 'keyboard') return `<span class="t74-key">${keyName(action)}</span>`;
  if (style === 'touch') return `<span class="t74-pill">${action.toUpperCase()}</span>`;
  const b = padButton(action) ?? TRIGGER[action], l = b === undefined ? undefined : PAD_FACE[b];
  if (!l) return `<span class="t74-pill">${action.toUpperCase()}</span>`;
  if (style === 'xbox') {
    const c = XBOX_COLORS[l.xbox];
    return c ? `<span class="t74-face" style="color:${c}">${l.xbox}</span>` : `<span class="t74-pill">${l.xbox}</span>`;
  }
  const shape = PS_SHAPES[l.ps];
  return shape ? `<span class="t74-face"><svg viewBox="0 0 24 24">${shape}</svg></span>` : `<span class="t74-pill">${l.ps}</span>`;
}

/** "[glyph] Label" strip, re-rendered when the device changes. */
export function promptStrip(input: Input, items: [ButtonAction, string][]): string {
  const st = input.promptStyle;
  return items.map(([a, label]) => `<span style="margin-right:1.1em;white-space:nowrap">${glyph(a, st)} <span style="vertical-align:middle">${label}</span></span>`).join('');
}
