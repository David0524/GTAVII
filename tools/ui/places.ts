/**
 * Builds public/data/ui/places.json: every place the map can ever reveal.
 *   npx tsx tools/ui/places.ts
 * Sources, in order:
 *   1. narrative content/places.json + content/cast/leads.json (story places, lead homes). Read from
 *      ./content if present, else from the narrative branch via `git show` (until it merges).
 *   2. subway entrances from the city chunks (public/data/chunks), grouped into stations.
 *   3. narrative content/ui/map_shops.json: 24 true everyday places (no generated stand-ins since December 25).
 *   4. payphones and call boxes from public/data/furniture.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { StreetIndex, shortStreet, normaliseStreet, type StreetRec } from '../../src/ui/map/grid';
import type { Place, PlacesFile, Category } from '../../src/ui/map/places';
import { decodeIndex } from '../../src/interiors/indexFormat';
import { readChunk } from '../../src/shared/chunkFormat';
import { PLAYABLE, edgeDistance } from '../../src/shared/bounds';

const ROOT = path.resolve(import.meta.dirname, '../..');
const NARRATIVE = 'origin/claude/sharp-maxwell-jnb6hr';
/** Narrative's branch is the source of truth for content/ (this branch's copy can be stale until merges); local file as fallback. */
function content(rel: string): string | null {
  try { return execSync(`git show ${NARRATIVE}:content/${rel}`, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }); } catch { /* offline: use the local copy */ }
  const p = path.join(ROOT, 'content', rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
}

const streets = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/streets.json'), 'utf8')) as StreetRec[];
const idx = new StreetIndex(streets);
const places: Place[] = [];
const warn: string[] = [];

const inside = (x: number, z: number, m = 40) => edgeDistance(x, z) > m;
function addressOf(x: number, z: number): string {
  const s = idx.nearest(x, z, (r) => /Street$/.test(r.n)), a = idx.nearest(x, z, (r) => /Avenue|Broadway/.test(r.n));
  return s.d < a.d ? `${shortStreet(s.name)} nr ${shortStreet(a.name)}` : `${shortStreet(a.name)} nr ${shortStreet(s.name)}`;
}

// ------------------------------------------------------------ 1. narrative
/** narrative's per-place `discovery` field (content/places.json) -> catalogue reveal rules. Homes stay
 *  known from the start for their own lead (HOMES_AND_CARS) whatever the field says. */
interface NarrDiscovery { notify?: 'silent' | 'toast'; notifyWhy?: string; notifyLine?: string; via?: string[]; sightM?: number; shady?: boolean; hiddenUntilIntroduced?: boolean; tipFrom?: string[]; mission?: string; note?: string }
function narrativeDiscovery(d: NarrDiscovery | undefined, fallback: Place['reveal']): Pick<Place, 'reveal' | 'sightM' | 'shady'> {
  if (!d?.via?.length || fallback.includes('start')) return { reveal: fallback, sightM: 35 };
  const map: Record<string, Place['reveal'][number]> = { landmark: 'sight', sight: 'sight', tip: 'tip', overheard: 'overheard', newspaper: 'news', news: 'news', card: 'card', mission: 'mission', call: 'call', enter: 'enter' };
  const hidden = !!(d.shady || d.hiddenUntilIntroduced);
  const reveal = [...new Set(d.via.map((v) => map[v]).filter(Boolean))].filter((v) => !(hidden && v === 'sight'));
  if (!reveal.includes('mission')) reveal.push('mission');
  return { reveal, sightM: d.sightM ?? (d.via.includes('landmark') ? 60 : 35), shady: hidden || undefined };
}
const KIND: Record<string, Category> = {
  landmark: 'landmark', sro: 'mission', precinct: 'police', bar: 'bar', residence: 'mission', office: 'mission', diner: 'food',
  garage: 'garage', loft: 'mission', restaurant: 'food', cafe: 'food', shop: 'shop', stand: 'service',
};
// kind 'interior' on its own (no place at its door) stays a mission-category pin that's found on entry
const np = content('places.json');
const leads = JSON.parse(content('cast/leads.json') ?? '[]') as { id: string; name: string; home: string }[];
const homes = new Map(leads.map((l) => [l.home, l]));
if (np) {
  for (const p of (JSON.parse(np) as { places: { id: string; name: string; at: string; world?: [number, number]; between?: string[]; side?: string; kind: string; invented: boolean; discovery?: NarrDiscovery }[] }).places) {
    const at: [number, number] | null | undefined = p.world ?? idx.resolve(p.at, p.between, p.side);
    if (!at) { warn.push(`unresolved narrative place ${p.id} "${p.at}"`); continue; }
    const lead = homes.get(p.id);
    // an interior at the same spot as a narrative place (Grand Central's concourse) is not a second pin:
    // walking in becomes that place's 'enter' channel
    if (p.kind === 'interior') {
      const host = places.find((q) => q.source === 'narrative' && Math.hypot(q.x - at[0], q.z - at[1]) < 25);
      if (host) { if (!host.reveal.includes('enter')) host.reveal.push('enter'); continue; }
    }
    const cat: Category = lead ? 'home' : KIND[p.kind] ?? 'mission';
    const name = p.name.replace(/\s*\(.*?\)\s*/g, ' ').trim();
    places.push({
      id: p.id, name, cat, x: +at[0].toFixed(1), z: +at[1].toFixed(1),
      address: p.between ? `${shortStreet(normaliseStreet(p.at))}, ${shortStreet(normaliseStreet(p.between[0]))}–${shortStreet(normaliseStreet(p.between[1]))}` : p.at.split('&').map((s) => shortStreet(normaliseStreet(s))).join(' & '),
      ...narrativeDiscovery(p.discovery, lead ? ['start'] : cat === 'landmark' ? ['sight', 'mission'] : ['mission', 'tip', 'enter', 'sight']),
      lead: lead?.id, source: 'narrative',
      ...(p.discovery?.notify === 'toast' ? { notify: 'toast' as const, ...(p.discovery.notifyLine ? { notifyLine: p.discovery.notifyLine } : {}) } : {}),
      blurb: lead ? `${lead.name.replace(/“.*?”\s*/, '')} lives here.` : undefined,
    });
  }
} else warn.push('narrative places.json not found');
// a place whose room is built is marked before that room's own street door, not where its address falls in the block (Lisle's office: 17 m from it, and once across Fifth)
{
  const rooms = decodeIndex(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/interiors/index.json'), 'utf8')), () => undefined).buildings.flatMap((b) => b.units), OUT = 1.9;
  for (const p of places) {
    const u = rooms.find((q) => q.id === `interior.${p.id.replace(/^(loc|interior)\./, '')}`); if (!u?.door) continue;
    const x = u.ox + u.ux * u.door.t - u.nx * OUT, z = u.oz + u.uz * u.door.t - u.nz * OUT, d = Math.hypot(x - p.x, z - p.z); if (d < 4 || d > 60) { if (d > 60) warn.push(`${p.id}: its room's door is ${d.toFixed(0)} m off, at (${x.toFixed(1)}, ${z.toFixed(1)}); left at its address`); continue; }
    console.log(`door: ${p.id} moved ${d.toFixed(0)} m to (${x.toFixed(1)}, ${z.toFixed(1)})`); p.x = +x.toFixed(1); p.z = +z.toFixed(1);
  }
}

// ------------------------------------------------------------ 2. subway entrances from chunks
const world = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world.json'), 'utf8'));
const ents: [number, number][] = [], doorsOf = new Map<number, [number, number][]>();
for (const c of world.chunks as { i: number; j: number }[]) {
  const f = path.join(ROOT, 'public/data/chunks', `${c.i}_${c.j}.bin`);
  if (!fs.existsSync(f)) continue;
  const buf = fs.readFileSync(f);
  const d = readChunk(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const ox = (c.i + 0.5) * world.chunkSize, oz = (c.j + 0.5) * world.chunkSize; // POIs are local to the chunk's centre (they were 100 m out both ways)
  for (const p of d.pois) if (p.kind === 2) ents.push([ox + p.x, oz + p.z]);
  for (const q of d.doors) doorsOf.set(q.buildingId, [...(doorsOf.get(q.buildingId) ?? []), [ox + q.x, oz + q.z]]);
}
// cluster entrances within 140 m into stations
const stations: { pts: [number, number][] }[] = [];
for (const e of ents) {
  if (!inside(e[0], e[1], 20)) continue;
  const s = stations.find((st) => st.pts.some((q) => Math.hypot(q[0] - e[0], q[1] - e[1]) < 140));
  if (s) s.pts.push(e); else stations.push({ pts: [e] });
}
stations.forEach((st, si) => {
  const cx = st.pts.reduce((s, p) => s + p[0], 0) / st.pts.length, cz = st.pts.reduce((s, p) => s + p[1], 0) / st.pts.length;
  const sn = idx.nearest(cx, cz, (r) => /Street$/.test(r.n)).name;
  // a station is named for its street, not for the middle of its entrances (42nd St's run from 40th to 43rd)
  const near = Number(sn.match(/(\d+)/)?.[1] ?? 0), num = [14, 18, 23, 28, 34, 42].reduce((p, q) => (Math.abs(q - near) < Math.abs(p - near) ? q : p));
  st.pts.forEach((p, k) => places.push({
    id: `ui.subway.${si}.${k}`, name: `${num} St station`, cat: 'subway', x: +p[0].toFixed(1), z: +p[1].toFixed(1), address: addressOf(p[0], p[1]),
    blurb: 'Token 35¢. Stairs down to the mezzanine.', reveal: ['sight', 'enter', 'tip'], sightM: 45, source: 'chunks',
  }));
});

// ------------------------------------------------------------ 3. narrative's everyday places (content/ui/map_shops.json): true shops, rooms and signs, no stand-ins
const clock = (h: string) => { const [a, b] = h.split(':').map(Number); return a % 24 === 0 && !b ? 'midnight' : `${a % 12 || 12}${b ? `:${String(b).padStart(2, '0')}` : ''} ${a % 24 < 12 ? 'AM' : 'PM'}`; };
const shops = JSON.parse(content('ui/map_shops.json') ?? '{"places":[],"notes":{}}') as { places: { id: string; source: string; cat: Category; name: string; at: string; note?: string; reveal?: Place['reveal']; hours?: [string, string]; shady?: boolean; mapIds?: number[] }[]; notes: Record<string, string> };
if (!shops.places.length) warn.push('content/ui/map_shops.json not found');
for (const p of places) if (shops.notes[p.id] && !p.lead) p.blurb = shops.notes[p.id];
for (const q of shops.places) {
  const corner = idx.resolve(q.at), at = corner && ((q.mapIds ?? []).flatMap((id) => doorsOf.get(id) ?? []).sort((a, b) => Math.hypot(a[0] - corner[0], a[1] - corner[1]) - Math.hypot(b[0] - corner[0], b[1] - corner[1]))[0] ?? corner); if (!at) { warn.push(`unresolved shop ${q.id} "${q.at}"`); continue; }
  places.push({ id: q.id, name: q.name, cat: q.cat, x: +at[0].toFixed(1), z: +at[1].toFixed(1), address: q.at.split('&').map((t) => shortStreet(normaliseStreet(t.trim()))).join(' & '), blurb: q.note, reveal: q.shady ? (q.reveal ?? ['tip']) : [...new Set([...(q.reveal ?? ['sight']), 'enter' as const])],
    sightM: q.shady ? 0 : 35, shady: q.shady, hours: q.hours ? (q.hours[0] === '00:00' && q.hours[1] === '24:00' ? '24 hours' : `${clock(q.hours[0])} – ${clock(q.hours[1])}`) : undefined, stands: q.source, ...(/^(biz|shopsign)\./.test(q.source) ? { front: true as const } : {}), source: 'narrative' });
}
// ------------------------------------------------------------ 4. payphones and call boxes where they stand on the street (public/data/furniture.json), one within 90 m of the next
const items = (JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/furniture.json'), 'utf8')) as { items: [string, number, number, number][] }).items;
for (const [kind, name, blurb] of [['payphone', 'Payphone', '10¢ a call. Contacts and jobs ring through here.'], ['callbox', 'Police call box', 'Red post with a handset. Witnesses run to these to report you.']] as const) {
  const seen: [number, number][] = [];
  for (const [k, x, z] of items) { if (k !== kind || !inside(x, z, 0) || seen.some((q) => Math.hypot(q[0] - x, q[1] - z) < 90)) continue; seen.push([x, z]); places.push({ id: `ui.${kind}.${seen.length - 1}`, name, cat: kind, x: +x.toFixed(1), z: +z.toFixed(1), address: addressOf(x, z), blurb, reveal: ['sight'], sightM: 22, source: 'chunks' }); }
}

const out: PlacesFile = { format: 't74-ui-places', version: 1, generatedFrom: ['content/places.json', 'content/cast/leads.json', 'content/ui/map_shops.json', 'public/data/chunks (subway)', 'public/data/furniture.json'], places };
const dir = path.join(ROOT, 'public/data/ui');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'places.json'), JSON.stringify(out));
const by = places.reduce<Record<string, number>>((m, p) => ((m[p.cat] = (m[p.cat] ?? 0) + 1), m), {});
console.log(`places: ${places.length}`, by, `stations: ${stations.length}`);
for (const w of warn) console.warn('WARN', w);
void PLAYABLE;
