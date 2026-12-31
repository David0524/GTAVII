# The interface of Tenderloin '74: The Line

**Chosen by the owner on December 30, 2026:** "Let's go with the line." With two wishes: consider textures on some pages, and really consider fonts and colors.
The current state is [line4_board.jpg](line4_board.jpg), with the decisions of the comparison below: [materials](line5_texture.jpg), [letters](line5_letters.jpg), [colors](line5_color.jpg), [Delphine's color](line5_coral.jpg). **In motion:** [line_film.mp4](line_film.mp4), 20 seconds: title, map, lunch counter, street. The street is the real game, filmed frame by frame, with the line as paint on its road. The interface is the prototype in `prototype/`, laid over it;
it is not in the game yet. The plates are the food team's models of December 30 (1902e857). Teddy walks alone there although the words name Mayhew.
Everything below the rule at the end of this section is the way there.

## The title picture
A street after rain (the look critic's picture of the game, claude/look-critic-74 a31a66549). The line is a stripe painted on the wet road in the picture's own perspective (`tools/ui/design/titlerain.py`) and lifts off into the menu.
The picture can be changed: a view is a file and the four points where the line leaves the road (`VIEWS` in the prototype; `?title=park` shows the first one).

## Screen shapes ([line6_sizes.jpg](line6_sizes.jpg))
The prototype fills every shape without bars: Steam Deck (16:10), 21:9 and 4:3. One unit is a 1920th of the width or a 1080th of the height, whichever is less. Words and the line hang on the edges and corners;
names on the map and prices at the counter hang on their thing in the picture. The map and the counter are rendered with a margin (2560x1440). The smallest words are 25 px at 1080p and 16.7 px on a Deck
(checked at that size on a normal screen, not on a Deck). At the counter one name is out before the next comes in. The film is cut from this version.

## Pages added ([line6_pages.jpg](line6_pages.jpg), [line6_police.jpg](line6_police.jpg))
- **Record:** the groups are stops; the share of the city is the one large number. **Custody:** the yellow line runs into the police's sawhorse. **Hospital:** the line is the heartbeat. **Cut** and **phone** in the final letters.
- **Police:** five square stops that fill from the edge of the screen, with gameplay's own words. When they have lost you the stripes turn gray and a ring empties beside them.
- **Words** are the game's; the figures are samples. The headline alphabet still lacks a percent sign, so Libre Franklin stands in for it.
- The pause menu opens on the map, which is in the film. **Pockets:** each place to carry things is a stop, with who can see it. **Business:** the line is the take of the last eight weeks.
- **By day over a cloud**, at 1280x800, the police words keep about 7.4 to 1 at the edge of the letters and 3.7 five pixels further out; their dark rim does the work.

## Cost
Measured in the prototype at 1280x800, without a graphics card and while another program was busy: the script of one frame takes about 1 ms (median), 1 to 7 ms at the 95th percentile. Pictures, letters and code of the four screens weigh 1.9 MB.
Not measured: the whole interface inside the game on Low. That needs the first screens built in.

## Letters ([line4_type.jpg](line4_type.jpg))
- **Headlines: our own alphabet**, "T74 Line" (`tools/ui/design/type/build.py`). It is drawn with one stroke, like the line: wide bends, flat cuts, set tight, and the dots on the
  i's are the line's stops. All figures share one width, so money and time do not jump. We compared it with League Spartan, Caprasimo, Anton and Gloock.
- **Reading text:** Libre Franklin, already in the game. It descends from the letters of American newspapers and shop signs, has clear figures, and stays away from the subway's signs,
  which TeX Gyre Heros (used in the older pictures) comes close to. Compared with Heros, Atkinson Hyperlegible and Barlow in [line5_letters.jpg](line5_letters.jpg). The game's file
  starts at weight 500. Never the headline letters under 34 px. Small lines use weight 500, not 400, so they hold on a Steam Deck.
- **Missing:** accents for other languages, hand-tuned spacing for every pair, a few signs. It is a first cut (83 signs).

## Colors ([line4_color.jpg](line4_color.jpg))
- **The line has the lead's color:** Teddy yellow `#ffbe14`, Delphine salmon `#ff8d86`, Nick blue `#6fb7e8`, as in the subtitles. Only the line itself uses it: route, health, choice. **Money is taxi yellow for everyone**, because coral and blue figures got lost against a noon sky.
- **Every place has its own ground:** midnight `#111c2e`, bottle green `#123039`, counter green `#0f6466`, maroon `#571a22`, avocado `#434a20`, newsprint `#efe9da`.
- **Words** are warm cream `#fff1d8`. On the dark grounds that is a contrast of 6 to 15 to 1.
- On the counter green, Delphine's salmon reaches 3.1 to 1: enough for the line and large words, not for small text. On newsprint no lead's color works for text; it stays ink.
- **Over the game at noon and in the evening** ([line5_color.jpg](line5_color.jpg)): cream letters with a tight dark edge hold on bright pavement and sky. The dark corners from the older pictures are gone.
- **Color blindness** (simulated, [line5_coral.jpg](line5_coral.jpg)): the first coral `#ff7a5c` turned almost into the police red with no red or no green. Salmon is lighter and a little pinker:
  its distance to the police red nearly doubles (37 instead of about 21, measured as color difference), and it still reads as coral. A real pink goes further, but comes closer to Nick's blue and to
  yellow. Stripes, square stops and hatching stay as the main sign. The subtitles still use the old coral; both should change together.
- **The map is calmer under its names:** the bright roofs are taken down and the city is darker behind each name; names now keep about 9 to 1.
- **The line is the border:** picture on one side, pure color on the other. No color lies over the picture of the city.

## Materials ([with and without](line5_texture.jpg))
Tried on four pages. **Yes** to asphalt (settings), painted brick (saves) and painted concrete (garage, only the color side). **No** to a folded map: the folds cut through the names.
The surfaces are free scans (ambientCG, CC0) with their own relief, lit by one lamp (`tools/ui/design/plates.py`); they replace the grain we had generated. As finished pictures at 1080p they
weigh about 610 KB together. In the brightest spots behind text, cream keeps 6 to 9 to 1 and yellow 4.1 (brick) to 5.5 to 1, so yellow on brick is for large words only.

**The line is always paint on something real,** and the page gets the material of its place: asphalt (settings), a painted brick wall (saves, paper), speckled laminate (lunch counter), steel,
enamel and chrome (payphone), newsprint (newspaper). Words lie clean on top and are never textured. The title, the play screen, the map and the end of a job get none: there the city is the material.

---

# How we got here: three directions for the interface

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

## The Line in the game (December 31)
Code: `src/ui/line/` (`look.ts` holds every number you may want to turn: lead colors, width, speed, wave; `pose.ts` the shapes; `LineStage.ts` which screen gets which
shape; `line.css` the pages). It is loaded last and only where the page has the class `line` (not on touch, not under 480 px of height).

| Done | Picture |
|---|---|
| Title, pause, settings | `shots/ui/line/step2_title_pause.jpg` |
| Map, telephone | `shots/ui/line/step3_map_phone.jpg` |
| Shop, passed, failed with Retry, hospital, booking | `shots/ui/line/step4_shop_cards.jpg` |
| Display in play, police in five steps | `shots/ui/line/step5_play.jpg` (top left: the running game on Low; the others: the real display over a still of the game) |
| Pockets; calmer right side in play; custody | `shots/ui/line/step6_pockets.jpg` |
| Wait, sleep, answers, weapon wheel | `shots/ui/line/step7_wait_answers_wheel.jpg` |
| Street cart, clothes, garage, your cars, car lot | `shots/ui/line/step8_shops_cars.jpg` |
| Business, paper, home, choice of lead, subway, cab | `shots/ui/line/step9_last_pages.jpg` |
| First second, loading card, high contrast | `shots/ui/line/step10_loading_contrast.jpg` |

- **Touch** keeps its own layout.
- **Smallest text of ours:** 27 px at 1080p, 18 on a Steam Deck's screen. Smaller: key names (22), and in the newspaper and the pocketbook the date line, the boxes
  beside the name, the column heads and tabs.
- **Papers** (message slips, receipts, tickets, the newspaper, the pocketbook) stay paper, larger; `step11_papers_end.jpg`.
- **Other than in the film:** the map is the game's own, seen from above in night colors, not the tilted city.
- **Reduced motion:** the line stands in its new place at once (one picture after a change of page, 17 without the setting).
- **Not tried:** a real Steam Deck, a controller in the hand, Low on real hardware. In the software-drawn game on Low the whole interface
  takes 0.0 to 0.1 ms per frame (95 of 100 frames: 0.2 or less); that is script time only, without the browser's painting.
