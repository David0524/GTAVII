# The photoreal standard: one bar for everything

User, 2026-12-24: "Make sure the cars and NPCs and literally everything in the game is held to the same exact standard."

**The bar: real life** (user, 2026-12-24: "Not today's best camera, real life."). It looks the way that street in 1974 would look to someone standing on it with their own eyes, beyond GTA VI, in the browser. Not like a photo of it, and not like a film of it. This goes for buildings, streets, light, weather, trees, people, clothes, hair, cars, rooms, props, signs, animals, effects, animation and cutscenes. No part is excused because it is small, far away, moving, or "only" background.

## Every part passes the same six checks

1. **Real pictures.** From the running game, from where a player stands, with nothing in them that isn't in the game. `?look=hdr`, High first, then Ultra; WebGPU and WebGL2.
2. **Four lights.** Noon in sun and in shade, golden hour, night, rain. Rooms: day and night.
3. **Three distances.** Close (people 1 m, cars 2 m, walls and props 1 m), middle (4 to 15 m), far (30 m and more). No visible pop between them.
4. **Beside a modern, high-quality photograph** of the same kind of thing under similar light. 1970s pictures only settle what was there, never how good the picture looks. Measured values where they exist: reflectance, brightness, size, repetition.
5. **In motion**, if it moves: a film of at least 10 seconds at play speed. Weight, foot contact, suspension, cloth, hair, eyes.
6. **Within budget.** It meets its frame, memory and download limits. The game also has to become 15 times lighter without losing quality. Low stays as cheap as today.

## References come first

User, 2026-12-24: "really across the board, everyone should be using references."

- **Before building, look it up.** Nobody works from memory. Collect real references for each thing: photographs, film and street footage, technical papers, maker's data, measurements, and how the best games and films solve it.
- **At least five per thing**, from more than one source, and for anything that moves at least two pieces of footage of real movement. Name what you take from each: timing, weight, shape, material, wear, layout.
- **Keep a list**: `docs/refs/<your area>.md` with link, source, date, license, what it shows, and what you used it for. Boards show the reference beside the result where its license allows; otherwise they link to it.
- **Study everything, ship only what is free.** Files that go into the game (scans, textures, motion capture, sounds) are CC0 or CC-BY with credit, license checked at its source. No NC, no "free for personal use", nothing ripped from games or films. Copy nothing from Rockstar. No real person's face or signature movement.
- **Two kinds of reference, never mixed** (user, 2026-12-24: 1970s cameras were not as good, and photorealistic is not what 1970s footage looks like):
  - *What was there*: 1970s photos and film. Buildings, cars, clothes, hair, signs, clutter, behavior. Nothing else.
  - *How it looks*: modern, high-quality photographs and video of comparable subjects, and measured values. Color, contrast, sharpness, brightness, shadow detail, skin, materials, haze.
  - The picture we want: standing on that street in 1974 with your own eyes. Modern photographs are evidence of real light and materials, not the goal: correct for what a camera adds or loses. The eye sees into shade and bright sky at once, sharp wherever it looks, with neutral color that adapts to the light.
  - So during play no camera effects: no lens flare, vignette, color fringing, grain, bloom beyond real glare, strong motion blur or background blur. Cutscenes may frame and focus gently.
  - No grain, faded or yellow color, soft focus, crushed blacks, blown skies or jerky motion because old footage has them. Film footage often runs at the wrong speed: check it before taking timing from it.

## Automatic rejects

Plastic skin, coats or paint; card-sheet hair; dead eyes; glowing or clay surfaces; primitive shapes; visible repeats or twins side by side; parts showing through each other; floating or sunk objects; missing contact shadows; flat, black or lead-gray light; blurry texture at normal distance; empty places that should be busy. Also anyone who doesn't read as clearly adult.

## Verdict

- **Pass**: all six checks met. **Direction passes**: right path, named faults open. **Back**: fix and show again.
- The maker judges first and names the faults. The look critic (`docs/look/CRITIQUE.md`) judges each integration build at 24 fixed spots. Oversight decides, and the user has the last word.
- A progress bar counts only what has passed in a real build. A part is finished only when it still passes beside the other finished parts.
