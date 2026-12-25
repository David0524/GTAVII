#!/usr/bin/env python3
"""Everyday places for the map, in place of the UI's generated placeholders (tools/ui/places.ts, step 3). Writes content/ui/map_shops.json.   --check
source id | category | name on the map | avenue and cross street | hours | note under the name (at most 24 characters) | found by"""
import json, re, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"; F = C / "ui/map_shops.json"
ROWS = '''
shopsign.east_frankly_orange|food|Frankly Orange|5th Ave & W 23rd St|07:00-01:00|Franks. Eat standing|sight
shop.penny_lantern|food|The Penny Lantern Diner|W 23rd St & 9th Ave||Diner|sight
biz.perla_canton|food|La Perla de Cantón|W 25th St & 8th Ave|11:00-23:00|Cuban-Chinese|sight
biz.zelnicks|food|Zelnick's|W 38th St & 7th Ave|10:00-20:00|Deli|sight
biz.mr_lucky|food|Mr. Lucky's Lunch|W 41st St & 8th Ave|00:00-24:00|Franks, all night|sight
shopsign.east_the_leaning_slice|food|The Leaning Slice|5th Ave & W 32nd St|10:00-21:00|Pizza by the slice|sight
biz.orbit|bar|The Orbit Lounge|8th Ave & W 41st St||Bar|sight
shopsign.east_down_for_nine|bar|Down for Nine|W 23rd St & 5th Ave|11:00-03:00|Bar. Fights on Friday|sight
shopsign.the_soft_shoulder|bar|The Soft Shoulder|9th Ave & W 29th St||Truckers' bar|sight
shopsign.the_eighth_hour|bar|The Eighth Hour|9th Ave & W 37th St||Bar. Opens at 8 a.m.|sight
shopsign.black_tulip|bar|Black Tulip|W 30th St & 7th Ave||The flower men's bar|sight
shopsign.leaving_town_clothes|clothes|Leaving Town Clothes|8th Ave & W 41st St||Shirts for the bus|sight
shopsign.big_enough_shoes|clothes|Big Enough Shoes|W 32nd St & Broadway||Sizes 12 to 16|sight
shopsign.bannermoor_hats|clothes|Bannermoor Hats|W 32nd St & 6th Ave||Hats, cleaned, blocked|sight
shop.eighth_ave_outlet|clothes|Eighth Avenue Clothing Outlet|8th Ave & W 36th St||Clothes, cheap|sight
shop.eighth_ave_loan|shop|Eighth Avenue Loan Office|8th Ave & W 37th St||Pawnshop|sight
shop.krause_hardware|shop|Krause Hardware|6th Ave & W 31st St|08:00-19:00|Hardware|sight
shop.gun_shop_38|shop|Wexler Sporting Arms|W 38th St & 8th Ave||Guns, with paperwork|sight
shop.liquor_9th|shop|Ninth Avenue Wines & Liquors|W 38th St & 9th Ave||Liquor store|sight
shop.drugstore_34|shop|All-night drugstore|W 34th St & 7th Ave|00:00-24:00|Bandages, aspirin|sight
shop.newsstand_herald|shop|Herald Square newsstand|W 34th St & Broadway||Papers, cigarettes|sight
shopsign.scratch_n_save|shop|Scratch 'n' Save|W 42nd St & 8th Ave||Used records|sight
biz.botanica|shop|Botánica San Lázaro|8th Ave & W 25th St||Candles, saints, herbs|sight
interior.moss_barbers|service|Moss Barbers|W 38th St & 8th Ave|08:00-20:00|Barber|sight
interior.telegraph_office|service|Telegraph office|W 34th St & 8th Ave|07:00-23:00|Telegrams|sight
interior.corner_pocket|service|Corner Pocket Billiards|W 40th St & 9th Ave|12:00-03:00|Pool, one flight up|sight
interior.teletrack|service|Eighth Avenue Teletrack|8th Ave & W 37th St|11:00-22:00|Horses. Mostly slow ones|sight
interior.ticker_bureau|job|The Daily Ticker, night desk|W 26th St & 7th Ave|00:00-24:00|Pays for pictures|tip
interior.dukes_garage|crime|The Dukes' garage|W 36th St & 9th Ave|18:00-06:00|Buys cars. No papers|tip
interior.marty_back_room|crime|Marty Glass|W 39th St & 9th Ave|11:00-23:00|Behind the radio repair|tip
'''
NOTES = {"loc.kafeneio": "Coffee, cards, opinions", "loc.bail_bonds": "Bail, till 2 a.m.", "loc.hospital": "Emergency room", "loc.korean_restaurant": "Korean kitchen", "loc.eighth_ave_cafeteria": "Cafeteria, all night",
         "loc.cop_bar": "The cops' bar", "loc.poole_shine": "Shoeshine, local news", "loc.steakhouse": "Steaks", "loc.lisle_luncheonette": "Lunch counter"}
have, err, house = set(), [], {}
def walk(o):
    if isinstance(o, dict):
        if isinstance(o.get("id"), str): have.add(o["id"]); house.update({o["id"]: o["mapIds"]} if o.get("mapIds") else {})
        for v in o.values(): walk(v)
    elif isinstance(o, list):
        for v in o: walk(v)
for f in ("shops", "businesses", "interiors", "signs_deuce", "signs_east", "signs_tenderloin", "signs_garment", "signs_avenues", "places"): walk(json.loads((C / f"{f}.json").read_text()))
L = []
for l in ROWS.strip().split("\n"):
    s, cat, name, at, h, note, by = l.split("|")
    if s not in have: err.append(f"no such id: {s}")
    if len(note) > 24: err.append(f"long note: {note}")
    x = {"id": "map." + s.split(".", 1)[1], "source": s, "cat": cat, "name": name, "at": at, "note": note, "reveal": [by]}
    if s in house: x["mapIds"] = house[s]
    if h: x["hours"] = h.split("-")
    if cat == "crime": x["shady"] = True
    L.append(x)
err += [f"no such place: {k}" for k in NOTES if k not in have] + [f"long note: {v}" for v in NOTES.values() if len(v) > 24]
out = json.dumps({"_note": "Built by narrative/tools/build_map_shops.py; edit there. Everyday places for the map, in place of generated placeholders. `notes`: the line under a place from places.json. Nothing here announces itself when found.", "places": L, "notes": NOTES}, ensure_ascii=False, indent=1) + "\n"
if "--check" in sys.argv: err += [f"{F.name} is out of date"] * (not F.exists() or F.read_text() != out)
elif not err: F.write_text(out)
print(*err, sep="\n"); print(f"map: {len(L)} places, {len(NOTES)} notes; {len(err)} errors"); sys.exit(bool(err))
