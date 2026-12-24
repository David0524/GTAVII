/**
 * The credits, as narrative writes and checks them (content/credits.json, built by narrative/tools/credits.py). A line with `required` is asked
 * for by a license: shown whole, never shortened. The full license texts are public/data/ui/licences.json (tools/ui/credits.ts reads them from
 * the files that ship). `closing` is what became of everybody: the page after the last October visit, before the roll.
 */
import FILE from '../../../content/credits.json';
export interface CreditSection { title: string; lines: { role?: string; text: string; href?: string; required?: string }[] }
export interface ClosingCard { who: string; lines: { text: string; if?: string }[] }
export const CREDITS = (FILE as unknown as { sections: CreditSection[] }).sections;
export const CLOSING = (FILE as unknown as { closing: ClosingCard[] }).closing;
/** What each card says for the way this story went: the first line whose flag holds, or that has none. */
export const closingFor = (flag: (name: string) => unknown) => CLOSING.flatMap((c) => { const l = c.lines.find((q) => !q.if || !!flag(q.if)); return l ? [{ who: c.who, text: l.text }] : []; });
/** The three October visits, after which the story is over. */
export const LAST_VISITS = ['flag.october_teddy', 'flag.october_delphine', 'flag.october_nick'];
