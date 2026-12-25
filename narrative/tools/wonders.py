#!/usr/bin/env python3
"""Forty small wonders on ordinary corners (approved by oversight, 24 Dec 2026). Writes content/wonders.json and narrative/WONDERS.md.
--check: files up to date, every row complete, jobs only for known teams, lines 90 characters or fewer.
Row: no | id | where | hours | weather | dates | who | see | hear | every N game days | basis | jobs (team: task; ...)   Jobs use ';' between teams."""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
TEAMS = {"sim", "audio", "streets", "exteriors", "movement", "weather", "crowd", "interiors", "vehicles"}
RULES = ["No marker, reward, lesson card, subtitle hint, map entry or statistic. Nothing in the interface ever admits they exist.",
         "Nobody in one turns to the player, waits for the player or repeats it on request.",
         "At most one within sight; at least 20 minutes of play between two. Several in a row make none of them a wonder.",
         "Everyone is clearly an adult, 25 or over. No real person, song, team or broadcast.",
         "If the player walks into one, it goes on around them or ends as it would in life: people step aside, look once, carry on.",
         "It gives way to a mission, a chase, gunfire or a crowd running: then it does not start, and one under way breaks up.",
         "Hours are the game's, which run thirty times as fast: 20 minutes on the clock are 40 seconds of play. They say when one may START; it then plays to its end at a natural speed, usually 15 to 60 seconds.",
         "If a part can't be built well, leave the wonder out. Small and good beats large."]
FIRST = [2, 9, 10, 16, 20, 21, 26, 29, 32, 36, 40]
SOUND_FIRST = [10, 16, 26, 32, 36]
LINES = {"pay_phone": ["Hello? … No. … No, he's not here. … No. He just left."],
         "feathers": ["Three hundred and ten, and the tub's in the kitchen.", "Is it a nice tub?", "It's a nice kitchen."]}
LATE = {"sax_window": "From 1974-08-28 the eight bars are right. Once. After that evening the window is dark.",
        "tomatoes": "From 1974-08-20 the tomatoes are red; the man below has one in his hat.",
        "dress_form": "On 1974-09-01 the dress is finished: it hangs in the lit window, and nobody dances."}
ROWS = """
1 | cracked_pot | W 28th St, 6th-7th Aves | 05:00-06:00 | dry | - | florist, 50s | A florist sets a cracked pot, still in bloom, on the hotel step next door. By six it is gone. | clay on stone, once | 6 | invented | sim: place the pot at 05:00, remove it at 06:00; streets: the pot
2 | steam_warm | 7th Ave & W 32nd St | 04:20-05:10 | after rain | - | street cleaner, 40s | One striped steam chimney. A street cleaner stands in the warm of it, broom under an arm, and leaves dry. | low steam roar, a drip | 5 | custom | sim: one person stands 90 s, then works on; weather: thicker plume in cool wet air; audio: steam up close
3 | last_chair | 8th Ave & W 34th St | 05:20-05:40 | any | - | counterman, 50s; regular, 60s | Behind the glass chairs come down off tables one by one. The last is set for a man already waiting outside. | chair legs, eleven of them | 5 | invented | interiors: the room behind the glass; sim: both people; audio: muffled chairs
4 | eagle_pat | 7th Ave & W 33rd St | 05:50-06:20 | any | - | redcap, 50s | A redcap pats a stone eagle on the way in to work and doesn't look at it. | - | 3 | documented | exteriors: the two eagles; movement: a pat in stride; sim: the same man every time
5 | paper_bundle | W 34th St & Broadway | 04:50-05:10 | any | - | news dealer, 60s; truck helper, 30s | A bundle drops off a moving truck. The dealer cuts the string with a hook on a ring, one pull. | bundle on pavement, string snap | 3 | custom | sim: truck and dealer; streets: tied bundle; audio: both sounds
6 | rack_dance | W 37th St, 7th-8th Aves | 07:10-08:30 | dry | - | two pushers, 30s and 40s | Two dress racks meet head-on. Both go left, both go right, and they turn round each other like a waltz. | casters, hangers | 4 | invented | sim: a scripted pass; movement: pushing with a side step
7 | bakery_song | 9th Ave & W 38th St | 03:40-04:40 | any | - | baker, 40s | An open cellar hatch: light, flour, heat. The baker sings, badly, on the only cool step. | singing, wordless, flat on the high note | 4 | invented | streets: lit hatch; audio: the voice; sim: one seated man
8 | frayed_cuff | W 31st St, Broadway-6th Ave | 07:25-07:45 | dry | - | hotel resident, 60s | A man in a perfect old suit turns up one frayed cuff on the step, and walks off like an ambassador. | good shoes | 5 | invented | sim: one person; movement: the cuff
9 | falling_silk | W 38th St, 7th-8th Aves | 09:50-10:40 | dry, light wind | - | two shippers, 40s | A bolt comes down on a rope from a fourth-floor window and opens on the way: ten yards of green over the traffic. | rope on a sill, cloth in wind, one whistle | 8 | invented | exteriors: the open window and rope; streets: the cloth, one strip, well done; sim: two men, cars that slow; audio: cloth
10 | grinder | W 38th St & 8th Ave | 10:50-11:30 | dry | - | grinder, 60s; three cutters, 40s-50s | A knife grinder's truck. Cutters come down with shears wrapped in cloth and stand about like men at a barber's. | one hand bell, far off first; then the wheel | 7 | documented, not for 1974 | audio: bell and wheel; vehicles: a small old panel truck with a wheel at the back; sim: a queue of three
11 | button_scale | W 38th St & 6th Ave | 09:30-17:00 | any | - | - | Heard before the shop is seen. | buttons poured from a drawer into a tin scale: a long bright rattle | 2 | invented | audio: one emitter at a trimmings shop door
12 | windup_birds | Broadway & W 27th St | 10:40-11:20 | dry | - | importer, 50s | Twenty wind-up birds on the sidewalk. They all walk off in different directions, and so does he. | twenty small clockworks, not together | 7 | invented | streets: the birds; sim: one man picking up; audio: clockwork
13 | sewing_hum | W 35th St, 7th-8th Aves | 08:00-17:00 | any | - | - | Stand still and the sidewalk hums. At noon it stops all at once. | sewing machines through a cellar grate; silence at 12:00, back at 12:45 | 1 | invented | audio: one emitter with a noon stop
14 | mail_chute | 5th Ave & W 36th St | 11:50-12:20 | any | - | - | In the lobby a letter drops past behind glass, from very high up. | paper in brass | 3 | custom | interiors: chute and letter in Lisle's building; audio: the flutter
15 | ice_bucket | W 40th St, 7th-8th Aves | 12:20-13:00 | dry, hot | - | three office workers, 25-40 | Lunch on a loading dock, shoes off, six feet in one bucket of ice, one pickle going round. | ice, laughing | 5 | invented | sim: three seated; streets: bucket; movement: seated, feet in
16 | bronze_smiths | W 34th St & Broadway | on the hour, 08:00-22:00 | any | - | passerby, 60s | The two bronze smiths swing at the bell. Nobody looks but one man, who checks his watch and is pleased. | one deep bell, the hour's count | 1 | documented, not confirmed for 1974 | exteriors: the figures' swing; audio: the bell; sim: one man at noon or six only
17 | window_socks | 5th Ave & W 38th St | 12:40-13:40 | any | - | window dresser, 30s; three passersby | A dresser in socks inside the glass steps back to look. Outside they point: left, left, too far. | knocking on glass | 6 | custom | exteriors: a lit window with floor space; sim: four people; movement: pointing
18 | white_fox | W 30th St, 7th-8th Aves | 13:40-14:30 | dry, hot | - | furrier, 50s; passerby, 30s | A furrier shakes out one white fox in the doorway. A passerby holds out an arm; it lies there a second. | - | 7 | invented | sim: two people; movement: the handing over; streets: the fox
19 | four_eggs | 7th Ave & W 29th St | 14:50-15:20 | any | - | grillman, 40s | An empty counter. The grillman cracks two eggs in each hand, for nobody, and looks at them. | four cracks | 5 | invented | interiors: the counter seen from the street; movement: two hands
20 | pay_phone | any corner with a pay phone | 15:00-23:00 | any | - | passerby, 30s-60s | A pay phone rings. A stranger answers, listens, looks up the block, says a word, hangs up and goes. | the ring, eight times; the line | 4 | invented | sim: one passerby, only if the player isn't at the phone; audio: ring and line, two or three voices
21 | hydrant_cook | W 36th St, 8th-9th Aves | 16:00-18:30 | dry, hot | - | cook in whites, 40s; two neighbors | An open hydrant. The cook walks through it slowly, apron and all, and goes back to work. | water on asphalt, one shout | 5 | custom | streets: hydrant and wet street; weather: water; sim: three people; audio: water; movement: a slow walk, face up (spray_face_up, then wipe_face once)
22 | awning_laugh | any awning | first 5 min of a storm | storm | - | up to eight, mixed | Strangers under an awning, silent; then one laughs, and it goes down the line. | rain on canvas; one laugh, then the rest | 3 | invented | sim: people shelter; audio: the laugh passing left to right
23 | dry_cat | W 24th St, 7th-8th Aves | 09:00-21:00 | rain just over | - | - | A car leaves a dry rectangle on a wet street. A cat comes and sits down in it. | - | 5 | invented | weather: the dry patch; streets: the cat, only if it can be good; sim: the car leaves
24 | tomatoes | W 36th St & 9th Ave | 17:30-18:30 | dry | - | neighbor, 50s; man below, 60s | Tomatoes in coffee cans on a fire escape. The water runs through; the man below holds out his cup, then his hat. | drips on iron | 4 | invented | exteriors: cans, two landings; sim: two people; audio: drips
25 | dominoes | 9th Ave & W 39th St | 15:30-19:30 | dry | - | four players, six advisers, 30s-70s | Dominoes on a crate. Four play, six know better. | the slap of a tile, heard across the avenue | 2 | custom | audio: the slap; streets: crate and tiles; sim: ten people; movement: the slap
26 | dying_fans | the brownout blocks | at the moment power fails | any | - | - | Shop fans wind down one after another along the street. | each fan on its own falling note, then the street without them | 1 | invented | audio: a chain of eight emitters set off by set_power
27 | ice_forehead | W 37th St & 9th Ave | 13:00-16:00 | hot | - | driver, 40s | A driver leans his forehead on a block of ice for as long as it takes a light to change. | - | 5 | invented | sim: one man; streets: ice block; movement: the lean
28 | fountain_dog | Madison Square, the fountain | 17:40-18:20 | hot | - | dog; its owner, 40s | The dog is in the fountain. The owner, in office shoes, is thinking about it. | one splash, a name called without hope | 5 | invented | sim: owner; streets: the dog, only if it can be good; audio: splash
29 | gold_street | 34th Street from Park Avenue to west of Seventh, in the roadway, looking west | 20:15-20:22 | clear | 1974-07-11..1974-07-14 | passersby | The sun goes down exactly at the end of the street and the block turns gold. A cab stops at a green light. | the avenue goes a little quiet | 1 | computed for 1974 | weather: a clear west on these evenings; exteriors: nothing standing in the gap; sim: a few people stop, one cab waits; audio: 3 dB off the traffic
30 | kitchen_lights | W 26th St, 8th-9th Aves | 18:50-20:00 | any | - | - | Kitchen windows light up one at a time; in each a different hand reaches for the same kind of string. | - | 2 | invented | exteriors: windows lit in turn, a hand in the nearest two
31 | pigeon_pole | 9th Ave & W 29th St | 18:15-19:00 | dry | - | flyer, 60s; four neighbors | Pigeons turn together over a man with a long pole. In one doorway every head tips the same way. | wings, a whistle | 3 | documented, not for this avenue | exteriors: roof and pole; streets: the flock; sim: the doorway; audio: wings
32 | sax_window | Broadway & W 28th St | 20:00-20:40 | dry | - | - | A lit third-floor window. | a sax: eight bars, invented, wrong in the same place every time | 2 | invented | audio: the eight bars, wrong and right; exteriors: one lit window
33 | one_earpiece | W 31st St, Broadway-6th Ave | 20:20-21:40 | dry | - | two residents, 70s | Two old men, one pocket radio, one earpiece, heads together. One groans a moment before the other. | nothing but the groans | 3 | invented | sim: two seated; movement: heads together; audio: two groans
34 | feathers | W 43rd St & 8th Ave | 19:35-19:50 | dry | - | six dancers, 25-45 | Six in full feathers at a stage door, coats over them, arguing about rent. | the lines, a bell, the door | 6 | invented | sim: six people; audio: three voices; streets: none
35 | last_bulb | W 42nd St, 7th-8th Aves | 20:15-20:45 | any | - | usher, 40s | A marquee lights row by row. One bulb stays dark; the usher taps the frame with a broom, and it lights. | relays; one tap | 4 | invented | exteriors: rows and one bulb; sim: the usher; audio: relays
36 | tower_quarters | Madison Square, a bench | every quarter hour, 21:00-02:00 | clear | - | bench regular, 60s | The insurance tower plays its few notes over an empty park, and the lantern on top flashes the time. A man counts along on his knee. | four bells, a few notes; the hour after | 1 | documented, not confirmed for 1974 | audio: four bells, notes of our own; exteriors: the lantern: from the quarter on, one flash a second (1 to 4), on the hour a pause of 1.5 s and the hour, one every 1.3 s; sim: one seated man; movement: a tap on the knee for each stroke of the hour (count_bell)
37 | one_page | 5th Ave & W 41st St | 22:50-23:20 | dry | - | office cleaner, 50s | On the library steps, shoes beside her, a cleaner reads one page of a thick book, marks it, and goes for the bus. | a page | 3 | invented | sim: one seated person, then she leaves; movement: marking the page
38 | thermos | 7th Ave & W 32nd St | 01:00-02:30 | any | - | two cabbies, 40s and 60s | Two cabs nose to tail, driver to driver, sharing a thermos across the open windows. | cups, low talk without words | 3 | invented | sim: two cabs parked opposite ways; movement: passing a cup
39 | platform_dance | 34th St station, 6th Ave, platform | 23:40-00:40 | any | - | two strangers, 30s-50s | Two people who have just met dance to somebody else's radio until the train comes. They take different trains. | a small radio, music of our own; the train over it | 9 | invented | movement: a plain, slightly shy social dance; sim: two people, two trains; audio: radio and train
40 | dress_form | W 39th St, 7th-8th Aves | 01:40-02:40 | any | - | tailor, 60s | One loft window lit. A tailor dances with a dress form, stops, takes in the waist, and dances on. | very faint radio, a foot on a board | 4 | invented | movement: a slow turn with a form on a caster stand that rolls (one hand at its waist, one at its shoulder, never lifted), the stop, the pin (form_waltz, form_pin); exteriors: one lit loft, second floor, seen from across; audio: faint
"""


def build():
    out, errs = [], []
    for r in ROWS.strip().splitlines():
        f = [x.strip() for x in r.split(" | ")]
        if len(f) != 12:
            errs.append(f"{r[:40]}: {len(f)} fields"); continue
        n, i, where, hours, wx, dates, who, see, hear, every, basis, jobs = f
        J = dict(x.strip().split(": ", 1) for x in jobs.split(";"))
        J = {k: v for k, v in J.items() if v != "none"}
        errs += [f"{i}: unknown team {t}" for t in J if t not in TEAMS]
        if re.search(r"\b(child|children|kid|kids|boy|girl|girls|teen)\b", r, re.I): errs.append(f"{i}: a word for a child")
        errs += [f"{i}: line over 90" for l in LINES.get(i, []) if len(l) > 90]
        e = {"id": f"wonder.{i}", "n": int(n), "where": where, "hours": hours, "weather": wx}
        if dates != "-": e["dates"] = dates.split("..")
        e |= {"people": [] if who == "-" else [x.strip() for x in who.split(";")], "see": see, "hear": None if hear == "-" else hear,
              "everyDays": int(every), "basis": basis, "jobs": J}
        if i in LINES: e["lines"] = LINES[i]
        if i in LATE: e["late"] = LATE[i]
        if int(n) in FIRST: e["first"] = True
        if int(n) in SOUND_FIRST: e["soundFirst"] = True
        out.append(e)
    if [e["n"] for e in out] != list(range(1, 41)): errs.append("not forty in order")
    errs += [f"no row for {k}" for k in {**LINES, **LATE} if f"wonder.{k}" not in {e["id"] for e in out}]
    data = {"_note": "Built by narrative/tools/wonders.py; edit there. Small wonders on ordinary corners: never marked, rewarded or explained.",
            "rules": RULES, "wonders": out}
    md = ["# Forty small wonders: who builds what", "", "> Built by `narrative/tools/wonders.py`; don't edit by hand. For programs: `content/wonders.json`. Approved by oversight, 24 Dec 2026.", "",
          "## Rules for all of them", ""] + [f"- {x}" for x in RULES] + ["", "## By team", ""]
    for t in sorted(TEAMS, key=lambda t: -sum(t in e["jobs"] for e in out)):
        L = [e for e in out if t in e["jobs"]]
        if not L: continue
        md += [f"### {t} ({len(L)})", ""] + [f"- **{e['n']}{' first' if e.get('first') else ''}** {e['id'][7:]}: {e['jobs'][t]}" for e in sorted(L, key=lambda e: (not e.get("first"), e["n"]))] + [""]
    md += ["## The forty", "", "Bold number: among the first eleven. ♪: can start with sound alone.", "", "| # | where | when | weather | who | see | hear | every | basis |", "|" + "---|" * 9]
    for e in out:
        num = (f"**{e['n']}**" if e.get("first") else str(e["n"])) + (" ♪" if e.get("soundFirst") else "")
        see = e["see"] + (" *Late:* " + e["late"] if e.get("late") else "")
        hear = (e["hear"] or "–") + (" “" + " / ".join(e["lines"]) + "”" if e.get("lines") else "")
        md.append(f"| {num} | {e['where']} | {e['hours']}{', ' + ' to '.join(e['dates']) if e.get('dates') else ''} | {e['weather']} | {'; '.join(e['people']) or '–'} | {see} | {hear} | {e['everyDays']} d | {e['basis']} |")
    md += ["", "## The sunset (29), computed", "",
           "The numbered streets run 29 degrees off true, so looking west along one is a bearing of about 299 degrees. For 1974 (daylight time all summer):", "",
           "- **July 11:** the sun stands on the street's line one degree above the horizon, at 20:19.", "- **July 15:** the whole disk stands on the horizon on that line, at 20:22.",
           "- The same happens around May 27 to 31, before the game begins.", "",
           "The game computes its sun by date with the same formula (`src/world/Clock.ts`, `sunPosition`) and turns it by true north (`compassToWorld`), so it should happen by itself. "
           "That is read from the code, not seen on screen. Weather and engine: please look down W 34th St from Sixth Avenue on July 13, 1974, at 20:18.", "",
           "Sources for the documented ones: `narrative/LOVE_LETTER.md`. Nothing in the game's text claims that 10, 16 or 36 were running in 1974."]
    return errs, json.dumps(data, ensure_ascii=False, indent=1) + "\n", "\n".join(md) + "\n"


errs, js, md = build()
A, B = ROOT / "content/wonders.json", ROOT / "narrative/WONDERS.md"
if "--check" in sys.argv:
    errs += [f"{p.name} is out of date" for p, t in ((A, js), (B, md)) if not p.exists() or p.read_text() != t]
elif not errs:
    A.write_text(js); B.write_text(md)
print("\n".join(errs)); print(f"wonders: 40 rows; {len(errs)} errors"); sys.exit(bool(errs))
