import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../src/sim/archetypes';

// Playtest: 20 cab drivers and not one cab. The content's prop reads "cab (vehicle_role.cab)" and only an exact "cab" counted.
test("the city content's cab driver drives a cab", () => {
  const def = JSON.parse(fs.readFileSync('content/npc_archetypes/cab_driver.json', 'utf8')) as A.ArchetypeDef;
  const Reg = Object.values(A).find((v) => typeof v === 'function' && 'register' in ((v as { prototype?: object }).prototype ?? {})) as new (a: unknown) => { register(d: A.ArchetypeDef[]): void; byId?: Map<string, { vehicle: string }>; list?: { def: { id: string }; vehicle: string }[] };
  const reg = new Reg({ resolve: () => null }); reg.register([def]);
  const all = Object.values(reg).flatMap((v) => (v instanceof Map ? [...v.values()] : Array.isArray(v) ? v : [])) as { def?: { id: string }; vehicle?: string }[];
  assert.equal(all.find((x) => x?.def?.id === def.id)?.vehicle, 'cab');
});
