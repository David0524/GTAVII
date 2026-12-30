#!/usr/bin/env python3
"""What is said when the player fails and tries again (oversight, 23 Dec). Writes content/fails.json; `--check` only validates.
Every chase, follow, evade, photo and combat objective has its own fail and retry lines, then the pools below take over,
so nothing plays in silence and nothing repeats until a whole pool has been heard. Speakers: `lead` = whoever the player is."""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
OUT = C / "fails.json"
KINDS = ("chase", "follow", "evade", "photo", "combat")
T, D, N = "char.teddy_arce", "char.delphine_moore", "char.nick_varelas"
WHO = {"t": T, "d": D, "n": N}

# "<mission> <objective>" then "F|R <speaker> <emotion>: line". F = on failing, R = on starting again, H = instead of F when the person the player protects goes down.
OWN = """
dusk_on_broadway o7
F npc.stickup_man nervous: Stay down, night man! I got rent too!
F npc.stickup_man panicked: I told you, don't be a hero! It's sixty dollars!
R t flat: Sixty dollars in that drawer. I've been hit for less.
dusk_on_broadway o7b
F t rueful: Outrun by a man in slippers. That stays between us.
F t tired: He made the call. In his bathrobe. Good citizen.
R t dry: Mr. Lefkowitz. Seventy-one. Bad hip. Let's try this again.
night_desk o4b
F npc.prentiss_mover smug: Stairs are that way, pal. You found 'em.
F npc.prentiss_mover bored: Write him down as furniture. Damaged.
R t cold: Eleven floors down. One of us is taking the long way.
hack o4
F t dry: Beat to Herald Square by a man eating a sandwich.
F t rueful: He's got my fare, my corner and my parking spot.
R t focused: Seventh comes down. Thirty-Fourth's two-way. I know this town.
hack o6b
F t winded: Delroy's cash box just did a four-minute mile.
F t tired: Gone. Half of Delroy's week, and I'd have paid it to sit down.
R t flat: He's younger. But I know where Forty-First goes.
surcharge o2
F npc.garment_pushboy cocky: Used-to-be! You lost a rack with sixty dresses on it?
F t embarrassed: Lost him. He's six feet of rack with a hat on.
R t dry: Follow the noise and the bad words. That's Dwayne.
surcharge o5b
F npc.carrier_muscle flat: That's the surcharge. Keep the receipt.
F npc.carrier_muscle amused: Feld's sending ex-cops now? Feld should send two.
R t cold: You collected from me once. Come try the second envelope.
contact_sheet o3
F t inner: Gray suit, gray hat, Fifth Avenue at noon. I lost one gray suit in six hundred.
F t inner: Eight years a cop. Lost a lawyer to a crosswalk.
R t inner: Twelve-forty. He'll walk out like a man who owns the sidewalk.
contact_sheet o4
F t inner: He looked right at the lens. Now he's got a picture of me.
F t inner: Beautiful shot of a napkin holder.
R t inner: Bernard's brother shot weddings. How hard can one lawyer be?
contact_sheet o6
F t inner: One revolving door and he's a rumor.
F t inner: Too close, or too slow. Pick one, Arce.
R t inner: He's walking south with a full stomach. Give him half a block.
contact_sheet o7
F t inner: Two men shook hands and all I got is a potted palm.
F t inner: Without the other fella's face it's just a lawyer in a lobby.
R t inner: Two faces, one frame. That's all Bernard needs.
contact_sheet o8
F npc.lisle_driver flat: The film, sir. Mr. Lisle doesn't care for candids.
F t winded: Beaten by a chauffeur. In the good shoes, too.
R t focused: He's a driver. So go where a car can't.
the_club o5b
F npc.lonnie_crew smug: Club's closed, sweetheart. New treasurer.
F npc.lonnie_crew amused: Tell Rita the shoebox says thanks.
R d cold: Twenty women trusted me with that. Hands off, sugar.
back_stairs o2
F d dry: Lovely picture of a mailbox. Nobody ever got indicted by a mailbox.
F d vexed: Missed it. He hid that envelope faster than he hides his ring.
R d focused: Same car, same curb, same greedy hand. He'll do it again.
back_stairs o3b
F char.lonnie_gage smooth: Del, baby. You should've stayed on the avenue.
F char.lonnie_gage smooth: Shame. I always said you had a head for business.
R d cold: Move, Lonnie. I climb these stairs for a living.
back_stairs o4
F char.jimmy_brannock flat: End of the roof, sweetheart. Let's see the camera.
F d breathless: Marcus showed me every door but the one I needed.
R d focused: Up, over, down. These are my roofs. He's a tourist.
independence_day o6
F d wry: He carried my fifty right around a corner and out of my life.
F d vexed: Lost him. Big man, bad shirt. How do you lose that shirt?
R d focused: That envelope's mine till I see who eats it.
independence_day o8b
F npc.lonnie_crew flat: Happy Fourth, bagman.
F npc.lonnie_crew amused: Hear that? Everybody figured it was firecrackers.
R t grim: That's not fireworks. Get behind something with an engine in it.
independence_day o9
F npc.lonnie_crew winded: Penn Station's closed to you, pal.
F t winded: Four blocks. I had four blocks to run and I ran three.
R t focused: Down Eighth, down the stairs, down the hall. Down's my best direction.
five_am o2c
F npc.flower_truck_driver smug: Early bird gets the envelope, pal!
F t tired: Beat to the flowers by a truck. At five in the morning.
R t dry: Five a.m. Empty avenue. No excuses but the coffee.
five_am o2d
F npc.carrier_muscle flat: Moretti pays us now. You can keep the carnation.
F npc.carrier_muscle bored: He bled on the peonies. That's extra.
R t cold: That's Mrs. Moretti's cash box. Put it down and mind the fronds.
tax_day o4
F char.lonnie_gage smooth: An arcade, Del? You play pinball now?
F d vexed: He was on me like cheap perfume.
R d focused: Mirrors, noise and a back door. Thank you, Mr. Bauer.
lunch_counter o4
F d dry: Got the pie. Got the coffee. Didn't get the woman.
F d vexed: They saw the camera. Now I'm the lunch special.
R d cool: Teddy talks with his hands. Wait for the hands.
lunch_counter o5
F d wry: She walks like she knows she's followed. She'd be right.
F d vexed: A woman who checks her mirror twice. I know the type. I am the type.
R d focused: Sensible shoes, fast feet. Stay a window behind her.
lunch_counter o5b
F npc.plainclothes flat: Police business, lady. You didn't see it.
F npc.plainclothes cold: Now there's two of 'em to write up.
R d cold: Two on one. I never liked that arithmetic.
contact_prints o3
F d dry: I got Earl's elbow and the wrong shoe.
F d vexed: Blocked by a bus. City finally runs one on time.
R d cool: A man getting his shoes shined can't go anywhere. Take your time.
contact_prints o6
F d dry: A lieutenant's hat. No lieutenant under it.
F d vexed: He turned. They always turn when it counts.
R d focused: I need Wurtz and I need Ricky, and I need them breathing the same air.
contact_prints o6b
F npc.plainclothes smug: Nice camera. Evidence now.
F npc.plainclothes flat: No pictures, miss. City ordinance. I just wrote it.
R d cold: That's a hundred-and-ten-dollar camera and a priceless roll. Let go.
cold_room o4b
F npc.stickup_man giddy: Minks! Look at 'em all! It's like a zoo that gave up!
F npc.stickup_man nervous: Leave him in the cold. He'll keep.
R t flat: Thirty-eight degrees in here and they're the ones shaking.
brownout o6b
F npc.brownout_looter giddy: Free ice! Everybody! Free ice!
F npc.brownout_looter flat: Lights go out, prices go down, mister.
R n cold: That ice is keeping my family's name from spoiling. Back up.
brownout o7
F n tense: I lost the truck. It's the size of a bank, and I lost it.
F n bitter: Every block it sits, something melts. Add it to the bill.
R n focused: No signals till Thirtieth. I go, he goes. Slowly.
margin_call o4b
F npc.kallis_driver flat: Mr. Kallis says you forgot to say good night.
F n rattled: Boxed in like last year's coats.
R n tense: Two headlights, a block back. Kallis never did trust a handshake.
the_lease o2b
F npc.lonnie_crew amused: Going out of business sale, sweetheart.
F npc.lonnie_crew bored: Break the mirror. No, the other mirror.
R d furious: I signed for that glass. Every pane.
cold_storage o6
F npc.carrier_muscle smug: Tell Varelas his furs are on vacation.
F npc.carrier_muscle flat: Hector sends his regards. And takes the truck.
R t grim: Four of them, one truck. I've had worse Thursdays.
cold_storage o8
F d dry: I got the envelope. I got the hand. Could be anybody's hand.
F d vexed: Too dark. A crook who picks his own lighting.
R d cool: Wait for him to count it. They all count it.
partners_meeting o5b
F npc.plainclothes flat: Pull over, Mr. Varelas. The lieutenant's not done talking.
F n rattled: Green sedan on every side. I didn't know they made so many.
R n tense: Green sedan. I deliver on these blocks. He only patrols them.
carbon_copy o9
F npc.night_watchman apologetic: Sorry, pal. It's this or the unemployment line.
F npc.lisle_driver cold: Mr. Lisle keeps copies too. Of people.
R t dry: Freight stairs. Why's it always freight stairs?
shoebox o6
F d breathless: Dark as a landlord's heart, and I still got seen.
F char.jimmy_brannock flat: I can hear your heels, sweetheart.
R d focused: Shoes off. Hand on the wall. Count the doors.
shoebox o7
F char.jimmy_brannock flat: All those fifties. That's what you were worth.
F char.jimmy_brannock tired: Should've paid the fifty, sweetheart.
R d cold: You wanted to count, Jimmy? Let's count.
flip o5b
F npc.carrier_muscle flat: Ride's over, furrier.
F npc.carrier_muscle smug: Three of us, and he brought a cashmere coat.
R n grim: Three drivers. I lived through a civil war. I can live through Hector.
fire_watch o5
F d vexed: Smoke, no fire, no face. That's no good to anybody.
F d dry: The cans came out fine. The man holding them's a smudge.
R d focused: Two gas cans and no car. Get his face, Del.
fire_watch o8
F t grim: Lost him. I was right behind the smell of gasoline.
F t tired: He walked off like a man going for milk.
R t cold: Somebody paid him. He'll walk me right to the wallet.
fire_watch o8b
F npc.hired_firebug flat: Shouldn't stand so close to a fire, mister.
F npc.stickup_man jumpy: He's down! Did we get paid for this one?
R t cold: There's old people asleep in that building. Get up, Arce.
fire_watch o8c
F t winded: Around the corner and gone. He knows which corners.
F npc.hired_firebug winded: You run like a building inspector!
R t focused: August heat, and he smokes. He'll quit before I do.
exposure o7b
F npc.plainclothes cold: Locker's empty, miss. So's your luck.
F npc.plainclothes flat: Tell the lieutenant it's handled.
R d cold: Five of them for one roll of film. It must be a good likeness.
exposure o8
F d dry: A lovely portrait of the maître d'.
F d vexed: The waiter leaned in. The waiter always leans in.
R d cool: Dinner runs three courses. I only need one.
the_march o2b
F npc.prentiss_mover smug: Parade's canceled, folks. Go home, if you got one.
F char.odessa_pruitt fierce: You get your hands off that man! Teddy? Teddy!
H char.odessa_pruitt fierce: I'm down. I'm not done. Somebody pick up my sign.
H npc.marcher shaken: They knocked down Mrs. Pruitt! Make room! Let her breathe!
R t firm: They came to break up a walk. On Broadway. With Odessa in it.
the_ledger o2b
F npc.plainclothes flat: Heavy book. Shame about the owner.
F npc.lisle_driver cold: Mr. Lisle will be so relieved.
R t grim: Every name in this city's in that book. It's not leaving with them.
lease o2b
F char.lonnie_gage smooth: Everybody works for somebody, Del. Even now.
F char.lonnie_gage smooth: You could've had a partner, Del. Look at you.
R d cold: That's going to be my door, Lonnie. You're blocking it.
labor_day o4
F npc.plainclothes flat: Holiday weekend. Nobody'll miss you till Tuesday.
F npc.lisle_driver cold: The bag, please. No hurry now.
R d focused: I've crossed this concourse a thousand nights. Once more.
side_bench_mirror o2
F npc.chess_hustler weary: You got the lady's hat. The mirror, friend. The mirror.
R npc.chess_hustler hopeful: I'll put my rook out there again. She can't resist a rook.
side_brownout_relief o4
F npc.brownout_looter giddy: Candles! Who steals candles? Me!
R npc.brownout_crowd worried: They're back at the truck! Mrs. Ortiz needs that ice!
side_bryant_brawl o2
F npc.park_sleeper proud: And stay off my bench! Both of you!
R npc.night_reader dry: Round two. I've lost my page anyway.
side_buyers_banquet o5
F npc.hotel_bellhop smug: Mr. Kallis sends his compliments to the chef.
R char.eleni_varelas low: Quietly, Nick. Between the fish and the speeches.
side_cart_racket o3
F npc.cart_vendor disappointed: You lost him? He stops at every cart! He's collecting!
R npc.cart_vendor urgent: Short sleeves. Big arms. Working down Eighth. Go, go.
side_cart_racket o4
F npc.stickup_man rattled: I said don't get up! Why does everybody get up?
R npc.cart_vendor scared: He's got a friend this time. Watch the friend.
side_coop_thief o2
F npc.stickup_man winded: Go home! It's a pigeon! It's one pigeon!
R char.ignatz_hallisey urgent: He's got my champion in a shoebox! Down Eighth! Again!
side_night_owl_special o3
F npc.cab_driver dry: You lost a man in that hat?
R npc.cab_driver helpful: He's walking up Ninth. Look for the hat, not the man.
side_ev_bike_snatch o1
F npc.bike_snatcher giddy: Ten speeds! You only got two!
R npc.bike_snatcher cocky: You again? Get a bike! Not this one!
side_ev_light_fingers o1
F npc.pickpocket smooth: Excuse me, pardon me, thank you very much.
R npc.shopper irritated: Somebody just bumped me. Politely. That's how you know.
side_ev_light_fingers o2
F npc.pickpocket amused: You're following me? I'm flattered. Bye now.
R npc.shopper helpful: Him. The one apologizing to everybody.
side_ev_light_fingers o3
F npc.pickpocket_partner giddy: Nine wallets! And one's yours!
R npc.pickpocket_partner alarmed: Him again? Split up! Oh. You already did.
side_ev_mugging o2
F npc.mugger flat: See? Now it's two watches.
R npc.mug_victim pleading: Please! Somebody! Anybody! You'll do!
side_ev_no_radio o2
F npc.stickup_man giddy: AM and FM, sucker!
R npc.window_neighbor shouting: He's back! Third radio this week! It's my brother-in-law's car!
side_fight_door o4
F npc.holiday_stroller triumphant: Champion of the world! Where's my belt?
R char.augustus_kitt dry: Ease him out. He's had eleven beers and one idea.
side_fire_escape_gardens o3
F char.anna_moretti stern: That's laundry. I asked for tomatoes, you bring me socks.
R char.anna_moretti brisk: Again. Closer. You should smell the basil.
side_fire_escape_gardens o4
F char.anna_moretti unimpressed: This one's a geranium. A geranium is not a garden.
R char.anna_moretti brisk: Look up. Everybody in this city forgets to look up.
side_high_line o3
F npc.rail_buff heartbroken: That was the caboose. Only the caboose.
R npc.rail_buff excited: Listen. Feel it in the rail. She's coming round again.
side_lost_tourists o3
F npc.cab_fare_tourist cheerful: We found it! No, dear, that's New Jersey.
R npc.cab_fare_tourist sheepish: Us again. We turned at the wrong hot dog.
side_numbers_runner o4
F npc.plainclothes bored: Slips from the barber. How's my number looking?
R char.earl_poole calm: Walk, don't run. You're a person with a newspaper.
side_overdue o2
F npc.atlas_thief winded: Eighty years old! Shame on both of us!
R npc.librarian mortified: He's resting by the hydrant. Please hurry. Gently.
side_passage_shops o3
F t disgusted: Beaten by rats. I'm not telling Ma. I'm not telling anybody.
R t grim: Same rats. I think that one remembers me.
side_october_envelope o2
F char.rita_haines amused: That's the ceiling, sugar. We're lower.
R char.claudette_bijou patient: Everybody sit back down. She wants it right.
side_october_envelope o2n
F char.claudette_bijou dry: You got my elbow, Delphine. It's a good elbow.
R char.rita_haines warm: Squeeze in, ladies. The bar can wait.
side_photo_night_desk o3
F npc.beat_cop flat: Tape's up, lady. Show's over. Buy a paper.
R npc.ticker_editor barking: The other paper's car is on Seventh! Beat 'em!
side_pigeon_bands o3
F char.ignatz_hallisey offended: That's a sea gull. You brought me a sea gull.
R char.ignatz_hallisey coaching: Left leg! The band's on the left leg! Slowly!
side_pigeon_bands o4
F char.ignatz_hallisey pained: A tail. She has a face, you know.
R char.ignatz_hallisey hopeful: Peanuts. Unsalted. She has blood pressure.
side_pigeon_commodore o3
F char.ignatz_hallisey anguished: You lost an admiral! In broad daylight!
R char.ignatz_hallisey urgent: Blue bar, white band. He's circling. Eyes up!
side_pigeon_commodore o4
F char.ignatz_hallisey pained: The band, not the droppings.
R char.ignatz_hallisey hushed: He's landed. Nobody breathe. You're breathing.
side_platform_dip o2
F npc.stickup_man giddy: Watch the closing doors, chump!
R npc.subway_rider pointing: He's waiting for the express! He's a thief, not a genius!
side_purse_snatch o2
F npc.stickup_man winded: Lady carries bricks in this thing!
R npc.shopper furious: My purse! My keys! My whole July!
side_rizo_147 o4
F char.rizo_147 crushed: You shot the R. It's got four more letters, man.
R char.rizo_147 excited: She's coming back downtown. Whole car. Stand where the light is.
side_runaway_rack o2
F npc.garment_pushboy horrified: It's in the river! No, wait. It's in a bus!
R npc.garment_pushboy shouting: Forty dresses, no brakes! Get in front of it!
side_skip_board o5
F npc.park_dealer winded: Tell Abend I said Tuesday! I'm good for Tuesday!
R char.bondsman_rizzo weary: Breathing, I said. Him and you both. Go again.
side_tar_beach o3
F npc.stickup_man giddy: Got it tuned to the ballgame already!
R npc.hotel_bar_regular outraged: I can still hear it! He's got it on! Follow the seventh inning!
side_three_am_phone o5
F npc.office_cleaner whispering: (Payphone) No good. I need the dashboard. The dashboard.
R npc.office_cleaner whispering: (Payphone) Truck's still there. So is he. Be quick.
"""

# After an objective's own lines, or for anything new: by lead, then by what happened.
POOL = """
t fail lost
dry: And that's why they gave the good cases to somebody else.
tired: Gone. I'd put out a bulletin, but nobody'd answer it.
rueful: Eight years on the job and I'm chasing taillights.
flat: For the record, I had him. Then I didn't.
winded: Hold on. Knee. Hold on.
wry: He's in Queens by now. God help him.
t fail spotted
flat: He made me. I might as well wear the badge.
dry: Subtle, Arce. Like a marching band.
rueful: I stood too close. Ma says that's my trouble with everybody.
wry: He waved. That's never good.
t fail photo
dry: That's my thumb. That's a nice clear thumb.
rueful: Bernard's brother is spinning in his darkroom.
flat: Lens cap. We'll never speak of it.
tired: Too late. The picture went home.
t fail late
tired: Out of time. Story of my thirties.
dry: Late again. The Department put that in my file, too.
flat: Clock ran out. It didn't even have to hurry.
t retry any
dry: All right. Once more, with the brain on.
flat: Again. Nobody saw that.
wry: Ma says the third time's the charm. She's never met me.
focused: Okay. Same street, better idea.
tired: I've had worse nights. I've had worse tonight.
grim: Get up, Arce. It's only pride.
t retry combat
grim: Hands up. Chin down. Like the Academy, but for real.
flat: Same fellas. They'll be tired. I'm always tired.
dry: This time I hit first and apologize later.
focused: Get your back to a wall and make them line up.
d fail lost
wry: And there goes my rent, around the corner.
vexed: Rule thirty-one: never blink. I blinked.
dry: Gone. Men are always leaving when I need them.
breathless: These shoes were made for standing still.
cool: Fine. I count that as one. I don't count to two.
vexed: Lost in the crowd. Usually that's my trick.
d fail spotted
dry: He saw me. Well. People do.
vexed: Too close, honey. You know better.
wry: Rule three, broken in one step.
cool: Smile, turn, walk away. Like that was the plan.
d fail photo
dry: That's a very nice picture of the sidewalk.
vexed: Out of focus. So was I.
wry: Eighty-nine cents a roll, and I just shot a lamp post.
cool: Missed it. The next one costs him double.
d fail late
vexed: Too late. I hate too late.
dry: The clock's a man, too. Never waits.
cool: Out of time. Not out of ideas.
d retry any
brisk: Again. I count everything, including tries.
cool: All right. This time, my way.
dry: I've had worse dates. Go again.
focused: Slow is smooth. Smooth is gone before they notice.
wry: Rule thirty-two: you're allowed one. That was it.
brisk: Breathe, fix your face, walk back in.
d retry combat
cold: Fine. Now I'm not being polite.
focused: Knees, wrists, noses. In any order.
brisk: They hit like they tip. Badly.
cold: I've put bigger men out of a cab.
n fail lost
bitter: Gone. Like a check in the mail.
tense: I sell coats. What am I doing out here?
rueful: In Kastoria we say, the fox laughs last. I hear him.
flat: Write it off. Everything's a write-off this summer.
wry: I couldn't catch a cold in my own vault.
rattled: Lost. Think. Where would a sensible person go? Not here.
n fail spotted
rueful: He saw me. It's the coat. It's always the coat.
tense: I waved. Why did I wave?
flat: Seen. So much for the quiet partner.
n fail photo
rueful: I know furs. I don't know f-stops.
flat: Blurry. Like the books this year.
dry: A fine study of my own shoe.
n fail late
bitter: Late. The bank's words exactly.
tense: Time's up. In Kastoria we say, time was up yesterday.
flat: Too slow. The whole trade's too slow.
n retry any
dry: Again. In this business you eat the first loss.
focused: Measure twice. Then go.
tense: All right. Nobody tells Eleni about that one.
grim: Twenty-six years in this district. I'm not losing it at a corner.
wry: Second fitting. Everything fits better the second time.
flat: Once more. I already paid for it.
n retry combat
grim: I've carried bales heavier than these men.
cold: You're in my district, gentlemen.
tense: Hands. Use the hands. They cut fur, they can make a fist.
dry: This suit was pressed this morning. That's on you.
"""
# The player is out cold or under arrest: he can't speak, so the street does.
STREET = {
    "down": ("npc.passerby_witness", """
alarmed: Somebody call somebody!
flat: Still breathing. I'm late for work.
worried: Give 'em air! Well, give 'em what we got!
dry: Don't touch anything. Especially not the wallet.
scared: I didn't see anything. I didn't see any of it.
helpful: Hospital's on First Avenue. Everything's always on the other side of town.
weary: Second one on this block since lunch.
concerned: Honey? Can you hear me? What's your insurance?"""),
    "arrested": ("npc.beat_cop", """
bored: Watch your head. Everybody forgets the head.
flat: You have the right to remain silent. I'd love that.
dry: Congratulations. You got the last bed in the place.
weary: You run, I run, we both end up at the same desk.
amused: Smile for the sergeant. He never gets company.
flat: Hands behind you. Other behind.
bored: Tell it to the desk. The desk loves a story.
dry: Forty minutes till my shift ends. You couldn't wait?"""),
}
# What the runner passes to fail() -> what the player reads on the card. {who} is a person's name.
REASONS = {
    "lost": "You lost them.", "timeout": "You ran out of time.", "Spotted": "You were spotted.", "They never showed": "They never showed. Try again.",
    "Failed": "The job went bad.", "wasted": "You went down.", "arrested": "You were arrested.", "{who} died": "{who} is dead.", "{who} went down": "{who} went down.", "{who} got hurt": "{who} got hurt.",
}
HOW = {
    "own": "own['<mission id>#<objective id>'].fail: play line 1 on the first fail, line 2 on the second, then the pool. .retry works the same way when the player starts again. .hurt, where there is one, is played instead of .fail when the person the player protects goes down: line 1 the first time, line 2 the second.",
    "pools": "pools[<lead>].fail.<lost|spotted|photo|late> and .retry.<combat|any>; one shuffle bag each, no line twice until the bag is empty.",
    "silent": "wasted or arrested outside a fight: street.down or street.arrested. In a fight, own.fail is somebody else's line, so it plays over the fall.",
    "speaker": "A speaker who isn't there is heard as a shout from the direction he left in; '(Payphone)' lines play on the phone filter.",
}


def parse_own():
    out, cur = {}, None
    for row in OWN.strip().splitlines():
        if row[:2] in ("F ", "R ", "H "):
            head, text = row[2:].split(": ", 1); sp, emo = head.split(" ", 1)
            k = {"F": "fail", "R": "retry", "H": "hurt"}[row[0]]
            L = out[cur].setdefault(k, []); L.append({"id": f"{k[0]}{len(L) + 1}", "speaker": WHO.get(sp, sp), "emotion": emo, "text": text})
        else:
            m, o = row.split(); cur = f"mission.{m}#{o}"; assert cur not in out, cur; out[cur] = {"kind": None, "fail": [], "retry": []}
    return out


def rows(block, prefix, speaker=None):
    out = []
    for row in block.strip().splitlines():
        emo, text = row.split(": ", 1); out.append({"id": f"{prefix}{len(out) + 1}", **({"speaker": speaker} if speaker else {}), "emotion": emo, "text": text})
    return out


def build():
    pools, key = {}, None
    for row in POOL.strip().splitlines():
        w = row.split(" ")
        if len(w) == 3 and w[0] in WHO and w[1] in ("fail", "retry"):
            key = (WHO[w[0]], w[1], w[2]); pools.setdefault(key[0], {}).setdefault(key[1], {})[key[2]] = []
        else:
            emo, text = row.split(": ", 1); L = pools[key[0]][key[1]][key[2]]
            L.append({"id": f"{key[2]}{len(L) + 1}", "speaker": key[0], "emotion": emo, "text": text})
    return {"id": "fails", "note": "What is said when the player fails and tries again. Built by narrative/tools/build_fails.py.", "how": HOW,
            "reasons": REASONS, "own": parse_own(), "pools": pools, "street": {k: rows(b, k, s) for k, (s, b) in STREET.items()}}


def main():
    d, err, need = build(), [], {}
    for sub in ("missions", "side"):
        for f in sorted((C / sub).glob("*.json")):
            m = json.loads(f.read_text())
            for o in m.get("objectives") or []:
                if o["type"] in KINDS: need[f"{m['id']}#{o['id']}"] = o["type"]
    for k in need.keys() - d["own"].keys(): err.append(f"{k} ({need[k]}): no lines")
    for k in d["own"].keys() - need.keys(): err.append(f"{k}: no such objective")
    ids = lambda sub: {i for f in (C / sub).glob("*.json") for j in [json.loads(f.read_text())] for i in ([j["id"]] if "id" in j else [])}
    cast = ids("cast"); arch = ids("npc_archetypes")
    for f in [*(C / "cast").rglob("*.json"), *C.glob("cast*.json")]: cast |= set(re.findall(r'"id": "((?:char|npc)\.[a-z0-9_]+)"', f.read_text()))
    seen = {}
    for k, v in d["own"].items():
        v["kind"] = need.get(k)
        if not v["fail"] or not v["retry"]: err.append(f"{k}: needs a fail and a retry line")
    def walk(x, at):
        if isinstance(x, dict):
            if "text" in x:
                if len(x["text"]) > 90: err.append(f"{at}: {len(x['text'])} characters")
                if x["text"] in seen: err.append(f"{at}: same line as {seen[x['text']]}")
                seen[x["text"]] = at
                if x["speaker"] not in cast | arch: err.append(f"{at}: unknown speaker {x['speaker']}")
            for a, b in x.items(): walk(b, f"{at}.{a}")
        elif isinstance(x, list):
            for a in x: walk(a, at)
    walk({k: d[k] for k in ("own", "pools", "street")}, "")
    print(f"fails: {len(need)} objectives, {len(seen)} lines, {len(err)} errors"); [print(" ERROR", e) for e in err]
    if "--check" in sys.argv:
        if json.loads(OUT.read_text()) != d: print(" ERROR content/fails.json is out of date"); err.append("stale")
    else: OUT.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
    sys.exit(bool(err))


main()
