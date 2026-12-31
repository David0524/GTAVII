"""Who has to be in the room for every main-mission dialogue (oversight and gameplay, 23 Dec): the runner plays the lines
but places nobody. Writes content/scene_staging.json and narrative/STAGING.md. `--check` validates without writing.

One row per dialogue objective: "<mission> <objective> | <place> | <people>"
people: "<id>: <spot>, <pose>[, faces <what>]" joined by ";". `slot:<role>` is an interiors slot. Faces the player unless said.
`-` = nobody to place. The player's own lead is never listed; phone and radio voices come from staging.OFFSTAGE."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"
POSES = {"stand", "sit", "lean", "crouch"}
ROWS = """
1 o1 | loc.flatiron_prow | carl_mayhew: by the prow railing, stand
1 o3 | W 31st St & Broadway | carl_mayhew: under the wholesaler's awning, stand
1 o5 | interior.corwin_lobby | odessa_pruitt: slot:resident_lobby, sit
1 o8 | interior.corwin_lobby | odessa_pruitt: slot:resident_lobby, sit; mr_lefkowitz: in his slippers beside her chair, stand
2 o1 | interior.corwin_lobby | bernard_ostrow: at the mailboxes, stand, faces the notice; odessa_pruitt: slot:resident_lobby, sit
2 o2 | interior.corwin_lobby | vic_prentiss: inside the street door, stand; odessa_pruitt: slot:resident_lobby, sit, faces vic_prentiss
2 o4 | interior.corwin_floor11 | walter_hollis: slot:hollis_bed, sit
2 o4c | interior.corwin_floor11 | walter_hollis: in his doorway, lean
2 o6 | interior.corwin_lobby | -
3 o1 | loc.penn_hack_stand | delroy_tate: against his cab's fender, lean
3 o5 | W 34th St & 6th Ave | luis_navarro: at the curb by the driver's window, stand
3 o6c | W 41st St & 8th Ave | npc.fare_runner: against the wall where he was caught, crouch
3 o8 | loc.penn_hack_stand | delroy_tate: at his cab's hood, stand
4 o1 | interior.feld_loft | sam_feld: slot:sam_feld, stand; carmen_arce: slot:carmen_machine, sit; dwayne_little: slot:presser, stand
4 o5 | loc.baek_wholesale | jung_ho_baek: in his shop doorway, stand, faces hector_villalba; hector_villalba: on the sidewalk in front of him, stand, faces jung_ho_baek; dwayne_little: beside the player, stand, faces hector_villalba
4 o5c | loc.baek_wholesale | jung_ho_baek: on the pavement by his door among spilled wigs, crouch; dwayne_little: beside the player, stand, faces jung_ho_baek
4 o7 | W 37th St & 7th Ave | augie_lomax: on the corner, stand
5 o0 | loc.corwin_hotel | bernard_ostrow: by the street door, a camera round his neck, stand
5 o5 | loc.lisle_luncheonette | -
5 o5d | W 34th St & 6th Ave | -
5 o7b | loc.hotel_pennsylvania | -
5 o9 | loc.herald_sq_store | -
6 o1 | interior.arden_lobby | rita_haines: slot:bartender_rita, stand; tina_mercado: slot:tina_table, sit
6 o3 | loc.penn_staff_door | claudette_bijou: at the staff entrance on W 33rd, stand
6 o5 | 8th Ave & W 38th St | jimmy_brannock: beside his car at the curb, stand; lonnie_gage: against the car, lean
6 o5c | 8th Ave & W 38th St | tina_mercado: beside the player, stand
6 o7 | interior.arden_lobby | marcus_teague: at the gray service door, stand
7 o1 | interior.corwin_lobby | vic_prentiss: by the elevator with a stack of yellow notices, stand; walter_hollis: beside the mailboxes, stand, faces vic_prentiss
7 o2b | interior.carmen_apartment | carmen_arce: slot:carmen_table, sit; npc.penn_south_neighbor: slot:carmen_guest, sit
7 o3 | interior.carmen_apartment | carmen_arce: slot:carmen_table, sit
7 o5 | interior.station_house_desk | pat_kearney: slot:staff_desk_sergeant, sit
7 o7 | interior.shamrock_rail | carl_mayhew: on the last stool, sit
7 o8 | interior.shamrock_rail | carl_mayhew: on the last stool, sit
8 o0 | loc.arden_hotel | tina_mercado: under the streetlight by the door, stand
8 o3 | 8th Ave & W 38th St | jimmy_brannock: beside his car, stand; lonnie_gage: next to him, stand
8 o3a | 8th Ave & W 38th St | lonnie_gage: in her way on the sidewalk, stand
8 o6 | interior.arden_lobby | rita_haines: slot:bartender_rita, stand; jimmy_brannock: enters from the street door a beat late, stand
9 o2 | loc.poole_shine | earl_poole: at his stand, stand; dwayne_little: beside him, stand
9 o4 | interior.royal_cafeteria | delphine_moore: slot:delphine_moore, sit
9 o7 | 8th Ave & W 35th St | teddy_arce: on the sidewalk 15 m ahead, stand, faces uptown; lonnie_gage: in a doorway behind teddy_arce, stand, faces teddy_arce
9 o10 | interior.penn_station_concourse | delphine_moore: against a column, lean
10 o0 | loc.corwin_hotel | carl_mayhew: by the street door with two coffees, stand
10 o2 | loc.moretti_flowers | anna_moretti: on the sidewalk with a hose, stand
10 o4 | loc.baek_wholesale | jung_ho_baek: in his shop doorway, stand; mi_sook_baek: just inside the door, stand
10 o6 | interior.shamrock_rail | carl_mayhew: at the bar with the envelopes, stand
11 o1 | interior.arden_lobby | rita_haines: slot:bartender_rita, stand
11 o3 | interior.royal_cafeteria | tina_mercado: slot:tina_mercado, sit; lonnie_gage: at the window, then the table, stand
11 o5 | loc.bauer_arcade | ray_bauer: in the arcade doorway, stand
11 o7 | interior.arden_back_stairs | marcus_teague: slot:back_stairs_a, stand
12 o0 | loc.corwin_hotel | -
12 o2 | interior.herald_lunch_counter | ruth_calloway: two stools from the end, sit; npc.counterwoman: behind the counter, stand
12 o3b | interior.herald_lunch_counter | -
12 o6 | loc.calloway_car | ruth_calloway: beside her parked sedan, stand
13 o2 | loc.poole_shine | earl_poole: at his stand under the street lamp, stand
13 o5 | loc.bryant_park | ricky_vail: beside a west terrace bench, stand
13 o8 | interior.arden_lobby | rita_haines: slot:bartender_rita, stand
14 o0 | loc.corwin_hotel | carl_mayhew: by the street door, lean
14 o2 | interior.kallis_salon | stavros_kallis: slot:kallis, stand
14 o4 | interior.varelas_vault | yiannis_doukas: slot:vault_racks, stand
14 o4c | interior.varelas_vault | yiannis_doukas: slot:vault_door, stand
14 o6 | loc.kafeneio | carl_mayhew: at the coffeehouse door with a coffee, stand
15 o1 | interior.pennsylvania_ballroom | stavros_kallis: beside the player at the head table, sit
15 o4 | interior.varelas_vault | yiannis_doukas: slot:vault_compressor, stand
15 o6 | W 37th St & 9th Ave | -
15 o8 | loc.varelas_loft | teddy_arce: at the dock door, stand
16 o0 | loc.varelas_loft | eleni_varelas: by the street door with a roll of adding-machine tape, stand
16 o2 | interior.bank_branch | gordon_whitlock: slot:whitlock, sit
16 o4 | interior.kallis_salon | stavros_kallis: slot:kallis, stand
16 o6 | loc.baek_wholesale | jung_ho_baek: in his shop doorway, stand; mi_sook_baek: beside him with an envelope, stand
16 o8 | interior.lisle_office | howard_lisle: slot:lisle, sit; marjorie_kell: beside the desk with papers, stand, faces howard_lisle
17 o0 | loc.arden_hotel | tina_mercado: by the door with a coffee, lean
17 o2 | loc.beauty_shop | npc.rental_agent: at the shop door, stand
17 o4 | interior.varelas_office | nick_varelas: slot:nick_desk, sit
17 o6 | interior.varelas_office | eleni_varelas: slot:eleni_desk, stand
17 o8 | interior.beauty_shop | delphine_moore: between the two old chairs, stand
18 o1 | interior.varelas_office | eleni_varelas: slot:eleni_desk, sit; yiannis_doukas: beside her with the lantern, stand
18 o5 | loc.varelas_loft | jimmy_brannock: at the dock, stand
18 o6b | loc.varelas_loft | yiannis_doukas: at the dock with a lantern, stand
18 o7b | loc.varelas_loft | nick_varelas: by the green sedan with an envelope, stand, faces char.dennis_wurtz; dennis_wurtz: at the curb by his green sedan, stand, faces char.nick_varelas
18 o10 | interior.varelas_vault | yiannis_doukas: slot:vault_racks, stand; eleni_varelas: slot:vault_door, stand
19 o1 | interior.corwin_lobby | odessa_pruitt: slot:resident_lobby, sit; inez_rivera: slot:resident_lobby, sit; manny_soto: slot:staff_desk_clerk, stand
19 o3 | interior.corwin_basement | gus_wilkie: beside the main panel, stand
19 o5 | interior.corwin_floor11 | odessa_pruitt: behind the player at the door of 1112, stand, faces the room
19 o7 | interior.corwin_lobby | odessa_pruitt: slot:resident_lobby, sit; carmen_arce: by the desk with a covered dish, stand; mei_lin_chow: beside carmen_arce, stand; vic_prentiss: inside the street door with flowers, stand, faces odessa_pruitt
18 o10b | loc.varelas_loft | delphine_moore: in the dock door with her bag, lean
20 o0 | loc.varelas_loft | eleni_varelas: by the street door with a note, stand
20 o3 | interior.lisle_office | howard_lisle: slot:conference_lisle, sit; augie_lomax: slot:conference_lomax, sit, faces howard_lisle; dennis_wurtz: slot:conference_wurtz, sit, faces howard_lisle
20 o4 | interior.lisle_office | marjorie_kell: slot:marjorie, sit
20 o5a | interior.iron_gate | npc.chop_house_waiter: slot:nick_guest, stand
20 o6 | W 36th St & 7th Ave | -
21 o1 | interior.corwin_lobby | bernard_ostrow: slot:resident_tenant, sit
21 o3 | loc.lisle_office | marjorie_kell: by the street door in her coat, stand
21 o3b | loc.lisle_office | delroy_tate: beside his cab, stand
21 o5 | interior.iron_gate | howard_lisle: slot:nick_guest, sit
21 o8 | interior.lisle_office | -
21 o8b | interior.lisle_office | -
21 o10 | interior.corwin_lobby | bernard_ostrow: slot:resident_lobby, sit; odessa_pruitt: slot:resident_lobby, sit
22 o1 | interior.corwin_lobby | odessa_pruitt: slot:resident_lobby, sit, faces the radio; bernard_ostrow: by the desk, stand, faces the radio; manny_soto: slot:staff_desk_clerk, stand, faces the radio; npc.radio_crowd: around the desk, stand, faces the radio
22 o3 | interior.shamrock_rail | carl_mayhew: at the bar, stand
22 o6 | W 42nd St & 7th Ave | rita_haines: beside the player, stand; tina_mercado: at a payphone 10 m off, stand, faces the phone
22 o8 | interior.varelas_office | -
22 o10 | loc.hotel_pennsylvania | augie_lomax: under the marquee, stand; ray_bauer: by the front doors, stand; nora_finch: on the sidewalk with a notebook, stand
23 o2 | interior.arden_back_stairs | marcus_teague: slot:back_stairs_a, stand
23 o4 | interior.herald_sq_station | npc.token_clerk: slot:token_clerk, sit; jimmy_brannock: slot:street_stair_landing, stand
23 o7b | interior.penn_ind_platform | -
23 o10 | interior.hanyang_house | mi_sook_baek: at the steel cabinet in the back room, stand
23 o12 | interior.arden_lobby | tina_mercado: at the end of the bar, sit
24 o0 | loc.varelas_loft | eleni_varelas: by the street door with a message slip, stand
24 o2 | interior.gc_whispering_gallery | ruth_calloway: slot:whisper_b, stand, faces the tile
24 o4 | interior.carriers_garage | augie_lomax: slot:dispatcher, stand
24 o7 | loc.varelas_loft | eleni_varelas: at the street door, stand
25 o2 | interior.station_house_desk | pat_kearney: slot:staff_desk_sergeant, sit
25 o4 | W 35th St & 8th Ave | carl_mayhew: driver's seat of his car, sit, faces the windshield
26 o1 | interior.corwin_lobby | manny_soto: slot:staff_desk_clerk, stand; inez_rivera: by the desk with laundry, stand
26 o7 | loc.corwin_hotel | odessa_pruitt: on the sidewalk in a robe, stand; gus_wilkie: on the sidewalk, stand; npc.firefighter: at the hotel door, stand; bernard_ostrow: on the sidewalk barefoot with a typewriter, stand
26 o9 | W 31st St & 5th Ave | vic_prentiss: beside a parked car, stand
27 o1 | interior.arden_lobby | rita_haines: slot:bartender_rita, stand; dennis_wurtz: slot:public_bar, sit
27 o3 | interior.varelas_office | dennis_wurtz: slot:cutter, stand
27 o4 | loc.varelas_loft | jimmy_brannock: on the loading dock, lean
27 o7 | interior.penn_station_concourse | -
27 o10 | interior.arden_lobby | tina_mercado: at the bar, stand
28 o1 | interior.corwin_lobby | odessa_pruitt: by the door in her church hat, stand; carmen_arce: inside the street door, stand; bernard_ostrow: by the desk with a paper, stand
28 o4 | W 34th St & 7th Ave | carmen_arce: at the front of the banner, stand; mei_lin_chow: beside carmen_arce, stand
28 o5b | W 32nd St & 6th Ave | -
28 o7 | loc.herald_sq_store | odessa_pruitt: at the center of the crowd, stand; npc.marcher: around her, stand
29 o1 | interior.corwin_lobby | bernard_ostrow: slot:resident_tenant, sit
29 o2 | interior.corwin_lobby | bernard_ostrow: slot:resident_tenant, sit
29 o4 | by branch | ruth_calloway: driver's seat of her car at Fifth & 33rd, sit; nora_finch: at a Shamrock Rail table, sit; odessa_pruitt: beside nora_finch, sit; howard_lisle: slot:nick_varelas, sit; gus_wilkie: beside the Corwin boiler, stand
30 o1 | interior.varelas_office | eleni_varelas: slot:eleni_desk, stand
30 o3 | loc.baek_wholesale | jung_ho_baek: in his shop doorway, stand; mi_sook_baek: beside him with a pen, stand
30 o6 | interior.corwin_lobby | odessa_pruitt: slot:resident_lobby, sit
31 o1 | interior.arden_lobby | tina_mercado: slot:tina_table, sit; claudette_bijou: at the back table, sit; rita_haines: slot:bartender_rita, stand
31 o2a | loc.beauty_shop | lonnie_gage: in the shop doorway, stand; npc.lonnie_crew: two men beside him, stand; claudette_bijou: comes round the corner behind the player, stand, faces lonnie_gage
31 o3 | loc.beauty_shop | rita_haines: on a folding chair in the front row with a pencil, sit, faces the player
31 o4 | interior.hanyang_house | mi_sook_baek: slot:mi_sook_baek, sit
31 o5 | interior.hanyang_house | mi_sook_baek: slot:mi_sook_baek, sit
31 o3s | loc.beauty_shop | mi_sook_baek: in the shop doorway with a covered pot, stand
32 o0 | interior.varelas_office | eleni_varelas: slot:eleni_desk, stand
32 o8 | loc.flatiron_prow | delphine_moore: at the prow railing, lean, faces Broadway; nick_varelas: beside delphine_moore, stand, faces Broadway
"""
# side pieces whose rooms have named places: <side file> <objective> | <place> | <people>. Others: the game places the speakers.
SIDE_ROWS = """
projectionist o1 | interior.velvet_moon_auditorium | lou_ferraro: slot:house_lou, stand
projectionist o6 | interior.velvet_moon_auditorium | lou_ferraro: slot:house_lou, stand; albertine_cho: slot:house_albertine, stand
projectionist o7 | interior.velvet_moon_auditorium | lou_ferraro: slot:house_lou, stand
the_lost_husband o4 | interior.velvet_moon_auditorium | lou_ferraro: slot:house_lou, stand
the_lost_husband o7 | interior.velvet_moon_auditorium | lou_ferraro: slot:house_lou, stand; albertine_cho: slot:house_albertine, stand
four_pianos o5 | interior.arden_back_stairs | janos_tibor: slot:back_stairs_a, stand
platform_dip o4 | interior.penn_ind_platform | npc.subway_rider: slot:platform_one, stand
rizo_147 o5 | interior.penn_ind_platform | rizo_147: slot:platform_one, stand
the_pot o2 | interior.corwin_lobby | odessa_pruitt: slot:resident_lobby, sit; inez_rivera: beside odessa_pruitt with a bag of sewing, stand
the_pot o3 | loc.baek_wholesale | jung_ho_baek: in his shop doorway, stand; mi_sook_baek: just inside the door with the pot, stand
october_reunion o1 | interior.corwin_lobby | odessa_pruitt: slot:resident_lobby, sit; cornelius_ames: by the desk near the radio, stand; axel_lindgren: beside cornelius_ames, stand
october_reunion o1s | loc.corwin_hotel | odessa_pruitt: in her chair beside the hotel door, sit; cornelius_ames: by the radio on a box, stand; axel_lindgren: beside cornelius_ames, stand
october_envelope o1 | interior.beauty_shop | rita_haines: between the two old chairs, stand; claudette_bijou: beside rita_haines with an envelope, stand
october_envelope o1n | interior.arden_lobby | rita_haines: slot:bartender_rita, stand; claudette_bijou: at the back table with an envelope, sit
october_desk o1 | interior.varelas_office | eleni_varelas: slot:eleni_desk, stand
october_desk o3 | interior.corwin_lobby | odessa_pruitt: slot:resident_lobby, sit
october_desk o3s | loc.corwin_hotel | odessa_pruitt: in her chair beside the hotel door, sit
"""

NOTE = "Who must be placed for each main-mission dialogue, and for side pieces in rooms with named places. mode live: people needed. mode voice: nobody (phone, radio, inner voice). `cutscene`: a script exists for this beat; only cut.m01_opening is started by the game today, so the people are listed as the live fallback. `slot` names an interiors slot; otherwise `spot` is words. Generated by narrative/tools/scene_staging.py."


# watched, not spoken to (missions 2, 24 Dec): the lead stops this many meters off; a car stands at the curb until the job ends
# lead_slot: the seat the player's own character takes for the talk (missions 3, 24 Dec); within 4 m of where they stand
EXTRA = {(7, "o3"): {"lead_slot": "carmen_visitor"}, (31, "o5"): {"lead_slot": "kye_guest"}, (30, "o6"): {"lead_slot": "resident_lobby"}, (31, "o1"): {"lead_slot": "public_guest_lobby"},
<<<<<<< HEAD
         (9, "o7"): {"watch": 16}, (26, "o7"): {"car": {"vclass": "fire_engine", "model": "pumper", "lights": ["beacon", "head"]}},
=======
         (9, "o7"): {"watch": 16},
         (12, "o6"): {"car": {"vclass": "sedan", "model": "bancroft", "paint": "#b59a72"}},   # Calloway's tan sedan, as in M29
>>>>>>> origin/claude/sharp-maxwell-jnb6hr
         (18, "o7b"): {"watch": 16, "car": {"vclass": "sedan", "model": "bancroft", "paint": "#2f4a35"}},
         (6, "o5"): {"car": {"vclass": "sedan", "model": "bancroft", "paint": "#1c222c"}}}   # Brannock's unmarked car: dark blue, nearly black


def placed(people, lines, w, errs):
    """The people of a row, as the game reads them."""
    who = []
    for p in [] if people == "-" else people.split(";"):
        c, rest = p.strip().split(": ", 1)
        c = c if c.startswith("npc.") else "char." + c
        parts = [x.strip() for x in rest.split(",")]
        i = next((i for i, x in enumerate(parts) if x in POSES), None)
        if i is None:
            errs.append(f"{w}: no pose for {c}")
            continue
        spot = ", ".join(parts[:i])
        e = {"who": c, "slot" if spot.startswith("slot:") else "spot": spot.removeprefix("slot:"), "pose": parts[i],
             "faces": parts[i + 1].removeprefix("faces ") if len(parts) > i + 1 else "player"}
        gate = {l.get("if") for l in lines if l.get("speaker") == c}
        if len(gate) == 1 and None not in gate:
            e["if"] = gate.pop()
        who.append(e)
    return who


def build():
    from staging import OFFSTAGE
    errs, out = [], []
    ms = {}
    for f in (C / "missions").glob("*.json"):
        m = json.loads(f.read_text())
        ms[m["number"]] = m
    cuts = {}
    for f in (C / "cutscenes").glob("*.json"):
        c = json.loads(f.read_text())
        cuts[c.get("mission"), c.get("before")] = c["id"]
    rooms = {i["id"] for i in json.loads((C / "interiors.json").read_text())["interiors"]}
    locs = {p["id"] for p in json.loads((C / "places.json").read_text())["places"]}
    rows = {}
    for r in ROWS.strip().splitlines():
        key, place, people = (x.strip() for x in r.split("|"))
        n, oid = key.split()
        rows[int(n), oid] = (place, people)
    for n in sorted(ms):
        m, lead, entered = ms[n], ms[n]["playAs"], None
        for o in m["objectives"]:
            if o["type"] == "switch_to":
                lead = o["character"]
            if o["type"] == "enter_interior":
                entered = o.get("marker")
            if o["type"] != "dialogue":
                continue
            w = f"M{n} {o['id']}"
            if (n, o["id"]) not in rows:
                errs.append(f"{w}: no staging row")
                continue
            place, people = rows.pop((n, o["id"]))
            if place.startswith("interior.") and place not in rooms or place.startswith("loc.") and place not in locs:
                errs.append(f"{w}: unknown place {place}")
            lines = json.loads((C / "dialogue" / f"{o['script'][4:]}.json").read_text())["lines"]
            off = set(OFFSTAGE.get(o["script"], []))
            need = {l["speaker"] for l in lines if l.get("speaker")} - {lead} - off
            who = placed(people, lines, w, errs)
            if {e["who"] for e in who} != need and (n, o["id"]) not in EXTRA:
                errs.append(f"{w}: placed {sorted(e['who'] for e in who)} but the speakers are {sorted(need)}")
            row = {"mission": m["id"], "number": n, "objective": o["id"], "script": o["script"], "lead": lead, "place": place,
                   "mode": "live" if who else "voice", "people": who}
            if entered != place:
                row["placeNotEntered"] = True
            left = left_at(m, o)
            if who and not o.get("marker") and left and place != "by branch" and left != place and (left, place) not in SAME:
                errs.append(f"{w}: staged at {place} but the player is left at {left}")
            row.update(EXTRA.get((n, o["id"]), {}))
            if off:
                row["offstage"] = sorted(off)
            if (m["id"], o["id"]) in cuts:
                row["cutscene"] = cuts[m["id"], o["id"]]
            out.append(row)
    errs += [f"M{n} {o}: row for no dialogue objective" for n, o in rows]
    for r in SIDE_ROWS.strip().splitlines():
        key, place, people = (x.strip() for x in r.split("|"))
        k, oid = key.split()
        m = json.loads((C / "side" / f"{k}.json").read_text())
        o = next((o for o in m["objectives"] if o["id"] == oid and o.get("script")), None)
        if o is None or place not in rooms | locs or place not in (o.get("place"), o.get("marker")):
            errs.append(f"side {key}: no such scene at {place}")
            continue
        lines = json.loads((C / "dialogue" / f"{o['script'][4:]}.json").read_text())["lines"]
        off = set(OFFSTAGE.get(o["script"], []))
        who = placed(people, lines, f"side {key}", errs)
        need = {l["speaker"] for l in lines if l.get("speaker")} - off - LEADS
        if {e["who"] for e in who} != need:
            errs.append(f"side {key}: placed {sorted(e['who'] for e in who)} but the speakers are {sorted(need)}")
        row = {"mission": m["id"], "objective": oid, "script": o["script"], "place": place, "mode": "live", "people": who}
        if off:
            row["offstage"] = sorted(off)
        out.append(row)
    at = {(r["mission"], r["objective"]): i for i, r in enumerate(out)}
    for r in json.loads((ROOT / "narrative" / "staging_settled.json").read_text())["scenes"]:   # settled in play: these win
        i = at.get((r["mission"], r["objective"]))
        if i is None or out[i]["script"] != r["script"]:
            errs.append(f"staging_settled.json: {r['mission']} {r['objective']} is no longer that scene")
        else:
            out[i] = r
    for f in sorted((C / "missions").glob("*.json")):
        errs += shut(json.loads(f.read_text()), out)
    return errs, out


LEADS = {"char.teddy_arce", "char.delphine_moore", "char.nick_varelas"}
SAME = {("W 34th St & Broadway", "loc.herald_sq_store"),   # the store fills that corner
        ("loc.beauty_shop", "interior.beauty_shop")}       # the shop behind that door
LOOSE = {"follow", "escort", "evade"}   # these end wherever the other party goes


def left_at(m, o):
    """Where the step before a dialogue leaves the player; None when it can't be known from the data."""
    os = m["objectives"]
    for p in reversed(os[:os.index(o)]):
        at = (p.get("type") != "enter_interior" and p.get("cutTo")) or p.get("to") or p.get("marker") or p.get("at")
        if at:
            return at.split(", ")[0]
        if p["type"] in LOOSE or p["type"] == "chase":
            return None
    return None


def shut(m, rows):
    """Rooms the job sends the player into that are locked while it can start: the game holds the step until they open."""
    mins = lambda t: int(t[:2]) * 60 + int(t[3:])
    hours = {i["id"]: i.get("hours") for i in json.loads((C / "interiors.json").read_text())["interiors"]}
    w = (m.get("requires") or {}).get("timeWindow")
    used = {o.get("marker") or o.get("to") or o.get("at") for o in m["objectives"]} | {r.get("place") for r in rows if r["mission"] == m["id"]}
    out = []
    for r in sorted(x for x in used if x and hours.get(x) and w):
        a, b = map(mins, hours[r])
        lo, hi = map(mins, w)
        ts = [t % 1440 for t in range(lo + 60, (hi if hi > lo else hi + 1440), 15)]   # an hour's grace: the first errands take that long
        if a != b and (a, b) != (0, 1440) and any(not (a <= t < b if a <= b else t >= a or t < b) for t in ts):
            out.append(f"M{m['number']}: {r} is shut ({'-'.join(hours[r])}) for part of the job's hours ({'-'.join(w)})")
    return out


def md(rows):
    live = [r for r in rows if r["mode"] == "live"]
    t = ["# Scene staging: who must be in the room", "", "Generated by `narrative/tools/scene_staging.py`; data in `content/scene_staging.json`.", "",
         f"{len(rows)} dialogues: {len(live)} need people, {len(rows) - len(live)} need nobody. "
         f"{sum('cutscene' in r for r in rows)} have a cutscene script, but the game only starts `cut.m01_opening`.", "",
         "People face the player unless noted. `slot` names are interiors' slots. **†** = the mission has no step that takes the player into that place first.", "",
         "| Scene | Place | People: spot, pose | Notes |", "|---|---|---|---|"]
    for r in rows:
        ppl = "; ".join(f"{e['who'].split('.', 1)[1]}: {'slot `' + e['slot'] + '`' if 'slot' in e else e['spot']}, {e['pose']}"
                        + (f", faces {e['faces']}" if e["faces"] != "player" else "") + (f" (only if {e['if']})" if "if" in e else "") for e in r["people"]) or "nobody"
        notes = "; ".join(x for x in (r.get("cutscene"), "voice only: " + ", ".join(c.split(".", 1)[1] for c in r["offstage"]) if r.get("offstage") else None) if x)
        t.append(f"| {'M' + str(r['number']) if 'number' in r else r['mission'][8:]} {r['objective']} | {r.get('place', 'by branch')}{' †' if r.get('placeNotEntered') and r.get('place', '').startswith('interior.') else ''} | {ppl} | {notes} |")
    return "\n".join(t) + "\n"


if __name__ == "__main__":
    errs, rows = build()
    for e in errs:
        print("ERROR", e)
    if not errs and "--check" not in sys.argv:
        (C / "scene_staging.json").write_text(json.dumps({"_note": NOTE, "scenes": rows}, ensure_ascii=False, indent=2) + "\n")
        (ROOT / "narrative" / "STAGING.md").write_text(md(rows))
    print(len(rows), "scenes;", sum(r["mode"] == "live" for r in rows), "live;", len(errs), "errors")
    sys.exit(bool(errs))
