/** What the record's own words say beyond its fields: where the fire escape hangs, where the house door is, pale or dark window heads, bands across the front, a ground floor in another color.
 *  Research's fields (`fireAt`, `doorAt`, `bands`) go before the words; what neither says stays open. Windows are counted from the left, seen from the street, from 0. */
export interface Said { fireAt?: [number, number]; full?: boolean; door?: 'middle' | 'left' | 'right'; doorPale?: boolean; bands?: 'heads' | 'both' | 'thin'; headTone?: 'pale' | 'dark'; foot?: string; rustic?: boolean; painted?: string }
const PALE = '(?:pale|white|light|cream)', W = (s: string) => new RegExp(s, 'i');
/** only the street the front looks at: "tenthAvenue: ... west46th: ..." */
export function part(words: string, r: { ave?: number; street?: number }): string {
  const P = [...words.matchAll(/(?:^|\s)([a-z]+(?:\d+(?:st|nd|rd|th))?|[a-z]+Avenue\w*|avenue\w*|broadway):\s/gi)]; if (P.length < 2) return words;
  const own = P.findIndex((m) => (r.ave ? /ave|broadway/i.test(m[1]) : m[1].includes(String(r.street)))), i = Math.max(0, own); return words.slice(P[i].index!, P[i + 1]?.index ?? words.length);
}
export function said(r: any): Said {
  const w = part(r.words ?? '', r), n: number = r.bays ?? 0, o: Said = {};
  // the fire escape
  const at = /^(\d)(?:-(\d))?(.*)$/.exec(r.fireAt ?? ''); if (at) { o.fireAt = [+at[1] - 1, +(at[2] ?? at[1]) - 1]; if (/full/.test(at[3])) o.full = true; }
  else { const f = /[^.;]*fire escape[^.;]*/i.exec(w)?.[0] ?? '', q = /fire escapes?[^,.;]*/i.exec(f)?.[0] ?? '';
    if (/no fire escape/i.test(f)) { /* none seen on the front */ }
    else if (/(long|across the (upper|whole|full)|over most|full[- ]width)/i.test(f) && n) { o.fireAt = [0, n - 1]; o.full = true; }
    else if (/second and third/i.test(q)) o.fireAt = [1, 2]; else if (/third and fourth/i.test(q)) o.fireAt = [2, 3]; else if (/first and second/i.test(q)) o.fireAt = [0, 1];
    else if (n >= 2 && /middle left|left middle|left of (the )?(middle|center)/i.test(q)) o.fireAt = n > 3 ? [Math.floor(n / 2) - 1, Math.floor(n / 2)] : [0, Math.min(1, n - 1)];
    else if (n >= 2 && /middle right|right middle/i.test(q)) o.fireAt = n > 4 ? [Math.floor(n / 2), Math.floor(n / 2) + 1] : [Math.max(0, Math.ceil(n / 2) - 1), Math.ceil(n / 2)];
    else if (/middle|center|central/i.test(q)) o.fireAt = undefined; else if (n >= 3 && /left/i.test(q)) o.fireAt = [0, 1]; else if (n >= 3 && /right/i.test(q)) o.fireAt = [n - 2, n - 1]; if (o.fireAt === undefined) delete o.fireAt; }
  // the house door
  const D: string = r.doorAt ?? ''; if (D) { o.door = /^middle/.test(D) ? 'middle' : /right/.test(D) ? 'right' : 'left'; if (/pale|white/.test(D)) o.doorPale = true; }
  else { if (W('(central|center|middle)[^,.;]{0,24}\\b(door|doorway|entrance|stoop)\\b|\\b(door|doorway|entrance|stoop)\\b[^,.;]{0,14}in the (middle|center)').test(w)) o.door = 'middle'; else { const m = /\b(?:door(?:way)?|entrance|porch|stoop)\b[^,.;]{0,24}\bat the (?:far )?(left|right)/i.exec(w); if (m) o.door = m[1].toLowerCase() as 'left'; }
    if (W(`${PALE}[^,.;]{0,18}\\b(door|doorway) ?(frame|surround|case)`).test(w)) o.doorPale = true; }
  // pale bands of stone or brick across the front
  const B: string = r.bands ?? ''; if (/thin|narrow/.test(B)) o.bands = 'thin'; else if (/bands at sills|between/.test(B)) o.bands = 'both';
  else if (!B) { if (W('strip(ed|es) with pale|sill (courses|bands)|bands at sills').test(w)) o.bands = 'both'; else if (W('thin[^,.;]{0,12} bands').test(w)) o.bands = 'thin'; else if (W(`${PALE}[^,.;]{0,16}(lintel |stone |brick )?bands`).test(w)) o.bands = 'heads'; }
  // window heads
  { const near = [...`${w}; ${B}`.matchAll(/([^,.;]{0,40})\b(?:hoods?|lintels?|window heads|arches|arch bands)\b/gi)].map((m) => [...m[1].matchAll(/\b(pale|white|light|cream|dark|brown|black)\b/gi)].pop()?.[1].toLowerCase()).find(Boolean); // (the color word next before it: "white with dark hoods" is dark)
    if (near) o.headTone = /pale|white|light|cream/.test(near) ? 'pale' : 'dark'; if (/pale sills and heads/.test(B)) o.headTone = 'pale'; }
  // the ground floor's own color
  const G = /([^,.;]{0,46})\bground[- ]floor\b(?! (?:is )?hidden)([^,.;]{0,46})/i.exec(w); if (G && !r.shop) { const c = /\b(gr[ae]y|white|cream|pale|dark red|red|dark|brown|black|green|tan|limestone)\b/i.exec(G[1]) ?? /\b(gr[ae]y|white|cream|pale|dark red|red|dark|brown|black|green|tan)\b/i.exec(/paint|stone/i.test(G[2]) ? G[2] : ''); if (c) o.foot = c[1].toLowerCase().replace('grey', 'gray').replace('limestone', 'pale'); if (/rustic/i.test(G[1] + G[2])) o.rustic = true; }
  // a deep red paint over the brick
  const both = `${r.words ?? ''} ${r.secondStreet?.words ?? ''}`; if (r.wall === 'red' && W('(deep|dark)[^,.;]{0,6} red paint|painted (deep |dark )?red').test(both)) o.painted = 'red';
  return o;
}
