#!/usr/bin/env python3
"""Free-roam reactions (oversight, 24 Dec): being bumped, rain, a drawn gun, a car on the sidewalk, by neighborhood and hour.
  bark_street.py          add the lines below that a pool does not have yet
  bark_street.py --check  every line present, within 90 characters, unique, and each crowd pool at its minimum
Bump lines are drawn by mood (audio's crowdReactions.ts: angry | annoyed | startled), so each mood has its own minimum.
New contexts: `gun` (the player has one out; fall back to fear) and `collision_night` (22:00-05:00; fall back to collision).
The lead may be Teddy, Delphine or Nick: no line says sir, lady, mister or she/he about the player."""
import json, re, sys
from pathlib import Path
B = Path(__file__).resolve().parents[2] / "content" / "barks"
CODE = {"a": ("collision", "angry"), "n": ("collision", "annoyed"), "f": ("collision", "startled"), "k": ("collision_night", "annoyed"),
        "r": ("rain", "wry"), "g": ("gun", "scared"), "d": ("bad_driving", "alarmed")}
MIN = {"rain": 7, "gun": 5, "bad_driving": 7, "collision_night": 3}
MOOD_MIN = 3
MOODS = {"angry": {"angry"}, "annoyed": {"annoyed", "brisk"}, "frightened": {"startled", "hurt", "worried", "scared"}}
LINES = """
[deuce]
a: Hey! I was standing here since 1968!
a: You bump me, you buy a ticket!
n: Forty-two streets to pick from and you walk on my foot.
n: Easy. The movie's three hours long. You'll make it.
f: Whoa! I thought you were the vice squad!
f: Don't do that! Not on this block!
f: My popcorn! That was dinner!
k: It's two in the morning. Where are you late to?
k dry: Bump me again and we're engaged.
k: Sleepwalk on somebody else's side.
r: Forty-Second Street, finally getting a bath.
r: The marquee drips on you for free. Inside, it's a dollar fifty.
r dry: Rain. Now the sidewalk's sticky AND wet.
r: Triple feature. Four hours, dry seats. Mostly dry.
r cheerful: Umbrellas, two dollars! It was one dollar when it was sunny!
g: Gun! That's not from the picture! That's a gun!
g whispering: Put it away. There's eleven cops watching the same movie.
g: Everybody down! Not there, that's gum!
g dry: I paid to see that inside.
g: Take the watch! It says it's Swiss! It's lying!
d: There's a car on the sidewalk! That's a new one! That's new for here!
d furious: That's where I stand! I got a spot!
d dry: Two dollars for the car chase indoors. This one's free.
d: Jump! Into the box office! Jump!
[commuter]
a: That's my train knee! I need that knee!
a: You want my seat too? Take my seat too!
f: Oh! I thought you were the five-eighteen!
f: My hat! No, it's on my head. Never mind. My hat!
k: Last train's in nine minutes. Get in line.
k weary: I've been bumped since New Jersey. Go ahead.
k: Watch it. I'm asleep. I just happen to be walking.
r: They'll blame the rain. Yesterday they blamed the sun.
r: Wet wool and sixty strangers. See you on the platform.
r dry: The timetable says nothing about this. The timetable says nothing.
g: Gun! Lower level! Everybody take the lower level!
g whispering: I'm behind my newspaper. Nobody's ever been shot through the real estate.
g: Don't shoot, I'm only here twice a day!
g: Is this about the fare? I paid the fare!
g: I'll take the next train. I'll take any next train.
d dry: Cars on the sidewalk. That's what I get for not taking the bus.
d: That's a curb! It's the only thing we have!
[office]
a: That's a carbon copy! That was IN TRIPLICATE!
a: I've been pushed around since nine o'clock! Get in line!
a: My elbow! I type with that elbow!
f: Oh! I thought you were my supervisor!
f: My folder! Oh, no. They're in ORDER. They WERE in order.
k: I just worked fourteen hours. Knock me down. Let me lie there.
k weary: Careful. I'm all that's left of the night staff.
k: Excuse you. The building's closed, and so am I.
r: I have an umbrella. It's on the thirty-first floor.
r: Whole department went out for lunch. Whole department's in this doorway.
r dry: Rain at noon, sun at one. The weather works for management.
r: The carbon's running. I'm holding last week's invoices and they're soup.
g: Gun! That's a gun! Somebody take a memo!
g: Not me! I'm only a temp!
g whispering: Under the desk. We don't have a desk. Get under ME.
g: I have a pension in nineteen years! Please!
g: The petty cash is on nine! I'll draw you a map!
[park]
a: This is a park! People come here NOT to be hit!
a: Sit on a bench like everybody else!
a: You stepped on my sandwich, and I was wearing it!
n: The grass is that way. Go fall on that.
k: At this hour, that bench is my bedroom. Knock.
k: Shh. The pigeons just got down.
k startled: Who's there? Never mind. Don't tell me.
r: Under the big tree. It leaks, but it's polite about it.
r cheerful: Free shower. Anybody got soap?
r: The checkers players aren't moving. The board's floating and they're not moving.
g: Gun! Behind the statue! He's already been dead a while!
g: Easy! It was only a pigeon! It was only a PIGEON!
g whispering: Lie flat. Look like lawn.
g: I was just feeding birds! I'll stop! I'll stop feeding them!
g: Put that away! There's people napping!
d: This is GRASS! That's a CAR!
d furious: The bench! You hit the bench! Two people were breaking up on it!
[garment]
a: Watch the rack! You break the line, you bought the line!
f: Pins! I'm full of pins! Stand back!
k: Night shift. I've got two hundred collars to go. Move.
k dry: You're up late. So's my hem.
k: Watch where you lean. That's pressed.
r: Cover the rack! That's silk! It'll be a handkerchief by Thirty-Eighth!
r: Thirty dresses and one garbage bag. Pray for thirty dresses.
r dry: Preshrunk. Now it's shrunk.
r: Under the awning! Not you, the coats! The coats first!
g: Gun! Behind the bolts! Get behind the wool!
g: Take the samples! They're all size eight!
g: Not in the showroom! The buyers are upstairs!
g whispering: Hold still. Be a mannequin.
g: I only sew the pockets! I don't know what goes in them!
d: Racks have the right of way! RACKS!
d furious: That's a loading zone! You're not loading! You're UNloading!
d dry: Push a rack once in your life. Then you can drive.
d: Mind the steam pipe! Mind the pushcart! Mind EVERYTHING!
[wholesaler]
a: That's a gross of ashtrays! It WAS a gross of ashtrays!
a: You broke it, you bought twelve dozen of it!
n: To the trade only. That includes my foot.
n: Watch the carton. It says fragile in four languages.
n: You want to touch the merchandise, there's a minimum order.
f: Oh! My back! I sell trusses and I'm not wearing one!
f: Careful! That's six dozen glass eyes!
f: You scared the change right out of my apron!
k: I'm closed. My shins are closed.
k: One a.m. inventory. I just lost count. Thank you.
k dry: You're either lost or stealing. Either way, minimum's a dozen.
r: Umbrellas! Wholesale! Six dozen or nothing! All right, one!
r: My cartons are on the sidewalk. My cartons are now a pudding.
r: Rain on Broadway. Everybody looks. Nobody buys.
r dry: Water damage. Twenty percent off. It was fifteen yesterday.
g: Gun! And I just made the deposit! Thank God, I just made the deposit!
g: Take the novelties! Take them! I've been trying for years!
g: Under the counter! There's a cat under there! Move over, cat!
g whispering: Don't run. Something in here will fall on us.
g: Everything's marked down! Look! I'm marking it down!
d: The sidewalk display! That's my whole summer on that sidewalk!
d furious: You owe me four hundred key chains!
d dry: Finally, a customer, and it's a fender.
d: Off the curb! You're in Novelties! You're in NOVELTIES!
[chelsea]
a: I've lived on this block thirty years and nobody's hit me but family!
a: Hey! That's a stoop, not a starting line!
a: You people from uptown got no brakes!
f: Oh! I nearly dropped the eggs!
f: Lord! Say something next time! Whistle!
k: Some of us have the early shift. All of us, actually.
k: Keep it down. The whole block sleeps with the windows open.
k dry: At this hour you're a burglar or a baker.
r: There goes the wash. It was dry, too. It was nearly dry.
r: Get the chairs off the stoop! Leave the cards! No, get the cards!
r cheerful: Leave the window open. First cool air since May.
r: The roof's going to leak on four. It'll reach me by supper.
g: Gun! Get off the stoop! Everybody in!
g: Not on this block! We just had this block party!
g whispering: Away from the window. Away from the window!
g: I know your face now, and I'm going to forget it! I'm forgetting it!
g: There's old people on this street! I'm one of them!
d: That's the stoop! You drove up the STOOP!
d furious: I just swept that!
d dry: Alternate side parking doesn't mean the sidewalk.
d: Mind the hydrant! Oh, for crying out loud. Well, it's hot anyway.
[strip]
a: Hey! I just got upright!
n: You're blocking the sign, sweetheart. The sign's what pays.
f: Jeez! These are four-inch heels! That's a long way down!
f: Don't sneak up! I'm holding a cigarette and a grudge!
f: Oh! I thought you were my landlord!
k: One o'clock, and they still can't walk straight.
k dry: Bump into me inside. There's a two-drink minimum.
k: Watch the shoes. The shoes are the job.
r: Mascara's running. It's got more sense than I do.
r: Nobody out but us and the neon.
r: Stand under the sign. It buzzes, but it's dry.
r dry: Rain's bad for business. So's everything. Come in anyway.
g: Gun! Kill the music! No, keep the music, get DOWN!
g: Behind the bar! It's the only solid thing in here!
g whispering: Easy, honey. Nobody here has any money. Look around.
g dry: That's the third one this month. Put it away.
g: The bouncer's off tonight! Of course the bouncer's off tonight!
d: That's the canopy! We just PAID for the canopy!
d furious: The line's for people! PEOPLE!
d dry: We have valet. That isn't it.
d: Move! That one's not slowing down!
[shopper]
a: That's a gift! It was going to be a gift!
a: I waited an hour for that hat, and you sat on it with your ELBOW!
a: There's a sale on manners! Go stand in line!
n: Aisles are for walking. Sidewalks, too.
f: My bags! Count the bags! Six, seven... I had eight!
f: Oh! You came out of nowhere like a perfume counter!
k: The stores are closed. Go home and bump into something you own.
k: Careful. I've been carrying this lamp since nine o'clock.
k startled: Oh! I thought you were the mannequin.
r: The bag's paper! The bag's PAPER! Run!
r: Back inside. Oh, what a shame. Back inside we go.
r dry: New shoes. First day. Naturally.
r: Umbrellas were on four. I walked right past umbrellas.
g: Gun! Into Housewares! Get behind a skillet!
g: Take the bags! Leave the receipt!
g whispering: Get behind that pillar. Bring the hatbox.
g: I'm only browsing! I'm only BROWSING!
g: Somebody call the floorwalker! Somebody call EVERYBODY!
d: That's the revolving door! It won't FIT!
d furious: You've run over a layaway! I had two payments left!
d dry: The parking's on Thirty-First. This is Handbags.
d: The window! Not the window! They just did the window!
[hells_kitchen]
a: You want to dance? I'm off at six!
n: This is Ninth Avenue. We bump back.
n: Mind the crate. Mind the fella under the crate.
f: Holy Mother! I've got a cake here!
k: There's a man on nights in every building here. You just woke them all.
k: Walk soft. My brother-in-law's asleep on that fire escape.
k dry: You lost, or just heavy?
r: Fish on ice, and now ice on fish. Lovely.
r: Get the tomatoes in! Leave the turnips, nobody steals a turnip!
r cheerful: It washes the avenue. God knows we won't.
r: My mother says it's angels. My mother never saw this gutter.
g: Gun! In the butcher's! Go, go, in the butcher's!
g dry: My uncle had one like that. Had an uncle, too.
g whispering: Eyes on your shoes. We all saw our shoes.
g: Not in front of the church! Go across the street!
g: I've got sausages! Take the sausages!
d: The produce! You're in the PRODUCE!
d furious: Forty crates of peaches! Do you know what a peach COSTS?
d dry: Parked like a truck at the docks. My cousin's a truck at the docks.
d: Into the doorway! In! In! Suck it in!
[neighbor]
a: I'm telling the whole building! I'm starting with four!
a: That was my good foot!
a: You were raised in a hallway!
n: Hold the door, then hit me with it, why don't you.
n: Look up once in a while. We're all down here.
f: Oh, my heart! I only have the one!
f: My keys! Don't move. I heard them land.
f: Goodness! You're worse than the elevator!
k: It's after ten. Bump quieter.
k: Two in the morning, and it's Grand Central in here.
k concerned: Are you all right? You walk like nobody's waiting up.
r: Pots out! It's the ceiling's turn!
r: Super says the roof's fixed. My bed says otherwise.
r: Close the airshaft window. That's not all rain.
r dry: Hot water at last. From the wrong direction.
g: Gun! In the hall! There's a GUN in the HALL!
g whispering: Chain on. Light off. Not a word.
g: Not the lobby! I just did the lobby!
g: I'll call the super! He won't come, but I'll call!
g: Please. People live here. That's all we do here.
d: That's the front step! We SIT there!
d furious: Now who's going to fix that railing? Nobody! That's who!
d dry: No heat, no hot water, and now traffic.
d: Get back from the curb! It isn't a curb anymore!
[sro]
a: Eleven floors, one elevator, and you had to find ME!
a: I been knocked down by better than you! In better hotels!
a: That's my bad side! They're both my bad side!
n: Slow down. Nothing up there's worth it. I've been up there.
f: Whoa! Easy! I'm mostly plaster!
k: Can't sleep either, huh? Doesn't mean you walk on me.
k: Bathroom's the other way. There's a line.
k dry: Night clerk'll hear about this. He'll do nothing, but he'll hear.
r: It's raining in the hall. It's raining OUTSIDE too?
r: Knee told me Tuesday. Nobody asks the knee.
r cheerful: Good night for a roof. If we had one.
r: Seen worse. North Atlantic, '42. This is a drip.
g: Gun! Behind the radiator! It's not hot! It's NEVER hot!
g dry: I'm seventy-one. Get in line behind the landlord.
g: I got four dollars and a hot plate! You can have the hot plate!
g whispering: Seen that before. Sit down slow. Look bored.
g: Hey! We got enough trouble with the rent!
d dry: They'll do anything to get us out of this building.
[passerby]
d: Sidewalk! That's a sidewalk! It says so by being one!
d furious: There's a whole STREET! It's right THERE!
d dry: And I crossed over because it looked safer.
d: Back! Back against the wall! Here it comes again!
g: Gun! Gun! Walk! Don't run! All right, run!
g: Oh, God. In there! Any door! In there!
g whispering: Don't look at it. Look at the bus stop.
g: I've got nine dollars and a library card!
g dry: Ninety degrees, and somebody brings that out.
g: Not me! Not today! I just got the all-clear from the doctor!
[service]
a: Hot soup! HOT soup! It was hot soup!
a: That's coming out of my check! You know what my check IS?
a: Behind you! It means BEHIND YOU!
n: I carry four plates past forty people. You can carry yourself.
n: Coming through means me.
f: Tray! Tray! Oh, thank God. Tray.
k: Double shift. If I fall down, I'm staying down.
k: We're closed. You can tell by how I'm lying on the sidewalk.
k weary: Watch the feet. They've been on since six.
r: Everybody wants a window table. Nobody wants the one that leaks.
r: Rain. That's thirty coffees and one tip.
r dry: Mop's by the door. Mop's always by the door.
r: They come in to get dry, and I'm the one who's soaked.
g: Gun! Kitchen! Everybody in the kitchen!
g: Register's open! It's open! It sticks, give it a kick!
g whispering: Smile. Keep pouring. Somebody go out the back.
g: I make a dollar ten an hour! I'm not dying for a dollar ten!
g: Not the good glasses! Oh, God. Not me, either!
"""

def rows():
    pool = None; out = []
    for ln in LINES.strip().split("\n"):
        m = re.match(r"\[(\w+)\]$", ln)
        if m: pool = m.group(1); continue
        m = re.match(r"([anfkrgd])(?: (\w+))?: (.+)$", ln)
        if not m: sys.exit(f"bad row: {ln}")
        c, e = CODE[m.group(1)]; out.append((pool, c, m.group(2) or e, m.group(3)))
    return out

def main():
    check = "--check" in sys.argv; R = rows(); err = []; add = 0
    texts = {}
    for f in sorted(B.glob("*.json")):
        for l in json.loads(f.read_text()).get("lines", []): texts.setdefault(l["text"], set()).add(f.stem)
    seen = set()
    for p, c, e, t in R:
        if len(t) > 90: err.append(f"{p}: {len(t)} characters: {t}")
        if t in seen or texts.get(t, set()) - {p}: err.append(f"{p}: said elsewhere too: {t}")
        if re.search(r"\b(sir|mister|lady|ma'am|miss)\b", t, re.I): err.append(f"{p}: genders the player: {t}")
        seen.add(t)
    for p in dict.fromkeys(r[0] for r in R):
        f = B / f"{p}.json"; d = json.loads(f.read_text()); have = {l["text"] for l in d["lines"]}
        for _, c, e, t in (r for r in R if r[0] == p):
            if t in have: continue
            if check: err.append(f"{p}: missing: {t}"); continue
            d["lines"].append({"context": c, "emotion": e, "text": t}); add += 1
        if not check: f.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
        n = lambda k: [l for l in d["lines"] if l["context"] == k]
        for k, m in MIN.items():
            if p == "passerby" and k not in ("gun", "bad_driving"): continue
            if p == "service" and k == "bad_driving": continue  # sim uses the passerby pool for these
            if len(n(k)) < m: err.append(f"{p}: {k} has {len(n(k))}, wants {m}")
        for k, s in MOODS.items() if p != "passerby" else ():
            q = sum(l["emotion"] in s for l in n("collision"))
            if q < MOOD_MIN: err.append(f"{p}: bump/{k} has {q}, wants {MOOD_MIN}")
    print(*err, sep="\n"); print(f"street reactions: {len(R)} lines, {add} added; {len(err)} errors"); sys.exit(bool(err))
main()
