/** Which 1974 cut (face/groom.ts) a person wears: by name where the cast sheet says more than a style can, else by the style. */
import type { Appearance } from '../body/appearance';
export interface CutPick { cut: string; colour?: string; grey?: number; gloss?: number; curly?: number }
const BY_NAME: Record<string, CutPick> = {
  odessa_pruitt: { cut: 'bun', grey: 0.92 }, ruth_calloway: { cut: 'chignon', gloss: 0.4 }, eleni_varelas: { cut: 'chignon', grey: 0.14, gloss: 0.4 }, rita_haines: { cut: 'bobLong', grey: 0, gloss: 1 },
  mi_sook_baek: { cut: 'perm', gloss: 0.3 }, howard_lisle: { cut: 'sidePart', gloss: 0.4 }, carmen_arce: { cut: 'setCurls' }, anna_moretti: { cut: 'bun' }, inez_rivera: { cut: 'bun' }, mei_lin_chow: { cut: 'bobShort', gloss: 0.5 },
  jimmy_brannock: { cut: 'shag' }, ricky_vail: { cut: 'shag' }, walter_feeney: { cut: 'sidePart' }, obadiah_vane: { cut: 'sidePart' }, janos_tibor: { cut: 'sidePart' }, myrna_pelletier: { cut: 'setCurls', grey: 0 },
};
/** the hair of the face: brows always (women's narrower by the card share), a moustache, sideburns or a beard as the sheet has it */
export function faceHairFor(hero: string | undefined, app: Appearance): { grow: string[]; colour: string; grey: number; share: number; gap?: [number, number, number] } | null {
  if (OFF || !hero) return null; const f = app.sex < 0.5, grow = ['brow'], k = app.facialHair, id = hero.replace(/^char\./, '');
  if (!f) { if (/moust/i.test(k)) grow.push(/manny_soto|hector_villalba|earl_poole|rizo_147|dwayne_little/.test(id) ? 'pencil' : 'moustache'); if (/sideburn/i.test(k)) grow.push('sideburns'); if (k === 'beard') grow.push('beard'); }
  if (PHOTO_BROWS.has(id)) grow.splice(grow.indexOf('brow'), 1);
  const h = BROW[id] ?? { colour: app.hair.color, grey: app.hair.grey * 0.6 }; return { grow, ...h, share: f ? 0.05 : 0.14, /* (the photographed hairs are in the map; these only lift off the skin) */ ...(id === 'teddy_arce' ? { gap: [0.0385, 0.0013, 0.25] as [number, number, number] } : {}) }; // (gap: the scar through his left eyebrow)
}
/** every common head's map carries photographed brow hairs (tools/faces/skins.py): no strands over them (they stood as dark clots) */
const PHOTO_BROWS = { has: (_id: string) => !(typeof location !== 'undefined' && location.search.includes('browstrands')) };
const BROW: Record<string, { colour: string; grey: number }> = { carl_mayhew: { colour: '#a98f68', grey: 0.1 }, bernard_ostrow: { colour: '#e6e0d6', grey: 0.9 }, odessa_pruitt: { colour: '#8d8984', grey: 0.6 }, nick_varelas: { colour: '#2a2420', grey: 0.15 }, rita_haines: { colour: '#120e0c', grey: 0.05 }, eleni_varelas: { colour: '#241d1a', grey: 0 }, pier17_detective: { colour: '#241c18', grey: 0 } };
/** glasses that hang on a chain, sit in the hair or are for reading: not worn in a scene (cast sheets) */
export const GLASSES_OFF = new Set(['char.ruth_calloway', 'char.eleni_varelas', 'char.odessa_pruitt', 'char.carmen_arce']);
const OFF = typeof location !== 'undefined' && location.search.includes('oldcuts');
/** (hero '': a passer-by on one of the pool's common heads) */
export function cutFor(hero: string | undefined, app: Appearance): CutPick | null {
  if (OFF || hero === undefined) return null; const n = BY_NAME[hero.replace(/^char\./, '')]; if (n) return n; const f = app.sex < 0.5;
  switch (app.hair.style) {
    case 'slick': return { cut: 'slick', gloss: 0.8 }; case 'pompadour': return { cut: 'slick', gloss: 1 };
    case 'sidePart': case 'short': return { cut: f ? 'bobShort' : 'sidePart' }; case 'combOver': return { cut: 'combOver' }; case 'bald': return { cut: 'fringe' };
    case 'updo': return { cut: 'chignon' }; case 'setCurls': case 'pressedCurl': return { cut: 'setCurls' }; case 'bob': case 'pageboy': case 'pixie': return { cut: f ? 'bobShort' : 'sidePart' };
    case 'flip': case 'longStraight': case 'centerPart': return { cut: f ? 'bobLong' : 'sidePart' }; case 'shag': case 'feathered': case 'earLength': return { cut: 'shag' };
    case 'ponytail': return { cut: 'ponytail' }; case 'afroShort': return { cut: 'afroShort', curly: 1 }; case 'afro': return { cut: 'afro', curly: 1 }; case 'curlyMid': return { cut: 'perm', curly: 0.4 };
    default: return null; // (buzz and cornrows keep their own)
  }
}
