/**
 * Printed weapon silhouettes for the wheel (oversight: three slots showed the same pistol). One flat cream shape per class,
 * drawn like the cut-outs in a 1974 gun catalog: a snub-nose and a service revolver, an automatic, a derringer, a pump
 * shotgun, a sawed-off, a rifle, a blade (knife or razor), a club. The class comes from the weapon's id and name; the
 * engine's rendered thumbnail still replaces it when one arrives.
 */
export type WeaponClass = 'snub' | 'revolver' | 'automatic' | 'derringer' | 'pump' | 'sawedoff' | 'rifle' | 'blade' | 'club';

export function weaponClass(id: string, name = ''): WeaponClass {
  const s = `${id} ${name}`.toLowerCase();
  if (/derringer|two-shot/.test(s)) return 'derringer';
  if (/sawed|sawn|coach/.test(s)) return 'sawedoff';
  if (/shotgun|12-gauge|pump|farmhand/.test(s)) return 'pump';
  if (/rifle|\.30|longshot|carbine|30-30/.test(s)) return 'rifle';
  if (/snub|pocket|detective|\.22/.test(s)) return 'snub';
  if (/auto|\.45|9mm|pistol|colt 1911/.test(s)) return 'automatic';
  if (/knife|razor|blade|shiv|switch/.test(s)) return 'blade';
  if (/bat|club|sap|blackjack|nightstick|pipe|bottle/.test(s)) return 'club';
  return 'revolver';
}

/** viewBox 0 0 64 28, facing right, grip down-left; flat fills (the printed cut-out) */
const PATHS: Record<WeaponClass, string> = {
  snub: 'M14 9h22l2-2h4v6H36l-1 2h-6c-1 0-2 1-2 2v1h-5l-3 9h-8l4-11-3-1z M24 15a3 3 0 1 0 0.1 0z',
  revolver: 'M10 9h22l1-2h22v4H34l-1 3h-5c-1 0-2 1-2 2v1h-5l-3 9h-8l4-11-3-1z M22 15a3 3 0 1 0 0.1 0z',
  automatic: 'M10 7h36v6H31l-2 3h-5l-3 10h-8l4-13h-7z M30 13v3',
  derringer: 'M20 10h18v3H38v2H30l-2 2h-3l-2 7h-6l3-9-2-1z M20 13h18',
  pump: 'M2 14l12-3h46v3H40v3H24v-3h-6l-6 6H2z M26 17h12',
  sawedoff: 'M8 13l8-2h28v2h4v2H30v2h-6l-6 6H8l6-6H8z',
  rifle: 'M2 15l14-3h46v2H34l-2 2H20l-8 5H2z M28 9h10v3H28z',
  blade: 'M8 15h16l2-2h30l-6 5H26l-2-1H8z',
  club: 'M6 17l44-7c3 0 6 1 6 3s-3 3-6 3L8 20c-2 0-3-1-2-3z',
};

export function weaponGlyph(cls: WeaponClass, w = 64) {
  return `<svg class="wg wg-${cls}" viewBox="0 0 64 28" width="${w}" height="${Math.round(w * 28 / 64)}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${PATHS[cls]}"/></svg>`;
}

const LABEL: Record<WeaponClass, string> = { snub: 'Snub', revolver: 'Revolver', automatic: 'Automatic', derringer: 'Derringer', pump: 'Pump gun', sawedoff: 'Sawed-off', rifle: 'Rifle', blade: 'Blade', club: 'Club' };
/** The slot's label: the class in a word and the caliber when the name has one ("Revolver .38", "Sawed-off 12-ga"), which
 *  always fits under the icon; blades and clubs by their own noun ("Straight razor" → "Razor"). */
export function weaponShort(name: string, id = '') {
  const cls = weaponClass(id, name), n = name.toLowerCase();
  if (cls === 'blade') return /razor/.test(n) ? 'Razor' : 'Knife';
  if (cls === 'club') { const m = /(bat|sap|blackjack|nightstick|pipe|bottle)/.exec(n); return m ? m[1][0].toUpperCase() + m[1].slice(1) : 'Club'; }
  const cal = /(\.\d{2,3})|(\d{2})-gauge|(\d{2})-ga/.exec(n);
  const c = cal ? (cal[1] ?? `${cal[2] ?? cal[3]}-ga`) : '';
  return c ? `${LABEL[cls]} ${c}` : LABEL[cls];
}
