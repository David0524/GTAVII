/**
 * Build step: a small first file for every large streamed texture, so the picture starts from a few MB and the full
 * file follows (src/render/Textures.ts). KTX2 keeps each mip level on its own, so <base>.first.ktx2 is the full file's own
 * levels of FIRST px and below, bit for bit: no re-encoding, no quality question. What a surface shows from far enough
 * away that it samples those levels is identical with either file.
 * Also writes textures/first.json, one list of every base's kind, tiers and first size: the loader then asks for no
 * per-texture .json (143 requests to first control before).
 * Generated and gitignored; without them the loader works as before.
 *
 *   npx tsx tools/load/first.ts [--public public]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import { read, write, type KTX2Container } from 'ktx-parse';

/** px of the first file by folder; the first match wins. Faces and garments are seen close up in the opening: not split, but for his
 *  largest maps, whose first files are still 1024 (characters, 12-24), and what passers-by wear (512 shows every pixel from 5 m on). */
export const FIRST: [string | RegExp, number][] = [
  ['textures/exteriors/signs/', 512], // lettering
  ['textures/streets/cover_', 128], // 22 of them, and the opening looks down from a roof while the full ones come
  ['characters/rb/lead_teddy_ict_a_n', 1024], ['characters/rb/lead_teddy_ict_a_o', 1024], // his color map has its own rule (characters, 25 Dec)
  ['textures/exteriors/', 256], ['textures/materials/', 256], ['textures/streets/', 256], ['vegetation/tex/', 256], ['vehicles/ktx2/', 256], ['characters/rbh/', 512], ['characters/rbg/mh_teddy_khaki_n', 1024],
  // passers-by's clothes, ten sets of them near the opening: 7 MB of normal maps while the card was up (crowd step, dbb4769f0)
  [/^characters\/rbg\/mh_(h_|women_|nick_navy|uniform_).*_n$/, 512], [/^characters\/rbg\/mh_(h_|women_|nick_navy|uniform_).*_c$/, 1024],
];

/** Low shows these at 256 px, taken from the 512 file (main.ts setTextureCap): <base>.low.ktx2 is that file's own levels of 256 and
 *  below. Not the first file: its levels come down from 2048 in more steps and are a little softer. */
export const LOW: { in: string[]; not: string[] } = { in: ['textures/exteriors/', 'textures/materials/', 'textures/streets/cover_', 'vegetation/'], not: ['textures/exteriors/signs/'] };

/** Largest tier worth sending, where a larger one is never sampled. A texture's level 0 is used only when one screen pixel covers
 *  less than one of its texels: nearer than (screen px per metre at 1 m) / (texels per metre). At 1440p and 60 degrees that is
 *  1247 px: rubber (9 repeats a metre, vehicles/gen/materials.ts) needs its 2048 within 7 cm, 1024 within 14 cm; leather
 *  (5 to 6 a metre) 2048 within 12 cm, 1024 within 24 cm. */
export const MAX: Record<string, number> = { 'vehicles/ktx2/rubber': 1024, 'vehicles/ktx2/leather': 1024 };

/** The container without its mip levels larger than px. null when nothing would be dropped. */
export function firstLevels(c: KTX2Container, px: number): KTX2Container | null {
  const long = Math.max(c.pixelWidth, c.pixelHeight);
  let drop = 0; while ((long >> drop) > px && drop < c.levels.length - 1) drop++;
  if (!drop || c.layerCount > 1 || c.faceCount > 1) return null;
  const g = c.globalData;
  return { ...c, pixelWidth: Math.max(1, c.pixelWidth >> drop), pixelHeight: Math.max(1, c.pixelHeight >> drop), levelCount: c.levels.length - drop, levels: c.levels.slice(drop), globalData: g ? { ...g, imageDescs: g.imageDescs.slice(drop) } : g };
}

/** Rooms' surface maps (interiors/runtime/surfaceTextures.ts) travel as JPEG: a 256 px copy of each 512 one to start from, 5 MB -> 1.3 on
 *  Ultra. Seen from the street, 5 m off and more, 256 texels a metre are all a 1440p picture shows; the 1024 ones follow. */
export function buildRoomFirst(pub: string, ffmpeg: string | null) {
  const dir = path.join(pub, 'textures/interiors'), slots: string[] = []; if (!ffmpeg || !fs.existsSync(dir)) return slots;
  for (const slot of fs.readdirSync(dir)) {
    const from = path.join(dir, slot, '512'); if (!fs.existsSync(from)) continue; const to = path.join(dir, slot, '256'); fs.mkdirSync(to, { recursive: true }); let ok = true;
    for (const f of fs.readdirSync(from).filter((x) => x.endsWith('.jpg'))) {
      const a = path.join(from, f), b = path.join(to, f); if (fs.existsSync(b) && fs.statSync(b).mtimeMs >= fs.statSync(a).mtimeMs) continue;
      try { execFileSync(ffmpeg, ['-v', 'error', '-y', '-i', a, '-vf', 'scale=256:256:flags=area', '-q:v', '3', b]); } catch { ok = false; fs.rmSync(b, { force: true }); }
    }
    if (ok) slots.push(slot);
  }
  return slots;
}

export function buildFirst(pub: string, rooms: string[] = []) {
  const bases: Record<string, { k: string; t: number[]; f?: number; l?: number }> = {}; let from = 0, to = 0, n = 0;
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(path.join(pub, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) { walk(rel); continue; }
      if (!e.name.endsWith('.json')) continue;
      let m: { kind?: string; tiers?: number[] }; try { m = JSON.parse(fs.readFileSync(path.join(pub, rel), 'utf8')); } catch { continue; }
      if (!m?.kind || !m.tiers?.length) continue;
      const base = rel.replace(/\.json$/, ''), cap = MAX[base] ?? Infinity, tiers = m.tiers.filter((t) => t <= cap), rec: (typeof bases)[string] = { k: m.kind, t: tiers };
      const px = FIRST.find(([p]) => (typeof p === 'string' ? base.startsWith(p) : p.test(base)))?.[1];
      // cut from the largest tier up to 2048 (what High and Ultra load): the two files share their levels exactly
      const top = Math.max(...tiers.filter((t) => t <= 2048));
      const src = path.join(pub, `${base}.${top}.ktx2`);
      if (px && top > px && fs.existsSync(src)) {
        const buf = fs.readFileSync(src), cut = firstLevels(read(buf), px);
        if (cut) { const out = write(cut, { keepWriter: true }); fs.writeFileSync(path.join(pub, `${base}.first.ktx2`), out); rec.f = px; from += buf.length; to += out.length; n++; }
      }
      const small = path.join(pub, `${base}.512.ktx2`);
      if (LOW.in.some((p) => base.startsWith(p)) && !LOW.not.some((p) => base.startsWith(p)) && fs.existsSync(small)) {
        const cut = firstLevels(read(fs.readFileSync(small)), 256); if (cut) { fs.writeFileSync(path.join(pub, `${base}.low.ktx2`), write(cut, { keepWriter: true })); rec.l = 1; }
      }
      bases[base] = rec;
    }
  };
  for (const d of ['textures', 'vegetation', 'vehicles', 'characters']) if (fs.existsSync(path.join(pub, d))) walk(d);
  for (const slot of rooms) bases[`textures/interiors/${slot}`] = { k: 'color', t: [], f: 256 };
  fs.writeFileSync(path.join(pub, 'textures/first.json'), JSON.stringify(bases));
  return { n, from, to, bases: Object.keys(bases).length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const i = process.argv.indexOf('--public'), pub = path.resolve(i > 0 ? process.argv[i + 1] : path.join(import.meta.dirname, '../../public')), rooms = buildRoomFirst(pub, ffmpegPath as unknown as string | null), r = buildFirst(pub, rooms);
  console.log(`[first] ${r.n} first files, ${(r.from / 1e6).toFixed(1)} -> ${(r.to / 1e6).toFixed(1)} MB; ${r.bases} textures listed, ${rooms.length} rooms' materials at 256`);
}
