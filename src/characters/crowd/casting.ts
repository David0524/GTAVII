/**
 * Who plays whom. The crowd has a limited number of baked people; everybody the sim puts in a street or a room is drawn as one of them. This
 * file alone decides who may stand in for whom, and who is taken so that nobody meets their double:
 *   - someone with a job's clothes (a policeman, a hot dog man) is only ever that job;
 *   - people at work in a room fit the work: who does it, and in what clothes;
 *   - the nearest copy of a person is as far away as the pool allows.
 * No three.js here: tools/crowd/castcheck.ts runs it over real rooms and streets.
 */
import { generateOutfit } from '../wardrobe/outfit';
import { generateAppearance } from '../body/appearance';
import { apart, linOf } from '../wardrobe/dye';

export interface Look { seed: number; archetype: string; sex: number; age: number; job?: string; headId?: string | null }
interface Wear { suit: boolean; hat: boolean; skirt: boolean; carried: boolean; sunglasses: boolean; /** a suit, an odd jacket */ jacket: 'suit' | 'sport' | null; jeans: boolean; /** under average weight */ slim: boolean }
const worn = new Map<number, Wear>();
export function wearOf(p: Look): Wear {
  let w = worn.get(p.seed); if (w) return w;
  const o = generateOutfit(p.seed ^ 0x5bd1e995, { sex: p.sex, age: p.age, archetype: p.archetype }) as { outer?: { kind: string; fabric: { color: string } } | null; tie?: unknown; hat?: unknown; bottom: { kind: string; fabric: { color: string } }; props: string[]; glasses?: { tint: number } | null };
  w = { suit: !!o.tie || /suitJacket|sportCoat|leisureJacket|trench|overcoat|raincoat/.test(o.outer?.kind ?? ''), hat: !!o.hat, skirt: o.bottom.kind === 'skirt', carried: o.props.length > 0, sunglasses: (o.glasses?.tint ?? 0) > 0.5, jeans: o.bottom.kind === 'jeans', slim: slim(p.seed),
    jacket: !/suitJacket|sportCoat|leisureJacket/.test(o.outer?.kind ?? '') ? null : /suitJacket/.test(o.outer!.kind) && apart(linOf(o.outer!.fabric.color), linOf(o.bottom.fabric.color)) < 8 ? 'suit' : 'sport' };
  worn.set(p.seed, w); return w;
}

const slim = (seed: number) => ((generateAppearance(seed).body.macro as { weight?: number }).weight ?? 0.5) < 0.36;

/** Midtown's office blocks (world metres): Madison to Lexington Avenue from 36th to 45th Street with Grand Central, Fifth to Madison from 40th up, and
 *  the insurance towers on Madison Square */
const OFFICES: [number, number, number, number][] = [[100, 460, -1810, -1060], [-40, 100, -1810, -1380], [110, 230, -215, -15]];
/** the working day there: who walks by is an office worker (counted from film: docs/research/people/STREET_CLOTHES_1974.md) */
export const officeTime = (x: number, z: number, hour: number) => hour >= 7.5 && hour < 19 && OFFICES.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
/** Of `ids`, those one passer-by of an office block may be: of ten six are men; half of those in suits, a tenth in an odd jacket, jeans rare; two in three women
 *  in a dress or a skirt; hardly anyone slim. Fewer than `enough` who fit: the next wish is dropped */
export function castOffice(ids: readonly number[], variant: number, all: readonly (Look | null)[], enough = 7): number[] {
  const man = u(variant ^ 0x0ff1ce) < 0.62, k = u(variant ^ 0x51de), sex = ids.filter((i) => all[i] && (all[i]!.sex >= 0.5) === man), w = (i: number) => wearOf(all[i]!);
  const dress = man ? (k < 0.52 ? (i: number) => w(i).jacket === 'suit' : k < 0.63 ? (i: number) => w(i).jacket === 'sport' : k < 0.94 ? (i: number) => !w(i).jacket && !w(i).jeans : () => true) : k < 0.66 ? (i: number) => w(i).skirt : k < 0.92 ? (i: number) => !w(i).skirt && !w(i).jeans : () => true;
  for (const ok of [(i: number) => dress(i) && !w(i).slim, dress]) { const l = sex.filter(ok); if (l.length >= enough) return l; } return sex.length >= enough ? sex : [...ids];
}

/** who does this work: the share of women, the ages, and what they would not wear at it */
interface Part { women: number; age: [number, number]; no?: (keyof Wear)[] }
const ANYONE: Part = { women: 0.5, age: [25, 90] };
const PARTS: [RegExp, Part][] = [
  // the sewing floor: mostly women of 30 to 60, dressed for work in July (oversight)
  [/garment|seamstress|operator|sewing|finisher|sample_hand/, { women: 0.8, age: [25, 64], no: ['suit', 'hat', 'sunglasses'] }],
  [/cutter|presser|rack_man|receiving|shipping|mechanic|trainer|boxer|dispatcher|starter|loader/, { women: 0, age: [25, 64], no: ['suit', 'sunglasses'] }],
  [/bettor|pool_player|detainee|sleeper|mutuel/, { women: 0.12, age: [25, 80] }],
  [/salesman|shopkeeper|tailor|info|ticket|token/, { women: 0.3, age: [28, 70], no: ['hat', 'sunglasses'] }],
  // behind the counter, the bar, the chair or the bench they work in shirtsleeves (25 Dec: a counterman served in a plaid suit and sunglasses; he, cooks, barbers and doormen have work clothes now: outfit.ts occupantClass)
  [/bartender(?!_)|cigar_stand/, { women: 0, age: [28, 68], no: ['suit', 'hat', 'sunglasses', 'carried'] }],
  [/cobbler|pigeon_keeper/, { women: 0, age: [35, 75], no: ['suit', 'hat', 'sunglasses', 'carried'] }],
  [/beautician/, { women: 1, age: [28, 62], no: ['suit', 'hat', 'sunglasses', 'carried'] }],
  [/waitress/, { women: 1, age: [25, 62], no: ['suit', 'hat', 'sunglasses', 'carried'] }],
  [/parishioner|resident|guest_lounge/, { women: 0.55, age: [28, 90], no: ['sunglasses'] }],
  [/patient|relative|audience|moviegoer|customer_chair/, { women: 0.5, age: [25, 90], no: ['sunglasses'] }],
];
export const roomRole = (archetype: string) => (archetype.includes('occupant.') ? archetype.slice(archetype.indexOf('occupant.') + 9) : null);
export const partOf = (role: string): Part => PARTS.find(([re]) => re.test(role))?.[1] ?? ANYONE;
const u = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0; h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** the pool people (their places in `all`) somebody in a room may be played by. Never someone in a job's clothes. Where a small pool has
 *  fewer than `enough` who fit, the clothes matter less, then the age; the sex the work asks for stays */
export function castRoom(role: string, variant: number, all: readonly (Look | null)[], enough = 8): number[] {
  const part = partOf(role), woman = u(variant) < part.women, own = (p: Look | null): p is Look => !!p && !p.job && (p.sex < 0.5) === woman;
  const age = (p: Look) => p.age >= part.age[0] && p.age <= part.age[1], tidy = (p: Look) => { const w = wearOf(p); return !(part.no ?? []).some((k) => w[k]); };
  for (const ok of [(p: Look) => age(p) && tidy(p), age, () => true]) { const l = all.map((p, i) => (own(p) && ok(p) ? i : -1)).filter((i) => i >= 0); if (l.length >= enough) return l; }
  return all.map((p, i) => (own(p) ? i : -1)).filter((i) => i >= 0);
}

/** two copies of one person are kept this far apart when the pool allows, two people with one scanned face this far (m) */
export const WIDE_R = 26, COPY_R = 60, FACE_R = 25, /** whoever is out of view and this near a copy of themselves becomes someone else */ TWIN_R = 45;
/** the same side of the same street counts as nearer than it is: walking down a block one passes everybody on it (oversight). The grid runs
 *  along x and z; a sidewalk is about 5 m wide, a block up to 270 m long */
const LINE_W = 5, LINE_K = 0.4;
export const sameSide = (dx: number, dz: number) => Math.min(Math.abs(dx), Math.abs(dz)) < LINE_W && Math.max(Math.abs(dx), Math.abs(dz)) < 150;
export interface Placed { x: number; y: number; z: number; want: number; /** how they walk (m/s) */ vx?: number; vz?: number }
/** two copies of one person: near each other now, or about to walk into each other */
export function twinsSoon(dx: number, dz: number, wx: number, wz: number): boolean {
  const d = Math.hypot(dx, dz); if (d < TWIN_R) return true; if (d > 95) return false;
  const w = wx * wx + wz * wz, t = w > 0.04 ? Math.min(30, Math.max(0, -(dx * wx + dz * wz) / w)) : 0; return Math.hypot(dx + wx * t, dz + wz * t) < 12;
}
/** Which of `n` colours of clothes a copy wears: from place `k0` on the first no other copy near wears, else the one worn furthest away.
 *  `copies`: the others drawn as the same person, their colour and how far they are */
export function otherClothes(n: number, k0: number, copies: Iterable<{ c: number; d: number }>): number {
  const near = new Array<number>(n).fill(Infinity); for (const o of copies) if (o.c < n) near[o.c] = Math.min(near[o.c], o.d);
  let best = k0 % n; for (let k = 1; k < n; k++) { const c = (k0 + k) % n; if (near[c] > near[best]) best = c; } return best;
}
/** Of `ids`, from place `k0` on, the first with no copy within COPY_R of (x, y, z), else the one whose nearest copy is furthest away. Another
 *  storey does not count. The same scanned face within FACE_R counts as a copy nearer than it is.
 *  How far: how near the two come in the next 24 seconds as they walk now (copies 50 m apart met face to face) */
export function farthest(ids: readonly number[], k0: number, x: number, y: number, z: number, placed: Iterable<Placed>, face: (i: number) => string | null | undefined, vx = 0, vz = 0, /** when everyone in `ids` has a copy within WIDE_R: these too */ wide?: readonly number[]): number {
  const near = new Map<number, number>(), faces = new Map<string, number>();
  for (const p of placed) {
    if (Math.abs(p.y - y) > 2.6) continue; const dx = p.x - x, dz = p.z - z; const line = sameSide(dx, dz); if (!line && (Math.abs(dx) > COPY_R + 40 || Math.abs(dz) > COPY_R + 40)) continue;
    const wx = (p.vx ?? 0) - vx, wz = (p.vz ?? 0) - vz, w = wx * wx + wz * wz, t = w > 0.04 ? Math.min(24, Math.max(0, -(dx * wx + dz * wz) / w)) : 0, e = Math.hypot(dx + wx * t, dz + wz * t), d = line ? Math.min(e, Math.hypot(dx, dz) * LINE_K) : e; if (d > COPY_R) continue;
    if (d < (near.get(p.want) ?? Infinity)) near.set(p.want, d); const h = face(p.want); if (h && d < (faces.get(h) ?? Infinity)) faces.set(h, d);
  }
  let best = ids[k0 % ids.length], bd = -1;
  for (const l of wide ? [ids, wide] : [ids]) { if (bd > WIDE_R) break; for (let k = 0; k < l.length; k++) { const i = l[(k0 + k) % l.length], h = face(i), f = h ? faces.get(h) ?? Infinity : Infinity, d = Math.min(near.get(i) ?? Infinity, f < FACE_R ? (f * COPY_R) / FACE_R : Infinity); if (d > COPY_R) return i; if (d > bd) { bd = d; best = i; } } }
  return best;
}
