#!/usr/bin/env python3
"""Small street encounters that fill the side-content density gaps (oversight milestone, 3 Dec 2026).

narrative/tools/density.py maps the block grid; these 15 strangers sit on the corners a greedy cover picked, so that
from almost any block there is something to find within a two-minute walk. Reference: GTA V random events and
strangers (one odd problem on one corner, done in minutes) and RDR2's strangers (a person with a story, a small
choice, a world change you can see afterwards). Rules: 2–5 minutes, adults only, original, no fail states,
ignoring one is always fine. Discovery is silent (user decision); the trigger volume starts them.

Writes content/side/<key>.json (kind side, systemic), content/triggers/enc_<key>.json and content/dialogue/enc_*.json.
Pay, duration and start rows are exported to side_pay.py and side_start.py (PAY, START)."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"
OBJ_MAX, LINE_MAX, CHOICE_MAX = 40, 90, 40

DLG = {}


def L(sid, ctx, *lines):
    out = []
    for i, x in enumerate(lines):
        if isinstance(x, dict):
            out.append(x)
            continue
        sp, em, tx = x
        out.append({"id": f"l{i + 1}", "speaker": sp, "emotion": em, "text": tx})
    DLG[sid] = {"id": sid, "context": ctx, "lines": out}


def ch(*opts):
    return {"id": "c1", "choices": [{"text": t, "goto": g} for t, g in opts]}


def O(id, type, text, **kw):
    return dict({"id": id, "type": type, "text": text}, **kw)


ENC = []


def enc(key, title, at, time, objectives, *, money, minutes, reward, archetypes, where, systems, fills, mobile,
        acts=(1, 2, 3), once=True, heat=0, after=None, note=""):
    ENC.append(dict(key=key, title=title, at=at, time=time, objectives=objectives, money=money, minutes=minutes,
                    reward=reward, archetypes=archetypes, where=where, systems=systems, fills=fills, mobile=mobile,
                    acts=list(acts), once=once, heat=heat, after=after, note=note))


# ---------------------------------------------------------------- 1. Madison Square Park
SOL, SHL = "npc.chess_hustler", "npc.chess_shill"
L("dlg.enc_bench_mirror_1", "Madison Square Park, the chess tables by the Madison Ave side. Sol has lost six straight.",
  (SOL, "indignant", "Six games. Six! I'm seventy-one, not senile. Somebody's helping him."),
  (SOL, "low", "Every time he's stuck he looks over my shoulder. At the next bench. Look for me."))
L("dlg.enc_bench_mirror_2", "The woman on the next bench, a compact open in her hand, angled at Sol's board.",
  (SHL, "innocent", "It's a compact. A lady powders her nose. Is that a crime now?"),
  (SOL, "triumphant", "Powder, with the mirror on my rook? Thirty dollars back, the both of you."),
  (SOL, "warm", "Ten for you. Sit down sometime. I'll teach you to lose honest."))
enc("bench_mirror", "Mirror on the Next Bench", "E 24th St & Madison Ave", ["10:00", "19:00"], [
    O("o1", "dialogue", "The old man at the chess table", script="dlg.enc_bench_mirror_1"),
    O("o2", "photo", "Catch the mirror in her compact", subject=SHL, minScreenFraction=0.08,
      note="She flashes the board to the hustler every few moves; the compact glints. Auto-framing."),
    O("o3", "dialogue", "Show Sol the picture", script="dlg.enc_bench_mirror_2")],
    money=10, minutes=4, reward="$10 from Sol; a chess game at the park table any afternoon", archetypes=[SOL, SHL],
    where="Madison Square Park chess tables (E 24th St side)", systems=["photo mode", "parks"],
    fills="Madison Square Park, Madison Ave 22nd–27th", mobile="Photo with auto-framing; no timer.")

# ---------------------------------------------------------------- 2. Appellate courthouse
GLO, LAS = "npc.process_server", "npc.served_man"
L("dlg.enc_served_1", "E 27th St, by the courthouse steps. A process server with an envelope and a famous face.",
  (GLO, "fed up", "Every barber on Madison knows my face. He's in the second chair, half-shaved."),
  (GLO, "brisk", "Hand him this. Say his name. Say 'you've been served.' Then walk. Don't run."))
L("dlg.enc_served_2", "The barbershop on E 28th St. Herbert Lasko under a hot towel.",
  (LAS, "muffled", "Me? Herbert Lasko? Never heard of him. Who? Oh, for crying out loud."),
  (LAS, "resigned", "Finish the shave, Morrie. If I'm going to court, I'm going smooth."))
enc("served", "You've Been Served", "E 27th St & Madison Ave", ["09:00", "17:00"], [
    O("o1", "dialogue", "The process server's problem", script="dlg.enc_served_1"),
    O("o2", "goto", "The barbershop, E 28th & Madison", to="E 28th St & Madison Ave", radius=8),
    O("o3", "deliver", "Hand Lasko the envelope", item="item.summons", to="E 28th St & Madison Ave", radius=5),
    O("o4", "dialogue", "Hear Lasko out", script="dlg.enc_served_2")],
    money=15, minutes=3, reward="$15 (half her fee)", archetypes=[GLO, LAS], where="Courthouse steps, E 27th St; barbershop, E 28th St",
    systems=["interiors (barbershop)", "dialogue"], fills="Madison Ave 26th–29th", mobile="Walk-and-talk; no timer.")

# ---------------------------------------------------------------- 3. Importers' row
KWN = "npc.importer"
L("dlg.enc_tin_birds_1", "E 31st St. A split carton on the sidewalk; wind-up tin birds hopping toward the gutter.",
  (KWN, "frantic", "Two hundred wind-up birds! The carton split and somebody wound them all!"),
  (KWN, "frantic", "Don't let them reach the gutter. One bus wheel and that's my profit, flat."))
L("dlg.enc_tin_birds_2", "Mrs. Kwon counts birds back into a taped carton.",
  (KWN, "relieved", "Five back, one flat. Good enough. Take one home. It sings when it's wound."))
enc("tin_birds", "Tin Birds on Thirty-First", "E 31st St & Madison Ave", ["11:00", "18:00"], [
    O("o1", "dialogue", "The importer's split carton", script="dlg.enc_tin_birds_1"),
    O("o2", "goto", "Grab the birds before the gutter", to="E 31st St & Madison Ave", radius=35,
      collect={"item": "item.tin_bird", "count": 5, "radiusM": 35,
               "note": "Each bird hops about 1 m/s toward the curb; a car wheel flattens one (no fail, she just says so)."}),
    O("o3", "deliver", "Back in Mrs. Kwon's carton", item="item.tin_bird", to="E 31st St & Madison Ave", radius=6),
    O("o4", "dialogue", "Let the importer count them", script="dlg.enc_tin_birds_2")],
    money=8, minutes=3, reward="$8 and a tin bird for a lead's home", archetypes=[KWN],
    where="Importers' storefronts, E 31st St (novelty wholesale, the early Korean shops on 32nd)",
    systems=["pickups (proposed `collect`)", "traffic"], fills="Madison Ave 29th–33rd",
    mobile="Birds are big and slow; pickups snap within 1.5 m.",
    note="`collect` is proposed to gameplay; until it exists, run o2 as a plain goto.")

# ---------------------------------------------------------------- 4. The library
LIB, ATL = "npc.librarian", "npc.atlas_thief"
L("dlg.enc_overdue_1", "E 41st St, behind the library. A librarian in sensible shoes, out of breath.",
  (LIB, "aghast", "That man walked out with an 1898 city atlas under his raincoat. In July!"),
  (LIB, "pleading", "He's slow. He's eighty. Please don't hurt him. Please do hurry."))
L("dlg.enc_overdue_2", "Madison Ave. The old man stops at a bench, atlas open to page forty.",
  (ATL, "quiet", "My father engraved these plates. Page forty is our street. It's gone now."),
  ch(("Give it back. Visit it Tuesdays.", "l_b"), ("Tear out page forty. Go.", "l_k")),
  {"id": "l_b", "speaker": ATL, "emotion": "rueful", "text": "You're right. They keep it better than I would. Tuesdays, then.", "goto": "l_e"},
  {"id": "l_k", "speaker": ATL, "emotion": "grateful", "text": "One street. The library won't miss it. I'll miss it every day.", "goto": "l_e"},
  {"id": "l_e", "speaker": LIB, "emotion": "relieved", "text": "Here's a reader's card. The map room has old postcards nobody ever claims."})
enc("overdue", "Overdue Since 1898", "E 41st St & Madison Ave", ["10:00", "18:00"], [
    O("o1", "dialogue", "The librarian on the back steps", script="dlg.enc_overdue_1"),
    O("o2", "chase", "Catch the man with the atlas", target=ATL, catchDistanceM=3, finish="talk", lawful=True,
      note="He shuffles; the chase is a walk through lunch crowds. No tackle: closing in starts o3."),
    O("o3", "dialogue", "Hear the thief out, with the librarian", script="dlg.enc_overdue_2")],
    money=0, minutes=3, reward="A reader's card: marks 3 of Hollis's postcards on the map", archetypes=[LIB, ATL],
    where="Behind the main library, E 41st St to Madison Ave", systems=["chase (walking)", "choice"],
    fills="Madison Ave 39th–43rd, 5th Ave at the library", mobile="A walking chase; no timer, no tackle.")

# ---------------------------------------------------------------- 5. Sixth Ave photo lofts
RAE, LAZ = "npc.photo_assistant", "npc.fashion_photographer"
L("dlg.enc_strobe_kit_1", "W 23rd St & 6th Ave. A photo assistant beside a steel strobe case and a loft door.",
  (RAE, "desperate", "Lazlo fired the grip. On a roof. With the light going. Can you carry forty pounds?"))
L("dlg.enc_strobe_kit_2", "The loft roof. A model (adult) in a summer coat against the water tanks.",
  (LAZ, "imperious", "Higher. Higher! Stop. You, whoever you are. You hold light like a priest."),
  (RAE, "grinning", "He means thank you. Twenty dollars. Look for us in the September issue."))
enc("strobe_kit", "Lights for Hire", "W 23rd St & 6th Ave", ["14:00", "20:00"], [
    O("o1", "dialogue", "The assistant and the strobe case", script="dlg.enc_strobe_kit_1"),
    O("o2", "deliver", "Strobe case up to the loft roof", item="item.strobe_case", to="W 23rd St & 6th Ave", radius=10,
      note="Five flights of loft stairs, then a roof hatch. Carrying is walk-only."),
    O("o3", "wait", "Hold the reflector on her", seconds=20,
      note="Keep the bounce on the model: hold the stick toward the gold glow on her face; drifting only slows the count."),
    O("o4", "dialogue", "The photographer's verdict", script="dlg.enc_strobe_kit_2")],
    money=20, minutes=4, reward="$20; the September magazine shows up on newsstands", archetypes=[RAE, LAZ],
    where="Photo lofts, 6th Ave in the low 20s", systems=["rooftops", "carrying"], fills="6th Ave 22nd–25th",
    mobile="The reflector hold is forgiving: drift slows the count, never resets it.")

# ---------------------------------------------------------------- 6. A ghost sign
AUG = "npc.sign_painter"
L("dlg.enc_ghost_sign_1", "W 25th St & 6th Ave, night. An old sign painter on a rope stage against a faded brick ad.",
  (AUG, "fond", "Nineteen twenty-eight I painted this wall. Thom's Shoe Polish. It's fading on me."),
  (AUG, "conspiratorial", "No permit. Just love. Watch the corner. Radio car comes, you whistle."))
L("dlg.enc_ghost_sign_2", "The wall is bright again: THOM'S SHOE POLISH · A SHINE FOR EVERY MAN.",
  (AUG, "satisfied", "There. Thom's is back. Nobody's sold that polish since Hoover. Doesn't matter."))
enc("ghost_sign", "Ghost Sign", "W 25th St & 6th Ave", ["21:00", "03:00"], [
    O("o1", "dialogue", "The painter on the rope stage", script="dlg.enc_ghost_sign_1"),
    O("o2", "wait", "Keep watch while he paints", seconds=20,
      watch={"event": "a radio car turns onto 25th", "prompt": "whistle (context button)", "at": [6, 13],
             "onMissed": "Augie freezes on the rope; the car's spotlight sweeps past him. Comic, never a fail."}),
    O("o3", "dialogue", "Talk to the painter about the wall", script="dlg.enc_ghost_sign_2")],
    money=10, minutes=3, reward="$10, and the wall stays repainted for the rest of the game", archetypes=[AUG],
    where="A brick party wall over a 6th Ave parking lot, W 25th St", systems=["police (avoid)", "world change"],
    fills="6th Ave 24th–27th", mobile="Two whistle prompts with long windows.",
    after={"what": "The wall ad over the W 25th St lot is bright: THOM'S SHOE POLISH · A SHINE FOR EVERY MAN.", "owner": "engine"},
    note="Thom's Shoe Polish is invented.")

# ---------------------------------------------------------------- 7. Millinery blocks
DOM = "npc.milliner"
L("dlg.enc_hat_wind_1", "W 39th St, the millinery blocks. A gust has just taken a sample hat off a milliner's hand.",
  (DOM, "shrieking", "My sample! Down Sixth, over a cab! The Chicago buyer sees it at four!"))
L("dlg.enc_hat_wind_2", "The showroom door. Mrs. Dombrowski turns the hat in the light.",
  (DOM, "relieved", "Not a crease. You've got a milliner's hands. Ten dollars, and come back for a hat."))
L("dlg.enc_hat_wind_3", "W 38th & 6th Ave, a food cart. The hat sits on the bread rolls.",
  ("npc.cart_vendor", "deadpan", "Lady's hat? Came in like a pigeon. Landed on the rolls."),
  ("npc.cart_vendor", "deadpan", "Take it. I was about to put mustard on it."))
enc("hat_wind", "Hat in the Wind", "W 39th St & 6th Ave", ["10:00", "18:00"], [
    O("o1", "dialogue", "A milliner's shriek", script="dlg.enc_hat_wind_1"),
    O("o2", "goto", "It blew south. Try the cart on 38th", to="W 38th St & 6th Ave, NW corner", radius=8,
      note="The hat is never seen flying (nothing draws that): it came down on a food cart a block south."),
    O("o2b", "dialogue", "The man at the cart", script="dlg.enc_hat_wind_3", onComplete={"items": ["item.sample_hat"]}),
    O("o3", "deliver", "The hat back to the showroom", item="item.sample_hat", to="W 39th St & 6th Ave", radius=8),
    O("o4", "dialogue", "Give the milliner her hat", script="dlg.enc_hat_wind_2")],
    money=10, minutes=2, reward="$10", archetypes=[DOM, "npc.cart_vendor"], where="Millinery showrooms, W 38th–39th St",
    systems=["street vendors"], fills="6th Ave 37th–40th, the west side of Bryant Park",
    mobile="One short walk and back; no timer.")

# ---------------------------------------------------------------- 8. Garment showroom
CAR = "npc.fit_model"
L("dlg.enc_lost_shoe_1", "W 37th St & 6th Ave. A fit model (adult) in one shoe on the showroom steps.",
  (CAR, "panicked", "I left a shoe somewhere between Seventh and here. The buyers sit in four minutes."),
  (CAR, "panicked", "The freight elevator at the Seventh Ave end. It ate my shoe. It eats everything."))
L("dlg.enc_lost_shoe_2", "The seventh-floor showroom door, buyers' voices inside.",
  (CAR, "breathless", "You're a saint. A sweaty saint. Ten dollars, and they never saw me barefoot."))
enc("lost_shoe", "Four Minutes to the Showing", "W 37th St & 6th Ave", ["09:00", "17:00"], [
    O("o1", "dialogue", "The model with one shoe", script="dlg.enc_lost_shoe_1"),
    O("o2", "goto", "The freight elevator, 37th & 7th", to="W 37th St & 7th Ave", radius=10, pickup="item.showroom_shoe"),
    O("o3", "deliver", "Shoe to the seventh-floor showroom", item="item.showroom_shoe", to="W 37th St & 6th Ave", radius=8,
      softTimerS=240, note="Soft timer: late still pays $5 and a different line is not needed; she just runs in."),
    O("o4", "dialogue", "Give the model her shoe", script="dlg.enc_lost_shoe_2")],
    money=10, minutes=4, reward="$10 ($5 if late)", archetypes=[CAR], where="Garment showrooms, W 37th St, 6th–7th Aves",
    systems=["garment district crowds", "freight elevators"], fills="W 36th–38th St between 6th and 7th",
    mobile="Soft timer only changes the pay.")

# ---------------------------------------------------------------- 9. The cartoonist
FEL = "npc.cartoonist"
L("dlg.enc_caption_1", "A hotel bar off W 44th St. A magazine cartoonist with a drawing and no words.",
  (FEL, "stuck", "The magazine wants a caption by six. I've got a drawing and no words."),
  (FEL, "stuck", "Two pigeons on a ledge over Times Square. Go listen to people. People are funny."))
L("dlg.enc_caption_2", "Back at the bar. Felix uncaps a pen.",
  (FEL, "hopeful", "Well? What did the city say?"),
  ch(("'It's cheaper than Jersey.'", "l_a"), ("'We're not lost. We're downtown.'", "l_b"), ("'Ask him. He's from here.'", "l_c")),
  {"id": "l_a", "speaker": FEL, "emotion": "delighted", "text": "Cheaper than Jersey. The whole city in four words. Sold.", "goto": "l_e"},
  {"id": "l_b", "speaker": FEL, "emotion": "delighted", "text": "Not lost, downtown. My editor will pretend to hate it. Sold.", "goto": "l_e"},
  {"id": "l_c", "speaker": FEL, "emotion": "delighted", "text": "Nobody's from here. That's the joke. They'll get it. Sold.", "goto": "l_e"},
  {"id": "l_e", "speaker": FEL, "emotion": "warm", "text": "Fifteen dollars. Look for it in the Ticker's Sunday magazine."})
OVH1 = [["npc.holiday_stroller", "We're not lost, Harold. We're downtown. This is downtown."],
        ["npc.evening_commuter", "Forty dollars a month for a room. It's cheaper than Jersey."]]
OVH2 = [["npc.shopper", "Ask him. He's from here. Excuse me, are you from here?"],
        ["npc.evening_commuter", "Nobody's from here. Everybody's from somewhere else."]]
enc("caption", "Caption Wanted", "W 43rd St & 6th Ave", ["12:00", "22:00"], [
    O("o1", "dialogue", "The cartoonist at the bar", script="dlg.enc_caption_1"),
    O("o2", "goto", "Listen in at Times Square", to="W 43rd St & Broadway", radius=25, overheard=OVH1),
    O("o3", "goto", "Listen at the 42nd St bus stop", to="W 42nd St & 6th Ave", radius=20, overheard=OVH2),
    O("o4", "dialogue", "Pick the caption", script="dlg.enc_caption_2")],
    money=15, minutes=4, reward="$15; the cartoon runs in the Ticker's Sunday magazine", archetypes=[FEL],
    where="A hotel bar off W 44th St; Times Square; 6th Ave at 42nd", systems=["overheard lines", "choice"],
    fills="W 42nd–44th St, 6th Ave to 5th", mobile="Overheard lines play when you are close; subtitles carry them.")

# ---------------------------------------------------------------- 10. Ninth Ave butchers
BUT = "npc.butcher"
L("dlg.enc_side_of_beef_1", "W 43rd St & 9th Ave, early. A butcher at the back of a double-parked meat truck.",
  (BUT, "urgent", "Meter maid's on Forty-Fourth and my truck's double-parked. Grab a side. Legs!"))
L("dlg.enc_side_of_beef_2", "The butcher's walk-in cooler. Sawdust on the floor.",
  (BUT, "impressed", "Two hundred pounds and you didn't drop it. Five dollars, and a steak for the road."))
enc("side_of_beef", "Side of Beef", "W 43rd St & 9th Ave", ["06:00", "11:00"], [
    O("o1", "dialogue", "The butcher's truck", script="dlg.enc_side_of_beef_1"),
    O("o2", "deliver", "Carry the side of beef to the cooler", item="item.side_of_beef", to="W 43rd St & 9th Ave", radius=6,
      softTimerS=90, note="Carry is walk-only, a slow sway. Late: the meter maid tickets the truck and he laughs it off."),
    O("o3", "dialogue", "Talk to the butcher in the cooler", script="dlg.enc_side_of_beef_2")],
    money=5, minutes=2, reward="$5 and a steak (heals fully)", archetypes=[BUT], where="Ninth Ave butchers and grocers, W 43rd St",
    systems=["carrying", "traffic police"], fills="9th Ave 41st–44th, the north-west corner",
    mobile="Soft timer; carrying never drops the load.")

# ---------------------------------------------------------------- 11. The High Line
PRY = "npc.rail_buff"
L("dlg.enc_high_line_1", "W 30th St & 10th Ave, under the elevated freight line. A retired conductor with a camera he can't use up there.",
  (PRY, "wistful", "Thirty-one years I conducted on that line. One train a week now. Today's the day."),
  (PRY, "wistful", "My knees won't do the ladder. Get up there and catch her coming round the bend."))
L("dlg.enc_high_line_2", "Back at the foot of the ladder. Pryce holds the camera like a hymnal.",
  (PRY, "moved", "Look at her. Three boxcars and a caboose. They'll tear it down someday. Not today."))
enc("high_line", "Freight on the High Line", "W 30th St & 10th Ave", ["07:00", "19:00"], [
    O("o1", "dialogue", "The old conductor", script="dlg.enc_high_line_1"),
    O("o2", "goto", "Up the ladder to the trestle", to="W 30th St & 10th Ave", radius=6,
      traversal=[{"move": "ladder", "at": "a maintenance ladder up a steel column", "marker": "tv.hl_w30_ladder"}]),
    O("o3", "photo", "Photograph the freight train", subject="prop.freight_train", minScreenFraction=0.2,
      note="Three boxcars and a caboose roll past at walking pace; weeds between the rails."),
    O("o4", "dialogue", "Show Mr. Pryce", script="dlg.enc_high_line_2")],
    money=10, minutes=4, reward="$10; the print hangs in the Corwin lobby afterwards", archetypes=[PRY],
    where="The elevated freight line (the High Line) over W 30th St at 10th Ave", systems=["climbing", "photo mode"],
    fills="10th Ave 28th–32nd (west edge)", mobile="One ladder; the train is slow and big.",
    after={"what": "A framed print of the freight train behind the Corwin desk.", "owner": "interiors"},
    note="The High Line is a real place kept as itself (user: keep iconic real places). In 1974 it still carried the odd train.")

# ---------------------------------------------------------------- 12. The cab garage
BEN = "npc.cab_mechanic"
L("dlg.enc_runaway_cab_1", "After the cab is stopped. The night mechanic jogs up, wiping his hands.",
  (BEN, "winded", "Handbrake's been shot since Easter. I told 'em. Nobody listens to the night man."),
  (BEN, "sly", "Want a job? No? Then here's ten, and you never saw this. The fleet boss neither."))
enc("runaway_cab", "Nobody at the Wheel", "W 33rd St & 10th Ave", ["18:00", "05:00"], [
    O("o1", "enter_vehicle", "Jump in the rolling cab", vehicle="vehicle_role.cab",
      barks=[[BEN, "Stop that cab! There's nobody in it!"]],
      note="An empty fleet cab rolls out of the garage and down W 33rd St at a jog, toward 10th Ave traffic."),
    O("o2", "deliver", "Drive it back into the garage", to="W 33rd St & 10th Ave", radius=8),
    O("o3", "dialogue", "Talk to the night mechanic", script="dlg.enc_runaway_cab_1")],
    money=10, minutes=2, reward="$10", archetypes=[BEN], where="A fleet cab garage, W 33rd St near 10th Ave",
    systems=["vehicles", "traffic"], fills="10th Ave 31st–34th (west edge)",
    mobile="The cab rolls slower than a sprint and stops itself at the curb if you miss it.")

# ---------------------------------------------------------------- 13. The doorman
CLA, VIS = "npc.doorman", "npc.plumber_visitor"
L("dlg.enc_doorman_1", "W 24th St & 9th Ave, the big Chelsea apartment block. A doorman with a racing form.",
  (CLA, "pleading", "Watch my door. Five minutes. I've got two dollars on the fourth at Belmont."),
  (CLA, "pleading", "Smile at the tenants. Nobody comes in who doesn't belong. You'll know."))
L("dlg.enc_doorman_2", "A man in coveralls, no toolbox, heading for the lobby.",
  (VIS, "breezy", "I'm the plumber. Twelve-C. Tub's overflowing. You want a flood?"),
  ch(("No toolbox, no plumber.", "l_s"), ("Go on up. Quick.", "l_l")),
  {"id": "l_s", "speaker": VIS, "emotion": "caught", "text": "It's in the van. Forget it. Forget the whole thing."},
  {"id": "l_e1", "speaker": CLA, "emotion": "rueful", "text": "Came fourth. Story of my life. Quiet out here? Good.", "goto": "l_end"},
  {"id": "l_l", "speaker": VIS, "emotion": "breezy", "text": "Thanks, pal."},
  {"id": "l_e2", "speaker": CLA, "emotion": "dawning", "text": "A plumber? Twelve-C has a shower. Nobody in Twelve-C has a tub. Oh, brother."},
  {"id": "l_end", "speaker": CLA, "emotion": "resigned", "text": "Here's two bucks anyway. Don't tell the super."})
enc("doorman", "Mind the Door", "W 24th St & 9th Ave", ["17:00", "23:00"], [
    O("o1", "dialogue", "The doorman's racing form", script="dlg.enc_doorman_1"),
    O("o2", "wait", "Mind the door", seconds=40,
      note="Tenants come and go (barks.service); hold the door with the context button for a tip. The 'plumber' walks up as the wait ends."),
    O("o3", "dialogue", "Question the plumber with no toolbox", script="dlg.enc_doorman_2")],
    money=2, minutes=3, reward="$2 and the tenants' tips", archetypes=[CLA, VIS], where="A big Chelsea apartment block, W 24th St & 9th Ave",
    systems=["choice", "tips"], fills="9th Ave 23rd–26th", mobile="No timer; a single choice.")

# ---------------------------------------------------------------- 14. The laundromat
WAL, DAN = "npc.laundry_customer", "npc.laundry_swapper"
L("dlg.enc_wrong_bag_1", "A laundromat at W 22nd St & 10th Ave. A big man holding a bag of sequins.",
  (WAL, "aggrieved", "I got a bag of sequins and tights. Somewhere a dancer's got my bowling shirts."),
  (WAL, "pleading", "She went toward Twenty-Third. Red scarf. Please. League night's at eight."))
L("dlg.enc_wrong_bag_2", "The W 23rd St bus stop. A dancer (adult) with a red scarf and the wrong bag.",
  (DAN, "amused", "These are his? 'Tenth Avenue Pinbusters.' I was going to wear one to class."),
  (DAN, "amused", "Tell him the sequins need cold water. And he's got great taste in shirts."))
enc("wrong_bag", "Wrong Bag", "W 22nd St & 10th Ave", ["08:00", "22:00"], [
    O("o1", "dialogue", "The man with the sequins", script="dlg.enc_wrong_bag_1"),
    O("o2", "goto", "Catch her at the 23rd St bus stop", to="W 23rd St & 10th Ave", radius=15),
    O("o3", "dialogue", "Swap the bags", script="dlg.enc_wrong_bag_2"),
    O("o4", "deliver", "Bowling shirts back to the laundromat", item="item.laundry_bag", to="W 22nd St & 10th Ave", radius=8)],
    money=5, minutes=3, reward="$5 and a 'Pinbusters' bowling shirt (outfit)", archetypes=[WAL, DAN],
    where="A laundromat, W 22nd St & 10th Ave; the 23rd St bus stop", systems=["outfits"], fills="10th Ave 22nd–25th (south-west corner)",
    mobile="Two short walks.")

# ---------------------------------------------------------------- 15. The Empire State
DES = "npc.proposer"
L("dlg.enc_ring_grate_1", "E 33rd St, a block from the Empire State. A man on his knees over a subway grate.",
  (DES, "stricken", "She's on the eighty-sixth floor. The ring's down there. Under a subway grate."),
  (DES, "stricken", "Gum on a string. My uncle fished tokens that way. Chew fast, please."))
L("dlg.enc_ring_grate_2", "The ring, gummy, in his palm.",
  (DES, "giddy", "You're a genius. A sticky genius. Wish me luck. No, don't come up. Yes, come up."))
enc("ring_grate", "Ring Down the Grate", "E 33rd St & Madison Ave", ["11:00", "22:00"], [
    O("o1", "dialogue", "The man at the grate", script="dlg.enc_ring_grate_1"),
    O("o2", "goto", "Gum from the newsstand, 34th & 5th", to="W 34th St & 5th Ave", radius=10, pickup="item.chewing_gum"),
    O("o3", "wait", "Fish out the ring", seconds=15,
      note="Hold steady over the grate; a passing train shakes the string (the count pauses, never resets)."),
    O("o4", "dialogue", "Give the man his ring", script="dlg.enc_ring_grate_2")],
    money=10, minutes=3, reward="$10, and a wedding invitation in the mail later (Act 3 postcard)", archetypes=[DES],
    where="E 33rd St & Madison Ave, a block from the Empire State", systems=["subway grates", "fine control (forgiving)"],
    fills="Madison Ave 32nd–35th", mobile="The fishing hold pauses, never resets.")

# ---------------------------------------------------------------- archetypes (written by build_archetypes.py)
ARCH = [
 (SOL, "Sol, chess hustler (71): cardigan in July, a chess clock, a cigar he never lights."),
 (SHL, "The hustler's partner (40s): sunglasses, a compact mirror, a paperback she never turns."),
 (GLO, "Gloria, process server (40s): raincoat, a stack of manila envelopes, sensible shoes."),
 (LAS, "Herbert Lasko (50s): half-shaved, hot towel, barber chair."),
 (KWN, "Mrs. Kwon, novelty importer (50s): smock over a good blouse, a clipboard, packing tape."),
 (LIB, "Librarian (40s): cardigan, glasses on a chain, flat shoes made for running after all."),
 (ATL, "The atlas man (80): raincoat in July, a cane, an 1898 atlas held like a family Bible."),
 (RAE, "Rae, photo assistant (20s): light meter on a cord, gaffer tape on her wrist."),
 (LAZ, "Lazlo, fashion photographer (50s): silk scarf, a 35mm camera, contempt for clouds."),
 (AUG, "Augie, sign painter (70s): paint-spattered overalls, a mahl stick, a rope stage."),
 (DOM, "Mrs. Dombrowski, milliner (60s): pins in her lapel, a measuring tape round her neck."),
 (CAR, "Carla, fit model (27): a sample dress, one shoe, a garment-district pace."),
 (FEL, "Felix, magazine cartoonist (50s): ink on his cuffs, a sketch pad, a rye on the bar."),
 (BUT, "Butcher (50s): white coat stained pink, a paper hat, forearms like hams."),
 (PRY, "Mr. Pryce, retired freight conductor (70s): railroad cap, bad knees, a box camera."),
 (BEN, "Benny, night mechanic at a fleet garage (40s): coveralls, a trouble light."),
 (CLA, "Clarence, doorman (60s): braided cap, white gloves, a racing form in his pocket."),
 (VIS, "The 'plumber' (30s): clean coveralls, no toolbox, too friendly."),
 (WAL, "Walt (40s): big, gentle, a bag of somebody else's sequins."),
 (DAN, "A dancer (adult, 20s): red scarf, dance bag, leg warmers over her arm."),
 (DES, "Desmond (30s): his good suit, a ring box with no ring in it, on his knees by a grate."),
]

ITEMS = [("item.summons", "A summons in a manila envelope"), ("item.tin_bird", "Wind-up tin bird"),
         ("item.strobe_case", "Steel strobe case (40 lb)"), ("item.sample_hat", "Milliner's sample hat"),
         ("item.showroom_shoe", "A fit model's shoe"), ("item.side_of_beef", "Side of beef (200 lb)"),
         ("item.laundry_bag", "A bag of bowling shirts"), ("item.chewing_gum", "Pack of chewing gum")]

# ---------------------------------------------------------------- Hollis's postcards: 20 placed (were "hidden" with no spots)
# The first 9 close the single-block gaps the strangers leave; the rest go to the thinnest blocks. Walter Hollis,
# galley cook, Baltimore, 1918-64 (content/cast/secondary.json). One sentence of his voice per card; the last answers 'shipmate'.
PC = [
 ("W 43rd St, 7th–8th Ave", "In the used-paperback bin outside a newsstand", "Liverpool", 1918, "Shipped out and seasick. Cook says I've got the hands for bread. Mama, I'm a baker now."),
 ("E 44th St, 5th–Madison Ave", "In a hotel lobby's writing desk, under the blotter", "Marseille", 1921, "They put garlic in everything here. Now I put garlic in everything. Sorry, crew."),
 ("W 40th St, 7th–8th Ave", "Behind the brushes at a shoeshine stand by the bus terminal", "Buenos Aires", 1923, "Danced a tango with a lady twice my size. Lost a shoe. Kept the memory. Fair trade."),
 ("W 36th St, 9th–10th Ave", "Under a pawnshop's glass counter, with the old watches", "Yokohama", 1926, "The whole town's new since the quake. Folks here bow to the cook. I could get used to it."),
 ("W 34th St, 9th–10th Ave", "In a box of old charts at a ship-chandler's junk shop", "Cape Town", 1928, "Table Mountain wears a cloud like a tablecloth. Even the mountains set a table here."),
 ("W 32nd St, 5th–6th Ave", "In a fence's shoebox marked MISC. PAPER", "Valparaíso", 1930, "Ninety-nine hills and every one has stairs. My knees send their regards."),
 ("W 27th St, 6th–7th Ave", "In a furrier's window, tucked behind a mink stole", "Bombay", 1932, "Made a curry that made the chief engineer cry. Happy tears, he says."),
 ("W 25th St, 8th–9th Ave", "On the corkboard of a seamen's reading room", "Shanghai", 1934, "Bought a jade cat for luck. The bosun bought two. Still unlucky. Proves something."),
 ("W 25th St, 6th–7th Ave", "A bookmark in a hotel lobby's lending shelf", "Naples", 1936, "A man here sings to his fish before he sells them. The fish don't mind. Neither did I."),
 ("Broadway & W 32nd St", "In the shipping-news rack at Hollis's own newsstand", "Oslo", 1937, "Sun's up at midnight. Baked bread at three in the morning and called it breakfast."),
 ("loc.poole_shine", "In Earl's tin of polishing rags", "Murmansk", 1942, "Convoy made it. Not all of it. I fed the ones who did. That's my war, and it's enough."),
 ("W 41st St, 9th–10th Ave", "In a jukebox's song-card slot at a Ninth Ave bar", "Algiers", 1943, "Oranges big as your fist. Hid a crate under the flour. Don't tell the captain."),
 ("W 29th St, 9th–10th Ave", "Taped under a bench in a church courtyard", "Manila", 1945, "War's over. The whole port sang. I sang too. I can't sing. Nobody minded."),
 ("E 38th St, 5th–Madison Ave", "In a rare-book dealer's 25-cent box", "Rotterdam", 1947, "They're putting the city back brick by brick. I carried bricks. Good bread here."),
 ("E 26th St, Madison–Park Ave", "In the lost-and-found at an insurance tower's lobby desk", "Lagos", 1949, "Market women here could run the Navy. Sold me a pot I didn't need. Best pot I own."),
 ("W 22nd St, 6th–7th Ave", "On a diner's POSTCARDS FROM OUR CUSTOMERS wall, crooked", "Pusan", 1951, "Another war, another galley. The men eat fast and don't complain. I complain for them."),
 ("W 39th St, 6th–7th Ave", "In a button wholesaler's drawer of oddments", "Honolulu", 1953, "Swam in water warm as soup. First time I ever got in the soup on purpose."),
 ("W 24th St, 5th–6th Ave", "In a stamp dealer's approvals book", "Piraeus", 1956, "Old men play backgammon on the dock like their lives depend on it. Maybe they do."),
 ("W 31st St & 8th Ave", "Behind a loose brass plate at the foot of the post office steps", "Havana", 1958, "Music on every corner and a storm in the air. Glad we sailed when we did."),
 ("E 33rd St, Madison–Park Ave", "In a Murray Hill antique shop's sea chest", "Baltimore", 1964, "Home port, last voyage. Whoever finds these: you're my shipmate now. That's how it works."),
]
POSTCARDS = [{"id": f"postcard.hollis_{i + 1:02d}", "at": at, "hiding": h, "port": port, "year": y, "line": ln,
              "speaker": "char.walter_hollis", "item": "item.hollis_postcard", "glint": "close range (RDR2-style collectible glint, 6 m)"}
             for i, (at, h, port, y, ln) in enumerate(PC)]
READER_CARD_REVEALS = ["postcard.hollis_14", "postcard.hollis_18", "postcard.hollis_20"]   # side.overdue reward

PAY = {e["key"]: (e["money"], e["minutes"], e["heat"], "Small stranger (density pass): " + e["reward"]) for e in ENC}
START = {e["key"]: ("auto", e["at"]) for e in ENC}


def write():
    for sid, d in DLG.items():
        for l in d["lines"]:
            if "text" in l: assert len(l["text"]) <= LINE_MAX, (sid, l["text"])
            for c in l.get("choices", []): assert len(c["text"]) <= CHOICE_MAX, (sid, c["text"])
        (C / "dialogue" / f"{sid.split('.', 1)[1]}.json").write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
    for i, e in enumerate(ENC):
        for o in e["objectives"]:
            assert len(o["text"]) <= OBJ_MAX, o["text"]
            for sp, tx in o.get("overheard", []) + o.get("barks", []):
                assert len(tx) <= LINE_MAX, tx
        assert 2 <= e["minutes"] <= 5, e["key"]
        sid = f"mission.side_{e['key']}"
        spec = {"id": sid, "kind": "side", "title": e["title"], "number": None, "leads": ["any"], "acts": e["acts"],
                "objectives": e["objectives"], "fail": [], "checkpoints": [e["objectives"][1]["id"]],
                "rewards": {"text": e["reward"], "money": e["money"], "payNote": ""}, "where": e["where"], "systems": e["systems"],
                "mobile": e["mobile"], "rank": 70 + i, "slice": False, "durationMin": e["minutes"], "heat": e["heat"],
                "systemic": True, "stranger": True, "archetypes": e["archetypes"],
                "density": {"fills": e["fills"], "tool": "narrative/tools/density.py"},
                "reference": "GTA V random events / strangers; RDR2 strangers (short, a person with a story, ignorable)."}
        if e["after"]: spec["after"] = e["after"]
        if e["note"]: spec["note"] = e["note"]
        (C / "side" / f"{e['key']}.json").write_text(json.dumps(spec, ensure_ascii=False, indent=2) + "\n")
        trig = {"id": f"trigger.enc_{e['key']}", "volume": {"at": e["at"], "radius": 60},
                "when": {"flags": [], "time": e["time"], "weather": ["any"], "notDuringMission": True, "minActs": min(e["acts"])},
                "once": e["once"], "cooldownMin": 0,
                "do": [{"type": "encounter", "spec": sid, "systemic": True,
                        "note": "Small stranger (density pass, 3 Dec 2026). Starts when the player walks within 60 m in the time window; "
                                "the NPC calls out (first line as a bark). Walking away for 150 m ends it with no penalty and it can fire again."}]}
        (C / "triggers" / f"enc_{e['key']}.json").write_text(json.dumps(trig, ensure_ascii=False, indent=2) + "\n")
    (C / "collectibles").mkdir(exist_ok=True)
    for p in POSTCARDS: assert len(p["line"]) <= LINE_MAX, p["line"]
    (C / "collectibles" / "hollis_postcards.json").write_text(json.dumps({
        "_note": "Hollis's 20 postcards (side.hollis_postcards). Placed by the density pass (narrative/tools/density.py, 3 Dec 2026): "
                 "the first 9 fill single-block gaps. Each card shows the port, the year and one sentence (subtitle, his voice if audio "
                 "records it). Pick-up gives item.hollis_postcard; bring them to Odessa in the Corwin lobby. The reader's card from "
                 "side.overdue marks the three in readerCardReveals.",
        "readerCardReveals": READER_CARD_REVEALS, "spots": POSTCARDS}, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    write()
    import side_pay  # noqa: F401  (prices, start blocks and discovery for the new specs)
    print(len(ENC), "strangers;", len(DLG), "dialogue scripts")
