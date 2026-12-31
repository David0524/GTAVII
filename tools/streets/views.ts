/** Fixed street viewpoints: `at` / `to` = [x, height above the roadway, z]. Eye heights: 0.5 m (curb), 1.7 m (standing), 1.25 m (driver). */
export type V3 = [number, number, number];
export const VIEWS: Record<string, { at: V3; to: V3 }> = {
  mad_curb: { at: [-29.5, 0.5, -44], to: [-22, 0.05, -56] },      // Madison Sq: west curb of Fifth, looking up the gutter
  // the sidewalk shed round 340 Eighth Avenue: from across the crossing at W 28th (as the photograph has it), and under its roof
  shed_7th: { at: [-606, 1.7, -272], to: [-617, 2.4, -294] }, shed_corner: { at: [-884, 1.7, -438], to: [-862, 2.4, -414] }, shed_under: { at: [-862.4, 1.65, -407], to: [-862, 1.6, -385] },
  // the streets laid on 25 December
  bway_38: { at: [-447.5, 1.7, -1165], to: [-474, 0.8, -1262] }, bway_41: { at: [-531, 1.6, -1452], to: [-513, 0.8, -1390] }, tsq_44: { at: [-588, 1.7, -1728], to: [-600, 1, -1778] }, greeley: { at: [-317.3, 1.7, -758], to: [-318, 0.9, -790] }, w24_cross: { at: [-33, 1.7, -108], to: [-42, 0, -117] },
  above: { at: [30, 60, 40], to: [40, 0, -200] }, // integration's view "above", over Madison Square; NOT the opening
  // the opening's crane (content/cutscenes/layout/m01_opening.layout.json, shot s1, at 20:28): seconds 0, 4 and 7.6
  open_0: { at: [92, 86, -232], to: [-22, 40, -55] }, open_4: { at: [58, 58, -214], to: [-10, 20, -85] }, open_7: { at: [10, 27, -177], to: [-4, 3, -128] },
  mad_eye: { at: [-7.5, 1.7, -36], to: [-20, 0, -52] },           // the open junction, standing
  mad_drive: { at: [-16, 1.25, 12], to: [-18.5, 0.6, -40] },      // up Fifth from the driver's seat
  mad_gutter: { at: [-25, 0.5, -42.5], to: [-26.7, 0.05, -48] },  // the west curb of Fifth and its catch basin
  mad_flags: { at: [-28, 1.7, -40.5], to: [-31, 0, -52] },        // the sidewalk before the shops
  mad_cover: { at: [-23.5, 1.25, -34], to: [-20.5, 0, -47] },     // turning into Fifth
  mad_wall: { at: [-29, 1.7, -58], to: [-31.5, 0, -68] },         // along the shop fronts on Fifth
  w31_walk: { at: [-428, 1.7, -673.2], to: [-440, 0, -674.6] },   // the south sidewalk
  w31_road: { at: [-404, 1.25, -666.4], to: [-440, 0, -666.4] },
  her_road: { at: [-331, 1.25, -800], to: [-329, 0, -850] },
  her_walk: { at: [-317.5, 1.7, -836], to: [-317.5, 0, -850] },
  shops_23: { at: [-90, 1.7, -36], to: [-104, 1.7, -45.6] },      // integration's rain board, W 23rd
  shops_foot: { at: [-92, 1.7, -41.5], to: [-101, 0, -43.5] },   // the same sidewalk, looking down
  bway_e: { at: [-123.6, 1.7, -361.5], to: [-130, 0.6, -383] },   // Broadway above W 27th, east side: goods by the shop doors
  bway_w: { at: [-139.8, 1.7, -361.5], to: [-150, 0.6, -385] },   // the same, west side
  sq_walk: { at: [60, 1.7, -84], to: [74, 1, -108] },             // an inner walk of Madison Square, for its lamps at night
  cover_near: { at: [-20.4, 1.3, -65.0], to: [-21.42, 0, -66.7] },  // a manhole cover on Fifth from a step away
  w28_market: { at: [-556, 1.65, -436.2], to: [-546, 0.6, -439.6] },   // the flower market, north side, 4:00 to 9:30
  w28_close: { at: [-585, 1.65, -436.4], to: [-588.5, 0.4, -438.8] },  // pails from two meters
  deuce: { at: [-690, 1.7, -1535.6], to: [-702, 0.5, -1537] },        // 42nd between Seventh and Eighth, the dirtiest block
  eighth: { at: [-869.5, 1.7, -1420], to: [-870.5, 0.5, -1431] },     // Eighth Avenue by the bus terminal
  can_23: { at: [-91.7, 1.55, -43.0], to: [-93.9, 0.45, -40.5] },        // an ash can at the curb, W 23rd
  cartons_23: { at: [-86.6, 1.55, -43.2], to: [-84.5, 0.3, -40.5] },     // cartons put out, W 23rd
  stand_bway: { at: [-236.2, 1.7, -655], to: [-232.6, 1.1, -646.5] },  // the newsstand on Broadway below W 31st
  pershing: { at: [270.5, 1.7, -1458], to: [277.5, 3.5, -1530] },         // Park Avenue's west side road beside the viaduct, from E 41st to Grand Central
  vanderbilt: { at: [213.2, 1.7, -1551], to: [220.6, 2.5, -1610] },      // Vanderbilt Avenue from E 42nd
  stand_near: { at: [-231.35, 1.6, -647.75], to: [-232.9, 1.25, -646.45] }, // a stand's papers at an arm and a half's length
  stand_sun: { at: [-1143.95, 1.6, -1391.75], to: [-1141.7, 1.3, -1392.55] }, // the stand on Ninth at W 40th, whose open side has the sun from 17:00 to 19:30
  duffy: { at: [-606, 1.7, -1800], to: [-628, 4, -1905] }, // up the square to Duffy Square's island, from W 45th, past where one can walk
  phones: { at: [-364.6, 1.65, -914.6], to: [-367.6, 1.35, -920] }, phones_walk: { at: [-371.5, 1.65, -924.5], to: [-367.8, 1.3, -920] }, // the three phone stalls, Broadway and 34th
  sixth_n: { at: [-318.5, 1.65, -300], to: [-331, 4, -420] }, // up Sixth Avenue from W 27th: sodium lamps
  arms: { at: [-17, 1.65, -23], to: [-7, 5, -46] }, // the old lamps and the long signal arms at Fifth, Broadway and 23rd
  jam_night: { at: [-14.6, 1.5, -24.6], to: [-60, 4.2, -31] }, // the look critic's: Fifth and W 23rd, looking west
  glare: { at: [28, 1.58, -60], to: [11.47, 16.3, -12.8] }, // integration's: up at the Flatiron corner, lamps near the picture's edge (yaw 160.7, pitch 16.4)
  fruit_30: { at: [-1166.2, 1.6, -1366.5], to: [-1170.6, 1.4, -1396.7] }, // the same stand from 30 m, for its cost
  fruit_level: { at: [-1165.9, 1.6, -1397.6], to: [-1170.9, 1.42, -1402.6] }, // level, a few steps back, with awning and street
  fruit: { at: [-1167.4, 1.65, -1399.5], to: [-1170.6, 0.75, -1404] }, fruit_front: { at: [-1167.9, 1.6, -1401.6], to: [-1170.9, 0.85, -1402.4] }, fruit_ave: { at: [-1158, 1.7, -1392], to: [-1171, 1.2, -1407] }, // the fruit stand along 541-547 Ninth
  stand_open: { at: [-230.5, 1.65, -648.9], to: [-232.6, 1.3, -646.6] }, // its open side, from the shop fronts
  vander_drive: { at: [221.5, 1.5, -1552], to: [220, 1.4, -1610] },      // driving up Vanderbilt
  pershing_n: { at: [298, 1.5, -1549], to: [298.6, 1.2, -1480] },         // down the east side road from E 42nd
  corwin_e: { at: [-279, 1.7, -672.9], to: [-263, 0.2, -673.2] },       // out of the Corwin's door, toward Broadway
  corwin_w: { at: [-285.5, 1.7, -672.9], to: [-302, 0.2, -673.2] },     // the same, toward Sixth
  plaza_1411: { at: [-511.5, 1.7, -1319], to: [-524, 0.4, -1340] },     // 1411 Broadway's plaza from its corner on W 39th
  bway_31: { at: [-240, 1.7, -650], to: [-215, 0.6, -590] },         // down Broadway from W 31st, along the straight curb
  worth_south: { at: [-31, 1.7, -153], to: [-6, 6, -40] },           // from Worth Square south over the crossing to the Flatiron
  park_west: { at: [6, 1.7, -119], to: [-22, 4, -60] },              // the same from the park's west walk
  msg_north: { at: [-806, 1.7, -827.5], to: [-788, 1.2, -809] },      // Madison Square Garden's plaza, before the 33rd Street marquee
  msg_33rd: { at: [-770, 1.7, -831.3], to: [-800, 2.2, -815] },       // the same from across W 33rd Street, once it is a street again
  msg_33drive: { at: [-640, 1.5, -826], to: [-700, 1.6, -824] },     // driving west along the Garden
  msg_south: { at: [-774, 1.7, -668.5], to: [-790, 1.2, -680] },      // the same on 31st Street
  w35_freight: { at: [-537.99, 1.7, -1156.03], to: [-532.49, 0.2, -1158.82] },   // a freight door of the Garment District
  w35_scraps: { at: [-531.39, 1.6, -1156.22], to: [-532.99, 0, -1158.62] },    // the sidewalk before it
  bus_fifth: { at: [-30.6, 1.7, -384.5], to: [-27.6, 1.7, -393] },     // a bus stop sign on Fifth at 29th
  gutter_31: { at: [-440, 1.6, -662.8], to: [-446, 0, -661.3] },  // W 31st, looking down into the gutter
  bry_walk: { at: [-262, 1.7, -1498.4], to: [-228, 0.6, -1498] },  // Bryant Park, the north promenade
  bry_south: { at: [-206, 1.7, -1434.4], to: [-240, 0.6, -1434.4] },
  w42_road: { at: [-420, 1.25, -1549.5], to: [-470, 0, -1549.5] },
  marquees: { at: [-676, 1.65, -1535.8], to: [-690, 0.7, -1535.2] }, // under the marquees, south side, looking west
  w42_walk: { at: [-395, 1.7, -1536.6], to: [-412, 0.2, -1537.2] },
  her_curb: { at: [-318.5, 0.5, -850], to: [-324, 0.05, -866] },
  her_eye: { at: [-316, 1.7, -872], to: [-327, 0, -890] },
  her_drive: { at: [-326, 1.25, -790], to: [-328.4, 0.6, -850] },
  w31_curb: { at: [-420, 0.5, -660.6], to: [-430, 0.05, -662.6] },
  w31_eye: { at: [-440, 1.7, -659.6], to: [-456, 0.2, -664] },
  w31_drive: { at: [-390, 1.25, -667.5], to: [-440, 0.6, -666.5] },
  w34_sun: { at: [-560, 1.65, -909.4], to: [-640, 1.6, -909.4] },     // the look critic's W 34th, west into the evening sun (20:17), over the trench repair
  fifth_38: { at: [-10.5, 1.7, -1190], to: [-12, 1.2, -1230] },       // Fifth's east sidewalk at W 38th, up the street
  fifth_38w: { at: [-33, 1.7, -1210], to: [-33.5, 1.0, -1250] },      // the west sidewalk, before the houses of 1974 the map step put back
  fifth_drive: { at: [-21.5, 1.25, -1150], to: [-22.5, 0.9, -1230] }, // driving north through the forties
  herald_34: { at: [-300, 1.7, -905], to: [-318, 1.0, -885] },        // Herald Square's corner at W 34th
  near_road: { at: [-14.6, 1.65, -24.6], to: [-20, 0.4, -31] },       // the look critic's test piece: the road at one's feet, Fifth and W 23rd
  flat_road: { at: [28, 1.65, -60], to: [17, 0, -48] },              // the road by the Flatiron, 3 to 8 m, in the light of 10:00
  mcalpin_isle: { at: [-356, 1.7, -936], to: [-336, 0, -917] },      // Herald Square's island
  dots: { at: [-2.0, 1.6, -20.6], to: [-2.4, 1.24, -18.7] },         // missions 2: dots on the sidewalk on Low, before the Flatiron
  w20: { at: [-120, 1.6, 207], to: [-200, 0.6, 207] },               // W 20th, a side street without lane lines
  walk_fifth: { at: [-31, 1.65, -50], to: [-31.6, 0, -55] },          // the sidewalk at one's feet, Fifth above W 23rd
  mcalpin_door: { at: [-268, 1.65, -897.5], to: [-276, 0.2, -895] },  // the sidewalk before the Hotel McAlpin's door
  bway_w46: { at: [-634, 1.65, -1858], to: [-645, 0.5, -1890] },       // Broadway at W 46th, where the made-up floor used to lie over road and curb
};
