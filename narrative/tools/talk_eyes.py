#!/usr/bin/env python3
"""Whom each line is said to, for the shared talk camera (oversight, 24 Dec). Writes content/talk_eyes.json; --check: up to date,
every spoken line has a speaker and a listener, every listener is in the talk, and everybody who speaks in a staged scene is
staged, the lead, or offstage. With two people it is the other one. With three or more the order is written out below, one name a line."""
import json, sys
from pathlib import Path
C = Path(__file__).resolve().parents[2] / "content"
WORDS = {"player", "self", "all", "phone", "other"}
SAY = {k.strip(): v.split() for k, v in (r.split(":", 1) for r in """
act_desk_letter: teddy walter teddy odessa
ev_stoop_opera: stoop_wife stoop_husband stoop_wife all all
m01_stickup_after: teddy self teddy self odessa odessa teddy teddy teddy odessa teddy teddy teddy teddy self
m02_notice: teddy all all bernard odessa bernard teddy
m02_prentiss: all vic teddy all vic odessa vic vic teddy
m12_calloway: teddy ruth teddy ruth teddy teddy teddy teddy ruth teddy teddy ruth teddy ruth teddy teddy
m04_baek_envelope: jung hector hector hector teddy hector teddy
m04_brawl_after: teddy teddy jung teddy teddy
m04_feld: teddy sam teddy teddy sam teddy dwayne teddy
m06_payout_table: delphine all all delphine tina delphine tina
m06_the_tax: delphine delphine delphine jimmy jimmy delphine delphine delphine
m07_dinner_sideways: teddy teddy carmen all teddy carmen all carmen all
m07_notices: teddy teddy teddy vic teddy
m08_rita: delphine delphine rita rita jimmy delphine jimmy delphine rita delphine delphine
m08_spotted: delphine jimmy self delphine lonnie
m09_ambush: self self all teddy delphine
m09_earl: teddy teddy earl teddy teddy teddy
m10_baek: teddy teddy teddy jung teddy teddy
m11_tina: delphine tina tina delphine tina delphine lonnie self
m16_baeks: nick mi nick nick jung nick jung jung jung nick jung
m16_lisle: nick nick howard nick nick self
m18_count: nick nick nick yiannis nick
m18_delphine: self self self
m18_plan: all yiannis nick yiannis nick
side_the_pot_2: teddy odessa teddy teddy teddy
side_the_pot_3: teddy teddy mi teddy teddy teddy
side_mayonnaise_2: player abe royce player player player player royce player
side_two_sides_2: player player player player player
side_two_sides_4: ramon fermin ramon fermin fermin player
side_red_rice_3: player player player player player odessa earl odessa
side_night_owl_special_1: player player takis player
side_night_owl_special_2: player player player player player
side_buckwheat_3: player player self mi noh mi
m19_heat: teddy teddy teddy teddy
m19_wake: teddy teddy teddy all all all vic all
m20_meeting: all howard all howard howard dennis nick nick
m21_bernard: teddy teddy teddy bernard bernard
m22_crowd: delphine rita phone rita delphine
m22_lobby_deals: nick nick nick nick nora self
m22_lobby_radio: all all teddy teddy teddy
m23_token_booth: token delphine self delphine self
m24_augie: nick augie nick nick nick nick augie nick hector nick augie
m26_false_alarm: all firefighter all odessa self teddy teddy phone delphine
m26_rumour: teddy teddy teddy manny all manny
m27_wurtz_club: delphine delphine dennis delphine dennis delphine dennis delphine rita
m28_lobby: teddy teddy teddy teddy all
m28_operators: self delphine delphine carmen delphine
m28_owner: odessa nick odessa nick odessa nick odessa nick all
m28_walk_b: all teddy teddy teddy teddy odessa
m29_handover: teddy ruth teddy teddy odessa nora odessa all teddy howard teddy other gus teddy
m30_baeks: nick nick jung nick nick
m31_count: delphine claudette claudette claudette claudette delphine rita
m31_twenty: delphine lonnie_gage lonnie_gage claudette
m32_call: nick nick nick nick nick nick eleni nick nick teddy
m32_prow: all all nick all all all all teddy nick teddy teddy teddy all all all all all all all nick nick nick nick all all all all all delphine all
side_october_envelope: delphine delphine rita delphine delphine rita delphine rita delphine claudette delphine delphine
side_october_reunion: teddy teddy cornelius cornelius teddy cornelius teddy cornelius teddy teddy teddy cornelius cornelius all
side_october_reunion_end: all teddy teddy odessa
side_practice_chair_grade: tina delphine tina ezekiel tina ezekiel self
side_screening: albertine lou player all harold pier17 harold pier17 self lou albertine lou player player
""".strip().splitlines())}
LEADS = {"char.teddy_arce", "char.delphine_moore", "char.nick_varelas"}
tail = lambda w: w.split(".", 1)[-1]

def main():
    err, out = [], {}
    stage = {}
    for s in json.loads((C / "scene_staging.json").read_text())["scenes"]: stage.setdefault(s["script"], []).append(s)
    off = {}
    for f in (*C.glob("missions/*.json"), *C.glob("side/*.json")):
        def walk(o):
            if isinstance(o, dict):
                if isinstance(o.get("script"), str): off.setdefault(o["script"], set()).update(o.get("offstage") or []); off[o["script"]].update((o.get("seats") or {}).keys())
                for v in o.values(): walk(v)
            elif isinstance(o, list):
                for v in o: walk(v)
        walk(json.loads(f.read_text()))
    used = set()
    for f in sorted((C / "dialogue").glob("*.json")):
        d = json.loads(f.read_text()); sid, key, lines, st = d["id"], f.stem, [l for l in d["lines"] if l.get("text")], stage.get(d["id"], [])
        for l in lines:
            if not l.get("speaker"): err.append(f"{key} {l['id']}: no speaker")
        sp = list(dict.fromkeys(l["speaker"] for l in lines)); lead = next((s["lead"] for s in st if s.get("lead")), None); live = [s for s in st if s["mode"] == "live"]
        ppl = list(dict.fromkeys(sp + [p["who"] for s in st for p in s["people"]] + ([lead] if lead else [])))
        for s in live:
            here = {p["who"] for p in s["people"]} | set(s.get("offstage", [])) | off.get(sid, set()) | ({s["lead"]} if s.get("lead") else LEADS)
            for w in sp:
                if w not in here: err.append(f"{key}: {tail(w)} speaks but is not staged ({s['mission']} {s['objective']})")
        def find(n):
            if n in WORDS: return n
            m = [p for p in ppl if tail(p) == n] or [p for p in ppl if tail(p).startswith(n)]
            if len(m) != 1: err.append(f"{key}: who is {n}? {m}"); return n
            return m[0]
        amb = d.get("channel") == "ambient"; phone = d.get("channel") == "phone" or key.startswith(("call_", "act_payphone_")) or bool(st) and not live
        if all(w in LEADS for w in sp) and len(sp) == 1: phone = False   # alone with a thought
        if key in SAY:
            used.add(key)
            if len(SAY[key]) != len(lines): err.append(f"{key}: {len(SAY[key])} listeners for {len(lines)} lines"); continue
            to = [find(n) for n in SAY[key]]
        elif len(sp) >= 3 or live and len(ppl) >= 3: err.append(f"{key}: three or more people, say who listens"); continue
        else:
            to = []
            for l in lines:
                rest = [p for p in ppl if p != l["speaker"]]
                to.append(rest[0] if rest else "other" if amb and len(lines) > 1 else "all" if amb else "self" if l["speaker"] in LEADS and not phone else "player")
        for l, t in zip(lines, to):
            if t == l["speaker"]: err.append(f"{key} {l['id']}: speaks to themself by name; write self")
        out[sid] = {**({"phone": True} if phone else {}), "to": {l["id"]: t for l, t in zip(lines, to)}}
    err += [f"{k}: no such script" for k in SAY.keys() - used]
    doc = {"_note": "Built by narrative/tools/talk_eyes.py; edit there. For every script, whom each line is said to: a cast id that is in the talk, or 'player' (whoever plays), 'other' (the second of two passers-by of the same kind), 'all' (the group: look round it), 'self' (a thought or an aside: look at nobody, keep the camera on the speaker), 'phone' (into a receiver). The camera is on the line's `speaker`; the speaker's eyes go to `to`; the others look at the speaker. `phone`: the two are not in one place.", "scripts": out}
    s = json.dumps(doc, ensure_ascii=False, indent=1) + "\n"; p = C / "talk_eyes.json"
    if "--check" in sys.argv:
        if not p.exists() or p.read_text() != s: err.append("talk_eyes.json: out of date")
    elif not err: p.write_text(s)
    print(*err, sep="\n"); print(f"talk eyes: {len(out)} talks, {sum(len(v['to']) for v in out.values())} lines, {len(SAY)} written by hand; {len(err)} errors"); sys.exit(bool(err))
main()
