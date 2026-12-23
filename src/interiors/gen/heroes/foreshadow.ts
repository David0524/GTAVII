/**
 * Environmental foreshadowing owned by interiors (content/foreshadow.json, narrative; oversight 2 Dec 2026).
 * Each item is story-state decor (Kit.variant): `before` shows until the player meets the side quest, `after` once it is
 * resolved. Signs are a backing card plus an art slot whose prompt id is int.fs_<quest key>_<state> (narrative queue).
 * Callers place them from their own generators (the current cell is the parent); everything here is decor (no colliders).
 */
import { M, tint } from '../../kit/materials';
import type { Kit } from '../../kit/Kit';

const Q = (key: string) => `mission.side_${key}`;
/** A paper or card sign facing (nx, nz), backed so it reads before the art lands. */
export function fsSign(k: Kit, key: string, show: 'before' | 'after', x: number, y: number, z: number, w: number, h: number, nx: number, nz: number, card = '#efe8d4') {
  k.variant(`fs_${key}_${show}`, { quest: Q(key), show }, () => {
    const tx = Math.abs(nz) > 0.5 ? w / 2 : 0.003, tz = Math.abs(nx) > 0.5 ? w / 2 : 0.003;
    k.box(x - tx, y - h / 2, z - tz, x + tx, y + h / 2, z + tz, tint(M.paper, card), { occlude: false });
    k.artSlot('sign', x + nx * 0.004, y, z + nz * 0.004, w, h, nx, nz, undefined, undefined, `int.fs_${key}_${show}`);
  });
}
/** Mugshots taped inside a window (Abend's skip board): a grid of photos and a header card. */
export function fsMugshots(k: Kit, key: string, x: number, y: number, z: number, nz: 1 | -1) {
  k.variant(`fs_${key}_before`, { quest: Q(key), show: 'before' }, () => {
    // the queued art is the whole 3:2 board of mugshots (no name boards); a backing card reads before it lands
    k.box(x - 0.47, y - 0.33, z, x + 0.47, y + 0.3, z + 0.004 * nz, tint(M.paper, '#d8d4cc'), { occlude: false });
    k.box(x - 0.45, y + 0.34, z, x + 0.45, y + 0.48, z + 0.004 * nz, tint(M.paper, '#f0e8c8'), { occlude: false });   // header card
    k.artSlot('sign', x, y - 0.015, z + 0.006 * nz, 0.9, 0.6, 0, nz, undefined, undefined, `int.fs_${key}_before`);
  });
}
/** The postcard of a foreign harbour sticking out of mailbox 11B. */
export function fsPostcard(k: Kit, x: number, y: number, z: number) {
  k.variant('fs_hollis_postcards_before', { quest: Q('hollis_postcards'), show: 'before' }, () => {
    k.box(x - 0.07, y, z - 0.002, x + 0.07, y + 0.09, z - 0.06, tint(M.paper, '#e8d8b0'), { occlude: false });
    k.box(x - 0.06, y + 0.01, z - 0.061, x + 0.06, y + 0.08, z - 0.062, tint(M.paper, '#4a7aa8'), { occlude: false });
  });
}
/** The desk bell and a list of room numbers on the blotter (Corwin desk). */
export function fsDeskRequests(k: Kit, x: number, y: number, z: number) {
  k.variant('fs_desk_requests_before', { quest: Q('desk_requests'), show: 'before' }, () => {
    k.cyl(x, y, z, 0.05, 0.012, M.black, 10); k.cyl(x, y + 0.012, z, 0.045, 0.035, tint(M.chrome, '#c8b070'), 10, { r1: 0.012 });
    k.box(x - 0.32, y, z - 0.12, x - 0.12, y + 0.003, z + 0.14, tint(M.paper, '#f0ead8'), { occlude: false });
    for (let q = 0; q < 6; q++) k.box(x - 0.3, y + 0.003, z - 0.1 + q * 0.04, x - 0.18 - (q % 3) * 0.02, y + 0.004, z - 0.09 + q * 0.04, M.black, { occlude: false });
  });
}
/** A framed, yellowed 'ELEVATOR INSPECTED 1971' certificate by the elevator. */
export function fsElevatorCert(k: Kit, x: number, y: number, z: number, nz: 1 | -1) {
  k.variant('fs_stuck_elevator_before', { quest: Q('stuck_elevator'), show: 'before' }, () => {
    k.box(x - 0.14, y - 0.18, z, x + 0.14, y + 0.18, z + 0.015 * nz, tint(M.woodDark, '#3a2a1a'), { occlude: false });
    k.box(x - 0.11, y - 0.15, z + 0.015 * nz, x + 0.11, y + 0.15, z + 0.017 * nz, tint(M.paper, '#d8c890'), { occlude: false });
    k.artSlot('notice', x, y, z + 0.018 * nz, 0.22, 0.3, 0, nz, undefined, undefined, 'int.fs_stuck_elevator_before');
  });
}
/** A film can with a torn label on the Velvet Moon lobby floor (REEL 4 OF 12). */
export function fsFilmCan(k: Kit, x: number, y: number, z: number) {
  k.variant('fs_projectionist_before', { quest: Q('projectionist'), show: 'before' }, () => {
    k.cyl(x, y, z, 0.19, 0.04, tint(M.steel, '#8a8478'), 14); k.cyl(x, y + 0.04, z, 0.17, 0.002, tint(M.paper, '#d8cca8'), 12);
  });
}
/** A padlock newer than the gate (old 33rd St passage). */
export function fsPadlock(k: Kit, x: number, y: number, z: number) {
  k.variant('fs_passage_shops_before', { quest: Q('passage_shops'), show: 'before' }, () => {
    k.box(x - 0.04, y - 0.05, z - 0.015, x + 0.04, y + 0.03, z + 0.015, tint(M.chrome, '#d8d0b0'), { occlude: false });
    k.tube([x - 0.025, y + 0.03, z], [x + 0.025, y + 0.03, z], 0.025, M.chrome, 8);
  });
}
/** A rubber-banded stack of IOUs on the club's cash box. */
export function fsIOUs(k: Kit, x: number, y: number, z: number) {
  k.variant('fs_club_ious_before', { quest: Q('club_ious'), show: 'before' }, () => {
    for (let q = 0; q < 6; q++) k.box(x - 0.08, y + q * 0.004, z - 0.05, x + 0.08, y + 0.003 + q * 0.004, z + 0.05, tint(M.paper, q % 2 ? '#e8e0c8' : '#f0e8d0'), { occlude: false });
    k.box(x - 0.005, y, z - 0.052, x + 0.005, y + 0.026, z + 0.052, tint(M.rubber, '#8a3a2a'), { occlude: false });
  });
}
/** A half-erased chalkboard of three car models and prices over the usual chalk list (a Ninth Ave garage). */
export function fsChopList(k: Kit, x: number, y: number, z: number, nz: 1 | -1) {
  k.variant('fs_chop_list_before', { quest: Q('chop_list'), show: 'before' }, () => {
    for (let q = 0; q < 3; q++) k.box(x - 0.6, y + 0.25 - q * 0.22, z, x - 0.6 + 0.8 + (q % 2) * 0.25, y + 0.29 - q * 0.22, z + 0.004 * nz, tint(M.paper, '#d8d8d0'), { occlude: false });
    k.box(x + 0.1, y - 0.4, z, x + 0.6, y + 0.35, z + 0.003 * nz, tint(M.paper, '#5a6058'), { occlude: false });   // the erased smear
    k.artSlot('notice', x, y, z + 0.005 * nz, 1.35, 0.9, 0, nz, undefined, undefined, 'int.fs_chop_list_before');
  });
}
/** A faded 1971 wanted poster, edges curled, under newer ones (station-house corridor). */
export function fsWanted1971(k: Kit, x: number, y: number, z: number, nx: number, nz: number) {
  fsSign(k, 'wanted_1971', 'before', x, y, z, 0.42, 0.56, nx, nz, '#c8b890');
}
/** Rent notices slid under the doors along a corridor (rent_day; rent, not eviction: Nick is the reluctant landlord). Flat on the floor. */
export function fsRentNotices(k: Kit, spots: { x: number; z: number; yaw: number }[], y: number) {
  k.variant('fs_rent_day_before', { quest: Q('rent_day'), show: 'before' }, () => {
    for (const s of spots) {
      const c = Math.cos(s.yaw), n = Math.sin(s.yaw), hw = 0.105 * Math.abs(c) + 0.14 * Math.abs(n), hd = 0.14 * Math.abs(c) + 0.105 * Math.abs(n);
      k.box(s.x - hw * 0.9, y + 0.001, s.z - hd * 0.9, s.x + hw * 0.9, y + 0.002, s.z + hd * 0.9, tint(M.paper, '#efe6c8'), { occlude: false });   // backing so it reads before the art lands
      k.artSlot('notice', s.x, y + 0.003, s.z, 0.21, 0.28, 0, 0, undefined, undefined, 'int.fs_rent_day_before', { yaw: s.yaw });
    }
  });
}
/** One rent notice with a corner torn off, dropped on the stair landing (rent_day): the sheet carries the art, the scrap lies beside it. */
export function fsRentTorn(k: Kit, x: number, y: number, z: number) {
  k.variant('fs_rent_day_before_stair', { quest: Q('rent_day'), show: 'before' }, () => {
    k.box(x - 0.095, y + 0.001, z - 0.125, x + 0.095, y + 0.002, z + 0.125, tint(M.paper, '#efe6c8'), { occlude: false });
    k.artSlot('notice', x, y + 0.003, z, 0.21, 0.28, 0, 0, undefined, undefined, 'int.fs_rent_day_before', { yaw: 0.35 });
    k.box(x + 0.16, y + 0.001, z + 0.05, x + 0.24, y + 0.003, z + 0.16, tint(M.paper, '#e8dec0'), { occlude: false });   // the torn-off corner
  });
}
/** After side.high_line: a framed print of a freight train on the High Line, hung behind the Corwin desk (narrative density pass). */
export function fsHighLinePrint(k: Kit, x: number, y: number, z: number, nx: number, nz: number) {
  k.variant('fs_high_line_after', { quest: Q('high_line'), show: 'after' }, () => {
    const tx = Math.abs(nz) > 0.5 ? 0.3 : 0.012, tz = Math.abs(nx) > 0.5 ? 0.3 : 0.012;
    k.box(x - tx, y - 0.23, z - tz, x + tx, y + 0.23, z + tz, tint(M.woodDark, '#2a1e14'), { occlude: false });
    k.artSlot('photo', x + nx * 0.014, y, z + nz * 0.014, 0.52, 0.39, nx, nz, undefined, undefined, 'int.fs_high_line_after');
  });
}
/** An easel sign in a hotel lobby (buyers_banquet: WELCOME FURRIERS · BUYERS' DINNER · GRAND BALLROOM), facing heading yaw. */
export function fsEasel(k: Kit, key: string, x: number, z: number, yaw: number) {
  k.variant(`fs_${key}_before`, { quest: Q(key), show: 'before' }, () => {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), BR = tint(M.chrome, '#b8985a');
    for (const s2 of [-1, 1]) k.tube([x + rx * s2 * 0.32 + fx * 0.12, 0, z + rz * s2 * 0.32 + fz * 0.12], [x + rx * s2 * 0.26, 1.75, z + rz * s2 * 0.26], 0.012, BR, 5);
    k.tube([x - fx * 0.45, 0, z - fz * 0.45], [x, 1.6, z], 0.012, BR, 5);
    const bx = x + fx * 0.06, bz = z + fz * 0.06;
    k.box(bx - Math.abs(rx) * 0.33 - Math.abs(fx) * 0.01, 0.75, bz - Math.abs(rz) * 0.33 - Math.abs(fz) * 0.01, bx + Math.abs(rx) * 0.33 + Math.abs(fx) * 0.01, 1.62, bz + Math.abs(rz) * 0.33 + Math.abs(fz) * 0.01, tint(M.paper, '#efe8d4'), { occlude: false });
    k.artSlot('sign', bx + fx * 0.012, 1.185, bz + fz * 0.012, 0.6, 0.8, fx, fz, undefined, undefined, `int.fs_${key}_before`);
  });
}

// ---------------------------------------------------------------- tells in generated units (resolved by buildIndex)
/** Unit-local tells for Tier B units: `w` is the unit width, `d` its depth; the shop window is the z = WALL_T front. */
/** The roof cell's floor height and box of a unit with a roof (vertical.ts roofTop), or null. */
function roofOf(k: Kit) { const i = k.cells.findIndex((cc) => cc.name === 'roof'); if (i < 0) return null; const b = k.cells[i].box; return { i, y: b[1] + 0.5, b }; }
export const UNIT_TELLS: Record<string, (k: Kit, key: string, w: number, d: number) => void> = {
  // side.coop_thief: an empty wire basket left on a parapet, feathers in it (a roof W 32nd-38th)
  coop_thief: (k, key, w) => { const R = roofOf(k); if (!R) return; const pv = k.cur; k.use(R.i); k.variant(`fs_${key}_before`, { quest: Q(key), show: 'before' }, () => {
    const x = Math.max(1, w * 0.3), z = 0.6, y = R.y + 0.9;   // on the street parapet
    for (let s2 = -0.25; s2 <= 0.25; s2 += 0.05) { k.box(x + s2 - 0.003, y, z - 0.2, x + s2 + 0.003, y + 0.3, z - 0.197, tint(M.steel, '#8a8a82'), { occlude: false }); k.box(x + s2 - 0.003, y, z + 0.197, x + s2 + 0.003, y + 0.3, z + 0.2, tint(M.steel, '#8a8a82'), { occlude: false }); }
    k.box(x - 0.25, y, z - 0.2, x + 0.25, y + 0.01, z + 0.2, tint(M.steel, '#7a7a72'), { occlude: false });
    for (let q = 0; q < 5; q++) k.box(x - 0.15 + q * 0.07, y + 0.01, z - 0.1 + (q % 2) * 0.1, x - 0.1 + q * 0.07, y + 0.02, z - 0.06 + (q % 2) * 0.1, tint(M.paintGrey, '#c8c4bc'), { occlude: false });   // feathers
    k.marker('prop', x, y, z, 'an empty pigeon basket, feathers in it');
  }); k.use(pv); },
  // side.water_tank_radio: chalk hearts and an arrow on the tar pointing at the water tank (before); after: washed away and
  // a second set in a different hand on the far side, pointing back
  water_tank_radio: (k, key, w) => { const R = roofOf(k); if (!R) return; const pv = k.cur; k.use(R.i);
    const tx = Math.max(1.8, w * 0.35), tz = 9;   // the tank this roof's chalk points at
    for (const [lx, lz] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) k.box(tx + lx - 0.07, R.y, tz + lz - 0.07, tx + lx + 0.07, R.y + 3.0, tz + lz + 0.07, M.steel, { collide: true });
    k.box(tx - 1.3, R.y + 3.0, tz - 1.3, tx + 1.3, R.y + 3.12, tz + 1.3, M.steel, { occlude: false });
    k.cyl(tx, R.y + 3.12, tz, 1.5, 3.2, tint(M.wood, '#6a5038'), 16, { top: false }); k.cyl(tx, R.y + 6.32, tz, 1.6, 0.8, tint(M.wood, '#5a4030'), 16, { r1: 0.12 });
    const CHALK = tint(M.enamelWhite, '#e8e4dc');
    const heart = (hx: number, hz: number, s2: number) => { for (let q = 0; q < 10; q++) { const a = (q / 10) * Math.PI * 2, rx = Math.sin(a) ** 3 * 0.25 * s2, rz = -(Math.cos(a) * 0.2 - Math.cos(2 * a) * 0.08 - Math.cos(3 * a) * 0.03) * s2; k.box(hx + rx - 0.02, R.y + 0.002, hz + rz - 0.02, hx + rx + 0.02, R.y + 0.004, hz + rz + 0.02, CHALK, { occlude: false }); } };
    k.variant(`fs_${key}_before`, { quest: Q(key), show: 'before' }, () => { heart(tx - 1.2, tz - 4.0, 1); heart(tx - 0.5, tz - 3.6, 0.8); for (let q = 0; q < 6; q++) k.box(tx - 0.3 + q * 0.0, R.y + 0.002, tz - 3.0 + q * 0.25, tx - 0.26, R.y + 0.004, tz - 2.8 + q * 0.25, CHALK, { occlude: false }); k.marker('prop', tx, R.y, tz - 3.4, 'chalk hearts and an arrow toward the water tank'); });
    k.variant(`fs_${key}_after`, { quest: Q(key), show: 'after' }, () => { heart(tx + 1.8, tz + 2.2, 0.9); heart(tx + 2.4, tz + 2.6, 0.7); k.marker('prop', tx + 2, R.y, tz + 2.4, 'a second set of hearts in a different hand, pointing back'); });
    k.use(pv); },
  // side.tin_birds: a window full of wind-up tin birds on wire perches; one still chirping (a sound-source prop marker)
  tin_birds: (k, key, w) => k.variant(`fs_${key}_before`, { quest: Q(key), show: 'before' }, () => {
    const z = 0.65, y0 = 0.9;
    for (let row = 0; row < 3; row++) {
      const y = y0 + row * 0.38, xa = 0.6, xb = Math.min(w - 0.6, 4.5);
      k.tube([xa, y, z], [xb, y, z], 0.004, tint(M.steel, '#8a8478'), 3);
      for (let x = xa + 0.15; x < xb - 0.1; x += 0.22) {
        const c = ['#c84a32', '#3a7ac8', '#d8b020', '#3a9a5a'][Math.floor(x * 7 + row) % 4];
        k.box(x - 0.05, y + 0.005, z - 0.025, x + 0.05, y + 0.06, z + 0.025, tint(M.chrome, c), { occlude: false });
        k.box(x + 0.04, y + 0.04, z - 0.008, x + 0.07, y + 0.05, z + 0.008, tint(M.chrome, '#d8a020'), { occlude: false });   // beak
      }
    }
    k.marker('prop', (0.6 + Math.min(w - 0.6, 4.5)) / 2, y0 + 0.4, z, 'one tin bird still chirping (sound source)');
  }),
  // side.hat_wind: hats on wooden heads in the window, one head bare
  hat_wind: (k, key, w) => k.variant(`fs_${key}_before`, { quest: Q(key), show: 'before' }, () => {
    const z = 0.7, n = Math.max(3, Math.min(6, Math.floor((w - 1) / 0.6))), bare = Math.floor(n / 2);
    for (let q = 0; q < n; q++) {
      const x = 0.7 + q * ((w - 1.4) / Math.max(1, n - 1));
      k.cyl(x, 0.9, z, 0.05, 0.45, tint(M.woodLight, '#b08a5a'), 8);                                   // stand
      k.cyl(x, 1.35, z, 0.1, 0.22, tint(M.woodLight, '#c8a070'), 10, { r1: 0.085 });                     // the wooden head
      if (q !== bare) { k.cyl(x, 1.5, z, 0.2, 0.012, tint(M.fabricCamel, ['#3a2a1a', '#7a1a2a', '#2a3a5a', '#e8e0cc'][q % 4]), 14); k.cyl(x, 1.51, z, 0.11, 0.12, tint(M.fabricCamel, ['#3a2a1a', '#7a1a2a', '#2a3a5a', '#e8e0cc'][q % 4]), 12, { r1: 0.1 }); }
    }
    k.marker('prop', 0.7 + bare * ((w - 1.4) / Math.max(1, n - 1)), 1.4, z, 'the bare wooden head');
  }),
  // side.lost_shoe: a stencilled plate on the freight elevator gate at the back: FREIGHT ONLY · GATE STICKS · LIFT HARD
  lost_shoe: (k, key, w, d) => k.variant(`fs_${key}_before`, { quest: Q(key), show: 'before' }, () => {
    const x = w / 2, z = d - 0.45;
    for (let s2 = -0.8; s2 <= 0.8; s2 += 0.1) k.box(x + s2 - 0.008, 0.05, z - 0.01, x + s2 + 0.008, 2.1, z + 0.01, tint(M.steel, '#6a6a62'), { occlude: false });   // the gate's slats
    k.box(x - 0.85, 2.08, z - 0.03, x + 0.85, 2.16, z + 0.03, tint(M.steel, '#5a5a52'), { occlude: false });
    k.box(x - 0.25, 1.35, z - 0.035, x + 0.25, 1.55, z - 0.025, tint(M.paintGrey, '#c8b878'), { occlude: false });
    k.artSlot('notice', x, 1.45, z - 0.04, 0.48, 0.18, 0, -1, undefined, undefined, `int.fs_${key}_before`);
  }),
  // side.caption: framed magazine cartoons along the bar wall; one empty frame marked NEXT WEEK
  caption: (k, key, _w, d) => k.variant(`fs_${key}_before`, { quest: Q(key), show: 'before' }, () => {
    const x = 0.03, n = Math.max(4, Math.min(8, Math.floor((d - 3) / 0.55)));
    for (let q = 0; q < n; q++) {
      const z = 1.6 + q * 0.55, empty = q === n - 2;
      k.box(x, 1.55, z - 0.2, x + 0.02, 2.0, z + 0.2, tint(M.woodDark, '#2a1e14'), { occlude: false });
      k.box(x + 0.02, 1.58, z - 0.17, x + 0.025, 1.97, z + 0.17, tint(M.paper, empty ? '#d8d0bc' : '#efe8d4'), { occlude: false });
      if (empty) k.artSlot('notice', x + 0.027, 1.775, z, 0.3, 0.36, 1, 0, undefined, undefined, `int.fs_${key}_before`);   // NEXT WEEK
      else k.artSlot('photo', x + 0.027, 1.775, z, 0.3, 0.36, 1, 0);
    }
  }),
};
