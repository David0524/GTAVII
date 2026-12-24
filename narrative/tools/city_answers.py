#!/usr/bin/env python3
"""The city answers the player the next day (oversight, 24 Dec): a short newspaper item and an overheard exchange after a
public mission and after a big deed. Writes content/next_day.json, content/dialogue/amb_next_*.json, and the new
kinds in content/ui/news_templates.json (officer, shop_wrecked, shop_robbed, hero, fire, crash).
  city_answers.py [--check]
Items never say who did it: the paper doesn't know. Talk never tells the player's secret, only what the street saw."""
import json, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
V = {"sro_resident": ("woman", "older"), "stoop_husband": ("man", "adult"), "passerby_witness": ("man", "adult"), "florist_wholesaler": ("man", "adult"), "bookie_runner": ("man", "adult"),
     "fur_worker": ("man", "adult"), "night_watchman": ("man", "older"), "token_clerk": ("woman", "adult"), "subway_rider": ("man", "adult"), "truck_driver": ("man", "adult"), "penn_porter": ("man", "older"),
     "office_cleaner": ("woman", "adult"), "evening_commuter": ("man", "adult"), "shopper": ("woman", "adult"), "cab_driver": ("man", "adult"), "lunch_counter_regular": ("man", "older"), "garment_cutter": ("man", "older"), "cart_vendor": ("man", "adult"), "stoop_wife": ("woman", "adult"), "deuce_crowd": ("man", "adult"), "chelsea_stoop": ("woman", "adult")}
# mission | needs flag | head | body || corner | hours | who : line // who : line
M = """
dusk_on_broadway | | Clerk stops hotel holdup | An armed man walked into a W 31st St hotel Friday night and left without the cash drawer or his dignity. The night clerk, new on the job, gave no interview. A resident in slippers gave several. || W 31st St & Broadway | 08:00-20:00 | sro_resident : Walked in with a gun. Went out without it. // passerby_witness : Who's on nights there? // sro_resident : Somebody who stays.
hack | | Fare flees cab, doesn't get far | A cab driver's stolen cash box was back in his cab within minutes Monday after a chase on foot near W 41st St. The hackie declined to press charges. 'He looked worse than the box,' he said. || loc.penn_hack_stand | 08:00-23:00 | cab_driver : Guy grabs the cash box at Forty-Second and runs. // cab_driver : They all run. This one got caught.
the_club | | Scuffle on Eighth, no complaints | Residents near W 38th St reported a sidewalk brawl Sunday night. Patrolmen found one shoe, one cap and no one who had seen anything. The shoe was a left. || W 38th St & 8th Ave | 17:00-02:00 | stoop_wife : Three fellas went down like laundry. // stoop_husband : And you saw nothing. // stoop_wife : I saw nothing very clearly.
independence_day | | Holiday shots on Eighth Avenue | Gunfire broke out on Eighth Avenue Thursday as the river fireworks began. Two men were seen running toward Penn Station. Many who heard it took it for the holiday. || W 38th St & 8th Ave | 09:00-23:00 | passerby_witness : I thought it was firecrackers. // stoop_husband : Firecrackers don't break windows across the street.
five_am | | Fight among the flowers | Wholesalers opened Monday to overturned buckets and trampled palms on W 28th St. A stolen cash box was returned before breakfast. No one would say by whom. || W 28th St & 6th Ave | 05:00-14:00 | florist_wholesaler : I sold more ferns today than all June. // florist_wholesaler : They came to buy? // florist_wholesaler : They came to look at the hole in the palms.
cold_room | | Holdup crew routed at fur vault | A crew that tried a W 30th St cold-storage vault Thursday fled with nothing. The owners would not discuss it. 'It was thirty-eight degrees in there,' a neighbor said. 'They were underdressed.' || W 30th St & 7th Ave | 08:00-19:00 | fur_worker : They tried the vault. In shirtsleeves. // night_watchman : July outside, January inside. Nobody plans for that.
brownout | | Ice truck beats looters | While the lights were out Friday, one truck of block ice made it from W 37th St to the fur vaults with half the avenue climbing on it. A dockhand called it 'the slowest getaway in New York.' || W 37th St & 9th Ave | 08:00-20:00 | truck_driver : They were climbing the truck. For ice! // stoop_husband : It was ninety-six and dark. I'd have climbed it.
cold_storage | | Shots over a truck of furs | Gunmen went after a furrier's truck on W 30th St Friday. The load is listed as lost. The insurer has asked for a list of the coats. A long list, by all accounts. || W 30th St & 7th Ave | 08:00-20:00 | truck_driver : They say a truckload of mink is gone. In July. // fur_worker : Best time. Nobody misses it till October.
rewiring | flag.hollis_dead | Walter Hollis, 74 | Walter Hollis, a merchant seaman and a resident of W 31st St for many years, died Monday during a power cut in his building. Neighbors sat with one another through the night. The radio in the lobby was his. || W 31st St & Broadway | 08:00-22:00 | sro_resident : They printed his name right. I checked. // passerby_witness : You knew him? // sro_resident : His ballgame came through my wall for nine years.
carbon_copy | | Noise on a Fifth Avenue stair | Guards at a Fifth Avenue office building reported a struggle on the freight stairs Tuesday night. The tenant, a law firm, said nothing was missing. It said so three times. || 5th Ave & W 36th St | 08:00-20:00 | office_cleaner : They say nothing's missing up there. // night_watchman : Then why'd they change every lock by lunch?
shoebox | | Chase below Herald Square | A woman ran from two men through the shut passage under 33rd St on Monday, riders said. She got away. The Transit people say the passage is closed. The rats say otherwise. || W 34th St & 6th Ave | 07:00-23:00 | token_clerk : She went over that turnstile like it owed her money. // subway_rider : Did they catch her? // token_clerk : Honey, they couldn't catch the local.
flip | | Truckers brawl at a W 38th St garage | Men with tire irons met at a W 38th St truck garage Wednesday and several left on foot, slowly. The combine that runs the garage called it 'a scheduling matter.' || W 38th St & 9th Ave | 08:00-20:00 | truck_driver : Nobody came round for the envelope today. // truck_driver : So put it in your pocket and don't say it out loud.
fire_watch | | Tenants catch their own fire | Residents of a W 31st St hotel smelled gasoline in the small hours, got everybody out, and saw a man with cans run for the roofs. He did not run far enough. No resident was hurt. The residents have gone back to bed. || W 31st St & 6th Ave | 08:00-23:00 | sro_resident : Forty of us on the sidewalk in our nightclothes. // passerby_witness : Were you scared? // sro_resident : I was furious. It's a different feeling. It's warmer.
exposure | | Shots among the lockers | Commuters at Penn Station's Eighth Avenue lockers hit the floor Thursday in a gunfight that some said involved plainclothes police. The department is looking into it. A porter said the department was in it. || 8th Ave & W 33rd St | 08:00-23:00 | penn_porter : I swept up nine shells and a badge clip. // evening_commuter : Whose? // penn_porter : I push the broom. I don't ask it questions.
the_march | | They filled Broadway | Hotel tenants, garment workers and florists walked up Broadway to Herald Square on Friday, slowly, because the oldest set the pace. Men who tried to stop them could not find the end of the line. || W 34th St & Broadway | 08:00-22:00 | shopper : I came out for stockings and marched six blocks. // shopper : Did you get the stockings? // shopper : I got a sign. I'm keeping it.
the_ledger | flag.ledger_to_press | The reporter has a book | The Ticker has a ledger. Names, sums, addresses, in a lawyer's own hand. This paper is checking every line, and several people have called to ask which lines. || W 31st St & 8th Ave | 08:00-23:00 | lunch_counter_regular : They say there's a book with everybody in it. // cab_driver : Am I in it? // lunch_counter_regular : Did you ever own a hotel? Then eat.
the_ledger | flag.ledger_to_prosecutor | Prosecutor takes in papers | The Special Prosecutor's office received 'a volume of interest' this week. It would not say from whom. Two lawyers on Fifth Avenue have left for the Cape, early. || 5th Ave & W 33rd St | 08:00-20:00 | evening_commuter : Moving truck outside the law office, seven a.m. // office_cleaner : I emptied the baskets. It was all confetti.
"""
# deed | two items (head / body) || two exchanges
D = """
officer | Officer hurt near {street} / A police officer was hurt near {street} {when}. Officers went door to door through {place} until morning. Off-duty men came in without being called. || Attack on officer in {place} / Somebody went after an officer at {street} {when}. The department has put every man it has on the street. In {place} they are easy to count: one to a corner. || passerby_witness : Somebody went after a cop here. // stoop_husband : Then stay in. They'll stop anybody with two legs. || cab_driver : I got pulled over four times today. // passerby_witness : They're not looking for you. // cab_driver : They're looking for everybody. I'm the one with the light on.
shop_wrecked | Window broken on {street} / A shop window near {street} was broken {when}. The owner swept until noon and opened at one. A sign in what used to be the window reads: STILL HERE. || Glass on the sidewalk in {place} / Somebody put in a store window near {street} {when}. Neighbors brought brooms. The glazier says he can come in a week. He has said so on this block before. || shopper : Did you see the shop window? Glass to the corner. // stoop_wife : I saw the owner. Sweeping. Didn't say a word. || lunch_counter_regular : They broke the man's window. // cart_vendor : And that's why I don't have one.
shop_robbed | Holdup at {street} / A street seller near {street} was robbed {when}. The thief was gone before the change stopped rolling. The seller finished serving the line. || Till emptied in {place} / Somebody selling an honest lunch near {street} was held up {when}. It is the third time this year, says the victim, who now keeps two cash boxes and will not say which is the real one. || shopper : They robbed the man on the corner. // passerby_witness : Again? They should give him a punch card. || cart_vendor : You hear? They're robbing carts now. // passerby_witness : What do they get? // cart_vendor : Quarters. And they have to run with them.
hero | Stranger steps in at {street} / A thief near {street} was run down {when} by a passer-by who gave back what was taken and would not give a name. 'I said thank you to a back,' the owner said. || Good turn in {place} / Somebody went out of their way for a stranger near {street} {when}. Police took no report, there being no box on the form for it. || stoop_wife : Somebody ran the thief down. Gave it all back. // stoop_husband : What'd they want for it? // stoop_wife : Nothing. I've been worried all day. || cart_vendor : A thing like that, I'd have given a free frank. // passerby_witness : You? // cart_vendor : I said I would have.
fire | Fire at {street} / Engines were called to {street} {when}. Everyone was out before they came. A crowd stayed until the hoses were rolled, and one man asked if there would be another. || Smoke over {place} / A fire near {street} kept {place} up {when}. The cause is not known. Several causes were offered on the sidewalk. || stoop_husband : I can still smell it in the curtains. // stoop_wife : That's your cigar. || passerby_witness : Trucks came fast, anyhow. // cart_vendor : They have to. There's three fires a night. They know the way.
crash | Wreck snarls {place} / A car was wrecked at {street} {when}. Traffic was turned around as far as the river. A bus driver read his paper twice. || Wreck at {street} / A wreck near {street} blocked traffic {when}. Two witnesses blamed the driver. A third blamed the city, and was believed. || cab_driver : An hour to go four blocks. // cab_driver : You charge 'em for the hour? // cab_driver : I charged 'em for the view. || deuce_crowd : You see the wreck? // passerby_witness : See it? I left my car in it.
"""

def talk(sid, ctx, s, err):
    lines = []
    for n, l in enumerate(s.split(" // "), 1):
        a, t = (x.strip() for x in l.split(" : ", 1)); v, age = V[a]
        if not (C / "npc_archetypes" / f"{a}.json").exists(): err.append(f"{sid}: no archetype {a}")
        if len(t) > 90: err.append(f"{sid}: {len(t)} characters: {t}")
        lines.append({"id": f"l{n}", "speaker": f"npc.{a}", "emotion": "plain", "text": t, "voice": v, "age": age, "part": "a" if n % 2 else "b"})
    return {"id": f"dlg.{sid}", "context": ctx, "channel": "ambient", "priority": "ambient", "lines": lines}

def main():
    check, err, files, ms, ds = "--check" in sys.argv, [], {}, [], []
    flags = (C / "flags.json").read_text()
    for r in M.strip().splitlines():
        a, b = r.split("||"); k, need, head, body = (x.strip() for x in a.split(" | ")) if a.count(" | ") == 3 else [x.strip() for x in a.split("|")]
        at, hrs, t = (x.strip() for x in b.split(" | ", 2)); mis = json.loads((C / "missions" / f"{k}.json").read_text())
        if need and need not in flags: err.append(f"{k}: no flag {need}")
        sid = "amb_next_" + k + ("_" + need.split("_")[-1] if k == "the_ledger" else "")
        files[C / "dialogue" / f"{sid}.json"] = talk(sid, f"The day after '{mis['title']}'. Two people on the street.", t, err)
        e = {"mission": mis["id"], "item": {"head": head, "body": body}, "talk": {"script": f"dlg.{sid}", "at": at, "time": hrs.split("-")}}
        if need: e["requires"] = need
        ms.append(e)
    T = json.loads((C / "ui" / "news_templates.json").read_text())
    for r in D.strip().splitlines():
        k, rest = r.split(" | ", 1); p = [x.strip() for x in rest.split("||")]; assert len(p) == 4, k
        T[k] = [dict(zip(("head", "body"), (y.strip() for y in x.split(" / ", 1)))) for x in p[:2]]; ids = []
        for n, x in enumerate(p[2:], 1):
            sid = f"amb_next_{k}_{n}"; files[C / "dialogue" / f"{sid}.json"] = talk(sid, "The day after, near where it happened.", x, err); ids.append(f"dlg.{sid}")
        ds.append({"deed": k, "items": f"news_templates.json#{k}", "talk": ids})
    for h, b in [(m["item"]["head"], m["item"]["body"]) for m in ms] + [(x["head"], x["body"]) for d in ds for x in T[d["deed"]]]:
        if len(h) > 44: err.append(f"head long: {h}")
        if len(b) > 300: err.append(f"body long ({len(b)}): {h}")
    files[C / "ui" / "news_templates.json"] = T
    files[C / "next_day.json"] = {"_note": "Built by narrative/tools/city_answers.py; edit there. What the city says the day after. Paper: the item joins the front page from 05:00 the morning after the mission or deed, for three days; a mission's item before a deed's; at most two deeds. Talk: from 06:00 the next morning, for three days, once each, only on the street and never during a scene. A mission's talk is at `at`; a deed's is within 150 m of where it happened (its place must be stored), one exchange of the two. `requires` is a flag that must be set.", "missions": ms, "deeds": ds}
    for f, d in files.items():
        s = json.dumps(d, ensure_ascii=False, indent=2) + "\n"
        if check and (not f.exists() or json.loads(f.read_text()) != d): err.append(f"{f.name}: out of date")
        elif not check and not err: f.write_text(s)
    print(*err, sep="\n"); print(f"next day: {len(ms)} missions, {len(ds)} deeds, {sum(len(d.get('lines', [])) for d in files.values())} lines; {len(err)} errors"); sys.exit(bool(err))
main()
