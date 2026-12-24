# Naming rulings

Rulings on edge cases under `docs/briefs/NAMING.md` (user decision, 2 Dec 2026: "keep iconic places… I'm just more
worried about brands"). Narrative decides; oversight reviews. Display names come only from `content/landmarks.json` and
`content/brands.json`.

## R1. Buildings named after a company keep the parody (3 Dec 2026)

**Question (oversight):** the map shows "New Yawk Life Bldg" and "Megapolitan Tower", but "Hotel Chelsea" and
"Flatiron Bldg" are real. Should landmark buildings named after insurers go back to their real names?

**Ruling:** no, they keep the parody. The test is whether the building's name is a company's live trade name.

| Real building | Named after | In game (full / map label) |
|---|---|---|
| Metropolitan Life Insurance Company Tower | MetLife (active insurer, registered marks) | **Megapolitan Life Tower** / Megapolitan Tower |
| New York Life Building | New York Life (active insurer, registered marks) | **New Yawk Life Building** / New Yawk Life Bldg |
| Chrysler Building | Chrysler (carmaker) | **Chrysalis Building** / Chrysalis Bldg |
| Pan Am Building | Pan Am (airline; the mark still trades) | **Pan Amity Building** / Pan Amity Bldg |
| Allied Chemical Tower (One Times Square) | Allied Chemical | **Appalled Chemical Tower** / Appalled Tower |
| Macy's Herald Square | Macy's | **Mercy's** / Mercy's |

Real names stay for places named after a place, a person or the building itself: Empire State Building, Flatiron
Building, Hotel Chelsea, Hotel Pennsylvania, Madison Square Garden, Grand Central Terminal, Times Square, Herald Square.

**Why:**
1. NAMING.md §2 already says it: "That includes buildings named after a company (the Chrysler Building, the Pan Am
   Building) and the logos on them." Making MetLife and New York Life real would break that and leave Chrysalis and
   Pan Amity as the odd ones out.
2. The user's worry is brands. "MetLife" and "New York Life" are live insurance brands, and the buildings carry those
   names in carved letters (signage in `landmarks.json`). On screen it's a corporate mark, not a place name.
3. GTA precedent: GTA IV renames these exact kinds of towers (MetLife → "GetaLife Building") and keeps the shapes.
   Players read a parodied corporate tower as the joke, not as a mistake.
4. The silhouettes, clock faces and terra cotta stay exact, so the place still reads as itself.

**If the user prefers real names**, it's a one-field change per entry in `content/landmarks.json` (`name`, `short`,
`signage[].text`). Every surface reads from there.

**Every surface must match:**
- UI map labels: `short`. Pause-menu and loading text: `name`.
- Engine and interiors signage: `signage[].text`.
- Audio: say "the Megapolitan tower" and "the New Yawk Life building". No line may say "Met Life" or "New York Life".
- Code comments may name the real building for reference; strings may not.

## R2. Old hotels and offices on Broadway, 29th to 33rd (24 Dec 2026)

| Real building | In game | Why |
|---|---|---|
| Hotel Breslin, 29th & Broadway | **Hotel Breslin** | A place name; the hotel no longer trades under it |
| Hotel Martinique, 32nd to 33rd | **Hotel Martingale** | The name is in use by a working chain hotel, and the building was a run-down hotel in the 1970s |
| Grand Hotel, 31st & Broadway | **The Grand** ("TRANSIENT · WEEKLY") | Descriptive; no search found a hotel trading there now |
| Gilsey House, 29th & Broadway | no hotel sign; trade signs in the shopfronts | Closed as a hotel in 1911 |
| 1250 Broadway | **1250**, the number only | An address, not a name |

The Corwin has 11 stories, matching the built hotel. Its sign reads HOTEL CORWIN with E, L and R dead: "HOT  CO WIN".

## R3. 42nd Street and Fifth Avenue stores (24 Dec 2026)

| Real | In game | Why |
|---|---|---|
| Hotel Commodore, E 42nd St | **Hotel Commodore** | A place; closed in 1976 and no longer trades |
| Lord & Taylor, 424 Fifth Ave | **Lordling & Tailor** | The name is still a live retail brand |
| Arnold Constable, Fifth Ave at 40th St | **Arnold Cummerbund & Co.** | A company name; the store was open until March 1975 |
| Horn & Hardart, W 42nd St | **Hoarder & Hart** | Already ruled (brands.json) |
