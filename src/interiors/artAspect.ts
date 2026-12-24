/**
 * Native aspect (width / height) of ingested interior art that came back narrower than its slot (narrative c422ac6e,
 * narrative/INGEST.md: the image generator's widest canvas is 3:1). Kit.artSlot keeps such a slot's height and narrows it to the
 * image, centred, so the sign's own board shows at both ends as the padding and no lettering is cropped or stretched.
 */
export const ART_ASPECT: Record<string, number> = {
  'int.ashgrove_trust_sign': 3.0,   // slot 7.0:1, shipped 2100×700
  'int.ashgrove_whitlock_nameplate': 3.0,   // slot 4.0:1, shipped 1600×533
  'int.gc.booth_fascia': 3.0,   // slot 6.67:1, shipped 2000×667
  'int.gc.sign_atlas_wire': 3.04,   // slot 5.2:1, shipped 2188×719
  'int.gc.sign_commuter_counter': 2.98,   // slot 5.45:1, shipped 2166×726
  'int.gc.sign_eastbound_cigar': 3.0,   // slot 4.44:1, shipped 2000×667
  'int.gc.sign_gate_shine': 3.0,   // slot 4.0:1, shipped 1600×533
  'int.gc.sign_last_train_liquor': 3.0,   // slot 4.4:1, shipped 2172×724
  'int.gc.sign_oyster_room': 3.0,   // slot 5.33:1, shipped 2172×724
  'int.gc.sign_trackside_news': 3.0,   // slot 4.8:1, shipped 2172×724
  'int.gc.slat_blank': 4.51,   // slot 10.0:1, shipped 2172×482
  'int.lisle_nameplate': 3.0,   // slot 4.0:1, shipped 1600×533
  'int.penn_7th_ave_exit': 2.94,   // slot 4.4:1, shipped 2149×732
  'int.penn_amtrak_tickets': 5.26,   // slot 11.0:1, shipped 1316×250
  'int.penn_departures_board': 3.0,   // slot 8.9:1, shipped 2173×724
  'int.penn_ind_tablet': 3.0,   // slot 4.8:1, shipped 2172×724
  'int.penn_information': 3.0,   // slot 4.0:1, shipped 2000×667
  'int.penn_lirr_tickets': 6.64,   // slot 11.0:1, shipped 1315×198
  'int.penn_police_post': 3.01,   // slot 5.5:1, shipped 2173×723
  'int.penn_station_sign': 3.0,   // slot 6.0:1, shipped 2172×724
  'int.penn_track_0': 3.0,   // slot 6.0:1, shipped 2172×724
  'int.penn_track_1': 3.0,   // slot 6.0:1, shipped 2172×724
  'int.penn_track_2': 3.0,   // slot 6.0:1, shipped 2172×724
  'int.penn_wayfinding': 3.0,   // slot 4.4:1, shipped 2172×724
  'int.pennington_ambulance_sign': 3.0,   // slot 4.0:1, shipped 1400×467
  'int.pennsylvanian_cafe_rouge': 3.0,   // slot 6.0:1, shipped 2172×724
  'int.pennsylvanian_desk_sign': 3.0,   // slot 7.0:1, shipped 2100×700
  'int.precinct_desk_officer': 3.0,   // slot 5.5:1, shipped 2172×724
  'int.precinct_plaque': 3.0,   // slot 5.3:1, shipped 2120×707
};
