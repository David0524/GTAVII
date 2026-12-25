# Tenderloin '74 moves to Unreal Engine 5, for Steam

Owner's decision, December 25, 2026: the game is made in Unreal Engine and aimed at Steam (Windows PC). The browser version is no longer the product.
The owner tests nothing on their own laptop before the game is finished. Never ask them to install or run anything.

## What stays the same
Story, setting, calendar, 32 missions, characters, voices, research, food, love letter to 1974. The bar is real life, judged by the same 24 views.
Names, licenses, "no child characters", clearly adult cast, no sexual images, sources that are off limits: all unchanged.

## What changes
- The browser build is frozen as the reference at integration c96fa64fc. Nothing is deleted. No more WebGPU/WebGL work, download limits, triangle or draw budgets for the browser, Low/High/Ultra tiers of the browser, or timing runs.
- "15 times lighter" was a browser goal. Whether and how it carries over is the owner's to say; until then: runs smoothly on an ordinary gaming PC, measured in Unreal.
- The live website stays as it is. Nobody touches it.

## Three kinds of work
1. CARRIES OVER, go on: story, dialogue, voices, sound, building research, reference collections, UI design directions.
2. CONVERT: houses, rooms, streets, cars, plants, people, food. Finish the piece in hand, commit, then make it exportable:
   glTF binary (.glb), meters, Y up, one named node per part, real UVs, PBR textures as files (base color, normal, roughness, metal), no look that lives only in shader code. List whatever cannot be exported.
3. SPECIFY: driving, police, traffic, crowd, fights, missions, menus, save, cutscenes, weather. Do not port code blind. Write the behavior down independent of any engine:
   states, numbers, timings, edge cases, and the existing tests as acceptance cases. Data (missions, lines, prices, hours, map) stays in JSON and is read by Unreal directly.

## Rules
- Push only to your own branch. Commit what you have before switching; nothing unfinished may be lost.
- Asset and naming rules come from the Unreal chat (claude/unreal-74, docs/unreal/). Until they are there, use the list above.
- Nothing counts as working in Unreal until it has been compiled and seen running there. Unreal code written without a compiler is marked "not compiled".
- No purchases, no accounts, no license acceptance on the owner's behalf. Paid things go to oversight, who asks the owner.
