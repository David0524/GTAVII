/**
 * Child interiors built inside a parent hero's generator (narrative ids that have no unit of their own). The runtime's
 * ensure(child) builds the parent and resolves with it; the child is the cell named with its id (BuiltInterior.cells).
 */
export const HERO_CHILDREN: Record<string, string> = {
  'interior.penn_ind_platform': 'interior.penn_station_concourse',
  'interior.corwin_basement': 'interior.corwin_lobby',
  'interior.corwin_elevator_shaft': 'interior.corwin_lobby',
  'interior.passage_33rd': 'interior.herald_sq_station',
  'interior.velvet_moon_auditorium': 'interior.velvet_moon_lobby',
};
