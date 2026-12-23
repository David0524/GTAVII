/**
 * Free PBR surface textures for 1974 Manhattan interiors (FREE_ASSETS.md, $0). One CC0 set per slot from ambientCG
 * (https://docs.ambientcg.com/license/ , CC0 1.0) or Poly Haven (https://polyhaven.com/license , CC0). Fetches the 1K JPG
 * albedo / normal (GL) / roughness / AO (if present). Output follows the engine's library layout (ENGINE_RESPONSES to
 * request 9: per-type arrays, ORM packing R = AO, G = roughness, B = metalness, OpenGL normals, sRGB albedo):
 * <slot>/{albedo,normal,orm}.jpg at 1024 (desktop High/Ultra) and <slot>/512/{albedo,normal,orm}.jpg (Low/Medium, phones).
 * 2K masters wait for the KTX2 encoder: uncompressed 2K texture arrays would cost ~270 MB of GPU memory each.
 * Old layout (kept in the comment for reference): downsizes to 512x512 JPEG q85 into
 * public/textures/interiors/<slot>/{albedo,normal,rough,ao}.jpg, writes src/interiors/props/textures.json and replaces the
 * section "Interiors: surface textures" in docs/licenses/ASSETS.md.
 *   npx tsx tools/interiors/fetchTextures.ts [--tex 512] [--only slot,slot] [--set ultra]
 * --set ultra: the Ultra-tier-only photoscanned sets (ULTRA_SLOTS; oversight 10 Dec, photoreal slice). They go to their
 * own manifest (src/interiors/props/texturesUltra.json) and ledger section, so Low/Medium/High and phones load exactly
 * the base set as before.
 * Needs ImageMagick `convert` and `unzip`. Downloads go to $TMPDIR/interiors-textures, never into the repo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'public/textures/interiors');
const TMP = path.join(process.env.TMPDIR ?? '/tmp', 'interiors-textures');
const UA = 'Tenderloin74AssetFetch/0.1 (CC0 game textures; one request per second)';
const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const TEX = +(arg('--tex') ?? 1024) || 1024;
const ONLY = arg('--only')?.split(',');
/** --masters DIR: fetch the 2K sources and write 2048 masters (albedo.png, normal.png, orm.png per slot) to DIR for the
 *  engine's KTX2 encoder (tools/textures/ktx2.ts); public/ and the manifest are left alone. */
const MASTERS = arg('--masters');
const ULTRA = arg('--set') === 'ultra';
const RES = MASTERS ? '2K' : '1K';

type Slot = { src: 'acg' | 'ph'; id: string; note: string; mpt: number };
/** slot -> source asset. `mpt` is our estimate (metres per tile), used only when the asset metadata gives no real size. */
export const SLOTS: Record<string, Slot> = {
  plaster_painted: { src: 'acg', id: 'PaintedPlaster017', note: 'off-white painted plaster, fine cracks', mpt: 1.0 },
  plaster_peeling: { src: 'acg', id: 'PaintedPlaster009', note: 'institutional green paint peeling to plaster', mpt: 1.0 },
  tile_subway_white: { src: 'acg', id: 'Tiles136A', note: 'white subway tile, running bond', mpt: 0.6 },
  tile_hex_mosaic: { src: 'acg', id: 'Tiles071', note: 'white hexagon bathroom mosaic', mpt: 0.4 },
  terrazzo: { src: 'acg', id: 'Terrazzo011', note: 'lobby terrazzo, beige with brown chips', mpt: 0.8 },
  terrazzo_lobby: { src: 'acg', id: 'Terrazzo019M', note: 'period lobby terrazzo: warm beige matrix, large marble chips, low contrast (oversight mad_v5)', mpt: 1.0 },
  linoleum: { src: 'ph', id: 'linoleum_brown', note: 'plain brown kitchen linoleum', mpt: 1.0 },
  wood_planks_worn: { src: 'acg', id: 'Planks012', note: 'dark worn tenement floorboards', mpt: 1.0 },
  wood_planks_good: { src: 'acg', id: 'Planks035A', note: 'clean pale-oak floorboards', mpt: 1.0 },
  parquet: { src: 'acg', id: 'WoodFloor053', note: 'herringbone parquet', mpt: 1.0 },
  carpet_patterned_or_plain: { src: 'acg', id: 'Carpet013', note: 'red flecked broadloom (plain)', mpt: 0.6 },
  brick_painted: { src: 'acg', id: 'Bricks048', note: 'brick painted over white', mpt: 1.0 },
  concrete_floor_grimy: { src: 'acg', id: 'Concrete036', note: 'stained basement concrete', mpt: 1.5 },
  pressed_tin_ceiling: { src: 'acg', id: 'CorrugatedSteel003', note: 'STAND-IN: white painted ribbed sheet steel, no true pressed-tin match in CC0 libraries', mpt: 1.0 },
  wood_paneling: { src: 'acg', id: 'Wood026', note: 'glossy mid-brown veneer wall panelling', mpt: 1.2 },
  fabric_upholstery: { src: 'acg', id: 'Fabric040', note: 'rust-orange tweed upholstery', mpt: 0.3 },
  fur_or_fleece: { src: 'ph', id: 'curly_teddy_natural', note: 'napped curly fleece for fur coats (sheen)', mpt: 0.34 },
  metal_painted_scratched: { src: 'acg', id: 'PaintedMetal006', note: 'green enamel steel, chipped to rust', mpt: 0.5 },
  metal_brushed: { src: 'acg', id: 'Metal011', note: 'brushed aluminium / steel', mpt: 0.5 },
  formica_or_laminate_speckle: { src: 'acg', id: 'Terrazzo001', note: 'STAND-IN: pale blue-flecked speckle surface (no true Formica in CC0 libraries)', mpt: 0.5 },
  leather_worn: { src: 'acg', id: 'Leather033B', note: 'dark brown leather, rubbed through', mpt: 0.4 },
};
/** Ultra tier only (photoreal slice, oversight 10 Dec): surfaces the base set lacks. Mapped in the material only when
 *  the quality is 'ultra'; metal_* slots get metalness 0.8 in the ORM. */
export const ULTRA_SLOTS: Record<string, Slot> = {
  marble_veined: { src: 'acg', id: 'Marble012', note: 'grey-veined white marble, polished (lobby wainscot, stall partitions, sills)', mpt: 1.0 },
  marble_beige: { src: 'acg', id: 'Marble014', note: 'beige marble, smooth (lobby floors and borders, counters)', mpt: 1.0 },
  wallpaper_base: { src: 'acg', id: 'Wallpaper001A', note: 'woodchip lining paper: the paper body under the procedural print', mpt: 1.0 },
  metal_brass: { src: 'acg', id: 'Metal048B', note: 'STAND-IN: gold-tone metal with fingerprints for aged brass (directories, kick plates, elevator doors, rails); no CC0 brass scan', mpt: 0.6 },
  metal_chrome: { src: 'acg', id: 'Metal049A', note: 'clean smooth silver metal (chrome trim, stools, fixtures)', mpt: 0.6 },
  enamel_paint: { src: 'ph', id: 'beige_wall_001', note: 'smooth painted plaster wall: the brush-and-roller body of enamel-painted walls, radiators, appliances (tinted by the authored colour)', mpt: 1.5 },
  vinyl_shiny: { src: 'acg', id: 'Leather024', note: 'red shiny smooth leatherette (diner and bar booth vinyl)', mpt: 0.4 },
  tile_quarry: { src: 'acg', id: 'Tiles139', note: 'cream checkered floor tile, classic (diners, vestibules, bathrooms)', mpt: 0.6 },
};
const SET = ULTRA ? ULTRA_SLOTS : SLOTS;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function get(url: string): Promise<Buffer> {
  const w = last + 1000 - Date.now(); if (w > 0) await sleep(w); last = Date.now();
  for (let k = 0; k < 4; k++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' }).catch(() => null);
    if (r?.ok) return Buffer.from(await r.arrayBuffer());
    await sleep(2000 * (k + 1));
  }
  throw new Error(`failed ${url}`);
}
const json = async (u: string) => JSON.parse((await get(u)).toString());
const shrink = (src: string, dst: string, size: number, gray = false) =>
  execFileSync('convert', [src, '-resize', `${size}x${size}!`, ...(gray ? ['-colorspace', 'Gray'] : []), '-strip', '-quality', '85', dst]);
/** ORM: R = AO (white if none), G = roughness, B = metalness (0 here; metal slots get a flat 0.8). */
const orm = (ao: string | undefined, rough: string, metal: boolean, dst: string, size: number) =>
  execFileSync('convert', [
    '(', ...(ao ? [ao, '-colorspace', 'Gray', '-resize', `${size}x${size}!`] : ['-size', `${size}x${size}`, 'xc:white']), ')',
    '(', rough, '-colorspace', 'Gray', '-resize', `${size}x${size}!`, ')',
    '(', '-size', `${size}x${size}`, metal ? 'xc:gray80' : 'xc:black', ')',
    '-colorspace', 'sRGB', '-combine', '-strip', '-quality', '90', dst]);

type Maps = { albedo: string; normal: string; rough: string; ao?: string };
const AUTHOR_ACG = 'ambientCG (Lennart Demes and contributors)';

async function fromAmbient(id: string, dir: string): Promise<{ maps: Maps; mpt?: number; authors: string }> {
  const j = await json(`https://ambientcg.com/api/v2/full_json?id=${id}&include=downloadData,dimensionsData`);
  const a = j.foundAssets?.find((x: any) => x.assetId === id); if (!a) throw new Error(`no ambientCG asset ${id}`);
  const dl = a.downloadFolders.default.downloadFiletypeCategories.zip.downloads.find((d: any) => d.attribute === `${RES}-JPG`);
  const zip = path.join(dir, `${id}.zip`); fs.writeFileSync(zip, await get(dl.fullDownloadPath));
  execFileSync('unzip', ['-oq', zip, '-d', dir]);
  const f = (s: string) => { const p = path.join(dir, `${id}_${RES}-JPG_${s}.jpg`); return fs.existsSync(p) ? p : undefined; };
  const albedo = f('Color'), normal = f('NormalGL'), rough = f('Roughness');
  if (!albedo || !normal || !rough) throw new Error(`${id}: missing maps in zip`);
  return { maps: { albedo, normal, rough, ao: f('AmbientOcclusion') }, mpt: a.dimensionX > 0 ? a.dimensionX / 100 : undefined, authors: AUTHOR_ACG };
}

async function fromPolyHaven(id: string, dir: string): Promise<{ maps: Maps; mpt?: number; authors: string }> {
  const info = await json(`https://api.polyhaven.com/info/${id}`), files = await json(`https://api.polyhaven.com/files/${id}`);
  const grab = async (k: string) => {
    const u = files[k]?.[RES.toLowerCase()]?.jpg?.url; if (!u) return undefined;
    const p = path.join(dir, `${id}_${k}.jpg`); fs.writeFileSync(p, await get(u)); return p;
  };
  const albedo = await grab('Diffuse'), normal = await grab('nor_gl'), rough = await grab('Rough'), ao = await grab('AO');
  if (!albedo || !normal || !rough) throw new Error(`${id}: missing maps`);
  return { maps: { albedo, normal, rough, ao }, mpt: info.dimensions?.[0] ? +(info.dimensions[0] / 1000).toFixed(3) : undefined, authors: Object.keys(info.authors ?? {}).join(', ') };
}

async function main() {
  fs.mkdirSync(TMP, { recursive: true });
  const mf = path.join(ROOT, ULTRA ? 'src/interiors/props/texturesUltra.json' : 'src/interiors/props/textures.json');
  const manifest: Record<string, any> = fs.existsSync(mf) && ONLY ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  const today = new Date().toISOString().slice(0, 10);
  for (const [slot, s] of Object.entries(SET)) {
    if (ONLY && !ONLY.includes(slot)) continue;
    const dir = path.join(TMP, slot); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const r = s.src === 'acg' ? await fromAmbient(s.id, dir) : await fromPolyHaven(s.id, dir);
    if (MASTERS) {
      const md = path.join(MASTERS, slot); fs.mkdirSync(md, { recursive: true });
      execFileSync('convert', [r.maps.albedo, '-resize', '2048x2048!', '-strip', path.join(md, 'albedo.png')]);
      execFileSync('convert', [r.maps.normal, '-resize', '2048x2048!', '-strip', path.join(md, 'normal.png')]);
      orm(r.maps.ao, r.maps.rough, slot.startsWith('metal_'), path.join(md, 'orm.png'), 2048);
      console.log(slot, s.id, 'masters 2048'); continue;
    }
    const od = path.join(OUT, slot); fs.rmSync(od, { recursive: true, force: true }); fs.mkdirSync(od, { recursive: true });
    const metal = slot.startsWith('metal_');
    for (const [dirOut, size] of [[od, TEX], [path.join(od, '512'), 512]] as [string, number][]) {
      fs.mkdirSync(dirOut, { recursive: true });
      shrink(r.maps.albedo, path.join(dirOut, 'albedo.jpg'), size);
      shrink(r.maps.normal, path.join(dirOut, 'normal.jpg'), size);
      orm(r.maps.ao, r.maps.rough, metal, path.join(dirOut, 'orm.jpg'), size);
    }
    const files = ['albedo.jpg', 'normal.jpg', 'orm.jpg'].map((n) => `textures/interiors/${slot}/${n}`);
    const bytes = fs.readdirSync(od, { recursive: true }).map(String).filter((n) => n.endsWith('.jpg')).reduce((n, f) => n + fs.statSync(path.join(od, f)).size, 0);
    const url = s.src === 'acg' ? `https://ambientcg.com/a/${s.id}` : `https://polyhaven.com/a/${s.id}`;
    manifest[slot] = {
      files, source: url, assetId: s.id, licence: 'CC0-1.0',
      authorOrSite: s.src === 'acg' ? r.authors : `${r.authors} (Poly Haven)`,
      metresPerTile: r.mpt ?? s.mpt, metresPerTileFrom: r.mpt ? 'asset metadata' : 'estimate',
      note: s.note, bytes, tiers: { 1024: '', 512: '512/' }, layout: 'albedo sRGB, normal OpenGL, orm R=AO G=rough B=metal',
    };
    console.log(slot, s.id, files.length, 'maps', `${(bytes / 1024).toFixed(0)} KiB`);
  }
  if (MASTERS) return;
  const ordered: Record<string, any> = {}; for (const k of Object.keys(SET)) if (manifest[k]) ordered[k] = manifest[k];
  fs.mkdirSync(path.dirname(mf), { recursive: true });
  fs.writeFileSync(mf, JSON.stringify(ordered, null, 1));

  const ledger = Object.entries(ordered).map(([slot, m]) => {
    const lic = m.source.includes('ambientcg') ? 'CC0 1.0 (https://docs.ambientcg.com/license/)' : 'CC0 1.0 (https://polyhaven.com/license)';
    return `| ${slot} | ${m.assetId} | ${m.source} | ${lic} | ${today} | public/textures/interiors/${slot}/ | ${m.authorOrSite} (no attribution required) |`;
  });
  const L = path.join(ROOT, 'docs/licenses/ASSETS.md');
  let txt = fs.existsSync(L) ? fs.readFileSync(L, 'utf8') : '# Third-party assets ledger (FREE_ASSETS.md licence gate)\n\nOne section per workstream. Every shipped third-party file is listed with its source, licence, date checked, files and attribution.\n';
  const head = ULTRA ? '## Interiors: Ultra-tier surface textures (tools/interiors/fetchTextures.ts --set ultra)' : '## Interiors: surface textures (tools/interiors/fetchTextures.ts)';
  const sect = `${head}\n\n| Key | Asset | Source | Licence | Checked | Files | Authors / attribution |\n|---|---|---|---|---|---|---|\n${ledger.join('\n')}\n`;
  const i = txt.indexOf(head);
  if (i >= 0) { const j = txt.indexOf('\n## ', i + head.length); txt = txt.slice(0, i) + sect + (j >= 0 ? txt.slice(j + 1) : ''); } else txt = txt.trimEnd() + '\n\n' + sect;
  fs.writeFileSync(L, txt);
}
main().catch((e) => { console.error(e); process.exit(1); });
