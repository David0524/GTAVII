import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { decodeIndex } from '../src/interiors/indexFormat'; import { buildInterior } from '../src/interiors/build'; import { CHILD_WORDS, isPersonRole } from '../src/sim/occupancy';

/** Places the crowd simulation leaves empty on purpose: written characters and spots a scene fills (named after the person or the place). */
const STORY = /^(copier|abe_melnick|royce_tackett|perla_\w+|kye_guest|teddy_arce|fur_sewer|corwin_(mailboxes|elevator)|marcus_service_door|ruth_calloway|resident_(delphine|carmen|nick|odessa|hollis)|carl_mayhew|whitlock|jung_ho_baek|mi_sook_baek|baek_\w+|gus|boiler_\w+|mover_(one|two)|hollis_bed|street_stair_landing|passage_\w+|night_photo_editor|kallis|vault_\w+|nick_\w+|eleni_desk|bandleader|the_commodore|augustus_kitt|sam_feld|carmen_\w+|dwayne_freight|house_(lou|albertine)|screening_\w+|yiannis_doukas|kafeneio_owner|mayhew_doorway|bondsman|platform_(one|two)|transit_cop|bartender_rita|tina_\w+|back_stairs_[abc]|marcus|change_clerk|ray_bauer|bauer_\w+|delphine_moore|marjorie|lisle|conference_\w+|whisper_[abcd])$/;
const NOT_PEOPLE = /^(vehicle_|ambulance)/;
/** Ordinary roles the simulation does not know yet: these places stay empty in the game. Take a name out when src/sim/occupancy.ts learns it; never add one without telling the crowd chat. */
const UNFILLED = new Set(['customer_wait', 'npc.gc_commuter', 'npc.gc_redcap', 'info_clerk', 'hotel_guest', 'banquet_guest', 'shoeshine', 'penn_porter', 'bellhop', 'vendor', 'elevator_starter']);

test('every place for a person has a role somebody fills', () => {
  const idx = decodeIndex(JSON.parse(fs.readFileSync('public/data/interiors/index.json', 'utf8')), () => undefined), kinds = new Map<string, number>(), unknown = new Map<string, string>(), met = new Set<string>(); let slots = 0;
  for (const b of idx.buildings) for (const u of b.units) {
    if (u.kind !== 'hero') { const n = kinds.get(u.kind) ?? 0; if (n >= 6) continue; kinds.set(u.kind, n + 1); }   // every story room, six of each ordinary kind
    for (const s of buildInterior({ unit: u, building: b, quality: 'low', ring: null, street: '' }).slots) { slots++; if (!NOT_PEOPLE.test(s.role)) assert.ok(!CHILD_WORDS.test(s.role), `${u.id}: ${s.role}`); if (UNFILLED.has(s.role)) met.add(s.role); if (!isPersonRole(s.role) && !NOT_PEOPLE.test(s.role) && !STORY.test(s.role) && !UNFILLED.has(s.role)) unknown.set(s.role, u.id); }
  }
  assert.ok(slots > 500, `${slots} places`); assert.deepEqual([...unknown], [], 'roles nobody fills');
  assert.deepEqual([...UNFILLED].filter((r) => isPersonRole(r)), [], 'known by now: take them off the list');
});
