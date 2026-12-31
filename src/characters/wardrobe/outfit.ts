/**
 * 1974 outfit model and generator. Frequencies and parameter ranges come from
 * docs/WARDROBE_1974.md §5 (reference ids there); "P" values there are period knowledge.
 * Everything is generic: no brands, no logos, no real insignia.
 */
import { hexToLab, labToHex } from '../face/skinTone';
import { generateAppearance } from '../body/appearance';
import { Rng } from '../util/rng';
import { writtenPerson } from '../persons';
import { outfitFromText } from '../cast';
import { CLOTH, LEATHER, METAL, UNIFORM, toLinear, type ClothKey } from './palette';

export type Pattern = 'solid' | 'stripeH' | 'stripeV' | 'pinstripe' | 'plaid' | 'check' | 'houndstooth' | 'paisley' | 'floral' | 'rib' | 'tweed' | 'denim' | 'geometric';
export interface Fabric {
  color: string; color2: string; pattern: Pattern;
  /** Pattern repeat in metres. */
  scale: number;
  rough: number;
  /** 0 matte cotton/wool … 1 shiny polyester/satin. */
  sheen: number;
  /** Fade, dirt and wear 0..1. */
  fade: number; dirt: number;
}
export type TopKind = 'dressShirt' | 'printShirt' | 'knitPolo' | 'tee' | 'tank' | 'blouse' | 'shell' | 'turtleneck' | 'workShirt' | 'uniformShirt' | 'sweater';
export interface TopDesc {
  kind: TopKind;
  /** Sleeve end along the arm chain: 0 shoulder, 1 elbow, 2 wrist (0.05 = sleeveless). */
  sleeve: number;
  collar: 'none' | 'spread' | 'polo' | 'crew' | 'v' | 'scoop' | 'mock';
  /** Collar point length, metres (1974: long points). */
  collarPoint: number;
  /** Buttons undone at the neck (0..3). */
  open: number;
  tucked: boolean;
  /** Ease (looseness) in metres. */
  fit: number;
  fabric: Fabric;
}
export type BottomKind = 'trousers' | 'jeans' | 'shorts' | 'skirt';
export interface BottomDesc {
  kind: BottomKind;
  /** Waistband height above the natural waist, metres (high rise ≈ +0.03). */
  rise: number;
  /** Trousers: extra hem radius at the ankle from flare (m). Skirts: A-line flare at the hem (m). */
  flare: number;
  /** Trousers/shorts: hem along the leg chain (0 hip, 1 knee, 2 ankle; 2.08 = full break). Skirts: hem offset from the knee (m, + below). */
  length: number;
  fit: number;
  fabric: Fabric;
  belt: Fabric | null;
}
export type OuterKind = 'suitJacket' | 'sportCoat' | 'leisureJacket' | 'cardigan' | 'vest' | 'trench' | 'overcoat' | 'raincoat' | 'smock' | 'workJacket' | 'windbreaker' | 'leather' | 'uniformJacket';
export interface OuterDesc {
  kind: OuterKind;
  /** Hem below the natural waist, metres (jacket ≈ 0.26, car coat 0.45, trench 0.62). */
  length: number;
  /** Lapel width at its widest, metres (1974 suits 0.09–0.12). 0 = no lapels. */
  lapel: number;
  /** 0 buttoned … 1 hanging open. */
  open: number;
  sleeve: number;
  belted: boolean;
  fabric: Fabric;
  /** uniform trim: brass buttons (a double row: bellhops), gold piping at the hem and a standing collar band, lapels in
   *  their own colour (an usher's dark satin lapels) */
  trim?: { color?: string; buttons?: 'double'; piping?: string; lapelColor?: string };
}
export type ShoeKind = 'oxford' | 'wingtip' | 'loafer' | 'boot' | 'sneaker' | 'platform' | 'pump' | 'sandal' | 'clog' | 'slipOn' | 'workBoot';
export interface ShoesDesc {
  kind: ShoeKind; color: string; color2: string; sole: number; heel: number; wear: number;
  /** Boot shaft top on the leg chain (legS: 1 knee, 2 ankle). */
  shaft?: number;
  /** Ankle strap (platforms). */
  strap?: boolean;
}
export type HatKind = 'nurseCap' | 'fedora' | 'straw' | 'flatCap' | 'newsboy' | 'knit' | 'beret' | 'pillbox' | 'bellhopCap' | 'sunHat' | 'headscarf' | 'policeCap' | 'peakedCap' | 'hardHat';
export interface HatDesc { kind: HatKind; fabric: Fabric }
export interface GlassesDesc { kind: 'clear' | 'sun' | 'catEye' | 'aviator' | 'horn' | 'half'; frame: string; tint: number; scale: number }
export interface Outfit {
  top: TopDesc;
  bottom: BottomDesc;
  /** Top and skirt cut from one fabric with no waistband. */
  dress: boolean;
  outer: OuterDesc | null;
  tie: (Fabric & { width: number; /** a bow tie at the collar instead of a long tie (ushers, waiters) */ bow?: boolean }) | null;
  /** suspenders over the shirt (draped shirts, wardrobe/kits.ts): their colour */
  braces?: string | null;
  shoes: ShoesDesc;
  socks: string | null;
  /** Sheer hosiery tint strength 0..1 (0 = bare legs). */
  hosiery: number;
  hat: HatDesc | null;
  glasses: GlassesDesc | null;
  /** dress gloves over the hands (cast sheets: 'white gloves'): the hand skin drawn as cloth in this colour */
  gloves?: string | null;
  /** handbag colour from the sheet ('black handbag'); else by seed */
  bagColor?: string | null;
  /** Carried props (ids from wardrobe/props.ts). */
  props: string[];
  uniform: string | null;
  /** Per-outfit heat response: sweat darkening multiplier. */
  sweat: number;
  /** A modelled garment kit (public/characters/rbg, build/rbGarment.ts) drawn instead of our pieces;
   *  keep: our piece slots still drawn (e.g. trousers under a coat); style: 1974 fit edits. */
  modelled?: { id: string; /** keep the kit's texture colours instead of the outfit's fabrics */ ownColour?: boolean; keep?: number[]; style?: { close?: number; flare?: number; waist?: number; legEase?: number; torsoEase?: number; lapel?: number; vDepth?: number; collarPoint?: number; skirt?: number } } | null;
}

export interface OutfitContext {
  sex: number; age: number;
  season?: 'summer' | 'spring' | 'autumn' | 'winter';
  weather?: 'clear' | 'overcast' | 'rain';
  /** Archetype id (built-in or a narrative npc.* id). */
  archetype?: string;
  /** Narrative archetype fields (content/npc_archetypes/*.json). */
  palette?: string[];
  wardrobe?: string;
  propsList?: string[];
  /** 0 office … 1 manual worker / idle (drives wear). */
  grit?: number;
  /** Content rule: no short hems, shorts or tank tops (e.g. npc.strip_worker: street clothes, never a costume). */
  modest?: boolean;
}

// --- fabrics ------------------------------------------------------------------------------------
const jitter = (rng: Rng, hex: string, amt = 0.05): string => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const l = rng.normal(0, amt * 255);
  const out = ch.map((c) => Math.round(Math.min(255, Math.max(0, c + l + rng.normal(0, amt * 80)))));
  return '#' + out.map((c) => c.toString(16).padStart(2, '0')).join('');
};
const shade = (hex: string, k: number) => '#' + [16, 8, 0].map((sh) => Math.min(255, Math.round(((parseInt(hex.slice(1), 16) >> sh) & 255) * k)).toString(16).padStart(2, '0')).join('');
function fabric(rng: Rng, color: string, o: Partial<Fabric> = {}): Fabric {
  return {
    color: jitter(rng, color), color2: o.color2 ? jitter(rng, o.color2, 0.03) : jitter(rng, color, 0.12),
    pattern: o.pattern ?? 'solid', scale: o.scale ?? 0.02, rough: o.rough ?? 0.8, sheen: o.sheen ?? 0,
    fade: o.fade ?? rng.range(0, 0.25), dirt: o.dirt ?? rng.range(0, 0.15),
  };
}
const C = (k: ClothKey) => CLOTH[k];

// summer shares per doc §3.12: ~45% light, 30% mid/dark, 20–25% saturated (red first)
const SHIRT_LIGHT: ClothKey[] = ['white', 'offWhite', 'shirtBlue', 'shirtPink', 'paleBlue', 'cream', 'khaki', 'chambray'];
const SATURATED: [ClothKey, number][] = [['red70', 5], ['mustard', 3], ['harvestYellow', 2], ['royalBlue', 2], ['pinkPantsuit', 2], ['orange70', 1.5], ['rust', 2], ['teal70', 1], ['lilac', 1], ['avocado', 1]];
const DARK: ClothKey[] = ['navy', 'charcoal', 'suitBrown', 'black', 'chocolate', 'olive', 'burgundy', 'forest', 'suitGrey'];

function topColor(rng: Rng, warm: boolean): Fabric {
  const r = rng.next();
  if (r < (warm ? 0.45 : 0.2)) return fabric(rng, C(rng.pick(SHIRT_LIGHT)), { rough: 0.75 });
  if (r < (warm ? 0.68 : 0.75)) return fabric(rng, C(rng.pick(DARK)), { rough: 0.8 });
  return fabric(rng, C(rng.weighted(SATURATED)), { rough: 0.7 });
}
function patterned(rng: Rng, f: Fabric, opts: [Pattern, number][]) {
  f.pattern = rng.weighted(opts);
  const sc: Record<Pattern, [number, number]> = {
    solid: [0.02, 0.02], stripeH: [0.012, 0.05], stripeV: [0.008, 0.025], pinstripe: [0.008, 0.014], plaid: [0.06, 0.14], check: [0.02, 0.06],
    houndstooth: [0.008, 0.016], paisley: [0.05, 0.1], floral: [0.04, 0.1], rib: [0.004, 0.006], tweed: [0.004, 0.008], denim: [0.003, 0.004], geometric: [0.04, 0.09],
  };
  f.scale = rng.range(...sc[f.pattern]);
  // mostly tonal prints (a lighter or darker shade of the ground colour); contrasting accents are rarer
  if (f.pattern !== 'solid') f.color2 = rng.chance(0.6) ? shade(f.color, rng.chance(0.5) ? 1.45 : 0.55) : jitter(rng, rng.pick([C('white'), C('cream'), C('red70'), C('navy'), C('rust'), C('chocolate')]), 0.05);
  return f;
}

// --- what people carry -------------------------------------------------------------------------
const STREET = new Set(['commuter', 'shopper', 'loiterer', 'gc_commuter']), OLD_HANDS = typeof location !== 'undefined' && location.search.includes('oldhands');
/** How many people hold something, as counted on film and photographs of 1970s Manhattan (docs/refs/crowd.md): about a quarter of the men, nearly two
 *  thirds of the women, mostly handbags. Some put down what they were given, a few of the others get something that goes with their clothes.
 *  Its own dice, so that everything else about a person stays as it was */
function streetThings(o: Outfit, seed: number, male: boolean) {
  if (OLD_HANDS || o.uniform) return; const rng = new Rng(seed ^ 0x3c6ef35f); if (o.props.length && !rng.chance(male ? 0.36 : 0.76)) o.props = [];
  // shirt and tie without the jacket, in July: some have it over the arm (oversight; no film shows a count yet)
  if (male && o.tie && !o.outer && !o.props.length && rng.chance(0.3)) { o.props.push('jacketOverArm'); return; }
  if (o.props.length || !rng.chance(male ? 0.12 : 0.06)) return;
  const office = !!o.tie || o.outer?.kind === 'suitJacket' || o.outer?.kind === 'sportCoat', work = o.shoes.kind === 'workBoot' || o.top.kind === 'workShirt';
  o.props.push(rng.weighted(office ? [['coffee', 2], ['envelope', 4], ['rolledPaper', 3], ['book', 1], ['lunchBag', 1]] : male ? work ? [['lunchPail', 5], ['lunchBag', 3], ['rolledPaper', 1]] : [['coffee', 2], ['rolledPaper', 3], ['lunchBag', 3], ['paperBag', 3], ['parcel', 2], ['book', 1]] : [['coffee', 1], ['parcel', 2], ['paperBag', 3], ['book', 2], ['envelope', 1], ['lunchBag', 1]]));
}

/** A man in a tucked shirt and trousers with nothing in his hands is one smooth outline, and at 15 m a mannequin (look critic, 31 Dec: something should break every second
 *  one's). In July: the short-sleeved shirt hangs out over the trousers, a paper or a bag is carried, the jacket is over the arm, older men have a hat on, a few an open
 *  blouson. Its own dice; one in six stays as he is. ?smoothmen */
function brokenOutline(o: Outfit, seed: number, age: number) {
  if (o.uniform || o.props.length || o.outer || o.hat || !o.top.tucked || (typeof location !== 'undefined' && location.search.includes('smoothmen'))) return;
  const rng = new Rng((seed ^ 0x51ed270b) >>> 0), shirt = /Shirt$/.test(o.top.kind); if (rng.chance(0.16)) return;
  if (age >= 50 && rng.chance(0.4)) { o.hat = { kind: rng.weighted<HatKind>([['straw', 3], ['flatCap', 2], ['fedora', 1]]), fabric: fabric(rng, rng.pick([CLOTH.tweedOat, CLOTH.trench, CLOTH.charcoal])) }; return; }
  if (shirt && !o.tie && !o.braces && o.top.sleeve < 1.2 && rng.chance(0.55)) { o.top.tucked = false; return; }
  const k = rng.weighted([['newspaper', 4], ['paperBag', 2], ['rolledPaper', 2], ['lunchBag', 1.5], ['jacketOverArm', o.top.kind === 'dressShirt' ? 3.5 : 0], ['blouson', o.top.kind === 'workShirt' ? 2.5 : 1]] as [string, number][]);
  if (k !== 'blouson') { o.props.push(k); return; }
  o.outer = { kind: 'windbreaker', length: 0.08 + rng.range(0, 0.05), lapel: 0, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, rng.pick(['#8b8674', '#4b5563', '#5b5a45', '#6d7074'])) }; dressed(o, seed);
}

// --- generator -----------------------------------------------------------------------------------
export function generateOutfit(seed: number, ctx: OutfitContext): Outfit {
  // one written person: the clothes of their sheet, not a type's random ones
  const who = writtenPerson(ctx.archetype); if (who?.wear) return shadedOff(outfitFromText(who.wear, seed, ctx.sex < 0.5, ctx.age, true), seed);
  const rng = new Rng(seed);
  const male = ctx.sex >= 0.5, age = ctx.age;
  const season = ctx.season ?? 'summer';
  const warm = season === 'summer';
  const wet = /rain_pedestrian/.test(ctx.archetype ?? ''), rain = wet || ctx.weather === 'rain'; // (who is only out when it rains has a coat on, whoever asks)
  const grit = ctx.grit ?? rng.range(0, 0.5);
  const arch = (ctx.archetype ?? '').toLowerCase();
  const brief = (ctx.wardrobe ?? '').toLowerCase();

  const preset = uniformPreset(arch, brief);
  const o = preset ? preset(rng, male, age) : male ? menOutfit(rng, age, warm) : womenOutfit(rng, age, warm, !!ctx.modest);
  // uniform and work trousers are straight-legged (cut by the employer, not the boutique): flares are for a few civilians
  if (preset && o.uniform && (o.bottom.kind === 'trousers' || o.bottom.kind === 'jeans')) o.bottom.flare = Math.min(o.bottom.flare, 0.003);
  if (!OLD_CUT) trouserCut(o, seed, age);
  if (ctx.modest && o.top.kind === 'tank') { o.top.kind = 'tee'; o.top.sleeve = 0.32; o.top.collar = 'crew'; }

  // weather layers
  if (wet ? !/trench|raincoat|overcoat/.test(o.outer?.kind ?? '') : !o.outer && (rain || (!warm && rng.chance(0.8)))) {
    o.outer = coatFor(rng, male, age, warm, rain);
  }
  if (rain && !wet && !o.props.includes('umbrella') && rng.chance(0.5)) o.props.push('umbrella');

  // narrative archetype palette drives the main colours. Uniform presets (police, sanitation, transit, doorman,
  // construction, vendors) keep theirs: npc.beat_cop's palette [navy, white, black] turned the NYPD trousers white,
  // and a vendor's third colour turned a white apron slate.
  if (ctx.palette?.length && !o.uniform) {
    const pal = ctx.palette.filter((c) => /^#[0-9a-f]{6}$/i.test(c));
    if (pal.length) {
      o.top.fabric.color = jitter(rng, pal[0], 0.03);
      if (pal[1]) o.bottom.fabric.color = jitter(rng, pal[1], 0.03);
      if (pal[2] && o.outer) o.outer.fabric.color = jitter(rng, pal[2], 0.03);
    }
  }
  if (!OLD_CALM && !o.uniform) calm(o, seed, age, male);
  // tan leather is the colour of a tanned foot: at 10 m the man in tan loafers was barefoot
  if (STREET.has(arch.replace(/^npc\./, '')) && o.shoes.color === LEATHER.tan && !/sandal/.test(o.shoes.kind)) o.shoes.color = '#5f3a22';
  if (!o.uniform || /^vendor/.test(o.uniform)) decent(o, seed, male, age); else shadedOff(o, seed);
  // as many wear glasses as on film: one man in four, one woman in six, sunglasses few (docs/research/people/STREET_CLOTHES_1974.md). It was more than half
  if (STREET.has(arch.replace(/^npc\./, '')) && o.glasses && ((Math.imul(seed ^ 0x61a55e5, 0x9e3779b1) >>> 12) & 0xffff) / 65536 > (o.glasses.tint > 0.5 ? (male ? 0.3 : 0.2) : male ? 0.62 : 0.38)) o.glasses = null;
  if (STREET.has(arch.replace(/^npc\./, '')) && !ctx.propsList?.length) streetThings(o, seed, male);
  if (STREET.has(arch.replace(/^npc\./, '')) && !ctx.propsList?.length && male) brokenOutline(o, seed, age);
  for (const p of ctx.propsList ?? []) if (!o.props.includes(p)) o.props.push(p);

  // wear: grit raises dirt/fade; workers' shoes scuffed
  for (const f of [o.top.fabric, o.bottom.fabric, o.outer?.fabric].filter(Boolean) as Fabric[]) {
    f.dirt = Math.min(1, f.dirt + grit * rng.range(0.2, 0.6));
    f.fade = Math.min(1, f.fade + grit * rng.range(0.1, 0.4));
  }
  o.shoes.wear = Math.min(1, o.shoes.wear + grit * 0.5);
  o.sweat = warm ? rng.range(0.3, 1) * (o.outer ? 1.2 : 1) : rng.range(0, 0.2);
  return o;
}

const OLD_CALM = typeof location !== 'undefined' && location.search.includes('loudclothes');
/** how strongly a cloth's colour stands out: its OKLab chroma (0 grey, 0.05 navy or khaki, 0.15 a pure red dye), past LOUD it is seen across the street;
 *  pinks, lilacs and light blues stand out at less, dark burgundies at more */
export const loudness = (hex: string) => {
  const n = parseInt(hex.slice(1), 16), [r, g, b] = toLinear([(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]);
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  const A = 1.978 * l - 2.4286 * m + 0.4506 * s, B = 0.026 * l + 0.7828 * m - 0.8087 * s, L = 0.2105 * l + 0.7936 * m - 0.0041 * s;
  return Math.hypot(A, B) * (B < 0.02 && L > 0.6 ? 1.5 : L < 0.4 ? 0.7 : 1);
};
export const LOUD = 0.093;
/** the quiet neighbour of a loud colour, by hue: red → burgundy or brown, orange and yellow → tans, blue → navy or chambray, green → olive, pink → dusty pink */
function quiet(rng: Rng, hex: string): string {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, light = (r + g + b) / 3 > 150;
  const pick: ClothKey[] = b >= r && b > g ? (light ? ['shirtBlue', 'chambray', 'paleBlue'] : ['navy', 'chambray', 'suitGrey']) : g >= r ? ['olive', 'forest', 'khaki'] : b > g ? (light ? ['shirtPink', 'white', 'cream'] : ['burgundy', 'suitGrey', 'navy'])
    : g < 0.5 * r ? ['burgundy', 'suitBrown', 'navy', 'chocolate'] : light ? ['cream', 'beige', 'khaki', 'offWhite'] : ['brownTan', 'khaki', 'suitBrown', 'beige'];
  return jitter(rng, C(rng.pick(pick)), 0.05);
}
/** Navy and denim lean to green, not to red: a chance shift of a few points made the trousers of one man in twelve purple, and in a low sun five of fourteen people on one sidewalk
 *  (oversight, 30 Dec). A strong blue comes down to a work shirt's */
export function navyNotPurple(hex: string): string {
  const [L, a, b] = hexToLab(hex); if (!/^#/.test(hex) || b > -5 || a > -b * 1.4) return hex; // (plum and wine stay what they are)
  const k = Math.min(1, (L < 30 ? 15 : 20) / Math.hypot(a, b)), A = Math.min(a, -b * 0.12); return a === A && k === 1 ? hex : labToHex(L, A * k, b * k);
}
/** What nobody goes out in, sellers included: a short skirt, shoes one doesn't see */
/** cloth the colour of the skin beside it is no cloth from ten metres, least of all where it has no weave (Low): a man in a pink shirt and pink trousers sat undressed at
 *  the counter (31 Dec). The upper garment is 20 or more from the wearer's skin (Lab), the lower 17, a shirt under an open jacket too; a suit stays one cloth. Dyes keep the same rule (dye.ts) */
export const UPPER_OFF_SKIN = 20, LOWER_OFF_SKIN = 17;
const OVER = ['#5d6a75', '#75746f', '#55563a', '#8d9196', '#66625c'], SHIRTS = ['#dedad0', '#a9bccd', '#7f93a8', '#5d6a75', '#7c8f78', '#4a6186'], UNDER = ['#283148', '#3b3b3e', '#75746f', '#55563a', '#44597a', '#5d6a75'];
const labOff = (a: string, b: string) => { const p = hexToLab(a), q = hexToLab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
/** clothes somebody wrote down, and uniforms, keep their colour's name: it goes darker or lighter, whichever is nearer, until it is off the skin */
function shadedOff(o: Outfit, seed: number): Outfit {
  const skin = generateAppearance((seed ^ 0x5bd1e995) >>> 0).skin.tone;
  const off = (c: string, least: number) => { if (labOff(c, skin) >= least) return c; const [L, a, b] = hexToLab(c); for (let d = 2; d < 60; d += 2) for (const e of L < hexToLab(skin)[0] ? [-1, 1] : [1, -1]) { const l = L + d * e; if (l < 8 || l > 92) continue; const n = labToHex(l, a, b); if (labOff(n, skin) >= least) return n; } return c; };
  const put = (f: Fabric, least: number): Fabric => { const c = off(f.color, least); return c === f.color ? f : { ...f, color: c }; };
  if (o.outer) o.outer = { ...o.outer, fabric: put(o.outer.fabric, UPPER_OFF_SKIN) }; o.top = { ...o.top, fabric: put(o.top.fabric, o.outer ? LOWER_OFF_SKIN : UPPER_OFF_SKIN) }; o.bottom = { ...o.bottom, fabric: put(o.bottom.fabric, o.dress ? UPPER_OFF_SKIN : LOWER_OFF_SKIN) }; o.shoes = { ...o.shoes, color: off(o.shoes.color, 18) };
  return o;
}
function dressed(o: Outfit, seed: number) {
  const lab = (h: string) => hexToLab(h), off = labOff, skin = generateAppearance((seed ^ 0x5bd1e995) >>> 0).skin.tone;
  const up = (o.outer ?? o.top).fabric, low = o.bottom.fabric, one = off(up.color, low.color) < 6;
  const other = (l: string[], beside: string | null, far: number, salt: number) => { const free = l.filter((c) => off(c, skin) >= far), ok = free.filter((c) => !beside || off(c, beside) >= 18), q = ok.length ? ok : free; return q.length ? q[((seed >>> 7) + salt) % q.length] : null; };
  const turn = (f: Fabric, c: string | null) => { if (!c) return f; const k = lab(c)[0] > 55 ? 0.62 : 1.5; return { ...f, color: c, color2: f.pattern === 'solid' ? f.color2 : shade(c, k) }; };
  if (off(up.color, skin) < UPPER_OFF_SKIN) { const n = turn(up, other(o.outer ? OVER : SHIRTS, one ? null : low.color, UPPER_OFF_SKIN + 4, 1)); if (o.outer) o.outer = { ...o.outer, fabric: n }; else o.top = { ...o.top, fabric: n }; if (one) o.bottom = { ...o.bottom, fabric: n }; }
  // what shows between the fronts of a jacket or a cardigan is a bare chest just the same; under it, a dress is top and skirt in one
  if (o.outer && off(o.top.fabric.color, skin) < LOWER_OFF_SKIN) { const n = turn(o.top.fabric, other(SHIRTS, o.outer.fabric.color, UPPER_OFF_SKIN + 4, 3)); o.top = { ...o.top, fabric: n }; if (o.dress) o.bottom = { ...o.bottom, fabric: n }; }
  if (!one && off(o.bottom.fabric.color, skin) < LOWER_OFF_SKIN) o.bottom = { ...o.bottom, fabric: turn(o.bottom.fabric, other(UNDER, (o.outer ?? o.top).fabric.color, 20, 2)) };
}
function decent(o: Outfit, seed: number, male: boolean, age: number) {
  dressed(o, seed);
  // shoes the colour of the skin over them look like bare feet from across the street (oversight, 30 Dec): such a pair is black. (The body's seed is this one's: every caller mixes it so)
  const s = o.shoes, who = generateAppearance((seed ^ 0x5bd1e995) >>> 0), bare = o.bottom.kind === 'skirt' || o.bottom.kind === 'shorts';
  // a skirt ends below the knee: a woman of fifty, 1.75 m, in a short dress on a hotel's sofa could be taken for a girl from the side (integration, 30 Dec)
  if (!male && o.bottom.kind === 'skirt' && o.bottom.length < 0.11) o.bottom = { ...o.bottom, length: 0.11 + ((seed >>> 9) % 64) / 1000 };
  // a long coat hangs on the small like a borrowed one, and makes a youth of them from behind (the board of 31 Dec)
  if (who.stature < 1.7 && /raincoat|trench|overcoat/.test(o.outer?.kind ?? '')) o.outer = null;
  { const t = hexToLab(who.skin.tone), q = hexToLab(s.color), d = Math.hypot(t[0] - q[0], t[1] - q[1], t[2] - q[2]); if (d < 18) s.color = LEATHER.black;
    // straps show less than a shoe whatever their colour: from 4 m a foot in sandals was a bare one (597, 31 Dec)
    if (s.kind === 'sandal') Object.assign(s, { kind: male ? 'loafer' : bare && age < 60 ? 'pump' : 'slipOn', color: d >= 45 ? s.color : t[0] < 45 ? LEATHER.white : LEATHER.brown, color2: '#2a2018', sole: 0.01, heel: male ? 0.024 : bare && age < 60 ? 0.05 : 0.02, strap: false }); }
}
/**
 * Everyday 1974: one loud outfit in ten at most, and then one loud piece with quiet ones; half of the shirts that give up their colour
 * become stripes, checks or plaids on a quiet ground. Shoes go with the clothes: no sneakers or work boots under dress trousers or a jacket,
 * platforms lower than a boot's. Its own draws, so no other choice of a seed shifts (oversight on board 190). ?loudclothes
 */
function calm(o: Outfit, seed: number, age: number, male: boolean) {
  const rng = new Rng((seed ^ 0x2f6b91d5) >>> 0), keep = rng.chance(0.28);
  const fs = [...new Set([o.top.fabric, o.outer?.fabric, o.bottom.fabric].filter(Boolean) as Fabric[])]; let kept = false;
  for (const f of fs) {
    if (loudness(f.color) > LOUD) {
      if (keep && !kept && f !== o.bottom.fabric) kept = true;
      else {
        f.color = quiet(rng, f.color);
        if (f === o.top.fabric && f.pattern === 'solid' && !o.tie && o.top.kind !== 'tank' && rng.chance(0.5)) { f.pattern = o.top.kind === 'dressShirt' || o.top.kind === 'workShirt' ? rng.pick(['check', 'plaid', 'check'] as Pattern[]) : o.top.kind === 'blouse' ? rng.pick(['floral', 'check', 'geometric'] as Pattern[]) : 'solid'; f.color2 = shade(f.color, loudness(f.color) < 0.05 && parseInt(f.color.slice(1, 3), 16) > 150 ? 0.62 : 1.4); }
      }
    }
    if (f.pattern !== 'solid' && loudness(f.color2) > LOUD && !kept) f.color2 = quiet(rng, f.color2);
  }
  for (const f of fs) if (f !== o.top.fabric || male) f.color = navyNotPurple(f.color);
  // a business suit is never denim (the draw gave young men's suits their jeans' cloth)
  if (o.outer && o.outer.kind === 'suitJacket' && o.outer.fabric.pattern === 'denim') { Object.assign(o.outer.fabric, { pattern: 'solid', color: jitter(rng, C(rng.pick(['navy', 'charcoal', 'suitBrown', 'suitGrey', 'olive'] as ClothKey[])), 0.04), rough: 0.8, scale: 0.02 }); o.bottom = { ...o.bottom, kind: 'trousers', fabric: o.outer.fabric, flare: CUT.straight }; }
  const s = o.shoes, denim = o.bottom.kind === 'jeans' || o.bottom.kind === 'shorts', dressy = !denim || !!o.outer && o.outer.kind !== 'windbreaker' && o.outer.kind !== 'workJacket' || !!o.tie;
  if (male) {
    if ((s.kind === 'sneaker' || s.kind === 'workBoot') && dressy) Object.assign(s, { kind: rng.pick(['oxford', 'loafer', 'oxford'] as ShoeKind[]), color: rng.weighted([[LEATHER.black, 3], [LEATHER.brown, 3], [LEATHER.oxblood, 1]]), color2: '#2a2018', sole: 0.012, heel: 0.022, shaft: undefined });
    if (s.kind === 'platform') { if (o.tie || age >= 32) Object.assign(s, { kind: 'loafer', sole: 0.012, heel: 0.024 }); else { s.sole = Math.min(s.sole, 0.022); s.heel = Math.min(s.heel, 0.05); } }
  } else {
    if (s.kind === 'sneaker' && dressy) Object.assign(s, { kind: 'slipOn', color: LEATHER.tan, color2: '#2a2018', sole: 0.01, heel: 0.018 });
    if (s.kind === 'platform') { s.sole = Math.min(s.sole * 0.6, 0.026); s.heel = Math.min(s.heel, 0.07); if (s.strap === undefined || s.heel < 0.095) s.strap = false; }
  }
  if (loudness(s.color) > 0.12) s.color = s.kind === 'sneaker' ? rng.pick([CLOTH.navy, LEATHER.white, '#2c2a2a']) : rng.pick([LEATHER.oxblood, LEATHER.brown]);
  // belts: a third of the men's dress trousers and most women's slacks have none (tab or elastic waists)
  if (!o.dress && o.bottom.belt && o.bottom.kind === 'trousers' && rng.chance(male ? 0.33 : 0.5)) o.bottom.belt = null;
}

function shoesMen(rng: Rng, age: number, formal: boolean): ShoesDesc {
  const k = rng.weighted<ShoeKind>([['oxford', formal ? 4 : 2], ['wingtip', age > 40 ? 2 : 0.6], ['loafer', 2.5], ['workBoot', formal ? 0.2 : 1.5], ['sneaker', age < 35 ? 2.5 : 0.8], ['platform', age < 32 ? 0.8 : 0.05], ['boot', 0.6]]);
  const col = k === 'sneaker' ? rng.pick([LEATHER.white, '#c8c0b0', CLOTH.navy, CLOTH.red70]) : rng.weighted([[LEATHER.black, 4], [LEATHER.brown, 3], [LEATHER.oxblood, 1.5], [LEATHER.tan, 1]]);
  return { kind: k, color: col, color2: k === 'sneaker' ? '#d8d2c4' : '#2a2018', sole: k === 'platform' ? rng.range(0.03, 0.05) : k === 'workBoot' ? 0.02 : 0.012, heel: k === 'platform' ? rng.range(0.06, 0.08) : k === 'boot' ? 0.035 : 0.02, wear: rng.range(0.1, 0.5), shaft: k === 'boot' ? 1.68 : k === 'workBoot' ? 1.72 : undefined };
}
function shoesWomen(rng: Rng, age: number): ShoesDesc {
  const old = age >= 60;
  const k = rng.weighted<ShoeKind>([['platform', old ? 0.1 : 3], ['pump', 2.5], ['sandal', 2], ['slipOn', old ? 3 : 0.8], ['clog', age < 40 ? 0.6 : 0.1], ['sneaker', age < 30 ? 0.6 : 0.2], ['boot', 0.3]]);
  const col = rng.weighted([[LEATHER.black, 2], [LEATHER.brown, 2], [LEATHER.tan, 2], [LEATHER.white, 1.5], [CLOTH.red70, 0.6], [LEATHER.oxblood, 0.6], [CLOTH.cream, 1]]);
  const heel = k === 'platform' ? rng.range(0.08, 0.11) : k === 'pump' ? rng.range(0.04, 0.065) : k === 'clog' ? 0.05 : k === 'boot' ? 0.05 : 0.015;
  return {
    kind: k, color: col, color2: k === 'platform' ? rng.pick(['#3a2a1e', '#c8b090', '#2a2a2a']) : '#2a2018', sole: k === 'platform' ? rng.range(0.03, 0.06) : 0.01, heel, wear: rng.range(0.05, 0.4),
    // derived without extra draws so existing seeds keep their outfits
    shaft: k === 'boot' ? (col === LEATHER.white || col === CLOTH.cream ? 1.6 : 1.18) : undefined, strap: k === 'platform' && heel > 0.095,
  };
}
/** With a skirt, a dress or shorts a woman under 60 wears a pump, a platform or a sandal: a pale high boot read as knee socks and, with
 *  flat shoes and a short dress, a woman of 36 as a girl (the street crowd's seed 866882170). No extra draws. */
function grownShoes(s: ShoesDesc, bottom: BottomDesc, age: number): ShoesDesc {
  if ((bottom.kind !== 'skirt' && bottom.kind !== 'shorts') || age >= 60 || s.kind === 'pump' || s.kind === 'platform' || s.kind === 'sandal') return s;
  const pale = s.color === LEATHER.white || s.color === CLOTH.cream;
  return { ...s, kind: 'pump', color: pale ? LEATHER.tan : s.color, sole: 0.01, heel: 0.055, shaft: undefined, strap: false };
}
function glasses(rng: Rng, age: number, male: boolean, warm: boolean): GlassesDesc | null {
  // (who of the street keeps them, one man in four and one woman in six, is thinned by the seed in generateOutfit: the crowd's pictures are made with that. Agreed with faces, 30 Dec)
  const p = age >= 40 ? 0.45 : 0.2;
  if (rng.chance(p)) {
    const kind = !male && age > 45 && rng.chance(0.4) ? 'catEye' : rng.weighted([['horn', 2], ['clear', 2], ['aviator', male ? 1 : 0.6]] as const);
    return { kind, frame: rng.pick([METAL.blackFrame, METAL.tortoise, METAL.gold, METAL.silver]), tint: kind === 'aviator' && rng.chance(0.3) ? 0.3 : 0, scale: rng.range(0.98, 1.1) };
  }
  if (warm && rng.chance(0.15)) return { kind: rng.chance(0.5) ? 'aviator' : 'sun', frame: rng.pick([METAL.gold, METAL.blackFrame, METAL.tortoise]), tint: rng.range(0.6, 0.85), scale: rng.range(1.02, 1.16) };
  return null;
}
const OLD_CUT = typeof location !== 'undefined' && location.search.includes('oldcut');
/** the three cuts of 1974 trousers: extra hem radius (m); a kit's hem is 24, 27 and 32 cm across, laid flat */
export const CUT = { straight: 0.003, slight: 0.02, wide: 0.042 } as const;
/**
 * Two in five straight, two in five a little flared, one in five wide, mostly under 35; suits, uniforms and work clothes always
 * straight (oversight on board 182: eight out of eight wore bell-bottoms; the kits had one flare for everybody). Its own draw, so no
 * other choice of a seed shifts. (?oldcut)
 */
function trouserCut(o: Outfit, seed: number, age: number) {
  const b = o.bottom; if (o.dress || (b.kind !== 'trousers' && b.kind !== 'jeans')) return;
  if (o.uniform || o.tie || o.outer?.kind === 'suitJacket' || o.outer?.kind === 'workJacket' || o.top.kind === 'workShirt') { b.flare = CUT.straight; return; }
  const r = ((Math.imul(seed ^ 0x51ab3c7d, 0x9e3779b1) >>> 0) / 4294967296), [wide, slight] = age < 35 ? [0.5, 0.42] : age < 50 ? [0.22, 0.62] : [0, 0.62];
  b.flare = r < wide ? CUT.wide : r < wide + slight ? CUT.slight : CUT.straight;
}
const trouserBase = (rng: Rng, age: number): Pick<BottomDesc, 'rise' | 'flare' | 'length' | 'fit'> => {
  // 1973 photos (docs/WARDROBE_1974.md): most men wear straight or mild boot-cut legs; big bell
  // flares are the fashionable young minority (about 1 in 4 under 35), near-straight over 35.
  const young = age < 35;
  const rise = young ? rng.range(0.01, 0.05) : rng.range(-0.01, 0.02);
  const r = rng.range(0, 1); // one draw, as before, so other seeded choices don't shift
  const flare = young ? (r < 0.25 ? 0.035 + 0.02 * (r / 0.25) : 0.01 + 0.014 * ((r - 0.25) / 0.75)) : 0.003 + 0.01 * r;
  return { rise, flare, length: rng.range(2.02, 2.1), fit: young ? 0.008 : rng.range(0.012, 0.022) };
};

function menOutfit(rng: Rng, age: number, warm: boolean): Outfit {
  const old = age >= 50;
  const kind = rng.weighted<string>([
    ['suit', old ? 6 : 2.5], ['sportcoat', 1], ['shortSleeve', 3.5], ['longSleeve', 1.5], ['knit', age < 40 ? 1 : 0.4], ['tee', age < 35 ? 0.8 : 0.2], ['work', 0.8], ['leisure', age < 50 ? 0.2 : 0.05],
  ]);
  const shirtFab = topColor(rng, warm);
  if (kind === 'longSleeve' && rng.chance(0.55)) patterned(rng, shirtFab, [['paisley', 2], ['floral', 1], ['stripeV', 2], ['geometric', 1.5], ['check', 1]]);
  if (kind === 'shortSleeve' && rng.chance(0.25)) patterned(rng, shirtFab, [['stripeV', 2], ['check', 1], ['plaid', 1]]);
  if (rng.chance(0.3)) shirtFab.sheen = rng.range(0.25, 0.6); // polyester
  const top: TopDesc = {
    kind: kind === 'knit' ? 'knitPolo' : kind === 'tee' ? (rng.chance(0.2) ? 'tank' : 'tee') : kind === 'work' ? 'workShirt' : 'dressShirt',
    sleeve: kind === 'shortSleeve' || kind === 'knit' ? rng.range(0.38, 0.5) : kind === 'tee' ? 0.32 : rng.chance(warm ? 0.35 : 0.05) ? rng.range(1.15, 1.45) : 1.97,
    collar: kind === 'knit' ? 'polo' : kind === 'tee' ? 'crew' : 'spread', collarPoint: rng.range(0.08, 0.12) * (age < 35 ? 1.1 : 1),
    open: kind === 'suit' ? (rng.chance(0.7) ? 0 : 1) : rng.int(1, age < 35 ? 3 : 2), tucked: kind !== 'tee' && rng.chance(0.85), fit: rng.range(0.008, 0.018), fabric: shirtFab,
  };
  if (top.kind === 'knitPolo') { if (rng.chance(0.5)) patterned(rng, shirtFab, [['stripeH', 1]]); shirtFab.rough = 0.9; }
  if (top.kind === 'tank') { top.sleeve = 0.03; top.collar = 'scoop'; }
  if (top.kind === 'workShirt') { shirtFab.color = rng.pick([CLOTH.chambray, CLOTH.navy, CLOTH.khaki, CLOTH.olive]); top.sleeve = rng.chance(0.6) ? rng.range(1.2, 1.4) : 1.97; }

  const tb = trouserBase(rng, age);
  let bottom: BottomDesc = { kind: 'trousers', ...tb, fabric: fabric(rng, C(rng.weighted<ClothKey>([['charcoal', 2], ['navy', 2], ['suitBrown', 2], ['khaki', 2], ['suitGrey', 1.5], ['cream', 0.8], ['olive', 0.6], ['black', 0.8], ['plaidBrown', 0.3]]))), belt: fabric(rng, rng.pick([LEATHER.black, LEATHER.brown]), { rough: 0.5, sheen: 0.2 }) };
  if (kind === 'work' || kind === 'tee' || (age < 35 && rng.chance(0.25))) bottom = { kind: 'jeans', ...tb, fabric: fabric(rng, rng.chance(0.85) ? C('denim70') : C('denimMid'), { pattern: 'denim', scale: 0.0035, rough: 0.9 }), belt: fabric(rng, LEATHER.brown) };
  if (warm && age < 30 && rng.chance(0.04)) rng.range(0.45, 0.6); // (hot pants on men, once: dropped by oversight on board 174; the draws stay)

  let outer: OuterDesc | null = null;
  let tie: Outfit['tie'] = null;
  if (kind === 'suit' || kind === 'sportcoat' || kind === 'leisure') {
    const suitFab = kind === 'suit' ? bottom.fabric : fabric(rng, C(rng.weighted<ClothKey>([['camel', 2], ['cream', 1.5], ['tweedOat', 1.5], ['plaidBrown', 1], ['navy', 1], ['brownTan', 1]])), { rough: 0.85 });
    if (kind === 'suit' && rng.chance(0.2)) patterned(rng, suitFab, [['pinstripe', 2], ['check', 1]]);
    if (kind === 'sportcoat' && rng.chance(0.5)) patterned(rng, suitFab, [['plaid', 2], ['houndstooth', 2], ['check', 1], ['tweed', 2]]);
    if (kind === 'leisure') { suitFab.color = rng.pick([CLOTH.khaki, CLOTH.paleBlue, CLOTH.cream, CLOTH.rust, CLOTH.brownTan]); suitFab.sheen = 0.35; bottom.fabric = suitFab; top.collar = 'spread'; top.collarPoint = 0.12; top.open = 2; }
    if (kind === 'suit') bottom.fabric = suitFab;
    // in June many carry the jacket over the arm (doc §3.1, 549916, 551771)
    const carried = warm && rng.chance(age > 55 ? 0.1 : 0.25);
    if (!carried) outer = { kind: kind === 'suit' ? 'suitJacket' : kind === 'leisure' ? 'leisureJacket' : 'sportCoat', length: rng.range(0.24, 0.3), lapel: rng.range(0.09, 0.12), open: rng.chance(0.55) ? 1 : 0, sleeve: 1.97, belted: false, fabric: suitFab };
    else (top as TopDesc).sleeve = Math.min(top.sleeve, 1.97);
    if (kind !== 'leisure' && rng.chance(kind === 'suit' ? 0.85 : 0.4)) {
      const tf = fabric(rng, rng.weighted([[C('tieMaroon'), 3], [C('navy'), 1.5], [C('rust'), 1], [C('mustard'), 0.8], [C('forest'), 0.8], [C('brownTan'), 1]]), { rough: 0.5, sheen: 0.4 });
      if (rng.chance(0.55)) patterned(rng, tf, [['stripeV', 2], ['paisley', 1.5], ['geometric', 1.5], ['check', 0.5]]);
      tie = { ...tf, width: rng.range(0.1, 0.125) };
      top.open = 0; top.tucked = true;
    }
    if (carried) top.sleeve = rng.chance(0.5) ? 0.45 : 1.97;
  }
  if (kind === 'work' && rng.chance(0.3)) outer = { kind: 'workJacket', length: 0.12, lapel: 0, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, C('navy')) };

  const hatP = age >= 60 ? 0.3 : age >= 40 ? 0.1 : 0.04;
  const hat: HatDesc | null = rng.chance(hatP) ? { kind: age >= 60 ? rng.weighted<HatKind>([[warm ? 'straw' : 'fedora', 3], ['fedora', 1.5], ['flatCap', 1]]) : rng.weighted<HatKind>([['flatCap', 2], ['newsboy', 1.5], [warm ? 'straw' : 'knit', 1]]), fabric: fabric(rng, rng.pick([CLOTH.tweedOat, CLOTH.charcoal, CLOTH.suitBrown, CLOTH.cream, CLOTH.khaki]), { rough: 0.85 }) } : null;
  if (hat?.kind === 'straw') hat.fabric = fabric(rng, '#d2bd8a', { pattern: 'tweed', scale: 0.003, rough: 0.9, color2: '#3a2a20' });

  const props: string[] = [];
  if (rng.chance(old ? 0.25 : 0.15)) props.push('newspaper');
  if (kind === 'suit' && rng.chance(0.25)) props.push('briefcase');
  if (rng.chance(0.1)) props.push('cigarette');
  if (rng.chance(0.08)) props.push('paperBag');
  return {
    top, bottom, dress: false, outer, tie, shoes: shoesMen(rng, age, kind === 'suit'),
    socks: rng.pick([CLOTH.black, CLOTH.navy, CLOTH.charcoal, CLOTH.suitBrown, CLOTH.white]), hosiery: 0, hat, glasses: glasses(rng, age, true, warm),
    props, uniform: null, sweat: 1,
  };
}

function womenOutfit(rng: Rng, age: number, warm: boolean, modest = false): Outfit {
  const old = age >= 60, young = age < 30;
  const kind = rng.weighted<string>([
    ['flares', old ? 0.6 : 3.5], ['pantsuit', old ? 0.3 : 1], ['dressKnee', age >= 35 ? 3.5 : 1.5], ['skirtShort', modest ? 0 : young ? 2 : 0.6], ['midi', 0.7], ['shorts', !modest && young && warm ? 0.4 : 0], ['skirtBlouse', old ? 2.5 : 1.2],
  ]);
  const topFab = topColor(rng, warm);
  if (rng.chance(0.25)) patterned(rng, topFab, [['floral', 2], ['stripeH', 1], ['paisley', 1], ['geometric', 1]]);
  if (rng.chance(0.35)) topFab.sheen = rng.range(0.25, 0.6);
  const topKind: TopKind = rng.weighted([['blouse', 3], ['shell', warm ? 2 : 0.5], ['knitPolo', 0.6], ['tee', young ? 1.2 : 0.3], ['turtleneck', warm ? 0.1 : 1.2], ['sweater', warm ? 0 : 1]]);
  const top: TopDesc = {
    kind: topKind, sleeve: topKind === 'shell' ? 0.05 : topKind === 'tee' ? 0.3 : warm ? rng.weighted([[0.35, 2], [0.05, 1], [1.2, 0.6], [1.97, 0.8]]) : 1.97,
    collar: topKind === 'blouse' ? rng.weighted([['spread', 3], ['v', 1], ['scoop', 1]]) : topKind === 'turtleneck' ? 'mock' : topKind === 'knitPolo' ? 'polo' : rng.pick(['crew', 'scoop']),
    collarPoint: rng.range(0.07, 0.11), open: rng.int(0, 1), tucked: rng.chance(0.65), fit: rng.range(0.005, 0.015), fabric: topFab,
  };
  let bottom: BottomDesc;
  let dress = false;
  let outer: OuterDesc | null = null;
  if (kind === 'flares' || kind === 'pantsuit') {
    const f = kind === 'pantsuit' ? fabric(rng, C(rng.weighted<ClothKey>([['red70', 2], ['rust', 1.5], ['pinkPantsuit', 1.5], ['burgundy', 1], ['cream', 1], ['navy', 1], ['paleBlue', 1]])), { sheen: 0.3 }) : rng.chance(0.35)
      ? fabric(rng, C('denim70'), { pattern: 'denim', scale: 0.0035, rough: 0.9 })
      : fabric(rng, C(rng.weighted<ClothKey>([['cream', 2], ['paleBlue', 1.5], ['navy', 1.5], ['rust', 1], ['khaki', 1.2], ['black', 1], ['red70', 0.8], ['white', 1]])), { sheen: rng.chance(0.4) ? 0.3 : 0 });
    bottom = { kind: f.pattern === 'denim' ? 'jeans' : 'trousers', rise: rng.range(0, 0.05), flare: rng.range(0.03, 0.05), length: rng.range(2.1, 2.16), fit: 0.006, fabric: f, belt: rng.chance(0.4) ? fabric(rng, rng.pick([LEATHER.brown, LEATHER.tan, LEATHER.white])) : null };
    if (kind === 'pantsuit') outer = { kind: 'suitJacket', length: rng.range(0.16, 0.26), lapel: rng.range(0.08, 0.11), open: rng.chance(0.5) ? 1 : 0, sleeve: warm ? 1.97 : 1.97, belted: rng.chance(0.3), fabric: f };
  } else if (kind === 'shorts') {
    bottom = { kind: 'shorts', rise: 0.02, flare: 0.02, length: rng.range(0.25, 0.45), fit: 0.008, fabric: fabric(rng, rng.chance(0.5) ? C('denim70') : C(rng.pick(['khaki', 'white', 'red70', 'navy'] as ClothKey[])), {}), belt: null };
  } else {
    const len = kind === 'dressKnee' ? rng.range(-0.05, 0.05) : kind === 'skirtShort' ? -rng.range(0.05, 0.15) : kind === 'midi' ? rng.range(0.1, 0.2) : rng.range(-0.04, 0.08);
    const f = kind === 'dressKnee' || (kind === 'skirtShort' && rng.chance(0.5)) ? topFab : fabric(rng, C(rng.pick(DARK.concat(['camel', 'tweedOat', 'cream', 'rust'] as ClothKey[]))));
    if (kind === 'dressKnee' && rng.chance(0.4)) patterned(rng, f, [['floral', 3], ['stripeV', 1], ['geometric', 1], ['plaid', 0.5]]);
    bottom = { kind: 'skirt', rise: 0, flare: kind === 'midi' ? rng.range(0.08, 0.16) : rng.range(0.04, 0.1), length: len, fit: 0.01, fabric: f, belt: rng.chance(0.4) ? fabric(rng, rng.pick([LEATHER.black, LEATHER.brown, CLOTH.white])) : null };
    dress = kind === 'dressKnee' || (f === topFab);
    if (dress) { top.fabric = f; top.tucked = true; if (top.kind === 'tee' || top.kind === 'sweater') top.kind = 'blouse'; }
    if (old && rng.chance(0.4) && !warm) outer = { kind: 'cardigan', length: 0.12, lapel: 0, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, rng.pick([CLOTH.cream, CLOTH.beige, CLOTH.navy, CLOTH.greyMarl]), { pattern: 'rib', scale: 0.005 }) };
  }
  if (old && warm && rng.chance(0.15)) outer = { kind: 'cardigan', length: 0.12, lapel: 0, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, rng.pick([CLOTH.cream, CLOTH.beige, CLOTH.paleBlue]), { pattern: 'rib', scale: 0.005 }) };
  const hat: HatDesc | null = warm ? (rng.chance(0.05) ? { kind: 'sunHat', fabric: fabric(rng, '#d2bd8a', { pattern: 'tweed', scale: 0.003, color2: '#4a3a2a' }) } : old && rng.chance(0.06) ? { kind: 'headscarf', fabric: patterned(rng, fabric(rng, C(rng.pick(SHIRT_LIGHT))), [['floral', 2], ['paisley', 1], ['solid', 1]]) } : null)
    : rng.chance(0.2) ? { kind: rng.pick(['knit', 'beret', 'headscarf'] as HatKind[]), fabric: fabric(rng, C(rng.pick(DARK))) } : null;
  const props: string[] = [];
  if (rng.chance(0.7)) props.push(rng.weighted([['handbag', 4], ['shoulderBag', young ? 3 : 1], ['tote', 1]] as const));
  if (rng.chance(0.2)) props.push('shoppingBag');
  if (rng.chance(0.05)) props.push('cigarette');
  return {
    top, bottom, dress, outer, tie: null, shoes: grownShoes(shoesWomen(rng, age), bottom, age), socks: null,
    hosiery: bottom.kind === 'skirt' ? (old ? rng.range(0.35, 0.6) : rng.chance(0.6) ? rng.range(0.2, 0.45) : 0) : 0,
    hat, glasses: glasses(rng, age, false, warm), props, uniform: null, sweat: 1,
  };
}

function coatFor(rng: Rng, male: boolean, age: number, warm: boolean, rain: boolean): OuterDesc {
  if (rain || warm) return { kind: rain ? rng.pick(['trench', 'raincoat'] as OuterKind[]) : 'trench', length: male ? rng.range(0.55, 0.68) : rng.range(0.5, 0.7), lapel: 0.1, open: rng.chance(0.4) ? 1 : 0, sleeve: 1.97, belted: rng.chance(0.6), fabric: fabric(rng, rng.weighted([[CLOTH.trench, 4], [CLOTH.camel, 2], [CLOTH.navy, 1], [CLOTH.olive, 0.6], [CLOTH.black, 0.6]])) };
  const k = rng.weighted<OuterKind>([['trench', 2.5], ['overcoat', 3], ['leather', age < 45 ? 1 : 0.3], ['windbreaker', 1], ['raincoat', 0.6]]);
  return { kind: k, length: k === 'windbreaker' || k === 'leather' ? rng.range(0.05, 0.15) : rng.range(0.5, 0.75), lapel: k === 'windbreaker' ? 0 : rng.range(0.08, 0.12), open: rng.chance(0.4) ? 1 : 0, sleeve: 1.97, belted: k === 'trench' && rng.chance(0.6), fabric: fabric(rng, k === 'leather' ? rng.pick([LEATHER.brown, LEATHER.black]) : rng.pick([CLOTH.charcoal, CLOTH.navy, CLOTH.camel, CLOTH.trench, CLOTH.suitBrown]), { rough: k === 'leather' ? 0.45 : 0.85, sheen: k === 'leather' ? 0.3 : 0 }) };
}

// --- uniforms and archetype presets (generic; no insignia) ----------------------------------------
type Preset = (rng: Rng, male: boolean, age: number) => Outfit;
function uniformPreset(arch: string, brief: string): Preset | null {
  const has = (...k: string[]) => k.some((w) => arch.includes(w) || brief.includes(w));
  // interior occupants (sim occupancy: 'npc.occupant.<role>', staff_* / public_*): what each role wore at work in 1974
  if (arch.includes('occupant.')) { const p = occupantPreset(arch.slice(arch.indexOf('occupant.') + 9)); if (p) return p; }
  if (has('beat_cop', 'police', 'patrolman', 'cop')) return policeUniform;
  if (has('sanitation')) return (r, m, a) => workUniform(r, m, a, UNIFORM.sanitation, 'sanitation');
  if (has('transit', 'conductor', 'bus driver', 'rail')) return (r, m, a) => workUniform(r, m, a, UNIFORM.transitGrey, 'transit');
  if (has('doorman')) return doorman;
  if (has('hard hat', 'hardhat', 'construction')) return (r, m, a) => { const o = workUniform(r, m, a, CLOTH.chambray, 'construction'); o.hat = { kind: 'hardHat', fabric: fabric(r, UNIFORM.hardhat, { rough: 0.4, sheen: 0.3 }) }; return o; };
  // street vendors (sim: src/sim/archetypes.ts, docs/SIM_PROGRESS.md "Street vendors"), matched on
  // the archetype id first: 'cart_vendor' must not fall through to the garment worker's handcart
  const v = VENDOR_PRESETS[arch.replace(/^npc\./, '')]; // (the crowd's near bodies come as 'npc.shoeshine': every vendor near the camera wore a passer-by's clothes)
  if (v) return v;
  if (arch === 'night_watchman') return occupantPreset('staff_guard');
  if (arch === 'fit_model') return null; // ('garment-district' in her sheet dressed her as a garment worker, handcart and all)
  if (has('garment', 'cart', 'handcart', 'presser', 'smock')) return garmentWorker;
  if (has('vendor')) return vendor;
  return null;
}
const plainShirt = (rng: Rng, color: string, sleeve: number): TopDesc => ({ kind: 'uniformShirt', sleeve, collar: 'spread', collarPoint: 0.08, open: 1, tucked: true, fit: 0.012, fabric: fabric(rng, color, { fade: rng.range(0, 0.15) }) });
const plainTrousers = (rng: Rng, color: string, flare = 0.02): BottomDesc => ({ kind: 'trousers', rise: 0.01, flare, length: 2.05, fit: 0.016, fabric: fabric(rng, color), belt: fabric(rng, LEATHER.black, { rough: 0.45, sheen: 0.3 }) });
const policeUniform: Preset = (rng) => ({
  top: plainShirt(rng, UNIFORM.policeShirt, 0.45), bottom: plainTrousers(rng, UNIFORM.policeDark, 0.015), dress: false, outer: null,
  tie: { ...fabric(rng, UNIFORM.policeDark, { rough: 0.6 }), width: 0.07 },
  shoes: { kind: 'oxford', color: LEATHER.patent, color2: '#1a1614', sole: 0.014, heel: 0.022, wear: 0.15 }, socks: CLOTH.black, hosiery: 0,
  hat: { kind: 'policeCap', fabric: fabric(rng, UNIFORM.policeDark, { rough: 0.6 }) }, glasses: rng.chance(0.15) ? { kind: 'aviator', frame: METAL.gold, tint: 0.7, scale: 1.3 } : null,
  props: ['nightstick'], uniform: 'police', sweat: 1,
});
const workUniform = (rng: Rng, _male: boolean, _age: number, color: string, kind: string): Outfit => ({
  top: { ...plainShirt(rng, color, rng.chance(0.6) ? 0.45 : 1.3), kind: 'workShirt' }, bottom: plainTrousers(rng, color, 0.015), dress: false,
  outer: kind === 'sanitation' && rng.chance(0.3) ? { kind: 'workJacket', length: 0.1, lapel: 0, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, color) } : null,
  tie: null, shoes: { kind: 'workBoot', color: LEATHER.black, color2: '#1a1614', sole: 0.02, heel: 0.025, wear: 0.6 }, socks: CLOTH.black, hosiery: 0,
  hat: kind === 'transit' ? { kind: 'peakedCap', fabric: fabric(rng, color) } : rng.chance(0.3) ? { kind: 'flatCap', fabric: fabric(rng, CLOTH.charcoal) } : null,
  glasses: null, props: kind === 'sanitation' ? ['workGloves'] : [], uniform: kind, sweat: 1.3,
});
const doorman: Preset = (rng) => ({
  top: plainShirt(rng, CLOTH.white, 1.97), bottom: plainTrousers(rng, UNIFORM.doorman, 0.01), dress: false,
  outer: { kind: 'uniformJacket', length: 0.42, lapel: 0, open: 0, sleeve: 1.97, belted: false, fabric: fabric(rng, UNIFORM.doorman, { rough: 0.7 }) },
  tie: { ...fabric(rng, CLOTH.black), width: 0.06 }, shoes: { kind: 'oxford', color: LEATHER.patent, color2: '#1a1614', sole: 0.014, heel: 0.022, wear: 0.1 }, socks: CLOTH.black, hosiery: 0,
  hat: { kind: 'peakedCap', fabric: fabric(rng, UNIFORM.doorman) }, glasses: null, props: [], uniform: 'doorman', sweat: 1.2,
});
const garmentWorker: Preset = (rng, male, age) => {
  const base = male ? menOutfit(rng, age, true) : womenOutfit(rng, age, true);
  base.outer = rng.chance(male ? 0.25 : 0.55) ? { kind: 'smock', length: male ? 0.45 : 0.35, lapel: 0, open: rng.chance(0.5) ? 1 : 0, sleeve: rng.chance(0.5) ? 0.45 : 1.97, belted: false, fabric: fabric(rng, rng.pick([UNIFORM.smock, UNIFORM.smockBlue]), { dirt: 0.3 }) } : null;
  base.tie = null;
  if (male) { base.top.sleeve = rng.range(1.15, 1.4); base.top.open = 2; }
  base.props = ['handcart'];
  base.hat = male && rng.chance(0.2) ? { kind: 'flatCap', fabric: fabric(rng, CLOTH.charcoal) } : null;
  return base;
};
const vendor: Preset = (rng, male, age) => {
  const base = male ? menOutfit(rng, age, true) : womenOutfit(rng, age, true);
  base.outer = { kind: 'smock', length: 0.4, lapel: 0, open: 0, sleeve: 0.05, belted: false, fabric: fabric(rng, CLOTH.white, { dirt: 0.4 }) };
  base.tie = null; base.props = [];
  base.hat = rng.chance(0.5) ? { kind: 'flatCap', fabric: fabric(rng, CLOTH.white) } : base.hat;
  return base;
};

// --- interior occupants (sim occupancy roles; generic, no insignia) ----------------------------------
// 1974 work dress (docs/WARDROBE_1974.md): hospital whites (nurses in a white dress or pantsuit, white hose and shoes,
// the starched cap still common), doctors' white coats over shirt and tie, orderlies' white tunics; bank tellers and
// clerks in office dress; cinema ushers in a maroon jacket and bow tie; hotel desk clerks in a vest; bellhops in a
// short jacket and pillbox cap; ward patients in a hospital gown. Adults only (the sim never fills a child role).
const officeMan = (rng: Rng, age: number, jacket: string): Outfit => {
  const o = menOutfit(rng, age, true);
  o.top = { ...o.top, kind: 'dressShirt', sleeve: 1.97, collar: 'spread', open: 0, tucked: true, fabric: fabric(rng, rng.pick([CLOTH.white, CLOTH.shirtBlue, CLOTH.offWhite])) };
  o.bottom = plainTrousers(rng, jacket, 0.03); o.dress = false;
  o.outer = { kind: 'suitJacket', length: 0.3, lapel: 0.085, open: 0, sleeve: 1.97, belted: false, fabric: fabric(rng, jacket) };
  o.tie = { ...fabric(rng, rng.pick([CLOTH.tieMaroon, CLOTH.navy, CLOTH.mustard, CLOTH.forest])), width: rng.range(0.1, 0.12) };
  o.shoes = { kind: 'oxford', color: LEATHER.black, color2: '#1a1614', sole: 0.014, heel: 0.022, wear: 0.15 }; o.hat = null; o.props = []; o.uniform = null;
  return o;
};
const officeWoman = (rng: Rng, age: number, skirt: string): Outfit => {
  const o = womenOutfit(rng, age, true, true);
  o.top = { ...o.top, kind: 'blouse', sleeve: rng.chance(0.6) ? 1.97 : 0.95, collar: 'spread', open: 0, tucked: true, fabric: fabric(rng, rng.pick([CLOTH.white, CLOTH.cream, CLOTH.shirtPink, CLOTH.paleBlue])) };
  o.bottom = { ...o.bottom, kind: 'skirt', length: 0.06, flare: 0.04, fabric: fabric(rng, skirt) }; o.dress = false;
  o.outer = rng.chance(0.5) ? { kind: 'cardigan', length: 0.25, lapel: 0, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, rng.pick([CLOTH.camel, CLOTH.navy, CLOTH.oxblood, CLOTH.cream])) } : null;
  o.hosiery = 0.5; o.shoes = { kind: 'pump', color: LEATHER.black, color2: '#1a1614', sole: 0.01, heel: 0.05, wear: 0.15 }; o.hat = null; o.props = []; o.uniform = null;
  return o;
};
/** The work-dress class of an occupancy role (null: street clothes). Crowd templates are planned per class. */
export function occupantClass(role: string): string | null {
  const r = role.replace(/^.*occupant\./, '');
  if (/nurse/.test(r)) return 'nurse';
  if (/doctor|physician|intern|resident_doc/.test(r)) return 'doctor';
  if (/orderly|porter|attendant/.test(r)) return 'orderly';
  if (/desk_clerk|concierge|front_desk/.test(r)) return 'hotel';
  if (/teller|cashier|secretary|clerk|manager|detective|property/.test(r)) return 'office';
  if (/bellhop|bell_captain/.test(r)) return 'bellhop';
  if (/usher/.test(r)) return 'usher';
  if (/guard/.test(r)) return 'guard';
  if (/concession/.test(r)) return 'concession';
  if (/patient_bed/.test(r)) return 'patient';
  if (/^doorman/.test(r)) return 'doorman';
  if (/^waitress/.test(r)) return 'waitress';
  if (/counterman|cook|^barber/.test(r)) return 'counter';
  return null;
}
/** one representative role per class (the crowd's template plan) */
export const OCCUPANT_CLASS_ROLE: Record<string, string> = { nurse: 'staff_nurse', doctor: 'staff_doctor', orderly: 'staff_orderly', hotel: 'staff_desk_clerk', office: 'staff_teller', bellhop: 'staff_bellhop', usher: 'staff_usher', guard: 'staff_guard', concession: 'staff_concession', patient: 'public_patient_bed', doorman: 'doorman', counter: 'counterman', waitress: 'waitress' };
function occupantPreset(role: string): Preset | null {
  const white = (rng: Rng) => fabric(rng, CLOTH.white, { rough: 0.75, fade: 0 });
  const whiteShoes = (heel = 0.025): ShoesDesc => ({ kind: 'oxford', color: '#e8e4dc', color2: '#c8c4bc', sole: 0.016, heel, wear: 0.1 });
  if (/nurse/.test(role)) return (rng, male, age) => {
    const o = male ? menOutfit(rng, age, true) : womenOutfit(rng, age, true, true);
    o.top = { ...o.top, kind: male ? 'workShirt' : 'blouse', sleeve: 0.45, collar: 'spread', collarPoint: 0.07, open: 0, tucked: !male, fabric: white(rng) };
    if (male) { o.bottom = plainTrousers(rng, CLOTH.white, 0.02); o.dress = false; o.hat = null; o.hosiery = 0; }
    else { o.bottom = { ...o.bottom, kind: 'skirt', length: 0.08, flare: 0.03, fabric: o.top.fabric }; o.dress = true; o.hosiery = 0.35; o.hat = { kind: 'nurseCap', fabric: white(rng) }; }
    o.outer = null; o.tie = null; o.shoes = whiteShoes(); o.socks = '#e8e4dc'; o.glasses = rng.chance(0.2) ? o.glasses : null; o.props = []; o.uniform = 'nurse';
    return o;
  };
  if (/doctor|physician|intern|resident_doc/.test(role)) return (rng, male, age) => {
    const o = male ? officeMan(rng, age, rng.pick([CLOTH.suitGrey, CLOTH.charcoal, CLOTH.navy])) : officeWoman(rng, age, rng.pick([CLOTH.suitGrey, CLOTH.navy]));
    // the white coat to the knee, open, over the shirt and tie
    // buttoned, the lapels' V showing the shirt and tie (open, its two panels hung flat with a gap down the chest: board 112)
    o.outer = { kind: 'smock', length: 0.6, lapel: 0.06, open: 0, sleeve: 1.97, belted: false, fabric: white(rng) };
    o.uniform = 'doctor'; return o;
  };
  if (/orderly|porter|attendant/.test(role)) return (rng, male, age) => {
    const o = male ? menOutfit(rng, age, true) : womenOutfit(rng, age, true, true);
    o.top = { ...plainShirt(rng, CLOTH.white, 0.45), kind: 'workShirt' }; o.bottom = plainTrousers(rng, CLOTH.white, 0.015); o.dress = false;
    o.outer = null; o.tie = null; o.hat = null; o.shoes = whiteShoes(0.02); o.socks = '#e8e4dc'; o.hosiery = 0; o.props = []; o.uniform = 'orderly';
    return o;
  };
  if (/desk_clerk|concierge|front_desk/.test(role)) return (rng, male, age) => {
    // hotel desk: white shirt, dark tie, a waistcoat (vest)
    const o = male ? officeMan(rng, age, CLOTH.black) : officeWoman(rng, age, CLOTH.black);
    o.top = { ...o.top, kind: male ? 'dressShirt' : 'blouse', sleeve: 1.97, fabric: white(rng) };
    o.outer = { kind: 'vest', length: 0.12, lapel: 0, open: 0, sleeve: 0, belted: false, fabric: fabric(rng, rng.pick([CLOTH.burgundy, CLOTH.black, CLOTH.forest])) };
    o.tie = { ...fabric(rng, CLOTH.black), width: 0.07 }; o.uniform = 'hotel'; return o;
  };
  if (/teller|cashier|secretary|clerk|manager|detective|property/.test(role)) return (rng, male, age) => (male ? officeMan(rng, age, rng.pick([CLOTH.suitGrey, CLOTH.suitBrown, CLOTH.navy, CLOTH.charcoal])) : officeWoman(rng, age, rng.pick([CLOTH.navy, CLOTH.suitGrey, CLOTH.camel, CLOTH.burgundy])));
  if (/usher|bellhop|bell_captain/.test(role)) return (rng, male, age) => {
    // a short fitted uniform jacket (cinema maroon / hotel red), black trousers, a bow tie; bellhops a pillbox cap
    const bell = /bell/.test(role);
    const o = male ? menOutfit(rng, age, true) : womenOutfit(rng, age, true, true);
    o.top = plainShirt(rng, CLOTH.white, 1.97); o.bottom = plainTrousers(rng, CLOTH.black, 0.02); o.dress = false;
    // bellhop: a short waist-length jacket, a double row of brass buttons, gold piping, the pillbox; usher: a longer
    // jacket with dark satin lapels open over the shirt and a visible bow tie (oversight: the two read alike on board 112)
    o.outer = bell
      ? { kind: 'uniformJacket', length: 0.03, lapel: 0, open: 0, sleeve: 1.97, belted: false, fabric: fabric(rng, '#8a1f24', { rough: 0.7 }), trim: { color: '#d4a94a', buttons: 'double', piping: '#d4a94a' } }
      : { kind: 'uniformJacket', length: 0.36, lapel: 0.075, open: 0, sleeve: 1.97, belted: false, fabric: fabric(rng, '#5e1a26', { rough: 0.7 }), trim: { lapelColor: '#17110f' } };
    o.tie = { ...fabric(rng, CLOTH.black), width: bell ? 0.09 : 0.115, bow: true };
    o.hat = bell ? { kind: 'bellhopCap', fabric: fabric(rng, '#8a1f24') } : null;
    o.shoes = { kind: 'oxford', color: LEATHER.patent, color2: '#1a1614', sole: 0.014, heel: 0.022, wear: 0.1 }; o.socks = CLOTH.black; o.hosiery = 0; o.props = []; o.uniform = bell ? 'bellhop' : 'usher';
    return o;
  };
  // a luncheonette's waitress: a plain short-sleeved work dress to the knee in one pale colour, white shoes, nothing in her hands
  if (/^waitress/.test(role)) return (rng, _male, age) => {
    const o = womenOutfit(rng, age, true, true), cloth = fabric(rng, rng.pick(['#b9c7c0', '#c9a9a4', '#b7bfcc', '#c9bd98', '#dcd8cc']), { fade: 0.1 });
    o.top = { ...o.top, kind: 'blouse', sleeve: 0.45, collar: 'spread', collarPoint: 0.06, open: 0, tucked: true, fabric: cloth }; o.bottom = { ...o.bottom, kind: 'skirt', length: 0.06, flare: 0.04, fabric: cloth }; o.dress = true;
    o.outer = null; o.tie = null; o.hat = null; o.props = []; o.hosiery = 0.35; o.shoes = whiteShoes(0.02); if ((o.glasses?.tint ?? 0) > 0.5) o.glasses = null; o.uniform = 'waitress'; return o;
  };
  // behind a lunch counter, at the grill, at a barber's chair: a white short-sleeved work shirt, worn out, dark trousers, black shoes
  if (/counterman|cook|^barber/.test(role)) return (rng, _male, age) => {
    const o = menOutfit(rng, age, true); o.top = { ...plainShirt(rng, CLOTH.white, 0.45), kind: 'workShirt', tucked: false }; o.bottom = plainTrousers(rng, rng.pick([CLOTH.charcoal, CLOTH.navy, CLOTH.black]), 0.02);
    o.outer = null; o.tie = null; o.hat = null; o.props = []; o.shoes = { kind: 'oxford', color: LEATHER.black, color2: '#1a1614', sole: 0.016, heel: 0.022, wear: 0.4 }; o.socks = CLOTH.black; if ((o.glasses?.tint ?? 0) > 0.5) o.glasses = null; o.uniform = 'counter'; return o;
  };
  if (/guard/.test(role)) return (rng, male, age) => { const o = workUniform(rng, male, age, '#4a4e58', 'guard'); o.hat = { kind: 'peakedCap', fabric: fabric(rng, '#30333a') }; o.tie = { ...fabric(rng, '#30333a'), width: 0.07 }; o.top = { ...o.top, sleeve: 1.97 }; return o; };
  if (/concession|projectionist/.test(role)) return (rng, male, age) => {
    const o = male ? menOutfit(rng, age, true) : womenOutfit(rng, age, true, true);
    if (/concession/.test(role)) { o.top = plainShirt(rng, CLOTH.white, 0.45); o.outer = { kind: 'smock', length: 0.3, lapel: 0, open: 0, sleeve: 0.05, belted: false, fabric: fabric(rng, '#a8302e') }; o.dress = false; o.bottom = plainTrousers(rng, CLOTH.black); }
    else { o.outer = { kind: 'cardigan', length: 0.2, lapel: 0, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, CLOTH.brownTan) }; }
    o.tie = null; o.hat = null; o.props = []; o.uniform = null; return o;
  };
  if (/patient_bed/.test(role)) return (rng, male, age) => {
    // a hospital gown: short sleeves, knee length, pale blue or white cotton, bare legs
    const o = male ? menOutfit(rng, age, true) : womenOutfit(rng, age, true, true);
    const f = fabric(rng, rng.pick(['#b9c8d4', '#d8dcd8']), { pattern: rng.chance(0.5) ? 'check' : 'solid', scale: 0.01, color2: '#9fb0bf', rough: 0.85 });
    o.top = { ...o.top, kind: 'blouse', sleeve: 0.35, collar: 'crew', open: 0, tucked: true, fabric: f };
    // the gown's lower half follows the thighs (a shorts cut to the knee): a skirt hangs in the standing rest pose, so on a
    // patient lying in bed it stood up off the legs as a flat sheet with a jagged edge (board 112)
    o.bottom = { ...o.bottom, kind: 'shorts', length: 0.85, flare: 0.012, rise: 0, fit: 0.012, fabric: f, belt: null }; o.dress = false;
    o.outer = null; o.tie = null; o.hat = null; o.glasses = null; o.hosiery = 0; o.socks = null; o.props = []; o.uniform = 'patient';
    o.shoes = { kind: 'slipOn', color: '#d8d4cc', color2: '#c8c4bc', sole: 0.008, heel: 0.01, wear: 0.2 };
    return o;
  };
  return null; // public roles (customers, audience, relatives, waiting patients) and residents: street clothes
}

// --- street vendors -------------------------------------------------------------------------------
// One preset per sim archetype, from its wardrobe note. Adults only (the sim never spawns minors as
// vendors; generateAppearance's MIN_ADULT_AGE clamp applies regardless). Aprons are the sleeveless
// smock (front and back); a front-only tied apron is not built yet.
const apron = (rng: Rng, color: string, length: number, dirt = 0.35): OuterDesc => ({ kind: 'smock', length, lapel: 0, open: 0, sleeve: 0.05, belted: false, fabric: fabric(rng, color, { dirt, rough: 0.85 }) });
const vendorBase = (rng: Rng, male: boolean, age: number, kind: string): Outfit => {
  const o = male ? menOutfit(rng, age, true) : womenOutfit(rng, age, true);
  o.tie = null; o.props = []; o.outer = null; o.uniform = `vendor:${kind}`;
  if (o.glasses && o.glasses.tint > 0.5) o.glasses = null; // no sunglasses at the stall
  return o;
};
const rolled = (o: Outfit, rng: Rng) => { if (o.top.sleeve > 1.3) o.top.sleeve = rng.range(1.12, 1.3); };
const VENDOR_PRESETS: Record<string, Preset> = {
  cart_vendor: (rng, male, age) => { // white apron over shirtsleeves, paper cap, money belt
    const o = vendorBase(rng, male, age, 'cart_vendor'); rolled(o, rng);
    o.top.fabric = fabric(rng, rng.pick([CLOTH.white, CLOTH.paleBlue, CLOTH.chambray]), { fade: 0.2 });
    o.outer = apron(rng, CLOTH.white, 0.42, 0.45);
    o.hat = { kind: 'peakedCap', fabric: fabric(rng, CLOTH.white, { rough: 0.9 }) };
    return o;
  },
  grocer: (rng, male, age) => { // long grocer's apron, rolled sleeves
    const o = vendorBase(rng, male, age, 'grocer'); rolled(o, rng);
    o.outer = apron(rng, '#f2efe6', 0.58, 0.3);
    return o;
  },
  flower_seller: (rng, male, age) => { // cardigan (the work apron would be a second outer layer)
    const o = vendorBase(rng, male, age, 'flower_seller');
    o.outer = { kind: 'cardigan', length: 0.14, lapel: 0, open: 1, sleeve: 1.6, belted: false, fabric: fabric(rng, rng.pick(['#5b4a3a', CLOTH.greyMarl, CLOTH.olive]), { pattern: 'rib', scale: 0.005, dirt: 0.25 }) };
    return o;
  },
  news_vendor: (rng, male, age) => { // flat cap, cardigan, a cigarette
    const o = vendorBase(rng, male, age, 'news_vendor');
    o.outer = { kind: 'cardigan', length: 0.12, lapel: 0, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, rng.pick([CLOTH.charcoal, '#7a6a4a', CLOTH.greyMarl]), { pattern: 'rib', scale: 0.005, dirt: 0.3 }) };
    o.hat = { kind: rng.chance(0.6) ? 'flatCap' : 'newsboy', fabric: fabric(rng, rng.pick([CLOTH.charcoal, '#5a5048'])) };
    if (rng.chance(0.5)) o.props = ['cigarette'];
    return o;
  },
  shoeshine: (rng, male, age) => { // shirtsleeves, waistcoat
    const o = vendorBase(rng, male, age, 'shoeshine'); rolled(o, rng);
    o.outer = { kind: 'vest', length: 0.05, lapel: 0, open: 0, sleeve: 0, belted: false, fabric: fabric(rng, rng.pick(['#2e2e2e', '#4a3a2a']), { dirt: 0.4 }) };
    if (o.dress) o.bottom.fabric.color = '#2e2e2e';
    return o;
  },
  peddler: (rng, male, age) => { // long raincoat (watches inside), sometimes a hat
    const o = vendorBase(rng, male, age, 'peddler');
    o.outer = { kind: 'raincoat', length: rng.range(0.55, 0.68), lapel: 0.1, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, rng.pick(['#4a4a4a', CLOTH.trench, '#5a5040']), { dirt: 0.35 }) };
    if (rng.chance(0.5)) o.hat = { kind: 'fedora', fabric: fabric(rng, CLOTH.charcoal) };
    return o;
  },
  monte_dealer: (rng, male, age) => { // leisure suit, open collar
    const o = vendorBase(rng, male, age, 'monte_dealer');
    o.outer = { kind: 'leisureJacket', length: 0.26, lapel: 0.11, open: 1, sleeve: 1.97, belted: false, fabric: fabric(rng, rng.pick(['#5a2a2a', '#6a5a3a', '#3a4a5a']), { sheen: 0.2 }) };
    o.top.open = 2;
    return o;
  },
  monte_lookout: (rng, male, age) => { // windbreaker, hands in pockets (idle: pockets)
    const o = vendorBase(rng, male, age, 'monte_lookout');
    o.outer = { kind: 'windbreaker', length: 0.1, lapel: 0, open: rng.chance(0.5) ? 1 : 0, sleeve: 1.97, belted: false, fabric: fabric(rng, rng.pick(['#2a2a2a', CLOTH.navy, '#4a4a3a'])) };
    return o;
  },
  // monte_shill: "ordinary office clothes, too eager" — the default generator is right for that
};
