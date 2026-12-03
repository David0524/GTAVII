# Naming: real places, parody brands (user decision, 2026-12-02)

> User: "As far as names, keep iconic places. Empire State Building, Chelsea Hotel, Flatiron are all fine.
> I'm just more worried about brands. Look at how GTA renames brands. It's a COMPLETE rip off. They are like
> 75% similar, not 95%."

This **replaces** the earlier "no real landmark names" rule.

## 1. Places keep their real names
Landmarks, buildings, streets, squares, parks, stations, neighbourhoods and hotels known by their place name:
Empire State Building, Flatiron Building, Chelsea Hotel, Grand Central Terminal, Pershing Square, Times Square,
Herald Square, Bryant Park, Penn Station, Madison Square Garden, the Garment District, Hell's Kitchen, and so on.
- **Restore** any place name we invented only to dodge the old rule.
- The brand test must stop flagging place names; it checks **brands** only.

## 2. Brands get GTA-style parodies (~75% similar, never ~95%)
Anything that is a **company, product or trade name** gets a parody: airlines, department stores, cars, taxis,
utilities, newspapers, magazines, cigarettes, beer, soda, food chains, banks, record labels, TV and radio, and
consumer goods. That includes buildings named after a company (the Chrysler Building, the Pan Am Building) and the
logos on them.

How GTA does it, and how we do it:
- **Recognisable at a glance, legally distinct up close.** Keep the rhythm, the first sound or the trade-dress *feel*
  (colour family, typographic era, layout idea), but change the word and draw the logo fresh.
  Rough rule: a New Yorker in 1974 gets the joke in one second, and nobody could mistake it for the real mark.
- **Often a pun or a satirical jab** at the product or the era (GTA's approach). Period-appropriate 1974 humour.
- **Never** the real word with one letter changed, the real logo traced, or the exact colours and layout copied.
  That's the 95% we avoid.
- **Not too distant either.** A name with no echo of the original (for example "Hudson Union" for the power company,
  or "Garrity Fareway" for the cab company) misses the target. Revise those toward ~75%.

Examples of the *style* (narrative owns the final list):
- Pan Am / Pan Am Building → "Pan Amity" (already at ~75%) ✓
- Chrysler Building → "Chrysalis Building" ✓
- Macy's → a parody with the same rhythm and the red-star feel, drawn fresh
- Checker cab, Con Edison, the Daily News, Coca-Cola, Marlboro, Schaefer beer, Nathan's, Horn &amp; Hardart → parodies at ~75%

Ruling R1 (narrative, 3 Dec): buildings whose name is a live company's trade name keep the parody, including MetLife (Megapolitan Life Tower) and New York Life (New Yawk Life Building). Places named after a place, a person or the building itself stay real (Empire State, Flatiron, Hotel Chelsea, Hotel Pennsylvania, MSG, Grand Central). Details: docs/narrative/NAMING_RULINGS.md.

## 3. Process
- **Narrative** owns `content/brands.json`: real → parody, a one-line joke, an art-direction note, and a
  `similarity` self-rating (target 0.7–0.8). It is reviewed by oversight.
- **UI, engine, interiors, vehicles and audio** use only names from `content/brands.json`.
- Every parody goes on the **pre-ship trademark check list**. The user accepts GTA-style parody; a lawyer reviews
  before release.
