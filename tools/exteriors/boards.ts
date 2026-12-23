/** Exteriors board cameras (world metres; y is height above the ground: boards pass camrel=1). */
export interface Board { title: string; building: string; from: number[]; to: number[]; times: string[]; extra?: Record<string, string>; ref?: string; refCaption?: string; weather?: Record<string, string>; /** other hero groups in view, installed too */ alsoInstall?: string[];
  /** clear glass over interiors' units (only meaningful in a build that has interiors' slice units) */ clearGlass?: boolean }
export const BOARDS: Record<string, Board> = {
  /** Board 1: the Western Union Building (186 Fifth Ave, SW corner of 5th & 23rd) from across 23rd St, street level. */
  wu_facade: {
    title: 'Exteriors board 1: Western Union Building, 186 Fifth Ave (5th & 23rd), street level. LOW | HIGH | ULTRA',
    building: 'wu186', from: [-22, 1.7, -33], to: [-44, 8.5, -16.3], alsoInstall: ['flatiron', 'f200', 'w23_669'], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' }, extra: { camrel: '1', seed: '1974' },
    ref: 'references/img/documerica_554293.jpg', refCaption: 'PD reference: DOCUMERICA 554293, 6th Ave & 32nd St, Aug 1973 (NARA). Not this corner: period loft facades, AC units, signs, grime', // sim=0: no crowd or traffic, so HIGH and ULTRA compare like for like
  },
  /** Board 1b: close at street level on the 23rd St face (window interiors, streaks, AC units, shopfront). */
  wu_close: {
    title: 'Exteriors board 1b: Western Union Building, 23rd St face, close (8 m). LOW | HIGH | ULTRA',
    building: 'wu186', from: [-41, 1.7, -27], to: [-47, 9.5, -16.3], alsoInstall: ['w23_669'], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' },
    ref: 'references/img/documerica_554293.jpg', refCaption: 'PD reference: DOCUMERICA 554293, 6th Ave & 32nd St, Aug 1973 (NARA). Not this corner: period loft facades, AC units, signs, grime',
  },
  /** Board 2: the Flatiron prow from the north, across 23rd St (engine's U3 "Flatiron prow close" camera). */
  flatiron_prow: {
    title: 'Exteriors board 2: Flatiron Building prow from 23rd St (~40 m). LOW | HIGH | ULTRA',
    building: 'flatiron', from: [9, 1.7, -52], to: [3, 26, 0], alsoInstall: ['wu186', 'f200'], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' },
    ref: 'references/img/documerica_554293.jpg', refCaption: 'PD reference: DOCUMERICA 554293, 6th Ave & 32nd St, Aug 1973 (NARA). Not this building: period street, signs, grime',
  },
  /** Board 3: 200 Fifth (Toy Center) from the 23rd St / Fifth Ave crossing. */
  f200_corner: {
    title: 'Exteriors board 3: 200 Fifth Ave (Fifth Avenue Building / Toy Center) from 23rd & 5th. LOW | HIGH | ULTRA',
    building: 'f200', from: [-6, 1.7, -27], to: [-46, 18, -52], alsoInstall: ['flatiron', 'wu186'], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' },
    ref: 'references/img/documerica_554293.jpg', refCaption: 'PD reference: DOCUMERICA 554293, 6th Ave & 32nd St, Aug 1973 (NARA). Not this building: period street, signs, grime',
  },
  /** Board 2b: the canonical wedge. On the bisector of the Fifth Ave and Broadway fronts, ~70 m north of the nose
   *  (Fifth Ave roadway near 25th St), so the 2 m prow faces the camera and both fronts recede. */
  flatiron_wedge: {
    title: 'Exteriors board 2b: Flatiron, the canonical wedge from Fifth Ave at 25th St, Madison Square Park on the left. LOW | HIGH | ULTRA',
    building: 'flatiron', from: [-13, 1.7, -190], to: [0, 34, -12], alsoInstall: ['wu186', 'f200', 'b1107'], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' },
    ref: 'references/img/documerica_554293.jpg', refCaption: 'PD reference: DOCUMERICA 554293, Aug 1973 (NARA). Not this building',
  },
  /** Board 1c (with interiors): the telegraph office through the Fifth Ave door bay, clear glass. Shoot it from a build
   *  that has interiors' slice units (their branch merged locally); on this branch alone the glass shows an empty shell. */
  wu_telegraph: {
    title: 'Board 1c: 186 Fifth, the telegraph office through the Fifth Ave front (with interiors). LOW | HIGH | ULTRA',
    building: 'wu186', from: [-23.5, 1.6, -25.5], to: [-33.5, 2.6, -13.5], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['flatiron', 'f200'], clearGlass: true,
  },
  /** Board 4: the prow plaza at 23rd & Fifth/Broadway: the BMT-stairs newsstand kiosk, hydrant, wire basket, road and kerb. */
  prow_plaza: {
    title: 'Board 4: the Flatiron prow plaza at 23rd St: newsstand kiosk, street props, road dressing. LOW | HIGH | ULTRA',
    building: 'flatiron', from: [-14, 1.6, -27], to: [-6, 1.2, -16], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'f200'],
  },
  /** Board 2c: the Flatiron from the Worth Square island (~120 m, between 24th and 25th), the judging distance for its
   *  far detail (rustication, courses, cornice shadow line, reveals, the limestone/terracotta break). */
  flatiron_worth: {
    title: 'Board 2c: Flatiron from the Worth Square island (~120 m). LOW | HIGH | ULTRA',
    building: 'flatiron', from: [-16, 1.7, -135], to: [2, 40, -5], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'f200', 'b1107'],
  },
  /** Board 5 (lived-in block, item 1): the street-furniture kit at 23rd & Broadway: the BMT stair railing and globes,
   *  the payphone, the parking-meter row, the alarm pedestal; turned metal and chipped street paint. */
  street_kit: {
    title: 'Board 5: street furniture at 23rd St & Broadway: subway stair, payphone, meters, alarm box. LOW | HIGH | ULTRA',
    building: 'flatiron', from: [35.2, 1.65, -37.6], to: [41.5, 0.9, -43.2], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'f200'],
  },
  /** Board 5b: eye height ~6 m from the FDNY alarm pedestal and ~8 m from the payphone at 22nd St & Broadway (the
   *  slice's closest pair; furniture.json puts no meter near either). */
  street_kit_close: {
    title: 'Board 5b: alarm box and payphone at 22nd St & Broadway, eye height ~6 m. LOW | HIGH | ULTRA',
    building: 'flatiron', from: [30.5, 1.65, 52.8], to: [27.7, 1.2, 47.3], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'f200'],
  },
  /** Board 5c: the parking-meter row on W 23rd St west of Fifth, from 4.5 m along the kerb. */
  street_meters: {
    title: 'Board 5c: parking meters on W 23rd St, eye height ~4.5 m. LOW | HIGH | ULTRA',
    building: 'wu186', from: [-40.5, 1.65, -37.6], to: [-56, 0.95, -40.9], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['flatiron', 'f200'],
  },
  /** Board 5d: 200 Fifth's 23rd St shopfronts from the north kerb, 6–14 m along the front: window neon, fascia boards,
   *  blade signs, gold-leaf glass lettering, loft lettering above. */
  /** interiors' live unit b4914s5 (beauty) through exteriors' clear glass (CLEAR_HOLDS_ROOM=false render), 2 m out on the sidewalk, head-on */
  live_s5_2m: {
    title: 'Live unit b4914s5 (beauty), 200 Fifth 23rd St, from the sidewalk 2 m out, head-on at its window bay (not the pier between its bays), through the shop glass',
    building: 'f200', from: [-98.63, 1.6, -44.3], to: [-98.63, 1.15, -46.4], times: ['15:00', '21:50'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** the same unit ~8 m off: from the kerb edge (the sidewalk is ~5.8 m wide here), 5.5 m along the street */
  live_s5_8m: {
    title: 'Live unit b4914s5 (beauty), 200 Fifth 23rd St, ~8 m off from the kerb edge, oblique, through the shop glass',
    building: 'f200', from: [-93.13, 1.65, -40.5], to: [-98.63, 1.3, -46.3], times: ['15:00', '21:50'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** interiors' live unit b4914s6 (pawn) through exteriors' clear glass (CLEAR_HOLDS_ROOM=false render), 2 m out on the sidewalk, head-on */
  live_s6_2m: {
    title: 'Live unit b4914s6 (pawn), 200 Fifth 23rd St, from the sidewalk 2 m out, head-on at its window bay (not the pier between its bays), through the shop glass',
    building: 'f200', from: [-94.9, 1.6, -44.3], to: [-94.9, 1.15, -46.4], times: ['15:00', '21:50'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** the same unit ~8 m off: from the kerb edge (the sidewalk is ~5.8 m wide here), 5.5 m along the street */
  live_s6_8m: {
    title: 'Live unit b4914s6 (pawn), 200 Fifth 23rd St, ~8 m off from the kerb edge, oblique, through the shop glass',
    building: 'f200', from: [-89.4, 1.65, -40.5], to: [-94.9, 1.3, -46.3], times: ['15:00', '21:50'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** interiors' live unit b4914s8 (bodega) through exteriors' clear glass (CLEAR_HOLDS_ROOM=false render), 2 m out on the sidewalk, head-on */
  live_s8_2m: {
    title: 'Live unit b4914s8 (bodega), 200 Fifth 23rd St, from the sidewalk 2 m out, head-on at its window bay (not the pier between its bays), through the shop glass',
    building: 'f200', from: [-79.98, 1.6, -44.3], to: [-79.98, 1.15, -46.4], times: ['15:00', '21:50'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** the same unit ~8 m off: from the kerb edge (the sidewalk is ~5.8 m wide here), 5.5 m along the street */
  live_s8_8m: {
    title: 'Live unit b4914s8 (bodega), 200 Fifth 23rd St, ~8 m off from the kerb edge, oblique, through the shop glass',
    building: 'f200', from: [-74.48, 1.65, -40.5], to: [-79.98, 1.3, -46.3], times: ['15:00', '21:50'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** walking strip (a): the reflection must slide as the camera moves 1.2 m a frame along 200 Fifth's shops */
  live_walk_a: {
    title: 'Walk strip a: along 200 Fifth 23rd St, 3 m out, camera x -90', building: 'f200', from: [-90, 1.65, -43], to: [-95, 1.45, -46.3],
    times: ['15:00'], weather: { '15:00': 'overcast' }, extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** walking strip (b): the reflection must slide as the camera moves 1.2 m a frame along 200 Fifth's shops */
  live_walk_b: {
    title: 'Walk strip b: along 200 Fifth 23rd St, 3 m out, camera x -88.8', building: 'f200', from: [-88.8, 1.65, -43], to: [-93.8, 1.45, -46.3],
    times: ['15:00'], weather: { '15:00': 'overcast' }, extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** walking strip (c): the reflection must slide as the camera moves 1.2 m a frame along 200 Fifth's shops */
  live_walk_c: {
    title: 'Walk strip c: along 200 Fifth 23rd St, 3 m out, camera x -87.6', building: 'f200', from: [-87.6, 1.65, -43], to: [-92.6, 1.45, -46.3],
    times: ['15:00'], weather: { '15:00': 'overcast' }, extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** interiors' room from its doorway (just inside the shopfront plane, so no glass): the mid-room dressing */
  live_s5_door: {
    title: 'Live unit b4914s5 (beauty) from its doorway, no glass', building: 'f200', from: [-102.36, 1.6, -46.7], to: [-101.16, 1.25, -52],
    times: ['15:00'], weather: { '15:00': 'overcast' }, extra: { camrel: '1', seed: '1974', camfree: '1' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** interiors' room from its doorway (just inside the shopfront plane, so no glass): the mid-room dressing */
  live_s6_door: {
    title: 'Live unit b4914s6 (pawn) from its doorway, no glass', building: 'f200', from: [-91.17, 1.6, -46.7], to: [-89.97, 1.25, -52],
    times: ['15:00'], weather: { '15:00': 'overcast' }, extra: { camrel: '1', seed: '1974', camfree: '1' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** interiors' room from its doorway (just inside the shopfront plane, so no glass): the mid-room dressing */
  live_s8_door: {
    title: 'Live unit b4914s8 (bodega) from its doorway, no glass', building: 'f200', from: [-76.25, 1.6, -46.7], to: [-75.05, 1.25, -52],
    times: ['15:00'], weather: { '15:00': 'overcast' }, extra: { camrel: '1', seed: '1974', camfree: '1' }, alsoInstall: ['wu186', 'flatiron'],
  },
  storefronts_close: {
    title: 'Board 5d: 200 Fifth shopfronts, west end of 23rd St: cards, cans and bags, standpipe, blades, painted signs. LOW | HIGH | ULTRA',
    building: 'f200', from: [-93, 1.65, -39.6], to: [-103.5, 1.6, -45.2], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'flatiron'],
  },
  /** Repro (interiors' report): inside 186 Fifth's telegraph office looking out of the 23rd St side window at 22:00
   *  (yaw 90°, pitch −4°). Low shows a flat grey wash where High is clear. Not a milestone board. */
  wu_inside_test: {
    title: 'Repro: 186 Fifth telegraph office, looking out at 23rd St, 22:00. LOW | HIGH | ULTRA',
    building: 'wu186', from: [-34, 1.6, -12.5], to: [-34, 0.9, -22.5], times: ['22:00'],
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['flatiron', 'f200'], clearGlass: true,
  },
  /** Board 6: the 23rd St BMT stair well in game (engine's 7b cut), from the open end looking down the flight:
   *  tile, treads and nosings, the caged bulbs' baked glow after dusk. */
  subway_well: {
    title: 'Board 6: 23rd St BMT stair well, in game: tile, treads, bulb glow. LOW | HIGH | ULTRA',
    building: 'flatiron', from: [35.9, 1.9, -43.4], to: [41.5, -1.7, -43.6], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' }, alsoInstall: ['wu186', 'f200'],
  },
  /** Board 6b: inside the 23rd St well, mid-flight at eye height, looking down the stair to the landing (treads,
   *  nosings, wear and gum, tile, the bulb falloff). Shoot with --only high/low at 15:00 and 23:00. */
  subway_flight: {
    title: 'Board 6b: 23rd St BMT stair from the top step, eye 1.6 m, looking down ~30 deg (sim paused: no crowd in the stair cone): treads, tile, tags, bulbs. LOW | HIGH | ULTRA',
    building: 'flatiron', from: [38.3, 1.41, -43.6], to: [41.3, -0.32, -43.6], times: ['15:00', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974', sim: '0' }, alsoInstall: ['wu186', 'f200'],
    ref: 'references/img/documerica_548271.jpg', refCaption: 'PD reference: DOCUMERICA 548271, 116th St station walls, May 1973 (NARA). Not this stair: period tile, tag density, grime',
  },
  subway_up: {
    title: 'Board 6c: 23rd St BMT stair from the landing, eye 1.6 m, looking up to the street: risers, rails, tags, daylight. LOW | HIGH | ULTRA',
    building: 'flatiron', from: [42.2, -1.06, -43.6], to: [38.1, -0.04, -43.6], times: ['15:00', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974', sim: '0', camfree: '1' }, alsoInstall: ['wu186', 'f200'],
    ref: 'references/img/documerica_548271.jpg', refCaption: 'PD reference: DOCUMERICA 548271, 116th St station walls, May 1973 (NARA). Not this stair: period tile, tag density, grime',
  },
  subway_treads: {
    title: 'Board 6d: 23rd St BMT stair, mid-flight close on the treads: gum, nosings, centre wear, corner grime (sim paused). LOW | HIGH | ULTRA',
    building: 'flatiron', from: [40.1, 0.3, -43.6], to: [40.9, -1.7, -43.6], times: ['15:00', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974', sim: '0' }, alsoInstall: ['wu186', 'f200'],
  },
  w23_front: {
    title: 'Board 1b: the walk-up west of the Western Union (w23_669, brownstone, PLAUSIBLE) beside the WU front, from across 23rd St. LOW | HIGH | ULTRA',
    building: 'w23_669', from: [-56, 1.7, -36], to: [-66, 7.5, -16.3], alsoInstall: ['wu186', 'f200'], times: ['15:00', '21:50', '23:00'], weather: { '15:00': 'overcast' },
    extra: { camrel: '1', seed: '1974' },
  },
};
