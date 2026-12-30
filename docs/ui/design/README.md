# Three directions for the interface

December 25, 2026. Stage B: pictures to choose from. No code of the game has been changed.
What we read first is in [PRINCIPLES.md](PRINCIPLES.md).

Each direction shows the same four screens at 1920x1080: title, play, map and lunch counter. All twelve on one sheet: [board.jpg](board.jpg).

## 1. The Line (our recommendation)
**Idea.** One yellow line runs through the whole game. On the title it lies on the real Broadway, behind the trees and under a cab, then lifts off the
street and becomes the menu. In play it runs ahead of you and loops round the small map; the loop is your health. On the big map it is the route,
and past the Flatiron it leaves the city, bends over the roofs and carries the pages of the pause menu as stops. At the lunch counter it is a stripe
in the counter that loops round the plate you are choosing. Everything in Manhattan is on the grid except Broadway, and so is everything here except the line.
Each lead could have their own color, since the subtitles already do that: Teddy gold, Delphine coral, Nick blue.

**Weakness.** It needs discipline. If it also marks timers, warnings and tips it turns into decoration. Yellow is also the color of cabs and road paint,
so in a chase the line on the street must step back. Long lists need the calm version drawn in the second round.

**Second round** (the owner has not chosen yet; this only fills gaps in the likely one): [line2_board.jpg](line2_board.jpg).
Title, play, map and counter in the first sheet are these newer versions too.
- **On the road** the line is old paint: asphalt, patches and the manhole show through, cars and people cover it, and it fades out between 24 and 9 m from the camera.
  In a chase or a fight it is gone.
- **Calm lists:** in settings the groups are stops and the rows are words and values with space between them. In saves every save is a stop on the summer.
- **A fight:** little of the loop is left, the injuries stand in words beside it, and the police are a second, red line coming in from the other side with five stops and the game's
  own words ("radio cars"). There are no stars: the game decided against them (`GameHud.ts`), and they are another game's sign.
- **Phone:** the line runs round the dial of a payphone. Names, numbers and what you can say come from `content/ui/phone.json`.
- **Controller:** the button letters replace the keys, and LB and RB move along the stops. PlayStation signs are not drawn.
- **Size:** nothing under 24 px at 1080p, which is 16 px on a Steam Deck. Checked as a picture 1280 wide, not on a Deck.
- **Samples:** save times, rounds and injuries are made up.

**Third round**, small pictures without polish: [line3_board.jpg](line3_board.jpg).
- **The line tells what happened:** a voice runs along it in a call, it closes on itself when a job is done, and it is cut in two when one fails ("Cut").
- **Camera:** ten pictures in the pack are ten stops.
- **Paper, clothes, garage:** the thing itself is the picture; the line carries the pages or the pieces. The garage shows five of gameplay's 13 jobs at its prices.
- **The fight** is a real frame: Teddy aims, three armed men were placed on the plaza for it. The interface is still laid on top.
- **Warnings without color** ([check in gray](line2_fight_without_color.jpg)): the police line has a sawhorse's stripes and square stops, the search area is hatched, a hit has a point
  toward the man who fired, and low health breaks the line into pieces. In motion the stripes would run and the pieces beat; with reduced motion they stand still.
- **Not right yet:** the clothes are not shown on him (this build cannot draw that), the car stands in the street and not in a garage, and long side-job names need a second line.

## 2. Lights On
**Idea.** The interface is made of the city's own light. The menu is a theater marquee and the line you are on is the one that is lit. Health is a ring of bulbs
that go out one by one. The route is a neon tube over a city at night, money sits on number wheels, and the lunch counter has its letter board.
Nothing lights up without a reason.

**Weakness.** It is at its best after dark; at noon the light has nothing to shine against. The signs are capitals on boards, so they hold less text and are the
closest of the three to the old boxes. It costs the most: the signs are 3D objects, and Low would need them as finished pictures.

## 3. Big Type
**Idea.** A magazine cover for every screen. The words are the picture: very large, set tight, standing between the buildings, lying on the roofs, sliding under
a plate. One strong color per screen. Teddy's name is the health display, as full as he is.

**Weakness.** It is the loudest in play and has the least room for long words, so other languages would be hard. Without the city's shapes in front of
the letters it could belong to a good magazine rather than to this game. On the map the small place names already fight with the big ones.

## What is real in the pictures and what is not
- **Real:** the title and play pictures are frames of the running game (High, build 9bcaf1b92, WebGL2, taken without a graphics card). The city was set to 8:10 or
  8:20 PM with fewer people and cars than normal, and the clock on the screens (8:43) is only a sample. Title 1 is a moment of the opening film. The foods are the food team's models (461b4267b).
- **Put together:** names, prices, the objective and Mrs. Halloran's greeting come from the game's files, but the six foods come from several places' menus: the Luncheonette
  itself lists only tuna, egg cream, coffee and the blue-plate special. The Flatiron, Broadway and W 31st St are where they belong on the maps; the small places and their notes are narrative's (`content/ui/map_shops.json`, ca3b8d161)
  and stand at their real street corners.
- **Drawn for the board:** the three city maps are rendered in Blender from the game's own footprints, heights and streets. The lunch counters and the marquee are Blender
  too. None of it runs in the game yet, and the cost on Low has not been measured.
- **By hand:** the interface is laid over still pictures. The marquee and its glow on the road were added to the frame. On title 1, the road was filled in where the line leaves the street.
- **Words:** narrative has settled the ones I had put together: "Hold: mouth off" stays, distances count blocks ("8 blocks up Broadway"), and two placeholder names are gone from all maps.
- **All at once:** the play screens show health, money and the hour together so that all can be judged. In the game health appears only when hurt and money only when it changes
  (`docs/ui/SCREENS.md`).
- **Steam Deck:** at 1280 wide everything is two thirds the size. The smaller texts (20 to 24 px here) come out at 13 to 16 px, and the legal line at 11. The second round
  of The Line fixes this; directions 2 and 3 still have it.
- **Not shown yet:** touch, reduced motion, PlayStation signs; for 2 and 3 also controller and long lists.

## Lettering
All free licenses. League Spartan, Gloock, Galada and League Gothic are OFL; the reading text is TeX Gyre Heros, already in the game (GUST license).
We compared about 90 families. A typeface goes into `docs/licenses/ASSETS.md` when it goes into the game.
