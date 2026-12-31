#!/usr/bin/env python3
"""Street life that notices the player (oversight, 23 Dec). Adds four contexts to the crowd's bark pools:
  wanted (police are after him), bruised (hurt), sharp (dressed up), bad_driving (hits things, wrong way, up on the curb)
and writes content/barks/shops.json: the people sim staffs in shops, lobbies and halls, context "<role>.<greet|idle|wanted|...>".
The lead may be Teddy, Delphine or Nick, so no line says sir, lady, mister or she/he about the player. Run after build_barks/bark_grow."""
import json, re, sys
from pathlib import Path
B = Path(__file__).resolve().parents[2] / "content" / "barks"
CTX = {"w": "wanted", "b": "bruised", "s": "sharp", "d": "bad_driving", "g": "greet", "i": "idle"}

NEW = ("wanted", "bruised", "sharp", "bad_driving")

CROWD = """
[garment]
w dry: Cops on the block. Everybody look like you're measuring something.
w urgent: Duck behind the rack! Not that one, that one's sold!
w weary: Sirens again. Better be for me, I could use the rest.
b concerned: Who pressed your face?
b dry: That's a nice purple. We did a line in that. Didn't move.
b wry: Walk it off. We don't take returns.
s appraising: Hand-stitched. I can tell from here. I hate you a little.
s wry: Look at that drape. Eleven of us went blind for that drape.
s impressed: That's retail! That's somebody who pays retail!
d furious: You hit the rack! That's fall! You hit all of fall!
d alarmed: Off the sidewalk! The sidewalk's for the merchandise!
d dry: Nice parking. My seams are straighter, and I'm drunk.
[office]
w nervous: I'm just going to look at this mailbox until it's over.
w dry: Police. And me with a one o'clock.
w whispering: Don't look. Is it anybody from Accounting?
b dry: Rough meeting?
b concerned: There's a nurse on our floor. She mostly does paper cuts.
b wry: I look like that every Friday. On the inside.
s envious: Must be from the forty-first floor. They have air conditioning.
s wry: Dressed like that in this heat. That's either money or a funeral.
s impressed: I should've gone into whatever that is.
d indignant: I have a license plate and a very sharp pencil!
d alarmed: The light! There was a light! It was red!
d dry: That's how my brother-in-law drives. Drove.
w hushed: Everybody be a coat rack until they pass.
w dry: The police are here. Finally, somebody who reads the memos.
w nervous: I didn't see anything. I'm in Billing. We never see anything.
w wry: If they ask, I was at lunch. I'm always at lunch.
w tense: Walk like you have a deadline. Not that kind of deadline.
b dry: Did you ask for a raise?
b sympathetic: Put a cold soda on it. The machine on four still works.
b wry: Whatever you said, I hope it was worth it.
b concerned: You should file something. In triplicate, but still.
b dry: That's the face I make at the electric bill.
s envious: That's two weeks' pay walking down Fifth Avenue.
s dry: Somebody's getting the corner office.
s appraising: Good shoulders on that. Mine came with a stapler in the pocket.
s wry: Dress for the job you want, they said. I want that one.
s suspicious: Nobody looks that good on a weekday by accident.
d furious: This is a crosswalk, not a suggestion box!
d dry: I'll be telling this one at the coffee cart for a month.
d alarmed: My lunch! You ran over my lunch!
d indignant: I'm writing this down! Does anybody have a pen? Anybody?
d shaken: I have eleven sick days left and I almost needed all of them.
[shopper]
w alarmed: Police! And I've got three bags and one good knee!
w curious: What'd they do? Did you see? Move your hat, I can't see.
w dry: Somebody's being chased. It must be the white sale.
b sympathetic: Oh, honey. Third floor, cosmetics. They've seen worse.
b dry: Was it the escalator? It got my sister.
b worried: Put a steak on it. Not at these prices. Put a potato on it.
s impressed: That wasn't in the window. I'd have seen it in the window.
s wistful: Somebody has a charge account and a full-length mirror.
s nosy: Is that on sale? Turn around. No, all the way around.
d alarmed: My bags! You nearly got my bags! I'm in the bags!
d furious: This is a crosswalk! I was halfway across it!
d dry: They'll give anybody a car. They wouldn't give me a toaster.
[commuter]
w weary: If they stop the trains for this, I'm confessing to it.
w nervous: Keep walking. We have a five-eighteen to not catch.
w dry: Sirens. Good, somebody's getting somewhere.
b dry: Took the local, huh?
b sympathetic: Sit, take my seat. Kidding. But I thought about it.
b wry: Rush hour got you. Lead with the briefcase next time.
s envious: Dressed like that and on foot? The divorce must be recent.
s wry: Don't touch the railing in that. Don't touch anything in that.
s dry: That's a cab person. That's a person who takes cabs.
d furious: Forty minutes late every day and THIS is how I go?
d alarmed: Curb! That's the curb! We live on the curb!
d dry: And they tell me the train's dangerous.
w wry: Police everywhere. And still nobody to ask about the trains.
w hushed: Paper up, eyes down. That's how I got to Jersey for twenty years.
b concerned: You need a doctor or a bar? One's closer.
b dry: I've seen suitcases come out of baggage looking better.
s dry: That outfit has never met a turnstile.
s wistful: I dressed like that once. Then I bought a monthly ticket.
d shaken: I missed my bus and the car didn't miss me by much.
d indignant: You drive like you're late for my train!
[deuce]
w amused: Ooh, somebody's got fans.
w low: Back door of the theater. Sticky, but it opens.
w dry: Relax. They come through every hour. It's like a parade.
b amused: You should see the other fella? Everybody says that. Nobody ever does.
b wry: Kung fu's on at eight. You could've just watched.
b friendly: Ice is a nickel. For you, still a nickel.
s sly: Dressed like that on this block? I got three things to sell you.
s amused: Somebody took a wrong turn out of a wedding.
s impressed: Now that's an outfit. That outfit owes nobody nothing.
d amused: Hey! Do it again! We missed the first show!
d alarmed: Whoa! Whoa! The hot dogs never hurt anybody!
d dry: Ten years I been watching car chases for a dollar. That was free.
w hushed: Cool it, cool it. Everybody watch the marquee.
w dry: Relax. On this block they need a number, like a bakery.
w tense: Side door of the theater. It's never locked. Nothing locks.
[hells_kitchen]
w flat: I saw nothing. I've been seeing nothing since 1951.
w low: Through the alley, over the fence. Mind the tomatoes.
w dry: They're not from the neighborhood. The cops, I mean.
b approving: Good. Somebody finally hit back at something.
b dry: That's nothing. That's a christening around here.
b gruff: Raw onion. Don't ask, just hold it there.
s suspicious: Who died? And did they leave anything?
s wry: Lovely clothes. I'd walk faster in them, on this block.
s gruff: You're dressed like the landlord. Fix my sink.
d furious: That's my stoop! I'm sitting on it!
d dry: You drive like my husband, God rest the hydrant.
d gruff: Do that again and I'll finish my coffee on your windshield.
[chelsea]
w anxious: They're looking at everybody. I haven't done anything interesting in years.
w dry: Police. On a brownstone block. The petition will be fierce.
w helpful: The garden gate sticks. Lift and push. You didn't hear it from me.
b concerned: You need witch hazel and a chair. I have both.
b dry: Is that from a fight, or from the new sidewalk?
b wry: How brave. How stupid, but how brave.
s impressed: Look at that. Somebody in this city still owns an iron.
s wry: Off to the opera? The laundromat's the other way.
s admiring: That color! In this light! I'm going to be sick.
d furious: There's ivy on that wall! It's older than your car!
d alarmed: One way! It's one way! We fought for that sign!
d dry: I'm writing to the block association. Again. With a diagram.
[sro]
w low: Come in off the street. We got a back stairs and bad memories.
w dry: They're not here for me. I'm almost insulted.
w calm: Stand next to me. Nobody ever looks at me.
b dry: Kid stuff. In Murmansk I lost a tooth to a soup can.
b kind: Room nine's got iodine. Room nine's got everything.
b wry: You look like I feel. That's no compliment to either of us.
s suspicious: You from the buyers? You dress like the buyers.
s wistful: I had a jacket like that. I had a ship to wear it on, too.
s dry: Dressed up like that, the elevator might even stop for you.
d alarmed: I survived two torpedoes for this?
d gruff: Watch the canes! There's four of us and one curb!
d dry: Whoever taught you to drive should be made to walk.
w hushed: Take the stairs by the ice machine. The machine's gone. The stairs aren't.
w wry: Sirens. In my day they sent one fella with a stick.
w steady: Slow down. A running man they remember. A slow one, never.
b concerned: Sit a minute. The stoop's free. It's the only thing here that is.
b dry: I shipped with a cook who hit harder than that. Over the eggs.
b wry: Keep the hat low. Or get a hat.
s dry: Careful on our side of the street. Things fall off the building.
s impressed: Now that's a shore-leave outfit.
s wry: You're either lost or you own the place. Neither one's good news.
d furious: I crossed the North Atlantic in winter and never saw steering like that!
d dry: Harbor pilot I knew drove like that. Harbor pilot I used to know.
d alarmed: Off the walk! Some of us don't jump anymore!
[strip]
w cool: Turn your collar down, honey. Walk like you're bored.
w sharp: Heat's on the corner. Go around by the florist.
w dry: They'll run out of breath before they run out of block.
b warm: Baby, who did that? Sit a minute.
b wry: Cold spoon, ten minutes. Trust me, I wrote the book.
b dry: I've got a powder that'll cover that. Not the attitude, just that.
s amused: Look at you. Somebody's rent is walking around.
s warm: Now that's how you wear a street.
s sly: Dressed like that, honey, I should be paying attention.
d sharp: These are my good shoes! They were ON my feet!
d dry: He stops for me. She stops for me. You stop for a lamp post.
d amused: Who taught you, honey? A bumper car?
[park]
w dry: The cops are here for you or the pigeons. My money's on the pigeons.
w low: Sit. Read. Hold the paper up. Right side up.
w weary: Run if you want. I've got the bench till six.
b dry: You lost a fight or you found a rake.
b kind: Water fountain works today. First time since spring.
b wry: Check in two. That's how your face looks. Like check in two.
s suspicious: Don't sit there in that. I know what sat there before.
s wry: Overdressed for a bench. Underdressed for the statue.
s dry: Spare some change? Spare some buttons?
d alarmed: It's a PARK! There's no driving in a PARK!
d dry: You missed the statue. Everyone's very disappointed.
d furious: Pawn takes car! Get off the grass!
w dry: Benches are full of people who didn't see you. Best audience in town.
w hushed: Stand behind the statue. He's covered for worse.
b concerned: Lie down a while. The grass is dry over by the fence.
b dry: Whoever did that, I hope he's got a sore hand.
s wry: You sit on that bench, the bench gets a better reputation.
s impressed: Look at that. Somebody ironed the whole person.
d shaken: The tree was there first! The tree was there a hundred years!
d dry: First car we've had in here all week.
w dry: Sit there and snore. I'll handle the talking.
w tense: Two of them by the fountain. Go the other way, slow.
[neighbor]
w stern: Whatever you did, go do it somebody else's block.
w nosy: Marie! Marie, come to the window! It's the one from downstairs!
w dry: Sirens. The co-op board will want minutes.
b fussing: Ay, look at that eye. Does your mother know?
b dry: I raised four brothers. That's a two-day eye.
b kind: Frozen peas. Then eat the peas. You're thin.
s teasing: Look who found a mirror! Who is it? Is it serious?
s approving: Now you look like the pictures your mother shows.
s dry: Fancy. You still owe me a casserole dish.
d furious: I know your mother! I'm calling your mother!
d alarmed: The dominoes! You blew the dominoes off the table!
d dry: I'd have that brake looked at. I'd have that head looked at.
[cab_driver]
w dry: You want to lose 'em? That's double. Triple, if they shoot.
w nervous: Not in my cab. I just did the seats.
w bored: Cops? They still owe me a fare from sixty-eight.
b dry: What does the other cab look like?
b flat: You bleed in here, there's a cleaning charge.
b wry: Lemme guess. You told a New Yorker how to merge.
s hopeful: Now there's an airport fare. Please be an airport fare.
s dry: Dressed like that, you tip like the quarter's glued to your hand.
s wry: Nice threads. I'll take the bumps slow. Two bucks.
d furious: Even I don't drive like that! And I'm paid to!
d impressed: That was the worst turn I ever saw. I'm keeping it.
d yelling: Pick a lane! Any lane! They're free!
[wholesaler]
w low: Gate's half down. Under you go. You owe me a favor.
w nervous: I pay my permits! I got 'em framed!
w dry: Police. Finally. I called about the truck in March.
b dry: Factory second. I could move you at forty percent off.
b sympathetic: I got ice, I got string, I got a gross of aspirin.
b wry: Damaged in transit, huh? File a claim. See you in two years.
s appraising: That's import. I know the boat it came in on.
s hopeful: Buyer? You're a buyer. You look like a buyer. Come in.
s dry: Dressed like that, I start the price at double. Nothing personal.
d furious: Eleven cartons! Fragile! It says fragile in four languages!
d alarmed: My gate! It only goes up because of that dent!
d dry: You break it, you bought it. You bought a lamp post.
[truck_driver]
w dry: Cops can't move this traffic. God can't move this traffic.
w low: Walk on the truck side. I'm fourteen feet tall. They can't see through me.
w gruff: Not my business. I just double-park here.
b gruff: Loading dock?
b dry: Say you slipped on ice. I know it's summer. They'll respect it.
b wry: You ought to paint an arrow on you. This side up.
s gruff: Don't lean on the truck in that. The truck'll win.
s amused: Look at that. Somebody's never lifted a thing.
s dry: Nice clothes. What do they weigh?
d furious: I got nine tons here and I still use my mirrors!
d impressed: I seen forklifts with more manners.
d yelling: You drive like you stole it! Did you steal it?
[street_tough]
w amused: Running? In this heat? What'd you take?
w low: Cut through. We'll tell 'em you went uptown. For free. This once.
w cold: Bring cops on this corner again and we'll have words.
b amused: Somebody beat us to it.
b respectful: Still standing. All right. That counts.
b mocking: Aw. Did the sidewalk start it?
s hungry: What time is it? On that watch you probably got.
s amused: Nobody dresses like that who isn't lost.
s mocking: Ooh. Careful. Some of the city might get on you.
d amused: Hey! Drive much?
d angry: You clip my car like that, you better keep going to Jersey.
d mocking: The big round thing's the wheel!
[beat_cop]
b weary: You want to report that, or is it your turn next time?
b flat: You fall down? Good. Falling down's no paperwork.
b dry: Emergency room's got a three-hour wait. Buy a paper.
s respectful: Evening. Watch your wallet around here. No, really.
s dry: Dressed like that, you're either going to court or coming from it.
s wry: Nice clothes. I got two of these. Both blue.
d barking: Hey! Is that a car or a complaint?
d weary: I'm off in ten minutes. Please don't make me write you.
d stern: Slow it down! I had to jump, and I don't jump!
[plainclothes]
b smooth: Ouch. You should be more careful who you disappoint.
b cold: That's a shame. Somebody could've done a better job.
b amused: Need a friend? Friends are twenty-five a week.
s smooth: Business is good, I see. Let's talk about that.
s dry: Nice clothes. I'll remember them.
s cold: Expensive. On what, exactly?
d smooth: That's four violations. Or one lunch.
d amused: I ought to pull you over. I'm just enjoying it too much.
d flat: I got your plate. I collect them.
[passerby]
w nervous: Somebody's in trouble. Keep walking. Keep walking.
w dry: Sirens. That's how you know you're in Midtown.
w scared: Here they come! Get in a doorway!
w curious: Is that for a movie? Is somebody making a movie?
w wry: Never a cop when you need one. Now look. Eight.
w low: They went that way. I mean, I'll say they went that way.
b concerned: You're bleeding. Did you know you're bleeding?
b dry: Welcome to New York.
b sympathetic: There's a drugstore on the corner. Tell them you fell.
b wry: Somebody lost an argument.
b nervous: I'm not looking. I'm not looking at it.
b brisk: Chin up, walk fast. Nobody'll notice. Everybody noticed.
s admiring: Well, look at that. Somebody dressed for it.
s wry: Buttoned all the way up in August weather. That's commitment.
s nosy: Are you somebody? You look like you could be somebody.
s dry: Careful. Pigeons can smell dry cleaning.
s impressed: Now that's what I'd wear if I were completely different.
s wistful: I used to dress up. Then I got here.
d furious: Are you out of your mind? Is there anybody IN your mind?
d alarmed: On the sidewalk! There's a car on the sidewalk!
d yelling: Go around! There's an around! Use the around!
d dry: Somewhere a driving instructor just sat down.
d scared: It's coming back! Why is it coming back?
d weary: One of these days they'll put brakes in those.
"""

# The 19 who work there and the 9 who come in (sim 5222b0492), in the same order as sim's list; then the staff who had nothing
# of their own and spoke like hotel people (audio heard it at the Shamrock Rail, 31 Dec).
SHOPS = """
[counterman]
g gruff: What'll it be? And don't say "the usual." I never saw you before.
g brisk: Next! You're next. There's nobody else, but you're next.
i weary: Coffee went up a nickel. I didn't do it. They look at me like I did it.
i dry: Man orders a BLT, hold the B, hold the T. I handed him a lettuce sandwich.
i gruff: Sugar's up again. I count the packets now. I know who you people are.
w low: Sit at the end. Face the pie. You've been here an hour.
b dry: Steak for the eye's two-ten. Steak for eating's two-ten.
s wary: Watch the ketchup. It's got a mind of its own.
d dry: That was you? You parked on my delivery. On it.
[beautician]
g warm: Sit, sit. Who did this to you? Don't tell me, I'd know them.
g brisk: Wash, set, or confession? They all take an hour.
i gossipy: She said it was natural. I've got the bottle right here, hon.
i weary: Three divorces under one dryer. I only charged for the set.
i dry: Hair spray's up forty percent. My cough's free.
w low: Under the dryer, head down, magazine up. Nobody disturbs a dryer.
b concerned: Oh, sweetheart. I can cover that. I can't cover the story.
s delighted: Finally! Somebody who came in already finished!
d alarmed: I jumped so hard I gave my two o'clock bangs!
[waitress]
g brisk: Sit anywhere, hon. Not there. Not there either.
g wry: Coffee? You look like coffee.
i weary: He left me a dime and a Bible verse. The verse was about thrift.
i dry: Soup of the day is yesterday's.
i wry: Nine hours on my feet. My feet want their own union.
w calm: Kitchen's through there, hon. Alley's through the kitchen. Take a roll.
b kind: I'll bring ice. And pie. The pie's not medical.
s teasing: Bib, hon? I'd hate to see that end in gravy.
d dry: You almost had the corner booth. With the car.
[desk_clerk]
g flat: Room's nine dollars. Key's a two-dollar deposit. Smiling's extra.
g dry: Checking in, checking out, or just checking?
i weary: Four says it's too hot. Five says it's too loud. Four's the one making the noise.
i dry: Hot water's between two and four. I don't know which day.
i flat: Every third guest is named Smith. We're a very popular family.
w flat: Sign the book. Any name. That one's taken. So is that one.
b dry: No bleeding on the register. It's a legal document.
s suspicious: You sure you want this hotel?
d flat: The awning was up when I came on shift.
[salesman]
g eager: Welcome, welcome! Try it on! Trying's free! Leaving's hard!
g smooth: That one? You've got an eye. Two eyes. It suits both.
i confiding: "Going out of business" sale. Sixth year. Best thing we ever did.
i dry: He asked for something under ten dollars. I showed him the street.
i weary: Polyester. It never wrinkles, it never breathes. Like my manager.
w nervous: Fitting room! Curtain! Stay till I say the word "corduroy"!
b tactful: Something in a dark red, perhaps? In case it continues?
s deflated: Well. I've got nothing to teach you, have I?
d alarmed: You were nearly in my window! We just did the window!
[cashier]
g flat: That everything? It's never everything.
g bored: Exact change makes me happy. Nobody's ever made me happy.
i dry: Everything went up at noon. I'm only the one with the stickers.
i weary: Somebody paid in pennies. For a lamp.
i flat: They count my drawer twice. They don't count the back room at all.
w low: I press this button, they come. So I'm not touching the button. Go on.
b flat: Bandages, aisle two. They went up at noon, too.
s dry: And will that be cash, charge, or trust fund?
d flat: Is that your car? In the display?
[concession]
g bored: Popcorn, candy, soda. It's a movie. You know how it works.
g wry: Butter? It isn't, but do you want it?
i dry: I've heard the ending four hundred times. He did it. With the car.
i weary: That hot dog's been turning since the matinee. It's got seniority.
i flat: Large is the small with a better cup.
w low: House is dark. Third row. Nobody ever looks in the third row.
b dry: Picture's not till eight, and you already had the fight scene.
s wry: You know it's a dollar show, right? The seats bite.
d dry: Next time, park like you're staying for the credits.
[cobbler]
g gruff: Shoe on the counter. Foot on the floor. Thank you.
g thoughtful: You walk on the outside of your heel. You're hiding something.
i proud: A good sole outlives the marriage. I've got three to prove it.
i gruff: Platforms. Four inches. I'm not a cobbler now, I'm a carpenter.
i dry: Forty years I've looked at feet. Nobody ever looks up at me, either.
w calm: Rubber heels. Quieter. Dollar fifty while you hide.
b gruff: I fix leather. That's leather. But it's yours.
s approving: That's a real welt. Shoes like that, a person goes places.
d dry: You people keep driving like that, and I go out of business.
[tailor]
g precise: Stand straight. Straighter. That's as straight as you go? Fine.
g dry: Take it in or let it out? It's always let it out.
i proud: I cut for a judge and the man he sent up. Same shoulders.
i weary: Double knit. I went to school for this. In two countries.
i dry: He says he's a thirty-four. I have a tape. The tape says otherwise.
w low: Arms out. You're being fitted. Nobody arrests a person full of pins.
b precise: The jacket I can save. The eye, wear it with gray.
s reverent: Who made that? Don't tell me. He's dead. They're all dead.
d dry: You took that corner like a bad hem.
[attendant]
g flat: Towel's a quarter. Dignity's on your own.
g dry: Fill it up? Ha. Odd plates only. I'm kidding. That was February.
i weary: I sweep it, they walk on it, I sweep it. That's called a career.
i dry: The sign says "Out of Order." They try it to make sure.
i flat: You'd be amazed what people leave behind. I'm wearing some of it.
w low: Last door. It locks if you lift it. I'm mopping. I'm always mopping.
b flat: Sink's there. Cold's the one that works.
s dry: Don't touch the wall. That's not paint. It was never paint.
d dry: You left some of your car on the ramp. Want it?
[rack_man]
g low: Table six. Dollar an hour. No masse. I just had 'em recovered.
g dry: You play? No? Good. The ones who say yes cost me a cue a week.
i dry: He shoots like he's stirring soup.
i flat: Everybody's a shark in here. I've never once seen a fish.
i weary: Clock runs whether you're shooting or lying about shooting.
w flat: Grab a cue. Miss a few. You'll look like everybody else.
b dry: That's a cue-stick bruise. I know the brand.
s amused: You came to play in that? The chalk's gonna love you.
d dry: That's what we call a scratch.
[cigar_stand]
g gravelly: Cigars, papers, mints. Mints for after the cigars.
g dry: Read it or buy it. I got eyes in the magazine rack.
i sly: Seven-forty-two's been hot all week. I'm only talking about the elevator.
i dry: Forty years by this door. I know who's fired before they do.
i gravelly: He buys the paper for the crossword and does it in ink. In pencil's a cry for help.
w gravelly: Side door, past the shoeshine. I'd be reading the funnies if they ask.
b gravelly: You should see what the headline looks like.
s sly: That's a fifty-cent cigar if I ever saw one. Sixty, for you.
d dry: Came through the revolving door on two wheels. Didn't you.
[doorman]
g formal: Good evening. Are you expected? Is anyone, really?
g dry: Mind the brass. I did the brass.
i dry: The fourth floor has two wives. I have never said a word. Until just now.
i weary: Three hundred "good mornings" a day. I mean about eleven.
i proud: Wool coat, gold braid, ninety-four degrees. It's called standards.
w formal: The service entrance is on the side. I shall be looking at the sky.
b tactful: Another taxi accident, was it? Quite so.
s approving: At last. Somebody the awning deserves.
d pained: That was the potted tree. We were very fond of the tree.
[starter]
g barking: Going up! Step in, face front, think your thoughts!
g brisk: Express to twenty! Locals on the left! Lovers take the stairs!
i proud: Six cars, thirty-one floors. I'm the conductor. They're the orchestra. They stink.
i weary: Car three's stuck again. They're singing. That's how you know it's been an hour.
i dry: Everybody wants up. I spend the whole day sending 'em down.
w brisk: Car four. Doors closing. It's going to be very slow to come back.
b brisk: Next car, please. This one's got white gloves in it.
s impressed: Top floor? No? Well, it should be.
d dry: We have a lobby. It doesn't have a lane.
[dispatcher]
g barking: You driving or complaining? Same line, either way.
g gruff: Nothing on the board. Sit. Don't sit there.
i weary: Got nineteen cabs, eleven drivers, and six of the drivers are actors.
i gruff: He says he's at the airport. I can hear the ballgame and a beer.
i dry: "Traffic." They all say traffic. I should have it printed.
w flat: I got a scanner. You're very popular. Garage door's open.
b gruff: Fender or fare? If it's the fender, I'm crying too.
s suspicious: You from the owner? We're all working. Look. Working.
d impressed: You ever want a job, I'd have to refuse you.
[mechanic]
g gruff: Leave the keys. Don't tell me what's wrong. You'll be wrong.
g dry: It'll be Thursday. It's always Thursday.
i dry: She said it makes a noise like money. It was the transmission. She was right.
i gruff: Eight miles to the gallon. Downhill. Being towed.
i weary: I fix the brakes, they find a new way not to use 'em.
w low: Get in the pit. Hand me a wrench now and then.
b dry: I can bang that out. Hold still.
s wary: Don't touch the car. Don't touch me. Don't touch the air in here.
d delighted: Do that twice a week and I can send my wife to Florida.
[priest]
g gentle: Come in. It's cool in here, and nobody's selling anything.
g wry: Haven't seen you Sunday. I haven't seen anybody Sunday.
i wry: Lord, I asked for a new roof. You sent another pigeon.
i weary: Collection plate had two buttons and a subway token. I kept the token.
i dry: Everyone lights a candle in the brownout. I'd like to think it's faith.
w calm: These doors have been open since 1887. I've never once asked why someone ran.
b gentle: I won't ask about the other fellow. Unless you'd like to.
s wry: You're either marrying, burying, or lost. All welcome.
d stern: I gave last rites to a mailbox once. Was that yours?
[speaker]
g booming: Come in, brother, sister, whoever! Take a chair! The chairs are union!
g gruff: Sign the sheet. Motion's on the floor. It's been there since May.
i booming: They say there's no money! I've seen the lobby! There's marble in the lobby!
i weary: All in favor? All opposed? All asleep? Motion carries.
i fierce: Two percent! I asked for ten, they gave me two and a calendar!
w booming: Point of order! Nobody saw nobody come in!
b respectful: Picket line? No? Well, sit up front anyway.
s suspicious: Is that management? Check that jacket for management.
d booming: That's a scab's parking if I ever saw it!
[trainer]
g gruff: Gloves are in the box. The smell comes with 'em.
g barking: Hands up! That's hello in here!
i barking: Jab! Jab! That's not a jab, that's a wave! Who are you waving at?
i weary: Told him stay off the ropes. He thinks they're there to hold him up.
i dry: He's got a great chin. I wish he'd stop showing it to people.
w gruff: Get in the ring. Dance around. Nobody arrests a guy mid-round.
b appraising: Dropped your left. Everybody in the city drops their left.
s gruff: Take that off before you sweat on it. I'm not a dry cleaner.
d barking: That's how you duck! No, not you! The guy in the crosswalk!
[customer_counter]
i dry: I asked for rye. This is a rumor of rye.
i weary: Pie's the only thing in here that ever keeps its promise.
w nervous: Finish your coffee and look at the wall. That's what I'm doing.
b dry: You want my ice? It's mostly melted. So am I.
s wry: Stool's got a spring loose. In those clothes, I'd stand.
d dry: I felt that in my soup.
[customer_booth]
i low: So I told her, it's me or the parrot. Nice bird. Good listener.
i wry: We came for the air conditioning. We ordered so they'd stop looking at us.
w whispering: Don't turn around. I said don't turn around. Well, now they've seen you.
b whispering: Is that ketchup? Tell me that's ketchup.
s nosy: That's money. Or credit. You can never tell till the check comes.
d alarmed: We moved AWAY from the window because of people like that!
[parishioner]
i whispering: I lit three candles. One's for the landlord. It's not a nice one.
i muttering: Forty years I pray for a two-bedroom.
w whispering: Kneel down, for heaven's sake. Look sorry.
b whispering: Offer it up, dear. Then see a doctor.
s whispering: Easter clothes. In summer. Somebody's got a guilty conscience.
d tart: I crossed myself AND the street. You only respected one of them.
[moviegoer]
i whispering: That's the twin brother. No, the other twin.
i dry: This is where he gets it. Wait. Wait. There. He got it.
w whispering: Down in front! And keep it down with the sirens!
b whispering: Great makeup. Oh. Oh, I'm sorry.
s whispering: You're blocking the picture. But nicely.
d dry: The car chase in here cost four million. Yours was better.
[pool_player]
i cocky: Eight ball, corner pocket. Other corner. Other pocket. I meant that.
i dry: I don't hustle. I lose honestly.
w flat: I've been here all night. So have you. Write that down.
b sympathetic: Lost a bet or won one? Looks the same.
s sly: Friendly game? Dollar a ball? I'm terrible. Ask anybody.
d dry: Hit the rail before the pocket. Classic mistake.
[member]
i gruff: Point of order: the coffee's a disgrace. Seconded.
i weary: Twenty-two years of dues, and I've got a jacket and a cough.
w gruff: Close ranks, fellas. Somebody's having a grievance outside.
b respectful: Management do that?
s suspicious: Nobody on my shift dresses like that. Whose side are you on?
d indignant: That's a union curb! We poured that curb!
[guest_lounge]
i confiding: The brochure said "steps from the park." It didn't say how many.
i weary: I've been waiting on my luggage since Cleveland.
w thrilled: A chase! Harold, the brochure didn't mention a chase! Harold!
b alarmed: Good heavens. Was that the room service?
s whispering: Don't stare, Harold. That's a personage.
d faint: We'll walk to the show, Harold. On second thought, we'll stay in.
[boxer]
i winded: Three more rounds. He said that three rounds ago.
i cocky: Undefeated. Two draws, a no-show and a flood.
w winded: Cops? Nobody tell my manager. No, tell him. He owes me.
b admiring: Nice shiner. Who's your trainer?
s amused: What do you fight at, about a hundred sixty, in cuff links?
d impressed: I been hit by a car. That was closer to a hug.
[lobby_wait]
i weary: He said five minutes. He didn't say whose.
i dry: I've read this magazine. We win the war.
w nervous: I'm just waiting for somebody. I was never so glad to be boring.
b tactful: Excuse me. You've got a little... everything.
s envious: They'll see you right away. They've been "just finishing up" on me since ten.
d dry: I was hoping something would come through that door. Not that.
[bartender]
g dry: What'll it be? The clean glasses are for beer.
g easy: Any stool. That one's taken. He's in the men's room. Since six.
g gruff: Beer's cold, the peanuts are old. What are you having?
i dry: Everybody's leaving after this one. That's four hours ago.
i weary: I hear eleven confessions a night. No collar, and no days off.
i wry: The jukebox has one good song. Somebody just played the other one.
i low: He's not asleep. He's resting his forehead.
w low: Back door's past the men's room. I never told you, and I never do.
b dry: Whiskey or a bag of ice? The ice is extra.
s approving: Look at that. I'd better wipe the bar.
d dry: That was my neon. It said BEER. Now it says BEE.
[barber]
g brisk: You're next. Sit. Don't tell me short, everybody tells me short.
g easy: Shave, trim, or just the ballgame? The ballgame's free.
i dry: He wants to look like the fella in the magazine. I told him, bring the fella's head.
i weary: Long hair. Ten years of long hair. It's killing me by the inch.
i proud: Same chair, same razor, thirty-one years. Never lost an ear.
[shopkeeper]
g easy: Look around. If you break it, I remember your face.
g brisk: Prices are on the tag. If there's no tag, it's more.
i weary: Rent's up. Everything's up. Me, I'm down since four o'clock.
i dry: They come in for the fan. They stand in front of the fan. They go home.
i wry: Final sale, I tell them. They bring it back and ask when the final sale ends.
[soda_jerk]
g bright: Egg cream? No egg, no cream. Don't ask me, ask Brooklyn.
g friendly: What flavor? We've got nine. Well, six and three colors.
i wry: Two straws, one malted. They've been here since lunch.
i weary: My right arm's twice the left. That's the vanilla. It's frozen solid.
[clerk]
g flat: Help you find something? I'll say yes, and then we'll both look.
g polite: Be right with you. I'm only counting.
i weary: Inventory. We're short one, or we're long eleven.
i dry: They ask if we have it in the back. The back's a wall.
[waiter]
g formal: One? Follow me. It's by the kitchen, but it's yours.
g dry: The fish is good today. I didn't say that yesterday.
i weary: Table nine wants the check. Table nine wanted a lot of things.
i wry: He sent back the water. In my whole life. The water.
[cook]
g gruff: Kitchen's hot, I'm hotter. Talk to the front.
g brisk: Out of the way or grab a plate.
i weary: Forty eggs an hour. I see them when I close my eyes.
i dry: They want it rare. They want it fast. They send it back rare.
[guard]
g flat: Sign in. Anywhere on the page. Nobody reads it.
g wary: You got business here, or just feet?
i dry: Eight hours watching a door. So far it's been honest.
i wry: Building's quiet at night. Too quiet. I sing.
i weary: They gave me a flashlight. The batteries are my responsibility.
[ticket_clerk]
g formal: Next window, please.
g friendly: Lost? Everybody's lost here. Information's by the clock.
i weary: They ask me what track. I say it's posted. They ask me where.
i dry: One way or round trip. You'd be surprised who has to think.
[bellhop]
g friendly: Any bags? Any at all? I'm paid by the bag.
g tired: Elevator's slow. Stairs are slower. Pick your poison.
i wry: Biggest suitcase I ever carried, smallest tip. I still think about it.
i proud: Thirty years. I know every guest by their shoes.
i wry: Convention in the ballroom. Thousand guests, ten tips.
[porter]
g easy: Mind the wet spot. It's all wet spot.
g gruff: Watch your back! Coming through with a trunk!
i weary: They pack like the ocean's rising. One weekend, five trunks.
i dry: Handle's always the first to go. Then my back.
[teller]
g formal: Good to see you. Deposit or withdrawal?
g dry: The pen's on a chain. We trust you with everything else.
i weary: Payday Friday. The line goes out the door, and so does the money.
i dry: I count other people's money all day. It never adds up to mine.
[manager]
g formal: I'm the manager. If it's a complaint, I'm the cousin.
g smooth: Is somebody taking care of you? Somebody will be. Shortly.
i low: Two called in sick. I saw them both at the ballgame.
i weary: Everybody wants the manager. Until they get him.
[usher]
g whispering: Aisle's on the left. So is the loose carpet.
g flat: It's half over. You can stay for the other half twice.
i weary: I've seen this one ninety times. He still opens the door.
i dry: Gum, mostly. Nine years with a flashlight, and it's mostly gum.
[nurse]
g brisk: Take a number. Sit where I can see you.
g kind: Are you hurt, or are you with somebody who is?
i weary: Two more hours. Then six more hours.
i dry: He says he fell. They all fell. It's a very slippery city.
[triage_nurse]
g brisk: Can you walk? Can you count to ten? Then you can wait.
g calm: Point to where it hurts. One place at a time.
i weary: Full moon, heat, and payday. All three. Of course.
[orderly]
g easy: Doors swing both ways. So keep to the right.
i dry: One wheel squeaks on every gurney. I think they order them that way.
[doctor]
g tired: Are you the ankle? No? Then who's the ankle?
i weary: Thirty hours. I just said good morning to a coat rack.
"""


# Lines for the older contexts, found short by cornersim.py (ten minutes at 23rd and Fifth, oversight 24 Dec 2026).
# "[pool.context]", then "emotion: text". Appended when missing; nothing already written is touched.
CORNER = """
[office.player_running]
dry: That's the fastest anybody's moved on this block since payday.
startled: Mind the coffee! That's a twenty-cent coffee!
wry: Whatever it is, it'll still be on your desk when you get there.
[office.brownout]
dry: No lights, no typewriters. I can finally hear myself hate it here.
nervous: Twenty-two flights. I left my purse up twenty-two flights.
[park.collision]
annoyed: Easy! I just got comfortable!
startled: Whoa! There's a whole park, and you picked my spot!
dry: Sure, go right through me. Everybody else does.
annoyed: My coffee! That was a warm one!
hurt: That's the bad knee. You found the bad knee.
[park.player_running]
dry: Lap two costs a quarter.
startled: What's chasing you? Is it coming this way?
wry: Slow down. The park's only a few blocks. You'll run out.
annoyed: Watch the cardboard! That's a bedroom!
dry: Everybody runs through. Nobody ever sits.
[park.brownout]
dry: Power's out. Makes no difference out here. Welcome to the neighborhood.
wry: Look at that. You can see a star. There's just the one.
low: All the windows went at once. Like somebody shut a book.
[park.greet]
friendly: Sit if you're sitting. This side gets the breeze.
dry: You look like somebody with a home. How is it?
[park.rain]
dry: Bench is wet. Other bench is wetter. I've checked them all.
[beat_cop.player_running]
dry: Whatever it is, it closes later than you think.
gruff: Slow it down before I have to run too. I hate running.
wry: Somebody better be giving away money.
[beat_cop.collision]
flat: That's one. I count.
gruff: Whole sidewalk, and you want my part of it.
dry: You apologize to the badge or to me? I take either.
[beat_cop.brownout]
weary: Every alarm on the avenue's ringing and none of them mean it.
gruff: Keep moving. Lights'll be back before my relief is.
[sro.brownout]
calm: Blackout. I've done three years of them. You get candles, you wait.
dry: No fan, no light, same rent.
[sro.player_running]
dry: Whatever you're late for, I was late for it first.
wry: There goes the most exercise this stoop's seen all year.
[commuter.brownout]
weary: The clock stopped. So I'm not late. Nobody can prove I'm late.
dry: They dimmed the whole city and still didn't lower the fare.
[hells_kitchen.brownout]
dry: Get the ice cream out of the icebox. Everybody eats. No arguing.
[deuce.brownout]
dry: Three features, no ending. I want a third of my dollar back.
[office.fear]
nervous: I work in Billing. I've never hurt anybody. On purpose.
hushed: Just walking. Just walking to work, past you, and away.
tense: Take the sidewalk. All of it. I'll use the gutter.
[park.complain]
weary: Somebody took my good cardboard. Refrigerator box. You can't get those.
dry: They water the grass at four in the morning. Guess who's on the grass.
[park.fear]
hushed: I'm asleep. I've been asleep the whole time.
nervous: Bench is yours. Both benches. I was leaving.
[sro.fear]
steady: Easy. I'm old and I'm in nobody's way.
[service.fear]
nervous: I just work here. I don't even like it here.
[service.complain]
weary: Double shift, one sandwich. You do the arithmetic.
[commuter.fear]
hushed: Don't look up. Read the paper. Read the shipping news.
nervous: I've got a train. I've got any train. I'm on it.
[passerby.fear]
nervous: I don't have anything. I barely have carfare.
hushed: Keep walking. Eyes on the sidewalk. Keep walking.
tense: That's the one. From before. Don't look.
shaken: Please. I'm only going to the corner.
nervous: You first. After you. Please.
hushed: Other side. Let's use the other side.
startled: Oh! No. No, no. Excuse me.
tense: I've got a whistle and I'm not proud.
shaken: My hands are up. Are my hands up?
[passerby.complain]
sour: This used to be a decent block. Around breakfast.
weary: Every week it's somebody. This week it's that one.
sour: I pay city tax for this. City tax!
dry: There goes the neighborhood. On foot.
weary: Ask anybody on this street who's been making trouble. Go on.
sour: Some people should come with a warning bell.
[passerby.wanted]
hushed: That's who they're after. Look at a window. Look at that window.
dry: Somebody's popular with the police department.
tense: Get in the doorway till it goes by.
[office.fear]
shaken: I'll take the long way. I love the long way.
nervous: I'm on my break. Nothing happens to people on their break.
hushed: Get behind the mailbox. It's federal property.
tense: Take the briefcase. It's a sandwich. It's all sandwich.
startled: I didn't see your face! I don't see faces!
[office.complain]
sour: We had one quiet week on this block. One.
weary: I'm asking for a transfer. Somewhere calm. Newark.
dry: The building sent a memo about people like that.
[sro.fear]
hushed: Inside. Everybody inside. Leave the chairs.
tense: I've been robbed by professionals. Be quick about it.
nervous: Don't start with me. I bruise if you look at me.
steady: Walk on by, now. Nobody here saw a thing.
[deuce.fear]
nervous: We're cool. We're all cool. I'm the coolest one here.
hushed: Get in the lobby. Buy a ticket. Any ticket.
startled: Hey, hey! I'm just waiting on the late show!
tense: Give that one room. All the room there is.
shaken: I'm walking away. This is me, walking away.
[deuce.complain]
sour: Now even the troublemakers got troublemakers.
dry: This block had a bad name before. Now it earned it.
[park.fear]
nervous: Take the blanket. It's got a history, but take it.
hushed: Quiet. Be a bush.
startled: Whoa! I'm up! I'm moving! I'm gone!
tense: Go around. The path goes around. Please go around.
shaken: I got one shoe and I'm leaving with it.
[park.complain]
sour: Man can't even be homeless in peace.
dry: Even the pigeons moved up a tree since that one came around.
[beat_cop.fear]
tense: Back up. Back up and keep those hands where they are.
nervous: Central, where's that car? Where's my car?
steady: Nobody needs to be a hero. That goes for me, too.
[garment.fear]
nervous: Take the coat! It's a sample! It's only got one sleeve!
hushed: Behind the rack. Breathe like a dress.
[hells_kitchen.fear]
tense: Not on this stoop. My mother sits on this stoop.
hushed: Upstairs. Lock it, then lock the other one.
[service.fear]
nervous: I carry bags. That's all I do. I carry bags.
hushed: Lock the side door. Quiet. Quiet with the keys.
tense: There's nothing in the till but buttons.
[service.complain]
sour: I sweep this walk twice a day. Twice. And look at it.
dry: Somebody ought to tell that one the block's closed.
[strip.fear]
hushed: Doorway. Now. Don't run, just be in the doorway.
nervous: I'm nobody's witness. Ask anybody. No, don't ask.
[neighbor.fear]
nervous: I'm calling my sister. She's calling everybody.
hushed: Inside. We'll do the plants tomorrow.
tense: I know your face now. No, I don't. I don't know it.
[neighbor.complain]
sour: The co-op board is going to hear about this. At length.
weary: Eleven years of meetings to get this block quiet. And then you.
[chelsea.fear]
hushed: Curtains. Close the curtains. Slowly.
nervous: I'm a retired cook. There's nothing in here but recipes.
tense: Go through the garden. The gate sticks. Kick it.
[shopper.fear]
hushed: Back in the store. Pretend we forgot something.
nervous: You can have the hat. It's returnable.
tense: We're from out of town! We're leaving! We're practically gone!
[commuter.fear]
tense: Next bus. Any bus. I don't care where it goes.
shaken: I'll walk to Jersey. People have walked to Jersey.
[wholesaler.fear]
nervous: Cash is in the back. The back's in Brooklyn.
tense: Pull the gate down. Pull it, pull it!
[plainclothes.fear]
tense: Easy. I'm on the job. Think about what that means.
nervous: Nobody told me about this one. Nobody tells me anything.
[park.fear]
hushed: Under the bench. Not that end. That end's taken.
nervous: I got eleven cents and a sandwich. You can have the eleven cents.
tense: Go on by. Go on. That's it. Go on by.
[park.complain]
weary: I moved here from the other park to get away from this.
sour: Trouble all day, and at night it wants my bench.
dry: You're bad for the property values. And I'm on the property.
[beat_cop.complain]
sour: I had a nice quiet post. I had it an hour ago.
weary: One more report and my pen quits before I do.
[service.brownout]
calm: Easy, folks. I've got one flashlight and a good memory.
"""


def parse(block):
    out, cur = {}, None
    for row in block.strip().splitlines():
        if row[0] == "[": cur = out.setdefault(row.strip("[]"), []); continue
        head, text = row.split(": ", 1); c, emo = head.split(" ", 1); cur.append((CTX[c], emo, text))
    return out


def main():
    err, seen, n = [], {}, 0
    files = {}
    for pool, lines in parse(CROWD).items():
        d = json.loads((B / f"{pool}.json").read_text())
        d["lines"] = [l for l in d["lines"] if l["context"] not in NEW]
        d["lines"] += [{"context": c, "emotion": e, "text": t} for c, e, t in lines]; files[pool] = d; n += len(lines)
    for row in CORNER.strip().splitlines():
        if row[0] == "[": pool, ctx = row.strip("[]").split("."); d = files.setdefault(pool, None) or json.loads((B / f"{pool}.json").read_text()); files[pool] = d; continue
        emo, text = row.split(": ", 1); n += 1
        if all(l["text"] != text for l in d["lines"]): d["lines"].append({"context": ctx, "emotion": emo, "text": text})
    shops = [{"context": f"{r}.{c}", "emotion": e, "text": t} for r, L in parse(SHOPS).items() for c, e, t in L]; n += len(shops)
    files["shops"] = {"id": "barks.shops", "core": False, "note": "People sim staffs in shops, lobbies and halls (npc.occupant.<role>). Context is \"<role>.<greet|idle|wanted|bruised|sharp|bad_driving>\". Speaker for the voice: npc.occupant.<role>. When a bag runs dry fall back to barks.service (staff) or barks.passerby (the public), plain context.", "lines": shops}
    for f in B.glob("*.json"):
        if f.stem in files: continue
        for l in json.loads(f.read_text())["lines"]: seen.setdefault(l["text"], f.stem)
    for p, d in files.items():
        for l in d["lines"]:
            if len(l["text"]) > 90: err.append(f"{p}: {len(l['text'])} chars: {l['text']}")
            if l["text"] in seen and seen[l["text"]] != p and l["context"].split(".")[-1] in CTX.values() and (p == "shops" or l["context"] in NEW): err.append(f"{p}: also in {seen[l['text']]}: {l['text']}")
            seen[l["text"]] = p
            if l["context"].split(".")[-1] in NEW and re.search(r"\b(sir|ma'am|mister|lady|chief|champ)\b", l["text"], re.I): err.append(f"{p}: genders the player? {l['text']}")
    print(f"bark_react: {n} lines, {len(err)} to look at"); [print(" ", e) for e in err]
    if "--check" not in sys.argv:
        for p, d in files.items(): (B / f"{p}.json").write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")


main()
