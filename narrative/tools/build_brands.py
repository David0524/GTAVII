#!/usr/bin/env python3
"""content/brands.json: every company, product or trade name in the game (user decision 2 Dec 2026, docs/briefs/NAMING.md).
User: "Look at how GTA renames brands. It's a COMPLETE rip off. They are like 75% similar, not 95%."
Parodies are recognisable at a glance and distinct up close: keep the rhythm, first sound or trade-dress *feel*, change the
word and draw the logo fresh. similarity is narrative's self-rating (target 0.7-0.8). Originals (no single real
counterpart) are listed so other chats only ever use names from this file. Every parody is on the pre-ship trademark list."""
import json
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"

# (id, real, parody, category, similarity, joke, art, status)
P = [
 # in use
 ("brand.lacys", "Macy's", "Lacy's", "department store", 0.8, "\"Lacy's · A whole city block of everything.\" The lingerie floor is the punchline.",
  "Red, bold slab-serif caps; a red lace rosette instead of the star. Rooftop letters with bulb outlines.", "in use"),
 ("brand.pan_amity", "Pan Am (and the Pan Am Building)", "Pan Amity World Airways", "airline", 0.75, "Jet-age goodwill: 'Pan Amity: we're friendly at 30,000 feet.'",
  "Deep sky blue and white; a meridian globe with one swept wing, never a plain banded sphere.", "in use"),
 ("brand.chrysalis", "Chrysler (the Chrysler Building)", "Chrysalis", "carmaker / building", 0.75, "A shell something beautiful hatches from. The motor company makes the 'Butterfly' sedan.",
  "Stainless Art Deco; sunburst crown; entrance letters only.", "in use"),
 ("brand.met_lifeline", "Metropolitan Life (MetLife)", "Metropolitan Lifeline", "insurer / building", 0.8, "'Throw yourself a Lifeline. Premiums due Tuesday.'",
  "Carved classical caps over the Madison Ave entrance; the clock faces plain.", "in use"),
 ("brand.ny_lifelong", "New York Life", "New York Lifelong", "insurer / building", 0.8, "'Coverage for the rest of your life, however long the policy says that is.'",
  "Bronze caps on grey limestone; the gold pyramid roof unchanged (architecture).", "in use"),
 ("brand.amalgamated", "Allied Chemical (Allied Chemical Tower)", "Amalgamated Chemical", "chemical company / building", 0.7, "'Amalgamated: better living, mostly.'",
  "Plain white crown letters; the news zipper below runs the Ticker's headlines.", "in use"),
 ("brand.checkmate_cab", "Checker (Checker Motors cabs)", "Checkmate Cab", "taxi maker", 0.75, "'Checkmate: your move, Mac.' The cab that always wins the lane.",
  "Yellow body; instead of a checkerboard band, a single black chess-knight roundel on the door. Rounded '50s-'60s boxy body (vehicles chat draws it fresh).", "revised (was Garrity Fareway)"),
 ("brand.confused_edison", "Consolidated Edison (Con Ed)", "Confused Edison", "power and gas utility", 0.75, "'Confused Edison says an hour. Confused Edison always says an hour.' A brownout-era jab.",
  "Blue-and-white utility-truck type; a lightbulb with a question mark in it.", "revised (was Hudson Union)"),
 ("brand.kodiak_color", "Kodak (the Grand Central Colorama)", "Kodiak Color", "film and cameras", 0.8, "'Kodiak Color: capture the city before it eats you.' A bear on the film box.",
  "Yellow-and-red film-box feel, drawn fresh: a bear's head in a circle, not the real K logo. The giant backlit Grand Central photo.", "revised (was Halcyon Color)"),
 ("brand.western_onion", "Western Union", "Western Onion", "telegrams and money orders", 0.8, "'Western Onion: we deliver the bad news, too.' Tears optional.",
  "Black and yellow; telegram-office lettering; a small onion with lightning-bolt roots.", "revised (was Atlas Wire)"),
 ("brand.daily_ticker", "New York Daily News", "The Daily Ticker", "morning tabloid", 0.7, "'The Daily Ticker: New York's Picture-Taking Paper.' (no longer the real slogan)",
  "Tabloid masthead in heavy grotesque; a ticker-tape strip under the name. Not the real masthead.", "in use (slogan revised)"),
 ("brand.evening_dispatch", "New York Post (the city's evening paper in 1974)", "Manhattan Evening Dispatch", "evening paper", 0.55, "'The Dispatch: All the news by suppertime.'",
  "Narrow masthead, eagle-free: a small clock at 5 o'clock.", "FLAG: under 0.7. Proposed revision: 'The Evening Toast' (0.75), but it's Nora Finch's paper across many missions. Oversight to decide."),
 ("brand.lucky_quarter", "(arcade: original)", "Lucky Quarter Amusements", "arcade", None, "", "Chasing bulbs, yellow sheet metal.", "original"),
 # vehicles chat's makes (originals)
 ("brand.ostrander", "(full-line Detroit maker: original)", "Ostrander Motor Car Co.", "carmaker", None, "", "Vehicles chat registry.", "original"),
 ("brand.delacorte", "(luxury division: original)", "Delacorte", "carmaker", None, "", "Vehicles chat registry.", "original"),
 ("brand.whitcomb", "(economy division: original)", "Whitcomb", "carmaker", None, "", "Vehicles chat registry.", "original"),
 # available for ambient use (period consumer brands), not yet placed
 ("brand.cola_coma", "Coca-Cola", "Cola-Coma", "soda", 0.75, "'Cola-Coma: the pause that never ends.'", "Red disc, white flowing script, drawn fresh: a sleepy eye in the O.", "available"),
 ("brand.pep_up", "Pepsi-Cola", "Pep-Up Cola", "soda", 0.7, "'Pep-Up: for the generation that's still awake.'", "Red, white and blue split circle with a lightning stripe.", "available"),
 ("brand.marlbrawl", "Marlboro", "Marlbrawl", "cigarettes", 0.75, "'Come to where the fighting is.' A cowboy with a black eye.", "Red chevron 'roof' pack feel, drawn fresh with a lasso.", "available"),
 ("brand.ghoul", "Kool", "Ghoul Menthols", "cigarettes", 0.7, "'Come up to Ghoul.' The ad shows a pale man smiling.", "Green and white, a penguin replaced by a crow.", "available"),
 ("brand.shafter", "Schaefer beer", "Shafter Beer", "beer", 0.8, "'The one beer to have when you're having more than one. Then another.'", "Gold and red label; a stein instead of the real seal.", "available"),
 ("brand.rhinegilt", "Rheingold", "Rhinegilt Extra Dry", "beer", 0.75, "'Rhinegilt: my beer is extra dry, my landlord is extra wet.' (Miss Rhinegilt contest posters)", "Gold script on white, a river line underneath.", "available"),
 ("brand.nadines", "Nathan's Famous", "Nadine's Infamous", "hot dogs (Coney Island chain)", 0.75, "'Nadine's Infamous: the frank they talk about.'", "Green and yellow sign, drawn fresh.", "available"),
 ("brand.hoarder_hart", "Horn & Hardart", "Hoarder & Hart Automat", "automat chain", 0.8, "'Hoarder & Hart: nickels in, pie out, no questions.'", "Art Deco chrome; a coin-slot window wall.", "available"),
 ("brand.chock_nerves", "Chock full o'Nuts", "Chock Full o' Nerves", "coffee shop chain", 0.8, "'The heavenly coffee for jumpy people.'", "Black and yellow, the city-skyline can feel drawn fresh.", "available"),
 ("brand.ny_tomes", "The New York Times", "The New York Tomes", "newspaper", 0.8, "'All the news that's fit to lift.' (it's heavy)", "Blackletter masthead feel, a fresh face.", "available"),
 ("brand.gambles", "Gimbels", "Gambles", "department store", 0.75, "'Does Lacy's tell Gambles? Gambles tells everybody.'", "Blue serif caps, a striped awning.", "available"),
 ("brand.chaste_manhattan", "Chase Manhattan Bank", "Chaste Manhattan Bank", "bank", 0.8, "'You have a friend at Chaste. A very proper friend.'", "Octagon-free: a buttoned collar emblem.", "available"),
 ("brand.moribund", "Mobil", "Moribund Oil", "gasoline", 0.7, "'Moribund: the gas crisis has never looked better.' (1973-74 shortages)", "Red Pegasus replaced by a tired horse; blue and red.", "available"),
 ("brand.ex_oh", "Esso / Exxon (renamed 1972)", "Ex-Oh Gas", "gasoline", 0.7, "'Ex-Oh: we changed our name, not our prices.'", "Oval sign, fresh type.", "available"),
]


def main():
    out = {"_note": "Brand registry (user decision 2 Dec 2026, docs/briefs/NAMING.md): GTA-style parodies, about 75% similar. Places keep their real names (content/landmarks.json); brands use only names from this file. 'similarity' is narrative's self-rating (target 0.7-0.8). Every parody is on the pre-ship trademark list (a lawyer reviews before release).",
           "brands": [{"id": i, "real": r, "name": n, "category": c, "similarity": s, "joke": j, "art": a, "status": st}
                      for i, r, n, c, s, j, a, st in P]}
    flagged = [b["id"] for b in out["brands"] if b["similarity"] is not None and not (0.7 <= b["similarity"] <= 0.8)]
    out["flagged"] = flagged
    (C / "brands.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
    print(len(P), "brands;", "flagged:", flagged)


if __name__ == "__main__":
    main()
