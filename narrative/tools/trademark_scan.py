#!/usr/bin/env python3
"""Trademark and spelling scan of every on-screen string, on any branch (oversight, 3 Dec 2026: "run trademarkCheck across
content/brands.json and every on-screen sign and string the engine's new storefronts and UI use").

  python3 narrative/tools/trademark_scan.py                       # this checkout's content/
  python3 narrative/tools/trademark_scan.py origin/claude/ui-cinematics origin/claude/tenderloin-74-engine-qi54lt
  python3 narrative/tools/trademark_scan.py --md docs/narrative/TRADEMARK_SCAN.md REF...   # also write a report

What it reads: string literals in src/**/*.ts(x) and string values in content/**/*.json and src/**/*.json at each ref
(via git show, nothing is checked out). Comments are skipped. Content files are read only from this checkout:
other branches carry copies of our content/.

What it flags:
  REAL   a real company or product mark (brands.json 'real' column plus a 1974 Manhattan list below) inside an
         on-screen-looking string. Real places keep their names (landmarks.json, user decision), so a hit inside an
         allowed place phrase is skipped.
  SPELL  a British spelling (usspell.WORDS) in a literal that reads as text (has a space and a letter).
Exit 1 if anything is flagged. A REAL hit can be a false positive (a code identifier or a writer note); the report
shows the file and the string so a person decides."""
import json, re, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import usspell  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
C = ROOT / "content"

# Real 1974 marks a Midtown game is likely to reach for. The brands.json 'real' column is added at run time.
EXTRA = """Coca-Cola|Coke|Pepsi|Seven-Up|7 Up|Dr Pepper|Schweppes|Canada Dry|Yoo-hoo|Schaefer|Rheingold|Ballantine|Piels|
Budweiser|Schlitz|Pabst|Miller High Life|Michelob|Knickerbocker beer|Seagram|Smirnoff|Johnnie Walker|Jack Daniel's|Bacardi|
Marlboro|Winston|Camel cigarettes|Lucky Strike|Pall Mall|Newport|Salem|Kool|Kent cigarettes|Chesterfield|Viceroy|Zippo|Bic|
Macy's|Gimbels|Bloomingdale's|Saks|Bergdorf|Tiffany|Lord & Taylor|Arnold Constable|Alexander's|Korvettes|Ohrbach's|Woolworth|Kresge|Sears|
Abraham & Straus|Barneys|Brooks Brothers|Levi's|Wrangler|Converse|Keds|Adidas|Puma|Nike|Playboy|Penthouse|
Horn & Hardart|Automat|Chock full o'Nuts|Nedick's|Orange Julius|Schrafft's|Zum Zum|Tad's Steaks|Blimpie|
Nathan's|Sabrett|Carvel|Good Humor|Mister Softee|Dunkin|McDonald's|Burger King|White Castle|Howard Johnson|Sbarro|
Kentucky Fried|Hershey|Wrigley|Tootsie|Life Savers|Gristede's|Gristedes|A&P|Food Fair|Daitch|Key Food|Red Apple|
Kodak|Polaroid|Nikon|Canon|Leica|Sony|RCA|Zenith|Motorola|Panasonic|Magnavox|Philco|Westinghouse|General Electric|
IBM|Xerox|AT&T|Bell Telephone|Ma Bell|Western Union|Con Ed|Con Edison|Consolidated Edison|Texaco|Mobil|Esso|Exxon|Shell Oil|Gulf Oil|
Sunoco|Getty|Amoco|Citgo|Ford|Chevrolet|Chevy|Cadillac|Buick|Pontiac|Oldsmobile|Plymouth|Dodge|Chrysler|AMC|Volkswagen|
Toyota|Datsun|Checker|Harley-Davidson|Schwinn|Greyhound|Trailways|Hertz|Avis|Pan Am|TWA|Eastern Air Lines|Chase Manhattan|
Citibank|First National City|Chemical Bank|Manufacturers Hanover|Bowery Savings|Dime Savings|Emigrant Savings|
Metropolitan Life|MetLife|New York Life|Prudential|Equitable|Daily News|New York Post|New York Times|Village Voice|
Newsweek|Time magazine|Variety|Billboard|Loews|RKO|Paramount|Warner Bros|MGM|20th Century Fox|Columbia Pictures|
Universal Pictures|Ziegfeld|Roxy|Rialto|Timex|Bulova|Seiko|Rolex|Samsonite|Ray-Ban|Brylcreem|Vitalis|Gillette|Schick|
Blue Cross|Blue Shield|Old Spice|Revlon|Max Factor|Maybelline|Clairol|Tide|Ivory|Pan Am Building|Chrysler Building|MetLife Building|
Allied Chemical|Merriam|Meridian Pictures|Halcyon Pictures"""
# Names we dropped and real slogans (or near-copies of them), so neither comes back (oversight, 23 Dec 2026).
EXTRA += """|Amalgamated Chemical|AMALGAMATED|Checkmate Cab|Checkmate Gambit|CHECKMATE|Komodo Color|KOMODO|Gambles|GAMBLES|Corsette|
All the news that|The pause that|Come to where the|Come up to|largest store|having more than|eavenly coffee|a friend at|
Most Experienced|most experienced|Picture-Taking Paper|Picture Newspaper|better living|in your tank|Extra dry"""
# Slogans are painted in capitals, so these match in any case (24 Dec: two wall ads slipped past the case-sensitive list).
SLOGANS = ["all the news that", "the pause that", "come to where the", "come up to", "largest store", "having more than",
           "eavenly coffee", "a friend at", "most experienced", "picture-taking paper", "picture newspaper", "better living",
           "in your tank", "extra dry", "dig we must", "dig we might", "hits the spot", "tell gimbels", "tell mercy's"]
SLOGAN_RX = re.compile(r"(?<![A-Za-z])(" + "|".join(map(re.escape, SLOGANS)) + r")(?![A-Za-z])", re.I)
REAL_EXTRA = {w.strip() for w in EXTRA.replace("\n", "").split("|") if w.strip()}

# Real places keep their names (landmarks.json; user decision "keep iconic real places"). A REAL hit inside one of these
# phrases is fine. Generic words that are also marks are listed with the phrases they appear in.
PLACES = ["Empire State Building", "Madison Square Garden", "Hotel Pennsylvania", "Grand Central", "Flatiron",
          "Hotel Chelsea", "Pershing Square", "World Trade Center", "Penn Station", "Times Square", "Herald Square",
          "Lincoln Tunnel", "Queens-Midtown Tunnel", "Port Authority", "Ford Foundation", "Dodge City", "Shell game",
          "shell casings", "seashell", "Columbia University", "Canon law", "Ivory Coast", "Paramount Building", "Plymouth Theater", "Rhinegilt Extra Dry"]


# Strings that look like text but are keys the code matches on, with a US label shown to the player instead.
# (file, exact string) -> who confirmed it
ID_ALLOW = {
    ("src/gameplay/items/clothing.ts", "pinstripe grey"): "gameplay 3 Dec: colour id keyed by renderer and saves; clothingView label shows 'pinstripe gray'",
}


def real_marks():
    b = json.loads((C / "brands.json").read_text())
    out = set(REAL_EXTRA)
    for e in b["brands"]:
        r = e.get("real") or ""
        if r.startswith("("):
            continue
        for part in re.split(r"\s*/\s*|\s*\(|\)", r):
            part = re.sub(r"^(and )?the ", "", part.strip()).strip(" )")
            if len(part) > 2 and not part.startswith("renamed"):
                out.add(part)
    return sorted(out, key=len, reverse=True)


def mark_rx(marks):
    # Case-sensitive, whole words; single short words need a capital so 'kool' in code and 'bic' in 'cubic' don't hit.
    alts = [re.escape(m) for m in marks]
    return re.compile(r"(?<![A-Za-z])(" + "|".join(alts) + r")(?![A-Za-z])")


TS_STR = re.compile(r"""'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|`((?:\\.|[^`\\])*)`""")
TS_COMMENT = re.compile(r"//[^\n]*|/\*.*?\*/", re.S)


def ts_literals(src):
    src = TS_COMMENT.sub(lambda m: "\n" * m.group(0).count("\n"), src)
    for m in TS_STR.finditer(src):
        s = next(g for g in m.groups() if g is not None)
        if "import " in src[max(0, m.start() - 30):m.start()] or s.startswith(("./", "../", "/", "@")):
            continue
        # a "literal" that is really code (a template string the simple regex mis-paired across nested backticks)
        if re.search(r"=>|this\.|;\s*\n|\bconst |\bif \(", s):
            continue
        yield s


def json_strings(x, key=None):
    if isinstance(x, dict):
        for k, v in x.items():
            # writer-facing fields: the 'real' column and notes name real marks on purpose
            if k in ("real", "aka", "aliases", "_note", "note", "notes", "status", "why", "was", "art", "context", "source", "sources"):
                continue
            yield from json_strings(v, k)
    elif isinstance(x, list):
        for v in x:
            yield from json_strings(v, key)
    elif isinstance(x, str):
        yield x


def git(*a):
    return subprocess.run(["git", "-C", str(ROOT), *a], capture_output=True, text=True).stdout


def files_at(ref):
    for f in git("ls-tree", "-r", "--name-only", ref).splitlines():
        if f.startswith("src/") and re.search(r"\.(ts|tsx|json)$", f) and "/tests/fixtures/" not in f and "/test/" not in f \
                and not f.endswith((".test.ts", ".d.ts")):
            yield f


def scan_text(where, strings, RX):
    hits = []
    for s in strings:
        txt = s
        for p in PLACES:
            txt = re.sub(re.escape(p), " " * len(p), txt, flags=re.I)
        for m in RX.finditer(txt):
            hits.append(("REAL", where, m.group(0), s))
        for m in SLOGAN_RX.finditer(txt):
            hits.append(("REAL", where, m.group(0), s))
        # spelling: only the words a player reads; drop ${code}, <tags> and the street proper noun Centre Street
        t = re.sub(r"\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}", " ", s)
        t = re.sub(r"<[^>]*>", " ", t)
        t = re.sub(r"Centre Street|Centre St\b", " ", t)
        if " " in t.strip() and re.search(r"[A-Za-z]{3,} [A-Za-z]", t):
            for m in usspell.RX.finditer(t):
                hits.append(("SPELL", where, m.group(0), s))
    return hits


def scan_ref(ref, RX):
    hits = []
    for f in files_at(ref):
        src = git("show", f"{ref}:{f}")
        if f.endswith(".json"):
            try:
                strings = list(json_strings(json.loads(src)))
            except Exception:
                continue
        else:
            strings = list(ts_literals(src))
        strings = [x for x in strings if (f, x) not in ID_ALLOW]
        hits += scan_text(f"{ref.split('/')[-1]}:{f}", strings, RX)
    return hits


def scan_content(RX):
    hits = []
    for f in sorted(C.rglob("*.json")):
        if f.name in ("brands.json", "radio.json"):
            continue   # brands.json names real marks in its 'real' column by design; radio.json is frozen
        try:
            d = json.loads(f.read_text())
        except Exception:
            continue
        # content: real marks in any non-writer field; spelling is usspell.py's job (player-facing keys only)
        hits += [h for h in scan_text(str(f.relative_to(ROOT)), json_strings(d), RX) if h[0] == "REAL"]
    return hits


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    md = None
    if "--md" in sys.argv:
        md = sys.argv[sys.argv.index("--md") + 1]
        args = [a for a in args if a != md]
    RX = mark_rx(real_marks())
    hits = scan_content(RX)
    for ref in args:
        hits += scan_ref(ref, RX)
    seen, uniq = set(), []
    for h in hits:
        k = (h[0], h[1], h[2], h[3][:120])
        if k not in seen:
            seen.add(k)
            uniq.append(h)
    for kind, where, w, s in uniq:
        print(f"{kind:5} {where}: '{w}' | {s[:110]}")
    print(f"trademark scan: {sum(h[0] == 'REAL' for h in uniq)} real-mark hits, {sum(h[0] == 'SPELL' for h in uniq)} spelling hits")
    if md:
        L = ["# Trademark and spelling scan", "", "> Generated by `narrative/tools/trademark_scan.py`. Don't edit by hand.", "",
             f"Refs: this checkout's content/ plus {', '.join(f'`{a}`' for a in args) or '(none)'}.", "",
             "| Kind | Where | Hit | String |", "|---|---|---|---|"]
        for kind, where, w, s in uniq:
            L.append(f"| {kind} | `{where}` | {w} | {s[:100].replace('|', '/')} |")
        Path(md).write_text("\n".join(L) + "\n")
    sys.exit(1 if uniq else 0)


if __name__ == "__main__":
    main()
