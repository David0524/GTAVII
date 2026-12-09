/**
 * Exact text for interiors' bespoke art slots (ArtSlotOut.art ids). This is the copy the art pack must render letter for
 * letter; it is sent to narrative for the prompt queue (assets/prompts/sources/interiors.json, textPolicy "exact"), and
 * the gallery draws it as a legible stand-in until the generated textures land. US English, Manhattan, June 1974.
 * Names are invented; places follow content/interiors.json.
 */
export interface ArtText {
  /** layout the stand-in uses: typed notice, WANTED/MISSING sheet with a photo, union flyer, wall map with pins */
  kind: 'typed' | 'wanted' | 'flyer' | 'map';
  title: string;
  lines?: string[];
  /** paper tone */
  paper?: string;
}

export const ART_TEXT: Record<string, ArtText> = {
  // ------------------------------------------------ Midtown Central station house (interior.station_house_desk)
  'int.precinct_duty_roster': { kind: 'typed', title: 'MIDTOWN CENTRAL — DUTY ROSTER', lines: ['WEEK OF JUNE 17, 1974', 'DAY TOUR 0800-1600 . . SGT. KEARNEY (DESK)', 'SECTOR A . . PTL. OSTROWSKI / PTL. DIAZ', 'SECTOR B . . PTL. HALLORAN / PTL. WEBB', '4 TO 12 . . . . . LT. MARCHETTI', 'MIDNIGHTS . . . . SGT. RUIZ', 'NO SWAPS WITHOUT C.O. APPROVAL'] },
  'int.precinct_bail_schedule': { kind: 'typed', title: 'BAIL SCHEDULE — NEW YORK COUNTY', lines: ['DISORDERLY CONDUCT . . . . . $25', 'PETIT LARCENY . . . . . . . $250', 'ASSAULT 3RD DEG. . . . . . . $500', 'CRIM. POSS. 7TH DEG. . . . . $500', 'BURGLARY 3RD DEG. . . . . . $1,500', 'ROBBERY 2ND DEG. . . . . . . $5,000', 'FELONIES: ARRAIGNMENT REQUIRED'], paper: '#e8e2cc' },
  'int.precinct_wanted_1': { kind: 'wanted', title: 'WANTED', lines: ['ARMED ROBBERY', 'RAYMOND "RAY" COLTON', 'M/W 34  5\'10"  170 LBS', 'CALL MIDTOWN CENTRAL'] },
  'int.precinct_wanted_2': { kind: 'wanted', title: 'MISSING', lines: ['DENISE WALCOTT, 17', 'LAST SEEN 8 AVE & W 34 ST', 'MAY 30, 1974', 'ANY INFORMATION: 564-1100'], paper: '#f0ecd8' },
  'int.precinct_wanted_3': { kind: 'wanted', title: 'WANTED', lines: ['FOR QUESTIONING', 'HOMICIDE — W 29 ST', 'M/B 25-30, THIN, MUSTACHE', 'DO NOT APPROACH'] },
  'int.precinct_pba_flyer': { kind: 'flyer', title: 'P.B.A. MEETING', lines: ['THURSDAY 7 P.M.', 'CONTRACT TALK — ALL TOURS', 'HALL OVER MCGLADE\'S, W 33 ST', 'COFFEE AND DONUTS'], paper: '#e8d860' },
  'int.precinct_notice_desk': { kind: 'typed', title: 'ALL COMPLAINTS TO THE DESK OFFICER', lines: ['STATE YOUR BUSINESS', 'WAIT BEHIND THE RAIL'] },
  'int.precinct_notice_loiter': { kind: 'typed', title: 'NO LOITERING', lines: ['IN THE PUBLIC ROOM', 'BY ORDER OF THE', 'COMMANDING OFFICER'] },
  'int.precinct_notice_property': { kind: 'typed', title: 'PROPERTY CLERK', lines: ['CLAIMS 9 A.M. - 4 P.M.', 'MONDAY - FRIDAY', 'BRING YOUR VOUCHER AND I.D.'] },
  'int.precinct_notice_booking': { kind: 'typed', title: 'PRISONERS', lines: ['EMPTY ALL POCKETS', 'BELTS AND LACES TO THE DESK', 'ONE PHONE CALL'] },
  'int.precinct_pin_map': { kind: 'map', title: 'MIDTOWN CENTRAL — SECTORS', lines: ['W 34', 'W 31', 'W 28', '8 AV', '7 AV', '6 AV'] },
};
