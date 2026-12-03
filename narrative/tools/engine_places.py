"""Python port of the engine's place resolver (engine src/mission/places.ts, branch claude/tenderloin-74-engine-qi54lt),
so narrative tools can check content against the real street graph (public/data/streets.json: [{n, p:[x,z,...]}]).
Only what narrative needs: intersections ("A & B", with the East/West swap at 5th Ave), block faces
("W 37th St, 9th–10th Ave", optional side) and loc.* places (at + between + side). Kept in step by hand; the
engine's resolver is the source of truth."""
import math
import re


def norm(s):
    s = s.lower().strip()
    s = re.sub(r"^w\.? ", "west ", s)
    s = re.sub(r"^e\.? ", "east ", s)
    s = re.sub(r" st\.?$", " street", s)
    s = re.sub(r" ave?\.?$", " avenue", s)
    s = re.sub(r" pl\.?$", " place", s)
    s = re.sub(r" sq\.?$", " square", s)
    s = re.sub(r"^ave(nue)? of the americas$", "6th avenue", s)
    return re.sub(r"\s+", " ", s)


def _segx(ax, az, bx, bz, cx, cz, dx, dz):
    r1, r2, s1, s2 = bx - ax, bz - az, dx - cx, dz - cz
    den = r1 * s2 - r2 * s1
    if abs(den) < 1e-9:
        return None
    t = ((cx - ax) * s2 - (cz - az) * s1) / den
    u = ((cx - ax) * r2 - (cz - az) * r1) / den
    return (ax + r1 * t, az + r2 * t) if 0 <= t <= 1 and 0 <= u <= 1 else None


def _closest(p, x, z):
    best = (math.inf, 0, 0)
    for k in range(2, len(p), 2):
        ax, az, dx, dz = p[k - 2], p[k - 1], p[k] - p[k - 2], p[k + 1] - p[k - 1]
        t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz or 1)))
        qx, qz = ax + dx * t, az + dz * t
        d = math.hypot(qx - x, qz - z)
        if d < best[0]:
            best = (d, qx, qz)
    return best


class Places:
    def __init__(self, streets, places):
        self.by = {}
        for s in streets:
            self.by.setdefault(norm(s["n"]), []).append(s["p"])
        self.places = places
        self.misses = []
        self._cache = {}

    def _cross(self, at):
        names = [norm(x) for x in at.split("&")]
        A, B = self.by.get(names[0]), self.by.get(names[1]) if len(names) > 1 else None
        if not A or not B:
            return None
        for a in A:
            for b in B:
                for i in range(2, len(a), 2):
                    for j in range(2, len(b), 2):
                        X = _segx(a[i - 2], a[i - 1], a[i], a[i + 1], b[j - 2], b[j - 1], b[j], b[j + 1])
                        if X:
                            return X
        best, bx, bz = math.inf, 0, 0
        for P, Q, onA in ((A, B, True), (B, A, False)):
            for a in P:
                for i in range(0, len(a), 2):
                    for b in Q:
                        d, qx, qz = _closest(b, a[i], a[i + 1])
                        if d < best:
                            best, bx, bz = d, (a[i] if onA else qx), (a[i + 1] if onA else qz)
        return (bx, bz) if best < 100 else None

    def intersection(self, at):
        if at in self._cache:
            return self._cache[at]
        r = self._cross(at)
        if not r:
            sw = re.sub(r"\b(W|West)\b\.?", "East", at)
            r = self._cross(sw) if sw != at else None
        if not r:
            se = re.sub(r"\b(E|East)\b\.?", "West", at)
            r = self._cross(se) if se != at else None
        self._cache[at] = r
        return r

    def mid_block(self, street, between):
        a, b = self.intersection(f"{street} & {between[0]}"), self.intersection(f"{street} & {between[1]}")
        if not a and not b:
            return None
        if not a or not b:
            return a or b
        return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)

    def resolve(self, ref):
        if not ref:
            return None
        if ref.startswith("loc."):
            p = self.places.get(ref)
            if not p:
                return self._miss(ref)
            r = self.mid_block(p["at"], p["between"]) if p.get("between") else self.intersection(p["at"])
            return r or self._miss(ref)
        clean = re.sub(r"\([^)]*\)", "", ref).strip().rstrip(",")
        clean = re.sub(r"^beneath\s+", "", clean, flags=re.I)
        body = re.sub(r",\s*(NE|NW|SE|SW)\s+corner$", "", clean, flags=re.I)
        body = re.sub(r",\s*(north|south|east|west)\s+side$", "", body, flags=re.I).strip()
        m = re.match(r"^([^,&]+),\s*([^,–-]+?)\s*[–-]\s*([^,]+?)$", body)
        if m:
            a, b = m.group(2).strip(), re.sub(r"\bAves\b", "Ave", m.group(3).strip(), flags=re.I)
            if re.match(r"^\d+(st|nd|rd|th)$", a, re.I) and re.search(r" Ave$", b, re.I):
                a += " Ave"
            if a.lower() == "madison": a = "Madison Ave"
            r = self.mid_block(m.group(1).strip(), [a, b])
            return r or self._miss(ref)
        if "&" in body:
            return self.intersection(body) or self._miss(ref)
        return self._miss(ref)

    def _miss(self, ref):
        if ref not in self.misses:
            self.misses.append(ref)
        return None
