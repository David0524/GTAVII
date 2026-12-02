/**
 * Gameplay's clothing catalogue → our outfits. Gameplay sells garments by id and witness colour word
 * (src/gameplay/data/defaults.ts on claude/gameplay-74; docs/gameplay_wardrobe_mesh_needs.json) and
 * composes looks from them; this turns a piece list into an Outfit on top of a lead's base outfit,
 * then picks the modelled garment kit that fits (wardrobe/kits.ts), so any colour works on any kit.
 *   Character.setLook(pieces)           a composed look
 *   Character.setWardrobe('teddy.desk') gameplay's named sets (heroes.ts registers them through here)
 */
import type { Outfit, Fabric, TopKind, ShoeKind, HatKind } from './outfit';
import { kitFor } from './kits';

export interface LookPiece { garment: string; colour?: string }

/** witness colour words → sRGB hex (period-plausible dyes, not pure primaries) */
export const COLOUR_WORDS: Record<string, string> = {
  charcoal: '#3a3a3e', navy: '#1e2638', camel: '#a07a52', brown: '#5a3d2a', grey: '#6a6a68', gray: '#6a6a68', cream: '#d8cfc0',
  tan: '#b09070', black: '#1e1c20', white: '#e6e2da', red: '#a8302e', orange: '#c0602a', yellow: '#c99a35', green: '#3f5a3a',
  blue: '#34508a', 'dark blue': '#26304a', 'powder blue': '#8fa8c8', straw: '#c8b27a', blond: '#b89a60', burgundy: '#6a2430',
  olive: '#5e5a2a', rust: '#8e4a2e', khaki: '#b0a080', beige: '#bba98a', pink: '#d6a0b8', purple: '#5a3a6a', maroon: '#6e2228',
};
const hexOf = (word: string | undefined, fallback: string) => (word && (COLOUR_WORDS[word.toLowerCase()] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : null))) || fallback;
const fab = (color: string, o: Partial<Fabric> = {}): Fabric => ({ color, color2: o.color2 ?? color, pattern: o.pattern ?? 'solid', scale: o.scale ?? 0.02, rough: o.rough ?? 0.8, sheen: o.sheen ?? 0, fade: o.fade ?? 0.08, dirt: o.dirt ?? 0.05 });

const TOPS: Record<string, { kind: TopKind; sleeve: number; open?: number }> = {
  'g.shirt': { kind: 'dressShirt', sleeve: 1.97 }, 'g.short_sleeve': { kind: 'dressShirt', sleeve: 0.45, open: 1 }, 'g.print_shirt': { kind: 'printShirt', sleeve: 1.97, open: 2 },
  'g.blouse': { kind: 'blouse', sleeve: 0.95 }, 'g.turtleneck': { kind: 'turtleneck', sleeve: 1.97 }, 'g.undershirt': { kind: 'tank', sleeve: 0 },
  'g.t_shirt': { kind: 'tee', sleeve: 0.45 }, 'g.halter': { kind: 'shell', sleeve: 0 },
};
const SHOES: Record<string, ShoeKind> = { 'g.shoes': 'oxford', 'g.wingtips': 'wingtip', 'g.sneakers': 'sneaker', 'g.platforms': 'platform' };
const HATS: Record<string, HatKind> = { 'g.cap': 'flatCap', 'g.fedora': 'fedora', 'g.headscarf': 'headscarf' };

/** The look as an outfit (base: the lead's current outfit; pieces override slots). Also returns a wig colour, if any. */
export function composeLook(base: Outfit, pieces: LookPiece[], sex: number, seed: number): { outfit: Outfit; wig: string | null } {
  const o: Outfit = structuredClone(base);
  // a look is a whole outfit: what it doesn't name isn't worn (outerwear, tie, hat, glasses); bottoms and shoes carry over
  o.modelled = null; o.outer = null; o.tie = null; o.hat = null; o.glasses = null; let wig: string | null = null;
  for (const p of pieces) {
    const c = hexOf(p.colour, '#6a6a68');
    const top = TOPS[p.garment];
    if (top) { o.top = { ...o.top, kind: top.kind, sleeve: top.sleeve, open: top.open ?? o.top.open, fabric: fab(c, { pattern: p.garment === 'g.print_shirt' ? 'paisley' : 'solid', color2: p.garment === 'g.print_shirt' ? '#e6e2da' : c }) }; continue; }
    switch (p.garment) {
      case 'g.suit': o.outer = { kind: 'suitJacket', length: 0.28, lapel: 0.11, open: 0, sleeve: 1.97, belted: false, fabric: fab(c, { rough: 0.65, sheen: 0.12 }) }; o.bottom = { ...o.bottom, kind: 'trousers', length: 2.07, fabric: o.outer.fabric }; o.dress = false; o.tie = base.tie ?? { ...fab('#6e2228', { sheen: 0.4 }), width: 0.11 }; break;
      case 'g.sport_coat': o.outer = { kind: 'sportCoat', length: 0.27, lapel: 0.105, open: 1, sleeve: 1.97, belted: false, fabric: fab(c, { rough: 0.75 }) }; break;
      case 'g.leisure_suit': o.outer = { kind: 'leisureJacket', length: 0.24, lapel: 0.12, open: 1, sleeve: 1.97, belted: false, fabric: fab(c, { sheen: 0.25 }) }; o.bottom = { ...o.bottom, kind: 'trousers', length: 2.08, flare: 0.06, fabric: o.outer.fabric }; o.dress = false; break;
      case 'g.raincoat': o.outer = { kind: 'raincoat', length: 0.55, lapel: 0.09, open: 0.6, sleeve: 1.97, belted: true, fabric: fab(c, { rough: 0.6, sheen: 0.1 }) }; break;
      case 'g.windbreaker': o.outer = { kind: 'windbreaker', length: 0.08, lapel: 0, open: 0.4, sleeve: 1.97, belted: false, fabric: fab(c, { sheen: 0.25 }) }; break;
      case 'g.slacks': o.bottom = { ...o.bottom, kind: 'trousers', length: 2.08, flare: 0.025, fabric: fab(c) }; o.dress = false; break;
      case 'g.flares': o.bottom = { ...o.bottom, kind: 'trousers', length: 2.1, flare: 0.07, fabric: fab(c) }; o.dress = false; break;
      case 'g.jeans': o.bottom = { ...o.bottom, kind: 'jeans', length: 2.08, flare: 0.03, fabric: fab(c, { pattern: 'solid', rough: 0.85 }) }; o.dress = false; break;
      case 'g.midi_skirt': o.bottom = { ...o.bottom, kind: 'skirt', length: 0.1, flare: 0.07, fabric: fab(c) }; o.dress = false; break;
      case 'g.wrap_dress': { const f = fab(c, { sheen: 0.2 }); o.dress = true; o.top = { ...o.top, kind: 'blouse', sleeve: 0.95, fabric: f }; o.bottom = { ...o.bottom, kind: 'skirt', length: 0.05, flare: 0.07, fabric: f }; break; }
      case 'g.sunglasses': o.glasses = { kind: p.colour === 'gold-rimmed' ? 'aviator' : 'sun', frame: p.colour === 'gold-rimmed' ? '#b8963a' : '#1e1c20', tint: p.colour === 'tinted' ? 0.5 : 0.85, scale: 1 }; break;
      case 'g.wig': wig = hexOf(p.colour, '#3a2a1e'); break;
      default:
        if (SHOES[p.garment]) { o.shoes = { ...o.shoes, kind: SHOES[p.garment], color: c, color2: c }; break; }
        if (HATS[p.garment]) { o.hat = { kind: p.colour === 'straw' && p.garment === 'g.fedora' ? 'straw' : HATS[p.garment], fabric: fab(c) }; break; }
    }
  }
  const kc = kitFor(o, sex, seed);
  if (kc) o.modelled = { id: kc.id, keep: kc.keep, style: kc.style };
  return { outfit: o, wig };
}

/** Gameplay's named wardrobe sets (defaults.ts outfits), as piece lists. */
export const GAMEPLAY_SETS: Record<string, LookPiece[]> = {
  'teddy.desk': [{ garment: 'g.short_sleeve', colour: 'white' }, { garment: 'g.slacks', colour: 'brown' }, { garment: 'g.wingtips', colour: 'brown' }],
  'teddy.jacket': [{ garment: 'g.windbreaker', colour: 'navy' }, { garment: 'g.undershirt', colour: 'white' }, { garment: 'g.jeans', colour: 'dark blue' }, { garment: 'g.sneakers', colour: 'white' }, { garment: 'g.cap', colour: 'navy' }],
  'leisure.tan': [{ garment: 'g.leisure_suit', colour: 'tan' }, { garment: 'g.print_shirt', colour: 'orange' }, { garment: 'g.platforms', colour: 'brown' }],
  'leisure.blue': [{ garment: 'g.leisure_suit', colour: 'powder blue' }, { garment: 'g.print_shirt', colour: 'white' }, { garment: 'g.wingtips', colour: 'white' }],
  'raincoat.camel': [{ garment: 'g.raincoat', colour: 'camel' }, { garment: 'g.turtleneck', colour: 'black' }, { garment: 'g.slacks', colour: 'grey' }, { garment: 'g.wingtips', colour: 'black' }, { garment: 'g.fedora', colour: 'grey' }],
  'work.grey': [{ garment: 'g.undershirt', colour: 'grey' }, { garment: 'g.jeans', colour: 'dark blue' }, { garment: 'g.sneakers', colour: 'black' }, { garment: 'g.cap', colour: 'red' }],
  'delphine.evening': [{ garment: 'g.halter', colour: 'red' }, { garment: 'g.flares', colour: 'white' }, { garment: 'g.platforms', colour: 'red' }],
  'delphine.day': [{ garment: 'g.wrap_dress', colour: 'green' }, { garment: 'g.headscarf', colour: 'yellow' }, { garment: 'g.sneakers', colour: 'white' }],
  'delphine.plain': [{ garment: 'g.blouse', colour: 'cream' }, { garment: 'g.midi_skirt', colour: 'brown' }, { garment: 'g.sneakers', colour: 'brown' }],
  'nick.suit': [{ garment: 'g.sport_coat', colour: 'charcoal' }, { garment: 'g.turtleneck', colour: 'cream' }, { garment: 'g.slacks', colour: 'charcoal' }, { garment: 'g.wingtips', colour: 'black' }],
  'nick.weekend': [{ garment: 'g.short_sleeve', colour: 'yellow' }, { garment: 'g.slacks', colour: 'white' }, { garment: 'g.wingtips', colour: 'white' }, { garment: 'g.fedora', colour: 'straw' }],
};
