/**
 * Writes src/world/houseIds.json: which houses the city has. Fronts are made for a house by its id (exteriors' `gameId`), and one whose house was
 * taken away or replaced would stand inside the new one; src/world/goneFronts.ts leaves it out. Runs with data:shapes and data:graft.
 * `gone`: ids up to the city record's last one that no tile holds, as [first, last]; `added`: houses above it (research, 900000 and up).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readChunk } from '../../../src/shared/chunkFormat';

export interface HouseIds { last: number; gone: [number, number][]; added: number[] }
export function houseIds(dir: string): HouseIds {
  const have = new Set<number>();
  for (const f of fs.readdirSync(dir)) { if (!f.endsWith('.bin')) continue; const b = fs.readFileSync(path.join(dir, f)); for (const h of readChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).buildings) have.add(h.id); }
  const own = [...have].filter((i) => i < 900000), last = own.reduce((a, b) => Math.max(a, b), 0), gone: [number, number][] = [];
  for (let i = 1; i <= last; i++) if (!have.has(i)) { const g = gone.at(-1); if (g && g[1] === i - 1) g[1] = i; else gone.push([i, i]); }
  // houses on lots the map has empty, which only their fronts bring (exteriors' north_massing.json, "new"): nothing of the map stands there that they could be inside of
  const brought = path.resolve(dir, '../../../docs/exteriors/north_massing.json'); if (fs.existsSync(brought)) for (const b of (JSON.parse(fs.readFileSync(brought, 'utf8')) as { buildings: { building: number; new?: boolean }[] }).buildings) if (b.new) have.add(b.building);
  return { last, gone, added: [...have].filter((i) => i >= 900000).sort((a, b) => a - b) };
}
export const OUT = path.resolve(import.meta.dirname, '../../../src/world/houseIds.json');
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const h = houseIds(path.resolve(import.meta.dirname, '../../../public/data/chunks'));
  fs.writeFileSync(OUT, JSON.stringify(h) + '\n'); console.log(`house ids: ${h.gone.reduce((a, [x, y]) => a + y - x + 1, 0)} of ${h.last} gone, ${h.added.length} added`);
}
