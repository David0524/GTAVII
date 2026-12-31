# Sources this work does not use, and why

Read a site's robots.txt BEFORE the first fetch by script. A closed site may still be looked at by a person in a browser.

| Site | Why |
|---|---|
| architechgallery.com, `/image` | robots.txt closes the folder (its text pages are open). Pictures fetched by mistake on December 31, 2026, deleted |
| iiif.digitalcommonwealth.org | robots.txt closes everything (the item pages of www.digitalcommonwealth.org are open). One picture fetched by mistake, deleted |
| www.geographicguide.com | robots.txt closes everything. One page fetched by mistake on December 31, 2026, nothing came of it |
| static.wixstatic.com | answers its robots.txt with 403: leave to a person |
| blogspot pages, vintag.es, oldparkedcars.com, daytoninmanhattan: `/search` | closed by robots.txt; post pages and sitemap are open |
| Wikimedia Commons, Wikipedia | the owner's decision of December 31, 2026 |
| 1940s.nyc, collections.mcny.org, NYPL Digital Collections, National Archives, the city archive's own site, nyc.gov review papers, a860-gpp.nyc.gov, fandom.com, skyscrapercenter.com, aol.com, dlc.library.columbia.edu | refused or closed to programs earlier in this work |
| Library of Congress | item pages are open, five seconds between calls; `/search` is closed; some pictures only as thumbnails, for rights |

Open and good: archive.org (among it The Architectural Forum and Pencil Points of 1930-31), npgallery.nps.gov, the city's landmark reports on s-media.nyc.gov, 80snyc.bdon.org, OldNYC.

**archive.org, exactly:** its robots.txt (read again December 31, 2026) closes only `/control/` and `/report/`. This side reads only free magazines there, no lending books and no search inside them: that search refused research 2 with 403 on December 25. A 403 on anything else there: stop. Whether the west side uses the site is for oversight to say.

**West side's list**, with many more sites, valid here too: `SOURCES_CLOSED_WEST.md` on branch `claude/building-research-74-west`.
