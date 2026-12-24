#!/usr/bin/env python3
"""The phone, 1974: payphones, the Corwin desk, an answering service and Eleni's office (UI + oversight ask, 9 Dec 2026).
No cell phones, car phones or pagers: too early and too rare for 1974 civilians (oversight).
Writes content/ui/phone.json. Numbers come from build_pocketbook.PHONE (fictional KLondike 5-01xx block); a lead can dial
only someone written in their own Pocketbook with a number. Every player-facing string is checked for length and US spelling.
UI builds the screens; gameplay applies the call outcomes (effect ids below)."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_pocketbook import PHONE  # noqa: E402
import usspell  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
T, D, N = "char.teddy_arce", "char.delphine_moore", "char.nick_varelas"

RULES = {
    "dime": {"cost": 0.10, "note": "A local call from a payphone is 10 cents (New York, 1974). Free from the lead's own phone."},
    "where": ["booths on avenue corners (one or two per block on the avenues, rarer on side streets)",
              "wall phones in diners, bars, hotel lobbies, drugstores and subway mezzanines",
              "the lead's own phone: Teddy at the Corwin desk, Nick at the loft or home; Delphine has none she trusts"],
    "who": "Only contacts in this lead's Pocketbook with a number. No number written, no call: go and find them.",
    "wanted": "No calls while wanted: the booth is a box with glass walls. The dial greys out; 'Not now.'",
    "ringing": "A payphone can ring as the lead walks past (activity.payphone_calls). Ignoring it costs nothing.",
    "night": "After 01:00 most contacts don't answer; the answering service and the night desk always do.",
    "never": ["cell phones", "car phones", "pagers"],
}

# Where messages wait, per lead, and who writes them (the slip's voice)
CHANNELS = {
    T: {"id": "desk", "name": "Corwin desk", "number": PHONE["char.manny_soto"],
        "pickup": "Walk behind the desk glass: the pigeonhole for 'ARCE' lights when there's a slip. Also read by phone.",
        "writer": "char.manny_soto", "sign": "— M.", "pad": "WHILE YOU WERE OUT pad, pink, carbon copy",
        "alsoUnderDoor": "Private notes (no signature, or initials only) come under the door of Teddy's room instead."},
    D: {"id": "service", "name": "Belmont Answering Service", "number": "KLondike 5-0147",
        "pickup": "Call in from any payphone (a dime). Ruby, the night operator, reads them back; the slip shows as she reads.",
        "writer": "npc.answering_operator", "sign": "— R.", "pad": "answering-service message slip, yellow, rubber-stamped time",
        "persona": {"name": "Ruby", "note": "Night operator, fifties, has heard everything twice. Dry, kind, never asks."}},
    N: {"id": "office", "name": "Varelas & Co. office", "number": PHONE["char.eleni_varelas"],
        "pickup": "Call the office, or walk into the loft: Eleni reads them from the desk blotter.",
        "writer": "char.eleni_varelas", "sign": "— E.", "pad": "Varelas & Co. memo sheet, typed, initialed",
        "alsoHome": {"number": "KLondike 5-0105", "note": "Nick's apartment phone: calls out are free; the doorman takes messages."}},
}

# Extra numbers that aren't Pocketbook people
SERVICES = {
    "svc.bail_bondsman": {"name": "Frankie Abend, Abend Bail Bonds", "number": "KLondike 5-0176", "book": [D, T],
                          "note": "W 31st & 8th, across from the Shamrock Rail. Answers day and night."},
    "svc.varelas_garage": {"name": "Varelas garage, W 30th St", "number": "KLondike 5-0109", "book": [N],
                           "note": "The night man brings the car around."},
    "svc.cab_dispatch": {"name": "radio cab dispatcher", "number": "KLondike 5-0151", "book": [T, D, N],
                         "note": "A radio cab, the 1974 way to call a ride you don't know."},
}

# (contact, books, calls) — call: (label <= 40, type, effect id for gameplay, cost $, cooldown game min, extra)
C = lambda label, typ, effect, cost=0, cd=1440, **k: dict(label=label, type=typ, effect=effect, cost=cost, cooldownMin=cd, **k)
CONTACTS = [
 ("char.carmen_arce", [T], [C("Just checking in, Ma", "chat", "rel+1"), C("Need anything?", "errand", "activity.payphone_calls:carmen")]),
 ("char.delroy_tate", [T, N], [C("Pick me up", "ride", "ride.cab:delroy", cost=0, cd=120, note="Delroy's cab at the curb in ~3 game min; the meter runs"),
                              C("Got a shift for me?", "job", "activity.cab_fares", books=[T])]),
 ("char.bernard_ostrow", [T, N], [C("Read something for me", "info", "info.bernard", note="Bernard reads a held document aloud; flavor + hint")]),
 ("char.luis_navarro", [T], [C("Run a plate for me", "favor", "favor.run_plate", uses=3, note="3 per act; each use -1 with Luis"),
                            C("Who's in the cage tonight?", "favor", "favor.cage", uses=3, note="Shared 3 per act with the plate")]),
 ("char.carl_mayhew", [T], [C("Ask for Sgt. Mayhew", "chat", "rel+0", note="Precinct switchboard; he's 'out', always. He calls you.")]),
 ("char.pat_kearney", [T], [C("Desk sergeant, Midtown Central", "info", "info.kearney", note="Who got booked; after mission.yes")]),
 ("char.tina_mercado", [T, D], [C("You okay?", "chat", "rel+1"), C("Cover my spot tonight", "favor", "favor.cover_spot", books=[D], cd=2880)]),
 ("char.rita_haines", [T, D], [C("What's the word at the bar?", "info", "info.rita"), C("Club business", "job", "activity.read_the_room", books=[D])]),
 ("char.claudette_bijou", [D], [C("Savings club news", "chat", "rel+1")]),
 ("char.eleni_varelas", [N, D], [C("Read me my messages", "messages", "channel.office", books=[N], cd=0),
                                  C("Move some money", "job", "activity.patronage", books=[N])]),
 ("char.howard_lisle", [N, T], [C("Mr. Lisle, please", "chat", "rel+0", note="Marjorie Kell answers; he 'calls back'")]),
 ("char.marjorie_kell", [T], [C("Ask Marjorie a question", "info", "info.marjorie")]),
 ("char.augie_lomax", [N], [C("The garage, Augie Lomax", "chat", "rel+0")]),
 ("char.gordon_whitlock", [N], [C("Talk to the bank", "info", "info.whitlock", note="Loan standing; margin-call hints")]),
 ("char.ruth_calloway", [T, N], [C("Report in", "info", "info.calloway", note="After the lunch counter (T) / flip (N)")]),
 ("char.nora_finch", [T], [C("Anything on the wire?", "info", "info.nora")]),
 ("char.manny_soto", [N], [C("Ring the Corwin desk", "chat", "rel+0")]),
 ("char.odessa_pruitt", [N], [C("Ask the desk for Mrs. Pruitt", "chat", "rel+0")]),
]
SERVICE_CALLS = {
    "svc.bail_bondsman": [C("Post bail", "bail", "bail.post", cost=50, cd=0, note="Only when a contact is in the cage (event); +2 with them")],
    "svc.varelas_garage": [C("Bring the car around", "car", "vehicle.summon:varelas_car", cd=30)],
    "svc.cab_dispatch": [C("Send a cab", "ride", "ride.cab:any", cd=30, note="A cab in ~5 game min; the meter runs")],
}
# Why a call can't be made, as the dial shows it (gameplay CantCall reasons). Diegetic, short, no game words like "act".
WHY_NOT = {"wanted": "Not now.", "night": "Too late. Nobody's up.", "cooldownLong": "Tomorrow.",
           "cooldownShort": "Give it an hour.", "uses": "Luis has done enough for now.", "noDime": "No dime.",
           "nobodyInCage": "Nobody of yours in the cage tonight.", "notThisLead": "", "notInBook": "", "unknown": ""}
WHY_NOT_NOTE = "cooldownLong when the call's cooldownMin is 720 or more, else cooldownShort; uses is only Luis's favors today."
NO_ANSWER = {"default": "It rings out. Nobody's home.", "precinct": "Midtown Central. He's out. Want to leave a name?",
             "night": "Twelve rings. Even the phone's asleep.", "noCabs": "No cars. Twenty minutes. Call again, I'll say twenty minutes."}

# Message pools, in the writer's voice (<= 90 chars). {who} {time} are filled by gameplay.
POOLS = {
    "desk": ["{who} called. {time}. Wouldn't say what about. — M.",
             "{who} came by. {time}. Said you'd know where. — M.",
             "{who}, {time}. Called twice. Second time, very polite. That's worse. — M.",
             "Man called, wouldn't leave name. Called again. Said 'the bench.' — M.",
             "Your mother called. {time}. Says you know what about. — M."],
    "underDoor": ["Not at the desk. You understand why.", "Burn this. Then come.", "Same place as before. Alone."],
    "service": ["D. — {who}, {time}. No message. Sounded like it mattered. — R.",
                "D. — {who}, {time}. 'Call me.' Underlined, if a voice can underline. — R.",
                "D. — {who} called from a bar. Background said it was a bar. {time}. — R.",
                "D. — Nobody tonight, hon. Enjoy it. — R."],
    "office": ["{who}, {time}. Wants a call today. I said you were at the bank.",
               "{who} twice. He says 'today' the way other men say 'or else.'",
               "Your wife's sister. I said you were at the bank. You were, eventually.",
               "{who}. I wrote it down so you can't say I didn't. — E."],
}

# How missions reach the lead when the giver isn't standing there: a message on the lead's channel.
HOOKS = {
 "mission.hack": ("desk", "char.delroy_tate", "Delroy Tate came by. Cab line at Penn, tonight. Bring your eyes. — M."),
 "mission.surcharge": ("desk", "char.carmen_arce", "Your mother. Mr. Feld wants you at the loft, 37th St. Be polite. — M."),
 "mission.contact_sheet": ("desk", "char.bernard_ostrow", "Mr. Ostrow: 'Lisle eats at 12:40. See me first.' — M."),
 "mission.five_am": ("desk", "char.carl_mayhew", "Sgt. Mayhew. Will ring the desk at 5 A.M. Says answer it yourself. — M."),
 "mission.lunch_counter": ("underDoor", "char.ruth_calloway", "Mercy's lunch counter, Herald Sq. Twelve-thirty. Come alone. — R.C."),
 "mission.cold_room": ("desk", "char.carl_mayhew", "Sgt. Mayhew, 9:40 and 10:15. Says he'll come by the desk tonight. — M."),
 "mission.carbon_copy": ("desk", "char.bernard_ostrow", "Mr. Ostrow: 'I have read something you should hear. Any hour.' — M."),
 "mission.the_car": ("desk", "char.pat_kearney", "Sgt. Kearney called. The station house desk, tonight. — M."),
 "mission.the_ledger": ("underDoor", "char.bernard_ostrow", "The book is read. All of it. Come up. — B.O."),
 "mission.tax_day": ("service", "char.rita_haines", "D. — Rita at the Arden bar. Said 'tax day' and you'd know. — R."),
 "mission.contact_prints": ("service", "char.earl_poole", "D. — Earl, the shine stand on Forty-Second. Bring cash. — R."),
 "mission.exposure": ("service", "char.dennis_wurtz", "D. — A Lt. Wurtz. No number. The Arden, tonight. I didn't like his voice. — R."),
 "mission.lease": ("service", "char.claudette_bijou", "D. — Claudette: 'The lease is ready if you are.' Arden lobby. — R."),
 "mission.margin_call": ("office", "char.eleni_varelas", "Come to the loft. The bank called twice before nine. That's never good."),
 "mission.partners_meeting": ("office", "char.howard_lisle", "Mr. Lisle, by hand: partners' meeting, his office, eleven. — E."),
 "mission.flip": ("office", "char.ruth_calloway", "A woman from the Special Prosecutor. Grand Central. She knew your mother's name."),
 "mission.closing": ("office", "char.eleni_varelas", "The closing papers are on your desk. So is a letter from Mr. Lisle. Read both."),
}


def main():
    errs = []
    def chk(s, n, where):
        if len(s) > n: errs.append(f"{where}: {len(s)} > {n}: {s}")
    contacts = []
    for cid, books, calls in CONTACTS:
        if cid not in PHONE: errs.append(f"{cid}: no number in build_pocketbook.PHONE"); continue
        for c in calls: chk(c["label"], 40, cid)
        contacts.append({"id": f"ph.{cid.split('.', 1)[1]}", "character": cid, "number": PHONE[cid], "books": books,
                         "gate": "the Pocketbook entry for this character in that lead's book (same when/update)", "calls": calls})
    for sid, s in SERVICES.items():
        for c in SERVICE_CALLS[sid]: chk(c["label"], 40, sid)
        contacts.append({"id": sid.replace("svc.", "ph."), "service": sid, "name": s["name"], "number": s["number"],
                         "books": s["book"], "note": s["note"], "gate": "always", "calls": SERVICE_CALLS[sid]})
    for k, v in POOLS.items():
        for t in v: chk(t.replace("{who}", "Sgt. Carl Mayhew").replace("{time}", "10:45 P.M."), 90, f"pool {k}")
    for m, (ch, who, t) in HOOKS.items():
        chk(t, 90, m)
        if not (ROOT / "content" / "missions" / f"{m.split('.', 1)[1]}.json").exists(): errs.append(f"{m}: no such mission")
    strings = [t for v in POOLS.values() for t in v] + [h[2] for h in HOOKS.values()] + \
              [c["label"] for x in contacts for c in x["calls"]] + list(NO_ANSWER.values()) + list(WHY_NOT.values())
    for s in strings:
        if usspell.RX.search(s): errs.append(f"British spelling: {s}")
    if errs:
        print("\n".join(errs)); sys.exit(1)
    out = {"_note": ("The 1974 phone (narrative, 9 Dec 2026). No cell, car phones or pagers. UI builds the screens from this; "
                     "gameplay applies call effects. Numbers are fictional (KLondike 5-01xx); contacts gate on the lead's Pocketbook."),
           "rules": RULES, "channels": CHANNELS, "contacts": contacts, "noAnswer": NO_ANSWER, "whyNot": WHY_NOT, "whyNotNote": WHY_NOT_NOTE, "messagePools": POOLS,
           "missionHooks": [{"mission": m, "channel": ch, "from": who, "text": t} for m, (ch, who, t) in HOOKS.items()]}
    (ROOT / "content" / "ui" / "phone.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
    print(f"phone: {len(contacts)} contacts, {sum(len(v) for v in POOLS.values())} pool messages, {len(HOOKS)} mission hooks")


if __name__ == "__main__":
    main()
