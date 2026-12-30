# Our own renderer: design

December 25, 2026, for oversight's yes. Nothing is built yet. **T** = tested here today, **D** = read in current documentation today, **M** = measured earlier by PERF, **E** = my estimate, **R** = known method, from memory, to be read again before we build on it.

## A. Which base

**Recommendation: (1), our own WebGPU renderer under the existing TypeScript game, in a desktop shell (Electron).** No change of language.

| | (1) WebGPU in a shell | (2) native, Rust with wgpu or Vulkan |
|---|---|---|
| Seen and tested here, no graphics card | yes: Electron 45 runs our kind of page with WebGPU here (T) | yes: software Vulkan 1.4 with ray queries and mesh shaders runs here (T) |
| Ray-traced light | with our own tree in a compute shader, on every card (T). No access to a card's ray hardware today; proposals for it are being discussed (gpuweb 11054, 11055) (D) | hardware rays today, "experimental" in wgpu (T, D) |
| What survives | everything. Of 908 source files, 97 hold shader code; those are replaced one by one | the rules survive; 231 files that build shapes with three.js, and the whole menu and HUD (web pages), need a bridge or a rewrite |
| Playable after each step | yes, old and new can share one graphics device (three accepts ours) (D) | not until most of it exists |
| Steam | Windows build is an ordinary 159 MB shell plus the game. The Steam overlay is known to need a special switch; WebGPU starts with it (T), the overlay itself is not tested | an ordinary program |
| Main risk | the browser's limits: 10 storage buffers a shader, no free indexing of textures (experimental in Chromium) | two worlds, two languages, months without a playable game |

**The deciding test (T):** our real corner, 1.26 million triangles, 97 lamps with true shadows, once with hardware-style ray queries in Rust, once with our own tree in WebGPU. The pictures are the same: 10 of 518,400 pixels differ (`trial/`). So (1) loses speed on cards with ray hardware, not ability. How much is **unknown**, and no test here can tell.

**The door stays open:** all tracing goes through one shader function, `hit(from, direction, distance)`. When Chromium gets ray queries, only that function changes. A native module can also hand finished light textures to the shell later (Electron's `sharedTexture`, experimental) (D).

## B. What a renderer for one city can do

A general engine assumes anything may move and any place may exist. Ours knows the city beforehand: 6,197 buildings, 2,114 street lamps, 19.4 km² of wall, 4.5 km² of ground, none of it moving (T, counted).

1. **Every street lamp a real light with a real shadow.** There are never more than 26 within 100 m of any lamp (T). A lamp and its houses never move, so its shadow map is drawn **once** and kept: 26 maps of 1024 x 1024 take 52 MB. Only people and cars are added each frame. Today no street lamp casts any shadow.
2. **Shop windows and signs as glowing areas,** not points (R: linearly transformed cosines, 2016). Each lights its own piece of sidewalk, in its own white. Which window reaches which spot is fixed, so the visibility is worked out once per block.
3. **Bounced light without baking hours.** Cut the city into patches of about 2 m. Which patch sees which never changes: compute those links once, store them. Within 150 m that is some 80,000 patches; with 64 links each about 20 MB (E). Each frame the light of sun, sky, lamps, signs and headlights is simply passed along the links. Any hour, any weather, a lamp shot out: always right, no six fixed sun positions. It continues the baked light's idea (store what arrives, not how bright it is) and may replace its 3 to 4 hours per block.
4. **True mirrors in glass, wet asphalt and car paint.** The same patches already know how bright each wall and window is. A mirror ray through our tree finds the wall and reads that light: the real street, also what is behind the camera.
5. **Houses drawn from the card's own list.** The card itself decides which walls, windows and cornices are visible and draws them in few calls (R: visibility buffer; culling against last frame's depth). A window type exists once in memory, however often it stands in the city. This attacks the largest item we know: 5.1 ms of city draws and 1.9 ms of sorting in a 19 ms frame (M).
6. **Detail along the avenues.** People move along known streets, so detail, shadow maps and links for the next blocks load ahead in the direction of travel. A fixed budget of memory, no search.
7. **One scale of light,** in lux and candela, from the look critic's TARGETS.md. One exposure for the frame. No light set by eye.

People stay few and near: 170 bodies are lit by the same lamps and patches, through a small set of light samples around each.

## C. Order of replacement

Proof is always the same: look critic's `jam_night`, old and new as files A and B, judged blind; then dusk, noon and rain with no number changed. Frame time by the card's own timers, in alternating pairs, here in software: a comparison, not a promise. Better or equal **and** not slower, or the old part stays.

| Step | New | Uses what exists | Look critic's gain |
|---|---|---|---|
| **1** | Lamps with shadows. Our module gets its place beside three on one device. The world's materials already share one lamp function (`lampLight.ts`), so they switch in one place; cars and people get their lamps apart (`lampSpots.ts`) and move over in the same step | lamp field, exteriors' closed shadow shells, plan for cached shadows (SHADOW_CACHE.md) | (a), the largest |
| 2 | Shop windows, signs, headlights as real lights on the same scale | shop and sign data, headlight patch | (b) |
| 3 | Tree and patches: mirrors in glass, paint, wet road; contact shade | today's trial | (c), (d) |
| 4 | Bounced light through the links, day and night | baked light's sampling and block streaming, kept as the fallback | shade |
| 5 | Houses and street from the card's list; sun shadows kept per block | house builders unchanged, 15X's replay until then | speed |
| 6 | Cars, then people, on our own materials | their shapes and textures | paint, skin, cloth |
| 7 | Sky, air, rain, final picture; three.js leaves | weather's model, look critic's targets | |

The shell comes beside step 1, small: a window, the game, a Windows package built here.

**Step 1 in detail.** One depth-only drawing of the closed house shells per lamp, cached; people and cars drawn over a copy for the four nearest lamps. Shadows soften with distance as a lamp bowl of 0.7 m would. Off switch: `?lamps=old`. It fails if the frame gets slower on High, if light comes through a wall, or if the look critic picks the old picture.

## What I cannot promise
- **Speed on real cards.** Nobody has measured this game on one (M). Until someone runs one test on a gaming PC, every speed claim is a comparison made in software.
- **15 times lighter.** PERF's list ends at 2 to 2.7 times for the main thread. Step 5 goes further; how far is open.
- Points 2 to 5 of section B are known methods, but the combination for this city is ours and unproven. Each has the old part to fall back on.

**Oversight's yes to (1) and step 1: December 25, 2026.** State of step 1: [STEP1.md](STEP1.md).

## The Windows build has never started on Windows (December 30, 2026)
It is built here (884 MB) and the same shell runs the game on Linux. What could check it for $0 without the owner's laptop, none of it set up:
1. **Wine in this container.** No account, nothing leaves the machine. Shows whether the program, its files and the window start. Says little about graphics: Wine is not Windows. Can be tried any time.
2. **A Windows machine of GitHub Actions.** Free for public repositories, and ours is public. Real Windows, but without a graphics card: shows that the game starts and draws through a software card, not how fast. Needs a workflow file in the repository, so it needs oversight's yes first.
3. **Neither shows** a real graphics card, the Steam overlay or a gamepad on Windows. That needs a person with a gaming PC.
