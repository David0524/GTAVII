/**
 * Narrative cast sheets (content/cast/*.json: `appearance` for leads/principals, `visual` for
 * secondary characters) → CharacterBuild. The sheet's numbers and colours are used exactly
 * (heightCm, skinHex, hairHex); build, hair and per-act wardrobe text are read with a small
 * keyword parser on top of the 1974 generators. The three leads have hand-tuned builds in heroes.ts.
 */
import { walkFromWords } from './anim/walks';
import { kitFor } from './wardrobe/kits';
import { generateAppearance, MIN_STATURE, type FacialHair, type HairStyle } from './body/appearance';
import { generateOutfit, offSkin, type Fabric, type Outfit, type OuterKind, type TopKind, type HatKind, type ShoeKind } from './wardrobe/outfit';
import { CLOTH, LEATHER } from './wardrobe/palette';
import type { CharacterBuild } from './Character';
import { GLASSES_OFF } from './face/cuts';
import { SHEET_TONE, skinAlbedo } from './face/skinTone';
import { hashString } from './util/rng';

/** the sheets' deep browns are strong colours: worn by a whole face and neck they read as brick (Walter: oversight on board 185). Same lightness, up to a quarter less colour. ?oldbrick */
function calmTone(hex: string) {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255], l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, k = typeof location !== 'undefined' && location.search.includes('oldbrick') ? 0 : 0.26 * Math.min(1, Math.max(0, (0.55 - l / 255) / 0.2));
  return `#${c.map((x) => Math.round(x + (l - x) * k).toString(16).padStart(2, '0')).join('')}`;
}

export interface CastEntry {
  id: string; name?: string; age?: number; tier?: string; pronouns?: string; gender?: string;
  appearance?: { build?: string; heightCm?: number; skinHex?: string; skinTone?: string; hair?: string; hairHex?: string; face?: string; posture?: string; gait?: string; wardrobeByAct?: Record<string, string> };
  visual?: { palette?: string[]; silhouette?: string; wardrobe?: string; props?: string[] };
  [k: string]: unknown;
}

const COLOURS: [RegExp, string][] = [
  [/(bright|hot|shocking) pink/, '#cf5a8a'],
  [/navy|midnight/, CLOTH.navy], [/charcoal/, CLOTH.charcoal], [/black/, CLOTH.black], [/white|ivory/, CLOTH.white], [/cream|off-white|eggshell/, CLOTH.cream],
  [/grey|gray/, CLOTH.suitGrey], [/tan|beige|camel|khaki/, CLOTH.khaki], [/brown|chocolate/, CLOTH.suitBrown], [/rust/, CLOTH.rust], [/oxblood|maroon|burgundy|wine/, CLOTH.oxblood],
  [/red/, CLOTH.red70], [/pink/, CLOTH.pinkPantsuit], [/mustard|gold|yellow/, CLOTH.mustard], [/orange/, CLOTH.orange70], [/olive|army/, CLOTH.olive], [/green/, CLOTH.forest],
  [/light blue|pale blue|powder/, CLOTH.paleBlue], [/blue|denim/, CLOTH.denim70], [/purple|lilac|lavender/, CLOTH.lilac], [/plaid|check/, CLOTH.plaidBrown],
];
const colourIn = (s: string) => COLOURS.find(([r]) => r.test(s))?.[1];

const isFemale = (e: CastEntry) => {
  const g = `${e.gender ?? ''} ${e.pronouns ?? ''}`.toLowerCase();
  if (/female|she|woman/.test(g)) return true;
  if (/male|he\b|man/.test(g)) return false;
  // how the sheet itself speaks of them, when it is all one way (Jung-ho, 'his pride', was built as a woman: his note names a
  // woman of the family)
  const own = JSON.stringify([e.appearance, e.visual]).toLowerCase(), sheHere = /\b(she|her|hers|herself)\b/.test(own), heHere = /\b(he|his|him|himself)\b/.test(own);
  if (sheHere !== heHere) return sheHere;
  // decisive role words in who-they-are fields (not the speech samples: Albertine's lines about her late husband
  // — "he", "him", "Harold" — outvoted "Widow" and she was built as a man)
  const who = `${e.name ?? ''} ${(e as { role?: string }).role ?? ''} ${(e as { occupation?: string }).occupation ?? ''} ${(e as { note?: string }).note ?? ''}`.toLowerCase();
  if (/\b(widow|wife|mother|daughter|woman|mrs\.?|miss|grandmother|aunt|sister|nun|waitress|actress|landlady|seamstress)\b/.test(who)) return true;
  if (/\b(widower|husband|father|son|man|mr\.?|grandfather|uncle|brother|priest|waiter)\b/.test(who)) return false;
  const { speech: _sp, ...rest } = e as CastEntry & { speech?: unknown };
  const text = JSON.stringify(rest).toLowerCase();
  const she = (text.match(/\b(she|her|hers|woman|mother|daughter|wife|widow|mrs\.?|miss)\b/g) ?? []).length;
  const he = (text.match(/\b(he|him|his|man|father|son|husband|mr\.?|sgt\.?)\b/g) ?? []).length;
  return she > he;
};

/** how grey the sheet's hair reads: at the temples or flecked (0.3), white or silver (0.85), grey (0.55) */
const greyOf = (t: string, d: number) => (!/grey|gray|white|silver|salt/.test(t) ? d : /temple|fleck|touch|streak|salt|going grey|greying|graying/.test(t) ? 0.3 : /white|silver/.test(t) ? 0.85 : 0.55);
function hairFrom(text: string, female: boolean, age: number): { style: HairStyle; facial: FacialHair; thinning: number; recession: number } {
  const t = text.toLowerCase();
  const style: HairStyle =
    /bald|shaved head/.test(t) ? 'bald' : /comb(ed)?[- ]over/.test(t) ? 'combOver' : /afro/.test(t) ? (/short|cropped|close/.test(t) ? 'afroShort' : 'afro') : /cornrow/.test(t) ? 'cornrows' :
    /pompadour|quiff/.test(t) ? 'pompadour' : /tonic|slicked|combed (straight )?back|brushed back|greased/.test(t) ? 'slick' : /beehive|bun|updo|chignon|french twist/.test(t) ? 'updo' :
    /pressed and curled|pressed curls|hot comb|pressed hair/.test(t) ? 'pressedCurl' : /pageboy|page boy/.test(t) ? 'pageboy' : /pixie|cropped short|gamine/.test(t) ? 'pixie' : /cent(er|re)[- ]part/.test(t) ? 'centerPart' :
    /set curls|permanent|perm|rollers|teased/.test(t) ? 'setCurls' : /braid|plait/.test(t) ? 'braid' : /ponytail/.test(t) ? 'ponytail' : /shag/.test(t) ? 'shag' : /feather/.test(t) ? 'feathered' :
    /flip/.test(t) ? 'flip' : /bob/.test(t) ? 'bob' : /long/.test(t) ? 'longStraight' : /curl/.test(t) ? 'curlyMid' : /crew|buzz|brush cut/.test(t) ? 'buzz' :
    /side[- ]part/.test(t) ? 'sidePart' : /collar|ears/.test(t) ? 'earLength' : female ? (age > 50 ? 'setCurls' : age >= 30 ? 'shag' : 'bob') : 'short'; // no hair named: a grown woman wears a 1970s shag, not a girl's bob (oversight: Mi-sook read young)
  const facial: FacialHair = /full beard|beard/.test(t) && !/no beard|clean/.test(t) ? 'beard' : /goatee/.test(t) ? 'goatee' : /horseshoe/.test(t) ? 'horseshoe' :
    /mustache|moustache/.test(t) && /sideburn/.test(t) ? 'moustacheSideburns' : /mustache|moustache/.test(t) ? 'moustache' : /sideburn/.test(t) ? 'sideburns' : /stubble|five o'clock/.test(t) ? 'stubble' : 'none';
  return { style, facial: female ? 'none' : facial, thinning: /thinning|receding|balding/.test(t) ? 0.65 : 0, recession: /receding|high forehead|balding/.test(t) ? 0.7 : 0 };
}

const fab = (color: string, o: Partial<Fabric> = {}): Fabric => ({ color, color2: o.color2 ?? color, pattern: o.pattern ?? 'solid', scale: o.scale ?? 0.02, rough: o.rough ?? 0.8, sheen: o.sheen ?? 0, fade: o.fade ?? 0.12, dirt: o.dirt ?? 0.1 });

/**
 * Hand props a sheet names (wardrobe or props text). Nothing else: the base generator's random briefcase (dark leather,
 * ~0.4 m) showed up in Mayhew's and Manny's hands in cutscenes as a black block nobody wrote.
 */
export function propsFromText(text: string): string[] {
  const t = text.toLowerCase(), out: string[] = [];
  if (/newspaper|racing form|daily news|\bpaper\b(?! bag)|tabloid/.test(t)) out.push('newspaper');
  if (/briefcase|attach[eé] case|sample case/.test(t)) out.push('briefcase');
  if (/umbrella/.test(t)) out.push('umbrella');
  if (/cigarette|cigar\b(?! box)|smok/.test(t)) out.push('cigarette');
  if (/shopping bag/.test(t)) out.push('shoppingBag'); else if (/paper bag|grocer(y|ies)|bakery box/.test(t)) out.push('paperBag');
  if (/handbag|purse|pocketbook/.test(t)) out.push('handbag'); else if (/\btote\b/.test(t)) out.push('tote'); else if (/shoulder bag/.test(t)) out.push('shoulderBag');
  return out;
}

/** Reads a wardrobe sentence ("Short-sleeve dress shirt with sweat rings, clip-on tie, plaid sport coat over his arm") into an outfit. */
/** strict: only the clothes the text names. Otherwise what it leaves out stays from the random draw: a jacket and tie on a man in an
 *  undershirt (the written people, persons.ts; the cast's sheets are still read the loose way). */
/** the pair of glasses a sheet describes (everyone wore the same brown horn-rims) */
export function glassesFrom(t: string): Outfit['glasses'] {
  if (/sunglasses|shades|dark glasses/.test(t)) return { kind: 'aviator', frame: '#b08a3a', tint: 0.75, scale: 0.96 };
  if (/tinted glasses/.test(t)) return { kind: 'aviator', frame: '#9a9a98', tint: 0.4, scale: 0.96 };
  if (/cat-?eye (glasses|frames)/.test(t)) return { kind: 'catEye', frame: /red lipstick/.test(t) ? '#16110f' : '#4d1a22', tint: 0, scale: /red lipstick/.test(t) ? 1.12 : 0.95 };
  if (/half-?glasses|half-?moon|reading glasses/.test(t)) return { kind: 'half', frame: /gold hoops/.test(t) ? '#b08a3a' : /half-/.test(t) ? '#9a9a98' : '#1c1816', tint: 0, scale: 1 };
  if (/wire-?rim/.test(t)) return { kind: 'clear', frame: '#9a9a98', tint: 0, scale: 0.92 };
  if (/black-?framed/.test(t)) return { kind: 'horn', frame: '#121112', tint: 0, scale: 0.95 };
  if (/thick (lenses|glasses)/.test(t)) return { kind: 'horn', frame: '#2a2320', tint: 0, scale: 1.08 };
  return /glasses|spectacles|bifocals|horn-?rims/.test(t) ? { kind: 'horn', frame: '#4a2a18', tint: 0, scale: 1.02 } : null;
}
/** how light a colour is (0..1) */
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
export function outfitFromText(text: string, seed: number, female: boolean, age: number, strict = false): Outfit {
  // only explicit uniforms select a uniform preset ("cop oxfords" is a shoe, not a uniform)
  const o = generateOutfit(seed, { sex: female ? 0 : 1, age, wardrobe: /uniform/i.test(text) ? text : '' });
  // (two outfits in one line, 'by day; ... after work': the first is the one she is met in)
  const t = (female && /by day;/i.test(text) ? text.split(';')[0] : text).toLowerCase();
  // a sheet wears the glasses and hat it names, not the generator's random ones (Delroy got horn-rims nobody wrote)
  if (!o.uniform) { o.glasses = null; o.hat = null; o.props = propsFromText(t); }
  const clauses = t.split(/[,;]| and | over | with |: /);
  const colourNear = (re: RegExp) => { for (const c of clauses) if (re.test(c)) return colourIn(c); return undefined; };
  // tops
  // the first garment named is the visible top ("shirt over an undershirt" → shirt)
  const TOPS: [RegExp, TopKind][] = [[/blouse/, 'blouse'], [/t-shirt|\btee\b/, 'tee'], [/undershirt|tank top/, 'tank'], [/turtleneck/, 'turtleneck'], [/polo|knit shirt/, 'knitPolo'],
    [/sweater/, 'sweater'], [/work shirt|chambray/, 'workShirt'], [/(?<!under)shirt/, 'dressShirt'], [/\bshell\b/, 'shell'], ...(female ? [[/wrap top|\btop\b/, 'blouse']] as [RegExp, TopKind][] : [])];
  let topKind: TopKind | null = null, at = Infinity;
  for (const [r, k] of TOPS) { const m = r.exec(t); if (m && m.index < at) { at = m.index; topKind = k; } }
  if (topKind) { o.top.kind = topKind; const c = colourNear(/shirt|blouse|tee|top|sweater|shell|turtleneck/); if (c) o.top.fabric = fab(c); }
  { // its pattern, where the line gives one (Delroy's plaid shirt was plain brown, Ray's print plain orange)
    const c = clauses.find((x) => /shirt|blouse|polo/.test(x)) ?? '', pat: Fabric['pattern'] | null = /plaid|check/.test(c) ? 'plaid' : /\bprint/.test(c) ? 'geometric' : null;
    if (topKind && pat) o.top.fabric = { ...o.top.fabric, pattern: pat, color2: pat === 'plaid' ? '#c9b07a' : '#e8d8b0' }; else if (topKind === 'tank') o.top.fabric = { ...o.top.fabric, pattern: 'solid' };
  }
  if (/short[- ]sleeve/.test(t)) o.top.sleeve = 0.45; else if (/sleeves rolled|rolled sleeves/.test(t)) o.top.sleeve = 1.3; else if (/sleeveless/.test(t)) o.top.sleeve = 0.05; else if (topKind && topKind !== 'tee' && topKind !== 'tank') o.top.sleeve = 1.97;
  if (/untucked/.test(t)) o.top.tucked = false;
  if (/sweat ring|sweat-stained|sweat/.test(t)) o.sweat = 1.6;
  // bottoms / dresses
  if (/\bdress(es)?\b(?! shirt)|shirtwaist|house ?dress|sheath|wrap dress|shift|frock/.test(t) || (female && /maid's uniform/.test(t))) { o.dress = true; o.bottom.kind = 'skirt'; o.bottom.length = /midi|calf/.test(t) ? 0.15 : 0; const c = colourNear(female ? /dress|sheath|uniform/ : /dress/); if (c) o.top.fabric = o.bottom.fabric = fab(c); }
  else if (/jeans|denim/.test(t)) { o.bottom.kind = 'jeans'; o.bottom.fabric = fab(CLOTH.denim70, { pattern: 'denim', scale: 0.0035, rough: 0.9 }); }
  else if (/skirt/.test(t)) { o.bottom.kind = 'skirt'; o.bottom.length = /mini|short/.test(t) ? -0.1 : /midi|long/.test(t) ? 0.15 : 0; const c = colourNear(/skirt/); if (c) o.bottom.fabric = fab(c); }
  else if (/slacks|trousers|pants|flares|bell/.test(t)) { o.bottom.kind = 'trousers'; const c = colourNear(/slacks|trousers|pants|flares/); if (c) o.bottom.fabric = fab(c, { sheen: /poly/.test(t) ? 0.3 : 0 }); if (/flare|bell/.test(t)) o.bottom.flare = 0.06; }
  // trousers named on the sheet over a random draw that was a dress: full length, and no dress (Nora's kept a skirt's length, so
  // under her coat nothing was drawn between the hem and the shins)
  if ((o.bottom.kind === 'trousers' || o.bottom.kind === 'jeans') && (o.dress || o.bottom.length < 1.9)) { o.dress = false; if (o.bottom.length < 1.9) o.bottom.length = 2.1; o.bottom.flare = Math.min(o.bottom.flare, 0.05); }
  // a woman's suit is a jacket and skirt unless it is a pantsuit, whose colour the slacks take
  if (female && !strict && !o.uniform && /\bsuit\b/.test(t) && !/slacks|trousers|pants|jeans/.test(t)) { o.dress = false; o.bottom.kind = 'skirt'; o.bottom.length = 0; if (!topKind) o.top.kind = 'blouse'; }
  if (female && /pantsuit/.test(t)) { o.dress = false; o.bottom.kind = 'trousers'; o.bottom.length = 2.1; o.bottom.fabric = fab(colourNear(/pantsuit/) ?? (/dark/.test(t) ? CLOTH.charcoal : o.bottom.fabric.color)); }
  // outer layer
  const outer: OuterKind | null = /trench/.test(t) ? 'trench' : /raincoat/.test(t) ? 'raincoat' : /overcoat|topcoat|\b(good|wool|winter|cloth|long|camel) coat\b/.test(t) ? 'overcoat' : /windbreaker/.test(t) ? 'windbreaker' : /leather jacket/.test(t) ? 'leather' : /(denim|army|army-surplus|field|work) jacket/.test(t) ? 'workJacket' : /shop ?coat/.test(t) ? 'smock' : /car coat/.test(t) ? 'sportCoat' : /(waiter|porter)'s jacket/.test(t) ? 'suitJacket' :
    /cardigan/.test(t) ? 'cardigan' : /smock|apron/.test(t) ? 'smock' : /sport ?coat|blazer/.test(t) ? 'sportCoat' : /leisure suit/.test(t) ? 'leisureJacket' : /suit|jacket/.test(t) ? 'suitJacket' : /vest/.test(t) ? 'vest' : null;
  const carried = /over (his|her) arm|on (his|her) arm|left in the car|no jacket|jacket off/.test(t);
  if (outer && !carried) {
    const c = /army[- ]surplus|army jacket/.test(t) ? CLOTH.olive : /dark suit/.test(t) ? '#2b2c31' : colourNear(/coat|jacket|suit|smock|cardigan|windbreaker|blazer|apron/) ?? o.outer?.fabric.color ?? CLOTH.charcoal;
    const pattern = /plaid/.test(t) ? 'plaid' : /check|houndstooth/.test(t) ? 'houndstooth' : /pinstripe/.test(t) ? 'pinstripe' : 'solid';
    o.outer = { kind: outer, length: outer === 'trench' || outer === 'overcoat' || outer === 'raincoat' ? 0.6 : outer === 'smock' ? 0.4 : outer === 'windbreaker' || outer === 'cardigan' ? 0.1 : 0.27,
      lapel: /suit|sport|blazer|trench|overcoat|raincoat|leisure/.test(outer.toLowerCase()) || outer === 'suitJacket' ? 0.105 : 0, open: /open|unbuttoned/.test(t) ? 1 : 0.4, sleeve: 1.97, belted: /belted/.test(t), fabric: fab(c, { pattern: pattern as Fabric['pattern'], scale: pattern === 'plaid' ? 0.09 : 0.012, color2: pattern !== 'solid' ? CLOTH.rust : undefined }) };
    if ((outer === 'suitJacket' || outer === 'leisureJacket') && /suit/.test(t)) o.bottom.fabric = { ...o.outer.fabric };
    if (female && outer === 'raincoat' && !colourNear(/coat/)) o.outer.fabric = fab(CLOTH.khaki);
  } else if (carried || /no jacket/.test(t) || (female && !o.uniform)) o.outer = null; // (a jacket nobody wrote hid Eleni's sheath)
  // a man's sheet that names his shirt and no coat means no coat (the draw put jackets and ties over a polo, a guayabera, coveralls)
  else if (!female && !o.uniform && (topKind || /guayabera|coveralls|overalls|waistcoat/.test(t))) { o.outer = null; if (!/\btie\b/.test(t)) o.tie = null; }
  if (/guayabera/.test(t)) { o.top.kind = 'dressShirt'; o.top.sleeve = 0.45; o.top.tucked = false; o.top.fabric = fab(colourNear(/guayabera/) ?? CLOTH.cream); }
  if (/coveralls/.test(t)) { const c = fab(colourNear(/coveralls/) ?? CLOTH.suitGrey); o.dress = false; o.top = { ...o.top, kind: 'workShirt', sleeve: 1.97, tucked: true, fabric: c }; o.bottom = { ...o.bottom, kind: 'trousers', fabric: { ...c } }; }
  if (/tie gone|no tie|tieless|open collar/.test(t)) o.tie = null;
  else if (/\btie\b|necktie/.test(t)) o.tie = { ...fab(colourNear(/tie/) ?? CLOTH.tieMaroon, { sheen: 0.35, rough: 0.55 }), width: /clip-on|thin|narrow/.test(t) ? 0.08 : 0.115 };
  if (/bow tie/.test(t)) o.tie = { ...fab(colourNear(/bow tie/) ?? CLOTH.black, { sheen: 0.3, rough: 0.6 }), width: 0.05, bow: true };
  if (/suspenders|\bbraces\b|shoulder straps/.test(t)) o.braces = colourNear(/suspenders|braces|straps/) ?? '#4a3626';
  if (strict && !o.uniform) {
    if (o.top.kind === 'tank') { o.top.sleeve = 0.03; o.top.collar = 'scoop'; o.top.open = 0; }
    if (!outer) o.outer = null;
    if (!/\btie\b|necktie/.test(t)) o.tie = null;
    if (outer === 'leisureJacket' && o.outer) o.bottom.fabric = o.outer.fabric;
    if (female && !o.dress && o.top.kind === 'blouse') o.top.tucked = true;
  }
  // hats, shoes, glasses
  // a woman's small hat (pillbox, cloche, 'small felt hat'): a pillbox perched on the hair, not a man's fedora
  const hat: HatKind | null = female && /small (felt )?hat|pillbox|cloche|little hat/.test(t) ? 'pillbox' : /fedora|felt hat/.test(t) ? 'fedora' : /straw hat|boater|panama/.test(t) ? 'straw' : /flat cap|cloth cap/.test(t) ? 'flatCap' : /newsboy|cabbie cap|cabby cap|driver'?s cap/.test(t) ? 'newsboy' :
    /beret/.test(t) ? 'beret' : /knit cap|watch cap|wool cap/.test(t) ? 'knit' : /headscarf|head scarf|kerchief|scarf over/.test(t) ? 'headscarf' : /hard ?hat/.test(t) ? 'hardHat' : null;
  if (hat) o.hat = { kind: hat, fabric: fab(colourNear(/hat|cap|scarf|beret/) ?? (hat === 'straw' ? '#d2bd8a' : CLOTH.charcoal), hat === 'straw' ? { pattern: 'tweed', scale: 0.003, color2: '#3a2a20' } : {}) };
  const shoe: ShoeKind | null = /platform/.test(t) ? 'platform' : /sneaker|canvas shoe|keds/.test(t) ? 'sneaker' : /work boot/.test(t) ? 'workBoot' : /boot/.test(t) ? 'boot' : /loafer/.test(t) ? 'loafer' :
    /wingtip|brogue/.test(t) ? 'wingtip' : /oxford|cop shoe/.test(t) ? 'oxford' : /sandal/.test(t) ? 'sandal' : /heel|pump/.test(t) ? 'pump' : /clog/.test(t) ? 'clog' : null;
  if (shoe) { o.shoes.kind = shoe; const c = colourNear(/shoe|boot|loafer|oxford|heel|pump|sandal|sneaker|wingtip|platform/); if (c) o.shoes.color = c; if (/scuff|worn|cracked/.test(t)) o.shoes.wear = 0.8; if (shoe === 'oxford' && !c) o.shoes.color = LEATHER.black;
    if (strict) { const [sole, heel] = shoe === 'platform' ? [0.045, 0.09] : shoe === 'pump' ? [0.01, 0.05] : shoe === 'sneaker' ? [0.022, 0.022] : [0.012, 0.022]; o.shoes = { ...o.shoes, sole, heel, shaft: undefined, strap: false, ...(shoe === 'sneaker' && !c ? { color: '#d8d2c4' } : {}) }; } }
  // shoes nobody wrote: dark leather, by sex and age (the draw's pale sneakers and pumps read as bare feet at night: Brannock)
  if (!shoe && !o.uniform && (o.shoes.kind === 'sneaker' ? age > 30 : lum(o.shoes.color) > 0.35)) {
    const kind: ShoeKind = female ? (age > 58 ? 'slipOn' : 'pump') : seed % 3 ? 'loafer' : 'oxford';
    o.shoes = { ...o.shoes, kind, color: seed % 2 ? LEATHER.black : LEATHER.brown, color2: '#1a1614', sole: 0.012, heel: female && age <= 58 ? 0.04 : 0.022, shaft: undefined, strap: false };
  }
  if (/gloves/.test(t) && !/work gloves|no gloves/.test(t)) o.gloves = colourNear(/glove/) ?? '#e4e0d6';
  { const bc = colourNear(/handbag|purse|pocketbook|\bbag\b/); if (bc) o.bagColor = bc; }
  o.glasses = glassesFrom(t) ?? o.glasses;
  return o;
}

const lumOf = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.3 * ((n >> 16) & 255) + 0.6 * ((n >> 8) & 255) + 0.1 * (n & 255)) / 255; };
const shade = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => Math.max(0, Math.min(255, Math.round(k > 1 ? x + (255 - x) * (k - 1) * 0.5 : x * k)))); return '#' + c.map((x) => x.toString(16).padStart(2, '0')).join(''); };
/** Sheet colours as cloth: near-white becomes a warm off-white. */
const cloth = (hex: string) => (lumOf(hex) > 0.9 ? '#e4ddcf' : hex);
/** A 1974 jacket by seed when the sheet names none: navy, camel, brown, burgundy, rust, olive, or houndstooth/tweed. */
function seededJacket(seed: number): Partial<Fabric> {
  const opts: Partial<Fabric>[] = [
    { color: CLOTH.navy }, { color: CLOTH.camel }, { color: CLOTH.suitBrown }, { color: CLOTH.burgundy }, { color: CLOTH.rust }, { color: '#4f4a2e' },
    { color: '#3a3430', color2: '#cfc6b4', pattern: 'houndstooth' }, { color: '#6a5a44', color2: '#3a2e22', pattern: 'plaid' },
  ];
  return opts[(((seed ^ 0x5bd1e995) * 2654435761) >>> 0) % opts.length];
}
/** Cast outfits, every act: no paper-white cloth, a seeded 1974 jacket where the text named none, and a period print on a
 * dress the text leaves plain (board 80/82: every cardigan near-black, Odessa's dress a pale slip). */
function finishCast(o: Outfit, seed: number, text: string): Outfit {
  o.top.fabric = { ...o.top.fabric, color: cloth(o.top.fabric.color) };
  o.bottom.fabric = { ...o.bottom.fabric, color: cloth(o.bottom.fabric.color) };
  if (o.dress) o.top.fabric = o.bottom.fabric;
  if (o.outer && o.outer.fabric.color === CLOTH.charcoal && !/charcoal|grey|gray|black/.test(text.toLowerCase())) o.outer = { ...o.outer, fabric: { ...o.outer.fabric, ...seededJacket(seed) } };
  if (o.dress && o.bottom.fabric.pattern === 'solid' && !/plain|solid|sheath|tailored|uniform|(black|dark) dress/.test(text.toLowerCase())) {
    const r = ((seed * 2654435761) >>> 0) / 4294967296, base = o.bottom.fabric.color;
    o.top.fabric = o.bottom.fabric = { ...o.bottom.fabric, pattern: r < 0.55 ? 'floral' : 'geometric', color2: shade(base, lumOf(base) > 0.55 ? 0.6 : 1.5) };
  }
  return o;
}
/** Head size against the body, so the head as DRAWN is 7.2 to 8.0 to the height, around 7.6, for those with
 *  a baked head of their own (a pool head is sized by fitHead) (tools/characters/cast-heads.ts). A baked or pool head
 *  is scaled by the distance between our own hidden eyes, which says little about its height: Claudette stood 9.8 heads tall, Mayhew
 *  8.9, Mei-lin 6.3. A change of head, build or height in a sheet needs the tool run again (tests/cast-heads.test.ts). */
const OLD_HEAD_SIZE = typeof location !== 'undefined' && location.search.includes('oldheadsize');
const HEAD_SIZE: Record<string, number> = {
  odessa_pruitt: 1.055, carl_mayhew: 1.163, howard_lisle: 1.024, ruth_calloway: 0.951, augie_lomax: 0.995, eleni_varelas: 0.912, jung_ho_baek: 0.935, walter_hollis: 0.953, bernard_ostrow: 1.042, gus_wilkie: 1.183, pat_kearney: 1.056, jimmy_brannock: 1.124, marjorie_kell: 0.975, sam_feld: 1.105, mei_lin_chow: 0.889, lonnie_gage: 1.162, rita_haines: 1.146, claudette_bijou: 1.215, nora_finch: 1.162, mi_sook_baek: 0.956, ricky_vail: 1.053, gordon_whitlock: 1.189, albertine_cho: 1.051, harold_cho: 1.022, pier17_detective: 1.022, lou_ferraro: 1.044, myrna_pelletier: 1.024, marty_fence: 0.997, janos_tibor: 1.114, augustus_kitt: 1.11, ezekiel_barber: 1.089, otto_krause: 1.063, ignatz_hallisey: 0.865, walter_feeney: 0.925,
};
/** colour families, to tell which thing on a sheet a palette colour belongs to */
const FAMILY: [string, RegExp][] = [['red', /\bred\b|maroon|burgundy|oxblood|wine/], ['blue', /blue|navy|denim/], ['green', /green|olive/], ['yellow', /yellow|gold|mustard/], ['brown', /brown|tan\b|camel|khaki|beige/], ['white', /white|ivory|cream/], ['black', /black/], ['grey', /gr[ae]y/]];
function familyOf(hex: string) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0;
  if (s < 0.16) return mx > 200 ? 'white' : mx < 60 ? 'black' : 'grey';
  if (mx === b) return 'blue'; if (mx === g) return 'green';
  const h = (60 * (g - b)) / (mx - mn); if (h > 4 && h < 14 && mx < 90) return 'brown'; return h < 14 || h > 345 ? 'red' : h < 42 && (mx < 200 || s < 0.45) ? 'brown' : 'yellow';
}
/** what a sheet leaves open and the draw got wrong */
function castFix(id: string, o: Outfit): Outfit {
  // Mayhew: a white short-sleeved dress shirt in every act (his sheet names no colour: it came out red, UI's cutscene note), one pair of trousers
  if (id === 'char.carl_mayhew' && !o.uniform) { o.top = { ...o.top, kind: 'dressShirt', sleeve: 0.45, fabric: { ...o.top.fabric, color: '#e4e0d6', pattern: 'solid' } }; o.bottom.fabric = { ...o.bottom.fabric, color: '#5c4a35', pattern: 'solid' }; }
  return o;
}
export function castBuild(e0: CastEntry): CharacterBuild {
  // side-cast sheets give visual as one string ("Small, neat, a good coat in July, a handbag held like a shield"):
  // read it as wardrobe and silhouette both
  const v0 = (e0 as { visual?: unknown }).visual;
  const e: CastEntry = typeof v0 === 'string' ? { ...e0, visual: { wardrobe: v0, silhouette: v0 } } : e0;
  const female = isFemale(e);
  const age = Math.max(18, e.age ?? 40);
  const seed = hashString(e.id);
  // secondary sheets carry only visual.silhouette ('Big, easy and slow-moving'): read it as build + gait
  const a = e.appearance ?? (e.visual?.silhouette ? { build: e.visual.silhouette, gait: e.visual.silhouette } as NonNullable<CastEntry['appearance']> : undefined);
  const appearance = generateAppearance(seed, { sex: female ? 0 : 1, age });
  if (a) {
    const build = (a.build ?? '').toLowerCase();
    const m = appearance.body.macro;
    if (/fat|heavy|stout|portly|paunch|big|barrel|thick/.test(build)) m.weight = Math.min(0.95, m.weight + 0.3);
    if (/thin|slight|wiry|lean|gaunt|skinny|bony|slim/.test(build)) m.weight = Math.max(0.08, m.weight - 0.25);
    if (/muscle|strong|broad|powerful|athletic/.test(build)) m.muscle = Math.min(0.9, m.muscle + 0.25);
    if (/soft|gone to fat/.test(build)) m.muscle = Math.max(0.2, m.muscle - 0.1);
    if (a.heightCm) appearance.stature = Math.max(MIN_STATURE, a.heightCm / 100);
    if (a.skinHex) { appearance.skin.tone = SHEET_TONE ? calmTone(a.skinHex.toLowerCase()) : skinAlbedo(a.skinHex.toLowerCase(), /ruddy|flushed|florid/i.test(`${a.skinTone ?? ''}`) ? 0.45 : 0); const n = parseInt(a.skinHex.slice(1), 16); appearance.skin.melanin = 1 - (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; if (SHEET_TONE) appearance.skin.tone = deepSkinGrade(appearance.skin.tone); }
    // ancestry from the sheet, not the seed (Odessa, deep brown, was built mostly European and Carmen mostly African): the
    // skin's lightness, and East Asian origins/names. It shapes the face morphs and which pool head matches.
    {
      const L = 1 - appearance.skin.melanin, who = `${e.name ?? ''} ${(e as { origin?: string }).origin ?? ''} ${(e as { note?: string }).note ?? ''} ${(e as { role?: string }).role ?? ''} ${a.skinTone ?? ''}`.toLowerCase();
      const asian = /korean|chinese|japanese|filipin[oa]|vietnamese|asian|\b(baek|chow|cho|lin|kim|park|lee|wong|chen|nguyen|wu|liu|huang|zhang|tanaka|sato|yamamoto)\b/.test(who) ? 0.85 : 0;
      const african = asian ? 0.02 : L < 0.33 ? 0.88 : L < 0.5 ? 0.45 : L < 0.62 ? 0.15 : 0.03;
      m.asian = asian || 0.02; m.african = african; m.caucasian = Math.max(0.02, 1 - asian - african);
      // an East Asian sheet with no skin colour keeps the seed's random tone otherwise (Albertine came out deep brown)
      if (asian && !a.skinHex) { appearance.skin.tone = '#d8b38c'; appearance.skin.melanin = 0.3; }
      if (asian && !a.hairHex) appearance.hair.color = '#1a1614';
    }
    if (/ruddy|flushed|red-faced|broken veins/.test((a.skinTone ?? '').toLowerCase())) appearance.skin.redness = 0.8;
    if (/freckl/.test(`${a.skinTone} ${a.face}`.toLowerCase())) appearance.skin.freckles = 0.6;
    const h = hairFrom(`${a.hair ?? ''} ${a.face ?? ''}`, female, age);
    appearance.hair = { ...appearance.hair, style: h.style, thinning: h.thinning, recession: Math.max(appearance.hair.recession, h.recession), color: (a.hairHex ?? appearance.hair.color).toLowerCase(), grey: greyOf((a.hair ?? '').toLowerCase(), appearance.hair.grey), greyAt: /temple|sides/.test((a.hair ?? '').toLowerCase()) && /grey|gray|silver|white/.test((a.hair ?? '').toLowerCase()) ? 'temples' as const : undefined };
    appearance.facialHair = h.facial; appearance.facialHairColor = appearance.hair.color;
    if (/stoop|hunch|slump/.test(`${a.posture} ${a.build}`.toLowerCase())) appearance.slump = 0.6;
    if (/upright|straight|military|chin up/.test((a.posture ?? '').toLowerCase())) appearance.slump = 0.05;
    const g = (a.gait ?? '').toLowerCase(); if (g) appearance.gait = { ...appearance.gait, walk: walkFromWords(g) };
    if (/slow|amble|shuffl|heavy/.test(g)) appearance.gait = { ...appearance.gait, stride: 0.9, speed: 0.85, bounce: 1.15 };
    if (/long|brisk|quick|fast/.test(g)) appearance.gait = { ...appearance.gait, stride: 1.1, speed: 1.1 };
  }
  { const hs = HEAD_SIZE[e.id.replace(/^char\./, '')]; if (hs && !OLD_HEAD_SIZE) appearance.body = { ...appearance.body, head: hs }; }
  const acts = a?.wardrobeByAct ?? {};
  const sets: Record<string, (s: number) => Outfit> = {};
  // glasses written into the face line ("wire-rims", "thick glasses") are worn in every act
  const faceT = `${a?.face ?? ''}`.toLowerCase();
  const sheetProps = propsFromText((e.visual?.props ?? []).join(', '));
  const faceGlasses = (o: Outfit) => {
    if (!o.uniform) o.props = [...new Set([...o.props, ...sheetProps])];
    o.glasses ??= glassesFrom(faceT);
    if (GLASSES_OFF.has(e.id)) o.glasses = null; // (on a chain, in the hair, or for reading: not on the nose)
    return o;
  };
  // "Same, more rumpled", "The same in a lighter grey": the act before's clothes, with what the line adds
  let before: { k: string; text: string } | null = null;
  for (const [k0, text0] of Object.entries(acts)) if (!/not seen|offstage/i.test(text0)) {
    const same: { k: string; text: string } | null = /^(the )?same\b/i.test(text0) ? before : null, k: string = same?.k ?? k0, text: string = same ? `${same.text}, ${text0}` : text0;
    sets[k0] = () => castFix(e.id, finishCast(faceGlasses(outfitFromText(text, seed ^ hashString(k), female, age)), seed ^ hashString(k), text)); before = { k, text };
  }
  const visualText = e.visual?.wardrobe;
  const first = Object.keys(sets)[0];
  const outfit = first ? sets[first](seed) : visualText ? faceGlasses(outfitFromText(visualText, seed, female, age)) : (() => { const o = generateOutfit(seed, { sex: female ? 0 : 1, age, palette: e.visual?.palette }); if (!o.uniform) o.props = sheetProps.slice(); return o; })();
  if (!first && e.visual?.palette?.length && !outfit.uniform) { // (a uniform keeps its own colours: Navarro's trousers came out white)
    // cloth is never paper-white: a sheet's #FFFFFF reads as a glowing (or sheer) skirt; off-white instead
    const pal = e.visual.palette.map(cloth);
    // a colour the text gives to something else is not the shirt's (Bernard's palette starts with the red of his bow tie), and one it
    // names for shirt or trousers wins over the palette (Hector's white shirt came out dark green)
    const said = (visualText ?? '').toLowerCase().split(/,|;| over | under | with | and /), TOPW = /shirt|blouse|polo|\btee\b|\btop\b|sweater|guayabera/, LEGW = /slacks|trousers|pants|jeans/;
    const taken = (hex: string) => said.some((c) => !TOPW.test(c) && !/dress\b|suit|coat|jacket/.test(c) && FAMILY.find(([, r]) => r.test(c))?.[0] === familyOf(hex)), says = (re: RegExp) => { const c = said.find((x) => re.test(x)); return c ? colourIn(c) : undefined; };
    const men = !female && !outfit.dress, topC = men ? says(TOPW) : undefined, legC = men ? says(LEGW) : undefined;
    outfit.top.fabric.color = topC ? cloth(topC) : men && (taken(pal[0]) || (!!outfit.outer && !!says(/coat|jacket/) && familyOf(says(/coat|jacket/)!) === familyOf(pal[0]))) ? '#e4e0d6' : pal[0]; /* (nor his coat's: Brannock wore a brown leather shirt) */ if (legC) outfit.bottom.fabric.color = cloth(legC); else if (pal[1]) outfit.bottom.fabric.color = pal[1];
    if (outfit.dress) outfit.top.fabric = outfit.bottom.fabric;
    // the third colour dresses an outer layer the text named without a colour (it fell back to charcoal: every
    // cast cardigan and jacket was the same near-black, board 80)
    if (outfit.outer && outfit.outer.fabric.color === CLOTH.charcoal && pal[2]) outfit.outer.fabric = { ...outfit.outer.fabric, color: pal[2] };
    // but a colour the wardrobe text names for a garment wins over the palette's order: "a gray print dress" came out
    // in the palette's second colour, a skin-like beige that read as a bare chest under Albertine's open coat (board 110d)
    const clauses = (visualText ?? '').toLowerCase().split(/,|;| over | under | with | and /);
    const named = (re: RegExp) => { for (const c of clauses) if (re.test(c)) return { c: colourIn(c), print: /\bprint|floral|flowered/.test(c) }; return null; };
    const dn = outfit.dress ? named(female ? /\bdress\b|maid's uniform/ : /\bdress\b/) : null;
    if (dn?.c) { outfit.bottom.fabric = { ...outfit.bottom.fabric, color: dn.c, ...(dn.print ? { pattern: 'floral' as const, color2: cloth('#d8d2c4'), scale: 0.012 } : {}) }; outfit.top.fabric = outfit.bottom.fabric; }
    const on = outfit.outer ? named(/coat|jacket|cardigan|blazer/) : null;
    if (on?.c && outfit.outer) outfit.outer.fabric = { ...outfit.outer.fabric, color: on.c };
    if (!female && !outfit.uniform) { // named shirts and trousers keep their colour; a suit is one cloth
      const sh = named(/(?<!under)\bshirt\b/), tr = named(/slacks|trousers|\bpants\b/), su = outfit.outer?.kind === 'suitJacket' ? named(/\bsuit\b/) : null;
      if (sh?.c) outfit.top.fabric = { ...outfit.top.fabric, color: cloth(sh.c) }; if (tr?.c) outfit.bottom.fabric = { ...outfit.bottom.fabric, color: cloth(tr.c) };
      if (su && outfit.outer) { const f = { ...outfit.outer.fabric, color: /seersucker/.test((visualText ?? '').toLowerCase()) ? '#c3cad4' : su.c ? cloth(su.c) : outfit.outer.fabric.color }; outfit.outer.fabric = f; outfit.bottom.fabric = { ...f }; }
      if (/coveralls/.test((visualText ?? '').toLowerCase())) { const c = cloth(named(/coveralls/)?.c ?? CLOTH.suitGrey); outfit.top.fabric = { ...outfit.top.fabric, color: c }; outfit.bottom.fabric = { ...outfit.bottom.fabric, color: c }; }
    }
  }
  // an older woman's dress sits high at the throat (1970s day dresses past 55: a band or jewel neck); the blouse's open
  // collar dropped 4-8 cm and left a pale V of skin and a jagged cut edge under an open coat
  if (outfit.dress && female && age >= 55) { outfit.top.collar = 'mock'; outfit.top.open = 0; } // a band collar up the neck (oversight: high-necked, over the neck join)
  if (!first) finishCast(outfit, seed, visualText ?? '');
  // a bag colour named in the sheet's props ('black handbag')
  for (const pr of e.visual?.props ?? []) if (/handbag|purse|pocketbook|\bbag\b/i.test(pr)) { const c = colourIn(pr.toLowerCase()); if (c) outfit.bagColor = c; }
  sets.default = () => outfit;
  // close-up cast: each set on the modelled garment kit that fits it (colours from the sheet), else our pieces
  const sex = female ? 0 : 1;
  const onKit = (o: Outfit) => { if (o.modelled === undefined) { const k = kitFor(o, sex, seed); o.modelled = k ? { id: k.id, keep: k.keep, style: k.style } : null; }
    // (a boot's shaft stays under the trousers: it came through the shin of the hung ones)
    if (o.modelled && /^mh_(h_|teddy_khaki|nick_navy)/.test(o.modelled.id) && sex && (o.shoes.kind === 'boot' || o.shoes.kind === 'workBoot')) o.shoes = { ...o.shoes, shaft: Math.max(1.9, o.shoes.shaft ?? 0) };
    // (a sheet's '#000080' is a screen's navy, not a cloth's: Dwayne stood there in glaring blue)
    const dyed = (f: Outfit['top']['fabric']) => (/^#000080$/i.test(f.color) ? { ...f, color: CLOTH.navy } : f); o.top = { ...o.top, fabric: dyed(o.top.fabric) }; o.bottom = { ...o.bottom, fabric: dyed(o.bottom.fabric) }; if (o.outer) o.outer = { ...o.outer, fabric: dyed(o.outer.fabric) };
    return offSkin(o, appearance.skin.tone); };
  for (const k of Object.keys(sets)) { const f = sets[k]; sets[k] = (s: number) => onKit(f(s)); }
  onKit(outfit);
  return { appearance, outfit, wardrobeSets: sets };
}

/**
 * Deep sheet tones toward measured skin: saturation capped at 0.50 and value lifted 0.015 below value 0.45. Measured deep
 * brown skin sits near HSV saturation 0.45-0.5; the sheet's #4E3022 (0.56) rendered at 0.61 mean with a red hue drift
 * under the warm key and the ACES toe (Odessa at 85 mm read "very dark and saturated", oversight on board 111b). Only
 * the colour: melanin and ancestry still read the sheet. ?nodeepgrade to compare.
 */
export function deepSkinGrade(hex: string): string {
  if (typeof location !== 'undefined' && location.search.includes('nodeepgrade')) return hex;
  const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const v = Math.max(r, g, b), mn = Math.min(r, g, b), s = v > 0 ? (v - mn) / v : 0;
  if (v >= 0.45 || s <= 0.5) return hex;
  const v2 = v + 0.015, k = 0.5 / s;
  // same hue: each channel's distance below the max scaled by k, then the whole lifted to v2
  const ch = [r, g, b].map((c) => (v - (v - c) * k) * (v2 / v));
  return '#' + ch.map((c) => Math.round(Math.min(1, c) * 255).toString(16).padStart(2, '0')).join('');
}
