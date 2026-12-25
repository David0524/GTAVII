# Tenderloin '74: our own engine, for Steam

Owner's decisions, December 25, 2026. This replaces docs/UNREAL.md (Unreal is off: no money may be spent, and we could not see it run).

1. The game is aimed at Steam as a desktop game for Windows. Zero budget: no purchases, rentals, card trials or accounts.
2. We make our own engine, tailored to this one city. It grows out of what we have; it does not start from an empty page.
3. The owner tests nothing on their laptop before the game is finished. The live website stays as it is.

## What "our own engine" means
- KEEP: the game itself (missions, driving, police, crowd, interiors, audio, saves, data), and every house, car, room and person made so far.
- REPLACE STEP BY STEP: what draws the picture. Today that is three.js with our additions. Our own renderer takes over one part at a time (light, shadow, houses, glass, people).
- A part is replaced only when, from the same camera, its picture is better or equal AND it is not slower. Until then the old part stays. The game is playable after every step.
- First proof: Fifth Avenue at W 23rd looking west, 22:30 (look critic's fixed camera).
- Owner of the renderer: the chat "GTAVII own engine" (claude/own-engine-74). Engine chat keeps world, map and streaming. Nobody else writes renderer code.

## What changes for everyone
- The browser is now only our test bench. Download size and load-before-play limits in megabytes are lifted; sharper textures and more detail are welcome where the player gets close. Loading must still feel quick: never black or still for more than 3 s.
- Desktop High and Ultra come first. Low stays playable. "15 times lighter" stands until the owner says otherwise; frame time, draws and memory still count.
- Mouse and controller both. Text legible on a Steam Deck.
- Keep things portable: textures as files, data as JSON, no look that lives only in shader code if it can be avoided.
- Notes and specifications already begun after the Unreal message: commit them, they are useful; don't extend them.
- Everything else as before that message: same queue, same quality gates, same bans on sources, same naming and character rules.
