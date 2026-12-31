/** Where the look critic's pictures are taken from (spots.ts takes them, views.ts writes them out for any engine). */
type V3 = [number, number, number];
export interface Person { arch: string; seed: number; at: [number, number]; yaw: number; hero?: string; /** caught in mid-step after so many seconds of walking (the same step every time) */ walk?: number }
export interface Spot { label: string; at: V3; to: V3; time: string; clear?: number; /** wait for nobody within so many meters in front of the lens */ alone?: number; /** story day, e.g. 1974-07-13 */ date?: string; /** 0..1: how wet the street is, whatever the weather (after rain) */ wet?: number; weather: 'clear' | 'overcast' | 'rain'; fov?: number; people?: Person[]; car?: { cls: string; variant: number; at: [number, number]; yaw: number }; /** the sim's people and moving cars within so many meters of the lens are not shown: for the reference views, which must be the same every time */ empty?: number; room?: string; horse?: { at: [number, number]; yaw: number } }
/** at, to: world x, height above the drawn ground, z (rooms: above the street door's floor). */
export const SPOTS: Record<string, Spot> = {
  street_noon: { label: 'W 23rd St, looking west', at: [-29, 1.65, -42], to: [-75, 4, -31], time: '13:00', weather: 'clear' },
  shops_noon: { label: 'shop fronts, W 23rd St', at: [-90, 1.65, -42], to: [-104, 2, -45.6], time: '13:00', weather: 'clear' },
  wall_close: { label: 'wall base and doorway, 186 Fifth Ave', at: [-42.5, 1.6, -20.6], to: [-46.5, 0.9, -16.3], time: '13:00', weather: 'clear' },
  ground_close: { label: 'sidewalk, curb and road at your feet', at: [-29, 1.65, -44], to: [-26.2, 0, -47], time: '13:00', weather: 'clear' },
  car_sun: { label: 'a parked car at 4 m, sun', at: [-14.6, 1.6, -24.6], to: [-18.8, 0.7, -20.6], time: '14:00', weather: 'clear', car: { cls: 'sedan', variant: 3, at: [-19.4, -20.4], yaw: 4 } },
  taxi_shade: { label: 'a taxi at 3 m in open shade, sidewalk beyond', at: [-58.5, 1.65, -20.6], to: [-63, 0.8, -23], time: '13:00', weather: 'clear', car: { cls: 'taxi', variant: 3, at: [-63.4, -23.2], yaw: 90 } },
  truck_golden: { label: 'a step van at 5 m, into the low sun', at: [-38, 1.65, -41.6], to: [-45, 1.5, -38.2], time: '19:15', weather: 'clear', car: { cls: 'step_van', variant: 5, at: [-45.6, -38.4], yaw: 90 } },
  props_close: { label: 'mailbox and newsstand, Broadway and 23rd', at: [19.6, 1.55, -23.2], to: [17.6, 0.8, -21.2], time: '13:00', weather: 'clear' },
  horse: { label: 'a horse at 3 m, Madison Square', at: [57, 1.65, -84], to: [54.6, 1.2, -86.6], time: '16:00', weather: 'clear', horse: { at: [54.4, -86.8], yaw: 60 } },
  face_sun: { label: 'a face in conversation, sun', at: [55.2, 1.62, -88.4], to: [56.1, 1.55, -89.1], time: '15:00', weather: 'clear', people: [{ arch: 'commuter', seed: 42, at: [56.1, -89.1], yaw: 12 }] },
  face_shade: { label: 'a face in conversation, open shade', at: [-60.2, 1.62, -19.4], to: [-61.3, 1.55, -19.1], time: '13:00', weather: 'clear', people: [{ arch: 'commuter', seed: 77, at: [-61.3, -19.1], yaw: 0 }] },
  pair: { label: 'two people at 3 m', at: [-29, 1.65, -62], to: [-27.4, 1.1, -65], time: '15:00', weather: 'clear', people: [{ arch: 'commuter', seed: 42, at: [-27.8, -65], yaw: 25 }, { arch: 'commuter', seed: 109, at: [-26.7, -65.1], yaw: -20 }] },
  crowd: { label: 'the crowd on the sidewalk, Fifth Ave', at: [-29.5, 1.65, -48], to: [-29, 1.4, -72], time: '17:30', weather: 'clear' },
  park_noon: { label: 'Madison Square Park under the trees', at: [62, 1.65, -92], to: [20, 4, -60], time: '13:00', weather: 'clear' },
  avenue_noon: { label: 'up Fifth, long distance', at: [-29, 1.65, -70], to: [-18, 13, -230], time: '11:00', weather: 'clear' },
  flatiron_golden: { label: 'the Flatiron, golden hour', at: [28, 1.65, -60], to: [7, 18, 0], time: '19:15', weather: 'clear' },
  street_rain: { label: 'W 23rd St, rain', at: [-29, 1.65, -42], to: [-75, 4, -31], time: '15:00', weather: 'rain' },
  rain_night: { label: 'W 23rd St, rain at night', at: [-90, 1.65, -42], to: [-60, 2.5, -30], time: '22:30', weather: 'rain' },
  dusk: { label: 'Fifth and 23rd at dusk', at: [28, 1.65, -60], to: [-30, 7, -30], time: '20:45', weather: 'clear' },
  shops_night: { label: 'shop fronts at night', at: [-90, 1.65, -42], to: [-104, 2, -45.6], time: '22:30', weather: 'clear' },
  park_night: { label: 'the park at night', at: [62, 1.65, -92], to: [20, 4, -60], time: '22:30', weather: 'clear' },
  diner_day: { label: 'a diner, 184 Fifth Ave, day', at: [-35, 1.65, 0.4], to: [-46, 1.1, 0.9], time: '13:00', weather: 'clear', room: 'diner' },
  bar_night: { label: 'a bar, W 23rd St, night', at: [-68.4, 1.65, -48.5], to: [-66.6, 1.1, -60], time: '22:30', weather: 'clear', room: 'bar' },
  herald_noon: { label: 'W 28th St near Sixth, outside the baked block', at: [-250, 1.65, -436.4], to: [-310, 4, -427], time: '13:00', weather: 'clear' },
};
/** Extra noon views for settling the light levels (not part of the 24): sunlit and shaded asphalt and sidewalk in one picture. --only names them (--only=none with --live: no pictures but the jobs'). */
const NOON = { time: '13:00', weather: 'clear' as const };
Object.assign(SPOTS, {
  cal_fifth: { label: 'Fifth Ave, looking south', at: [-29, 1.65, -100], to: [-20, 1, -60], ...NOON },
  cal_broadway: { label: 'Broadway, looking south from the square', at: [-0.5, 1.65, -89.5], to: [22, 1, -40], ...NOON },
  cal_w31: { label: 'W 31st St, side street outside the bake', at: [-120, 1.65, -672.6], to: [-160, 1, -665.5], ...NOON },
  // the minutes after sunset, sky still bright, road going dark
  // the sun going down, one view at four hours; then toward the sun and away from it
  eve_1820: { label: 'the Flatiron, 18:20', at: [28, 1.65, -60], to: [7, 18, 0], time: '18:20', weather: 'clear' },
  eve_1910: { label: 'the Flatiron, 19:10', at: [28, 1.65, -60], to: [7, 18, 0], time: '19:10', weather: 'clear' },
  eve_1945: { label: 'the Flatiron, 19:45', at: [28, 1.65, -60], to: [7, 18, 0], time: '19:45', weather: 'clear' },
  eve_2015: { label: 'the Flatiron, 20:15', at: [28, 1.65, -60], to: [7, 18, 0], time: '20:15', weather: 'clear' },
  eve_lit_1820: { label: 'the Flatiron from Fifth Ave, its sunlit side, 18:20', at: [-31, 1.65, -92], to: [2, 26, 0], time: '18:20', weather: 'clear' },
  eve_lit_1910: { label: 'the Flatiron from Fifth Ave, its sunlit side, 19:10', at: [-31, 1.65, -92], to: [2, 26, 0], time: '19:10', weather: 'clear' },
  eve_lit_1945: { label: 'the Flatiron from Fifth Ave, its sunlit side, 19:45', at: [-31, 1.65, -92], to: [2, 26, 0], time: '19:45', weather: 'clear' },
  eve_lit_2015: { label: 'the Flatiron from Fifth Ave, its sunlit side, 20:15', at: [-31, 1.65, -92], to: [2, 26, 0], time: '20:15', weather: 'clear' },
  // one clear afternoon in three places: what makes it look dusty
  dust_mcalpin: { label: 'Hotel McAlpin across Herald Square, 17:00', at: [-346, 1.65, -884], to: [-287, 34, -848], time: '17:00', weather: 'clear' },
  dust_mcalpin2: { label: 'Hotel McAlpin from W 34th St, 17:00', at: [-334, 1.65, -900], to: [-285, 34, -850], time: '17:00', weather: 'clear' },
  dust_flatiron: { label: 'the Flatiron from Fifth Ave, 17:00', at: [-31, 1.65, -92], to: [2, 26, 0], time: '17:00', weather: 'clear' },
  dust_23rd: { label: 'W 23rd St, looking west, 17:00', at: [-29, 1.65, -42], to: [-75, 4, -31], time: '17:00', weather: 'clear' },
  eve_west: { label: 'W 23rd St into the low sun, 19:10', at: [-29, 1.65, -42.4], to: [-75, 3.4, -33], time: '19:10', weather: 'clear' },
  eve_east: { label: 'W 23rd St, away from the low sun, 19:10', at: [-75, 1.65, -42.4], to: [-20, 5, -36], time: '19:10', weather: 'clear' },
  dusk_fifth: { label: 'Fifth Ave, looking south, 20:28', at: [-29, 1.65, -100], to: [-20, 1, -60], time: '20:28', weather: 'clear' },
  dusk_23rd: { label: 'W 23rd St, looking west, 20:44', at: [-29, 1.65, -42], to: [-75, 4, -31], time: '20:44', weather: 'clear' },
  // two leads side by side: deep and light skin in one light
  skin_shade: { label: 'Delphine and Nick in open shade', at: [-60.2, 1.62, -19.6], to: [-61.9, 1.45, -19.1], ...NOON, people: [{ arch: 'commuter', hero: 'char.delphine_moore', seed: 1, at: [-61.75, -19.5], yaw: -8 }, { arch: 'commuter', hero: 'char.nick_varelas', seed: 1, at: [-61.55, -18.85], yaw: 8 }] },
  skin_sun: { label: 'Delphine and Nick in the sun', at: [-60.2, 1.62, -42.6], to: [-61.9, 1.45, -42.1], ...NOON, people: [{ arch: 'commuter', hero: 'char.delphine_moore', seed: 1, at: [-61.75, -42.5], yaw: -8 }, { arch: 'commuter', hero: 'char.nick_varelas', seed: 1, at: [-61.55, -41.85], yaw: 8 }] },
  oc_shops: { label: 'shop fronts under full cloud, 9:30', at: [-90, 1.65, -42], to: [-104, 1.6, -45.6], time: '09:30', weather: 'overcast' },
  oc_street: { label: 'W 23rd under full cloud, 9:30', at: [-29, 1.65, -42], to: [-75, 2, -41], time: '09:30', weather: 'overcast' },
  jam_night: { label: 'Fifth and W 23rd, traffic at night', at: [-14.6, 1.5, -24.6], to: [-60, 4.2, -31], time: '22:30', weather: 'clear', clear: 11.5 },
  jam_dusk: { label: 'Fifth and W 23rd, traffic at dusk', at: [-14.6, 1.5, -24.6], to: [-60, 4.2, -31], time: '20:45', weather: 'clear', clear: 11.5 },
  // asked for by exteriors 2 and oversight, 30 December 2026
  herald_night: { label: 'Hotel McAlpin from Herald Square, 21:30', at: [-386, 1.7, -908], to: [-300, 37, -880], time: '21:30', weather: 'clear', clear: 11.5 },
  herald_hotel: { label: 'Hotel McAlpin from the island in Herald Square, 21:30', at: [-356, 1.7, -936], to: [-286, 37, -872], time: '21:30', weather: 'clear', clear: 11.5 }, // the hotel in the middle, without the department store's wall (oversight)
  herald_eve: { label: 'Hotel McAlpin from Herald Square, 18:30', at: [-386, 1.7, -908], to: [-300, 37, -880], time: '18:30', weather: 'clear' },
  chelsea_dusk: { label: 'Hotel Chelsea, W 23rd, 20:30', at: [-668, 1.7, -43.5], to: [-706, 20, -16], time: '20:30', weather: 'clear' }, // exteriors 7's camera
  // candidates for a first picture that passes
  walk_fifth: { label: 'Fifth at W 23rd from the sidewalk at dusk', at: [-28.4, 1.65, -7.8], to: [-27.2, 3.0, -40], time: '20:45', weather: 'clear', clear: 5, alone: 9 }, // up Fifth, the counter's window near at left (oversight)
  walk_23rd: { label: 'W 23rd from the corner of Fifth at dusk', at: [-28.2, 1.65, -20.4], to: [-70, 3.4, -23.4], time: '20:45', weather: 'clear', clear: 5, alone: 9 }, // along the lit sign into the evening sky
  near_dusk: { label: 'Fifth and W 23rd at dusk, two steps nearer', at: [-16.2, 1.5, -24.8], to: [-60, 6.6, -30.2], time: '20:45', weather: 'clear', clear: 11.5 }, // less empty road: sign and people fill more (oversight)
  jam_noon: { label: 'Fifth and W 23rd, 13:00', at: [-14.6, 1.5, -24.6], to: [-60, 4.2, -31], time: '13:00', weather: 'clear', clear: 11.5 },
  jam_eve: { label: 'Fifth and W 23rd into the low sun, 19:40', at: [-14.6, 1.5, -24.6], to: [-60, 4.2, -31], time: '19:40', weather: 'clear', clear: 11.5 },
  after_rain: { label: 'Fifth and W 23rd after rain, 18:10', at: [-14.6, 1.5, -24.6], to: [-60, 4.2, -31], time: '18:10', weather: 'clear', wet: 0.8, clear: 11.5 },
  sunset_34: { label: 'W 34th St west, July 13, 20:17', at: [-560, 1.65, -909.4], to: [-640, 7, -909.4], time: '20:17', date: '1974-07-13', weather: 'clear', clear: 11.5 },
  sunset_canopy: { label: 'W 34th St west from under the store canopy, July 13, 20:17', at: [-578, 1.65, -921.2], to: [-700, 6.5, -912], time: '20:17', date: '1974-07-13', weather: 'clear', clear: 5, alone: 8 }, // (oversight)
  // the ONE reference car and the ONE reference person (oversight, 2026-12-31): always these views, until they stand at 40
  ref_car_day: { label: 'reference cab at 8 m, three-quarter front, 13:00', at: [-55.9, 1.6, -20.4], to: [-63.4, 0.75, -23.2], time: '13:00', weather: 'clear', empty: 30, car: { cls: 'taxi', variant: 3, at: [-63.4, -23.2], yaw: 270 } },
  ref_car_night: { label: 'reference cab at 8 m, three-quarter front, 21:30', at: [-55.9, 1.6, -20.4], to: [-63.4, 0.75, -23.2], time: '21:30', weather: 'clear', empty: 30, car: { cls: 'taxi', variant: 3, at: [-63.4, -23.2], yaw: 270 } },
  ref_person_3_front: { label: 'reference people at 3 m, front, in mid-step: man left, woman right', at: [-60.2, 1.62, -19.6], to: [-63.2, 0.95, -19.42], time: '13:00', weather: 'clear', empty: 30, people: [{ arch: 'npc.reference_man', seed: 70919, at: [-63.2, -19.92], yaw: 12, walk: 3.3 }, { arch: 'npc.reference_woman', seed: 77892, at: [-63.2, -18.92], yaw: 12, walk: 3.7 }] },
  ref_person_3_back: { label: 'reference people at 3 m, back, in mid-step: man left, woman right', at: [-60.2, 1.62, -19.6], to: [-63.2, 0.95, -19.42], time: '13:00', weather: 'clear', empty: 30, people: [{ arch: 'npc.reference_man', seed: 70919, at: [-63.2, -19.92], yaw: 192, walk: 3.3 }, { arch: 'npc.reference_woman', seed: 77892, at: [-63.2, -18.92], yaw: 192, walk: 3.7 }] },
  ref_person_6_front: { label: 'reference people at 6 m, front, in mid-step: man left, woman right', at: [-60.2, 1.62, -19.6], to: [-66.2, 0.95, -19.24], time: '13:00', weather: 'clear', empty: 30, people: [{ arch: 'npc.reference_man', seed: 70919, at: [-66.2, -19.74], yaw: 12, walk: 3.3 }, { arch: 'npc.reference_woman', seed: 77892, at: [-66.2, -18.74], yaw: 12, walk: 3.7 }] },
  ref_person_6_back: { label: 'reference people at 6 m, back, in mid-step: man left, woman right', at: [-60.2, 1.62, -19.6], to: [-66.2, 0.95, -19.24], time: '13:00', weather: 'clear', empty: 30, people: [{ arch: 'npc.reference_man', seed: 70919, at: [-66.2, -19.74], yaw: 192, walk: 3.3 }, { arch: 'npc.reference_woman', seed: 77892, at: [-66.2, -18.74], yaw: 192, walk: 3.7 }] },
  // the Empire State Building, views by exteriors 6 (tools/exteriors/fifth_shots.ts); the owner asked for it on 2026-12-31
  esb_up_day: { label: 'Empire State Building, up from W 33rd and Fifth, 13:00', at: [-9, 1.7, -812], to: [-88, 160, -860], time: '13:00', weather: 'clear', clear: 8 },
  esb_up_dusk: { label: 'Empire State Building, up from W 33rd and Fifth, 20:40', at: [-9, 1.7, -812], to: [-88, 160, -860], time: '20:40', weather: 'clear', clear: 8 },
  esb_door: { label: 'Empire State Building, its door from across Fifth, 10:00', at: [-9, 1.7, -863], to: [-37, 9, -863], time: '10:00', weather: 'clear', empty: 30 },
  esb_door_5: { label: 'Empire State Building, its door at 5 m, 10:00', at: [-31.8, 1.65, -863], to: [-37, 3.1, -863], time: '10:00', weather: 'clear', empty: 30 },
  esb_far_sunset: { label: 'Empire State Building from Madison Square at sunset, 19:55', at: [20, 1.7, -87], to: [-101, 215, -860], time: '19:55', weather: 'clear', clear: 8 },
  esb_far_night: { label: 'Empire State Building from Madison Square at night, 22:30', at: [20, 1.7, -87], to: [-101, 215, -860], time: '22:30', weather: 'clear', clear: 8 }, // run it with --q=flood=1: in the city the floodlights only burn from July 4, 1974 on
  walk_feet: { label: 'the sidewalk at one\'s feet, Fifth above W 23rd, 13:00', at: [-31, 1.65, -50], to: [-31.6, 0, -55], time: '13:00', weather: 'clear', empty: 12 }, // streets' own view walk_fifth
  w28_night: { label: 'W 28th St west of Sixth, 02:30, empty', at: [-250, 1.65, -432], to: [-310, 5, -427], time: '02:30', weather: 'clear', clear: 20, alone: 20 },
  martingale_dusk: { label: 'Hotel Martingale from Sixth Avenue, 20:35', at: [-346.5, 1.7, -728], to: [-268, 52, -765], time: '20:35', weather: 'clear', clear: 8 }, // camera by exteriors 3, 1.5 m aside of a lamp post
  // streets nearly empty by the hour, so that road, houses and light are judged by themselves (people and cars near the lens are named first in every blind test, 2026-12-31)
  dawn_23rd: { label: 'Fifth and W 23rd before sunrise, 04:50', at: [-16.2, 1.5, -24.8], to: [-60, 6.6, -30.2], time: '04:50', weather: 'clear', clear: 20, alone: 20 },
  dawn_hotel: { label: 'Hotel McAlpin before sunrise, 04:50', at: [-356, 1.7, -936], to: [-286, 37, -872], time: '04:50', weather: 'clear', clear: 20, alone: 20 },
  hotel_up: { label: 'Hotel McAlpin, looking up, 21:30', at: [-340, 1.7, -921], to: [-286, 62, -872], time: '21:30', weather: 'clear' },
  crowns_up: { label: 'Madison Square, up into the crowns, 18:00', at: [88, 1.6, -160], to: [84, 36, -100], time: '18:00', weather: 'clear' }, // the park view, looking up
  park_across: { label: 'Madison Square across the light, 18:00', at: [88, 1.6, -160], to: [84, 3.0, -100], time: '18:00', weather: 'clear' },
  park_lit: { label: 'Madison Square with the sun behind, 18:00', at: [40, 1.7, -150], to: [139.6, 8.7, -141.3], time: '18:00', weather: 'clear' },
  // views for the best frames of a build: nothing placed by this script, only what the game itself shows
  best_golden: { label: 'W 23rd St into the low sun', at: [-29, 1.65, -42.4], to: [-75, 3.4, -33], time: '19:15', weather: 'clear' },
  best_flatiron: { label: 'the Flatiron from the square, morning', at: [6, 1.65, -84], to: [6, 13, -2], time: '10:00', weather: 'clear' },
  best_park: { label: 'Madison Square under the planes, afternoon', at: [62, 1.65, -92], to: [22, 4.5, -58], time: '16:30', weather: 'clear' },
  best_rain: { label: 'W 23rd St in the rain', at: [-57, 1.65, -20.8], to: [-110, 4.5, -31], time: '15:00', weather: 'rain' },
  best_rain_night: { label: 'W 23rd St, rain at night', at: [-92, 1.65, -42.2], to: [-60, 3, -29], time: '22:30', weather: 'rain' },
  best_dusk: { label: 'Fifth and 23rd at dusk, wet', at: [28, 1.65, -60], to: [6, 13, 0], time: '20:45', weather: 'rain' },
  best_shops_night: { label: 'neon on W 23rd St', at: [-88, 1.65, -41.8], to: [-108, 2.6, -45], time: '22:00', weather: 'clear' },
});
