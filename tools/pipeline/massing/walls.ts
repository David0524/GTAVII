/**
 * What recorded houses are made of, into the city's tiles (section WALL, read in src/shared/chunkFormat.ts).
 *   npm run data:walls                                  writes massing/walls/recorded.json into public/data/chunks; nothing else in a tile changes
 *   npx tsx tools/pipeline/massing/walls.ts --read <commit of building-research-74> <commit of building-research-74-west>
 *                                                       reads the records again and rewrites that file first (walls/by_hand.json wins)
 * The family of each wall (tan, brown, white, red, gray, banded, glass) is research's, docs/research/buildings/WALLS.json; only its sure ones count.
 * Here the words of the record say whether white and gray mean stone or brick, and whether a pale stone base stands below.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Wall, WALL_COLORS } from '../../../src/shared/wallKinds';
import { join, parts } from './tileParts';

const COUNT: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
/** kind of wall from research's family and the words of the record */
export function wallOf(family: string, words: string): number {
  const w = words.toLowerCase(), first = (re: RegExp) => { const m = w.search(re); return m < 0 ? Infinity : m; };
  // where both are named, the one named first is the wall ("Tan brick with stone trim", "Limestone front, brick sides")
  const brick = first(/brick/), stone = first(/limestone|marble|terra ?cotta|sandstone|granite|stone (front|block|face|fa[cç]ade|loft|building|wall)|(gray|grey|white|pale|light|cream) stone/);
  switch (family) {
    case 'red': return Wall.RedBrick;
    case 'brown': return /brownstone/.test(w) && first(/brownstone/) < brick ? Wall.Brownstone : Wall.BrownBrick;
    case 'tan': return Wall.TanBrick;
    case 'white': return stone < brick || brick === Infinity ? Wall.PaleStone : Wall.WhiteBrick;
    case 'gray': return stone < brick || brick === Infinity ? Wall.GrayStone : Wall.GrayBrick;
    case 'glass': return Wall.Glass;
    case 'banded': return Wall.Ribbon;
    default: return Wall.None;
  }
}
/** floors of a pale stone base under a brick wall, 0 where the record names none */
export function baseOf(kind: number, words: string): number {
  if (kind < Wall.RedBrick || kind > Wall.GrayBrick) return 0;
  const m = words.toLowerCase().match(/(?:light|pale|white|cream|lime|gray|grey|buff)[- ]?(?:gray |cream )?stone base(?: of (?:about )?(\w+)[- ]stor|[^.;]{0,24}?(\w+)[- ]stor)?|(\w+)[- ]stor(?:e?y|ies|eys) (?:light |pale |white |cream )?(?:lime)?stone base/);
  if (!m) return 0; const n = m[1] ?? m[2] ?? m[3]; return COUNT[n] ?? (/^[1-6]$/.test(n ?? '') ? +n : 2);
}

type Table = Record<string, [kind: number, base: number]>;
export function section(ids: readonly number[], table: Table): Buffer | undefined {
  const has = ids.filter((id) => table[id]); if (!has.length) return undefined;
  const b = Buffer.alloc(4 + has.length * 8); b.writeUInt32LE(has.length, 0);
  has.forEach((id, k) => { const [kind, base] = table[id], o = 4 + k * 8; b.writeUInt32LE(id, o); b.writeUInt8(kind | base << 4, o + 4); WALL_COLORS[kind].forEach((c, q) => b.writeUInt8(Math.round(c * 255), o + 5 + q)); });
  return b;
}
/** ids of the houses in a tile's BLDG payload */
export function idsIn(p: Buffer): number[] {
  const out: number[] = []; let o = 4;
  for (let k = p.readUInt32LE(0); k > 0; k--) { out.push(p.readUInt32LE(o)); let r = p.readUInt16LE(o + 14); o += 16; for (; r > 0; r--) o += 2 + p.readUInt16LE(o) * 4; }
  return out;
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const root = path.resolve(import.meta.dirname, '../../..'), FILE = path.join(import.meta.dirname, 'walls/recorded.json'), at = process.argv.indexOf('--read');
  if (at > 0) {
    const git = (...a: string[]) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 28 }).toString(), DIR = 'docs/research/buildings', words = new Map<number, string>();
    const [east, west] = process.argv.slice(at + 1);
    for (const c of [east, west]) for (const f of git('ls-tree', '-r', '--name-only', c, DIR).split('\n').filter((n) => /\/\d+\.json$/.test(n))) {
      const d = JSON.parse(git('show', `${c}:${f}`)), list = Array.isArray(d) ? d : d.buildings ?? d.lots ?? [];
      for (const x of list) for (const id of String(x.gameId ?? '').match(/\d+/g) ?? []) words.set(+id, `${words.get(+id) ?? ''} ${typeof x.front === 'string' ? x.front : JSON.stringify(x.front ?? '')}`);
    }
    const t: Table = {};
    for (const x of JSON.parse(git('show', `${east}:${DIR}/WALLS.json`)) as { id: number; wall: string; sure: boolean }[]) { if (!x.sure) continue; const w = words.get(x.id) ?? '', k = wallOf(x.wall, w); if (k) t[x.id] = [k, baseOf(k, w)]; }
    const hand = path.join(import.meta.dirname, 'walls/by_hand.json'); if (fs.existsSync(hand)) for (const [id, v] of Object.entries(JSON.parse(fs.readFileSync(hand, 'utf8')).walls as Table)) t[id] = v;
    fs.writeFileSync(FILE, `{"note": "written by walls.ts --read ${east} ${west}; id: [kind (src/shared/wallKinds.ts), floors of a pale stone base]", "walls": {\n${Object.entries(t).map(([id, v]) => `"${id}": ${JSON.stringify(v)}`).join(',\n')}\n}}\n`);
  }
  const table = JSON.parse(fs.readFileSync(FILE, 'utf8')).walls as Table, dir = path.join(root, 'public/data/chunks'), seen = new Set<number>(), kinds: Record<number, number> = {}; let changed = 0, based = 0;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.bin'))) {
    const b = fs.readFileSync(path.join(dir, f)), p = parts(b), ids = idsIn(p.get('BLDG')!), s = section(ids, table);
    for (const id of ids) if (table[id] && !seen.has(id)) { seen.add(id); kinds[table[id][0]] = (kinds[table[id][0]] ?? 0) + 1; if (table[id][1]) based++; }
    if (s) p.set('WALL', s); else p.delete('WALL');
    const out = join(p); if (!out.equals(b)) { fs.writeFileSync(path.join(dir, f), out); changed++; }
  }
  console.log(`walls: ${seen.size} houses in ${changed} changed tiles, ${based} with a stone base, by kind ${JSON.stringify(kinds)}; not in the city data: ${Object.keys(table).filter((id) => !seen.has(+id)).join(', ') || 'none'}`);
}
