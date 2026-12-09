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
  /** WANTED / MISSING portrait, matching the sheet's description */
  face?: { sex: 'f' | 'm'; tone: 'light' | 'medium' | 'dark'; mustache?: boolean };
}

export const ART_TEXT: Record<string, ArtText> = {
  // ------------------------------------------------ Midtown Central station house (interior.station_house_desk)
  'int.precinct_duty_roster': { kind: 'typed', title: 'MIDTOWN CENTRAL — DUTY ROSTER', lines: ['WEEK OF JUNE 17, 1974', 'DAY TOUR 0800-1600 . . SGT. KEARNEY (DESK)', 'SECTOR A . . PTL. OSTROWSKI / PTL. DIAZ', 'SECTOR B . . PTL. HALLORAN / PTL. WEBB', '4 TO 12 . . . . . LT. MARCHETTI', 'MIDNIGHTS . . . . SGT. RUIZ', 'NO SWAPS WITHOUT C.O. APPROVAL'] },
  'int.precinct_bail_schedule': { kind: 'typed', title: 'BAIL SCHEDULE — NEW YORK COUNTY', lines: ['DISORDERLY CONDUCT . . . . . $25', 'PETIT LARCENY . . . . . . . $250', 'ASSAULT 3RD DEG. . . . . . . $500', 'CRIM. POSS. 7TH DEG. . . . . $500', 'BURGLARY 3RD DEG. . . . . . $1,500', 'ROBBERY 2ND DEG. . . . . . . $5,000', 'FELONIES: ARRAIGNMENT REQUIRED'], paper: '#e8e2cc' },
  'int.precinct_wanted_1': { kind: 'wanted', title: 'WANTED', lines: ['ARMED ROBBERY', 'RAYMOND "RAY" COLTON', 'M/W 34  5\'10"  170 LBS', 'CALL MIDTOWN CENTRAL'], face: { sex: 'm', tone: 'light' } },
  'int.precinct_wanted_2': { kind: 'wanted', title: 'MISSING', lines: ['DENISE WALCOTT, 24', 'LAST SEEN 8 AVE & W 34 ST', 'MAY 30, 1974', 'ANY INFORMATION: 564-1100'], paper: '#f0ecd8', face: { sex: 'f', tone: 'medium' } },
  'int.precinct_wanted_3': { kind: 'wanted', title: 'WANTED', lines: ['FOR QUESTIONING', 'HOMICIDE — W 29 ST', 'M/B 25-30, THIN, MUSTACHE', 'DO NOT APPROACH'], face: { sex: 'm', tone: 'dark', mustache: true } },
  'int.precinct_pba_flyer': { kind: 'flyer', title: 'P.B.A. MEETING', lines: ['THURSDAY 7 P.M.', 'CONTRACT TALK — ALL TOURS', 'HALL OVER MCGLADE\'S, W 33 ST', 'COFFEE AND DONUTS'], paper: '#e8d860' },
  'int.precinct_notice_desk': { kind: 'typed', title: 'ALL COMPLAINTS TO THE DESK OFFICER', lines: ['STATE YOUR BUSINESS', 'WAIT BEHIND THE RAIL'] },
  'int.precinct_notice_loiter': { kind: 'typed', title: 'NO LOITERING', lines: ['IN THE PUBLIC ROOM', 'BY ORDER OF THE', 'COMMANDING OFFICER'] },
  'int.precinct_notice_property': { kind: 'typed', title: 'PROPERTY CLERK', lines: ['CLAIMS 9 A.M. - 4 P.M.', 'MONDAY - FRIDAY', 'BRING YOUR VOUCHER AND I.D.'] },
  'int.precinct_notice_booking': { kind: 'typed', title: 'PRISONERS', lines: ['EMPTY ALL POCKETS', 'BELTS AND LACES TO THE DESK', 'ONE PHONE CALL'] },
  'int.precinct_memo_1': { kind: 'typed', title: 'TOUR CHANGES', lines: ['IN WRITING', 'TO THE C.O.', 'NO EXCEPTIONS'] },
  'int.precinct_memo_2': { kind: 'typed', title: 'OVERTIME SLIPS', lines: ['DUE FRIDAY', 'BY 1600 HRS'] },
  'int.precinct_memo_3': { kind: 'typed', title: 'LOST', lines: ['BLUE THERMOS', 'SEE OSTROWSKI'], paper: '#f0ecdc' },
  'int.precinct_memo_4': { kind: 'typed', title: 'COURT DATES', lines: ['WEEK OF JUNE 24', 'CHECK WITH DESK', 'PART 1A - 100 CENTRE'] },
  'int.precinct_memo_5': { kind: 'flyer', title: 'BLOOD DRIVE', lines: ["ST. VINCENT'S", 'FRIDAY JUNE 28'], paper: '#e8c8c0' },
  'int.precinct_memo_6': { kind: 'typed', title: 'RADIO DISCIPLINE', lines: ['10-CODES ONLY', 'KEEP IT SHORT'] },
  'int.precinct_memo_7': { kind: 'flyer', title: 'BOWLING LEAGUE', lines: ['TUESDAYS 8 P.M.', 'LANES ON 8 AVE'], paper: '#c8d8e8' },
  'int.precinct_memo_8': { kind: 'typed', title: 'CAR 14-2', lines: ['IN THE SHOP', 'AGAIN', 'USE 14-5'] },
  'int.precinct_pin_map': { kind: 'map', title: 'MIDTOWN CENTRAL — SECTORS', lines: ['W 34', 'W 31', 'W 28', '8 AV', '7 AV', '6 AV'] },
  // ------------------------------------------------ Pennington General emergency room (interior.pennington_er)
  'int.er_triage_sign': { kind: 'typed', title: 'REGISTER HERE', lines: ['EMERGENCIES SEEN FIRST — PLEASE BE SEATED'] },
  'int.er_poster_bp': { kind: 'flyer', title: 'HIGH BLOOD PRESSURE', lines: ['THE SILENT KILLER', 'FREE SCREENING', 'TUESDAYS — CLINIC B'], paper: '#d8e4ec' },
  'int.er_poster_vd': { kind: 'flyer', title: 'V.D. IS NO JOKE', lines: ['FREE, CONFIDENTIAL', 'CLINIC MON-FRI 9-5', 'ASK AT THE DESK'], paper: '#f0e0b0' },
  'int.er_memo_1': { kind: 'typed', title: 'CASHIER', lines: ['CLOSES 9 P.M.', 'PAYMENT DUE', 'AT DISCHARGE'] },
  'int.er_memo_2': { kind: 'typed', title: 'WE ACCEPT', lines: ['MEDICAID', 'MEDICARE', 'BLUE CROSS'] },
  'int.er_memo_3': { kind: 'typed', title: 'VISITING HOURS', lines: ['2-4 P.M.', '7-8 P.M.'] },
  'int.er_memo_4': { kind: 'typed', title: 'NO SMOKING', lines: ['NEAR OXYGEN'], paper: '#f0d8d0' },
  'int.er_memo_5': { kind: 'typed', title: 'LOST PROPERTY', lines: ['AT SECURITY', 'GROUND FLOOR'] },
  'int.er_doors': { kind: 'typed', title: 'TREATMENT AREA', lines: ['PATIENTS AND STAFF ONLY'] },
  'int.er_take_number': { kind: 'flyer', title: 'TAKE A NUMBER', lines: ['WAIT TO BE CALLED'], paper: '#e8d860' },
  'int.er_nursing_schedule': { kind: 'typed', title: 'NURSING SCHEDULE — JUNE 1974', lines: ["7-3 . . . . RN O'HARA / RN BAPTISTE", '3-11 . . . RN KOWALSKI / LPN ADEYEMI', '11-7 . . . RN FERRER', 'CHARGE: MRS. LINDQVIST'] },
  'int.er_clinic': { kind: 'typed', title: 'OUTPATIENT CLINIC', lines: ['2ND FLOOR — ELEVATOR B', 'MON-FRI 9 A.M. - 5 P.M.', 'BRING YOUR CLINIC CARD'] },
  'int.er_oxygen': { kind: 'typed', title: 'OXYGEN IN USE', lines: ['NO SMOKING', 'NO OPEN FLAMES'], paper: '#f0d8d0' },
  // ------------------------------------------------ Fifth Avenue savings bank (interior.bank_branch)
  'int.bank_rates': { kind: 'typed', title: 'INTEREST RATES', lines: ['REGULAR SAVINGS . . . . . . 5%', '90-DAY NOTICE . . . . . . . 5 1/4%', '1-YEAR CERTIFICATE . . . . 6 1/2%', '4-YEAR CERTIFICATE . . . . 7 1/4%', 'CHRISTMAS CLUB . . . ASK INSIDE'], paper: '#1e1e1c' },
  'int.bank_wait_here': { kind: 'typed', title: 'PLEASE WAIT HERE', lines: ['FOR THE NEXT', 'AVAILABLE TELLER'] },
  'int.bank_next_window': { kind: 'typed', title: 'NEXT WINDOW', lines: ['PLEASE'] },
  'int.bank_notice_id': { kind: 'typed', title: 'NO CHECKS CASHED', lines: ['WITHOUT PROPER I.D.', 'THE MANAGEMENT'] },
  'int.bank_fdic': { kind: 'typed', title: 'F.D.I.C.', lines: ['EACH DEPOSITOR INSURED', 'TO $20,000'], paper: '#d8c890' },
  'int.bank_hours': { kind: 'typed', title: 'BANKING HOURS', lines: ['MON - THU 9 A.M. - 3 P.M.', 'FRIDAY 9 A.M. - 6 P.M.', 'CLOSED SATURDAY'] },
  'int.bank_xmas_club': { kind: 'flyer', title: 'CHRISTMAS CLUB', lines: ['$2 A WEEK', 'OPEN YOURS TODAY', 'ASK ANY TELLER'], paper: '#c83a2a' },
};
