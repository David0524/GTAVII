import { us } from '../core/usText';
import { Emitter } from '../core/events';
import type { Inventory } from './inventory';
import type { Registry } from './registry';
import type { OutfitDef } from '../data/schema';

/**
 * Player wardrobe. Outfits are owned per lead and kept at that lead's home; you change at home (or
 * walk out of a clothing store in what you just bought). The worn outfit drives
 *  - the characters stream's `Character.setWardrobe(wardrobeSet)` (event `wear`), and
 *  - witness descriptions: what people remember is the loudest piece and its colour.
 */
export interface Look { outfit: string; pieces: { slot: string; noun: string; colour: string; style: string }[]; headline: string; words: string[] }
export interface WardrobeEvents extends Record<string, unknown> { wear: { lead: string; outfit: string; wardrobeSet: string; look: { garment: string; colour: string }[] } }

/** what a witness remembers first; a wig and dark glasses are disguise gear (hair 2.2, eyes 1.5) */
const SALIENCE: Record<string, number> = { full: 5, outer: 4, top: 3, hat: 2.5, hair: 2.2, bottom: 2, eyes: 1.5, shoes: 0.5 };

type Piece = Look['pieces'][number];
const P = (slot: string, noun: string, colour: string, style = 'dressy'): Piece => ({ slot, noun, colour, style });
/**
 * What the leads have on as the story dresses them, act by act: the bodies of characters/heroes.ts, in a witness's words. (Central looked for a red halter
 * top and white flares while Delphine wore her dark red dress.) What the player has bought and put on is described by its own pieces.
 */
const OWN: Record<string, { outfit: string; acts: Piece[][] }> = {
  'char.teddy_arce': { outfit: 'outfit.teddy_desk', acts: [
    [P('top', 'short-sleeve shirt', 'cream', 'casual'), P('bottom', 'slacks', 'brown'), P('shoes', 'shoes', 'black')],
    [P('outer', 'sport coat', 'tan'), P('top', 'shirt', 'white'), P('bottom', 'slacks', 'brown'), P('shoes', 'shoes', 'black')],
    [P('top', 'shirt', 'white', 'casual'), P('bottom', 'slacks', 'charcoal'), P('shoes', 'shoes', 'black')]] },
  'char.delphine_moore': { outfit: 'outfit.delphine_strip', acts: [
    [P('full', 'dress', 'dark red'), P('shoes', 'pumps', 'black')],
    [P('outer', 'raincoat', 'tan'), P('top', 'blouse', 'cream', 'casual'), P('bottom', 'slacks', 'navy'), P('shoes', 'sandals', 'tan')],
    [P('full', 'pantsuit', 'camel'), P('top', 'top', 'cream'), P('shoes', 'pumps', 'brown')]] },
  'char.nick_varelas': { outfit: 'outfit.nick_suit', acts: [
    [P('full', 'suit', 'navy'), P('top', 'shirt', 'white'), P('shoes', 'loafers', 'brown')],
    [P('full', 'suit', 'navy'), P('top', 'shirt', 'white'), P('shoes', 'loafers', 'brown')],
    [P('full', 'suit', 'charcoal'), P('top', 'shirt', 'white'), P('shoes', 'loafers', 'brown')]] },
};
function lookOf(outfit: string, pieces: Piece[]): Look {
  const words = [...pieces].sort((a, b) => (SALIENCE[b.slot] ?? 0) - (SALIENCE[a.slot] ?? 0)).filter((p) => p.slot !== 'shoes').map((p) => us(`${p.colour} ${p.noun}`)); // the witness words are text the player reads (radio, HUD)
  return { outfit, pieces, headline: words[0] ?? 'dark clothes', words };
}

export class Wardrobe extends Emitter<WardrobeEvents> {
  constructor(private reg: Registry, private inv: Inventory) { super(); }

  /** the story's act: his own clothes change with it */
  act = 1;
  owned(lead: string) { return [...this.inv.ensure(lead).outfits]; }
  wearing(lead: string) { return this.inv.ensure(lead).wearing; }

  /** Change outfit. `atHome` (engine/interior knows) or `justBought` lets you change. */
  change(lead: string, outfit: string, where: { atHome?: boolean; justBought?: boolean }): boolean {
    const l = this.inv.ensure(lead);
    if (!l.outfits.has(outfit)) return false;
    if (!where.atHome && !where.justBought) return false;
    if (l.wearing === outfit) return true;
    l.wearing = outfit;
    const o = this.reg.outfits.get(outfit)!;
    // `look`: the composed pieces, for characters' Character.setLook([{garment, colour}]) (same g.* ids); wardrobeSet stays as the fallback
    this.emit('wear', { lead, outfit, wardrobeSet: o.wardrobeSet, look: o.pieces.map((p) => ({ garment: p.garment, colour: p.colour })) });
    return true;
  }

  look(lead: string): Look {
    const on = this.wearing(lead), own = OWN[lead], l = own?.outfit === on ? lookOf(on, own.acts[Math.max(0, Math.min(own.acts.length, this.act) - 1)]) : describeOutfit(this.reg, this.reg.outfits.get(on));
    const g = this.inv.ensure(lead).grooming;
    return g ? { ...l, words: [...l.words, g] } : l;
  }
}

export function describeOutfit(reg: Registry, o: OutfitDef | undefined): Look {
  if (!o) return { outfit: '', pieces: [], headline: 'dark clothes', words: ['dark clothes'] };
  const pieces = o.pieces.map((p) => { const g = reg.garments.get(p.garment)!; return { slot: g.slot, noun: g.noun, colour: p.colour, style: g.style }; });
  return lookOf(o.id, pieces);
}
