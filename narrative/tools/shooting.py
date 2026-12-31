"""Shooting-script layer for the first three story missions' cutscenes (oversight 2 Dec 2026, for UI's cinematics milestone).
Additive fields on the script layer (shot ids untouched):
  shot.cutOn        action | lineEnd | look | beat
  shot.performance  [{who, face, eyes, body, lipSync: full|partial|none}]
  cutscene.subtitles {"dlg.x#lN": [line, line]}  (at most 42 chars per line, at most 2 lines, natural breaks)
Pacing is RDR2 tempo: a 0.6-1.2 s hold after a line before the cut (already in durationSec via the builder), and one
silent breath shot per scene. Written by the lead writer."""
import json, re
from pathlib import Path
import sys
if "--write" not in sys.argv:  # the films were edited by hand since; a plain run would undo that (it did once, 30 Dec)
    sys.exit("shooting.py rewrites hand-edited films. Nothing done. Use --write only if you mean it, and read the diff.")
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
  "s4": ("lineEnd", [pf(M, "selling now; eyebrows up on 'favor'", "on Teddy", "rubs thumb and finger together on 'a thousand'", "full"),
                     pf(T, "jaw set", "on the fingers", "", "none")]),
  "s5": ("beat", [pf(T, "held; let the player read him", "down, then up at Mayhew", "", "none")]),
  "s5a": ("lineEnd", [pf(T, "hard; the old cop voice", "on Mayhew", "doesn't step back", "full"), pf(M, "unbothered, almost fond", "on Teddy", "", "full")]),
  "s5b": ("lineEnd", [pf(T, "polite, a door half-shut", "on his watch, then Mayhew", "checks his watch", "full"), pf(M, "amused", "on Teddy", "", "full")]),
  "s5c": ("lineEnd", [pf(M, "pleased the question came", "on Teddy", "taps the folded notice in his breast pocket", "full"), pf(T, "flat", "on the pocket", "", "full")]),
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


# ---- Key scenes beyond M3 (oversight 2 Dec 2026): act openers and closers, the midpoint, the finale. RDR2 tempo. ----
DL, N, AM, B, MS, MAN = "char.delphine_moore", "char.nick_varelas", "char.anna_moretti", "char.bernard_ostrow", "char.mi_sook_baek", "char.manny_soto"
PERF.update({
 "cut.m09_concourse": {  # Act 1 closer
  "s1": ("action", [pf(T, "spent, alert", "back at the doors", "slows from a run to a walk, one hand on his ribs", "none"),
                    pf(DL, "flushed, almost laughing", "ahead, at the empty concourse", "heels in one hand", "none")]),
  "s2": ("lineEnd", [pf(T, "out of breath, half a grin", "on his own jacket", "pats the inside pocket, finds the envelopes", "full"),
                     pf(DL, "the laugh gone; doing the arithmetic", "on Teddy", "back against the tiles", "full")]),
  "s3": ("lineEnd", [pf(DL, "dry; pleased with herself and hiding it", "past him, at the stairs she came down", "", "full")]),
  "s4": ("lineEnd", [pf(T, "a laugh that doesn't make it out", "on her", "", "full")]),
  "s5": ("beat", [pf(T, "held; let the player read him", "down at the envelope, then up at her", "", "none")]),
  "s5a": ("lineEnd", [pf(T, "quiet, embarrassed by it", "on the envelope, not her", "holds it out", "full"),
                      pf(DL, "moved, and annoyed to be moved", "on Teddy", "weighs it in her hand without opening it", "full")]),
  "s5b": ("lineEnd", [pf(T, "flat; he believes it", "on her", "puts it back inside his jacket", "full"),
                      pf(DL, "cool; a door closing politely", "on the jacket", "", "full")]),
  "s6": ("beat", [pf(DL, "warm, at last", "on Teddy", "offers her hand", "full"), pf(T, "warm", "on her", "shakes it", "full")]),
 },
 "cut.m10_five_am": {  # Act 2 opener
  "s1": ("beat", [pf(T, "tired; a man at work before the sun", "on the flats under the truck", "hands in pockets, walking", "none")]),
  "s2": ("lineEnd", [pf(AM, "loud; the voice of a woman who has shouted over trucks for forty years", "on the palms, never on him", "works the hose across the leaves", "full")]),
  "s3": ("lineEnd", [pf(T, "flat; not proud of it", "on her, steady", "stops at the edge of the wet", "full")]),
  "s4": ("lineEnd", [pf(AM, "angry, and enjoying it", "straight at Teddy", "kinks the hose in her fist", "full")]),
  "s5": ("action", []),
  "s6": ("beat", [pf(T, "held; the job against the man", "on the tyre, then on her", "", "none")]),
  "s7a": ("lineEnd", [pf(T, "tired; hates the line as he says it", "on the money, not her", "holds out his hand", "full"),
                      pf(AM, "cold contempt", "on his hand", "slaps the bills into it, turns the hose on his shoes", "full")]),
  "s7b": ("lineEnd", [pf(T, "quiet", "away up the street", "", "full"),
                      pf(AM, "surprised, then a crack of a smile", "on Teddy", "pushes a potted palm into his arms", "full")]),
  "s8": ("lineEnd", [pf(AM, "low; the shouting stops", "up the street toward Ninth Ave", "", "full")]),
 },
 "cut.m17_two_bankers": {  # midpoint
  "s1": ("beat", [pf(N, "a host's ease, a little performed", "out at Madison", "hands behind his back at the window", "none"),
                  pf(DL, "composed; refuses to be impressed by the room", "on the fox stole on the dress form", "ledger squared on her knee", "none")]),
  "s2": ("lineEnd", [pf(N, "charming; the smile arrives before he turns", "on Delphine", "turns from the window", "full")]),
  "s3": ("lineEnd", [pf(DL, "brisk; facts, not a plea", "on Nick, never down at the page", "turns the ledger to face him", "full")]),
  "s4": ("lineEnd", [pf(N, "impressed despite himself; the charm drops a notch", "running down the columns", "a fingertip on one column", "full")]),
  "s5": ("lineEnd", [pf(DL, "cool; a long-held fact, not a grievance", "on Nick", "", "full")]),
  "s6": ("beat", [pf(N, "honest for the first time in the scene", "on Delphine, level", "sits down across from her", "full"),
                  pf(DL, "one eyebrow; she believes him and doesn't like that she does", "on Nick", "", "none")]),
 },
 "cut.m21_page_nine": {  # Act 2 closer
  "s1": ("beat", [pf(B, "absorbed; a scholar at his last case", "on the page under the glass", "bent close, magnifier steady", "none"),
                  pf(O, "patient", "on Bernard", "hands folded on her bag", "none"),
                  pf(T, "exhausted, still wired from the stairs", "on the ledger", "jacket still on, standing", "none")]),
  "s2": ("lineEnd", [pf(B, "precise; reading a man's voice like handwriting", "on the page", "the magnifier moves word by word", "full")]),
  "s3": ("lineEnd", [pf(B, "grave", "on Teddy, over the spectacles", "takes the spectacles off", "full")]),
  "s4": ("lineEnd", [pf(O, "steady; a church face that has decided", "straight ahead, at nobody", "", "full")]),
  "s5": ("lineEnd", [pf(T, "quiet; a confession said to a table", "on the ledger, never at them", "", "full")]),
  "s6": ("beat", []),
 },
 "cut.m22_the_address": {  # Act 3 opener
  "s1": ("beat", [pf(O, "still; dressed for church on a weeknight", "on the radio", "hat on, hands on her bag", "none")]),
  "s2": ("action", []),
  "s3": ("lineEnd", [pf(O, "quiet; something closes and something else opens", "on the radio, then on the empty chair beside her", "", "full")]),
  "s4": ("lineEnd", [pf(B, "dry, but his eyes are wet", "on Teddy", "folds the newspaper on his knee", "full")]),
  "s5": ("lineEnd", [pf(MAN, "nervous; wants to hand the phone to anybody", "on Teddy", "holds the receiver out over the glass", "full"),
                     pf(T, "the room goes away from him", "on the receiver", "takes it", "none")]),
 },
 "cut.m30_lobby_chair": {  # finale (Nick)
  "s1": ("beat", [pf(N, "a man walking into his own trial", "on the empty chair", "good suit, hat in his hand", "none")]),
  "s2": ("lineEnd", [pf(N, "humble; sweating and admitting it", "out at the street, not at her", "sits, knees together", "full"),
                     pf(O, "dry; she has waited eighteen years for this conversation", "out at the street", "", "full")]),
  "s3": ("lineEnd", [pf(N, "honest; three doors and no favourite", "on his hands", "", "full")]),
  "s4": ("lineEnd", [pf(O, "steady; the whole building in the question", "on Nick, for the first time", "turns her head", "full")]),
  "s5": ("beat", [pf(N, "held", "on his knees", "hands flat on his knees", "none")]),
  "s6a": ("lineEnd", [pf(N, "ashamed; can't hold her eye", "on the floor", "stands", "full"), pf(O, "cold; doesn't move an inch", "out at the street", "", "full")]),
  "s6b": ("lineEnd", [pf(N, "firm; a decision he can feel in his chest", "on Odessa", "loosens his tie and stays seated", "full"), pf(O, "dry, not yet won", "on the fan above them", "", "full")]),
  "s6c": ("lineEnd", [pf(N, "quiet; lighter than he's been all game", "on Odessa", "", "full"), pf(O, "moved, and fighting it", "on Nick", "puts her hand on his arm", "full")]),
  "s7": ("beat", [pf(N, "-", "-", "still in the chair", "none")]),
 },
 "cut.m31_the_vote": {  # finale (Delphine)
  "s1": ("beat", [pf(DL, "composed, sore; the cut on her cheek ignored", "over the room, counting heads", "standing by the sink", "none")]),
  "s2": ("action", []),
  "s3": ("action", [pf(DL, "asking without asking", "around the room, face by face", "holds up the key, then the ledger", "none")]),
  "s4": ("beat", [pf(DL, "held; she will abide by it either way", "across the room, counting", "", "none")]),
  "s5a": ("lineEnd", [pf(DL, "quiet, then warm", "on the chair", "pulls the dust sheet off one chair", "full")]),
  "s5b": ("lineEnd", [pf(DL, "steady; no disappointment shown", "on the women", "closes her fist on the key, pockets it", "full")]),
  "s5c": ("lineEnd", [pf(DL, "warm", "on Mi-sook", "sets her ledger beside Mi-sook's", "full"), pf(MS, "sharp, pleased", "on the two ledgers", "squares them edge to edge", "none")]),
  "s6": ("beat", [pf(DL, "the rule that matters, kept", "on the room", "", "none")]),
 },
 "cut.m32_prow": {  # finale (all three)
  "s1": ("beat", []),
  "s2": ("lineEnd", [pf(DL, "breathless, pleased", "on Teddy", "arriving fast on foot", "full"),
                     pf(N, "tired; a happy kind", "on his own car, half on the kerb", "leans on the fender", "full")]),
  "s3": ("lineEnd", [pf(T, "per ending: quiet / quiet / cold / tired", "uptown, then on them", "where he stood in the first shot of the game", "full")]),
  "s3p": ("beat", [pf(N, "out of frame", "out of frame", "hands only: tears slowly, a furrier's thumbs", "none")]),
  "s4": ("lineEnd", [pf(DL, "per resolution: warm / warm / steady", "on Teddy", "", "full"),
                     pf(N, "per resolution: warm / firm / ashamed", "on Teddy", "", "full")]),
  "s5": ("lineEnd", [pf(T, "the opening's line, older", "up at the Flatiron", "hands in pockets, the same hip as the opening; the pretzel is gone", "full")]),
  "s6a": ("beat", [pf(T, "decided; lighter than we've seen him", "downtown, ahead", "walks downtown beside Delphine", "full")]),
  "s6b": ("beat", [pf(T, "decided; a small private smile", "up Broadway", "walks uptown, as in the first shot", "full")]),
  "s6c": ("beat", [pf(T, "cold; nothing behind the eyes", "the sedan's back door", "gets in the back without looking round", "full")]),
  "s6d": ("beat", [pf(T, "tired, at peace with it", "the road", "drives; one glance at the empty prow", "full")]),
 },
})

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


def sub_cards(text):
    """One card (at most 2 lines of 42) when it fits; otherwise two cards split at the sentence break nearest the
    middle, returned as up to 4 lines: lines 1-2 are card 1, lines 3-4 card 2 (UI times cards by character share)."""
    one = split_sub(text)
    if all(len(x) <= 42 for x in one):
        return one
    cands = [m.end() for m in re.finditer(r"[.,;:!?…—] ", text) if m.end() <= 85 and len(text) - m.end() <= 84]
    assert cands, text
    c = min(cands, key=lambda i: abs(i - len(text) / 2))
    a, b = split_sub(text[:c].strip()), split_sub(text[c:].strip())
    return (a + [""] * (2 - len(a)) if len(a) < 2 else a) + b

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
                    parts = sub_cards(lines[r]); assert all(len(x) <= 42 for x in parts) and len(parts) <= 4, (r, parts)
                    subs[r] = parts
            if "framing" in sh: sh["framing"] = sh["framing"].replace("WTC towers", "World Trade Center")
        c["subtitles"] = subs
        c["shootingNote"] = "Shooting script (narrative): cutOn, performance (face, eyes, body, lipSync) and pre-broken subtitles (at most 42 chars and 2 lines per card; a line over 84 chars becomes two cards: lines 1-2, then 3-4). RDR2 tempo: hold 0.6-1.2 s after a line; one breath shot per scene."
        f.write_text(json.dumps(c, ensure_ascii=False, indent=2) + "\n"); n += 1
    print(n, "cutscenes given a shooting layer")


if __name__ == "__main__":
    apply()
