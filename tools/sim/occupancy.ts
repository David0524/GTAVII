/**
 * Interior occupancy checks (src/sim/occupancy.ts) against the hero slots interiors laid (fixture dumped from
 * interiors bee9a79b: tools/sim/fixtures/hero_slots.json, local frame). Run alone: npx tsx tools/sim/occupancy.ts;
 * headless.ts runs it too.
 */
import fs from 'node:fs';
import path from 'node:path';
import { InteriorOccupancy, OCC_BUDGET, CHILD_WORDS, isPersonRole, archetypeFor, hoursOf, inHours, residentSlot, type OccSlot, type OccTier } from '../../src/sim/occupancy';

type Fixture = Record<string, { exits: { x: number; z: number }[]; cells: { name: string; box: number[] }[]; slots: OccSlot[] }>;
const FIX: Fixture = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/hero_slots.json'), 'utf8'));

export function runOccupancyTest(seed = 1974, log = console.log): { fail: string[]; report: Record<string, unknown> } {
  const fail: string[] = [];
  const report: Record<string, unknown> = {};
  const check = (ok: boolean, msg: string) => { if (!ok) fail.push(msg); };
  // a camera in the hero's first (entrance) cell, looking at the middle of the whole interior
  const camOf = (id: string) => {
    const F = FIX[id], b = F.cells[0].box;
    const all = F.cells.map((c) => c.box), mx = (Math.min(...all.map((x) => x[0])) + Math.max(...all.map((x) => x[3]))) / 2, mz = (Math.min(...all.map((x) => x[2])) + Math.max(...all.map((x) => x[5]))) / 2;
    const x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2, dx = mx - x, dz = mz - z, l = Math.hypot(dx, dz) || 1;
    return { x, y: b[1] + 1.6, z, dx: dx / l, dz: dz / l };
  };
  // no child roles anywhere, every person an adult archetype
  for (const [id, F] of Object.entries(FIX)) for (const s of F.slots) {
    check(!(isPersonRole(s.role) && CHILD_WORDS.test(s.role)), `${id}: child role ${s.role} filled`);
    if (isPersonRole(s.role)) check(!CHILD_WORDS.test(archetypeFor(s.role)), `${id}: child archetype for ${s.role}`);
  }
  const FRI = 5, MON = 1;
  const at = (hhmm: string, day = 0) => { const [h, m] = hhmm.split(':').map(Number); return day * 1440 + h * 60 + m; };
  const run = (id: string, minute: number, weekday: number, tier: OccTier, secs: number) => {
    const O = new InteriorOccupancy(seed); O.tier = tier; O.show(id, FIX[id].slots, FIX[id].exits);
    const cam = camOf(id); let maxShown = 0, overlap = 0, served = 0, prevHead = '';
    for (let t = 0; t < secs; t += 0.5) {
      O.update(0.5, minute + t / 60, weekday, cam);
      maxShown = Math.max(maxShown, O.views.length);
      // nobody stands in anybody (seated neighbours on a bench are ~0.55 m apart)
      for (let i = 0; i < O.views.length; i++) for (let j = i + 1; j < O.views.length; j++) {
        const a = O.views[i], b = O.views[j];
        if (Math.abs(a.y - b.y) < 1 && Math.hypot(a.x - b.x, a.z - b.z) < 0.35) overlap++;
      }
      const head = O.views.find((v) => v.order === 0 && v.state === 'queue');
      if (head && prevHead && head.id !== +prevHead) served++;
      if (head) prevHead = String(head.id);
    }
    return { O, views: O.views, maxShown, overlap, served };
  };

  { // the Feld loft's sewing floor (interiors 0eb50053): most machines worked in the day, nobody at night, the story's people left to the story, the cap kept on phones
    const HRS: [string, string] = ['08:00', '17:30'], slots: OccSlot[] = [];
    for (let i = 0; i < 23; i++) slots.push({ id: `w${i}`, role: 'garment_worker', x: (i % 8) * 1.3, y: 0, z: Math.floor(i / 8) * 2.75, yaw: 0, pose: 'sit', seat: 0.5, hours: HRS, tag: 'sewing' } as OccSlot);
    for (const [k, role] of ['cutter', 'presser', 'sam_feld', 'carmen_machine', 'dwayne_freight'].entries()) slots.push({ id: role, role, x: 14, y: 0, z: k * 2, yaw: 0, ...(k < 2 ? { hours: HRS } : {}) } as OccSlot);
    const n = (hh: string, tier: OccTier) => { const O = new InteriorOccupancy(seed); O.tier = tier; O.show('interior.feld_loft', slots, [{ x: 16, z: 0 }]); for (let t = 0; t < 20; t += 0.5) O.update(0.5, at(hh) + t / 60, MON, null); return O.views; };
    const day = n('11:00', 'high'), sew = day.filter((v) => v.role === 'garment_worker').length, low = n('11:00', 'low').length, late = n('21:00', 'high').length;
    report['feld_loft'] = { sewing: sew, day: day.length, low, late };
    check(sew >= 16 && sew <= 23 && day.some((v) => v.role === 'cutter') && day.some((v) => v.role === 'presser') && !day.some((v) => /feld|carmen|dwayne/.test(v.role)) && low <= OCC_BUDGET.low && late === 0, `feld loft: ${JSON.stringify(report['feld_loft'])}`);
  }

  for (const id of Object.keys(FIX)) {
    const slots = FIX[id].slots, prio1 = slots.filter((s) => s.prio === 1 && isPersonRole(s.role));
    for (const tier of ['low', 'high'] as OccTier[]) for (const [hh, wd] of [['04:00', MON], ['12:30', FRI], ['20:30', MON]] as [string, number][]) {
      const r = run(id, at(hh), wd, tier, 60);
      const key = `${id.replace('interior.', '')} ${tier} ${hh}`;
      report[key] = { shown: r.views.length, roles: [...new Set(r.views.map((v) => v.role))].length };
      check(r.maxShown <= OCC_BUDGET[tier], `${key}: ${r.maxShown} shown > budget ${OCC_BUDGET[tier]}`);
      check(r.overlap === 0, `${key}: ${r.overlap} overlapping occupant pairs`);
      for (const s of prio1) {
        const open = inHours(hoursOf(s), at(hh));
        if (open) check(r.views.some((v) => v.slot === s.id), `${key}: prio-1 ${s.role} not shown`);
      }
      // nobody in a story slot, a vehicle slot or a kerb slot
      check(!r.views.some((v) => !isPersonRole(v.role)), `${key}: a non-person slot filled`);
      // queues read from the head
      const lines = new Map<string, number[]>();
      for (const v of r.views) { const s = slots.find((x) => x.id === v.slot); if (s?.line && v.order >= 0) (lines.get(s.line) ?? lines.set(s.line, []).get(s.line)!).push(v.order); }
      for (const [l, os] of lines) { os.sort((a, b) => a - b); check(os[0] === 0 || r.views.length >= OCC_BUDGET[tier], `${key}: line ${l} shown without its head`); }
    }
  }
  // the bank: closed at night (no tellers, no line); a line at Friday lunch, served and moving up
  { const night = run('interior.bank_branch', at('20:30'), MON, 'high', 30);
    check(!night.views.some((v) => /teller|customer_queue/.test(v.role)), 'bank: tellers or a line at 20:30');
    const lunch = run('interior.bank_branch', at('12:30'), FRI, 'high', 600);
    const q = lunch.views.filter((v) => v.role === 'public_customer_queue').length;
    report['bank Fri 12:30 line'] = q; report['bank Fri 12:30 served in 10 min'] = lunch.served;
    check(q >= 4, `bank: Friday lunch line only ${q}`);
    check(lunch.served >= 3, `bank: only ${lunch.served} served in 10 min`); }
  // ER: relatives only beside occupied beds; busier waiting room in the evening than at 4 am (all tiers' pool, high)
  { const ev = run('interior.pennington_er', at('20:30'), MON, 'high', 5), am = run('interior.pennington_er', at('04:00'), MON, 'high', 5);
    for (const v of ev.views.filter((x) => x.role === 'public_relative')) { const bed = v.slot.replace(/public_relative:(\d+)$/, 'public_patient_bed:$1'); check(ev.views.some((x) => x.slot === bed), `ER: relative ${v.slot} beside an empty bed`); }
    const w = (r: typeof ev) => r.views.filter((x) => x.role === 'public_patient_waiting').length;
    report['ER waiting 20:30 / 04:00'] = `${w(ev)} / ${w(am)}`;
    check(w(ev) > w(am), `ER: waiting room ${w(ev)} at 20:30 not busier than ${w(am)} at 04:00`); }
  // same faces within the hour (leave and come back), different the next hour
  { const id = 'interior.station_house_desk', cam = camOf(id), key = (O: InteriorOccupancy) => O.views.filter((v) => !/queue/.test(v.role)).map((v) => `${v.slot}=${v.variant}`).sort().join();
    const A = new InteriorOccupancy(seed); A.show(id, FIX[id].slots); A.update(0.5, at('14:10'), MON, cam); const k1 = key(A);
    A.hide(id); A.show(id, FIX[id].slots); A.update(0.5, at('14:40'), MON, cam); const k2 = key(A);
    const B = new InteriorOccupancy(seed); B.show(id, FIX[id].slots); B.update(0.5, at('16:10'), MON, cam); const k3 = key(B);
    check(k1 === k2, 'precinct: different people after leaving and coming back within the hour');
    check(k1 !== k3, 'precinct: the same public two hours later');
    // staff are the same people all shift (compare those shown both times: the budget decides who's drawn)
    const staff = (k: string) => new Map(k.split(',').filter((x) => x.includes(':staff_')).map((x) => x.split('=') as [string, string]));
    const s1 = staff(k1), s3 = staff(k3); let both = 0;
    for (const [sl, v] of s1) if (s3.has(sl)) { both++; check(s3.get(sl) === v, `precinct: ${sl} changed within a shift`); }
    check(both > 0, 'precinct: no staff shown at both 14:10 and 16:10'); }
  // cinema: the house is mostly empty at 10:00, the budget's worth at the evening show; the cashier always there
  { const m = run('interior.velvet_moon_lobby', at('10:00'), MON, 'low', 5), e = run('interior.velvet_moon_lobby', at('21:00'), MON, 'low', 5);
    report['velvet audience 10:00 / 21:00 (low)'] = `${m.views.filter((v) => v.role === 'public_audience').length} / ${e.views.filter((v) => v.role === 'public_audience').length}`;
    check(m.views.every((v) => v.role !== 'public_audience'), 'cinema: an audience at 10:00');
    check(e.views.length === OCC_BUDGET.low, `cinema: ${e.views.length} shown at 21:00 (budget ${OCC_BUDGET.low})`); }
  // named residents are story characters: never filled with a stand-in; their schedule says where they are
  for (const [id, F] of Object.entries(FIX)) for (const s of F.slots) if (/^resident_/.test(s.role) && !/^resident_(lobby|guest|tenant)$/.test(s.role)) check(!isPersonRole(s.role), `${id}: named resident ${s.role} would get a stand-in body`);
  if (FIX['interior.carmen_apartment']) {
    const S = FIX['interior.carmen_apartment'].slots, where = (hh: string) => { const r = residentSlot(S, 'resident_carmen', at(hh)); return r ? r.pose ?? 'stand' : 'out'; };
    const got = ['21:00', '02:00', '06:45', '13:00'].map(where);
    report['carmen 21:00 / 02:00 / 06:45 / 13:00'] = got.join(' / ');
    check(got.join() === 'sit,lie,stand,out', `carmen's schedule: ${got.join(', ')} (want sit, lie, stand, out)`);
  }
  if (FIX['interior.corwin_lobby']) { const r = run('interior.corwin_lobby', at('20:30'), MON, 'low', 30); report['corwin 20:30'] = r.views.map((v) => v.role).join(' ');
    check(r.views.some((v) => v.role === 'staff_desk_clerk'), 'corwin: no desk clerk');
    check(!r.views.some((v) => /odessa|hollis/.test(v.role)), 'corwin: a story resident filled'); }
  log('occupancy', JSON.stringify(report));
  if (fail.length) log('occupancy FAIL', fail.slice(0, 20));
  // ordinary shops, lobbies, halls (fixtures/unit_slots.json: two of each kind and the rooms with one-off roles, interiors 9d8b0f4c on): the staff are at
  // their posts in opening hours, nobody there out of them, no story character given a stand-in, roots exactly as laid
  { const U: { kind: string; id: string; slots: OccSlot[] }[] = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures/unit_slots.json'), 'utf8'));
    for (const r of ['nick_desk', 'eleni_desk', 'augustus_kitt', 'resident_nick', 'gus', 'bartender_rita', 'bondsman', 'carmen_table', 'carmen_guest', 'carmen_visitor', 'carmen_stove']) check(!isPersonRole(r), `story character ${r} filled by a stand-in`);
    for (const r of ['counterman', 'beautician', 'customer_counter', 'waitress', 'priest']) check(isPersonRole(r), `${r}: never filled`);
    const POST = /^(counterman|beautician|waitress|desk_clerk|salesman|cashier|concession|cobbler|tailor|attendant|rack_man|cigar_stand|doorman|starter|dispatcher|mutuel_clerk|token_clerk|lobby_desk|cutter|receiving_clerk|priest|speaker|shopkeeper|barber|bartender)$/;
    const sum: Record<string, number> = {};
    for (const [hh, wd] of [['04:00', MON], ['08:30', 0], ['10:00', 0], ['12:30', FRI], ['20:30', MON]] as [string, number][]) for (const tier of ['low', 'high'] as OccTier[]) for (const u of U) {
      const O = new InteriorOccupancy(seed); O.tier = tier; O.show(u.id, u.slots, []);
      const c = u.slots.reduce((m, q) => [m[0] + q.x / u.slots.length, m[1] + q.z / u.slots.length], [0, 0]);
      for (let t = 0; t < 10; t += 0.5) O.update(0.5, at(hh) + t / 60, wd, { x: c[0], y: u.slots[0].y + 1.6, z: c[1] - 3, dx: 0, dz: 1 });
      const V = O.views, key = `${u.kind} ${u.id} ${tier} ${hh}`;
      if (tier === 'high') sum[`${wd === 0 ? 'Sun ' : ''}${hh}`] = (sum[`${wd === 0 ? 'Sun ' : ''}${hh}`] ?? 0) + V.length;
      check(V.length <= OCC_BUDGET[tier], `${key}: over budget`);
      for (const q of u.slots) if (POST.test(q.role)) { const on = inHours(hoursOf(q), at(hh)), there = V.some((v) => v.slot === q.id); check(on === there, `${key}: ${q.role} ${there ? 'there out of hours' : 'missing'}`); }
      for (const v of V) { const q = u.slots.find((w) => w.id === v.slot)!; check(v.x === q.x && v.y === q.y && v.z === q.z && v.seat === q.seat, `${key}: ${v.role} moved off its slot`); check(isPersonRole(v.role) && !CHILD_WORDS.test(v.archetype), `${key}: ${v.role} filled`); }
      for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (Math.abs(V[i].y - V[j].y) < 1 && Math.hypot(V[i].x - V[j].x, V[i].z - V[j].z) < 0.35) check(false, `${key}: ${V[i].role} inside ${V[j].role}`);
    }
    { const roof = U.find((u) => u.slots.some((q) => q.role === 'sunbather')); let dry = 0, wet = 0; if (roof) for (let sd = 0; sd < 12; sd++) for (const rain of [false, true]) { const O = new InteriorOccupancy(seed + sd); O.tier = 'high'; O.wet = rain; O.show(roof.id, roof.slots, []); O.update(0.5, at('13:00'), 0, { x: roof.slots[0].x, y: roof.slots[0].y, z: roof.slots[0].z }); const n = O.views.filter((v) => v.role === 'sunbather').length; if (rain) wet += n; else dry += n; }
      check(dry > 0 && wet === 0, `sunbathers: ${dry} on dry days, ${wet} in the rain`); }
    report[`people in ${U.length} ordinary units`] = sum; }
  return { fail, report };
}

if (import.meta.url === `file://${process.argv[1]}`) { const r = runOccupancyTest(); console.log(r.fail.length ? 'FAIL' : 'PASS'); process.exitCode = r.fail.length ? 1 : 0; }
