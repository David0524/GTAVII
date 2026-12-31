/**
 * Interior validator (oversight 3 Dec: "most of these bugs would have been caught by it"). Runs on a debug build
 * (BuildRequest.debug) and reports three kinds of issue:
 *   floating  a prop box whose bottom sits more than 2 cm above any support (floor, another prop) while it is neither
 *             wall-mounted (within 10 cm of its cell's walls) nor hung (touching the ceiling or a prop above it);
 *   scale     a typed record (Kit.record: lamp shades, beds, nightstands, towels, doors, chairs, sofas) outside its
 *             real-world range;
 *   camera    a board camera (the gallery's cell corner cameras and the interior's camera marks) inside a prop box or
 *             a plant's leaf volume ('plant' records).
 * Heuristic by design: walls built by k.wall inside a cell are not known, so wall-hung props on partitions can show as
 * floating; review the list, fix the real ones.
 */
import type { BuiltInterior } from './spec';
import type { UnitRec } from './indexFormat';
import { floorRange } from './runtime/locate';

type Box = [number, number, number, number, number, number];
/** is there a rail within half a meter in front of or behind this place, at hand height over y0? */
const guarded = (b: BuiltInterior, x: number, z: number, y0: number) => b.colliders.some((k) => !k.pitch && k.h[2] <= 0.04 && Math.abs(k.c[1] - y0 - 0.5) < 0.15 && Math.abs(x - k.c[0]) < k.h[0] && Math.abs(z - k.c[2]) < 0.6);
export interface Issue { kind: 'floating' | 'scale' | 'camera' | 'door' | 'rail' | 'slot' | 'floors' | 'support' | 'doorway'; cell: string; at: [number, number, number]; detail: string }

/** Real-world ranges, metres: [min, max] for the named measure of each record type. */
export const SCALE: Record<string, { measure: 'width' | 'length' | 'height' | 'diameter'; min: number; max: number }[]> = {
  lamp_shade: [{ measure: 'diameter', min: 0.18, max: 0.5 }, { measure: 'height', min: 0.1, max: 0.35 }],
  bed: [{ measure: 'width', min: 0.75, max: 2.0 }, { measure: 'length', min: 1.75, max: 2.3 }],
  nightstand: [{ measure: 'height', min: 0.45, max: 0.8 }, { measure: 'length', min: 0.3, max: 0.75 }],
  towel: [{ measure: 'length', min: 0.2, max: 0.9 }, { measure: 'height', min: 0.3, max: 1.0 }],
  door: [{ measure: 'length', min: 0.6, max: 1.8 }, { measure: 'height', min: 1.9, max: 2.6 }],   // gates (a door under 1.6 m tall) are exempt below
  chair: [{ measure: 'length', min: 0.3, max: 0.7 }, { measure: 'height', min: 0.7, max: 1.15 }],
  sofa: [{ measure: 'length', min: 1.1, max: 2.8 }, { measure: 'height', min: 0.65, max: 1.0 }],
};

function measure(b: Box, m: 'width' | 'length' | 'height' | 'diameter') {
  const dx = b[3] - b[0], dz = b[5] - b[2];
  return m === 'height' ? b[4] - b[1] : m === 'width' ? Math.min(dx, dz) : Math.max(dx, dz);
}

/** Roles each hero must lay for the NPC occupancy (sim 9 Dec spec; the Velvet Moon is a cinema, so its roles are the house's). */
export const REQUIRED_ROLES: Record<string, string[]> = {
  'interior.station_house_desk': ['staff_desk_sergeant', 'staff_officer_desk', 'staff_detective', 'staff_holding_guard', 'public_complainant', 'public_queue', 'public_detainee'],
  'interior.pennington_er': ['staff_triage_nurse', 'staff_nurse', 'staff_doctor', 'staff_orderly', 'public_patient_waiting', 'public_patient_bed', 'public_relative'],
  'interior.bank_branch': ['staff_teller', 'staff_guard', 'staff_manager', 'public_customer_queue', 'public_customer_desk'],
  'interior.arden_lobby': ['staff_desk_clerk', 'staff_porter', 'staff_bellhop', 'public_guest_lobby'],
  'interior.corwin_lobby': ['staff_desk_clerk', 'resident_lobby'],
  'interior.velvet_moon_lobby': ['staff_cashier', 'staff_concession', 'staff_usher', 'staff_projectionist', 'public_audience'],
};
export function validateBuilt(b: BuiltInterior, o: { floatTol?: number; maxPerKind?: number; unit?: Pick<UnitRec, 'kind' | 'y'>; building?: { fh: number; top: number } } = {}): Issue[] {
  const out: Issue[] = [];
  // floors (gameplay, 10 Dec: the home bed read as the ground-floor laundromat): every cell stays within its unit's own
  // floors, so overlapping units in one building resolve by floor (runtime/locate.ts floorRange)
  if (o.unit && o.building) { const [y0, y1] = floorRange(o.unit, o.building); for (const c of b.cells) { if (c.variant || c.outdoor) continue; const a0 = b.frame.oy + c.box[1], a1 = b.frame.oy + c.box[4]; if (a0 < y0 - 0.01 || a1 > y1 + 0.01) out.push({ kind: 'floors', cell: c.name, at: [c.box[0], c.box[1], c.box[2]], detail: `spans ${a0.toFixed(1)}..${a1.toFixed(1)} m, outside the unit's floors ${y0.toFixed(1)}..${y1.toFixed(1)}` }); } }
  // doorway (gameplay / oversight 10 Dec, M1.3 at the Corwin): a player capsule (r 0.3 m, 0.15-1.8 m) swept along every
  // street door's centre line from 1 m outside to 0.9 m inside touches no collider; and the points 0.6-1.5 m
  // inside lie in a cell (inside() must answer as soon as the player is through the leaf)
  for (const d of b.doors) {
    if (!d.street) continue;
    const mx = d.hinge[0] + Math.cos(d.yaw) * d.w / 2, mz = d.hinge[2] - Math.sin(d.yaw) * d.w / 2, y0 = d.hinge[1];
    let nx = Math.sin(d.yaw), nz = Math.cos(d.yaw); const ca = b.cells[d.cellA];
    if (ca && ((ca.box[0] + ca.box[3]) / 2 - mx) * nx + ((ca.box[2] + ca.box[5]) / 2 - mz) * nz < 0) { nx = -nx; nz = -nz; }
    const R = Math.min(0.3, d.w / 2 - 0.12);
    let blocked: string | null = null, outside = 0;
    for (let t = -1; t <= 2.5 && !blocked; t += 0.1) {
      const sweep = t <= 0.9;   // the doorway itself; past 0.9 m the room may ask the player to step round (a vestibule wall, a bench, an aisle end)
      const x = mx + nx * t, z = mz + nz * t;
      if (sweep) for (const k of b.colliders) {
        if (k.pitch) continue;   // ramps and stairs are walked on
        const top = k.c[1] + k.h[1], bot = k.c[1] - k.h[1]; if (top <= y0 + 0.36 || bot >= y0 + 1.8) continue;   // a step (a church or stoop riser) is climbed, not a block
        const dx = x - k.c[0], dz = z - k.c[2], cy = Math.cos(k.yaw || 0), sy = Math.sin(k.yaw || 0), ax = dx * cy - dz * sy, az = dx * sy + dz * cy;
        if (Math.abs(ax) < k.h[0] + R && Math.abs(az) < k.h[2] + R) { blocked = `collider at (${k.c.map((v) => v.toFixed(2)).join(', ')}) half (${k.h.map((v) => v.toFixed(2)).join(', ')}) ${t.toFixed(1)} m along the door's path`; break; }
      }
      if (t >= 0.6 && t <= 1.5 && !b.cells.some((c) => !c.variant && x >= c.box[0] && x <= c.box[3] && z >= c.box[2] && z <= c.box[5] && y0 + 0.9 >= c.box[1] && y0 + 0.9 <= c.box[4])) outside++;
    }
    if (blocked) out.push({ kind: 'doorway', cell: ca?.name ?? '-', at: [+mx.toFixed(2), +y0.toFixed(2), +mz.toFixed(2)], detail: `${d.id}: the player capsule is stopped by a ${blocked}` });
    if (outside) out.push({ kind: 'doorway', cell: ca?.name ?? '-', at: [+mx.toFixed(2), +y0.toFixed(2), +mz.toFixed(2)], detail: `${d.id}: ${outside} points 0.6-1.5 m inside the door are in no cell (inside() answers null there)` });
  }
  // support (gameplay, 10 Dec: Teddy fell 36 m through the 9th floor): every walkable cell off the ground (local y beyond
  // +-0.3 m; at grade the world's ground holds the player) has a physics floor under it. Five samples per cell (centre and
  // four inset 30%); a sample is held when a collider covering it tops out between y0-0.25 and 1 m under the ceiling (a
  // street-to-platform entrance's floor steps down through its box; ramps and stairs count by their bounding height; a stair cell's centre is the railed well between its flights). Shafts and voids (cells named shaft/lift/void/atrium) are exempt
  for (const c of b.cells) {
    if (c.variant || c.outdoor || Math.abs(c.box[1]) <= 0.3 || /shaft|lift|void|atrium/i.test(c.name)) continue;
    const [x0, y0, z0, x1, y1, z1] = c.box, mx = (x1 - x0) * 0.3, mz = (z1 - z0) * 0.3, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const held = (x: number, z: number) => b.colliders.some((k) => { const dx = x - k.c[0], dz = z - k.c[2], cy = Math.cos(k.yaw || 0), sy = Math.sin(k.yaw || 0); const ax = dx * cy - dz * sy, az = dx * sy + dz * cy; if (Math.abs(ax) > k.h[0] + 0.02 || Math.abs(az) > k.h[2] + 0.02) return false; const hy = k.h[1] + Math.abs(Math.sin(k.pitch ?? 0)) * k.h[2]; return k.c[1] + hy >= y0 - 0.25 && k.c[1] + hy <= y1 - 1.0; });
    // a roof stairhead ('bulkhead') has its floor at the door end only: the rest is the well the stair comes up through
    const pts = c.name === 'bulkhead' ? [[cx, z0 + 0.3], [x0 + mx, z0 + 0.3], [x1 - mx, z0 + 0.3]] : [...(/stair/i.test(c.name) ? [] : [[cx, cz]]), [x0 + mx, z0 + mz], [x1 - mx, z0 + mz], [x0 + mx, z1 - mz], [x1 - mx, z1 - mz]], miss = pts.filter(([x, z]) => !held(x, z));
    // ... or over an open well with a rail along its edge
    // a ship's stair is two lanes and a landing: the lane one came up is open (2 of 5). A floor's sample over its stair's well is the stair's
    if (/^ladder/.test(c.name) ? miss.length <= 2 : miss.length && miss.every(([x, z]) => b.cells.some((q) => q !== c && /stair/i.test(q.name) && x > q.box[0] && x < q.box[3] && z > q.box[2] && z < q.box[5] && q.box[1] < y0 + 1 && q.box[4] > y0 - 1) || guarded(b, x, z, y0))) continue;
    if (miss.length) out.push({ kind: 'support', cell: c.name, at: [+miss[0][0].toFixed(2), +y0.toFixed(2), +miss[0][1].toFixed(2)], detail: `${miss.length}/${pts.length} floor samples have no collider under them (the player falls through)` });
  }
  const dbg = b.debug; if (!dbg) return out;
  // glass boxes (shelves, case tops) are supports but are not checked themselves: they follow the props, index >= nP
  // closed door leaves are supports too (a padlock on a gate, a sign on a door)
  const leaves: Box[] = b.doors.map((d) => { const ex = d.hinge[0] + Math.cos(d.yaw) * d.w, ez = d.hinge[2] - Math.sin(d.yaw) * d.w; return [Math.min(d.hinge[0], ex) - 0.03, d.hinge[1], Math.min(d.hinge[2], ez) - 0.03, Math.max(d.hinge[0], ex) + 0.03, d.hinge[1] + d.h, Math.max(d.hinge[2], ez) + 0.03] as Box; });
  const nP = dbg.contacts.length, C = [...dbg.contacts, ...(dbg.glass ?? []), ...leaves] as Box[], tol = o.floatTol ?? 0.02;
  const cvol = (c: { box: number[] }) => (c.box[3] - c.box[0]) * (c.box[4] - c.box[1]) * (c.box[5] - c.box[2]);
  const cellOf = (x: number, y: number, z: number) => b.cells.filter((c) => !c.variant && x >= c.box[0] && x <= c.box[3] && z >= c.box[2] && z <= c.box[5] && y >= c.box[1] - 0.05 && y <= c.box[4] + 0.05).sort((p, q) => cvol(p) - cvol(q))[0];   // the smallest containing cell (an office inside a hall)
  // bucket the boxes on a 0.5 m grid
  const grid = new Map<number, number[]>();
  const key = (gx: number, gz: number) => gx * 100003 + gz;
  C.forEach((c, i) => { for (let gx = Math.floor(c[0] * 2); gx <= Math.floor(c[3] * 2); gx++) for (let gz = Math.floor(c[2] * 2); gz <= Math.floor(c[5] * 2); gz++) (grid.get(key(gx, gz)) ?? grid.set(key(gx, gz), []).get(key(gx, gz))!).push(i); });
  const near = (c: Box) => { const s = new Set<number>(); for (let gx = Math.floor((c[0] - 0.02) * 2); gx <= Math.floor((c[3] + 0.02) * 2); gx++) for (let gz = Math.floor((c[2] - 0.02) * 2); gz <= Math.floor((c[5] + 0.02) * 2); gz++) for (const i of grid.get(key(gx, gz)) ?? []) s.add(i); return s; };
  const overlapXZ = (a: Box, d: Box, e = 0.01) => a[0] < d[3] + e && a[3] > d[0] - e && a[2] < d[5] + e && a[5] > d[2] - e;
  // floating: supports propagate (floor, ceiling and walls ground a box; a box resting on, hanging from or touching the side
  // of a grounded box is grounded too), so a globe on an arm on a post is fine and only truly unsupported boxes remain
  const cellBox: (Box | null)[] = C.map((c) => { const cell = cellOf((c[0] + c[3]) / 2, c[1] + 0.01, (c[2] + c[5]) / 2); return cell && !/bulkhead|shaft|elevator|roof/i.test(cell.name) ? cell.box as Box : null; });   // stair cells are checked too (oversight 9 Dec)
  const ok = C.map((c, i) => { const cb = cellBox[i]; if (!cb || c[4] - c[1] < 0.004) return true; return c[1] <= cb[1] + tol || c[4] >= cb[4] - 0.12 || c[0] <= cb[0] + 0.1 || c[3] >= cb[3] - 0.1 || c[2] <= cb[2] + 0.1 || c[5] >= cb[5] - 0.1; });
  for (let pass = 0, changed = true; changed && pass < 12; pass++) {
    changed = false;
    C.forEach((c, i) => {
      if (ok[i]) return;
      for (const j of near(c)) {
        if (j === i || !ok[j]) continue; const d = C[j];
        const rests = overlapXZ(c, d) && d[1] <= c[1] + tol && d[4] >= c[1] - tol - 0.005;
        const hangs = overlapXZ(c, d) && d[1] <= c[4] + 0.03 && d[1] >= c[4] - 0.03 && d[4] > c[4];
        const side = overlapXZ(c, d, 0.03) && d[1] < c[4] && d[4] > c[1];
        if (rests || hangs || side) { ok[i] = true; changed = true; return; }
      }
    });
  }
  C.forEach((c, i) => {
    if (ok[i] || i >= nP) return; const cb = cellBox[i]!; const cx = (c[0] + c[3]) / 2, cz = (c[2] + c[5]) / 2;
    const cell = cellOf(cx, c[1] + 0.01, cz)!;
    out.push({ kind: 'floating', cell: cell.name, at: [+cx.toFixed(2), +c[1].toFixed(2), +cz.toFixed(2)], detail: `box ${(c[3] - c[0]).toFixed(2)} x ${(c[4] - c[1]).toFixed(2)} x ${(c[5] - c[2]).toFixed(2)} m, ${(c[1] - cb[1]).toFixed(2)} m above the cell floor` });
  });
  // rail: a stair handrail must sit on posts. Walk its underside in 0.05 m steps; a post is a prop box under the rail line
  // (xz within 3 cm) whose top meets the rail (within 6 cm). The horizontal run between supports, and from either end of
  // the flight to the first support, must stay under 1.3 m (Low keeps a post every 4th tread, about 1.04-1.2 m)
  for (const rl of dbg.rails ?? []) {
    const dx = rl.b[0] - rl.a[0], dz = rl.b[2] - rl.a[2], H = Math.hypot(dx, dz); if (H < 0.3) continue;
    const at: number[] = [];
    for (let s = 0; s <= H + 1e-6; s += 0.05) {   // finer than a post plus the 3 cm tolerance (0.09 m), so none is stepped over
      const t = s / H, x = rl.a[0] + dx * t, z = rl.a[2] + dz * t, y = rl.a[1] + (rl.b[1] - rl.a[1]) * t;
      const q: Box = [x - 0.03, y - 1, z - 0.03, x + 0.03, y, z + 0.03];
      for (const j of near(q)) { if (j >= nP) continue; const d = C[j]; if (d[0] <= x + 0.03 && d[3] >= x - 0.03 && d[2] <= z + 0.03 && d[5] >= z - 0.03 && Math.abs(d[4] - y) <= 0.06 && d[4] - d[1] > 0.3) { at.push(s); break; } }
    }
    const gaps = [at[0] ?? H, ...at.slice(1).map((s, i) => s - at[i]), H - (at[at.length - 1] ?? 0)];
    const worst = Math.max(...gaps), cell = b.cells[rl.cell]?.name ?? '?';
    if (worst > 1.3) out.push({ kind: 'rail', cell, at: rl.a.map((v) => +v.toFixed(2)) as [number, number, number], detail: `handrail ${H.toFixed(2)} m run, longest unsupported stretch ${worst.toFixed(2)} m (${at.length ? 'posts too far apart' : 'no posts'})` });
  }
  // slot: NPC occupancy (sim spec 9 Dec). Required roles per hero, a prio-1 anchor, queues with a head and a server, walk
  // targets that exist; standing places inside a cell and clear of colliders (a seat is fine: sitters are on furniture)
  {
    const req = REQUIRED_ROLES[b.id];
    const roles = new Set(b.slots.map((s) => s.role)), ids = new Set(b.slots.map((s) => s.id));
    const at0 = (s?: { x: number; y: number; z: number }) => (s ? [+s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)] : [0, 0, 0]) as [number, number, number];
    if (req) {
      for (const r of req) if (!roles.has(r)) out.push({ kind: 'slot', cell: '-', at: [0, 0, 0], detail: `required role ${r} has no slot` });
      if (!b.slots.some((s) => s.prio === 1)) out.push({ kind: 'slot', cell: '-', at: [0, 0, 0], detail: 'no prio-1 slot (someone must be on duty whenever the room is shown)' });
    }
    const lines = new Set(b.slots.filter((s) => s.line).map((s) => s.line!));
    for (const l of lines) {
      if (!b.slots.some((s) => s.line === l && s.order === 0)) out.push({ kind: 'slot', cell: '-', at: [0, 0, 0], detail: `queue ${l} has no place 0` });
      if (!b.slots.some((s) => s.serves === l)) out.push({ kind: 'slot', cell: '-', at: [0, 0, 0], detail: `queue ${l} has no server (serves: '${l}')` });
    }
    for (const s of b.slots) for (const w of s.walk ?? []) if (!ids.has(w)) out.push({ kind: 'slot', cell: '-', at: at0(s), detail: `${s.id} walks to unknown slot ${w}` });
    // occupant anchors (oversight P0, 'floating heads and seated busts'), the characters' contract: a seated occupant's root is
    // the FLOOR at the seat (hips land 0.4-0.7 m up, 6-14 cm back), so a seat surface must be there 0.33-0.65 m above the
    // root within 0.35 m, and the torso must not stand in a collider; a lying occupant's root is the mattress top, so a
    // support at least 0.7 m long must top out within -8/+6 cm of it under the root
    const tops = (x: number, z: number, r: number) => C.filter((c) => x > c[0] - r && x < c[3] + r && z > c[2] - r && z < c[5] + r);
    // the floor under a root: the cell floor or the highest broad surface (both sides >= 0.7 m: a tier step, a stage, a
    // platform; not a chair or bench seat) topping out at or just below it
    const floorAt = (x: number, y: number, z: number, cellY: number) => Math.max(cellY, ...tops(x, z, 0).filter((c) => Math.min(c[3] - c[0], c[5] - c[2]) >= 0.7 && c[4] <= y + 0.06 && c[4] >= y - 0.7).map((c) => c[4]));
    for (const s of b.slots) {
      if (s.pose === 'sit') {
        const sc = cellOf(s.x, s.y + 0.1, s.z), fy = floorAt(s.x, s.y, s.z, sc ? sc.box[1] : s.y);
        const onSeat = tops(s.x, s.z, 0.12).find((c) => c[4] > s.y - 0.1 && c[4] < s.y + 0.1 && c[4] > fy + 0.25 && c[1] > fy + 0.05 - 1);
        if (onSeat && s.y > fy + 0.25) { out.push({ kind: 'slot', cell: sc?.name ?? '-', at: at0(s), detail: `${s.role} (sit) root at seat height ${(s.y - fy).toFixed(2)} m: it must be the floor at the seat` }); continue; }
        const lo = s.seat && s.seat > 0.65 ? s.seat - 0.12 : 0.33, top = s.seat && s.seat > 0.65 ? s.seat + 0.08 : 0.65;   // a bar stool: the slot says how high its seat is
        const seat = tops(s.x, s.z, 0.35).find((c) => c[4] >= s.y + lo && c[4] <= s.y + top)
          ?? dbg.records.find((q) => /sofa|chair|bench|stool|seat/.test(q.type) && s.x > q.box[0] - 0.2 && s.x < q.box[3] + 0.2 && s.z > q.box[2] - 0.2 && s.z < q.box[5] + 0.2 && Math.abs(q.box[1] - s.y) < 0.15)?.box;   // CC0 model furniture: a record, no contact boxes
        if (!seat) { const hi = s.y > fy + 0.2 ? 1 : 0; out.push({ kind: 'slot', cell: cellOf(s.x, s.y + 0.1, s.z)?.name ?? '-', at: at0(s), detail: `${s.role} (sit) has no seat 0.33-0.65 m above its root${hi ? ' (the root is at seat height: it must be the floor)' : ''}` }); continue; }
        const bx = s.x - Math.sin(s.yaw) * 0.1, bz = s.z - Math.cos(s.yaw) * 0.1;
        for (const py of [s.y + 0.85, s.y + 1.15]) { const hit = b.colliders.find((c) => { if (c.cover) return false; const dx = bx - c.c[0], dz = bz - c.c[2], cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs; return Math.abs(lx) < c.h[0] - 0.04 && Math.abs(lz) < c.h[2] - 0.04 && Math.abs(py - c.c[1]) < c.h[1] - 0.02; }); if (hit) { out.push({ kind: 'slot', cell: cellOf(s.x, s.y + 0.1, s.z)?.name ?? '-', at: at0(s), detail: `${s.role} (sit) torso inside a collider` }); break; } }
      } else if (s.pose === 'lie') {
        const bed = tops(s.x, s.z, 0.15).find((c) => c[4] >= s.y - 0.08 && c[4] <= s.y + 0.06 && Math.max(c[3] - c[0], c[5] - c[2]) >= 0.7);
        if (!bed) out.push({ kind: 'slot', cell: cellOf(s.x, s.y + 0.1, s.z)?.name ?? '-', at: at0(s), detail: `${s.role} (lie) has no mattress top within -8/+6 cm of its root` });
      }
    }
    for (const s of b.slots) {
      if (s.pose === 'sit' || s.pose === 'lie' || s.booth || s.z < 0) continue;   // seated, lying, or out on the street side of the facade (the ambulance kerb)
      const cell = cellOf(s.x, s.y + 0.1, s.z);
      if (!cell) { out.push({ kind: 'slot', cell: '-', at: at0(s), detail: `${s.role} stands outside every cell` }); continue; }
      { const fy = floorAt(s.x, s.y, s.z, cell.box[1]); if (!cell.outdoor && s.y > fy + 0.06) out.push({ kind: 'slot', cell: cell.name, at: at0(s), detail: `${s.role} (${s.pose ?? 'stand'}) floats ${(s.y - fy).toFixed(2)} m above the floor (no surface under it)` }); }
      const py = s.y + 0.9;
      const hit = b.colliders.find((c) => { const dx = s.x - c.c[0], dz = s.z - c.c[2], cs = Math.cos(c.yaw), sn = Math.sin(c.yaw); const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs; return Math.abs(lx) < c.h[0] - 0.05 && Math.abs(lz) < c.h[2] - 0.05 && Math.abs(py - c.c[1]) < c.h[1] && !c.pitch; });
      if (hit) out.push({ kind: 'slot', cell: cell.name, at: at0(s), detail: `${s.role} (${s.pose ?? 'stand'}) stands inside a collider ${hit.h.map((v) => (v * 2).toFixed(2)).join(' x ')} m` });
    }
  }
  // scale
  for (const r of dbg.records) for (const rule of (r.type === 'door' && r.box[4] - r.box[1] < 1.6 ? [] : SCALE[r.type] ?? [])) {
    const v = measure(r.box, rule.measure); if (v >= rule.min && v <= rule.max) continue;
    out.push({ kind: 'scale', cell: b.cells[r.cell]?.name ?? '?', at: [+((r.box[0] + r.box[3]) / 2).toFixed(2), +r.box[1].toFixed(2), +((r.box[2] + r.box[5]) / 2).toFixed(2)], detail: `${r.type} ${rule.measure} ${v.toFixed(2)} m outside ${rule.min}..${rule.max}` });
  }
  // doors: the closed leaf (hinge + (cos yaw, -sin yaw) * w, the gallery's and engine's rotation.y convention) must lie in the
  // portal it closes; a leaf on the wrong side of its hinge covers the wall and leaves the doorway open
  for (const d of b.doors) {
    if (d.cellA < 0 || d.cellB < 0) continue;
    const p = b.portals.find((q) => (q.a === d.cellA && q.b === d.cellB) || (q.a === d.cellB && q.b === d.cellA)); if (!p) continue;
    const xs = p.pts.map((q) => q[0]), zs = p.pts.map((q) => q[2]);
    const ex = d.hinge[0] + Math.cos(d.yaw) * d.w, ez = d.hinge[2] - Math.sin(d.yaw) * d.w, mx = (d.hinge[0] + ex) / 2, mz = (d.hinge[2] + ez) / 2;
    const inP = (x: number, z: number) => x >= Math.min(...xs) - 0.2 && x <= Math.max(...xs) + 0.2 && z >= Math.min(...zs) - 0.2 && z <= Math.max(...zs) + 0.2;
    const atPortal = inP(d.hinge[0], d.hinge[2]);
    const inCell = (x: number, z: number) => [d.cellA, d.cellB].some((ci) => { const cb = b.cells[ci]?.box; return !!cb && x >= cb[0] - 0.05 && x <= cb[3] + 0.05 && z >= cb[2] - 0.05 && z <= cb[5] + 0.05; });
    if (atPortal ? !inP(mx, mz) : !inCell(mx, mz)) out.push({ kind: 'door', cell: d.id, at: [+mx.toFixed(2), +d.hinge[1].toFixed(2), +mz.toFixed(2)], detail: `closed leaf center is outside its portal (yaw ${(d.yaw * 180 / Math.PI).toFixed(0)}°): it covers the wall beside the doorway` });
  }
  // board cameras inside props
  const cams: { name: string; p: [number, number, number] }[] = [];
  for (const c of b.cells) { if (c.variant || c.box[4] - c.box[1] >= 5.5 || /stair|bulkhead|shaft|elevator|passage|roof|^floor\d+$/i.test(c.name)) continue; /* board rooms only (floorN: generic walk-up stair halls) */ const [x0, y0, z0, x1, , z1] = c.box; cams.push({ name: `${c.name} corner`, p: [x0 + 0.35, y0 + 1.6, z0 + 0.35] }, { name: `${c.name} opposite corner`, p: [x1 - 0.35, y0 + 1.6, z1 - 0.35] }); }
  for (const m of b.markers) if (m.type === 'camera') cams.push({ name: `camera mark ${m.name}`, p: [m.x, m.y, m.z] });
  for (const cam of cams) {
    // plant records (civic.pottedPalm, homes plantAt) count whole: their leaves are thin tubes or model cards the contact list misses
    const [x, y, z] = cam.p, hit = C.slice(0, nP).find((c) => x > c[0] - 0.1 && x < c[3] + 0.1 && y > c[1] - 0.1 && y < c[4] + 0.1 && z > c[2] - 0.1 && z < c[5] + 0.1 && Math.min(c[3] - c[0], c[5] - c[2]) > 0.03)
      ?? dbg.records.filter((r) => r.type === 'plant').map((r) => r.box).find((c) => x > c[0] && x < c[3] && y > c[1] && y < c[4] && z > c[2] && z < c[5]);
    if (hit) out.push({ kind: 'camera', cell: cam.name, at: cam.p.map((v) => +v.toFixed(2)) as [number, number, number], detail: `inside or within 10 cm of a prop box ${(hit[3] - hit[0]).toFixed(2)} x ${(hit[4] - hit[1]).toFixed(2)} x ${(hit[5] - hit[2]).toFixed(2)} m at y ${hit[1].toFixed(2)}` });
  }
  // biggest first: a floating counter matters more than a floating screw
  const vol = (i: Issue) => { const m = /box ([\d.]+) x ([\d.]+) x ([\d.]+)/.exec(i.detail); return m ? +m[1] * +m[2] * +m[3] : 0; };
  return out.sort((a, b) => (a.kind === b.kind ? vol(b) - vol(a) : 0));
}
