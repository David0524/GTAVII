/**
 * Every indoor step of the story against the room the build really has (headless; oversight, 23 Dec: Feld's loft was a bare
 * stairwell and "passed" by its name). For each scene, fight, wait, photo and entry: does the room exist, how big is it, on
 * which level, does it have furniture places, and does each person staged with a `slot` find it there?
 *   run from a checkout that has interiors' rooms and narrative's content:  npx tsx <path>/roomCheck.ts [main|side|all]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const W = process.cwd(), imp = (f: string) => import(pathToFileURL(path.join(W, f)).href), read = (f: string) => JSON.parse(fs.readFileSync(path.join(W, f), 'utf8'));
const { decodeIndex } = await imp('src/interiors/indexFormat.ts'), { buildInterior } = await imp('src/interiors/build.ts'), { HERO_CHILDREN } = await imp('src/interiors/heroChildren.ts');
interface Cell { name: string; unit?: string; level?: number; variant?: unknown; box: number[] }
interface Slot { role: string; x: number; y: number; z: number; pose?: string }
const idx = decodeIndex(read('public/data/interiors/index.json'), () => undefined), units = new Map<string, { b: unknown; u: { id: string } }>();
for (const b of idx.buildings) for (const u of b.units) if (u.id.startsWith('interior.')) units.set(u.id, { b, u });
const built = new Map<string, { cells: Cell[]; slots: Slot[] } | null>(), build = (id: string) => { if (!built.has(id)) { const e = units.get(id); built.set(id, e ? buildInterior({ unit: e.u, building: e.b, quality: 'low', ring: null, street: '' }) : null); } return built.get(id)!; };
const addresses = new Map<string, string>(read('content/interiors.json').interiors.map((i: { id: string; address: string }) => [i.id, i.address]));

/** what is wrong with a room for a scene with these people; [] = nothing */
function room(id: string, people: { who: string; slot?: string }[], scene: boolean) {
  const parent = HERO_CHILDREN[id] ?? id, B = build(parent); if (!B) return { faults: ['no such unit'], text: 'NOT BUILT' };
  const own = B.cells.filter((c) => !c.variant && (c.unit === id || c.name === id)), cells = own.length ? own : parent === id ? B.cells.filter((c) => !c.variant && !c.unit) : []; if (!cells.length) return { faults: ['no cell carries it'], text: 'NO CELL' };
  const area = (c: Cell) => (c.box[3] - c.box[0]) * (c.box[5] - c.box[2]), big = cells.reduce((a, b) => (area(b) > area(a) ? b : a)), inside = (s: Slot, c: Cell) => s.x >= c.box[0] - 0.1 && s.x <= c.box[3] + 0.1 && s.z >= c.box[2] - 0.1 && s.z <= c.box[5] + 0.1 && s.y >= c.box[1] - 0.6 && s.y <= c.box[4];
  // a unit that is a whole building: its story is on the level where its own people have their places. Places every building has (its stoop, the
  // roof) are nobody's: the stairwell that passed as Feld's loft had just those two
  const slots = B.slots.filter((s) => !/^(resident_stoop|sunbather|sleeper|vehicle_on_lift)$/.test(s.role) && cells.some((c) => inside(s, c))), named = slots.filter((s) => people.some((p) => p.slot === s.role || p.who.replace(/^(char|npc)\./, '') === s.role)), levels = (named.length ? named : slots).map((s) => s.y).sort((a, b) => a - b), faults: string[] = [], up = levels.length ? levels[levels.length >> 1] : big.box[1], floor = /(\d+)(st|nd|rd|th)[ -]floor/i.exec(addresses.get(id) ?? '');
  if (area(big) < 12) faults.push(`only ${area(big).toFixed(0)} m2`); if (scene && !slots.length) faults.push('no furniture places'); if (floor && Number(floor[1]) > 1 && up < 2.5) faults.push(`says ${floor[0]}, its people's places are at street level`);
  for (const p of people) if (p.slot && !slots.some((s) => s.role === p.slot)) faults.push(`no place '${p.slot}' for ${p.who.replace('char.', '')}`);
  return { faults, text: `${big.name}, ${area(big).toFixed(0)} m2, ${slots.length} places, story at ${up.toFixed(1)} m` };
}
const what = process.argv[2] ?? 'main', staging = new Map<string, { place?: string; mode?: string; people?: { who: string; slot?: string }[] }>(read('content/scene_staging.json').scenes.map((s: { mission: string; objective: string }) => [`${s.mission}#${s.objective}`, s]));
let n = 0, bad = 0; const seen = new Set<string>(), list = (d: string) => fs.readdirSync(path.join(W, 'content', d)).filter((f) => f.endsWith('.json')).map((f) => read(`content/${d}/${f}`)).filter((m) => m.objectives);
for (const m of [...(what !== 'side' ? list('missions') : []), ...(what !== 'main' ? list('side') : [])].sort((a, b) => (a.number ?? 99) - (b.number ?? 99))) {
  let inn: string | null = m.start?.marker?.startsWith('interior.') ? m.start.marker : m.start?.at?.startsWith?.('interior.') ? m.start.at : null;
  for (const o of m.objectives) {
    const st = staging.get(`${m.id}#${o.id}`), own = o.marker ?? o.at ?? o.to ?? (o.type === 'enter_interior' ? undefined : o.place), scene = ['dialogue', 'combat', 'wait', 'photo'].includes(o.type); if (o.type === 'enter_interior') inn = own; else if (!scene) inn = own?.startsWith?.('interior.') ? own : null;
    const id = own ?? st?.place ?? (scene ? inn : null); if (scene && id && !id.startsWith('interior.')) inn = null; if (!id?.startsWith('interior.')) continue; n++; seen.add(id);
    const r = room(id, st?.mode === 'voice' ? [] : st?.people ?? [], o.type === 'dialogue');
    // the very room a step names has to be a cell of that place (M23 o7 named Herald Square's platform for Penn's, and its fight never began)
    if (o.room) { const parent = HERO_CHILDREN[id] ?? id, B = build(parent); if (B && !B.cells.some((c) => c.name === o.room || c.unit === o.room)) r.faults.push(`names a room '${o.room}' that is not there`); }
    if (r.faults.length) { bad++; console.log(`${m.number ? `M${m.number}` : m.id.replace('mission.', '')} ${o.id} ${o.type}  ${id.slice(9)}: ${r.faults.join('; ')}  [${r.text}]`); }
  }
}
console.log(`${n} indoor steps in ${seen.size} rooms: ${n - bad} have the room they need, ${bad} do not`); process.exitCode = bad ? 1 : 0;
