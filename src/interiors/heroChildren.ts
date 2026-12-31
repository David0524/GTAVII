/**
 * Child interiors built inside a parent hero's generator (narrative ids that have no unit of their own). The runtime's
 * ensure(child) builds the parent and resolves with it; the child is the cell named with its id, or the cells whose `unit` is its id (Kit.unitOf).
 * tools/interiors/contentRooms.ts checks this list and every interior id in content/.
 */
export const HERO_CHILDREN: Record<string, string> = {
  'interior.penn_ind_platform': 'interior.penn_station_concourse',
  'interior.arden_back_stairs': 'interior.arden_lobby',
  'interior.corwin_9f': 'interior.corwin_lobby',
  'interior.corwin_floor11': 'interior.corwin_lobby',
  'interior.varelas_vault': 'interior.varelas_office',
  'interior.lisle_conference': 'interior.lisle_office',
  'interior.lisle_records': 'interior.lisle_office',
  'interior.corwin_basement': 'interior.corwin_lobby',
  'interior.corwin_elevator_shaft': 'interior.corwin_lobby',
  'interior.passage_33rd': 'interior.herald_sq_station',
  'interior.gc_whispering_gallery': 'interior.grand_central_concourse',
  'interior.grand_central_lower': 'interior.grand_central_concourse',
  'interior.velvet_moon_auditorium': 'interior.velvet_moon_lobby',
  // a shop of the city that a job plays in: the whole unit is the room
  'interior.penny_lantern': 'b1294u1',
};
/** the name content gives a shop's unit (b1294u1: the Penny Lantern) */
export const shopRoomName = (unit: string): string | undefined => (unit.startsWith('interior.') ? undefined : Object.keys(HERO_CHILDREN).find((k) => HERO_CHILDREN[k] === unit));
