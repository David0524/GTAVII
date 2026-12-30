#!/usr/bin/env python3
"""Key-scene cutscene scripts (shot lists). Format proposed to the UI & cinematics chat (see m01_opening.json).
Dialogue refs point at content/dialogue lines. Written by the lead writer (not delegated)."""
import json
from pathlib import Path
OUT = Path(__file__).resolve().parents[2] / "content" / "cutscenes"


def shot(id, type_, lens, move, frame, blocking, beats, dur, dlg=None, audio=None, light=None, film=None):
    s = {"id": id, "type": type_, "lensMm": lens, "move": move, "framing": frame, "blocking": blocking, "beats": beats, "durationSec": dur}
    for k, v in (("dialogue", dlg), ("audio", audio), ("lighting", light), ("film", film)):
        if v: s[k] = v
    return s


def br(choice, opt):
    """Branch shot: shown only when choice `choice` resolved to option index `opt` (0-based). Proposed to UI as showIf."""
    return {"choice": choice, "option": opt}


CUTS = [
 {"id": "cut.m09_concourse", "mission": "mission.independence_day", "before": "o10", "time": "22:40", "date": "1974-07-04", "skippable": True,
  "logline": "Under Madison Square Garden, after the fight: two strangers who were on opposite sides of an envelope an hour ago.",
  "shots": [
   shot("s1", "wide", 24, "static", "The 1968 concourse: low ceiling, fluorescent strips, a shuttered newsstand", "Teddy and Delphine burst through the Eighth Ave doors and slow to a walk", ["Fireworks thud far above, through concrete"], 5,
        audio=["distant fireworks", "a train announcement, muffled"], light="cold fluorescent; one tube flickering", film=["grain", "slight overexposure on the tubes"]),
   shot("s2", "two-shot", 35, "handheld, settling", "Both against a tiled pillar, breathing", "Teddy pats his jacket for the envelopes", ["l1–l2"], 8, dlg=["dlg.m09_concourse#l1", "dlg.m09_concourse#l2", "dlg.m09_concourse#l2b"]),
   shot("s3", "close", 85, "static", "Delphine, half-smile, eyes on the stairs behind him", "", ["l3: she followed him"], 4, dlg=["dlg.m09_concourse#l3"]),
   shot("s4", "close", 85, "static", "Teddy, a laugh that doesn't make it out", "", ["l4"], 4, dlg=["dlg.m09_concourse#l4", "dlg.m09_concourse#l4b"]),
   shot("s5", "choice hold", 85, "static", "Teddy frame-right, the envelope low in frame in his hand; room frame-left for the choice list", "", ["The choice c1 is untimed"], 0, dlg=["dlg.m09_concourse#c1"]),
   dict(shot("s5a", "two-shot", 40, "static", "Teddy holds the envelope out; Delphine looks at it before she takes it", "She counts it without opening it, by thickness", ["Branch: give"], 7, dlg=["dlg.m09_concourse#l_give", "dlg.m09_concourse#l_give2"]), showIf=br("dlg.m09_concourse#c1", 0)),
   dict(shot("s5b", "two-shot", 40, "static", "Teddy puts the envelope back inside his jacket; Delphine watches it go", "", ["Branch: keep"], 7, dlg=["dlg.m09_concourse#l_keep", "dlg.m09_concourse#l_keep2"]), showIf=br("dlg.m09_concourse#c1", 1)),
   shot("s6", "two-shot", 40, "slow zoom out (1.5x)", "The two of them small in the long concourse", "They walk toward the Seventh Ave exit together", ["l_end–l_end2: names exchanged"], 7,
        dlg=["dlg.m09_concourse#l_end", "dlg.m09_concourse#l_end2"], film=["fade to the Act 2 title card: HEAT"])]},
 {"id": "cut.m15_vault_door", "mission": "mission.brownout", "before": "o8", "time": "00:35", "date": "1974-07-20", "skippable": True,
  "logline": "A dark loading dock on W 30th St. Ice steaming, a rich man soaked to the elbows, and a collector in a cheap tan coat.",
  "shots": [
   shot("s1", "wide", 28, "slow crane down from the dark loft windows", "W 30th St in the brownout: no streetlights, the ice truck's headlights the only light", "Men hand ice blocks down a chain into the vault", ["Steam rises off the ice in the headlights"], 6,
        audio=["dripping", "a compressor not running (silence)", "a distant siren"], light="headlights only; deep shadow", film=["grain heavy", "lifted blacks"]),
   shot("s2", "medium", 50, "static", "Nick in a dinner jacket, bow tie loose, sleeves rolled, lifting ice like a nailer", "Teddy steps into the headlight beam from the street", ["l1"], 4, dlg=["dlg.m15_teddy_at_door#l1"]),
   shot("s3", "over-the-shoulder", 50, "static", "Over Teddy's shoulder: Nick, incredulous", "", ["l2–l3"], 7, dlg=["dlg.m15_teddy_at_door#l2", "dlg.m15_teddy_at_door#l3"]),
   shot("s4", "two-shot", 40, "slow push in", "Profile, the truck lights between them", "Yiannis hands Teddy an envelope without looking at either man", ["l4–l5"], 7, dlg=["dlg.m15_teddy_at_door#l4", "dlg.m15_teddy_at_door#l5"]),
   shot("s5", "close", 85, "static", "Nick's face, the steam behind him", "", ["l6: 'I own the Corwin. On paper.'"], 4, dlg=["dlg.m15_teddy_at_door#l6"]),
   shot("s6", "close", 85, "static", "Teddy, cold", "He turns and walks back into the dark", ["l7"], 4, dlg=["dlg.m15_teddy_at_door#l7"]),
   shot("s7", "medium", 40, "static, long hold", "Nick alone in the headlights, water dripping off his cuffs", "", ["l8 (inner)"], 5, dlg=["dlg.m15_teddy_at_door#l8"])]},
 {"id": "cut.m18_the_count", "mission": "mission.cold_storage", "before": "o10", "time": "03:05", "date": "1974-07-27", "skippable": True,
  "logline": "3 a.m. in a half-empty vault. The truth about the coats, depending on whether Yiannis still believes in Nick.",
  "shots": [
   shot("s1", "wide", 24, "static", "The vault: half the racks bare, melting ice on the floor, one bulb", "Yiannis with a clipboard; Nick and Eleni at the door", ["The bare racks are the reveal"], 5, light="single bulb, hard shadows", film=["grain", "slight gate weave"]),
   shot("s2", "close", 85, "static", "Yiannis's hands on the clipboard", "", ["Variant A (relationship +3): l1t–l2t, the true count", "Variant B: l1f, the number Nick wants"], 8,
        dlg=["dlg.m18_count#l1t", "dlg.m18_count#l2t", "dlg.m18_count#l1f"]),
   shot("s3", "close", 85, "static", "Nick, shaken", "", ["l1"], 4, dlg=["dlg.m18_count#l1"]),
   shot("s4", "medium", 50, "slow drift", "Eleni in the doorway", "", ["l2"], 5, dlg=["dlg.m18_count#l2"], film=["fade to black on the bulb"])]},
 {"id": "cut.m22_the_address", "mission": "mission.the_address", "before": "o1", "time": "21:00", "date": "1974-08-08", "skippable": True,
  "logline": "The Corwin lobby, every resident around a dead man's radio. History on a three-inch speaker. No real person seen or named.",
  "shots": [
   shot("s1", "wide", 24, "slow push in", "The lobby in folding chairs, facing the desk; Hollis's radio as the altar", "Odessa centre front in her hat", ["The ACT 3 title card fades: RESIGNATION"], 6, audio=["the radio narration (invented, never a real voice)"], light="warm lamps, a fan turning"),
   shot("s2", "insert", 100, "static", "The radio's dial glow", "", ["l1–l2 (Radio)"], 7, dlg=["dlg.m22_lobby_radio#l1", "dlg.m22_lobby_radio#l2"]),
   shot("s3", "medium close", 50, "static", "Odessa, still", "", ["l3"], 4, dlg=["dlg.m22_lobby_radio#l3"]),
   shot("s4", "medium", 40, "static", "Bernard beside her, a newspaper on his knee", "", ["l4"], 4, dlg=["dlg.m22_lobby_radio#l4"]),
   shot("s5", "two-shot", 35, "handheld", "Manny at the desk holding the phone out over the glass; Teddy", "", ["l5"], 4, dlg=["dlg.m22_lobby_radio#l5"])]},
 {"id": "cut.m25_the_car", "mission": "mission.the_car", "before": "o4", "time": "23:30", "date": "1974-08-16", "skippable": True,
  "logline": "W 35th St in the rain. The same car, the same seat, three years later. The truth about 1971.",
  "shots": [
   shot("s1", "wide", 32, "static", "Rain on W 35th St; one parked sedan, wipers off", "Teddy walks to the passenger door and gets in", ["Echo of 1971: framed exactly like the flashback still"], 6, audio=["rain on the roof", "a subway train rumbling under the street"], light="sodium through rain-streaked glass"),
   shot("s2", "two-shot", 28, "static, interior", "From the back seat: two silhouettes, the windshield running with water", "Nobody looks at anybody", ["l1–l2"], 7, dlg=["dlg.m25_the_car#l1", "dlg.m25_the_car#l2"]),
   shot("s3", "close", 85, "static", "Mayhew, profile, lit by a passing car", "", ["l3–l4"], 9, dlg=["dlg.m25_the_car#l3", "dlg.m25_the_car#l4"]),
   shot("s4", "close", 85, "slow push", "Mayhew breaking", "", ["l5"], 5, dlg=["dlg.m25_the_car#l5"]),
   shot("s5", "close", 85, "static", "Teddy", "", ["l6"], 4, dlg=["dlg.m25_the_car#l6"]),
   shot("s6", "two-shot", 35, "static", "Both men, wipers suddenly on", "The choice c1 (untimed)", ["c1"], 0, dlg=["dlg.m25_the_car#c1"]),
   dict(shot("s6a", "two-shot", 40, "static, interior", "Both faces in the windshield's reflection; Mayhew's hand comes off the wheel", "", ["Branch: get out of the city"], 8, dlg=["dlg.m25_the_car#l_go", "dlg.m25_the_car#l_go2"]), showIf=br("dlg.m25_the_car#c1", 0)),
   dict(shot("s6b", "insert", 85, "static", "Mayhew's hand on the ignition key; it turns", "Teddy looks straight ahead", ["Branch: driving to Calloway"], 8, dlg=["dlg.m25_the_car#l_cal", "dlg.m25_the_car#l_cal2", "dlg.m25_the_car#l_cal3"]), showIf=br("dlg.m25_the_car#c1", 1)),
   shot("s7", "wide", 32, "crane up", "The car on the empty street", "", ["l_end (inner)"], 5, dlg=["dlg.m25_the_car#l_end"], film=["rain streaks", "halation"])]},
 {"id": "cut.m32_prow", "mission": "mission.labor_day", "before": "o8", "time": "20:30", "date": "1974-09-02", "skippable": False,
  "logline": "Dusk on Broadway again. Three people at the Flatiron's prow, and whoever is facing which way.",
  "shots": [
   shot("s1", "establishing aerial (crane down)", 35, "the same crane as cut.m01_opening s1, mirrored", "Madison Sq Park at Labor Day dusk; the lights coming on", "", ["Visual rhyme with the opening"], 8, audio=["holiday quiet", "a single cab horn"]),
   shot("s2", "wide", 28, "static", "The prow; Nick's sedan parked on the sidewalk; Delphine arriving on foot", "Nick waits by his car with a street pretzel in wax paper and a fat envelope beside him on the fender. The envelope lies there the whole scene and nobody touches it. On Delphine's 'No.' he picks up the pretzel instead and tears it once", ["l1–l2"], 7, dlg=["dlg.m32_prow#l1", "dlg.m32_prow#l2", "dlg.m32_prow#l2b", "dlg.m32_prow#l2c", "dlg.m32_prow#l2d"]),
   shot("s3", "close", 85, "static", "Teddy, where he stood in the first shot of the game", "", ["l3a/l3b/l3c/l3d by ending"], 5,
        dlg=["dlg.m32_prow#l2wa", "dlg.m32_prow#l2wb", "dlg.m32_prow#l2wc", "dlg.m32_prow#l2wd", "dlg.m32_prow#l3a", "dlg.m32_prow#l3b", "dlg.m32_prow#l3c", "dlg.m32_prow#l3d", "dlg.m32_prow#l3e", "dlg.m32_prow#l3f", "dlg.m32_prow#l3g", "dlg.m32_prow#l3h", "dlg.m32_prow#l3i"]),
   shot("s3p", "insert", 100, "static", "Nick's hands over the fender: the half pretzel torn a second time, salt falling on the envelope with the eighteen thousand", "Three pieces, none of them even. Delphine's hand comes in from the left and takes the biggest. Teddy's hand stays out of frame", ["No line. The only thing that night anybody divides three ways"], 3),
   shot("s4", "two-shot", 50, "static", "Delphine and Nick", "Each of them has a piece. Nick eats while Delphine speaks; Delphine takes her one clear bite while Nick speaks. If flag.ledger_kept: Teddy never took his, and Nick is left holding two pieces", ["l4a/l4b/l4c and l5a/l5b/l5c by resolution"], 8,
        dlg=["dlg.m32_prow#l4a", "dlg.m32_prow#l4b", "dlg.m32_prow#l4c", "dlg.m32_prow#l4d", "dlg.m32_prow#l5a", "dlg.m32_prow#l5b", "dlg.m32_prow#l5c", "dlg.m32_prow#l6a", "dlg.m32_prow#l6b"]),
   shot("s5", "medium", 40, "slow push", "Teddy, the line from the opening", "", ["l3: 'the dogs know me by name' (echoes M1 l1)"], 4, dlg=["dlg.m32_prow#l3"]),
   dict(shot("s6a", "final", 28, "static", "Testimony: the camera stays at the prow as Teddy and Delphine walk downtown, away from it", "Per N3 §4", ["l7a", "FADE OUT; credits over the dusk"], 10,
        dlg=["dlg.m32_prow#l7a"], film=["grain", "end-of-reel flare"]), showIf={"flag": "flag.ledger_to_prosecutor", "value": True}),
   dict(shot("s6b", "final", 28, "static", "Public: Teddy walks uptown up Broadway, the mirror of the game's first shot", "Per N3 §4", ["l7b", "FADE OUT; credits over the dusk"], 10,
        dlg=["dlg.m32_prow#l7b"], film=["grain", "end-of-reel flare"]), showIf={"flag": "flag.ledger_to_press", "value": True}),
   dict(shot("s6c", "final", 28, "static", "New Pad: a dark sedan pulls up to the curb; Teddy gets in the back; it pulls away", "Per N3 §4", ["l7c", "FADE OUT; credits over the dusk"], 10,
        dlg=["dlg.m32_prow#l7c"], film=["grain", "end-of-reel flare"]), showIf={"flag": "flag.ledger_kept", "value": True}),
   dict(shot("s6d", "final", 28, "static", "Ashes: the prow empty, seen through a moving cab's window; Teddy at the wheel", "Per N3 §4", ["l7d", "FADE OUT; credits over the dusk"], 10,
        dlg=["dlg.m32_prow#l7d"], film=["grain", "end-of-reel flare"]), showIf={"flag": "flag.ledger_burned", "value": True})]},
]


CUTS += [
 {"id": "cut.m06_payout_table", "mission": "mission.the_club", "before": "o1", "time": "18:20", "date": "1974-06-30", "skippable": True,
  "logline": "Delphine's first scene. Sunday at the Arden's lobby bar: twenty women's savings on one table, and one bruise nobody will name.",
  "shots": [
   shot("s1", "wide", 28, "slow dolly along the bar", "The Arden's lobby bar on a Sunday: ceiling fans, a jukebox unplugged, four women at the back table", "Rita wipes the bar; Delphine at the table with a cash box and a ledger", ["Introduce Delphine by her hands: counting, squaring bills, writing"], 6,
        audio=["fans", "street noise through the open door", "a Spanish-language ballgame on a kitchen radio"], light="late sun through venetian blinds, hard stripes", film=["grain", "warm cast"]),
   shot("s2", "medium", 40, "static", "Rita leaning over the bar toward the table", "", ["l1"], 3, dlg=["dlg.m06_payout_table#l1"]),
   shot("s3", "close", 85, "static", "Delphine, not looking up from the money", "", ["l2–l3: her rules, the club in one line"], 7, dlg=["dlg.m06_payout_table#l2", "dlg.m06_payout_table#l3"]),
   shot("s4", "two-shot", 50, "slow push in", "Tina across the table; Delphine finally looks up", "Tina turns her cheek away from the window light", ["l4–l5: the powder is noticed, never shown up close"], 8, dlg=["dlg.m06_payout_table#l4", "dlg.m06_payout_table#l5"]),
   shot("s5", "close", 85, "static", "Tina, a joke held up like a hand", "", ["l6"], 4, dlg=["dlg.m06_payout_table#l6"]),
   shot("s6", "medium", 40, "static", "Delphine squares the stack and opens the ledger", "The other women lean in", ["l7; title card: DELPHINE MOORE"], 4, dlg=["dlg.m06_payout_table#l7"], film=["name card in period type, lower left"])]},
 {"id": "cut.m07_yes", "mission": "mission.yes", "before": "o7", "time": "20:30", "date": "1974-07-01", "skippable": True,
  "logline": "The Shamrock Rail. Mayhew has been waiting with a beer and a racing form. Teddy says yes; the only question is what he says it for.",
  "shots": [
   shot("s1", "wide", 28, "static", "A long narrow bar, a TV with the ballgame, Mayhew alone at the far end", "Teddy walks the length of the bar toward him", ["The walk is the decision; nobody looks up"], 5, audio=["ballgame on TV", "glasses", "a fan"], light="neon beer signs, green and red"),
   shot("s2", "over-the-shoulder", 50, "static", "Over Teddy's shoulder: Mayhew, not surprised", "", ["l1"], 3, dlg=["dlg.m07_yes#l1"]),
   shot("s3", "two-shot", 40, "static", "Side by side at the bar, both facing the mirror", "They talk to each other's reflections", ["l2–l3"], 7, dlg=["dlg.m07_yes#l2", "dlg.m07_yes#l3"]),
   shot("s4", "close", 85, "static", "Teddy in the bar mirror", "", ["c1 (untimed)"], 0, dlg=["dlg.m07_yes#c1"]),
   dict(shot("s5a", "insert", 100, "static", "The photograph slid along the bar under Teddy's palm", "Mayhew's hand covers it fast", ["Branch: the photograph"], 8,
        dlg=["dlg.m07_yes#l_photo", "dlg.m07_yes#l_photo2", "dlg.m07_yes#l_photo3", "dlg.m07_yes#l_photo4"]), showIf=br("dlg.m07_yes#c1", 2)),
   dict(shot("s5b", "close", 85, "static", "Teddy, to the mirror", "", ["Branch: the Corwin"], 3, dlg=["dlg.m07_yes#l_yes"]), showIf=br("dlg.m07_yes#c1", 0)),
   dict(shot("s5c", "close", 85, "static", "Teddy, to Mayhew's face this time", "", ["Branch: the money"], 3, dlg=["dlg.m07_yes#l_money"]), showIf=br("dlg.m07_yes#c1", 1)),
   shot("s6", "insert", 100, "static", "An envelope and a folded list on the bar between two beers", "", ["l_end"], 5, dlg=["dlg.m07_yes#l_end"], film=["hold on the envelope; cut to black"])]},
 {"id": "cut.m12_lunch_counter", "mission": "mission.lunch_counter", "before": "o2", "time": "12:40", "date": "1974-07-15", "skippable": True,
  "logline": "Branch A. A prosecutor with an egg-salad sandwich asks a bagman to be audible. Delphine, two stools down, hears all of it.",
  "shots": [
   shot("s1", "wide", 28, "slow track along the counter", "Mercy's lunch counter at the lunch rush: shoppers, a cook at the griddle, a long chrome counter", "Calloway two stools from the end, accordion file at her elbow; Delphine two stools further, a coffee and a newspaper", ["Plant Delphine in the background before Teddy sits"], 6,
        audio=["griddle", "cash register", "a store announcement for the fur sale"], light="flat fluorescent, chrome highlights"),
   shot("s2", "two-shot", 50, "static", "Calloway and Teddy at the counter, eyes forward", "", ["l1–l3"], 9, dlg=["dlg.m12_calloway#l1", "dlg.m12_calloway#l2", "dlg.m12_calloway#l3"]),
   shot("s3", "close", 85, "static", "Calloway, quiet and exact", "", ["l4–l6"], 10, dlg=["dlg.m12_calloway#l4", "dlg.m12_calloway#l5", "dlg.m12_calloway#l6"]),
   shot("s4", "rack focus", 85, "rack from Teddy (foreground) to Delphine (background)", "Teddy asks; behind him Delphine's newspaper lowers an inch", "", ["l7–l8"], 5, dlg=["dlg.m12_calloway#l7", "dlg.m12_calloway#l8"]),
   shot("s5", "insert", 100, "static", "Half a sandwich on a plate; Teddy's hand beside it", "", ["c1 (untimed). Branch A."], 0, dlg=["dlg.m12_calloway#c1"]),
   dict(shot("s6a", "close", 85, "static", "Teddy pushes the plate away", "", ["Branch: wire"], 6, dlg=["dlg.m12_calloway#l_wire", "dlg.m12_calloway#l_wire2"]), showIf=br("dlg.m12_calloway#c1", 0)),
   dict(shot("s6b", "close", 85, "static", "Teddy finishes the sandwich", "", ["Branch: burned"], 7, dlg=["dlg.m12_calloway#l_burn", "dlg.m12_calloway#l_burn2"]), showIf=br("dlg.m12_calloway#c1", 1)),
   shot("s7", "medium", 50, "static", "Calloway leaves money on the counter and goes", "Delphine folds her newspaper", ["l_end"], 4, dlg=["dlg.m12_calloway#l_end"])]},
 {"id": "cut.m17_two_bankers", "mission": "mission.the_lease", "before": "o4", "time": "17:10", "date": "1974-07-24", "skippable": True,
  "logline": "Midpoint. Nick's penthouse office on W 30th St, over his fur vaults. A fur king and a woman from Eighth Avenue discover they're both locked out of the same bank.",
  "shots": [
   shot("s1", "wide", 24, "static", "A corner penthouse office: windows over W 30th St and the fur district roofs, a desk the size of a car, a fox stole on a dress form", "Delphine seated across the desk, ledger on her knee; Nick standing at the window", ["Two worlds in one frame: let the space sit"], 5, light="late afternoon, gold through tall windows", film=["clean; less grain than the street scenes"]),
   shot("s2", "medium", 50, "static", "Nick turns from the window", "", ["l1"], 3, dlg=["dlg.m17_two_bankers#l1"]),
   shot("s3", "close", 85, "static", "Delphine, ledger open", "She sets the ledger on the desk and turns it to face him", ["l2"], 4, dlg=["dlg.m17_two_bankers#l2"]),
   shot("s4", "over-the-shoulder", 50, "slow push", "Over Delphine: Nick reading the columns, impressed despite himself", "", ["l3"], 3, dlg=["dlg.m17_two_bankers#l3"]),
   shot("s5", "close", 85, "static", "Delphine", "", ["l4"], 4, dlg=["dlg.m17_two_bankers#l4"]),
   shot("s6", "two-shot", 40, "static", "Both, the desk between them, for the first time level", "Nick sits down", ["l5: the midpoint lands"], 5, dlg=["dlg.m17_two_bankers#l5"], film=["hold two beats after the line"])]},
 {"id": "cut.m20_the_meeting", "mission": "mission.partners_meeting", "before": "o3", "time": "11:00", "date": "1974-08-01", "skippable": True,
  "logline": "Lisle's conference room. Nick learns what his name is for.",
  "shots": [
   shot("s1", "wide", 24, "slow push down the table", "A long walnut table: Augie, Villalba, Wurtz in a borrowed suit, Nick; Lisle at the head; Marjorie at a side desk", "Nobody has a drink; everybody has a folder", ["Respectability as menace"], 6, audio=["air conditioner", "a fountain pen"], light="cool office light, drawn blinds"),
   shot("s2", "medium", 50, "static", "Lisle, hands folded", "", ["l1"], 3, dlg=["dlg.m20_meeting#l1"]),
   shot("s3", "medium", 40, "static", "Augie, sleeves rolled, the only one sweating", "", ["l2"], 3, dlg=["dlg.m20_meeting#l2"]),
   shot("s4", "medium close", 50, "static", "Lisle", "", ["l3"], 4, dlg=["dlg.m20_meeting#l3"]),
   shot("s5", "close", 85, "slow push", "Nick", "", ["l4"], 2, dlg=["dlg.m20_meeting#l4"]),
   shot("s6", "medium", 40, "static", "Wurtz, tie loosened, enjoying himself", "", ["l5"], 4, dlg=["dlg.m20_meeting#l5"]),
   shot("s7", "two-shot", 50, "static", "Lisle and, behind him, Marjorie looking straight at Nick", "", ["l6; Marjorie's look sets up o4"], 4, dlg=["dlg.m20_meeting#l6", "dlg.m20_meeting#l7"])]},
 {"id": "cut.m29_the_choice", "mission": "mission.the_ledger", "before": "o2", "time": "20:15", "date": "1974-08-28", "skippable": False,
  "logline": "Branch B. The Corwin boiler room. One ledger, four hands that want it, and a man who has to choose whose.",
  "shots": [
   shot("s1", "wide", 24, "static", "The boiler room: the cold boiler, a work table, the ledger under a hanging bulb", "Bernard in a chair by the boiler door; Teddy standing over the table", ["The boiler door is visible in every shot"], 5, audio=["pipes ticking", "the building above"], light="one bulb; the boiler a dark mass"),
   shot("s2", "close", 85, "slow push", "Teddy, looking at the ledger", "", ["l1"], 5, dlg=["dlg.m29_choice#l1"]),
   shot("s3", "insert", 100, "static", "The ledger under the bulb", "", ["c1 (untimed; locked options greyed with reasons)"], 0, dlg=["dlg.m29_choice#c1"]),
   dict(shot("s4a", "close", 85, "static", "Teddy closes the ledger", "", ["Branch: Testimony"], 4, dlg=["dlg.m29_choice#l_b1"]), showIf=br("dlg.m29_choice#c1", 0)),
   dict(shot("s4b", "close", 85, "static", "Teddy tucks the ledger under his arm", "", ["Branch: Ledger Goes Public"], 4, dlg=["dlg.m29_choice#l_b2"]), showIf=br("dlg.m29_choice#c1", 1)),
   dict(shot("s4c", "close", 85, "static", "Teddy weighs it in one hand", "", ["Branch: New Pad"], 4, dlg=["dlg.m29_choice#l_b3"]), showIf=br("dlg.m29_choice#c1", 2)),
   dict(shot("s4d", "two-shot", 40, "static", "Bernard opens the boiler door; orange light on both faces", "", ["Branch: Ashes"], 6, dlg=["dlg.m29_choice#l_b4", "dlg.m29_choice#l_b4b"]), showIf=br("dlg.m29_choice#c1", 3)),
   shot("s5", "medium", 50, "static", "Bernard, from his chair", "", ["l_end"], 3, dlg=["dlg.m29_choice#l_end"])]},
 {"id": "cut.m30_lobby_chair", "mission": "mission.closing", "before": "o6", "time": "14:00", "date": "1974-08-30", "skippable": True,
  "logline": "The owner finally comes inside. Nick sits in the chair beside Odessa's and decides what the Corwin is for.",
  "shots": [
   shot("s1", "wide", 24, "slow push in", "The Corwin lobby at midday: residents on the stairs, the radio on the desk, two armchairs by the window", "Nick in a good suit, crossing the lobby to the empty chair", ["Residents watching from the stairs: the jury"], 6, audio=["the radio, low", "a fan", "street noise"], light="hot white daylight from the street"),
   shot("s2", "two-shot", 40, "static", "Nick and Odessa side by side, facing the street, not each other", "", ["l1–l2"], 7, dlg=["dlg.m30_odessa#l1", "dlg.m30_odessa#l2", "dlg.m30_odessa#l2w", "dlg.m30_odessa#l2l"]),
   shot("s3", "close", 85, "static", "Nick", "", ["l3"], 5, dlg=["dlg.m30_odessa#l3"]),
   shot("s4", "close", 85, "static", "Odessa turns her head toward him for the first time", "", ["l4"], 3, dlg=["dlg.m30_odessa#l4"]),
   shot("s5", "medium", 50, "static", "Nick's hands on his knees", "", ["c1 (untimed)"], 0, dlg=["dlg.m30_odessa#c1"]),
   dict(shot("s6a", "two-shot", 40, "static", "Nick stands; Odessa doesn't", "", ["Branch: sell"], 8, dlg=["dlg.m30_odessa#l_sell", "dlg.m30_odessa#l_sell2"]), showIf=br("dlg.m30_odessa#c1", 0)),
   dict(shot("s6b", "two-shot", 40, "static", "Nick loosens his tie and stays seated", "", ["Branch: keep"], 8, dlg=["dlg.m30_odessa#l_keep", "dlg.m30_odessa#l_keep2"]), showIf=br("dlg.m30_odessa#c1", 1)),
   dict(shot("s6c", "two-shot", 40, "static", "Odessa puts her hand on his arm", "", ["Branch: give"], 8, dlg=["dlg.m30_odessa#l_give", "dlg.m30_odessa#l_give2"]), showIf=br("dlg.m30_odessa#c1", 2)),
   shot("s7", "wide", 28, "slow crane up toward the stairs", "The lobby from above: the two chairs, the residents", "", ["l_end (inner)"], 4, dlg=["dlg.m30_odessa#l_end"])]},
]

CUTS += [
 {"id": "cut.m02_crullers", "mission": "mission.night_desk", "before": "o2", "time": "21:40", "date": "1974-06-22", "skippable": True,
  "logline": "New management arrives at the Corwin with a box of crullers and a smile that doesn't reach the residents.",
  "shots": [
   shot("s1", "wide", 28, "static", "The Corwin lobby from behind the desk glass: ceiling fan, the dead elevator, residents in chairs", "The street door swings; Prentiss backs in, holding the door with his hip and a bakery box", ["The bell over the door"], 4, audio=["door bell", "fan", "a radio ballgame"], light="yellow lamps, the street's red neon through the door glass"),
   shot("s2", "medium", 40, "slow push in", "Prentiss centre, box held up like a trophy", "", ["l1"], 4, dlg=["dlg.m02_prentiss#l1"]),
   shot("s3", "close", 85, "static", "Teddy behind the glass, not getting up", "", ["l2"], 2, dlg=["dlg.m02_prentiss#l2"]),
   shot("s4", "medium", 50, "static", "Prentiss leaning on the desk ledge, too close to the glass", "He sets the box on the ledge", ["l3-l4"], 8, dlg=["dlg.m02_prentiss#l3", "dlg.m02_prentiss#l4"]),
   shot("s5", "medium close", 50, "static", "Odessa in her chair by the window, hat on, not turning her head", "", ["l5"], 3, dlg=["dlg.m02_prentiss#l5"]),
   shot("s6", "two-shot", 35, "handheld", "Prentiss turning to Odessa; Teddy soft behind the glass", "Prentiss holds out a business card to Odessa; she doesn't take it", ["l6"], 4, dlg=["dlg.m02_prentiss#l6"]),
   shot("s7", "insert", 100, "static", "The card on the desk ledge beside the crullers", "", ["c1 (untimed)"], 0, dlg=["dlg.m02_prentiss#c1"]),
   dict(shot("s8a", "close", 85, "static", "Teddy pockets the card", "", ["Branch: take"], 3, dlg=["dlg.m02_prentiss#l_take"]), showIf=br("dlg.m02_prentiss#c1", 0)),
   dict(shot("s8b", "close", 85, "static", "Teddy slides the card back under the glass", "", ["Branch: tell"], 3, dlg=["dlg.m02_prentiss#l_tell"]), showIf=br("dlg.m02_prentiss#c1", 1)),
   shot("s9", "wide", 28, "static, long hold", "Prentiss leaving; the box of crullers untouched on the ledge", "Nobody moves until the door closes", ["l_end", "Breath shot: the fan, the crullers, Odessa's hands folded"], 5, dlg=["dlg.m02_prentiss#l_end"], film=["hold 1.2 s on the box after the door"])]},
 {"id": "cut.m02_shipmate", "mission": "mission.night_desk", "before": "o4", "time": "22:30", "date": "1974-06-22", "skippable": True,
  "logline": "Room 1112: an old sailor in an undershirt, a jammed window and a radio, asking who bought the boat.",
  "shots": [
   shot("s1", "wide", 24, "static", "Room 1112 from the doorway: bed, a seaman's chest, postcards pinned to the wall, the jammed window, no armchair", "Hollis on the edge of his bed, radio on his knee. His armchair is out in the corridor by his door, for the breeze", ["The heat is visible: a damp shirt on the bed rail, the curtain dead still"], 4, audio=["radio ballgame, low", "a fly"], light="one lamp; street glow through the stuck window"),
   shot("s2", "medium", 40, "static", "Hollis waving Teddy in", "", ["l1"], 3, dlg=["dlg.m02_hollis#l1"]),
   shot("s3", "two-shot", 35, "static", "Teddy at the window, trying the sash; Hollis watching", "The sash doesn't move", ["l2-l3"], 6, dlg=["dlg.m02_hollis#l2", "dlg.m02_hollis#l3"]),
   shot("s4", "insert", 100, "static", "The postcards on the wall: ports, years; Hollis gets up and stands by them", "", ["Foreshadow: Hollis's Postcards side arc"], 2.5),
   shot("s5", "close", 85, "slow push", "Hollis, the joke gone out of his face", "", ["l4"], 3, dlg=["dlg.m02_hollis#l4"]),
   shot("s6", "close", 85, "static", "Teddy", "", ["l5"], 3, dlg=["dlg.m02_hollis#l5"]),
   shot("s7", "medium close", 50, "static", "Hollis, chin up", "", ["l6"], 4, dlg=["dlg.m02_hollis#l6"]),
   shot("s8", "two-shot", 35, "static, long hold", "Both men, the radio between them; through the open door, two men lift the armchair in the corridor", "Teddy at the door, opening it to go; Hollis by the radio", ["l7", "Breath shot: Hollis turns the radio up a notch, looks past Teddy into the corridor", "l8"], 9, dlg=["dlg.m02_hollis#l7", "dlg.m02_hollis#l8"], film=["hold 1.0 s after l7"])]},
 {"id": "cut.m03_the_rules", "mission": "mission.hack", "before": "o1", "time": "19:05", "date": "1974-06-24", "skippable": True,
  "logline": "The Penn Station hack line. Delroy hands Teddy the keys and the whole city's traffic in five sentences.",
  "shots": [
   shot("s1", "wide", 28, "slow track along the cab line", "Seventh Ave cab line at Penn: a row of yellow cabs, drivers smoking, the Garden's drum behind", "Delroy leaning on his cab, arms folded", ["Rush-hour din"], 5, audio=["horns", "a dispatcher's whistle", "a train announcement through the doors"], light="low sun down 33rd St"),
   shot("s2", "medium", 50, "static", "Delroy, grin", "", ["l1"], 4, dlg=["dlg.m03_delroy#l1"]),
   shot("s3", "close", 85, "static", "Teddy", "", ["l2"], 3, dlg=["dlg.m03_delroy#l2"]),
   shot("s4", "two-shot", 40, "static", "Delroy dangling the keys between them", "He doesn't let go of the keys yet", ["l3"], 4, dlg=["dlg.m03_delroy#l3"]),
   shot("s5", "medium", 40, "pan with his hand", "Delroy pointing up and down the avenues as he names them", "Each rule gets a finger: up, down, 'does what it wants'", ["l4-l5: the one-way rules, the game's teaching beat"], 10, dlg=["dlg.m03_delroy#l4", "dlg.m03_delroy#l5"]),
   shot("s6", "close", 85, "static", "Delroy, serious for one line", "", ["l6"], 4, dlg=["dlg.m03_delroy#l6"]),
   shot("s7", "insert", 100, "static", "The keys dropping into Teddy's palm", "", ["Cut on the drop"], 1.5),
   shot("s8", "wide", 28, "static", "Delroy walking off toward Eighth; Teddy getting into the cab", "", ["l7", "l8", "Gameplay blend: the driver's seat"], 8.9, dlg=["dlg.m03_delroy#l7", "dlg.m03_delroy#l8"])]},
]
# ---- Key-scene pass (oversight 2 Dec 2026): Act 2 opener, Act 2 closer, and the finale's middle mission. ----
CUTS += [
 {"id": "cut.m10_five_am", "mission": "mission.five_am", "before": "o2", "time": "04:50", "date": "1974-07-08", "skippable": True,
  "logline": "Act 2 opens at dawn in the Flower District. Teddy's first collection alone, from a woman whose father paid nobody in 1931.",
  "shots": [
   shot("s1", "wide", 28, "slow zoom out (1.4x) from the hose to the street", "W 28th St at 4:50: palms and ferns walling the sidewalk, a hose running into the gutter, Moretti's truck on two flat tyres", "Teddy walks in from Sixth Ave, the only man not carrying plants", ["Opens on a cut (new day): lower card MONDAY, JULY 8, 1974 · W 28TH ST · 4:50 A.M.", "Breath shot: water in the gutter, first light on the cornices"], 6,
        audio=["the hose", "a truck idling", "pigeons", "a radio in a shop door, low"], light="blue pre-dawn; one bare bulb in a shop doorway", film=["grain", "cool grade; the first warm light reaches only the rooftops"]),
   shot("s2", "medium", 40, "static", "Moretti hosing down palms, sleeves rolled, not looking up", "", ["l1"], 4, dlg=["dlg.m10_moretti#l1"]),
   shot("s3", "over-the-shoulder", 55, "static", "Over Moretti's shoulder: Teddy stops at the edge of the wet sidewalk", "He doesn't step onto the wet", ["l2"], 3, dlg=["dlg.m10_moretti#l2"]),
   shot("s4", "medium", 45, "slow push", "Moretti kinks the hose to stop it and faces him", "", ["l3"], 3, dlg=["dlg.m10_moretti#l3"]),
   shot("s5", "insert", 100, "static", "The slashed tyre: the rubber split clean, water pooling under the rim", "", ["l4 (her voice over the insert)"], 4, dlg=["dlg.m10_moretti#l4"]),
   shot("s6", "choice hold", 85, "static", "Teddy frame-right, the palms behind him; room frame-left for the choice list", "", ["c1 (untimed)"], 0, dlg=["dlg.m10_moretti#c1"]),
   dict(shot("s7a", "two-shot", 40, "static", "Teddy holds out his hand; Moretti slaps the bills into it", "She turns the hose back on, at his shoes", ["Branch: press"], 6, dlg=["dlg.m10_moretti#l_press", "dlg.m10_moretti#l_press2"]), showIf=br("dlg.m10_moretti#c1", 0)),
   dict(shot("s7b", "two-shot", 40, "static", "Moretti pushes a potted palm into Teddy's arms", "He holds it like a parcel he didn't sign for", ["Branch: slide"], 6, dlg=["dlg.m10_moretti#l_slide", "dlg.m10_moretti#l_slide2"]), showIf=br("dlg.m10_moretti#c1", 1)),
   shot("s8", "close", 85, "static", "Moretti, low, eyes up the street toward Ninth Ave", "", ["l_end: seeds the Carriers and Villalba", "Out: toGameplay behind Teddy, facing west"], 4, dlg=["dlg.m10_moretti#l_end", "dlg.m10_moretti#l_end2"], film=["hold 1.0 s after the line"])]},
 {"id": "cut.m21_page_nine", "mission": "mission.carbon_copy", "before": "o10", "time": "00:10", "date": "1974-08-07", "skippable": True,
  "logline": "Act 2 closes in the Corwin lobby at midnight. A retired court stenographer reads Lisle's ledger with a magnifying glass, and the first page is Teddy's.",
  "shots": [
   shot("s1", "wide", 28, "static", "The Corwin lobby at midnight: one lamp, Hollis's radio on the desk, the ledger open on the front-desk counter", "Bernard standing over it with a magnifier; Odessa on the lobby sofa, pulled round to face the desk; Teddy at the end of the counter, still in his jacket", ["Variant: if Teddy copied it, the table holds Marjorie's carbons and his photostats; if he stole it, the ledger itself", "Breath shot: the fan turning; the magnifier's circle of light moving on the page"], 6,
        audio=["the radio: a dance band, very low", "the fan", "a page turning"], light="one lamp, a warm pool; the rest of the lobby dark", film=["grain", "warm, low key"]),
   shot("s2", "insert", 115, "static", "The magnifier moving over typed legal lines; nothing legible but the words he reads", "", ["l1"], 5, dlg=["dlg.m21_bernard#l1"]),
   shot("s3", "medium", 45, "static", "Bernard lowers the glass and takes off his reading spectacles", "", ["l2"], 4, dlg=["dlg.m21_bernard#l2"]),
   shot("s4", "close", 85, "static", "Odessa, upright, hands folded on her bag", "", ["l3"], 4, dlg=["dlg.m21_bernard#l3"]),
   shot("s5", "close", 85, "slow push", "Teddy, looking at the ledger on the counter, not at them", "", ["l4"], 4, dlg=["dlg.m21_bernard#l4"]),
   shot("s6", "insert", 100, "static", "Page one: a hand-ruled column of dates beginning OCT 1971, the initials C.M. in the margin", "Bernard's magnifier lies on it, face down", ["Closing image of Act 2: hold 1.2 s, then fade to black. Act 3's title card plays at the top of cut.m22_the_address"], 4, film=["fade to black on the initials"])]},
 {"id": "cut.m31_the_vote", "mission": "mission.lease", "before": "o3", "time": "16:30", "date": "1974-08-31", "skippable": True,
  "logline": "An empty shop on W 37th St, twenty women and a key on a string. Delphine asks for the vote, and doesn't decide for them.",
  "shots": [
   shot("s1", "wide", 28, "static", "The closed beauty shop: two salon chairs and a dryer hood under dust sheets, a shampoo sink, FOR LEASE soaped on the window; the club's women on folding chairs and standing along the walls", "Delphine at the front by the sink, a fresh cut on her cheekbone from Lonnie's last try", ["Breath shot: afternoon light through the soaped letters, falling backwards across the floor"], 6,
        audio=["street noise through the glass", "folding chairs creaking", "someone shushing someone"], light="late-afternoon sun through soaped glass; dust in the air", film=["grain", "warm"], dlg=["dlg.m31_lease#l0"]),
   shot("s2", "insert", 100, "static", "The key on its string in Delphine's palm", "", ["No line: the key is the question"], 2.5),
   shot("s3", "medium", 45, "slow push", "Delphine faces the room, holds up the key, then the club ledger", "She asks for the vote without a word", ["Claudette in the front row, Tina beside her if she stayed; Mi-sook Baek at the back with her own ledger"], 4),
   shot("s4", "choice hold", 85, "static", "Delphine frame-right, counting hands the camera doesn't show; room frame-left for the choice list", "", ["c1 (untimed): the choice is how the count comes out; locked options greyed with reasons"], 0, dlg=["dlg.m31_lease#c1"]),
   dict(shot("s5a", "medium", 45, "static", "Hands up across the room; Delphine pulls the dust sheet off one chair", "", ["Branch: the shop"], 9, dlg=["dlg.m31_lease#l_shop", "dlg.m31_lease#l_shop2"]), showIf=br("dlg.m31_lease#c1", 0)),
   dict(shot("s5b", "medium", 45, "static", "Most hands stay down; Delphine closes her fist on the key and puts it in her pocket", "", ["Branch: the club carries on"], 5, dlg=["dlg.m31_lease#l_club"]), showIf=br("dlg.m31_lease#c1", 1)),
   dict(shot("s5c", "two-shot", 40, "static", "Mi-sook walks up from the back; the two set their ledgers side by side on the sink", "", ["Branch: merge with the kye"], 6, dlg=["dlg.m31_lease#l_kye"]), showIf=br("dlg.m31_lease#c1", 2)),
   shot("s6", "wide", 28, "slow zoom out (1.4x)", "The room breaking into talk; Delphine alone at the front for one beat", "", ["l_end (inner)", "Out: toGameplay behind Delphine, facing the door"], 5, dlg=["dlg.m31_lease#l_end"], film=["hold 1.0 s after the line"])]},
]
# The midnight screening (UI request, 3 Dec 2026): reward cutscene for The Projectionist's Reels and Mrs. Cho's Late Husband.
# Shots marked screen=True are the film within the film: 'Pier Seventeen' (Harrowgate Pictures, 1949, invented), shot on these
# streets. UI renders them black and white, 1.37:1, with gate weave and flicker, on the auditorium screen texture.
# Mrs. Cho's shots and Lou's solo ones follow their lines' own `if` (flag.harold_on_screen): a shot left with no lines is cut.
SCREEN = ["black and white", "1.37:1 inside the 2.39 frame", "gate weave", "flicker", "scratches", "period mono with hiss"]
CUTS += [
 {"id": "cut.side_screening", "mission": "mission.side_projectionist", "alsoFor": ["mission.side_the_lost_husband"],
  "trigger": "last step of both side pieces: with Mrs. Cho once flag.harold_on_screen is set, else Lou and the lead alone",
  "at": "interior.velvet_moon_auditorium", "time": "00:00", "skippable": True,
  "logline": "Midnight at the Velvet Moon. An empty grindhouse, a recovered reel, and a widow who knows the waiter's lines by heart.",
  "shots": [
   shot("s1", "wide", 24, "slow push from the back row", "The Velvet Moon auditorium at midnight: about 450 worn seats in three raked banks, house lights at half, dust in the projector beam",
        "Mrs. Cho sits center bank, row F, one seat in from the aisle, leaving the aisle seat empty. The lead sits on her other side. Lou's face at the booth port, high at the back",
        ["l1 from the booth, voice from above and behind"], 6, dlg=["dlg.side_screening#l1"], audio=["projector fan", "the building settling", "a subway train under the floor"],
        light="half house lights, warm; the beam cuts the dark"),
   shot("s2", "medium", 50, "static", "Mrs. Cho in profile, her hat in her lap, one gloved hand resting on the empty aisle seat's armrest", "", ["l2"], 5,
        dlg=["dlg.side_screening#l2"]),
   shot("s2b", "medium", 40, "static", "The lead alone, center bank; Lou comes down the aisle with two coffees in paper cups and sits a row behind",
        "He hands one cup forward over the seat back", ["l_solo0; Lou sits"], 5, dlg=["dlg.side_screening#l_solo0"]),
   shot("s3", "insert", 85, "static", "The booth: Lou's hands thread the splice through the gate; the carbon arc strikes", "", ["l3; house lights go down on 'Lights'"], 5,
        dlg=["dlg.side_screening#l3"], audio=["arc strike", "projector clatter up to speed"]),
   dict(shot("s4", "screen", 28, "the film's own slow aerial", "[FILM] Main title over the Hudson piers in 1949: freighters, tugboat smoke, the West Side Highway on its steel legs",
        "Card 1: HARROWGATE PICTURES presents / Card 2: PIER SEVENTEEN / Card 3: Filmed on the streets of New York", ["Brassy main-title score (invented)"], 7,
        film=SCREEN), screen=True, cards=["HARROWGATE PICTURES presents", "PIER SEVENTEEN", "Filmed on the streets of New York"]),
   dict(shot("s5", "screen", 35, "the film's tracking shot", "[FILM] W 42nd St at dusk, 1949: hats everywhere, first-run marquees, the Velvet Moon itself all lit up with PIER SEVENTEEN on its marquee",
        "Lt. Mulvaney walks against the crowd, coat collar up", ["The house we're sitting in, on screen, young"], 6, film=SCREEN), screen=True),
   dict(shot("s6", "screen", 40, "the film's static two-shot", "[FILM] A Ninth Avenue diner counter. Mulvaney shows a photograph; behind the counter, a waiter in a white jacket with a pencil behind his ear: Harold Cho",
        "Harold glances at the photo, then right into the lens for half a second, as if he can't help it", ["l4–l7: Harold's two lines"], 9,
        dlg=["dlg.side_screening#l4", "dlg.side_screening#l5", "dlg.side_screening#l6", "dlg.side_screening#l7"], film=SCREEN), screen=True),
   shot("s7", "close", 85, "static", "Mrs. Cho in the screen's flicker, lips moving with Harold's line", "", ["l8 over l7, a whisper a beat behind him"], 3,
        dlg=["dlg.side_screening#l8"], light="only the screen's flicker on her face"),
   dict(shot("s8", "screen", 28, "the film's crane up", "[FILM] A fog-bound pier at night: Mulvaney alone at the end of the pier, a ship's horn, the city behind him",
        "Card: THE END", ["Score swells, then the runout flutter"], 6, film=SCREEN + ["end-of-reel flare"]), screen=True, cards=["THE END"]),
   shot("s9", "two-shot", 35, "static", "House lights up slowly. Mrs. Cho and the lead; the aisle seat still empty", "She folds her gloves, doesn't get up yet",
        ["l9; then Lou from the port, l10; l11 without turning round"], 10,
        dlg=["dlg.side_screening#l9", "dlg.side_screening#l10", "dlg.side_screening#l11"], audio=["projector winding down", "the runout ticking"]),
   shot("s9b", "two-shot", 40, "static", "House lights up. Lou and the lead, coffees gone cold", "Lou nods at the dark screen",
        ["l_solo1–l_solo2: plants Mrs. Cho's story if the player hasn't met her"], 9,
        dlg=["dlg.side_screening#l_solo1", "dlg.side_screening#l_solo2"]),
   shot("s10", "wide", 24, "static", "The empty house from the screen's side, the beam off; one seat on the aisle, empty", "", ["Hold; cut to black"], 4,
        film=["slow fade out"])]},
]


import glob as _g
_DL = {}
for _f in _g.glob(str(OUT.parent / "dialogue" / "*.json")):
    _d = json.loads(open(_f).read()); _DL[_d["id"]] = {l["id"]: l for l in _d["lines"]}


def fix_shot(s):
    """UI chat format: free text goes to notes; choice holds wait for the choice; durations meet reading pace."""
    notes = []
    for k in ("audio", "lighting", "film"):
        if k in s:
            v = s.pop(k); notes.append(f"{k}: " + ("; ".join(v) if isinstance(v, list) else v))
    if notes: s["notes"] = " | ".join(notes)
    ch = [r for r in s.get("dialogue", []) if "#c" in r]
    if s.get("durationSec") == 0 and ch:
        s["type"] = "choice hold"; s["waitFor"] = "choice"; s["choices"] = ch[0]; s.pop("durationSec", None); return
    groups = {}
    for r in s.get("dialogue", []):
        sid, _, lid = r.partition("#"); l = _DL.get(sid, {}).get(lid)
        if l and "text" in l:
            key = re.sub(r"[a-z]$", "", lid) if re.search(r"\d[a-z]$", lid) else lid  # ending variants: count once
            groups[key] = max(groups.get(key, 0), max(1.6, 0.32 * len(l["text"].split())))
    s["durationSec"] = round(max(s.get("durationSec", 0), sum(groups.values()) + 0.4), 1)


import re
for c in CUTS:
    for sh in c["shots"]: fix_shot(sh)
for c in CUTS:
    (OUT / f"{c['id'].split('.', 1)[1]}.json").write_text(json.dumps(c, ensure_ascii=False, indent=2) + "\n")
print(len(CUTS), "cutscenes")

import shooting  # noqa: E402  (shooting-script layer; re-applied after every build)
shooting.apply()
