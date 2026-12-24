# The build's pictures against the content

24 Dec 2026, claude/integration-74 at 5ce7563fb. Read from the pictures (Corwin's block, opening walk, Tenderloin board 3, thirty shop windows, the Garden, Mercy's and
Herald Square, four boards of rooms), and from the code where a picture was too small to read. Not played. Herald Square's pictures show work that isn't merged yet.

## Doesn't match

| # | Where | What the build shows | What the content says | Owner |
|---|---|---|---|---|
| 1 | Corwin lobby, first column | The yellow **thirty-day notice** hangs there from the first minute (`corwin.ts`, `corwin.notice_30days`, no condition). The **sale notice** is not in the room at all | The sale notice hangs over the mailboxes from M1 to M7; Bernard reads it aloud in M2. The thirty-day notice arrives only in M7. Today the lobby gives M7 away and M2's scene has nothing to read | interiors |
| 2 | Shop window check, tenderloin_06 | The sign FURS stands over a luncheonette: its name on awning and glass, a cake in the window | One shop, one trade | exteriors 3 |
| 3 | Shop windows in general | Barber, loans and restaurant share much the same shelves of boxes behind the glass; the same tiered cake stands in several windows | `window_displays.json` has a window for each trade | exteriors 1 |
| 4 | Police call box | A red box on its own red post | Our card and `precincts.json` said "lamppost" | narrative, corrected |

## Matches

- The Corwin's neon with its dead letters (HOT CO WIN); the canopy, ROOMS, the no-visitors sign with 11 P.M.
- MERCY'S with HAVE MERCY ON YOUR WALLET; KRUMPETTE'S with SIX FLOORS OF LESS; Western Reunion and Confused Edison on trucks.
- Hoarder & Hart, Mr. Lucky's Lunch, Madame Orlanda Wigs, Caravanette Imports, Rosen & Thorn, Halpern.
- The Garden's letterboard: SUMMER HORSE SHOW, ALL WEEK. BOXING FRIDAYS is an addition of the streets team; it contradicts nothing.
- The flower market on W 28th at 7:00, pails on both sides, as Mayhew and the street talks have it.
- Nadine's and Cola-Coma posters in the arcade.
- No real brand seen in any picture. Signs from the generator (`storefrontText.ts`) use common surnames only.

## Could not be checked

- **Newspapers:** none is readable in any picture.
- **Talks:** a picture doesn't show which talk plays. The build's dialogue is older than the last days' work, so the first-hour changes, the echoes and the lost places are not in it.
- **Mayhew's "There she is. Lights come on" (M1 walk):** the Empire State stands behind Gilsey House from 29th; whether it is in view at the moment he says it, only a run of M1 shows.
