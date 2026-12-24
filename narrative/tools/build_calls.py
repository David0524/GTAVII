#!/usr/bin/env python3
"""Phone 'info' calls (phone.json effect info.<who>): content/dialogue/call_<who>.json.
One line is picked per call (shuffle-bag over the lines whose `if` holds); text-only (voiced: false, audio's file limit).
The lead doesn't speak, so the lines are lead-neutral. Each line is 90 characters or fewer."""
import json
from pathlib import Path

C = Path(__file__).resolve().parents[2] / "content" / "dialogue"
A2, A3 = "flag.act2_started", "flag.act3_started"

CALLS = {
 "bernard": ("char.bernard_ostrow", "Bernard Ostrow on the phone, reading something aloud, delighted by it.", [
   ("dry", "'Notwithstanding the foregoing.' Four words to say 'we lied above.' I love lawyers.", None),
   ("pleased", "I read your paper twice. The second time it was worse. Come up, I'll show you where.", None),
   ("dry", "Forty years I typed what people said in court. Ask me how often it was true.", None),
   ("grave", "Corwin Residential Associates. Three partners. One of them signs very large.", "flag.corwin_sold"),
   ("low", "Carbons keep. That's the beauty of carbons. Somebody always keeps one.", A3)]),
 "kearney": ("char.pat_kearney", "Desk Sergeant Kearney at Midtown Central, phone on his shoulder.", [
   ("gruff", "Midtown Central, Kearney. Quiet night. Two drunks and a man who bit a horse.", None),
   ("gruff", "Booked? Nobody you'd know. Nobody you'd admit to knowing.", None),
   ("low", "Don't call here, Arce. Call the coffee shop on Ninth. I'm there at six.", A2),
   ("low", "Wurtz's people came through the back twice tonight. Nothing on paper. Draw your own map.", A2)]),
 "rita": ("char.rita_haines", "Rita Haines behind the Arden lobby bar, glasses clinking.", [
   ("dry", "The word is the ice machine's broke and Bauer's counting the limes.", None),
   ("low", "Lonnie was in. Sat by the door. Didn't drink. That's never good.", None),
   ("warm", "Club's got a hundred dollars and twenty opinions. Don't tell anybody I said 'club.'", None),
   ("low", "Two men in good shoes asked who keeps the club book. I said what book?", A2)]),
 "marjorie": ("char.marjorie_kell", "Marjorie Kell in Howard Lisle's outer office, voice kept low.", [
   ("formal", "Mr. Lisle is in conference. Mr. Lisle is always in conference.", None),
   ("formal", "I can take a message. I take all his messages. I keep the carbons too.", None),
   ("low", "He had me retype the Corwin papers. The dates moved. I don't know why dates move.", "flag.corwin_sold"),
   ("low", "Don't call this number again. Call the drugstore on Madison and ask for Margie.", A3)]),
 "nora": ("char.nora_finch", "Nora Finch at the city desk, typewriters behind her.", [
   ("brisk", "Wire's got nothing. Wire's got a cat stuck in a crane in Queens. Give me something.", None),
   ("brisk", "My editor wants a fire or a murder by nine. You know any fires?", None),
   ("low", "Somebody's buying up hotels below Thirty-Fourth with very clean money. Know why?", "flag.corwin_sold"),
   ("low", "I got a call telling me to drop the Corwin. Anonymous. Now I'm interested.", A3)]),
 "whitlock": ("char.gordon_whitlock", "Gordon Whitlock at Ashgrove Trust, the line very quiet.", [
   ("formal", "Your standing with the bank is satisfactory, Mr. Varelas. For now.", None),
   ("formal", "Rates are seven and a quarter and climbing. Borrow on Monday, regret on Friday.", None),
   ("careful", "Your note comes due at month's end. The committee likes punctual men.", "flag.act3_started"),
   ("careful", "Mr. Lisle's associates have a very generous line with us. I mention it.", A2)]),
 "calloway": ("char.ruth_calloway", "Ruth Calloway, Special Prosecutor's office, from a pay phone of her own.", [
   ("brisk", "Not on this line. Herald Square, the lunch counter, tomorrow. Order the soup.", None),
   ("low", "Keep writing things down. Dates, plates, who said what. Paper wins.", None),
   ("low", "I can't promise you anything. I can promise I'll read it.", None),
   ("grave", "If it's the ledger, don't tell me on the phone. Don't tell anybody on the phone.", A3)]),
}

for who, (spk, ctx, lines) in CALLS.items():
    out = []
    for i, (emo, text, cond) in enumerate(lines, 1):
        assert len(text) <= 90, (who, len(text), text)
        ln = {"id": f"l{i}", "speaker": spk, "emotion": emo, "text": text}
        if cond: ln["if"] = cond
        out.append(ln)
    d = {"id": f"dlg.call_{who}", "context": ctx, "channel": "phone", "pick": "one", "voiced": False,
         "note": f"phone.json effect info.{who}: one eligible line per call, shuffle-bag; subtitles only", "lines": out}
    (C / f"call_{who}.json").write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
print(f"calls: {len(CALLS)} scripts, {sum(len(v[2]) for v in CALLS.values())} lines")
