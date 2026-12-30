"""First-hour onboarding pass (gameplay audit, 2 Dec 2026: docs/gameplay_onboarding_audit.md).

Runs after pacing in conventions.apply. It does four things:
- makes M1's witness/call-box beat played, not told (new objective o7b);
- removes the heat gate that M1 o4 hit before the police are introduced;
- says how to wait;
- tags the objectives that introduce a verb with `teach: [verb]`, so UI's help cards land on
  the story beat (one card at a time, never over dialogue).

Reference: GTA V's prologue teaches the wanted level by letting the player see the police
arrive. RDR2 teaches each verb in context, with a character asking for it. Here Mrs. Pruitt's
shout is the prompt, and the radio car rolling past is the consequence.
Remove the hook in conventions.py to revert."""

VERBS = {"move", "sprint", "look", "talk", "alt_talk", "wait", "melee", "heavy", "disarm", "witness",
         "heat", "enter_car", "drive", "follow", "crouch", "photo", "lock_on", "cover"}

# mission key -> {objective id: [verbs]}
# one at a time: heavy, disarm, sprint, alt_talk and heat come from gameplay at the moment they are needed (24 Dec)
TEACH = {
    "dusk_on_broadway": {"o1": ["talk"], "o2": ["move", "look"], "o6": ["wait"],
                         "o7": ["melee"], "o7b": ["witness"]},
    "hack": {"o2": ["enter_car"], "o3": ["drive"]},
    "surcharge": {"o2": ["follow"]},
    "contact_sheet": {"o3": ["crouch"], "o4": ["photo"]},
    "independence_day": {"o8b": ["lock_on", "cover"]},
}

WAIT_TEXT = "Use the desk to wait for 11 p.m."

WITNESS = {
    "id": "o7b", "type": "chase", "target": "char.mr_lefkowitz", "catchDistanceM": 3, "vehicleAllowed": False,
    "text": "Stop Mr. Lefkowitz, or let him call",
    "witness": {
        "name": "Mr. Lefkowitz",
        "from": "interior.corwin_lobby",
        "to": "Broadway & W 31st St",
        "head": "about 15 m start; walks fast, can't run (slippers). Reaches the box in about 25 s.",
        "resolve": ["catch", "intimidate", "payWitness", "let_go"],
        "onStopped": {"setFlags": ["flag.m01_witness_stopped"],
                      "note": "No report, no heat. He goes back in grumbling."},
        "onCalled": {"setFlags": ["flag.m01_witness_called"], "heat": 1,
                     "report": "The night clerk at the Corwin, W 31st St. Desk jacket, dark trousers. Struck a man.",
                     "note": "A radio car rolls up Broadway about 20 s later and collects the stick-up man off "
                             "the sidewalk; its cone sweeps the Corwin's glass. Stay out of the cone until it turns onto 32nd (first heat lesson; "
                             "the engine's 'Lose the police' gate before o8 does the rest)."},
        "lines": {
            "start": ["char.odessa_pruitt", "Mr. Arce! Lefkowitz is running for the police box! They'll want your name!"],
            "run": ["char.mr_lefkowitz", "Police! I'm getting the police! In my own lobby!"],
            "intimidate": ["char.teddy_arce", "Go back to bed, Mr. Lefkowitz. Nobody saw anything."],
            "payWitness": ["char.teddy_arce", "Here. Buy yourself new slippers. You were asleep."],
            "caught": ["char.mr_lefkowitz", "All right! All right! I was going for the newspaper."],
            "called": ["char.mr_lefkowitz", "Yes, the Corwin. The night man hit him. Hit him good."],
        },
    },
    "onLose": {"note": "Not a fail. If he reaches the box, onCalled applies and the mission goes on."},
    "note": "Gameplay audit fix 1: the police mechanic is played, not told. UI marks the witness and the box "
            "(gameplay `witness {kind: 'heading'}`). Intimidate and payWitness are gameplay's verbs, offered on the "
            "context button when the player closes in.",
}


# Combat `weapons` means the PLAYER's weapons (gameplay's reading, 2 Dec). Where a table listed the enemies' weapons,
# they move to `enemyWeapons`; otherwise enemies use their archetype's combat.weapon default.
ENEMY_WEAPONS = {("surcharge", "o5b"), ("five_am", "o2d"), ("shoebox", "o7")}
PLAYER_WEAPONS = {("exposure", "o7b"): ["item.mercer_38_pocketbook"]}  # Delphine carries her snub-nose, not a service revolver


def _o(m, i):
    return next((o for o in m["objectives"] if o["id"] == i), None)


def apply_one(m):
    k = m["id"].split(".", 1)[1]
    if k == "dusk_on_broadway":
        _o(m, "o4").pop("requireNoHeat", None)          # fix 2: no heat gate before the police are taught
        _o(m, "o6")["text"] = WAIT_TEXT                  # fix 4
        o7 = _o(m, "o7")
        o7["tutorial"] = "melee + disarm (a heavy blow into a staggered gunman knocks the gun out)"
        if not _o(m, "o7b"):
            i = m["objectives"].index(o7)
            m["objectives"].insert(i + 1, dict(WITNESS))
        o8 = _o(m, "o8")
        o8["text"] = "Check on Mrs. Pruitt in the lobby"
        for a in ("npc.stickup_man", "npc.sro_resident"):
            if a not in m["archetypes"]:
                m["archetypes"].append(a)
    if k == "night_desk":
        o = _o(m, "o7")
        if o and o["type"] == "wait":
            o["text"] = WAIT_TEXT
        if "npc.prentiss_mover" not in m["archetypes"]:
            m["archetypes"].append("npc.prentiss_mover")
    if k == "surcharge":
        m["mobile"] = m["mobile"].replace(" Pushing a rack is one held button.", "")   # fix 5: no such control
        if "npc.carrier_muscle" not in m["archetypes"]:
            m["archetypes"].append("npc.carrier_muscle")
    for o in m["objectives"]:
        if (k, o["id"]) in ENEMY_WEAPONS and o.get("weapons"):
            o["enemyWeapons"] = o.pop("weapons")
        if (k, o["id"]) in PLAYER_WEAPONS:
            o["weapons"] = PLAYER_WEAPONS[(k, o["id"])]
    for oid, verbs in TEACH.get(k, {}).items():
        o = _o(m, oid)
        assert o is not None, (k, oid)
        assert set(verbs) <= VERBS, verbs
        o["teach"] = verbs
