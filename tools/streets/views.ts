/** Fixed street viewpoints: `at` / `to` = [x, height above the roadway, z]. Eye heights: 0.5 m (curb), 1.7 m (standing), 1.25 m (driver). */
export type V3 = [number, number, number];
export const VIEWS: Record<string, { at: V3; to: V3 }> = {
  mad_curb: { at: [-29.5, 0.5, -44], to: [-22, 0.05, -56] },      // Madison Sq: west curb of Fifth, looking up the gutter
  mad_eye: { at: [-7.5, 1.7, -36], to: [-20, 0, -52] },           // the open junction, standing
  mad_drive: { at: [-16, 1.25, 12], to: [-18.5, 0.6, -40] },      // up Fifth from the driver's seat
  mad_gutter: { at: [-25, 0.5, -42.5], to: [-26.7, 0.05, -48] },  // the west curb of Fifth and its catch basin
  mad_flags: { at: [-28, 1.7, -40.5], to: [-31, 0, -52] },        // the sidewalk before the shops
  mad_cover: { at: [-23.5, 1.25, -34], to: [-20.5, 0, -47] },     // turning into Fifth
  her_curb: { at: [-318.5, 0.5, -850], to: [-324, 0.05, -866] },
  her_eye: { at: [-316, 1.7, -872], to: [-327, 0, -890] },
  her_drive: { at: [-326, 1.25, -790], to: [-328.4, 0.6, -850] },
  w31_curb: { at: [-420, 0.5, -660.6], to: [-430, 0.05, -662.6] },
  w31_eye: { at: [-440, 1.7, -659.6], to: [-456, 0.2, -664] },
  w31_drive: { at: [-390, 1.25, -667.5], to: [-440, 0.6, -666.5] },
};
