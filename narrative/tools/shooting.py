"""Shooting-script layer for the first three story missions' cutscenes (oversight 2 Dec 2026, for UI's cinematics milestone).
Additive fields on the script layer (shot ids untouched):
  shot.cutOn        action | lineEnd | look | beat
  shot.performance  [{who, face, eyes, body, lipSync: full|partial|none}]
  cutscene.subtitles {"dlg.x#lN": [line, line]}  (at most 42 chars per line, at most 2 lines, natural breaks)
Pacing is RDR2 tempo: a 0.6-1.2 s hold after a line before the cut (already in durationSec via the builder), and one
silent breath shot per scene. Written by the lead writer."""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
CUT = ROOT / "content" / "cutscenes"
DLG = ROOT / "content" / "dialogue"
T, M, P, O, H, D = "char.teddy_arce", "char.carl_mayhew", "char.vic_prentiss", "char.odessa_pruitt", "char.walter_hollis", "char.delroy_tate"


def pf(who, face, eyes, body="", lip="full"):
    return {"who": who, "face": face, "eyes": eyes, "body": body, "lipSync": lip}


PERF = {
 "cut.m01_opening": {
  "s1": ("beat", []),
  "s2": ("beat", [pf(T, "neutral, tired", "on the traffic", "hands in pockets, weight on one hip", "none")]),
  "s3": ("look", [pf(T, "a flicker of old pride, then nothing", "up Broadway, toward where Mayhew will come from", "shoulders square up like a cop, then drop", "none")]),
  "s4": ("action", [pf(T, "-", "-", "thumb turns the Saint Christopher medal through the shirt", "none")]),
  "s5": ("lineEnd", [pf(M, "a big man's grin, warm and a little too wide", "on Teddy, never blinking", "arms open as he crosses Fifth against the light", "full")]),
  "s6": ("lineEnd", [pf(T, "polite, guarded; the corner of the mouth refuses to smile", "on Mayhew's hands, not his face", "", "full"),
                     pf(M, "fond and amused, like a man visiting a dog he gave away", "on Teddy", "taps the prow's stone like he owns it", "full")]),
  "s7": ("beat", [pf(M, "already turning away", "uptown", "a wave over his shoulder: 'walk with me'", "partial")]),
 },
 "cut.m01_offer": {
  "s1": ("action", []),
  "s2": ("lineEnd", [pf(M, "voice drops, the grin goes flat", "on the street both ways before he speaks", "leans in under the awning", "full")]),
  "s3": ("lineEnd", [pf(T, "no expression; the word lands like a fact", "straight at Mayhew", "", "full")]),
  "s4": ("lineEnd", [pf(M, "selling now; eyebrows up on 'favor'", "on Teddy", "counts 'two hundred' on his fingers", "full"),
                     pf(T, "jaw set", "on the fingers", "", "none")]),
  "s5": ("beat", [pf(T, "held; let the player read him", "down, then up at Mayhew", "", "none")]),
  "s6": ("action", [pf(M, "-", "-", "walks off downtown, hands in pockets, not looking back", "partial")]),
 },
 "cut.m02_crullers": {
  "s1": ("action", []),
  "s2": ("lineEnd", [pf(P, "a salesman's beam, eyebrows high", "sweeping the room for an ally", "box held up like a trophy", "full")]),
  "s3": ("lineEnd", [pf(T, "flat; he doesn't stand", "on the box, then on Prentiss", "", "full")]),
  "s4": ("lineEnd", [pf(P, "friendly, but the smile doesn't move with the words", "on Teddy, too long", "leans on the ledge, too close to the glass", "full")]),
  "s5": ("lineEnd", [pf(O, "still; a church face", "straight ahead, out the window", "hands folded on her bag", "full")]),
  "s6": ("lineEnd", [pf(P, "the beam slips for one frame, then comes back", "on Odessa", "holds out the card; she doesn't take it", "full")]),
  "s7": ("beat", []),
  "s8a": ("lineEnd", [pf(T, "dry", "on the card", "pockets it", "full")]),
  "s8b": ("lineEnd", [pf(T, "dry, a little dangerous", "on Prentiss", "slides the card back under the glass", "full")]),
  "s9": ("beat", [pf(P, "laughing it off", "on Teddy", "backs out the door", "full"), pf(O, "the smallest smile", "on Teddy", "", "none")]),
 },
 "cut.m02_shipmate": {
  "s1": ("beat", []),
  "s2": ("lineEnd", [pf(H, "delighted; a seaman's grin with two teeth missing", "on the door", "waves Teddy in with the radio hand", "full")]),
  "s3": ("action", [pf(T, "effort, then giving up", "on the sash", "both hands on the window, it won't move", "full"), pf(H, "amused", "on Teddy's back", "", "full")]),
  "s4": ("beat", []),
  "s5": ("lineEnd", [pf(H, "the joke goes out of his face", "on Teddy, for the first time steady", "", "full")]),
  "s6": ("lineEnd", [pf(T, "honest; he doesn't know either", "down", "", "full")]),
  "s7": ("lineEnd", [pf(H, "chin up, proud and frightened", "on the stuck window", "", "full")]),
  "s8": ("beat", [pf(T, "a promise", "on Hollis", "hand on the door frame", "full"), pf(H, "-", "-", "turns the radio up a notch", "none")]),
 },
 "cut.m03_the_rules": {
  "s1": ("beat", []),
  "s2": ("lineEnd", [pf(D, "a big easy grin", "on Teddy, approving", "arms folded on the cab roof", "full")]),
  "s3": ("lineEnd", [pf(T, "the first real smile of the game", "on the cab", "", "full")]),
  "s4": ("lineEnd", [pf(D, "mock-stern", "on Teddy", "dangles the keys, doesn't let go", "full")]),
  "s5": ("lineEnd", [pf(D, "teaching; serious about it", "following his own pointing hand", "a finger per rule: up, down, 'does what it wants'", "full")]),
  "s6": ("lineEnd", [pf(D, "deadly serious for one line", "straight at Teddy", "", "full")]),
  "s7": ("action", []),
  "s8": ("lineEnd", [pf(T, "warm", "after Delroy", "drops into the driver's seat", "partial")]),
 },
}


def split_sub(text, n=42):
    if len(text) <= n: return [text]
    # prefer a break after punctuation nearest the middle, within the limit
    cands = [m.end() for m in re.finditer(r"[.,;:!?…—] ", text) if m.end() - 1 <= n and len(text) - m.end() <= n]
    if not cands:
        cands = [m.start() for m in re.finditer(r" ", text) if m.start() <= n and len(text) - m.start() - 1 <= n]
        # avoid breaking between an article/preposition and its noun
        cands = [c for c in cands if text[:c].split()[-1].lower() not in ("a", "an", "the", "of", "to", "in", "on", "my", "your", "his", "her")] or cands
    if not cands: return [text]
    mid = len(text) / 2
    c = min(cands, key=lambda i: abs(i - mid))
    return [text[:c].strip(), text[c:].strip()]


def apply():
    lines = {}
    for f in DLG.glob("*.json"):
        d = json.loads(f.read_text())
        for l in d["lines"]:
            if l.get("text"): lines[f"{d['id']}#{l['id']}"] = l["text"]
    n = 0
    for cid, shots in PERF.items():
        f = CUT / f"{cid.split('.', 1)[1]}.json"
        c = json.loads(f.read_text())
        subs = {}
        for sh in c["shots"]:
            if sh["id"] in shots:
                cut, perf = shots[sh["id"]]
                sh["cutOn"] = cut
                if perf: sh["performance"] = perf
            for r in sh.get("dialogue", []):
                if r in lines:
                    parts = split_sub(lines[r]); assert all(len(x) <= 42 for x in parts) and len(parts) <= 2, (r, parts)
                    subs[r] = parts
            if "framing" in sh: sh["framing"] = sh["framing"].replace("WTC towers", "World Trading Towers")
        c["subtitles"] = subs
        c["shootingNote"] = "Shooting script (narrative): cutOn, performance (face, eyes, body, lipSync) and pre-broken subtitles (at most 42 chars and 2 lines). RDR2 tempo: hold 0.6-1.2 s after a line; one breath shot per scene."
        f.write_text(json.dumps(c, ensure_ascii=False, indent=2) + "\n"); n += 1
    print(n, "cutscenes given a shooting layer")


if __name__ == "__main__":
    apply()
