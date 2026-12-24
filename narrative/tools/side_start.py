"""Machine-readable `start` blocks for side pieces (engine request 2 Dec 2026). Same shape as main missions:
{type: auto|talk|enter_interior, at: loc.* | interior.* | "X St & Y Ave", who?: char.*}. Systemic pieces with no single
place: {type: system, by: activity.*}; gameplay begins those through its activities and the engine skips them.
The prose `where` stays for humans. `who` is set only for named cast (char.*); ambient NPC givers start on `auto`."""
A, T, E, S = "auto", "talk", "enter_interior", "system"
START = {
 "cardiac_fare": (S, "activity.cab_fares"),
 "brownout_relief": (S, "activity.brownout_relief"),
 "bryant_brawl": (A, "loc.bryant_park"),
 "bulldog_scoop": (S, "activity.bulldog_run"),
 "buyers_banquet": (T, "interior.pennsylvania_ballroom", "char.eleni_varelas"),
 "cart_racket": (A, "W 23rd St & 8th Ave"),
 "chop_list": (E, "interior.dukes_garage"),
 "club_crisis": (S, "activity.club_rounds"),
 "club_ious": (A, "interior.penn_south_delphine"),
 "collections_marked": (S, "activity.collections"),
 "coop_thief": (A, "W 29th St & 8th Ave"),
 "corner_pocket": (E, "interior.corner_pocket"),
 "desk_requests": (S, "activity.desk_requests"),
 "fence_wants": (E, "interior.marty_back_room"),
 "fight_door": (T, "W 33rd St, 7th–8th Aves, south side", "char.augustus_kitt"),
 "fire_escape_gardens": (T, "loc.moretti_flowers", "char.anna_moretti"),
 "four_pianos": (T, "W 35th St & 8th Ave", "char.janos_tibor"),
 "garden_runaway": (A, "W 31st St & 7th Ave"),
 "garment_rush": (S, "activity.garment_rush"),
 "hack_license": (E, "interior.taxi_bureau"),
 "hack_turns": (A, "loc.penn_hack_stand"),
 "hill_races": (A, "loc.steakhouse"),
 "hollis_postcards": (S, "activity.postcards"),
 "last_pan_roast": (T, "interior.grand_central_lower", "char.artie_quill"),
 "buckwheat": (T, "interior.hanyang_house", "char.noh_bok_soon"),
 "the_pot": (T, "interior.carmen_apartment", "char.carmen_arce"),
 "mayonnaise": (T, "W 38th St & 7th Ave", "char.sam_feld"),
 "two_sides": (T, "W 25th St & 8th Ave", "char.manny_soto"),
 "eleven_minutes": (T, "W 37th St & 7th Ave", "char.dwayne_little"),
 "red_rice": (T, "interior.corwin_lobby", "char.odessa_pruitt"),
 "night_owl_special": (T, "W 23rd St & 9th Ave", "char.takis_lekas"),
 "hydrant_war": (A, "W 28th St & 9th Ave"),
 "insomnia_drives": (A, "loc.varelas_apartment"),
 "last_train": (A, "interior.penn_station_concourse"),
 "locksmith": (T, "interior.krause_hardware", "char.otto_krause"),
 "lost_tourists": (A, "W 33rd St & 7th Ave"),
 "marquee_letters": (T, "interior.velvet_moon_lobby", "char.myrna_pelletier"),
 "monte": (A, "W 42nd St & 8th Ave"),
 "night_rate_stunts": (A, "W 41st St & 9th Ave"),
 "numbers_runner": (T, "loc.poole_shine", "char.earl_poole"),
 "old_beat": (T, "interior.station_house_desk", "char.pat_kearney"),
 "otb_tips": (S, "activity.cab_fares"),
 "own_business": (T, "loc.baek_wholesale", "char.mi_sook_baek"),
 "passage_shops": (A, "interior.passage_33rd"),
 "permit_fight": (A, "W 34th St & 6th Ave"),
 "photo_night_desk": (E, "interior.ticker_bureau"),
 "pigeon_bands": (T, "interior.pigeon_roof", "char.ignatz_hallisey"),
 "pigeon_commodore": (T, "interior.pigeon_roof", "char.ignatz_hallisey"),
 "platform_dip": (A, "interior.penn_ind_platform"),
 "practice_chair": (T, "interior.moss_barbers", "char.ezekiel_barber"),
 "projectionist": (T, "interior.velvet_moon_auditorium", "char.lou_ferraro"),
 "purse_snatch": (A, "W 33rd St & Broadway"),   # off Mercy's door: lunch_counter and flip start there (bot dr3 class)
 "rent_day": (T, "interior.varelas_office", "char.eleni_varelas"),
 "rizo_147": (T, "interior.herald_sq_station", "char.rizo_147"),
 "runaway_rack": (A, "W 37th St & 8th Ave"),
 "skip_board": (T, "interior.abend_bail", "char.bondsman_rizzo"),   # his desk slot is `bondsman`, 10:00-02:00
 "stuck_elevator": (E, "interior.fifth_ave_tower"),
 "sully_weekly": (A, "W 41st St & 6th Ave"),
 "tar_beach": (A, "W 35th St & 9th Ave"),
 "telegrams": (E, "interior.telegraph_office"),
 "the_lost_husband": (T, "interior.velvet_moon_lobby", "char.albertine_cho"),
 "three_am_phone": (A, "W 33rd St & 8th Ave"),
 "vendor_tipsters": (A, "W 34th St & 7th Ave"),
 "vito_again": (A, "W 23rd St & 8th Ave"),
 "wanted_1971": (A, "W 31st St & 8th Ave"),   # the 8th Ave end of the station-house block, off its door (the_car starts there); W 32nd does not cross 8th Ave (Penn/Garden block)
 "water_tank_radio": (A, "W 36th St & 9th Ave"),
 "weather_prophet": (T, "W 34th St & Broadway", "char.obadiah_vane"),
 "whispering_corner": (T, "interior.grand_central_concourse", "char.walter_feeney"),
}

# Gates for side pieces that must wait on a main mission (gameplay bot dr3, 16 Dec: hack_turns auto-began at Delroy's
# stand before M3 could be talked into; M3 unlocks the cab shift).
REQUIRES = {
 "hack_turns": {"missionsDone": ["mission.hack"]},
 "collections_marked": {"flags": ["flag.branch_a_wire"]},   # Calloway only marks bills for the man who took the wire (M12)
 "skip_board": {"timeWindow": ["10:00", "02:00"]},   # when Abend is at his desk
}


def _strangers():
    import build_strangers as bs, build_events as be
    return {**bs.START, **be.START}


def apply_side(d):
    key = d["id"].split(".")[-1].removeprefix("side_")
    r = START[key] if key in START else _strangers()[key]
    if r[0] == S:
        d["start"] = {"type": S, "by": r[1]}
    else:
        d["start"] = dict({"type": r[0], "at": r[1]}, **({"who": r[2]} if len(r) > 2 else {}))
    if key in REQUIRES:
        rq = d.setdefault("requires", {})
        for k, v in REQUIRES[key].items():
            rq[k] = v if k == "timeWindow" else sorted(set(rq.get(k, [])) | set(v))   # a window has an order
