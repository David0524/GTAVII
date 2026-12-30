/** What stands round the Garden's drum: height (m), outline (world x, z; walls face out along (-tz, tx)), from the game's footprint data, checked on the city's
 *  photographs of 1983 to 1988 (80s.nyc, block 781 lot 1 from Eighth and W 31st, block 783 lot 1 from Eighth and W 34th): four bays of dark glass (4193, 4194, 4195,
 *  4198), each about 17 m wide, up to the panels' top just under the ring. The map also has 4196 and 4197 (30 m, lower wings beside the west bays) and 4190 to 4192
 *  (a slab along the east side): not in those photographs, or not seen (east side: GUESS), so they are left out. 4188 and 4189, a tier along Eighth in the map, are the
 *  plaza's raised edge here: a low wall, because the street lies lower than the plaza in our terrain and Penn Station's doors stand in it (props.ts) */
/** (the glass towers' outer walls: two facets each; the map's many short pieces lie within 30 cm of them) */
export const GARDEN_BLOCKS: [number, [number, number][]][] = [
  [41, [[-744.5,-802],[-752.6,-797.6],[-746.7,-793],[-741.3,-787.7],[-736.1,-781.3],[-732,-789.9],[-737.9,-797]]], // 4193
  [41, [[-736.2,-707.2],[-741,-701.3],[-746.9,-695.5],[-752.3,-691.3],[-743.9,-687.5],[-737.6,-692.8],[-731.7,-699.7]]], // 4194
  [1.1, [[-861.9,-709.6],[-853.5,-709.5],[-855.8,-715.1],[-857.6,-720.4],[-858.8,-724.5],[-860,-729.9],[-861,-736],[-861.3,-743.2],[-861.2,-750.2],[-860.4,-757],[-859.5,-762],[-858.7,-765.7],[-857.7,-769.6],[-855.9,-774.9],[-853.5,-779.8],[-862.2,-779.7],[-862,-770.8],[-863,-764.1],[-863.7,-757.5],[-863.9,-749.8],[-864,-741.4],[-863.8,-735.7],[-863.4,-729.9],[-862.7,-724.2],[-862,-718.7]]], // 4188
  [1.1, [[-849,-721],[-850.3,-724.8],[-852.3,-732.4],[-853.3,-740.3],[-853.3,-748.2],[-852.3,-756.1],[-850.3,-764.1],[-858.7,-765.7],[-859.5,-762],[-860.4,-757],[-861.2,-750.2],[-861.3,-743.2],[-861,-736],[-860,-729.9],[-858.8,-724.5],[-857.6,-720.4]]], // 4189
  [41, [[-826,-691.6],[-834,-698.3],[-839.3,-704.1],[-842,-707.7],[-846.4,-699.5],[-840.7,-693.2],[-834,-686.9]]], // 4195
  [41, [[-825.3,-797.6],[-834.3,-801.7],[-839.4,-797.3],[-846.5,-789.8],[-841.8,-781.2],[-837.3,-787],[-831.4,-792.8]]], // 4198
];
/** the outline of all the map has there, for cutting its shell away */
export const GARDEN_EXTENT: [number, number][] = [[-864, -709.5], [-853.5, -779.8], [-719.4, -774.8], [-744, -687], [-825, -802]];
