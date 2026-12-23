/**
 * The outcome cards' words (narrative content/ui/ui_cards.json, b59f49ed; copied to src/ui/data like the news
 * templates): a head of 1-4 words in the film-reel voice and one optional line with fields. Never the same variant
 * twice running per kind; the line is dropped when any field it names is missing or zero. Never "Mission passed",
 * "Wasted" or "Busted".
 */
import cards from './data/ui_cards.json';

export type CardKind = 'mission_passed' | 'mission_failed' | 'side_passed' | 'hospital' | 'custody' | 'released' | 'escaped';
type Variant = { head: string; sub?: string };
const last = new Map<CardKind, number>();

export function cardWords(kind: CardKind, fields: Record<string, string | number | null | undefined> = {}, rnd = Math.random): { head: string; sub: string | null } {
  const list = (cards as unknown as Record<string, Variant[]>)[kind] ?? [];
  if (!list.length) return { head: '', sub: null };
  let i = Math.floor(rnd() * list.length);
  if (list.length > 1 && i === last.get(kind)) i = (i + 1) % list.length;
  last.set(kind, i);
  const v = list[i];
  let ok = true;
  const sub = (v.sub ?? '').replace(/\{(\w+)\}/g, (_, k: string) => { const f = fields[k]; if (f === undefined || f === null || f === '' || f === 0 || f === '$0.00') ok = false; return String(f ?? ''); });
  return { head: v.head, sub: ok && sub.trim() ? sub : null };
}
