/**
 * Hats, glasses and hand-held props: procedural meshes bound rigidly to a joint (head or hand),
 * merged into the main draw. Generic shapes only: no brands, logos or real insignia.
 */
import type { Appearance } from '../body/appearance';
import type { HatDesc } from '../wardrobe/outfit';
import { JOINT_INDEX as JI } from '../rig';
import { PART } from './fields';
import type { FaceFrame } from './face';
import { nightstick } from './beltGear';
import { waistApron } from './waistApron';
import { fabricMat, lin, torsoRadius, torsoSkin, type GarmentCtx } from './garments';
import { KIND, MeshBuilder, type MatData } from './MeshBuilder';

export interface AccCtx extends GarmentCtx { face: FaceFrame; app: Appearance; /** a substituted head's face (Rocketbox/ICT): glasses sit on it */ subHead?: { browZ: number; hx: number; hz: number; cz: number; eyeL?: [number, number, number]; eyeR?: [number, number, number] } }

type V3 = [number, number, number];

/** Surface of revolution around a vertical axis: profile [radiusScale, y] (radius scales x/z half-extents). */
function lathe(mb: MeshBuilder, c: V3, rx: number, rz: number, profile: [number, number][], seg: number, m: MatData, joint: number, shape?: (a: number, r: number, y: number) => [number, number, number]) {
  const base = mb.count, i0 = mb.indexCount;
  const sj = [joint, 0, 0, 0], sw = [1, 0, 0, 0];
  for (const [r, y] of profile) for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    let px = Math.sin(a) * rx * r, pz = Math.cos(a) * rz * r, py = y;
    if (shape) { const d = shape(a, r, y); px += d[0]; py += d[1]; pz += d[2]; }
    mb.vertex([c[0] + px, c[1] + py, c[2] + pz], null, sj, sw, m, [i / seg, y]);
  }
  const w = seg + 1;
  for (let p = 0; p + 1 < profile.length; p++) for (let i = 0; i < seg; i++) {
    const a = base + p * w + i, b = a + 1, d = a + w, e = d + 1;
    mb.tri(a, d, b); mb.tri(b, d, e);
  }
  mb.computeNormals(base, mb.count, i0);
}

/** Front visor: a crescent from the hat band forward, drooping by `droop` at the tip. Double-sided. */
function visor(mb: MeshBuilder, c: V3, rx: number, rz: number, len: number, y0: number, droop: number, m: MatData, joint: number) {
  const sj = [joint, 0, 0, 0], sw = [1, 0, 0, 0];
  const seg = 12;
  for (const side of [1, -1]) {
    const base = mb.count, i0 = mb.indexCount;
    for (let i = 0; i <= seg; i++) {
      const a = -1.1 + (i / seg) * 2.2;
      const inner: V3 = [c[0] + Math.sin(a) * rx, c[1] + y0, c[2] + Math.cos(a) * rz];
      const ext = len * Math.cos(a * 1.25);
      const outer: V3 = [c[0] + Math.sin(a) * (rx + ext * 0.6), c[1] + y0 + droop * Math.max(0, Math.cos(a)) + side * 0.0015, c[2] + Math.cos(a) * (rz + ext)];
      mb.vertex(inner, null, sj, sw, m); mb.vertex(outer, null, sj, sw, m);
    }
    for (let i = 0; i < seg; i++) { const a = base + i * 2; if (side > 0) { mb.tri(a, a + 2, a + 1); mb.tri(a + 1, a + 2, a + 3); } else { mb.tri(a, a + 1, a + 2); mb.tri(a + 1, a + 3, a + 2); } }
    mb.computeNormals(base, mb.count, i0);
  }
}

function headExtents(ctx: AccCtx, atY: number): { hx: number; hz: number; cz: number } {
  const P = ctx.shape.pos, F = ctx.F;
  let hx = 0, zmin = 1e9, zmax = -1e9;
  for (let k = 0; k < F.n; k++) {
    if (F.part[k] !== PART.head) continue;
    if (Math.abs(P[k * 3 + 1] - atY) > 0.012) continue;
    hx = Math.max(hx, Math.abs(P[k * 3] - ctx.face.headCenter[0])); zmin = Math.min(zmin, P[k * 3 + 2]); zmax = Math.max(zmax, P[k * 3 + 2]);
  }
  if (!hx) return { hx: 0.075, hz: 0.095, cz: ctx.face.headCenter[2] };
  return { hx, hz: (zmax - zmin) / 2, cz: (zmax + zmin) / 2 };
}

export function buildAccessories(ctx: AccCtx, mb: MeshBuilder) {
  const { outfit, lod } = ctx;
  if (outfit.hat) hat(ctx, mb, outfit.hat);
  if (outfit.glasses && lod <= 2) glasses(ctx, mb);
  // (which vertices each prop took: what is held can be dropped, Character.dropCarried)
  const held: CarriedRange[] = [];
  if (lod <= 2) for (const p of outfit.props) { const v0 = mb.count; prop(ctx, mb, p); if (HELD.test(p) && mb.count > v0) held.push({ id: p, v0, v1: mb.count }); }
  return held;
}

function hat(ctx: AccCtx, mb: MeshBuilder, h: HatDesc) {
  const ff = ctx.face;
  const s = ff.eyeDist / 0.064;
  const volume = ctx.app.hair.style === 'afro' ? 0.05 : ctx.app.hair.style === 'setCurls' || ctx.app.hair.style === 'pompadour' ? 0.015 : 0.006;
  const bandY = ff.browY + 0.028 * s;
  const e = headExtents(ctx, bandY);
  const rx = e.hx + volume + 0.006, rz = e.hz + volume + 0.006;
  const c: V3 = [ff.headCenter[0], bandY, e.cz - 0.004];
  const m = fabricMat(h.fabric);
  const band = fabricMat({ ...h.fabric, color: '#2a2420', color2: '#2a2420', pattern: 'solid' });
  const J = JI.Head;
  const seg = ctx.lod === 0 ? 28 : ctx.lod === 1 ? 18 : 10;
  const tilt = (a: number, _r: number, y: number): V3 => [0, -Math.cos(a) * 0.012 * (y < 0.02 ? 1 : 0.5), 0];
  // crowns are sized for an average skull: on a tall head (Delroy's, 17 cm from the head joint to the crown) the
  // skull came through the top of a cap. Stretch a crown profile so its top clears our skull top by 12 mm.
  let skullTop = -Infinity; for (let k = 0; k < ctx.F.n; k++) if (ctx.F.part[k] === PART.head) skullTop = Math.max(skullTop, ctx.shape.pos[k * 3 + 1]);
  const fit = (prof: [number, number][]): [number, number][] => {
    const top = Math.max(...prof.map((q) => q[1]));
    const k = Number.isFinite(skullTop) ? Math.max(1, (skullTop + 0.012 + volume * 0.5 - c[1]) / top) : 1;
    return prof.map(([r, y]) => [r, y > 0 ? y * k : y]);
  };
  switch (h.kind) {
    case 'fedora': case 'straw': {
      const brim = h.kind === 'straw' ? 0.045 : 0.055;
      // brim (snap-brim: down at the front, up at the back)
      lathe(mb, c, rx, rz, [[1 + (brim / rx), -0.004], [1.0, 0.0], [1.0, 0.004], [1 + (brim / rx), 0.002]], seg, m, J, (a, r) => [0, tilt(a, r, 0)[1] + (r > 1.05 ? 1 : 0) * (Math.cos(a) > 0 ? -0.004 : 0.004) * Math.abs(Math.cos(a)), 0]); // (it tilts with the band: level, the band's back stood 12 mm off it)
      lathe(mb, c, rx, rz, [[1.006, -0.002], [1.006, 0.0], [1.006, 0.03], [0.99, 0.0305]], seg, band, J, (a, r, y) => tilt(a, r, Math.min(y, 0.019)));
      // (the crown starts under the band's upper edge and tilts with it: stretched for a tall head it left a ring of skin between them: hair on Stavros)
      lathe(mb, c, rx, rz, [[0.995, 0.024], ...fit([[1.0, 0.03], [0.97, 0.08], [0.85, 0.11], [0.45, 0.105], [0.0, 0.09]])], seg, m, J, (a, r, y) => [0, (y > 0.09 ? -Math.max(0, Math.cos(a)) * 0.012 - (r < 0.6 ? 0.012 : 0) : 0) + (y < 0.045 ? tilt(a, r, 0)[1] : y < 0.09 ? tilt(a, r, 0)[1] * 0.5 : 0), 0]);
      break;
    }
    case 'flatCap': case 'newsboy': {
      const puff = h.kind === 'newsboy' ? 1.12 : 1.02;
      lathe(mb, c, rx, rz, fit([[1.0, -0.005], [1.02 * puff, 0.025], [0.95 * puff, 0.05], [0.5, 0.065], [0, 0.066]]), seg, m, J, (a, _r, y) => [0, 0, y > 0.02 ? Math.max(0, Math.cos(a)) * 0.03 : 0]);
      // bill
      visor(mb, c, rx, rz, 0.055, -0.002, -0.012, m, J);
      break;
    }
    // a woman's small felt hat (1960s-70s pillbox): a short round crown perched on top of the set hair, not head-sized
    // a starched nurse's cap (1970s): a small white folded cap set back on the crown, its brim flared and turned up
    case 'nurseCap':
      lathe(mb, [c[0], c[1] + 0.05, c[2] - 0.035], rx * 0.5, rz * 0.42, [[1.0, -0.004], [1.12, 0.012], [1.22, 0.026], [1.18, 0.03], [0.6, 0.032], [0, 0.033]], seg, m, J);
      break;
    case 'paperCap': {
      // a counterman's paper cap: a tall band all round, creased to a point before and behind, the crown folded down flat inside it
      const paper = fabricMat({ ...h.fabric, pattern: 'solid', rough: 0.95, sheen: 0 }), pt = (a: number): number => Math.pow(Math.abs(Math.cos(a)), 5), t2 = 0.0016 / rx;
      const crease = (a: number, _r: number, y: number): V3 => { const k = pt(a), f = Math.sign(Math.cos(a)); return [0, y > 0.03 ? 0.010 * k : 0, f * 0.010 * k]; }, pc: V3 = [c[0], c[1] - 0.014, c[2]];
      lathe(mb, pc, rx * 0.985, rz * 0.985, fit([[0.99 - t2, 0.0], [1.0, 0.0], [1.0, 0.004], [0.985, 0.062], [0.985 - t2, 0.062], [0.95, 0.05], [0.5, 0.053], [0, 0.054]]), seg * 2, paper, J, crease);
      lathe(mb, pc, rx * 0.985, rz * 0.985, [[1.012, 0.001], [1.016, 0.002], [1.012, 0.036], [1.004, 0.0365]], seg * 2, paper, J, crease); // (the turned-up fold)
      break;
    }
    case 'pillbox':
      // a small felt pillbox worn toward the back of the crown: ~3.5 cm tall (it read as a tall drum)
      // felt is blocked round: a soft shoulder and a slightly domed top (the flat drum with a hard rim read as a black box
      // on Albertine's head, board 110d)
      // (oversight on board 113: felt breakup, a slight taper, a thin band) blocked felt: a fine mottled nap (tweed at 4 mm
      // in two close tones), matte with a soft sheen; the crown tapers ~5% to the top; a 6 mm grosgrain band round its base
      {
        // set 8 mm into the hair (it perched on it as a black brick at 3/4: oversight on board 116)
        const pc: V3 = [c[0], c[1] + 0.028, c[2] - 0.028], prx = rx * 0.56, prz = rz * 0.58;
        const mix2 = (a: string, k: number) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(a.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
        const felt = fabricMat({ ...h.fabric, pattern: 'tweed', scale: 0.004, color2: mix2(h.fabric.color, 0.86), rough: 0.92, sheen: 0.12 });
        const gros = fabricMat({ ...h.fabric, pattern: 'rib', scale: 0.0012, color: mix2(h.fabric.color, 0.62), color2: mix2(h.fabric.color, 0.52), rough: 0.55, sheen: 0.45 });
        // tipped back onto the crown: the back edge sits ~1.2 cm lower (level, a gap showed under it at the back in 3/4)
        const tipBack = (a: number): V3 => [0, -0.012 * Math.max(0, -Math.cos(a)), 0];
        lathe(mb, pc, prx, prz, [[1.0, -0.006], [1.02, 0.004], [1.0, 0.013], [0.965, 0.02], [0.91, 0.026], [0.82, 0.031], [0.68, 0.035], [0.5, 0.0375], [0.25, 0.0388], [0, 0.0392]], seg, felt, J, tipBack); // a soft crown bevel: the top rolls over ~12 mm instead of a hard shoulder
        lathe(mb, pc, prx, prz, [[1.034, -0.0035], [1.036, 0.0025], [1.03, 0.0035]], seg, gros, J, tipBack);
      }
      break;
    case 'bellhopCap': {
      // a bellhop's cap: a small round box cap (~5.5 cm) set square on top of the head, tipped a little to one side, a
      // gold band round its base. On the skull top plus the hair's volume: placed like the woman's pillbox (above the
      // brow, toward the back) it sank into a pool head's taller curls and never showed (board 112)
      const top = Number.isFinite(skullTop) ? skullTop + volume + 0.004 : c[1] + 0.08;
      const cc: V3 = [c[0] + 0.012 * s, top - 0.012, e.cz + 0.004];
      const gold = fabricMat({ ...h.fabric, color: '#c9a23a', color2: '#c9a23a', pattern: 'solid', rough: 0.35, sheen: 0.5 });
      lathe(mb, cc, rx * 0.5, rz * 0.56, [[1.0, -0.004], [1.0, 0.044], [0.97, 0.052], [0.85, 0.056], [0, 0.058]], seg, m, J);
      lathe(mb, cc, rx * 0.5, rz * 0.56, [[1.012, 0.0], [1.012, 0.011]], seg, gold, J);
      break;
    }
    case 'knit': case 'beret': {
      if (h.kind === 'beret') lathe(mb, [c[0] + 0.01, c[1] + 0.01, c[2]], rx * 1.15, rz * 1.15, [[0.92, -0.01], [1.05, 0.03], [0.6, 0.06], [0, 0.065]], seg, m, J);
      else {
        // a watch cap: ribbed wool close on the skull, a turned-up cuff 5 cm deep round the brow, the crown drawn together in tucks at
        // the top (it was one smooth bucket standing off the head: oversight on Walter). ?oldknit
        if (typeof location !== 'undefined' && location.search.includes('oldknit')) { lathe(mb, c, rx, rz, fit([[1.01, -0.015], [1.03, 0.03], [0.95, 0.07], [0.6, 0.11], [0, 0.12]]), seg, m, J); break; }
        const near = ctx.lod === 0, ribs = near ? 40 : 0, sg = near ? 80 : seg, wool = fabricMat({ ...h.fabric, pattern: 'rib', scale: 0.0045, rough: 0.92, sheen: 0.12 });
        const rib = (amp: number) => (a: number, _r: number, y: number): V3 => { const k = near ? amp * Math.cos(a * ribs) : 0, tuck = near ? Math.max(0, (y - 0.085) / 0.035) * 0.004 * Math.cos(a * 8) : 0; return [Math.sin(a) * k, tuck, Math.cos(a) * k]; };
        lathe(mb, c, rx, rz, fit([[0.99, -0.004], [1.0, 0.03], [0.985, 0.055], [0.93, 0.078], [0.82, 0.097], [0.64, 0.111], [0.4, 0.119], [0.16, 0.122], [0, 0.1215]]), sg, wool, J, rib(0.0007));
        // the cuff: down the outside, round its lower fold, up inside; its top edge rolls in onto the crown
        const w = 0.0055 / rx;
        lathe(mb, c, rx, rz, [[0.985, 0.002], [0.99, -0.012], [1 + w * 0.7, -0.016], [1 + w * 1.25, -0.008], [1 + w * 1.3, 0.012], [1 + w * 1.2, 0.028], [1 + w * 0.6, 0.0345], [0.99, 0.034]], sg, wool, J, rib(0.0011));
      }
      break;
    }
    case 'sunHat':
      lathe(mb, c, rx, rz, [[1 + 0.095 / rx, -0.02], [1.0, 0.0], [1.0, 0.004], [1 + 0.095 / rx, -0.016]], seg, m, J);
      lathe(mb, c, rx, rz, fit([[1.0, 0.0], [0.95, 0.07], [0.5, 0.09], [0, 0.092]]), seg, m, J);
      break;
    case 'headscarf':
      lathe(mb, [c[0], c[1] - 0.03, c[2] - 0.005], rx + 0.01, rz + 0.01, [[1.02, -0.02], [1.04, 0.03], [0.95, 0.08], [0.6, 0.12], [0, 0.13]], seg, m, J, (a, _r, y) => [0, Math.cos(a) > 0.6 && y < 0.04 ? 0.04 * (Math.cos(a) - 0.6) : 0, 0]);
      break;
    case 'policeCap': case 'peakedCap': {
      // 1970s peaked (bell-crown) cap, after oversight on board 125 ("pure black, a mushroom"): a lower crown that flares
      // only ~10% over the band with a flat top (it flared 20% to a 9 cm dome), a navy wool crown with a little sheen
      // and a fine twill, a black ribbed mohair band, a patent-leather visor and chin strap with a specular highlight,
      // and a nickel cap shield above the strap. ?oldcap keeps the old one
      if (typeof location !== 'undefined' && location.search.includes('oldcap')) {
        lathe(mb, c, rx, rz, [[1.0, -0.003], [1.0, 0.04]], seg, band, J, tilt);
        lathe(mb, c, rx, rz, [[1.0, 0.04], [1.18, 0.075], [1.2, 0.082], [0.6, 0.09], [0, 0.09]], seg, m, J);
        visor(mb, c, rx, rz, 0.055, -0.003, -0.02, fabricMat({ ...h.fabric, color: '#101010', color2: '#101010', rough: 0.25, sheen: 0.5 }, KIND.leather), J);
        lathe(mb, [c[0], c[1] + 0.045, c[2] + rz * 1.02], 0.012, 0.004, [[1, -0.012], [1, 0.012]], 8, { cA: lin('#a8946a'), cB: lin('#a8946a'), m0: [0, 0, 0.3, 0.8], m1: [KIND.metal, 0, 0, 0] }, J);
        break;
      }
      const lift = (hex: string, k: number) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
      const wool = fabricMat({ ...h.fabric, color: lift(h.fabric.color, 1.18), color2: lift(h.fabric.color, 1.0), pattern: 'tweed', scale: 0.0025, rough: 0.78, sheen: 0.22 });
      const mohair = fabricMat({ ...h.fabric, color: '#141519', color2: '#0c0d10', pattern: 'rib', scale: 0.0018, rough: 0.5, sheen: 0.4 });
      const patent: MatData = { cA: lin('#0b0b0d'), cB: lin('#0b0b0d'), m0: [0, 0, 0.1, 0.2], m1: [KIND.leather, 0, 0, 0] };
      const nickel: MatData = { cA: lin('#c9c9c2'), cB: lin('#c9c9c2'), m0: [0, 0, 0.3, 0.6], m1: [KIND.leather, 0, 0, 0] };
      const BAND = 0.044;
      // worn low: the band just above the brows and the visor over the eyes (2.8 cm up it sat high, and the crown had to
      // stretch to clear the skull: a tall drum)
      const cc: V3 = [c[0], c[1] - 0.004 * s, c[2]]; // (1.4 cm lower hid the eyes of a low-browed face under the visor at eye level)
      lathe(mb, cc, rx, rz, [[1.0, -0.003], [1.0, BAND]], seg, mohair, J, tilt);
      // the crown: out ~10% over 3 cm, a soft welt, then a flat top (stretched to clear a tall skull by 12 mm)
      // (stretched above the band only, to clear a tall skull by 12 mm; and tipped with the band: the band's top edge sits
      // 6 mm lower at the front, and the untipped crown left a gap there that showed its lit inside as a copper arc)
      // a bell crown: flares into a wide, shallow top disc (not a dome), its front lifted a little over the visor
      const prof: [number, number][] = [[1.0, 0], [1.1, 0.007], [1.18, 0.014], [1.23, 0.02], [1.22, 0.025], [1.06, 0.029], [0.5, 0.032], [0, 0.033]];
      const kTop = Number.isFinite(skullTop) ? Math.max(1, (skullTop + 0.012 + volume * 0.5 - cc[1] - BAND) / 0.033) : 1;
      const crown = prof.map(([r, y]): [number, number] => [r, BAND + y * kTop]);
      lathe(mb, cc, rx, rz, crown, seg, wool, J, (a, r, y) => [0, -Math.cos(a) * 0.006 + (y > BAND + 0.015 ? Math.max(0, Math.cos(a)) * 0.009 * Math.min(1, r) : 0), 0]);
      visor(mb, cc, rx, rz, 0.056, -0.003, -0.022, patent, J);
      // chin strap: a patent band across the front of the cap band, just above the visor, with a button at each end
      { const b0 = mb.count, i0 = mb.indexCount, n = 10, sj = [J, 0, 0, 0], sw = [1, 0, 0, 0];
        for (let i = 0; i <= n; i++) { const a = -0.95 + (i / n) * 1.9, x = cc[0] + Math.sin(a) * rx * 1.014, z = cc[2] + Math.cos(a) * rz * 1.014; mb.vertex([x, cc[1] + 0.002, z], null, sj, sw, patent); mb.vertex([x, cc[1] + 0.011, z], null, sj, sw, patent); }
        for (let i = 0; i < n; i++) { const q = b0 + i * 2; mb.tri(q, q + 2, q + 1); mb.tri(q + 1, q + 2, q + 3); }
        mb.computeNormals(b0, mb.count, i0); }
      for (const sd of [-1, 1]) { const a = sd * 0.95; box(mb, [cc[0] + Math.sin(a) * rx * 1.02, cc[1] + 0.0065, cc[2] + Math.cos(a) * rz * 1.02], [Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)], 0.004, 0.004, 0.002, nickel, J); }
      // the cap shield: a ~3 x 3.5 cm plate on the crown front above the band (generic: no crest or lettering)
      // (on the band's front above the strap: on the crown the flare covered its top)
      { const sy = cc[1] + 0.012 + 0.0145 - 0.008, sz = cc[2] + rz * 1.0 + 0.0035, n2: MatData = { ...nickel, cA: lin('#a9a8a0'), cB: lin('#a9a8a0') };
        box(mb, [cc[0], sy, sz], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0.012, 0.0145, 0.0015, nickel, J);
        box(mb, [cc[0], sy + 0.001, sz + 0.0016], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0.0065, 0.0075, 0.0012, n2, J); }
      break;
    }
    case 'hardHat':
      lathe(mb, c, rx + 0.012, rz + 0.012, [[1.25, -0.005], [1.2, 0.0], [1.04, 0.01], [1.02, 0.06], [0.75, 0.11], [0, 0.125]], seg, fabricMat(h.fabric, KIND.rubber), J);
      break;
  }
}

const thickDepth = (k: string) => (k === 'horn' || k === 'catEye' ? 0.004 : 0.0022);
function glasses(ctx: AccCtx, mb: MeshBuilder) {
  const g = ctx.outfit.glasses!;
  // on a substituted head, its own eyes (left/right by x, as our face frame orders them)
  const se = ctx.subHead?.eyeL && ctx.subHead?.eyeR ? [ctx.subHead.eyeL, ctx.subHead.eyeR].sort((a, b) => (Math.sign(ctx.face.eyeL[0]) > 0 ? b[0] - a[0] : a[0] - b[0])) : null;
  const ff = se ? { ...ctx.face, eyeL: se[0], eyeR: se[1], eyeDist: Math.hypot(se[0][0] - se[1][0], se[0][1] - se[1][1], se[0][2] - se[1][2]) } : ctx.face;
  const s = ff.eyeDist / 0.064;
  const J = JI.Head;
  const frameM: MatData = { cA: lin(g.frame), cB: lin(g.frame), m0: [0, 0, g.kind === 'aviator' || g.frame === '#b08a3a' || g.frame === '#9a9a98' ? 0.3 : 0.35, 0.6], m1: [g.kind === 'aviator' ? KIND.metal : KIND.leather, 0, 0, 0] };
  // drawn lenses are opaque (one material): they must read as dark sunglass lenses, not grey discs
  const lensM: MatData = { cA: lin(g.tint > 0.3 ? '#2a2a22' : '#b8c0c0'), cB: [0, 0, 0], m0: [Math.max(g.tint, 0.85), 0, 0.05, 0], m1: [KIND.lens, 0, 0, 0] };
  // the frame fits the face: the hinge at the temple (~2.05 eye half-distances out), never past it (oversight board 111b:
  // Marjorie's and Odessa's arms stood ~1.3 head widths wide, floating glasses). Lenses shrink to fit when they would.
  const eh = Math.abs(ff.eyeL[0] - ff.eyeR[0]) / 2, templeX = eh * 2.05;
  // (lenses as they were sold: 46 to 52 mm wide, 36 to 42 high, aviators 55; rims 2 to 3 mm in horn, 1 mm in wire. Ours stood 53 by 42 with 3.5 mm rims)
  const w = Math.min((g.kind === 'aviator' ? 0.0265 : 0.0236) * g.scale * s, templeX - eh - 0.004), h = (g.kind === 'aviator' ? 0.0225 : g.kind === 'catEye' ? 0.0165 : 0.0188) * g.scale * s;
  const thick = g.kind === 'horn' || g.kind === 'catEye' ? 0.0025 : 0.0011;
  const sh = ctx.subHead;
  const e = sh ? { hx: sh.hx, hz: sh.hz, cz: sh.cz } : headExtents(ctx, ff.eyeL[1]);
  // in front of the eyes, and clear of a substituted head's brow (its face can sit further forward
  // than ours: lenses cut into it and showed as grey wedges)
  // our own head: the rim's footprint (brow above, cheekbone below) must clear the skin, or only
  // the lower arcs show and read as marks on the cheeks (board 80: Odessa, Marjorie)
  let skinZ = -Infinity;
  if (!sh) {
    const P = ctx.shape.pos, F = ctx.F;
    for (let k = 0; k < F.n; k++) {
      if (F.part[k] !== PART.head) continue;
      const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
      for (const eye of [ff.eyeL, ff.eyeR]) if (Math.abs(x - eye[0]) < w + thick && Math.abs(y - eye[1]) < h + thick) skinZ = Math.max(skinZ, z);
    }
  }
  const zf = Math.max(Math.max(ff.eyeL[2], ff.eyeR[2]) + 0.016 * s, sh ? sh.browZ + 0.007 : skinZ + 0.009);
  const depth = thickDepth(g.kind);
  const seg = ctx.lod === 0 ? 40 : ctx.lod === 1 ? 32 : 16; // (12 at LOD 1 read as 12-sided rims: oversight on board 133)
  const sj = [J, 0, 0, 0], sw = [1, 0, 0, 0];
  for (const eye of [ff.eyeL, ff.eyeR]) {
    const cx = eye[0] + Math.sign(eye[0]) * 0.002, cy = eye[1] + 0.001 - (g.kind === 'half' ? 0.0115 * s : 0); // (half-glasses sit low, the eyes look over them) lenses centred a touch above the pupil (they rode low)
    const pt = (a: number, grow: number): V3 => {
      let ry = h;
      if (g.kind === 'aviator') ry = h * (Math.sin(a) < 0 ? 1.15 : 0.8);
      if (g.kind === 'half') ry = Math.sin(a) > 0 ? h * 0.22 : h * 0.72;
      if (g.kind === 'catEye' && Math.sin(a) > 0) ry = h * (1 + 0.35 * Math.max(0, Math.cos(a) * Math.sign(eye[0])));
      const nose = g.kind === 'aviator' ? 1 - 0.14 * Math.max(0, -Math.sin(a)) * Math.max(0, -Math.cos(a) * Math.sign(eye[0])) : 1; // (a drop: cut away beside the nose)
      return [cx + Math.cos(a) * (w * nose + grow), cy + Math.sin(a) * (ry + grow), zf - Math.abs(Math.cos(a)) * 0.006];
    };
    // rim as a flat ring band + lens disc
    const base = mb.count, i0 = mb.indexCount;
    // a rim with depth (front face, back face, outer and inner walls): a flat band read as a
    // floating line from most angles
    const back = (p: V3): V3 => [p[0], p[1], p[2] - depth];
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; const pi = pt(a, 0), po = pt(a, thick); mb.vertex(pi, null, sj, sw, frameM); mb.vertex(po, null, sj, sw, frameM); mb.vertex(back(pi), null, sj, sw, frameM); mb.vertex(back(po), null, sj, sw, frameM); }
    for (let i = 0; i < seg; i++) {
      const a = base + i * 4, b = a + 4; // 0 inner-front, 1 outer-front, 2 inner-back, 3 outer-back
      for (const [x, y] of [[0, 1], [3, 2], [1, 3], [2, 0]]) { mb.tri(a + x, b + x, a + y); mb.tri(a + y, b + x, b + y); mb.tri(a + x, a + y, b + x); mb.tri(a + y, b + y, b + x); }
    }
    mb.computeNormals(base, mb.count, i0);
    // clear lenses are left out (an opaque material can't show the eye through them); tinted ones are drawn
    if (g.tint >= 0.25) {
      const lb = mb.count, li0 = mb.indexCount;
      // (a lens is a piece of a ball: it bulges two millimetres and its mirror picture bends)
      const ctr = mb.vertex([cx, cy, zf + 0.0012], [0, 0, 1], sj, sw, lensM);
      for (let i = 0; i <= seg; i++) { const q = pt((i / seg) * Math.PI * 2, 0.0005), nx = (q[0] - cx) / 0.055, ny = (q[1] - cy) / 0.055, nl = Math.hypot(nx, ny, 1); mb.vertex(q, [nx / nl, ny / nl, 1 / nl], sj, sw, lensM); }
      for (let i = 0; i < seg; i++) { mb.tri(ctr, lb + 1 + i, lb + 2 + i); }
      void li0;
    }
    // temple arm back to the ear
    const side = Math.sign(eye[0]);
    // hinge at the rim's outer edge, then bent back along the side of the head to just above the ear (a straight line from
    // the rim to the head's widest point stood out from the temple)
    const mx = ff.headCenter[0] + side * Math.max(Math.abs(cx - ff.headCenter[0]) + w + thick, Math.min(e.hx * 0.96, eh * 2.15));
    const t0: V3 = [cx + side * (w + thick), cy + h * 0.3, zf - 0.006];
    const tm: V3 = [mx, cy + h * 0.25, zf - 0.03];
    const t1: V3 = [ff.headCenter[0] + side * Math.min(e.hx + 0.003, eh * 2.25), cy + 0.004, e.cz - e.hz * 0.15];
    const tb = mb.count, ti0 = mb.indexCount;
    // on a head of its own the arm lies along the temple as measured, and over the ear
    const own = (sh as { arms?: V3[][] } | undefined)?.arms?.find((a) => a.length > 2 && Math.sign(a[0][0] - ff.headCenter[0]) === side), run: V3[] = own ? [t0, ...own.filter((p) => p[2] < t0[2] - 0.012).map((p): V3 => [side * Math.max(side * p[0], side * t0[0] - 0.001), p[1], p[2]])] : [t0, tm, t1], tall = thick > 0.002 ? 0.0045 : 0.0022;
    for (const p of run) { mb.vertex(p, null, sj, sw, frameM); mb.vertex([p[0], p[1] - tall, p[2]], null, sj, sw, frameM); }
    for (let o = 0; o < (run.length - 1) * 2; o += 2) { const a = tb + o; mb.tri(a, a + 2, a + 1); mb.tri(a + 1, a + 2, a + 3); mb.tri(a, a + 1, a + 2); mb.tri(a + 1, a + 3, a + 2); }
    mb.computeNormals(tb, mb.count, ti0);
  }
  // bridge
  const by = g.kind === 'half' ? -0.0095 * s : h * 0.4, b0: V3 = [ff.eyeL[0] - w - 0.002, ff.eyeL[1] + by, zf + 0.002], b1: V3 = [ff.eyeR[0] + w + 0.002, ff.eyeR[1] + by, zf + 0.002];
  const bb = mb.count, bi0 = mb.indexCount;
  for (const p of [b0, b1]) { mb.vertex(p, null, sj, sw, frameM); mb.vertex([p[0], p[1] - thick * 1.5, p[2]], null, sj, sw, frameM); }
  mb.tri(bb, bb + 1, bb + 2); mb.tri(bb + 1, bb + 3, bb + 2); mb.tri(bb, bb + 2, bb + 1); mb.tri(bb + 1, bb + 2, bb + 3);
  mb.computeNormals(bb, mb.count, bi0);
}

/** Box helper in a joint's rest frame (axes given), rigidly skinned. */
/**
 * A modelled handbag (oversight: the bags read as flat boxes, 'a beige block' at Delphine's hip, a slab off Mrs. Cho's
 * knee): a body whose cross-section is a rounded rectangle (superellipse), tapering to the top, with a rounded bottom;
 * a leather flap over the top and down the front; a brass clasp; a handle (an arc of round tube) over the top, or
 * none (shoulder bags take their strap). ax: across the bag (width), ay: up, az: out of its front face.
 * Returns the handle's apex (for a grip) when it has one.
 */
function bagModel(mb: MeshBuilder, c: V3, ax: V3, ay: V3, az: V3, W: number, H: number, D: number, m: MatData, joint: number, o: { handle?: number; flap?: MatData; lod: number }): V3 {
  const sj = [joint, 0, 0, 0], sw = [1, 0, 0, 0];
  const P = (x: number, y: number, z: number): V3 => [0, 1, 2].map((i) => c[i] + ax[i] * x + ay[i] * y + az[i] * z) as V3;
  const NA = o.lod === 0 ? 28 : 14, NY = o.lod === 0 ? 10 : 5;
  const se = (a: number, n = 4) => { const ca = Math.cos(a), sa = Math.sin(a); return [Math.sign(ca) * Math.abs(ca) ** (2 / n), Math.sign(sa) * Math.abs(sa) ** (2 / n)]; };
  // profile: t 0 (bottom) .. 1 (top); half-width/half-depth factors; the bottom rounds in over its first 12%
  const prof = (t: number) => { const round = Math.sqrt(Math.max(0, 1 - ((0.12 - Math.min(t, 0.12)) / 0.12) ** 2)); return { w: (1 - 0.14 * t) * (0.86 + 0.14 * round), d: (1 - 0.35 * t) * (0.55 + 0.45 * round), y: -H + 2 * H * t }; };
  const base = mb.count, i0 = mb.indexCount;
  for (let j = 0; j <= NY; j++) { const t = j / NY, pr = prof(t); for (let i = 0; i < NA; i++) { const [u, v] = se((i / NA) * Math.PI * 2); mb.vertex(P(u * W * pr.w, pr.y, v * D * pr.d), null, sj, sw, m); } }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = base + j * NA + i, b = base + j * NA + (i + 1) % NA, cc = a + NA, d = b + NA; mb.tri(a, b, cc); mb.tri(b, d, cc); }
  // caps (bottom and a slightly domed top)
  const cb = mb.vertex(P(0, -H - 0.002, 0), null, sj, sw, m), ct = mb.vertex(P(0, H + 0.004, 0), null, sj, sw, m);
  for (let i = 0; i < NA; i++) { mb.tri(cb, base + (i + 1) % NA, base + i); mb.tri(ct, base + NY * NA + i, base + NY * NA + (i + 1) % NA); }
  mb.computeNormals(base, mb.count, i0);
  // flap: from the back of the top, over it, down 45% of the front; 2 mm proud, double-sided
  if (o.flap) {
    const fb = mb.count, fi = mb.indexCount, NX = 8, NS = 9, top = prof(1), stops: [number, number][] = [];
    for (let k = 0; k <= NS; k++) { const s2 = k / NS; if (s2 < 0.4) { const z = -top.d * D * 0.5 + (s2 / 0.4) * top.d * D * 1.5; stops.push([H + 0.0045, z]); } else { const t = 1 - ((s2 - 0.4) / 0.6) * 0.45; const pr = prof(t); stops.push([pr.y, pr.d * D + 0.002 + (t > 0.97 ? 0.002 : 0)]); } }
    for (const [y, z] of stops) for (let x = 0; x <= NX; x++) { const xx = (-1 + (2 * x) / NX) * W * prof((y + H) / (2 * H)).w * 0.97; mb.vertex(P(xx, y, z), null, sj, sw, o.flap); }
    for (let k = 0; k < NS; k++) for (let x = 0; x < NX; x++) { const a = fb + k * (NX + 1) + x, b = a + 1, cc = a + NX + 1, d = cc + 1; mb.tri(a, b, cc); mb.tri(b, d, cc); } // one side, facing out (both windings on shared vertices cancelled the normals: black)
    mb.computeNormals(fb, mb.count, fi);
    // clasp at the flap's point
    const cl = prof(0.55);
    box(mb, P(0, cl.y, cl.d * D + 0.0045), ax, ay, az, 0.009, 0.006, 0.002, { cA: lin('#b8975a'), cB: lin('#b8975a'), m0: [0, 0, 0.3, 0.8], m1: [KIND.metal, 0, 0, 0] }, joint);
  }
  // handle: an arc of round tube over the top, its feet at 60% of the width
  if (!o.handle) return P(0, H, 0);
  const hb = mb.count, hi = mb.indexCount, NS2 = 14, NR = 6, r = 0.0045, fx = W * 0.6 * prof(1).w, hgt = o.handle;
  const path: V3[] = []; for (let k = 0; k <= NS2; k++) { const a = Math.PI * (k / NS2); path.push([-Math.cos(a) * fx, H + Math.sin(a) * hgt, 0]); }
  for (let k = 0; k <= NS2; k++) {
    const p = path[k], q = path[Math.min(NS2, k + 1)], pp = path[Math.max(0, k - 1)], tg = [q[0] - pp[0], q[1] - pp[1], 0], tl = Math.hypot(tg[0], tg[1]) || 1, nx = -tg[1] / tl, ny = tg[0] / tl;
    for (let i = 0; i < NR; i++) { const a = (i / NR) * Math.PI * 2; mb.vertex(P(p[0] + nx * Math.cos(a) * r, p[1] + ny * Math.cos(a) * r, Math.sin(a) * r), null, sj, sw, m); }
  }
  for (let k = 0; k < NS2; k++) for (let i = 0; i < NR; i++) { const a = hb + k * NR + i, b = hb + k * NR + (i + 1) % NR, cc = a + NR, d = b + NR; mb.tri(a, cc, b); mb.tri(b, cc, d); }
  mb.computeNormals(hb, mb.count, hi);
  return P(0, H + hgt, 0);
}
/** a shoulder strap's section: across (-1..1), out (m); round it, starting at the edge on the -across side, over the face */
const STRAP: [number, number][] = [[-1, 0.0006], [-0.84, 0.0026], [0, 0.0034], [0.84, 0.0026], [1, 0.0006], [0, 0]];
export const STRAP_CORNERS = STRAP.length;
export function box(mb: MeshBuilder, c: V3, ax: V3, ay: V3, az: V3, hx: number, hy: number, hz: number, m: MatData, joint: number) {
  const sj = [joint, 0, 0, 0], sw = [1, 0, 0, 0];
  const corner = (sx: number, sy: number, sz: number): V3 => [0, 1, 2].map((i) => c[i] + ax[i] * hx * sx + ay[i] * hy * sy + az[i] * hz * sz) as V3;
  const faces: [V3, V3, V3, V3][] = [];
  const s = [-1, 1];
  for (const d of [0, 1, 2]) for (const sg of s) {
    const q: V3[] = [];
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[d] = sg; p[(d + 1) % 3] = u; p[(d + 2) % 3] = v * sg; q.push(corner(p[0], p[1], p[2])); }
    faces.push(q as [V3, V3, V3, V3]);
  }
  for (const q of faces) {
    const b = mb.count, i0 = mb.indexCount;
    for (const p of q) mb.vertex(p, null, sj, sw, m);
    mb.tri(b, b + 1, b + 2); mb.tri(b, b + 2, b + 3);
    mb.computeNormals(b, mb.count, i0);
  }
}

export interface CarriedRange { id: string; v0: number; v1: number }
/** props in the hand, bound to it alone (a shoulder bag is worn) */
const HELD = /^(jacketOverArm|coffee|envelope|book|lunchPail|lunchBag|rolledPaper|parcel|newspaper|briefcase|handbag|tote|shoppingBag|paperBag|umbrella|cigarette)$/;
function prop(ctx: AccCtx, mb: MeshBuilder, id: string) {
  const J = ctx.shape.joints;
  const jp = (n: string): V3 => [J[JI[n] * 3], J[JI[n] * 3 + 1], J[JI[n] * 3 + 2]];
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const nrm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const at = (p: V3, d: V3, k: number): V3 => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  const handFrame = (side: 'l' | 'r') => {
    const h = jp(`hand_${side}`), mid = jp(`middle_01_${side}`), idx = jp(`index_01_${side}`), pk = jp(`pinky_01_${side}`);
    const along = nrm(sub(mid, h)), across = nrm(sub(idx, pk));
    const palm = nrm(cross(along, across));
    // orthonormal (index->pinky isn't quite square to the fingers): boxes built on it stay square
    return { c: [h[0] + along[0] * 0.06, h[1] + along[1] * 0.06, h[2] + along[2] * 0.06] as V3, along, across: nrm(cross(palm, along)), palm, joint: JI[`hand_${side}`] };
  };
  const paper: MatData = { cA: lin('#cfc8b4'), cB: lin('#3a3632'), m0: [0, 0.01, 0.9, 0], m1: [KIND.paper, 0.2, 0.2, 0] };
  const leather = (hex: string): MatData => ({ cA: lin(hex), cB: lin(hex), m0: [0, 0, 0.45, 0.3], m1: [KIND.leather, 0.1, 0.2, 0] });
  switch (id) {
    case 'waistApron': waistApron(ctx, mb); break;
    case 'newspaper': { // folded twice, carried low in the left hand by its long edge (Character.applyHands: a grip)
      // (tucked under the arm it was built square to the T-pose and turned with the arm: lowered, it stood at 45 degrees through
      // the chest and the back: the crowd session, seed 1621942346)
      const f = handFrame('l'), c = at(at(f.c, f.along, 0.055), f.palm, 0.017);
      box(mb, c, f.across, f.along, f.palm, 0.145, 0.085, 0.004, paper, f.joint);
      box(mb, at(at(c, f.palm, 0.008), f.along, -0.004), f.across, f.along, f.palm, 0.142, 0.079, 0.0035, paper, f.joint);
      { // print: a headline and a photograph on both outsides (it was a blank gray board)
        const ink: MatData = { cA: lin('#2e2b28'), cB: lin('#2e2b28'), m0: [0, 0, 0.9, 0], m1: [KIND.paper, 0, 0, 0] }, gray: MatData = { ...ink, cA: lin('#77726a'), cB: lin('#77726a') };
        for (const [d, m, u, v, w, h] of [[-0.0044, ink, 0, -0.06, 0.12, 0.009], [-0.0044, gray, -0.05, 0.012, 0.06, 0.045], [0.0118, ink, 0.02, -0.055, 0.1, 0.007], [0.0118, gray, 0.06, 0.015, 0.055, 0.04]] as [number, MatData, number, number, number, number][]) box(mb, at(at(at(c, f.palm, d), f.across, u), f.along, v), f.across, f.along, f.palm, w, h, 0.0004, m, f.joint);
      }
      break;
    }
    case 'briefcase': {
      const f = handFrame('r');
      // handle in the curled fingers, the case hanging beneath it. Built along the hand's own
      // axes (height along the fingers, width along the knuckles, thickness through the palm), not
      // the bind pose's world down: it is skinned rigidly to the hand, so it hangs plumb when the
      // arm hangs (bind-pose 'down' swung it across the thighs once the idle lowered the arms)
      const g: V3 = [f.c[0] - f.along[0] * 0.012 + f.palm[0] * 0.016, f.c[1] - f.along[1] * 0.012 + f.palm[1] * 0.016, f.c[2] - f.along[2] * 0.012 + f.palm[2] * 0.016];
      box(mb, g, f.across, f.along, f.palm, 0.08, 0.01, 0.01, leather('#1e140e'), f.joint);
      box(mb, at(g, f.along, 0.035 + 0.15), f.across, f.along, f.palm, 0.21, 0.15, 0.05, leather('#3a2418'), f.joint);
      break;
    }
    case 'shoulderBag': { // across the body: over the right shoulder, the bag on the front of the left hip, clear of the hanging arm
      // (it hung at the side of the hip with half a strap: once the arms hung close, the forearm went through the bag)
      const h = jp('thigh_l'), cl = jp('clavicle_r'), ua = jp('upperarm_r');
      const col = leather(ctx.outfit.bagColor ?? (ctx.app.seed % 3 === 0 ? '#6a3a22' : ctx.app.seed % 3 === 1 ? '#1e1a18' : '#c8b494'));
      const tr = torsoRadius(ctx, false, (ctx as GarmentCtx & { drape?: Map<number, [number, number, number]> }).drape);
      const clothOff = 0.017 + (ctx.outfit.outer ? 0.014 : 0), AZ = 0.5, by = h[1] + 0.05, bag = tr.at(by, AZ, clothOff + 0.034);
      bagModel(mb, bag, [Math.cos(AZ), 0, -Math.sin(AZ)], [0, 1, 0], [Math.sin(AZ), 0, Math.cos(AZ)], 0.1, 0.075, 0.03, col, JI.pelvis, { flap: col, lod: ctx.lod });
      // the strap: a loop from the bag up across the chest, over the shoulder and down the back, drawn taut and kept outside the clothed torso
      const top: V3 = [(cl[0] + ua[0]) / 2, ua[1] + 0.096, ua[2] - 0.015], N = ctx.lod === 0 ? 48 : 20, M = N >> 1, ty = by + 0.075;
      const end = (d: number): V3 => [bag[0] + Math.cos(AZ) * d, ty, bag[2] - Math.sin(AZ) * d];
      const path: V3[] = [];
      for (let i = 0; i <= N; i++) {
        const u = i <= M ? i / M : (N - i) / (N - M), az = i <= M ? AZ + (-0.8 - AZ) * u : 1.5 + (4.0 - 1.5) * u;
        path.push(i === 0 ? end(-0.085) : i === N ? end(0.085) : i === M ? top : tr.at(ty + (ua[1] + 0.03 - ty) * u, az, clothOff));
      }
      for (let k = 0; k < 240; k++) for (let i = 1; i < N; i++) {
        if (i === M) continue; const p = path[i], q = path[i - 1], r = path[i + 1];
        for (let c = 0; c < 3; c++) p[c] = (q[c] + r[c]) / 2;
        { const u = (N - i) / (N - M); if (i > M && u > 0.25) p[2] = Math.min(p[2], tr.center[1] - 0.03); } // (its back half stays behind her: drawn taut it slipped round to the front)
        if (p[1] > ua[1] + 0.03) continue; // (up there the torso's map runs into the neck)
        const dx = p[0] - tr.center[0], dz = p[2] - tr.center[1], s = tr.at(p[1], Math.atan2(dx, dz), clothOff), R = Math.hypot(s[0] - tr.center[0], s[2] - tr.center[1]), d = Math.hypot(dx, dz);
        if (d < R) { p[0] = s[0]; p[2] = s[2]; }
      }
      // worn strap leather: matte (0.64, not the bag's 0.45 semi-gloss), a little chalky and grimy (it read as flat plastic,
      // oversight on board 158). ?oldstrap
      const strapLeather: MatData = typeof location !== 'undefined' && location.search.includes('oldstrap') ? leather('#2a1e16') : { ...leather('#2a1e16'), m0: [0, 0, 0.64, 0.3], m1: [KIND.leather, 0.16, 0.45, 0] };
      const base = mb.count, i0b = mb.indexCount, half = 0.011;
      for (let i = 0; i <= N; i++) {
        const p = path[i], a = path[Math.max(0, i - 1)], b = path[Math.min(N, i + 1)];
        // the strap's face normal: radial on the chest, turning upward where it crosses the top of the shoulder
        const up01 = Math.min(1, Math.max(0, (p[1] - (ua[1] - 0.03)) / 0.08));
        const rad = nrm([p[0] - tr.center[0], 0, p[2] - tr.center[1]]);
        const tg = nrm(sub(b, a)), out = nrm([rad[0] * (1 - up01), up01, rad[2] * (1 - up01)]);
        const across = nrm(cross(tg, out)), up = nrm(cross(across, tg));
        const j: number[] = [], w: number[] = []; if (i === 0 || i === N) { j.push(JI.pelvis, 0, 0, 0); w.push(1, 0, 0, 0); } else torsoSkin(ctx, p[1], j, w);
        // (a flat ribbon of four corners read as tape: now six, edges thin, the face a little crowned)
        for (const [sd, th] of STRAP) mb.vertex([p[0] + across[0] * half * sd + up[0] * th, p[1] + across[1] * half * sd + up[1] * th, p[2] + across[2] * half * sd + up[2] * th], null, j, w, strapLeather);
      }
      for (let i = 0; i < N; i++) for (let c = 0; c < STRAP.length; c++) { const a = base + i * STRAP.length + c, a1 = base + i * STRAP.length + ((c + 1) % STRAP.length), b = a + STRAP.length, b1 = a1 + STRAP.length; mb.tri(a, b, a1); mb.tri(a1, b, b1); }
      mb.computeNormals(base, mb.count, i0b);
      break;
    }
    case 'handbag': case 'tote': { // held by its handle in the left hand: handle in the curled fingers, straps down to the bag
      const f = handFrame('l');
      const big = id === 'tote';
      const col = leather(ctx.outfit.bagColor ?? (ctx.app.seed % 3 === 0 ? '#6a3a22' : ctx.app.seed % 3 === 1 ? '#1e1a18' : '#c8b494'));
      const g: V3 = [f.c[0] - f.along[0] * 0.012 + f.palm[0] * 0.016, f.c[1] - f.along[1] * 0.012 + f.palm[1] * 0.016, f.c[2] - f.along[2] * 0.012 + f.palm[2] * 0.016];
      // modelled: the handle's apex in the curled fingers, the bag hanging below the hand along the arm (f.along points
      // down the fingers), its front facing out from the palm; a 1970s frame bag with a flap and clasp (it was a slab)
      const W = big ? 0.15 : 0.115, Hh = big ? 0.12 : 0.075, hgt = big ? 0.09 : 0.065, D = big ? 0.05 : 0.035;
      const up: V3 = [-f.along[0], -f.along[1], -f.along[2]], out: V3 = [-f.palm[0], -f.palm[1], -f.palm[2]];
      // centre so that the handle apex lands on the grip
      const ctr = at(at(g, f.along, Hh + hgt), out, D * 0.6);
      bagModel(mb, ctr, f.across, up, out, W, Hh, D, col, f.joint, { handle: hgt, flap: big ? undefined : col, lod: ctx.lod });
      break;
    }
    case 'shoppingBag': case 'paperBag': {
      // held by its rolled top: the bag hangs below the hand, its body off to the outside of the palm. It was a
      // 26 x 34 x 14 cm box centred on the hand, half its depth inside the thigh (or the skirt: cast close-ups)
      const f = handFrame('r');
      const store = id === 'shoppingBag', col = lin(store ? '#d9d2c4' : '#a8845a'), lip = lin(store ? '#8a2a24' : '#8f6e48');
      // a store's bag hangs by two loops of twine from the curled fingers, a paper bag by its rolled top in the fist; beside the leg, not in it. (It hung a hand's breadth beside the wrist
      // and the fingers held nothing: look critic, 31 Dec)
      const g = at(at(f.c, f.along, -0.012), f.palm, 0.016), away: V3 = [-f.palm[0], -f.palm[1], -f.palm[2]], drop = store ? 0.075 : -0.012, mid = at(g, away, store ? 0.03 : 0.022);
      const paper = (k: typeof col): MatData => ({ cA: k, cB: k, m0: [0, 0, 0.93, 0], m1: [KIND.paper, 0.1, 0.3, 0] });
      box(mb, at(mid, f.along, drop + 0.15), f.across, f.along, f.palm, 0.11, 0.15, 0.052, paper(col), f.joint);
      box(mb, at(mid, f.along, drop + (store ? 0.022 : 0.012)), f.across, f.along, f.palm, 0.113, store ? 0.016 : 0.013, store ? 0.055 : 0.02, paper(lip), f.joint);
      if (store) for (const face of [-1, 1]) for (const side of [-1, 1]) {
        const top = g, foot = at(at(at(mid, f.along, drop + 0.012), f.across, side * 0.045), f.palm, face * 0.05), d: V3 = [foot[0] - top[0], foot[1] - top[1], foot[2] - top[2]], L = Math.hypot(...d), y: V3 = [d[0] / L, d[1] / L, d[2] / L];
        const k = y[0] * f.palm[0] + y[1] * f.palm[1] + y[2] * f.palm[2], z0: V3 = [f.palm[0] - y[0] * k, f.palm[1] - y[1] * k, f.palm[2] - y[2] * k], zl = Math.hypot(...z0), z: V3 = [z0[0] / zl, z0[1] / zl, z0[2] / zl], x: V3 = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
        box(mb, [(top[0] + foot[0]) / 2, (top[1] + foot[1]) / 2, (top[2] + foot[2]) / 2], x, y, z, 0.0022, L / 2, 0.0022, paper(lin('#b59a6a')), f.joint);
      }
      break;
    }
    // --- what else people carry on a weekday (streetThings, wardrobe/outfit.ts); all in the right hand, hanging with the arm
    case 'envelope': case 'book': { // held by the upper edge, flat against the leg
      const f = handFrame('r'), book = id === 'book', H = book ? 0.105 : 0.115, col = lin(book ? ['#5a2a2a', '#2c3a55', '#3f4a36', '#8a7a56'][ctx.app.seed % 4] : '#b89a68'), page = lin('#d6cdb8');
      const c = at(at(f.c, f.along, H - 0.03), f.palm, book ? 0.024 : 0.016), m = (k: typeof col): MatData => ({ cA: k, cB: k, m0: [0, 0, 0.85, 0], m1: [KIND.paper, 0.1, 0.2, 0] });
      if (!book) { box(mb, c, f.across, f.along, f.palm, 0.155, H, 0.004, m(col), f.joint); break; }
      for (const s of [-1, 1]) box(mb, at(c, f.palm, s * 0.012), f.across, f.along, f.palm, 0.075, H, 0.0015, m(col), f.joint);
      box(mb, at(c, f.across, 0.0735), f.across, f.along, f.palm, 0.0015, H, 0.0135, m(col), f.joint); box(mb, at(c, f.across, -0.002), f.across, f.along, f.palm, 0.071, H - 0.003, 0.0105, m(page), f.joint);
      break;
    }
    case 'lunchPail': case 'parcel': { // a workman's steel pail with a round lid; a parcel in brown paper, carried by its string
      const f = handFrame('r'), pail = id === 'lunchPail', g = at(at(f.c, f.along, -0.012), f.palm, 0.016), W = pail ? 0.125 : 0.14, H = pail ? 0.065 : 0.09, D = pail ? 0.055 : 0.032, top = pail ? 0.085 : 0.04;
      const steel: MatData = { cA: lin(ctx.app.seed % 2 ? '#22262a' : '#4a5650'), cB: lin('#6a6c6a'), m0: [0, 0, 0.5, 0.2], m1: [KIND.metal, 0.3, 0.4, 0] }, wrap: MatData = { cA: lin('#a08058'), cB: lin('#a08058'), m0: [0, 0, 0.92, 0], m1: [KIND.paper, 0.2, 0.3, 0] }, string: MatData = { cA: lin('#d8ceb8'), cB: lin('#d8ceb8'), m0: [0, 0, 0.95, 0], m1: [KIND.paper, 0, 0, 0] };
      const c = at(g, f.along, top + H); box(mb, c, f.across, f.along, f.palm, W, H, D, pail ? steel : wrap, f.joint);
      if (pail) {
        box(mb, at(c, f.along, -H - 0.014), f.across, f.along, f.palm, W, 0.015, D * 0.86, steel, f.joint); box(mb, at(c, f.along, -H - 0.036), f.across, f.along, f.palm, W, 0.008, D * 0.55, steel, f.joint);
        box(mb, g, f.across, f.along, f.palm, 0.05, 0.007, 0.007, leather('#1e1a18'), f.joint); for (const s of [-1, 1]) box(mb, at(at(g, f.across, s * 0.05), f.along, 0.018), f.across, f.along, f.palm, 0.003, 0.02, 0.003, steel, f.joint);
      } else {
        box(mb, c, f.across, f.along, f.palm, W + 0.002, 0.002, D + 0.002, string, f.joint); box(mb, c, f.across, f.along, f.palm, 0.002, H + 0.002, D + 0.002, string, f.joint); box(mb, at(g, f.along, top / 2), f.across, f.along, f.palm, 0.002, top / 2, 0.002, string, f.joint);
      }
      break;
    }
    case 'jacketOverArm': { // folded once, over the left forearm (anim: hold_jacket keeps it level, the palm down): hangs to both sides, longer outside
      const f = handFrame('l'), e = jp('lowerarm_l'), h = jp('hand_l'), al = nrm(sub(h, e)), out = nrm(cross(f.palm, al)), down = nrm(cross(al, out)), c = at(e, sub(h, e), 0.62), o3 = ctx.outfit;
      const cloth = o3.outer?.fabric ?? o3.bottom.fabric, col = lin(cloth.color), m: MatData = { cA: col, cB: col, m0: [0, 0.01, 0.92, 0], m1: [KIND.cloth, 0.1, 0.1, 0] };
      // across the arm: over it and down on both sides, with the give of cloth; along it: soft folds
      const P: [number, number][] = [[0.068, 0.41], [0.074, 0.27], [0.07, 0.12], [0.058, 0.02], [0.036, -0.036], [0, -0.052], [-0.036, -0.036], [-0.056, 0.02], [-0.06, 0.1], [-0.058, 0.2], [-0.05, 0.32]], N = ctx.lod === 0 ? 14 : 8, L = 0.145, S = (ctx.app.seed % 7) / 7 * 6;
      for (const side of [1, -1]) { // the cloth's outside and its inside, 12 mm apart
        const b = mb.count, i0 = mb.indexCount, mm = side > 0 ? m : { ...m, cA: col.map((v) => v * 0.55) as typeof col, cB: col.map((v) => v * 0.55) as typeof col };
        for (let k = 0; k <= N; k++) for (const [x, y] of P) {
          const u = (k / N) * 2 - 1, hang = Math.max(0, y) / 0.41, w = Math.sin(u * 6 + S + x * 20) * 0.017 * hang, sg = Math.sign(x) || 1, thick = side > 0 ? 0 : 0.012, bottom = y > 0.3 ? Math.sin(u * 3 + S) * 0.02 + 0.085 * Math.exp(-(((u - 0.45) / 0.24) ** 2)) * (x > 0 ? 1 : 0.4) : 0; /* a sleeve hangs lower than the rest */
          const X = x + w * sg - (Math.abs(x) > 0.01 ? sg * thick : 0), Y = y + bottom + (y < 0 ? thick : 0), A = u * L * (1 - 0.1 * hang) + (side > 0 ? 0 : -u * 0.004);
          mb.vertex([0, 1, 2].map((q) => c[q] + al[q] * A + out[q] * X + down[q] * Y) as V3, null, [JI.lowerarm_l, 0, 0, 0], [1, 0, 0, 0], mm);
        }
        const W = P.length; for (let k = 0; k < N; k++) for (let i = 0; i < W - 1; i++) { const a = b + k * W + i, d = a + W; if (side > 0) { mb.tri(a, a + 1, d); mb.tri(a + 1, d + 1, d); } else { mb.tri(a, d, a + 1); mb.tri(a + 1, d, d + 1); } }
        mb.computeNormals(b, mb.count, i0);
      }
      break;
    }
    case 'coffee': { // a paper cup in the right hand (anim: hold_cup), upright: which way is up in the hand comes from that clip
      const f = handFrame('r'), up = nrm([0, 1, 2].map((q) => -0.18 * f.along[q] + 0.89 * f.across[q] - 0.41 * f.palm[q]) as V3), x = nrm(cross(up, f.along)), z = nrm(cross(x, up)), c = at(at(f.c, f.palm, -0.042), f.along, 0.02), K = 10, H = 0.048;
      const white: MatData = { cA: lin('#e2ddd0'), cB: lin('#e2ddd0'), m0: [0, 0, 0.8, 0], m1: [KIND.paper, 0, 0, 0] }, blue: MatData = { ...white, cA: lin('#34506e'), cB: lin('#34506e') }, sj = [f.joint, 0, 0, 0], sw = [1, 0, 0, 0];
      const ring = (h: number, r: number, m: MatData) => { for (let k = 0; k < K; k++) { const a = (k / K) * Math.PI * 2; mb.vertex([0, 1, 2].map((q) => c[q] + up[q] * h + x[q] * Math.cos(a) * r + z[q] * Math.sin(a) * r) as V3, null, sj, sw, m); } };
      for (const [h0, r0, h1, r1, m] of [[-H, 0.027, -H * 0.45, 0.0295, white], [-H * 0.45, 0.0295, H * 0.35, 0.0335, blue], [H * 0.35, 0.0335, H, 0.037, white], [H, 0.039, H + 0.005, 0.037, white]] as [number, number, number, number, MatData][]) { const b = mb.count, i0 = mb.indexCount; ring(h0, r0, m); ring(h1, r1, m); for (let k = 0; k < K; k++) { const n = (k + 1) % K; mb.tri(b + k, b + K + k, b + n); mb.tri(b + n, b + K + k, b + K + n); } mb.computeNormals(b, mb.count, i0); }
      { const b = mb.count, i0 = mb.indexCount; ring(H + 0.005, 0.037, white); for (let k = 1; k < K - 1; k++) mb.tri(b, b + k + 1, b + k); mb.computeNormals(b, mb.count, i0); }
      break;
    }
    case 'lunchBag': { // small, its top rolled down into the fist
      const f = handFrame('r'), out = at(f.c, f.palm, 0.035), k: MatData = { cA: lin('#a07c50'), cB: lin('#a07c50'), m0: [0, 0, 0.95, 0], m1: [KIND.paper, 0.2, 0.4, 0] };
      box(mb, at(out, f.along, 0.125), f.across, f.along, f.palm, 0.062, 0.085, 0.036, k, f.joint); box(mb, at(out, f.along, 0.032), f.across, f.along, f.palm, 0.056, 0.012, 0.012, k, f.joint);
      break;
    }
    case 'rolledPaper': { // the paper rolled up, through the fist: two squares turned against each other make it round
      const f = handFrame('r'), c = at(at(f.c, f.along, 0.012), f.palm, 0.022), r = 0.0165, q = Math.SQRT1_2, a = f.along, p = f.palm;
      box(mb, c, f.across, a, p, 0.17, r, r, paper, f.joint); box(mb, c, f.across, [0, 1, 2].map((k) => (a[k] + p[k]) * q) as V3, [0, 1, 2].map((k) => (p[k] - a[k]) * q) as V3, 0.169, r, r, paper, f.joint);
      break;
    }
    case 'umbrella': { // closed, carried
      const f = handFrame('r');
      box(mb, at(at(f.c, f.along, 0.38), f.palm, 0.02), f.across, f.along, f.palm, 0.025, 0.4, 0.025, { cA: lin('#1a1818'), cB: lin('#1a1818'), m0: [0, 0, 0.6, 0.2], m1: [KIND.cloth, 0, 0.1, 0] }, f.joint);
      break;
    }
    case 'cigarette': {
      const f = handFrame('r');
      const p: V3 = [f.c[0] + f.along[0] * 0.03, f.c[1] + f.along[1] * 0.03, f.c[2] + f.along[2] * 0.03];
      box(mb, p, f.across, f.along, f.palm, 0.04, 0.0035, 0.0035, { cA: lin('#e8e2d6'), cB: lin('#c8a070'), m0: [0, 0, 0.9, 0], m1: [KIND.paper, 0, 0, 0] }, f.joint);
      break;
    }
    case 'nightstick': {
      const h = jp('pelvis');
      nightstick(mb, [h[0] + 0.185, h[1] + 0.045, h[2] - 0.02], JI.pelvis, ctx.lod >= 2 ? 6 : 12);
      break;
    }
    default: break; // handcart, shoppingCart, lunch pail: separate world objects (Character props)
  }
}
