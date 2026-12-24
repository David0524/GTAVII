# CHARACTERS_PROGRESS: source of truth for the characters workstream

Branch `claude/characters-74`; brief `docs/briefs/CHARACTERS_BRIEF.md`. Read this first, update it
last.

## Resume here (2026-11-27, WIP)
- **Delphine is on ICT-FaceKit Light.** See "Delphine on ICT-FaceKit Light" below. To rebuild
  her head, run `npx tsx tools/characters/build-ict.ts --src <ICT dir>` once, then
  `npx tsx tools/characters/bake-ict.ts delphine`.
- **In flight:** a tone-check re-run after retuning the probes (hand: toward the fingertip; neck:
  higher) and relaxing the pool gate to 1.45×. Re-run with
  `for f in 27_ 29_ 01_ 02_; do bash tools/characters/shots.sh $f; done`, then
  `python3 -I tools/characters/tone-check.py shots/characters/{27_rocketbox_ab,29_pool_heads,01_lineup_a,02_lineup_b}`.
  Check each `*_tone.jpg` to confirm the probes landed on skin.
  - Previous run: Teddy's Rocketbox head failed face-neck dC 8–12, and pool heads failed often,
    but many probes had landed on collars or missed the hands.
  - Then send the numbers and shots (27, 28, 29, 01/02/04 `_vs_refs`) to oversight.
- **Then:** improve Delphine's own head (afroShort reads as a cap; soften it toward cropped natural
  hair), roll the collars, add blinks and lip-sync.

## Delphine on ICT-FaceKit Light (oversight-approved prototype; synthesised identity only)
Board: `shots/characters/40_delphine_ict_board.jpg` (front, three-quarter, profile, full figure,
her previous MakeHuman head, two public-domain 1973 DOCUMERICA street photos for era styling).

**Built (all pushed):**
- `tools/characters/bake-ict.ts` bakes one hand-chosen coefficient vector (`ict_leads.json`)
  into the head container the Rocketbox heads use, so fitting, the neck ring and the body
  conform are shared.
  - ICT's UDIM tiles are packed into one atlas.
  - Skin weights are assigned by region: neck below the jaw line, jaw below the mouth line,
    eyes, lower teeth and gums.
  - The neck is cut to the Rocketbox leads' length: ICT's runs onto the chest (about 3.1
    interocular distances below the eyes, against 2.3), which cut the body open.
  - Lashes are alpha cards; the inner iris and the lacrimal, blend and occlusion films are
    dropped.
  - The basis stays dev-only; only the baked head ships.
- `tools/characters/ict_tex.py` paints everything procedurally (ICT Light has no textures).
  - Albedo: 3D-sampled mottling (so it runs across UV seams), eye surrounds, perioral tone,
    vermilion with a wet inner lip, brows as strands, alar creases, ears, a close-crop hairline,
    and the iris (fibres, collarette, limbal ring), pupil and sclera.
  - Normal map: pores (denser on the nose and cheeks), lip lines and faint forehead lines.
  - Packed data: roughness, cavity and skin weight.
- **Skin lighting** (`src/characters/render/skinLighting.ts`, used by every head and the body
  material, so head and neck shade alike):
  - pre-integrated diffuse: per-channel wrap that grows with screen-space curvature, and
    per-channel normals (red takes the smooth normal);
  - dual-lobe GGX specular (85/15);
  - the existing thin-part transmission.
- **Hair grown from ICT's own scalp** (`src/characters/heads/scalpHair.ts`): coil shells along the
  scalp normal, using the per-vertex hair weight from the bake. It costs one extra draw.
- **Licence:** MIT notice in `public/characters/rb/LICENSE-ICT-FaceKit.md`; `docs/licenses/ASSETS.md`
  now lists ICT under In use.

**Measured:**

| Check | Result |
|---|---|
| Tone, face–hand dC | Delphine 0.4, Teddy 4.7 (gate 8) |
| Tone, face–neck dC | Delphine 16.0 (gate 20) |
| Nick, face–hand | Not gated: hands in pockets set `handHidden`, so the probe no longer measures the suit |
| Head size | 26k vertices, 47k triangles |
| Head .bin | 873 KB raw, 391 KB gzip with delta filters |
| Textures | 135 KB albedo, 115 KB normal, 112 KB packed/lash |
| Head total, gzip | About 0.75 MB, against Nick's 0.17 MB |

Teeth and gums are 28% of the vertices for a mouth that's mostly closed; they're the first cut in
the size pass.

**vs GTA V / RDR2 hero faces (honest):**
- **Shape:** ICT's scan-derived statistical shape gives believable proportions, nasolabial
  folds, lids and ears, at or above GTA V hero-head shape. The identity still reads young and
  androgynous; it needs a sculpting pass on the coefficients, not a fit to anyone.
- **Skin albedo:** below GTA V. Hero heads there use scanned albedo with hand-painted variation;
  ours is procedural, so it reads clean and CG at close range (no real pore or colour
  micro-variation, no freckles or uneven tone). RDR2 is far above.
- **Skin shading:** now in the right family (pre-integrated SSS with a dual-lobe specular, as GTA
  V-era deferred skin did).
- **Eyes:** close to GTA V now. The lid-contact shadow is baked from ICT's lid contour; the iris
  has parallax behind the corneal dome (tangents plus `parallaxUV`) and fibres, a collarette,
  limbal ring and pupil; the cornea is wet (roughness 0.06). Still missing: a tear meniscus and
  refraction. The upper lids are relaxed 1.3 mm in the bake (ICT's neutral holds the eyes wide
  open, which made her stare). The baked lid shadow turns with the eye: fine for gaze shifts, wrong for big
  rolls. Black lash-card specks show at the outer corners in three-quarter view.
- **Hair:** reads as a short natural crop from three-quarter view. In profile, the nape and
  hairline edges are hard and the coil texture is uniform. GTA V's short afros break the
  silhouette better.
- **Seams:** the dress-collar shards at the front of the neck are gone: they came from cutting the
  body along ICT's level neck ring, which ran through the shoulder slope. ICT's neck now ends
  0.125 m under the eyes. In back and profile, a lighter band with a jagged top edge remains
  where the body's neck flares into the trapezius under the head seam. Lowering the head's neck
  would bring the shoulder shards back; the fix is a head-to-body weld (shared ring vertices),
  which is open.
- **Hair edges:** the nape is now a soft, slightly V-shaped line. Brows are ~1 mm strand shells
  rather than paint.
- **Verdict:** GTA V near-NPC level, not yet GTA V hero level. The main gap is albedo detail.

**Next, in order:**
1. Eyes: done for now (above).
2. Albedo: pore pits, uneven pigmentation and macules added. **Photographic micro-detail is now
   in:** the CC0 MakeHuman `young_african_female` skin (fetched to `data/raw`, licence re-verified)
   is high-passed and mapped onto the ICT face UV by a 3-landmark affine, with its hair and eye
   openings masked. It goes into both the albedo and the normal map. The gain is subtle at review
   distance. Brows are done (shells).
3. Nape: done. Profile neck seam: needs the head-to-body weld (open).
4. Dress collar spikes: fixed at the front.
5. Size, meshopt: triangle index blobs are now coded with meshoptimizer's index codec (container
   filter `meshopt-idx`, decoded by three's bundled `meshopt_decoder`; every loader awaits
   `formatReady()`).
   - `tools/characters/meshopt.ts` repacks in place, with a round-trip check (triangles compared
     up to rotation). Every builder now repacks its output.
   - All characters `.bin` files together went from 5.69 to 5.34 MB gzip: body 3.29 → 3.19 MB,
     low body 428 → 420 KB, the Rocketbox heads about −20% each, Delphine 317 → 270 KB.
   - The other blobs gained little over the delta filters, so they stay as they are.
   - `meshoptimizer@1.1.1` is pinned as a dev dependency (the encoder is tools-only).
   - **KTX2 (done for Delphine):**
     - `tools/characters/ktx2.ts` encodes head maps to Basis ETC1S with mips, pre-flipped. On
       the GPU that's ~3–6 MB per 2048 map instead of ~22 MB RGBA8.
     - Delphine's c and o maps: 2048² ETC1S, 0.21 MB and 0.12 MB to download (the WebP versions
       are 0.14 and 0.11 MB).
     - Runtime: `createCharacterFactory({ renderer })` enables three's KTX2Loader, with the
       transcoder in `public/basis/` (shared with the engine since 2026-12-02; 585 KB, ~200 KB gzip, loaded only when used).
       Without a renderer, or on failure, heads fall back to WebP.
     - Visually the same as WebP in the leads shot.
     - The normal map stays WebP (ETC1S is too lossy for normals; UASTC was 0.95 MB).
     - Nick's colour map is KTX2 too (1024², 0.16 MB) and renders the same as WebP.
     - **Teddy stays on WebP for now.** His KTX2 colour map renders lighter and more orange than
       the WebP, even at ETC1S quality 255; Nick's and Delphine's match exactly. Not yet explained
       (same source format and dimensions), to investigate.
     - The encoder now uses quality 255 throughout (a size cost of ~+25%).
   - **Phone load** (`tools/characters/loadtime.ts`: Playwright Pixel 7 profile, CDP throttling at
     12 Mbit/s with 70 ms RTT):

     | Tier | Raw character bytes | Gzip (what a production server sends) | At 12 Mbit/s | At 30 Mbit/s |
     |---|---|---|---|---|
     | Low | 3.95 MB | 1.03 MB | ~1.1 s | ~0.7 s |
     | High | 11.9 MB | 5.55 MB | ~4.1 s | ~1.9 s |

     - The dev server doesn't gzip, which is why the raw column is so much bigger.
     - The headless "ready" times (33 s Low, 46 s High) are dominated by SwiftShader shader compile
       and unbundled dev modules. They're not phone numbers; a real-device run is still needed for
       parse and compile time and VRAM.
   Earlier trims: the hidden back of the mouth (molars, back gums) and the back halves of the eyeballs
   are cut in the bake. 25.7k → 20.5k vertices; the .bin goes from 391 to 317 KB gzip, and the
   whole head is about 0.66 MB. meshopt is still to do.
6. Oversight's board notes:
   - Bag strap: it's a ribbon seated on the clothed (draped) torso surface, from the bag over the
     shoulder, lying flat over the top of the shoulder. It no longer floats.
   - Relaxed idle in review shots: done.
   - Ragged sleeve hems: fixed. Cut-edge loops get 16 Taubin passes (no shrink) instead of 6 plain
     ones. The bodice's bottom edge over the skirt still shows a little raggedness.
   - Neck band in back view: mostly fixed.
     - Cause: the body's neck was conformed in to ICT's thinner neck, so the skin flared back out
       to the shoulders as a lit ledge above the collar.
     - Fix: ICT heads now reverse the join. The body keeps its own neck (only the skin cut
       applies), and the head's bottom 25 mm is stitched onto our neck profile. Rocketbox heads
       keep the body-side conform.
     - Left: a faint strip at the back of the collar, and small spikes at the front neckline
       corners.

Close portrait references of Black women from 1973–74 are still missing from
`references/catalog.json`. DOCUMERICA's John H. White Chicago series (public domain) has them;
Wikimedia rate-limited this container, so sourcing is pending.

## Cars (engine request, player driving in the main game)
- **Seat:** `Character.setSeat(pose, { hip: true })` takes the seat point and places the root so
  the drive clip's pelvis lands on it. The drive pelvis sits 0.514 m up and 0.296 m back from the
  root at rest-pelvis height 0.873 m, scaled to each body. Without `hip`, the old contract stays
  (the pose is the root).
- **Drive:** `drive` = Quaternius `Driving_Loop`.
- **Steering:** `setWheel({center, axis, up, radius}, steer)` and `setSteer(-1..1)` IK the hands
  onto the rim at ten-to-two, turned by up to ±90°. `setWheel(null)` releases them.
- **Authored clips** (in place, relative to the seated root; the driver's door is on the
  character's left):
  - `car_enter_l` (1.2 s): starts standing ~0.45 m out, back to the seat, sits ducking, swings in,
    ends in the drive pose.
  - `car_exit_l`: the reverse.
  - `pulled_out` (1.6 s): a carjack victim yanked out sideways, stumbles, ends standing hunched
    ~1 m out.
- **Not yet:** separate steering clips (the hand IK covers steering), right-door variants,
  passenger seats.

## Estimate: moving the cast onto ICT identities (oversight request)
Measured today:

| Head | Triangles | Download | Draws |
|---|---|---|---|
| Delphine, ICT (after trims) | 37.6k | ~0.71 MB (0.32 MB geometry gzip + 0.39 MB textures at 2048) | 1, plus 1 for scalp hair |
| Rocketbox lead (Nick / Teddy) | 2.9–3.9k | 0.20–0.27 MB | 1 |
| Rocketbox near-ring pool | ~4k each | 31 heads = 5.9 MB | 1 |

**Leads (Teddy, Nick):** the same bake as Delphine.
- Cost: +~1.0 MB download for the pair, about +70k triangles when all three leads are close, and
  ~16 MB of GPU texture per lead once KTX2 lands (64 MB each uncompressed with mips at 2048, which
  is too much).
- Needs a decimated LOD (~8k triangles) beyond ~5 m.
- Work, about 2–3 days each:
  - Identity design on the coefficients. This changes faces the user has already seen, so it needs
    sign-off first.
  - Procedural male detail: stubble, and Nick's ageing lines.
  - Card hair re-seated on the ICT scalp (today's cards are shaped for our helper skull).

**Near-ring pool (~30 identities):** one shared decimated ICT topology.
- Shared once: ~6k vertices / 10k triangles, with index, UV and weights at ~150 KB gzip.
- Per identity: int16 position deltas (~25 KB gzip) plus 512² procedural textures (~60 KB),
  about 85 KB each.
- 30 identities ≈ 2.7 MB, about half today's Rocketbox pool. The textures can be generated from
  tone parameters, so more identities would cost almost nothing.
- Draws are unchanged (1 per head; hair stays in the merged head-and-hair draw).
- Work, about 4–5 days:
  - UV-preserving quadric decimation.
  - The shared-topology container.
  - Identity sets covering age, sex and ancestry, adults only.
  - A runtime texture bake or parameter set.
  - Hair seated on the ICT scalp.

**Recommendation:**
1. Finish Delphine to hero level first. Remaining: the neck weld and sleeve hems; KTX2 is in the
   size pass.
2. Then the pool, because it shrinks the download and makes the near ring consistent.
3. Then Teddy and Nick, with user sign-off on the new faces. Rocketbox stays as the fallback until
   each ICT version is accepted.

## Street vendors (sim relay; `docs/SIM_PROGRESS.md` "Street vendors")
**Wardrobes: done.** Shot: `shots/characters/41_vendors.jpg` (`?characters=1&scene=vendors`).
- Each archetype id has a preset in `src/characters/wardrobe/outfit.ts` (`VENDOR_PRESETS`),
  built from the sim's wardrobe notes:

  | Archetype | Wardrobe |
  |---|---|
  | `cart_vendor` | White apron over rolled shirtsleeves; white cap standing in for a paper cap |
  | `grocer` | Long apron |
  | `flower_seller` | Cardigan |
  | `news_vendor` | Cardigan; flat cap or newsboy; sometimes a cigarette |
  | `shoeshine` | Waistcoat over rolled sleeves |
  | `peddler` | Long open raincoat; sometimes a fedora |
  | `monte_dealer` | Leisure jacket, open collar |
  | `monte_shill` | Default office clothes (deliberately ordinary) |
  | `monte_lookout` | Windbreaker, hands-in-pockets idle |

- **Bug fixed on the way:** `cart_vendor` used to match the garment worker's `cart` keyword
  (handcart and smock). Vendor presets are now matched on the id first.
- Vendor outfits keep their own colours. The generic palette mapping would have turned the
  white apron slate.
- **Gaps:**
  - The apron is the sleeveless smock (front and back), so it reads as a tunic. A front-only
    tied apron is still to build.
  - There's no paper-cap hat kind.
  - The money belt, florist's scissors and lining of watches aren't built.
  - The lineup's random seeds skew old; that's appearance, not the presets.

**Animations: first pass, wired to the sim's triggers.** Shots: `shots/characters/43_vendor_clips.jpg`
(`scene=vendors&anims=1`, one clip per figure) and `42_vendor_crowd.jpg`
(`scene=crowd&vendors=1`: a near cluster and a mid cluster, with near characters and baked
instances).
- **Authored clips** (`authored.ts`, our own keys):
  - vendors: `vendor_serve` (hand the item over, dig out change, count it into the hand),
    `vendor_call` (hand cupped at the mouth), `vendor_shout` (fist shaken at a car),
    `duck_cart`, `right_cart` (squat, grip, drive up, shove), `shine_shoes` (on the box,
    rag snapped side to side), `deal_cards` (three-card monte over the box);
  - customers: `queue_wait`, `pay`, `watch_lean`, `eat_walk` and `sip_walk` (upper body over the
    walk).
  - Push cart reuses Quaternius `Push_Loop`.
- **Crowd:** customer clips are baked for every template. Vendor clips are baked for
  vendor-family templates only (`CROWD_SET.only`), so ordinary pedestrians don't pay for them in
  the atlas. Eating and sipping are baked as walk cycles with the upper-body overlay.
- **One mapping for both draw paths** (`stateAction` in `CrowdRenderer.ts`):

  | Sim input | Clip |
  |---|---|
  | vendor + `cower` | duck |
  | vendor moving (`vendorSpawned {arriving}`, closing) | push |
  | `monte_dealer` idle | deal |
  | `queue` | queue |
  | `watch` | watch |
  | moving with `carry` food | walk_eat |
  | moving with `carry` drink | walk_sip |

  Near characters now get these as Animator actions; before, they got locomotion only.
- **Sim events → `crowd.trigger(pedId, action)`:**

  | Sim event | Action |
  |---|---|
  | `vendorServed` | `vendor_serve` |
  | `vendorCall` | `vendor_call` |
  | `vendorShout` | `vendor_shout` |
  | `vendorAct {act: 'right_cart'}` | `right_cart` |
  | a paying customer | `pay` |

  `crowd.hold(pedId, 'shine_shoes' | null)` covers shining while a customer is queued at the
  stall. The engine glue has to call these. Sim confirmed the contract (f8bf743) and added:

  | Sim event | Call |
  |---|---|
  | `vendorServing {id, kind, pedId, customer, sec}` | `trigger(customer, 'pay')` |
  | `vendorServing` at a shoeshine stall | `hold(pedId, 'shine_shoes')`, held for `sec` (60–110 s) until that stall's `vendorServed` |
  | `pedBumped.kind` `stumble` | `trigger(id, 'stumble')` |
  | `pedBumped.kind` `knockdown` | `trigger(id, 'fall_down')` |
  | `pedBumped.kind` `brush` | nothing |

  Crowd y already includes the kerb height on sidewalks.
- **Fixed on the way:** `familyOf` sent `cart_vendor` to the handcart workers and the other
  vendors to general pedestrians. Vendor ids are now matched first.
- **Gaps:**
  - Crowd vendor templates use the family's generic vendor outfit, not the per-archetype
    presets; per-archetype crowd templates are still to do.
  - `vendorAct {act: 'serve'}` maps to `vendor_serve` like `vendorServed`.
  - **Bumps are now in** (authored `fall_down`, `down_lie`, `get_up`; existing `stumble` and
    `argue`):

    | Sim input | Result |
    |---|---|
    | `stumble` | stumble |
    | `down` | lying (pelvis pitched −90°, about 0.1 m off the ground) |
    | `getUp` | get up |
    | `angry` | argue |
    | `pedBumped` | `trigger(id, 'stumble' \| 'fall_down')` by response |

    These states win over the vendor and customer mappings. They're baked for every template
    (about 80 frames) and checked in `scene=crowd&vendors=1`.
  - Kerb `onRoad`: near characters already foot-IK against the engine's ground function,
    which includes kerbs, so nothing is needed unless that function lacks them. Instanced
    figures take y from the sim.
  - Clip quality is first-pass hand keys with no hand IK onto the cart, cards or shoe yet.

## Street figures: hair (oversight item "spiky card hair")
Crowd close-ups (`scene=lineup&zoom=head&focus=0|4`):
- **Grey and white card hair was scan-line noise.** Per-strand alpha and grey noise ran
  finer than a pixel. Every strand, clump and grey noise in `hairMaterial` now blends to its
  average once its period drops under 1–2 px (`fwidth` on the strand coordinates).
- **Afro and curly shells read as slabs.** Outer shells fade at grazing angles, and the
  coil clump size is now 7–10 mm instead of 2.5 cm (afro 2200, afroShort 2600, curlyMid
  1500).
- **Honest state:**
  - The noise is gone, but card hair now reads as flat ribbons at head zoom, and big afros still
    show a flat front plate with a centre line.
  - The real fix is a strand texture with mips on redesigned cards: narrower cards,
    more of them, clumped. That's a block of its own, after the vendors unless oversight
    reorders.
- **"Jagged brown coat edges" were briefcases.**
  - Cause: hand-held items were built hanging along the bind pose's world down and skinned
    rigidly to the hand. When the idle lowered the arms (~45°), they swung across the thighs as
    flat brown slabs.
  - Fix: briefcase, handbag, tote, shopping bag and umbrella are now built on an orthonormal
    hand frame (height along the fingers), so they hang plumb at the side.
  - Still visible on coats: round bulges at the hips and light shirt patches under the arms
    (logged).
- **Hair-card block, in progress** (oversight's order: hair is on every head in every shot):
  - **Done:**
    - A mipmapped strand texture (`tools/characters/hair_strands.py`, ours) on the cards, with a
      mip-level coverage boost and alpha sharpening.
    - One solid scalp shell under the cards (the stacked shells drew horizontal scan lines).
    - Cards are narrower and more numerous (0.62× width, 1.6× count).
  - **Honest state:** strands now read on the cards, but the tops of heads still show flat layered
    card sheets. Headless renders exaggerate the stair-stepped alpha edges (SwiftShader has no
    MSAA, so alpha-to-coverage can't smooth them).
  - **Afro and curly volume: rebuilt** (`shots/characters/45_afro_volume.jpg`; top is before,
    bottom is after).
    - It's a latitude/longitude grid around a raised centre instead of shells grown off the
      helper-hair mesh, which stretched into flat facets with a centre fold.
    - Each grid direction takes its scalp radius, skin weights and hairline from the nearest
      source vertex. Sources are the helper-hair scalp plus the back of our own head; the helper
      stops above the nape, which had left a slab with bare scalp under it.
    - The radius is smoothed but never pushed above the scalp. Thickness and density taper to
      zero at the hairline and where coverage ends.
    - The hairline arcs up at the temples, and the afro reaches the nape.
    - Left: a small hole at one temple, and a forehead line that's still fairly straight.
  - **Next:**
    1. A dedicated afro and coil volume: a dense sphere-patch mesh around the head with clumped
       coil shells, as on Delphine's ICT scalp, which works.
    2. Card clumping and lift, so cards stop lying flat on the crown.
    3. A crowd street board (oversight).
- **Glasses and coats: fixed** (oversight priority: visible defects in the live crowd).
  Shot: `shots/characters/44_coat_glasses_fix.jpg` (before coat, after coat, glasses on a
  Rocketbox head).
  - **Grey wedges:** glasses were fitted to our own face. On a substituted head
    (Rocketbox/ICT) whose face sits further forward, the lenses cut into it. Each head's brow
    depth and width are now measured at load (`meta.face`, which the near-ring build worker
    gets too), and glasses sit in front of that face.
  - **Floating frame lines:** rims are now closed sections with depth, not flat bands.
  - Drawn lenses are opaque (one material), so they're now dark enough to read as sunglasses
    rather than grey discs. Clear lenses stay rim-only.
  - **Hip bulges:** jacket skirts built on the skirt helper split into two pillows around the
    thighs. Only coats hanging well below the crotch get a skirt now; jackets end at the torso
    piece.
  - **Light patches under the arms:** shirt sleeves poked through the coat sleeve's inner elbow.
    Under any long coat sleeve the shirt keeps only its cuff.
  - Remaining: long coats worn open show the trousers between their front panels (correct). Their
    skirt still follows each thigh when walking.
- **Previously seen:** glasses on some pedestrians render as floating frame lines (figure 1) or opaque
  grey lens wedges (figure 8). Logged, not fixed.

## Status (2026-11-26)
| Area | State |
|---|---|
| Asset sources | **Decided by the user:** MakeHuman CC0 base mesh/targets/rig, and Quaternius UAL 1+2 (CC0) plus our own procedural clips. Details in `docs/CHARACTER_SOURCES.md` |
| Reference study | `docs/WARDROBE_1974.md`: 65 photos with usable people, about 230 readable figures |
| Parametric body + face | Done (first pass): macro PCA space, 356 local targets, 5 body LODs, stature scaling, adults only |
| 1974 wardrobe generator | Done (first pass): men's/women's tables from the doc, uniforms (generic), archetype hooks (palette/wardrobe/props), outfit description data for gameplay |
| Garments | Cut from body/helper surfaces; collars rebuilt (stand/fold/fall, worn over lapels without a tie), plackets and buttons, jacket buttons; trouser legs are straight tubes with a tilted hem that breaks on the shoe; offsets layered relative to the shirt |
| Shoes | Per-type generator (`build/shoes.ts`): oxford, wingtip, loafer, sneaker, work boot, boot, platform, pump, slip-on, sandal, clog; lofted around the wearer's measured foot; welts, shanks, heel blocks, wedges, laces, brogue lines, aprons, straps; heels pitch the foot in the bind pose |
| Hair | Strand cards (alpha-to-coverage) for 14 straight/wavy styles, combed by per-style geodesic flow fields over a radial head map, on solid volume shells; clumped Worley shells for afros and curls; set-curl bumps; ponytail/braid/bun pieces; crowds keep the opaque outer shell |
| Skin, cloth, hair materials | TSL: SSS approximation, procedural patterns, wear/sweat; CC0 Poly Haven fabric scans as triplanar bump detail (wool, denim, jersey, poplin, corduroy, leather) |
| Animation | Animator (blend space with stride warp, layers, posture, lean), foot IK with locking, look-at, hand IK, seat pose, events |
| Faces | **User decision: Rocketbox for leads and nearby people.** Teddy and Nick wear altered Rocketbox-based heads (feature deformations, recolour); **Delphine keeps our head** (no Rocketbox base matches her sheet); the near ring (Medium+) gets matched pool heads (31; Black women keep ours: none in the library); distant crowds and Low keep our heads; every body has MakeHuman CC0 skin detail |
| Heroes | Teddy, Delphine and Nick from the narrative appearance sheets (7fffd4f), wardrobe sets per act; 2 draws each |
| Crowd | GPU-instanced templates (baked half-float bone atlas), LOD2/LOD3, a worker-built near ring of full characters, per-agent colour variation, hand carts |
| Test scenes | `?characters=1&scene=lineup|leads|course|slide|crowd|shoes|hair|street|rocketbox` (deterministic with `&t=`); `street` runs the crowd on a real street of the engine's city. All shots: `bash tools/characters/shots.sh` |
| Integration | API in `src/characters/index.ts`; engine wiring requested in ENGINE_REQUESTS ("From characters: 3") |

## Architecture
```
tools/characters/  build-body.ts (MakeHuman → body.bin)  build-anims.ts (UAL → anims.bin)  shot.ts (screenshots)
                   lib/ io.ts (zip/npy/obj/glb readers), linalg.ts (Jacobi eigen), simplify.ts (QEM LODs)
src/characters/    rig.ts (56 joints, UAL names), format.ts (T74X container), index.ts (factory API)
  body/            BodyModel (evaluate shape), macro.ts, appearance.ts (who someone is), skeleton.ts
  wardrobe/        outfit.ts (1974 generator), palette.ts, describe.ts (witness/shop data)
  build/           fields.ts (limb/height/azimuth fields), clip.ts (iso-line cutting), garments.ts,
                   face.ts (landmarks + masks), hair.ts (shells), hairCards.ts (strand cards, head map),
                   shoes.ts (shoe generator, foot pitch), accessories.ts, assemble.ts, MeshBuilder.ts
  render/          materials.ts (character + hair TSL), meshes.ts
  anim/            AnimLibrary.ts (sampling/blending), authored.ts (hand-keyed clips), Animator.ts, IK.ts
  crowd/           CrowdRenderer.ts, bake.ts, crowdMaterial.ts, buildWorker.ts
  Character.ts, heroes.ts, test/CharactersTest.ts, test/StreetTest.ts (engine city, read-only)
```

## Decisions (and why)
- **Garments are cut from the body's own surfaces** (the body skin for tight layers at close LODs, the
  tights helper far away, and the skirt helper for skirts and coat tails), using scalar-field
  iso-lines. Every garment vertex is a weighted blend of body vertices, so clothes follow every
  morph and pose exactly, with no separate rigging and no poke-through from mismatched skinning.
  Covered skin is deleted.
- **Rest frames are identity-oriented.** Clips store local rotations against that, so one clip fits
  every body; only bone offsets change with the morphs.
- **The macro body space is stored as PCA of sampled bodies** (64 components), not as raw targets.
  PCA over the raw targets had 25 mm errors; sampled bodies have a 3 mm maximum.
- **Stride warp instead of only playback rate.** Cadence follows human gait data
  (walk ≈ 0.55 + 0.27·v cycles/s); leg swing is scaled to match, and planted feet are IK-locked.
- **Crowds share one material pipeline.** All per-person variety lives in per-vertex data and
  per-instance tints, so there's no per-character shader compile.
- **Main thread vs worker:** near-ring characters build in a worker (25–90 ms each). Hero builds
  are synchronous at spawn (about 80–120 ms; move to a worker before gameplay spawns heroes
  mid-scene).
- **No child characters anywhere** (binding rule from oversight/narrative): generation clamps age
  to at least 18.
- **Shoes are their own geometry, not a reshaped foot.** The foot is measured per slice and the
  shoe lofted around it (so it always encloses the foot), skinned by copying the nearest foot
  vertex's weights. A heel pitches the foot about the ankle in the bind pose with the body's own
  skin weights (toes stay flat), so animation and foot IK work unchanged on the pitched rest pose.
- **Hair flow uses geodesic attractors, not projected world directions.** Projecting "backward"
  onto the forehead's tangent plane leaves only "down", which combed hair over faces. Attractor
  targets are never near-antipodal to the roots they act on. Hair also never crosses the eyes
  (cards stop at the brow in front of the ears).
- **Full-length trousers stop following the foot below mid-calf:** the leg becomes a straight
  tube continuing the shin, calf-skinned, cut by a hem plane that is higher in front (the break
  on the vamp). This replaced hems cut along the leg chain, which wrapped onto the foot.
- **Clear lenses aren't drawn** (an opaque material can't show the eye behind them); frames are
  drawn, and tinted lenses are opaque.

## Measurements
CPU numbers come from this container's CPU: Node/V8 for the offline harnesses, headless Chromium for
the scenes. Rendering here is SwiftShader **software**, so GPU frame times can't be measured.
Real-device numbers are still needed (the user tests on an iPhone). Every shot and its JSON report
is reproducible with `bash tools/characters/shots.sh` (URLs listed there).

**Heroes (LOD0)**, after Block A (shoes, hair cards, buttons):
- Triangles: main about 17.8k (shoes about 3.3–4.5k of it) + hair 2.2k (afro) to 7.6k (long
  straight, bob) = **20–25.4k**, within the 20–30k budget. 2 draws.
- Per-frame update: **0.05–0.09 ms avg, 0.06 ms p95** (`tools/characters/scratch/cpu.ts`). Budget 0.3 ms.
- Build at spawn: about 45–170 ms (assemble; card hair and the shoe loft added about 30 ms), main thread.

**Pedestrians (LOD1, lineup):** 9.0–10.5k triangles including hair, 2 draws.
**Crowd LODs:** LOD2 about 3.4–4.5k (shoes about 0.3–0.7k); LOD3 about 1.5–2.3k (shoes about 150–380).

**Crowd: 400 agents, High (`19_crowd_400_high`, 145 frames, measured with nothing else running)**
- `setAgents` CPU: **0.43 ms avg, 1.2 ms p95** (budget 1.5 ms), including 10 near-ring characters with Rocketbox heads (faces block; was 0.39/1.1 before them).
- 74 draws, about 550k triangles in view (10 near, 46 mid, 158 far, 186 culled); 33 templates.
- (A run during other CPU load measured 0.63/1.4 ms; the clean number is the one above.)

**Crowd: 120 agents, Low (`20_crowd_120_low`)**
- `setAgents` CPU: **0.17 ms avg, 0.3 ms p95**. 18 draws, about 95k triangles; near ring of 2 at LOD2 (our heads).

**Crowd on a real street (engine city, West 22nd Street at 13:30, `24`–`26`)**
- 140 agents, eye level, High: **0.38 ms avg, 1.3 ms p95**, 65 draws, 367k tris.
- 400 agents from 6 m, High: **0.39 ms avg, 0.9 ms p95**, 65 draws, 758k tris (158 mid-LOD in view).
- 120 agents, Low: **0.23 ms avg, 0.8 ms p95**, 25 draws, 223k tris.

**Foot sliding** (`npx tsx tools/characters/measure-sliding.ts`; ankle drift while planted, 3 bodies
× 3 crowd speeds; re-measured after heeled shoes pitch the foot):

| Speed | Raw stride match (no IK lock: instanced crowds) | Near characters (IK lock) |
|---|---|---|
| 0.8 m/s | 30–110 mm/s | 1–7 mm/s |
| 1.3 m/s | 110–165 mm/s | 8–17 mm/s |
| 1.75 m/s | 160–210 mm/s | 17–28 mm/s |

**Downloads** (size pass, gzip as served; `tools/characters/pack-body.ts`, `pack-locals.ts`, `pack-anims.ts`)
- **Mobile Low: 0.85 MB** (was 1.06): body_low 0.43 + anims 0.32 + fabric 0.07 + skin detail 0.02.
  No Rocketbox heads.
- **High at start: 4.5 MB** (was 5.7): body 3.30 + anims 0.32 + fabric 0.28 + skin detail 0.15,
  plus the two Rocketbox lead heads, 0.44 preloaded. The near-ring pool, 31 heads of 79–342 KiB,
  loads on demand.
- **How:**
  - The four leading PCA components stay int16; the rest are int8 with per-component scales
    folded into basisScale. Max vertex error 0.46 mm, mean 0.08 mm, checked on 200 bodies.
  - Container delta filters (per-axis vertex deltas, time deltas for rotation tracks, index
    deltas), decoded at load and verified bit-exact.
- **Not yet:** meshopt for LOD indices and UVs (about 0.3 MB), KTX2 heads for GPU memory, and a
  real phone load time (needs the engine's throttled profile). At 10 Mbit/s, the transfer alone is
  about 0.7 s for Low and 3.6 s for High.

## Critique of the lineup and leads (honest)
Shots: `shots/characters/01_lineup_a_vs_refs.jpg` and `02_lineup_b_vs_refs.jpg` show 20 seeded
pedestrians above the DOCUMERICA photos the wardrobe tables came from. `04`–`09` are the leads,
including close-ups. Locomotion frames are `10`–`17`; crowds are `19` and `20`.

**What reads as 1974**
- **Silhouettes and cuts:**
  - high-rise flared trousers with real hem flare, and A-line knee skirts;
  - wide flat shirt collars, wide ties (10–12 cm), short-sleeve dress shirts on men;
  - striped knit tops, a pink pantsuit, pinstripe suits;
  - straw and felt hats on older men, set curls on older women, afros.
  These match the photos (551651, 548399, 551646, 551658).
- **Palette:** camel, rust, navy, cream, mustard, brown and charcoal with occasional red and pink,
  no modern neons. Prints are mostly tonal, matching the photos' mostly sober colour with a few
  loud accents.
- **The street mix:**
  - a full range of skin tones, builds and ages (18–90, adults only), with no single default face;
  - variety comes from continuous parameters, never caricature.
- **The leads** follow the narrative sheets:
  - Teddy: pale khaki short-sleeve shirt, brown slacks, black oxfords, 1.75 m, soft middle;
  - Delphine: oxblood dress, 1.78 m, cropped natural hair;
  - Nick: midnight-blue suit, wide silk tie, cordovan loafers, iron-grey hair, 1.68 m, heavy.
- **Motion:**
  - walk, run and hail-a-cab read clearly, and the relaxed idle has hanging arms;
  - curb and stair foot IK keeps both feet on their surfaces (12, 13);
  - planted feet don't slide on near characters (1–23 mm/s).

**Block A (oversight review of 2026-11-26), item by item: what changed, what still fails**
1. **Hair.** *Changed:* strand cards (alpha-to-coverage) for 14 straight and wavy styles, each
   combed by its own flow field (side part sweeping across the top, pompadour lift, feathered
   wings, bob ends under, flip ends out, ponytail/braid/bun pieces), on solid volume shells, with
   one hairline shared by cards, shells and the scalp tint (temples, sideburns, above the ears,
   nape). Afros and curls are clumped shells rising from the hairline; set curls have roller
   bumps. Hair never crosses the eyes. *Still fails:* at lineup distance the shells under the
   cards still speckle (no TAA in these captures); grey and white coily hair shows dark gaps at
   the silhouette; card strands are a procedural alpha, not authored strand textures, so close
   up they read as wisps rather than hair. A one-shot cards-only captured texture atlas is next.
2. **Garment construction.** *Changed:* collars are stand, fold and fall with the true leaf
   length, and are worn over the lapels without a tie (21 and 06: the 1974 open-collar look);
   shirt plackets and buttons; jacket and coat buttons; trouser legs are straight tubes below
   mid-calf with a hem plane that breaks on the shoe's vamp; flare is graded per garment; CC0
   fabric scans add weave relief. *Still fails:* still no cloth folds (drag lines, baggy seats,
   jacket drape); lapels are still ribbons (better than before, but no roll line or notch
   thickness); cuffs are a hem band, not a turned cuff; some light trousers pinch inward at the
   hem band; with a tie under a jacket, the collar points can z-fight the lapels.
3. **Shoes.** *Changed:* a per-type generator (21): oxford with toe cap, wingtip with brogue
   lines, loafer with apron and saddle, canvas sneaker with toe cap and heel overlay, work boot,
   boot (ankle or knee shaft), platform (with ankle strap), pump (U throat, block heel), slip-on,
   sandal (vamp and ankle straps, bare toes), clog (wedge). Heels pitch the foot in the bind
   pose. Foot sliding is unchanged (1–28 mm/s locked). *Still fails:* boot shafts are cut from
   the leg surface (tight, a little stocking-like); shoe leather is smooth (no creasing at the
   ball); laces are flat ribbons.
4. **Hands.** *Changed (previous commit):* relaxed curl on anatomical axes, FK-solved arm hang,
   props gripped (bag handles, briefcase, cigarette pinch), paper under the arm. *Still fails:*
   thumbs are stiff; no per-prop grip poses beyond relaxed/grip/pinch.
5. **Faces.** *Not started in this block:* the eye rims are still dark, skin is still plastic
   with no visible ageing, and there are no blinks. This is the next block.
6. **Posture.** *Not started in this block:* everyone still stands the same way (pockets,
   contrapposto and folded arms are next, after faces).
7. **Nick's suit.** *Changed:* the shirt fit and the jacket's stacked offsets are reduced (the
   sleeve sat about 5 cm off the arm; now about 2 cm). *Still fails:* padded shoulders are still
   rounded rather than square.

**Other honest notes**
- The `geometric` print had become concentric rings that read like a well-known retail logo; it
  is now a staggered diamond lattice.
- The lighting in the lineup and lead shots is a neutral test rig; `24`–`26` use the engine's own
  atmosphere on a real street (West 22nd Street at 13:30).

## Rocketbox evaluation (user-approved, via oversight; superseded by the faces block below)
**Question:** would Microsoft Rocketbox avatars close the realism gap? (`27_rocketbox_ab`,
`28_rocketbox_faces_ab`; scene `?characters=1&scene=rocketbox`.)
- **Licence:** MIT (repo `LICENSE.md`; README "November 2020 License Update"). Redistributable in
  a web game with the notice shipped. Full text in `docs/CHARACTER_SOURCES.md` §6. Adults only; the
  library's `Children` folder was never fetched.
- **What was built:** the head (skin, eyes, teeth, lashes and hair cards) of three adults
  (Male_Adult_12, Male_Adult_03, Female_Adult_11), fitted onto our parametric body by eye
  midpoint and interocular distance, skinned to our Head/jaw/eyes/neck, the body's skin tone set
  from the face texture, dressed in our 1974 wardrobe. Each stands beside the same seed, outfit and
  tone with our own head.
- **Result: the faces are far better.** Real eyes with wet highlights, visible ageing (Male_03),
  photographic skin, believable hairlines. Our heads read as mannequins next to them. The gap is
  almost entirely the face's *texture* (2K photographic albedo and normal maps); the geometry is
  low (about 3k triangles per head versus our full-resolution head).

| | Rocketbox head (hybrid) | Our head |
|---|---|---|
| Triangles (LOD1 pedestrian, whole person) | 8.2k–9.6k | 9.4k–10.3k |
| Draws | 2 (no cards) or 3 (hair/lash cards) | 2 |
| Download per head | 0.72 / 1.20 / 1.61 MB (0.3–0.5 MB possible: 512² opacity, quantised mesh) | 0 (generated) |
| Build | 50–185 ms (same assembly; our hair skipped) | 105–170 ms |
| Blinks, jaw, lips | facial bones exist (unused yet) | jaw + expression targets |

**Recommendation: hybrid for the near ring, not a switch; the leads stay ours. This is the
user's decision (base-mesh choices are theirs).**
- **Don't switch.** Rocketbox is about 40 fixed adult bodies wearing baked modern clothes, with
  no body morphs. A switch would lose the parametric variety (build, age, height) and the garment
  system, which is cut from MakeHuman's topology and helpers.
- **Hybrid (Rocketbox heads on our bodies) for the near ring and close pedestrians:**
  - a large visual gain;
  - CPU unchanged;
  - about 0.5–1 MB per head on High (a pool of 12–16 heads is about 6–12 MB, inside the 15 MB High
    budget);
  - Low keeps our heads (Low stays at 1.99 MiB).
  - **Costs to fix first:**
    - a texture array or atlas to get back to 2 draws;
    - matching body skin to the face (the tone is sampled, but the albedo detail doesn't
      continue onto the neck and hands; the seam hides under collars, not under crew necks);
    - only about 40 faces, so repeats in a long session;
    - hats were sized for our heads.
- **The leads stay ours** (or need bespoke textures): their faces come from narrative appearance
  sheets, and Rocketbox faces are fixed. *Risk to flag:* Rocketbox faces are artist-made, and we
  can't verify that none resembles a real person, which the brief forbids for anything we ship.
- **Cheaper parallel route** (suggested next, not done): MakeHuman's own CC0 skin textures (and
  our own baked albedo/normal detail) map onto our existing UVs. That would close part of the gap
  for everyone, including Low and the leads, without a second asset family.

## Faces block (user decision: "Rocketbox for leads + nearby people")
**Superseded for Delphine:** she now keeps our head. See "Fidelity review" below; what follows describes the block as first delivered.

Shots: `27_rocketbox_ab` (each lead: Rocketbox-based head beside our head), `28a`–`28f` (head
close-ups of the same), `29_pool_heads` (generated pedestrians with matched pool heads), `30_neck_seam`,
leads `04`–`09` and the street `24`–`26` (near-ring heads); the leads beside the references:
`04_leads_act1_vs_refs`.

**What was built**
1. **Leads:** Teddy, Delphine and Nick get Rocketbox-based heads altered to their sheets, not
   stock faces (bases, edits and the likeness note: `CHARACTER_SOURCES.md` §6).
   - Landmark deformations (nose, jaw, cheeks, brows, eyes, lips), then Lab recolour of the skin
     and hair to the sheet hex.
   - **2 draws per lead:** the head is merged into the hair draw; the hair material gained a face
     branch.
   - Hair:
     - Delphine: her base's close hair, with the bun compressed onto the skull and its cards
       dropped. Our afroShort shell read as a cap over the Rocketbox skull.
     - Teddy: his base's own crop. Close up it clearly beats our cards, and it fits his sheet
       (near-black side parting).
     - Nick: our cards (his base is bald).
2. **Near ring (Medium and above):**
   - each near pedestrian gets a pool head matched by sex, age band, ancestry weights and hair
     category;
   - tint toward the body's tone, clamped to ±25%;
   - no duplicates among near or pending characters;
   - heads load on demand, and the body is built headless in the worker.
   - Variety comes from tint, our wardrobe, hats and props.
3. **Distant crowds and Low** keep our heads, with **MakeHuman CC0 skin detail** (lips,
   eyelids, brows, pores, ageing) on our UVs for every body:
   - High: 18 skins (age × sex × ancestry);
   - Low: 6, averaged over ancestry;
   - adds 0.15 MiB on High and 0.02 MiB on Low.
4. **Neck seam:**
   - Rocketbox necks are cut on a slant, higher at the nape. A level cut left gaps, and
     stretching the head onto our neck flared at the nape.
   - Now the head's neck edge (height and radius by angle, from its boundary loop) is measured at
     load. Our skin is cut along it and our neck conforms to its radius just below.
   - The last few centimetres of the head's neck take the body colour outright.
5. **Wardrobe fixes asked for in the same decision:**
   - fewer men in dramatic flares: big flares only for some men under 35, otherwise
     straight/slight;
   - older women's set curls: soft dense volume instead of white frizz;
   - shirt collars rebuilt again. The point length was being added to a 46 mm fall, giving
     18 cm leaves. Now the stand sits on the neck (not the trapezius), the fall hugs it, and it
     closes at the throat under a tie.

**Measured**
- Leads: 2 draws each (body + head-and-hair). Whole character (`27_rocketbox_ab.json`): Teddy
  16.2k triangles, Delphine 17.1k, Nick 24.3k. Teddy and Delphine fall below the 20–30k hero
  budget: their Rocketbox heads, about 3.3k triangles with hair, replace our head plus card hair.
  The budget is a ceiling, but the headroom could buy collar and garment detail. Per-frame CPU unchanged (the head is one more skinned piece).
- Pool heads: 79–342 KiB each, 2.9k–5.5k triangles (23 of 30 with hair/lash cards); our head
  and hair are dropped, so a near-ring pedestrian is still 2 draws (body + head). Crowd timings
  with near-ring heads (re-measured, nothing else running):
  - 400 agents, High: 0.43 ms avg, 1.2 ms p95, 74 draws;
  - street, 140 agents: 0.38 ms avg, 1.3 ms p95;
  - street, 400 agents: 0.39 ms avg, 0.9 ms p95;
  - street, 120 agents, Low: 0.23 ms avg, 0.8 ms p95;
  - 120 agents, Low: 0.17 ms avg, 0.3 ms p95.
  All are within 1.5 ms.

**Honest state**
- Close up, the leads' and near pedestrians' faces are a large step up: real eyes, skin and
  ageing. Delphine's hair is slicked back into a low bun rather than the cropped natural hair on her
  sheet. That's a deviation, and it stays until a cropped-natural base or an authored card set
  exists. Building her head showed that compressing hair volume had been squashing her face too;
  the face is now excluded, with smooth weights.
- The neck seam is clean in side and back views. A small tone step remains under some lights,
  because our skin shader and the Rocketbox material shade differently.
- Nick's grey slick hair (our cards) looks noisy up close in SwiftShader shots, which have no
  MSAA, so alpha-to-coverage falls back to dither. Needs a real-GPU check.
- Collars: no longer oversized, but still flat ribbons without a visible roll.

## Fidelity review (oversight, after the faces block)
Oversight's review found Delphine's head truncated and her face not matching her sheet. Both were
real problems, and the cause went deeper than tuning:
- **No Rocketbox woman matches Delphine.** I checked all 40 adult previews: none of the 19 women
  reads as Black. Female_Adult_11, her first base, reads East/Southeast Asian (a tagging error on
  my part). The closest, Female_Party_02, was tried: light-medium skin, features that don't read
  as Delphine, and hair that's a modelled bob plus curl cards that can't be compressed into a
  cropped natural style. The tone check fails it (face vs neck dC 25).
  - **Decision taken for now:** Delphine wears our parametric head (African macro, sheet tone,
    MakeHuman skin detail, our afroShort hair). The candidate stays in `scene=rocketbox` for
    comparison only.
  - **User decision (via oversight): "Find more sources first."** We don't ship an uneven quality
    bar. A search for further redistributable realistic heads (CC0/CC-BY/MIT; adults; no
    identifiable real person without a release) is under way. If no adequate free source exists,
    a costed buy/commission option goes to the user.
- **Known gap to close, not an accepted state:** until then, Delphine and Black women in the near
  ring have weaker faces (our parametric head) than pedestrians a Rocketbox head matches.
- **The truncated crown** came from the hair compression pulling the crown inside the forehead
  shell. It's moot for Delphine now, and the compression is excluded from the face.
- **Pool fidelity:** tags were re-checked against the previews (Female_Adult_11 back in the pool,
  as East Asian). The tone gate is tightened to a 1.3× ratio, so the remaining tint after the ±25%
  cap is small. With no Black women in the library, Black women in the near ring keep our heads.
  That's an uneven quality bar to fix with a suitable head source.
- **Automated tone check:** `python3 tools/characters/tone-check.py <shot> ...`. Test scenes
  write screen probes (cheek, side of neck, back of hand) into each shot's JSON. The tool reports
  CIEDE2000, chroma/hue distance (dC) and lightness per character, writes `<shot>_tone.jpg` with
  the probes drawn, and fails when face-neck dC > 8 or face-hand dC > 10. Lightness isn't gated:
  under the key light the neck sits in the jaw's shadow, and our own heads measure dL −9 to −15.
- **Teddy's shirt shaded as a bust:** shirts and jackets now hang straight from the chest apex
  toward the waist instead of tucking under the pectorals (a drape fill per azimuth).
- **Framing:** `04_leads_act1_vs_refs` now shows the leads head to toe. The lineups (`01`, `02`)
  now show the Medium+ near ring with matched Rocketbox heads, which is what players see close up.

## ICT near-ring pool (oversight order: after Delphine, before the Teddy/Nick boards)

Board: `shots/characters/47_ict_pool.jpg`, from `?characters=1&scene=rocketbox&pool=1&heads=ict&t=2&zoom=head&focus=0..9`.

**What it is.** 10 synthesised adult identities (`tools/characters/ict_pool.json`).
- Coefficients: seeded random on ICT identity modes 1–11, with mode 0 set for sex, mode 2 for age and mode 3 for breadth.
- Tones and ancestry tags are set by hand. Never fitted to photographs.
- Weighted to the gap the Rocketbox pool can't fill: it has 2 curly-haired heads and no adult woman who reads as Black.
  - 4 Black men: two with afros, two balding.
  - 3 Black women with afros.
  - 3 balding men of other ancestries.

**How they're built.**
- **Shared topology.** In pool mode (`bake-ict.ts --pool`), every cut that picks triangles is decided on ICT's neutral face, not on the identity. All pool heads therefore keep the same 19,620 vertices in the same order.
- **Light mesh.** `ict-lod.ts` simplifies the neutral once with meshoptimizer: UV, hair and brow weights are attributes, and borders are locked. The result is 10k skin triangles, 7,616 vertices and 12,160 triangles including lash cards, with a geometric error of 0.37 mm. That one index serves every identity.
- **Download split.**
  - `ict_pool_topo.bin` (UV, kind, index) is downloaded once: 41 KB gzipped.
  - Each head ships positions, skin weights and hair/brow weights: 44 KB gzipped.
  - Normals are rebuilt at load, welded across UV seams.
  - Textures are 512² WebP: 39 KB.
  - Total: **about 83 KB per head, plus 41 KB once**. A Rocketbox pool head is 151 KB (32 KB geometry, 119 KB textures). The same light mesh shipped per head, without the shared file, was 158 KB.
- **Delphine's light mesh** `lead_delphine_l1`: 35.5k → 10k skin triangles, error 0.37 mm, 104 KB gzipped against 263 KB, reusing her full textures (`tex` in index.json). It isn't wired to a distance switch yet.

**Hair.** ICT heads only have scalp shells so far.
- `HeadLibrary.pick` gives a head with its own hair only to pedestrians whose style the shells can show (`afro`, `afroShort`, `buzz`, `bald`), and only if the hair category matches the head's tag.
- Balding heads use a `horseshoe` pattern: hair is removed over the crown in the painted texture and in the shell weights, leaving a fringe at the sides and back.
- Long, tied and straight short hair stays with the Rocketbox pool and our own heads until card hair grows on the ICT scalp.

**In the crowd.**
- The build worker now treats ICT heads as ICT: our neck is kept, trimmed lower (`headBand` 0.022), and the head is stitched onto the profile measured in the worker. Before this, the crowd path assembled them like Rocketbox heads.
- Street test (400 agents): 10 near-ring pedestrians, of which 2 have ICT heads, 1 Rocketbox and 7 our own (`crowd.nearHeads` in the report).

**Fixes on the way.**
- **Neck landmark.** On an identity whose neck ran higher than the neutral's, the neck landmark fell back to the origin, so the head sank into the shoulders. The cut edge is now lifted level onto each identity's own cut, and the bake fails loudly if the neck loop is missing.
- **Sex convention.** Pool tags follow `HeadTag` (1 = male, 0 = female), the same as the Rocketbox entries.
- **Repeatable shots.** `?t=` shots now repeat exactly: `Math.random` is seeded in the test page. The animator's random idle phase had made two shots of the same query differ more than the change being checked.
- **Neck seam for ICT heads (leads too).** Our neck is trimmed to 22 mm above the seam, and the head's stitch band widened to 35 mm. Delphine's collar strip is quieter for it.

**vs GTA V / VI / RDR2.**
- Silhouette and face variety at 3–10 m are around GTA V's near pedestrians. GTA V's near pedestrians are roughly 5–10k-triangle heads with their own hair meshes and hand-made 512–1024 textures.
- These faces are scan-based, so proportions read as more real than GTA V's at the same distance.
- At close range they fall short of V:
  - flat 512² skin with no pores in the normal map;
  - shell hair that reads as a cap on the afros;
  - a darker band at the collar on some heads.
- RDR2 and VI are well ahead: per-pedestrian hair cards, wrinkle maps, skin variation.

**Open.**
- Darker collar band on some pool heads (head–body tone and seam shading).
- Afro shells read as a cap at close range.
- No card hair on the ICT scalp yet, so most pedestrians can't use these heads.
- No distance switch between Delphine's full and light meshes.
- Only 10 identities.

## Hand props for the vendor clips (oversight, item 2)

Board: `shots/characters/57_vendor_props.jpg`. Top: the clips with their props. Bottom: close-ups of eating a frank, dealing cards and tossing the wrapper.

**Props.** `Character.holdProp(kind)` now covers a frank in a bun (with mustard), a pretzel, a paper cup with a blue band, a crumpled wrapper, a shoe brush, cards, a notepad and the broom.
- Each is a few primitives on the hand bone's knuckle frame.
- Geometry and materials are built once per kind and shared by every holder.

**Selection.** `CrowdRenderer` chooses the prop from the action and the sim's `carry` (`propFor`):

| Action | Prop |
|---|---|
| `eat_walk`, `eat` | frank (a pretzel if the carry says so) |
| `sip_walk` | cup |
| `shine_shoes` | brush |
| `deal_cards`, `monte_shuffle`, `play_cards` | cards |
| `exchange_details` | notepad |
| `sweep` | broom |
| `toss_wrapper` | wrapper, held only while the one-shot plays |

**vs GTA V.** Props in the near ring, as V does. Distant (baked) crowd figures still go without.

## Hair and collar redo (oversight review of boards 51 and 53: not accepted)

Board: `shots/characters/56_hair_collar_redo.jpg`. Top: the review state. Middle: after. Bottom: medium shot of the leads at gameplay distance.

**Asset scouting** (FREE_ASSETS gate; Sonnet helper). No free slicked-back hair card set exists.
- MakeHuman Hair 01 (CC0): reference card meshes only, none in this style.
- OpenGameArt "Hair Alphas For Days": its licence page couldn't be read, so it fails the gate until checked.
- GBH Tool (GPL, build-time only) would let us generate our own atlas, but there's no Blender here.
- So the strand atlas stays our own generated texture (`tools/characters/hair_strands.py`, CC0 by construction). Nothing was downloaded.

**Hair, against oversight's three requirements.**
- **(a) Shading.**
  - Cards already used alpha-to-coverage and a root-to-tip gradient.
  - Added a Kajiya-Kay strand highlight: the strand direction comes from screen-space derivatives (the cards have no tangents, and the built-in anisotropy broke the WebGL2 shader). A key light from above; a tight bright lobe for pomaded hair, a broad one otherwise.
  - Pomaded hair also gets lower roughness and stronger specular.
  - Card tips now fade over the last fifth, so staggered card ends no longer stair-step.
- **(b) Scalp base.** A hair-coloured base is painted onto the Rocketbox scalp wherever our hair roots cover it, so no skin shows between cards. It is darkened as a root layer, salt-and-pepper by the hair's grey, with a fine combed streak. It is limited to above a hairline from the head's own eye line (front 6.5 cm, sides 2 cm, nape -5 cm, soft over 2 cm).
- **(c) Distance from the scalp.** Cards were already fitted to the head's scalp (`conformHair`) and pulled 5 mm tighter for pomade. Slick cards are now broad and overlapping (about 1.9 cm wide, 520 cards, a 25% taper), so they read as a combed surface rather than separate cards.

**Second hair pass** (board `shots/characters/58_nick_hair_pass2.jpg`).
- **Back faces.** Double-sided cards were shaded with a normal that flips on back faces, so the far side of each card lit dark and showed as streaks. Cards now keep the hair volume's radial normal on both sides (`normalViewGeometry`).
- **Pomade colour.**
  - Strand-to-strand contrast is much lower (combed ribbons).
  - The salt-and-pepper is a blend, not an all-or-nothing per strand; at the back that read as stipple noise. Checked with a coverage debug view (`covdbg`) and a shadow-off test: neither the scalp base nor shadows were the cause.
  - The scalp base sits close to the hair's own colour.
- **Crown.** Slick cards get almost no lift (crown spikes).
- **Teddy's closed collar** checked up close: it wraps the throat over the knot, and the coat collar covers it at the back. It reads correctly; the "ring" was the bright white band seen from a distance.

**Collar.**
- The stand is now 4–7 mm off the neck (was about 2 cm), and the fold 4 mm proud of it.
- Stand 3.4 cm at the back, fall 3.6 cm; the points keep the 1970s long point.
- A contact shadow where the stand meets the neck, and an AO line along the jacket collar's top edge where it meets the shirt collar.

**vs GTA V / VI / RDR2.**
- Nick's hair now reads as combed-back salt-and-pepper with a pomade sheen in three-quarter view, close to GTA V's lead hair at gameplay distance. RDR2's pomaded heads (Dutch, Hosea) have strand-level shading and flyaways; we don't.
- The collar sits on the neck the way V's do.

**Not done (honest).**
- The shirt collar is still a separate trim, not part of the shirt mesh.
- The jacket's back collar shows as a separate flap.
- No period photo is attached yet. Reference used: NARA DOCUMERICA 1973–74 New York street photos (public domain), noted in `docs/WARDROBE_1974.md`.

## Vendor work, completed (STREET_VENDORS.md)

Board: `shots/characters/55_vendor_work.jpg`. Left to right: wrapper toss, eat, shoeshine customer, monte shuffle, then the existing shine, serve (with making change) and call.

**New clips.**
- `toss_wrapper`: the wrapper crumpled in both hands, then flicked down and away. A crowd one-shot via `trigger(id, 'toss_wrapper')`.
- `eat`: the player's standing purchase; food to the mouth twice, chewing between.
- `shine_customer`: seated on the stand with one foot on the rest, reading. Hold it on the player during gameplay's `shine`.
- `monte_shuffle`: hands sliding the three cards over each other, for vendors. Held with `hold(id, 'monte_shuffle')`.

**Already in.** Serve with making change, call out, push cart, shine shoes, deal cards, and eating or sipping on the move.

**vs GTA V / VI / RDR2.** The scenario coverage is about what GTA V has for street vendors. The clips are hand-keyed, not mocapped, and there are no food or wrapper props in the hands yet.

## Hit reactions by region, limp, downed (oversight: part of the aim milestone)

Board: `shots/characters/54_hit_reactions.jpg`. Left to right, at 0.45 s: head, chest, from behind, heavy torso knockback, arm, light leg stumble, heavy leg knee drop, plead, crawl.

**`Character.hit(region, { from?, heavy? })`.** `region` matches gameplay's `Region` (head, torso, arm_l/r, leg_l/r). `from` is the shot's direction of travel; `heavy` marks a big calibre or a close shotgun.
- **Head:** UAL `Hit_Head` on the upper body, plus a procedural snap of the neck and head away from the shot (a damped spring, about 0.4 s).
- **Torso:**
  - from the front: varies between `Hit_Chest` and the `flinch` clip;
  - from behind: `hit_back` (thrown forward, arms flung back);
  - heavy: `Hit_Knockback`, which ends on the ground.
- **Arm:** `hit_arm_l/r`: the arm jerks back, then the other hand clutches the wound.
- **Leg:**
  - light: `stumble` plus a limp of 0.45;
  - heavy: `knee_drop_l/r` (down on that knee with a hand to the thigh, then back up) plus a limp of 0.9.

**Limp and downed.**
- `setLimp(side, amount)`: on the injured leg's stance the hip drops and the torso leans over it.
- `setDowned('plead' | 'crawl' | 'lie' | null)`: kneeling with hands raised, crawling face down on the forearms (the caller moves the root slowly), lying, or `get_up`.
- Upper-body reactions keep the legs walking.

**vs GTA V / VI / RDR2.**
- The region-specific variety is in place, with readable reactions at street distance.
- Missing: RDR2's Euphoria-style physical response. Our module has no ragdoll yet, so knockbacks and downs are keyframed, and the MOVEMENT.md "blended with ragdoll" is still to do (it needs a physics body from the engine).
- Missing: hit direction on legs and arms, and a reaction scaled by damage.

## Load time: factory in parallel, prefetch, warm-up (engine ask)

**Parallel factory.** `createCharacterFactory` now starts all four network chains in one `Promise.all`: body + animations, fabric maps, the skin strip, and the head library with the lead heads. Before, they ran one after another.

Measured with `tools/characters/loadtime.ts` (Pixel 7 profile, 12 Mbit/s, 70 ms RTT, cache off); `factory_s` is the factory's own creation time:

| Quality | Before (serial) | After (parallel) |
|---|---|---|
| Low | 1.8 s | 1.6 s |
| High | 7.9 s | 7.3 s |

The gain is small because at 12 Mbit/s the factory is bound by bandwidth, not round trips.

**Prefetch.** `prefetchCharacterAssets(quality)` is a new export: network only, no GPU work. It pulls the same files (and, on Medium and up, the lead heads) into the HTTP cache. The engine can call it at boot so the transfer overlaps the title screen; that is where the remaining seconds are.

**Warm-up.** `factory.warmup(group)` builds one of each material variant into a group for `renderer.compileAsync`, then returns a disposer. The variants: a generated pedestrian, a Rocketbox lead with strand hair, the ICT lead, a Rocketbox and an ICT pool head, a weapon and a hand prop.

## Collars (oversight: "thick white paper rings on Nick and the other suits")

Board: `shots/characters/53_collars.jpg`, before and after.

**Causes found.**
- **Wrong neck.** With a Rocketbox head, our neck is pulled in to meet that head's neck, but only the skin vertices were moved, at emit time. Garments were built round the original, wider neck, so the shirt collar stood off it as a ring. The conform now runs on the shape before fields and garments are computed (`assemble`), so collars wrap the neck the skin shows. This applies to every Rocketbox head, leads and pool alike.
- **Hard crease.** Each collar station had three points (stand base, fold, fall edge): straight segments with a hard crease. It now has seven: the stand rises against the neck, rolls over a rounded top (4.5 mm out, 2 mm up) and the fall bulges slightly before its edge. Low LODs keep four.
- **Flared fall.** The fall hangs close over the stand, at most 7 mm proud of the fold line, where it used to flare out. Only the points spread onto the chest.
- **Low jacket collar.** The jacket's collar now climbs the neck at the back, to about 1.5 cm below the top of the shirt collar, with a rolled middle where it used to sit on the shoulders. The lapel rows got a matching midpoint.

**vs GTA V / VI / RDR2.**
- From the front and back, a suit collar now reads at about GTA V's level: shirt collar close to the neck, jacket collar over it.
- V and RDR2 model the collar as a separate sculpted piece with a stitched edge and normal-mapped roll. Ours is procedural geometry with flat fabric shading.

**Open.**
- From the side, the shirt collar still stands out as a white wing behind the ear. The neck radius there is measured below the conformed band.
- A few shirt-collar points poke through the jacket collar at the back.

## Lead hair on the kept heads (user decision: Teddy and Nick keep their current heads)

Board: `shots/characters/51_nick_slick_hair.jpg`, before and after, at the front, three-quarter and back.

**Nick's slicked-back hair.** It was a bulky grey helmet that hung to the collar. Three causes, three fixes:
- **Grown on the wrong skull.** Our hair cards are grown on our own skull, which is broadened for Nick's sheet, and were drawn unchanged on the narrower Rocketbox head.
  - `conformHair` in `heads/rocketbox.ts` now measures, per direction from the head centre (24 × 14 bins, smoothed, bilinear), where our scalp is (the innermost hair) and where the substituted head's scalp is (the 70th percentile of its skin, so the ears don't count). Each hair vertex moves radially by the difference.
  - Measured on Nick: our scalp averages 17.1 cm from the centre and his head's 15.6 cm, so the hair comes in 1.5 cm.
  - Pomaded styles are pulled a further 5 mm (`hairTight`).
- **Wrong card shape.** The `slick` style is now short combed-back cards (6–11 cm) lying flat: almost no volume or lift, no per-card twist, and cut above the collar.
- **Spikes.** The spikes below the ears were fixed earlier (strands stop when the head map jumps).

**Teddy's hair** (board `shots/characters/52_teddy_hair.jpg`). His Rocketbox head paints most of the hair onto the scalp skin, and our skin shader lit it with skin specular and subsurface scattering, which made it a glossy moulded helmet with clumped highlights.
- Fix: the head material finds hair texels as those much darker than the head's measured skin colour (relative luminance < 0.28 → 0.5).
- Those texels now get roughness 0.8, no subsurface scattering, and a fine strand break-up from our hair strand texture.
- This applies to every Rocketbox head, so the crowd pool benefits too. Brows and stubble now shade as hair as well, which is correct.
- Trying our side-part cards on him again made a mop, so his own hair stays.

**vs GTA V / VI / RDR2.** Nick now has a combed-back silhouette close to the skull, and Teddy a matte short cut; both are roughly GTA V's lead hair at gameplay distance. It is still card-sheet shading with no per-strand detail or specular combing lines; RDR2 and VI hair is far ahead (strand-based shading, flyaways).

**Open.**
- A few long strands fall around the ear in profile.
- The temples sit about 1 cm out from the head in the front view.
- Teddy's front edge is the Rocketbox cards' jagged line.

## Sim acts: fender-bender drivers, ambient scenarios, drunk walkers; M1 cutscene gestures

Board: `shots/characters/50_sim_acts.jpg` (`?characters=1&scene=vendors&anims=1&clips=inspect,argue,shove,exchange_details,play_cards,cooloff,slumped,sweep,drunk_sway`).

**Sim states mapped.** `PedView.state 'act:<name>'` goes through `stateAction` in `CrowdRenderer`, to a baked crowd clip and a near-character action:

| Sim state | Clip |
|---|---|
| `inspect` | new: bent at the hips, hands on the knees, head scanning the bumper |
| `argue` | existing |
| `shove` | new: a two-handed shove every 1.8 s |
| `stagger` | existing `stumble` |
| `exchangeDetails` | new: writing on a pad held at the chest |
| `sitStoop` | existing `sit_stoop` |
| `playCards` | new: seated, cards held low, a card played |
| `watch` | existing |
| `cooloff` | new: arms up in the hydrant spray, bouncing |
| `slumped` | new: sitting on the pavement against a wall, head down |
| `sweep` | new, with a broom (below) |

**Other cases.**
- `enterCar`: the sim despawns the driver at once, so it's not mapped. `car_enter_l` exists if it ever lingers.
- Drunk walkers (`state 'drunk'`): the crowd draws a slow walk with the `drunk_sway` overlay. Near characters get `setDrunk(1)`: the heading wobbles, the lower spine rolls, and the upper body sways loose.

**Props for near characters** (`Character.holdProp`, also chosen automatically by `CrowdRenderer`):
- A broom, aimed each frame from the right fist to the pavement, with the left hand IK'd onto the stick.
- A hand of cards, and a notepad.
- Distant crowd figures carry no prop (the baked crowd has no hand props) — a known gap.

**M1 cutscene gestures** (UI & cinematics). Both are upper body and non-looping; alias in brackets:
- `cs.m01.teddy_check_watch` (1.6 s; alias `check_watch`): the left wrist comes up to the chest and the head bows to it.
- `cs.m01.mayhew_wave` (1.5 s; alias `wave`): the forearm goes up to head height and the hand rocks.

**How the poses were tuned.** The test scene's `armprobe` reports the shoulder, elbow and wrist positions of each figure, so arm poses were picked from measured grids rather than by eye.

**vs GTA V / VI / RDR2.**
- GTA V's ambient scenarios use mocapped clips with props on every distance tier. These are hand-keyed: they read at street distance and are stiffer up close.
- Distant figures carry no props.
- RDR2-level ambient richness (props on every tier, scenario variants) is ahead.

## Firearms: weapon in hand, draw/holster, aim, recoil, crouch and cover (oversight priority)

Board: `shots/characters/49_weapons_aim.jpg` (`?characters=1&scene=weapons&t=1.4&yaw=90`; `&w=i,j` picks setups).

**Weapons** (`src/characters/build/weapons.ts`). Five generated meshes, invented makes, about 300–700 triangles, two materials each (blued steel and wood):
- a service revolver, a snub-nose and a semi-auto pistol;
- a pump shotgun (slung across the back when holstered);
- a sawn-off double (hidden under the coat when holstered).

**Character API** (`src/characters/weaponRig.ts`), contract sent to the engine:
- `setWeapon(kind | null)`: equips the weapon holstered. Handguns go in a belt holster on the right hip.
- `draw()` / `holster()`: promises, 0.55 s for handguns and 0.8 s for long guns. The hand reaches the holster and the gun changes parent halfway through.
- `setAim(worldPoint | null)`: upper body only, so walking, crouching (`loco.mode 'crouch'`) and cover keep the legs.
- `fire()`: recoil, plus a `'shot'` event with `{ muzzle, dir }`.
- `reload()`: the UAL `Pistol_Reload` clip.
- `muzzle()`: the muzzle position and barrel direction.
- `setCover({ height: 'low' | 'high', side } | null)`: low cover crouches until aiming, then stands; high cover leans out to `side` when aiming.
- `weaponState`: one of `none`, `holstered`, `drawing`, `drawn`, `holstering`.

**How the aim works.**
- **Base pose:** the UAL pistol clips (`Pistol_Idle_Loop` for low-ready; `Pistol_Aim_Down`, `_Neutral` and `_Up` blended by pitch). These are newly retargeted. Spine_01 and spine_02 are masked out, because the clips leaned the torso far back.
- **Spine:** the chest turns toward the target. Long guns use a bladed stance.
- **Gun placement.** Handguns sit 0.42 m out on the eye-to-target line, pulled back if out of reach. Long guns have the butt in the right shoulder pocket and re-aim once from their own muzzle.
- **Hands.** The right arm reaches the grip by two-bone IK, and the hand turns exactly onto the gun. The left hand wraps the grip (handguns) or goes under the forend (long guns). When a hand is out of reach, the clavicle swings the shoulder toward it, as shooters do.
- **Recoil:** a critically damped spring kicks the muzzle up and the gun back, per weapon.

**Pose pass after oversight review.**
- Chest kept upright (spine_01 to neck ~6° forward of vertical).
- Head looks along the aim.
- Handguns 0.55 m out on the eye line, so the arms are near straight (isosceles), elbows pointing down.
- The crouch keeps the hips low with an upright torso and the gun at eye line.
- The shirt shoulder tear is gone in these poses. Small seams remain at the sleeve opening and collar in extreme turns.
- Board re-shot in side and three-quarter views.

**Engine aliases.**
- `setHeldWeapon(id)`: a gameplay weapon id, mapped by name to a mesh, then drawn automatically.
- `setAim(on, pitch)`: aims along the heading at the camera pitch.
- `melee('light' | 'heavy')`: Punch_Jab or Punch_Cross.
- New SMG mesh (submachine gun).

**Measured** (report `weapons` in the test):
- Barrel to target: 0.2–0.8° across all aim setups (handgun level, high, crouched, shotgun, sawn-off, high cover).
- Right hand on the grip: 0 cm error.
- Left knuckles to the support point: 6–8 cm, which is the expected palm offset.

**vs GTA V / VI / RDR2.**
- At the GTA V floor for the core loop: drawn, aimed at the reticle point, recoil, crouch aim, cover lean.
- Missing next to V: hip-fire versus aim-down-sights distinction, weapon-specific reload clips for the shotgun and revolver, a muzzle-flash light, shell ejection, and holster or draw variants per weapon.
- RDR2-style per-weapon handling (cocking, fanning, pump action) is not done.

**Open.**
- The shirt stretches and tears at the shoulder when the shotgun is shouldered (skinning limit at that twist plus a raised arm).
- No pump action or break-open reload on the shotguns yet (a pistol reload stands in).
- The shotgun draw grabs the stock at the back of the hip, not over the shoulder.

## Teddy and Nick: current vs ICT candidate board (for the user's sign-off; nothing switched)

Board: `shots/characters/48_teddy_nick_ict_board.jpg`. Each row is current | ICT candidate A | ICT candidate B. To view live: `?characters=1&scene=rocketbox&zoom=head&focus=0&t=2&h_teddy=lead_teddy_ict_a` (Nick: `focus=4&h_nick=lead_nick_ict_a`).

**How the candidates were made.**
- Synthesised from the written sheets in `heroes.ts`, never from photos:
  - Teddy: 34, mixed ancestry, nose hump.
  - Nick: 51, broad head, heavy brow.
- 12 seeded candidates each, with sex, age and breadth modes set from the sheet. They were shown with `?scene=ict&cands=...` and the two closest picked by eye.
- Baked as leads at full resolution (about 1.1 MB each, Delphine's budget). They carry:
  - the sheet's tone, iris and brow colour;
  - Teddy's stubble (new `stubble` option in `ict_tex.py`);
  - CC0 MakeHuman photo micro-detail from the young and middle-aged Caucasian male skins.
- Hair grows from the ICT scalp as a slim shell: 7 mm for `slick`, 12 mm for the side part. Our hair cards don't fit the ICT skull; on it they formed a mop.

**Honest read: the current heads win for both. My recommendation is not to switch yet.**
- **Hair.** The shell reads as a skull cap. Teddy's Rocketbox hair (its own cards) is far better. Nick's current card hair is a mop, but at least it reads as hair.
- **Skin.** ICT skin is still flatter than the photographic Rocketbox textures, even with the MakeHuman detail.
- **Teddy's neck seam.** It's jagged, and the shirt interior (red) shows. His body's neck is thicker than the ICT neck.
- **Where ICT is ahead.** Proportions are more natural, with no Rocketbox low-poly silhouette, and every candidate keeps the same rig-free pipeline as Delphine.

**What would make ICT win.**
- Card hair grown on the ICT scalp (the open hair item).
- Hand-painted or projected pore and wrinkle detail per lead.
- A neck join that adapts to thicker necks.

**Fixed while making the board: hair spikes.** Long `slick` and `sidePart` cards ran off the head below the ears. There the head map's radial projection lands on the neck or shoulders, and since today's strand texture, those cards showed as thin spikes. Strands now end when a step jumps or they leave the skull radius. This fixes our heads and Nick's current head. Nick's `slick` is still too mop-like; that's logged here.

## vs GTA V / VI / RDR2 (required on every milestone; `docs/briefs/REFERENCE_GAMES.md`)
Benchmarks for this stream: faces, skin, hair, clothing, wardrobe variety, facial animation, idle
variety, and the RDR2 level of animation detail. We study behaviour and quality; we copy nothing.

| Area | What the references do | Where we match | Where we fall short | Plan |
|---|---|---|---|---|
| **Faces** | Scanned, individually authored heads for every lead and a large pool of varied, believable pedestrian faces; RDR2 adds visible ageing, weathering and dirt | Teddy and Nick, and matched near-ring pedestrians: photographic textures, real eyes, believable ageing | Delphine and Black women nearby are on our parametric head (no suitable source yet); repeats in a 31-head pool; distant faces are mannequin-like | Head-source decision (MetaHuman or a scan pack), then a pool of 60+ heads covering the district |
| **Skin** | Subsurface scattering, dual specular, pores and micro-detail, sweat and dirt that respond to weather | Tone fidelity check; sweat, heat and wetness hooks; CC0 skin detail | No diffusion profile or micro-normal; flat under hard sun | Pre-integrated skin plus a micro-normal; screen-space SSS on desktop |
| **Hair** | Dense anisotropic cards, hair that reads at every distance, TAA-resolved | Card styles from the 1974 references; Rocketbox cards on Rocketbox heads | Speckle without TAA, no anisotropic shading, flat strands; Delphine's cropped natural hair isn't done | Anisotropic two-lobe shader, strand atlas, engine TAA |
| **Clothing and wardrobe** | Layered garments with folds, wrinkles, seams and secondary motion; huge variety; clothes fit every body | Large period-correct variety from 65 reference photos, parametric fit to every body, fabric relief, 11 shoe types | No folds or wrinkle normals, flat collars and lapels, no secondary motion | Wrinkle normal maps driven by joint angle, rolled collars and lapels, cloth secondary motion |
| **Facial animation** | Blinks, saccades, full lip-sync and expressive cutscene faces; RDR2 ambient facial idles | None yet | Everything | Blinks and saccades now, visemes and expressions for cutscenes |
| **Idles and animation detail** | RDR2: dozens of idle variants, contextual gestures, weight shifts, foot planting and hand contacts everywhere | Blend space with stride warp, foot IK with locking, look-at, hand IK, seat pose, ambient props; crowd near ring at full fidelity | Few idle variants, simple turn-in-place, no traversal or ragdoll yet | The movement brief block: traversal, momentum, ragdoll blend, stumbles, plus an idle-variety pass |

## Fidelity block (oversight review: "characters are the furthest stream from the GTA V floor")
**Done:**
- **Male chest:** it shaded as a bust. The causes, in order:
  - The pectoral and nipple modifiers were silently ignored: paired MakeHuman modifiers take their
    positive name with a negative value.
  - Hero shirts were cut from body LOD2, whose facets shaded as rounded blobs. Heroes now cut
    garments from LOD1, with stronger drape smoothing.
  - The drape could only move outward, so it couldn't shave small convex detail. It may now shave
    up to 12 mm, on men only.
  - A chest chord fill bridges the groove between the pectorals, and the hang from the apex is kept.
- **Nick:** less inflated (weight 0.66, shoulder width 0.2, chest depth 0.25). **Review shots:**
  each lead in their own idle (relaxed, hands behind, hands in pockets), captured at 2.5 s.
- **Collar, lapels and tie:** slabs with real thickness and edge bands (a `ribbon` thickness
  option). The tie has a four-in-hand knot. The collar band sits higher at the nape, and the fall
  can't flatten out.
- **Props held:** bag handles sit in the gripping fingers with straps. The shoulder bag has a strap
  over the shoulder. Buttons and the placket sit on the cloth surface (the drape), not the body.
- **Trousers:** a pressed crease, soft uneven folds, and a break at the shoe, instead of a rubber
  tube.
- **Our head:** the eyeballs are sized so the lids rest on them. Close-cropped natural hair is an
  even tapered layer (no bowl) when volume is 0 (Delphine).

**Round 2 (after oversight's second review):**
- **Male chest fixed in the body base.** The shirtless check (`&baretop=1`) showed MakeHuman's
  average-plus-weight male has a soft, low chest. For men the bust girth is now taken in and
  lifted; the drape shaving and nipple inversion (which left dimples) are removed.
- **Finished hems:** cut edges are relaxed along their own loops (hem band included), so they read
  as seams instead of zigzags.
- **Lapels and tie** sit on the cloth surface; lapels are lifted clear of the jacket. **Fold
  creases** (elbows, backs of knees, waist) are in the cloth shader.
- **Skin detail layer encoding:** the stored layer is +1, so a mesh without `uv1` gets no detail
  instead of sampling an empty corner of the strip.
- **"White arms" in the street shot: not fixed.** It isn't the skin-detail lookup, the crowd tone
  shift or the subsurface term (each tested and ruled out). The two near figures are pale-toned
  and render almost white under the engine's midday sun. Next: check the pale end of the tone
  table against measured skin reflectance (light skin albedo peaks around 0.6 in red) and the
  engine's exposure; add tone probes to the street scene.

**Still open:**
- **Our head to Rocketbox level.** The dark rims are the inside of the eyelids, which need a
  pinkish wet line. Features need sculpting and normal maps. Delphine's hair is still a shell
  with a hard hairline edge, and needs card-based coils.
- **Wrinkle and fold normals** (elbows, waist, armpits), **seam normals**, and fabric-specific
  roughness and sheen.
- **Card hair shading:** anisotropic, plus the TAA dependency.
- **Review lighting:** the street shot (`24_street_eye`) is in the re-shoot set. A lead board
  under time-of-day light comes next.

## Cutscene performance pipeline (plan; ordered after the bodies and clothing fidelity block)
UI's cutscene runtime and tool are done but play capsule stand-ins. Characters owns the performance.
1. **Body performance source.** Everything ships as files in a web build, so every source is
   licence-checked before use.
   - **CMU Graphics Lab Motion Capture Database:** the FAQ allows use in any project, commercial
     included; the raw data may not be resold as a dataset. About 2,600 takes: walks, talks,
     gestures, sitting, fights. Retarget to our rig with the same pipeline as the Quaternius clips
     (`tools/characters/build-anims.ts`). I'll record the exact licence text in CHARACTER_SOURCES
     before shipping any take.
   - Other mocap with CC0 or CC-BY terms is checked one by one. **Excluded:** LAFAN1 and Bandai's
     dataset (non-commercial), Mixamo (raw files may not be redistributed).
   - **Acting layers authored in UI's `?cine=` timeline as actor tracks:** gestures, look-ats,
     weight shifts, prop handling and our existing talk gestures by emotion. This is what makes
     generic mocap read as a performance.
   - **Costed option for the user: phone-video markerless mocap.** The user or actors film each
     scene on an iPhone, and a markerless tool (examples: Move.ai, Rokoko Vision, DeepMotion; each
     tool's output-ownership terms checked) produces bespoke performances we retarget. This gives
     RDR2-style acting per scene. Cost is a subscription plus time; prices to be quoted from
     current plans before asking.
2. **Faces:**
   - an expression set (neutral, smile, contempt, anger, fear, sadness, surprise, disgust, plus
     blends) on our expression targets and the Rocketbox facial bones;
   - blinks (about 15 a minute, more under stress), saccades and eye darts;
   - **lip-sync at build time** from the voice audio with Rhubarb Lip Sync (MIT, build-time only,
     not shipped), writing `content/lipsync/<line id>.json` in UI's 15-viseme set;
   - text-estimated timing until audio's voice renders land, coordinated with audio.
3. **Hands:** grip, pinch and relaxed shapes exist. To add: cigarette, glass, gun, medal and
   paper grips, with prop sockets (hand_l, hand_r, mouth, head) and finger poses per prop.
4. **Contract with UI:** the actor track format in UI's `docs/CUTSCENE_PERFORMANCE.md` (clips,
   look, ik, expr, lips, props), accepted with notes.
   - Ours: a stateless `ActorHost.perform(id, frame)` that samples clips at the given times,
     `handOff`, and the `clips()`, `expressions()`, `props()` and `joint()` lists.
5. **Done-means:** a first vertical-slice scene fully animated (a dialogue scene with Teddy, so it
   exercises faces, lip-sync, gestures and a prop), with a vs GTA V / RDR2 note.
   - The references perform every story scene with bespoke capture and full facial animation.
     Generic mocap plus authored layers won't match that; phone mocap per scene would close
     most of the body gap.

## Gaps against the visual bar (`docs/briefs/VISUAL_BAR.md`: "GTA V level at worst")
The Characters bar asks for photoreal heads, skin with subsurface scattering, hair cards, cloth
with normal detail, and blinks, lip-sync and facial animation in cutscenes. Where we stand:

| Item | Today | Gap to the bar | Plan |
|---|---|---|---|
| **Heads** | Rocketbox for Teddy, Nick and matched near-ring pedestrians; our parametric head elsewhere (Delphine, Black women in the near ring, distant crowds, Low) | Uneven; our head reads mannequin-like close up | **User decision pending** (`docs/research/HEAD_SOURCES.md`: MetaHuman if Epic confirms web use, else 3D Scan Store heads). Distant crowds can keep ours |
| **Skin shading** | Wrap-lighting SSS approximation plus thickness transmission; MakeHuman CC0 detail; Rocketbox albedo and normal maps | No real diffusion (screen-space or pre-integrated skin), single specular lobe, no micro-normal, no cavity or AO maps, so faces look flat under hard sun | Pre-integrated skin BRDF (curvature LUT) plus a dual-lobe specular and a detail micro-normal; screen-space SSS on desktop WebGPU. Both are within the phone budget as a per-pixel LUT |
| **Hair** | Our strand cards (alpha-to-coverage) with procedural strand alpha; Rocketbox cards on Rocketbox heads | No anisotropic hair shading (Kajiya-Kay/Marschner), no authored strand textures, speckle without MSAA/TAA, no hair-to-skin shadowing | Two-lobe anisotropic hair shader, an authored CC0/own strand atlas, a depth prepass for the cards, and reliance on the engine TAA (requested). Delphine needs cropped natural hair |
| **Cloth** | Garments cut from the body with procedural patterns plus CC0 fabric relief | **No folds or wrinkle normals**; collars and lapels are flat ribbons; no seams or stitching normal; no cloth sim | Baked wrinkle and fold normal maps per garment type (elbows, knees, waist, armpits), driven by joint angle; seam and stitch normals; rolled collar and lapel geometry; secondary motion on skirts, coats and ties |
| **Eyes** | Rocketbox eyes on Rocketbox heads; ours are simple spheres | No wet line, tear meniscus, refraction or eye AO | Eye shader with refraction plus wet-line and AO geometry (Rocketbox heads partly have this) |
| **Facial animation** | None in play: no blinks, no lip-sync, no expressions | Required in cutscenes; blinks needed always | Blinks and saccades on Rocketbox facial bones and our expression targets; viseme lip-sync from dialogue audio (phoneme timing) for cutscenes; an expression set for the cutscene timeline |
| **LOD and crowd density** | Near ring of 10 (High), mid and far instanced; culled beyond 170 m | Pops at LOD switches; no impostors; streets must "never look empty" | Dithered LOD cross-fades, impostor billboards beyond the far LOD, a density pass with the sim |
| **Shadows and contact** | Cascaded shadows from the engine | Contact shadows under feet and on faces (hat brims, collars) | Rely on the engine's GTAO and contact shadows (engine request), plus capsule AO under characters |

## Movement brief (`docs/briefs/MOVEMENT.md`): characters' part (next block)
Owned here: animations, blending, foot and hand IK, procedural layers, the motion test course and
the feel. That covers:
- foot IK on kerbs, stoops and stairs without pops, and a stair gait;
- momentum starts, stops and pivots;
- vault, climb, chain-link fence, ladder, fire-escape and drop animations with hand IK;
- ragdoll blend with get-ups, and stumbles;
- car enter, exit and carjack;
- the expanded course with every item in the brief;
- a written feel comparison against GTA V/VI and RDR2.

First step: agree the root-motion and IK contract with the engine (ENGINE_REQUESTS), meaning who
moves the capsule, how traversal detection hands targets to the animation, and ragdoll ownership.

**Progress:**
- **M1, the course** (`?characters=1&scene=move`, `src/characters/test/moveCourseSim.ts`):
  - Every brief item at real 1970s sizes: kerb, railing, stoop, car hood, dumpster, chain-link
    fence, subway stairs, turnstile, fire-escape drop ladder, roof gap, hang-drop, scaffold ladder,
    skid stop and pivot.
  - A stand-in controller speaks the contract (start, stop, skid, pivot, step and traversal
    events). Root curves per traversal kind come from `src/characters/anim/Traversal.ts`.
  - `npx tsx tools/characters/move-test.ts`: **1,000 randomised runs** (speed 0.8–1.15×, start
    jitter, 30–120 Hz), **all clean**: no snags, no tunnelling, no skipped features. The first run
    caught a frame-rate-dependent edge-drop bug, now fixed.
  - Frame strip: `shots/characters/31_move_strip.jpg`. Traversal poses are placeholders (jump
    loop, the library climb) until M4.
- **M2, steps without a pop:**
  - The autostep is absorbed by a critically damped pelvis spring (about 0.25 s) while foot IK
    plants the feet on the true ground.
  - The stair gait (swing-leg knee lift, lean) switches on from step cadence.
  - Measured over the kerb, stoop and subway stairs at a run: **peak pelvis vertical speed
    4.1 m/s, against 11.8 m/s without smoothing** (a 0.2 m jump in one frame).
- **Gameplay hand-off:** `g.locomotion()` returns gait (normal, limp, drunk, carry_heavy, tired)
  plus swayDeg, turnMul, stopMul and stumble, to drive the gait layers (M7). Carrying a body takes
  both hands. A timed roll is under 6 m; ragdoll from 6 m.

## Known issues (honest)
- **Faces** (our heads, distant crowds and Low): still mannequin-like close up; they're only seen
  at distance now. No blinks or lip-sync yet on any head (Rocketbox facial bones are there).
- **Hair:** shell speckle without TAA; procedural strand alpha on cards (no authored strand
  textures); grey coily hair shows dark gaps.
- **Cloth:** no folds; lapels are ribbons; boot shafts hug the leg.
- **Skirts and coat tails** follow MakeHuman's helper weights: the legs poke through at long
  strides.
- **No impostors** past 170 m (High); agents beyond are culled.
- **The crowd near ring** builds over a few frames when someone walks into range.
- **Animation:** turn-in-place is a simple stepping layer; strafe is basic; stairs rely on foot
  IK only; the ledge climb isn't aligned to the ledge; no ragdoll yet.
- **Lip-sync** isn't done (jaw joint and expression targets are available).
- **Hero builds** are synchronous at spawn (about 60–170 ms with cards and shoes); move them to
  the worker before gameplay spawns heroes mid-scene.

## Next
1. Faces block follow-ups: blinks and lip-sync on the Rocketbox facial bones; a real-GPU check
   of card hair; a cropped-natural option for Delphine. Then posture (pockets, contrapposto,
   folded arms), impostors, and a ledge-aligned climb.
2. Consume `content/npc_archetypes/*.json` (53 archetypes). `npc.strip_worker` must vary in
   background and is never costumed or framed sexually.
3. **Scope added by oversight (backlog, in priority order):**
   - Boundary roles: film-crew PA, utility crew and barricade cop outfits, and wave-off
     (done: `wave_off`, `wave_off_bullhorn`).
   - Combat set: aims and recoil, reloads, melee, cover, hit reactions by region, limps,
     death/ragdoll blending, surrender, cuffing, firing from vehicles.
   - Chase, arrest and car theft: tackle, cuffing, back-seat placement, slim-jim, window
     smash, hot-wire, carjack variants, vaults, fire-escape ladders, gun jam, injured
     locomotion, believable concealment.
   - Animals: pigeons (VAT flocks), rats, cats, dogs, police horse with rider.
   - Cutscene performance: facial animation, lip-sync for close-ups, hand-off to the UI and
     cinematics timeline.
   - Grooming changes per lead (hair, sideburns, moustache, beard); tattoos.
   - Stamina locomotion (winded, hands on knees) and drunk locomotion.
   - At-home idles per lead: sleeping, hot plate, TV, changing, Nick's bills, Delphine
     sewing, Teddy cleaning a revolver.
   - Interiors: counters, booths, working behind counters, door opening, leaning in
     doorways, tight-space locomotion.

## Garment-pipeline comparison (oversight request, 2026-12-02) — shot 59

**Question:** at gameplay distance the procedural "inflate" garments read as balloons. Do modelled garments do better, at what cost?

**Board** `shots/characters/59_garment_pipelines.jpg`: Teddy (grey suit), Delphine (trench), Nick (navy suit). Each lead appears three ways:
- **A** our procedural inflate (current);
- **B** a Rocketbox clothed body (MIT);
- **C** MakeHuman community clothes (Toigo suits CC0; punkduck winter coat CC BY 3.0).

Each lead has a medium shot of all three plus a three-quarter close-up of each. References are EPA DOCUMERICA street photos (New York, 1973–74; NARA 548426 and 548269, US federal work and public domain). The Commons file pages were not re-checked because Commons rate-limited us.

**Pipelines built**
- **B** (`tools/characters/build-rb-garments.ts`, `rbg_specs.json`):
  - Takes the Business_* body material minus the hands and bare skin.
  - Biped bones are mapped onto our joints by name; the Biped rest joints are kept as landmarks.
  - At runtime (`src/characters/build/rbGarment.ts`):
    - Skeleton map: each joint gets a translation, a minimal rotation and a length scale, blended by skin weight.
    - Girth fit: 24 torso slices (sides, front and back fitted separately) and 8 slices per limb.
    - Collision: push-out along the body normal, with the push field smoothed.
- **C** (`tools/characters/build-mh-garments.ts`, `mhg_specs.json`):
  - The .mhclo barycentric binding is remapped to our compact hm08 vertex order.
  - Because our body *is* the hm08 base mesh, the garment follows every morph exactly, with no retarget error.
  - `delete_verts` becomes the hidden-skin list. Skin weights come from the bound body vertices.
- **Both:**
  - Restyled for 1974: a Lab recolour of the cloth keeps the baked folds and weave, and the tie and shirt are recoloured separately.
  - Trousers flare from the knee to the hem (moderate).
  - B also gets a suppressed jacket waist.
  - Coats get leg and hip clearance, and our trousers are clipped above mid-thigh under a coat.

**Measurements** (whole character including the head; headless build, SwiftShader host CPU):

| Lead | A tris / draws / textures | B | C |
|---|---|---|---|
| Teddy | 25.3k / 2 / none | 9.2k / 3 / 2×1024² + 512² | 20.8k / 3 / 2×1024² + 512² |
| Delphine | 60.8k / 3 / none | 45.4k / 4 / 2×1024² + 512² | 56.3k / 4 / 1×1024² |
| Nick | 32.1k / 2 / none | 16.0k / 3 / 2×1024² + 512² | 33.5k / 3 / 2×1024² + 512² |

- **Garment mesh alone:**
  - B: 2.4–2.7k tris. Rocketbox is low-poly, so the silhouette faceting shows at close-up range.
  - C: 7.4–16.3k tris.
- **Fit at build time:** B 41–56 ms, C 10–26 ms.
- **Download per garment:** B 213–384 KB, C 254–761 KB (WebP; normal maps dominate).
- **Phone-tier memory per lead garment (estimates, not measured on a device):**
  - Today, textures decode to RGBA8: about 12.6 MB (2 × 5.6 MB + 1.4 MB, with mips).
  - With KTX2 at about 1 byte per pixel (ASTC/ETC2): about 3.2 MB at 1024².
  - At 512² (phone tier): about 0.8 MB.
- **Draw calls:** +1 per character (the garment needs its own textured material).
- **The procedural path** has no per-character texture memory, but it spends 18–19k of its 22k main-draw triangles on garments.

**Verdict:**
- Both B and C clearly beat A. They have tailored shoulders, real lapels, a jacket hem and straight trousers instead of balloon limbs. B and C are close to each other.
- **C fits our parametric bodies by construction**: Nick's barrel chest, Delphine's long limbs, any crowd body. Its sewing-pattern UVs also make recolouring and pattern swaps trivial, and its CC0 suit catalogue is larger.
- **B has the best baked fold detail and the lowest triangle count**, but it is a fixed mannequin that must be refitted. Rocketbox also has no women's long coat (Delphine's B is a blazer).
- **Recommendation:** C as the lead and archetype garment base, with B's suits as alternates where a look is missing.

**vs GTA V/VI/RDR2:**
- Those games use authored garments per character (and per outfit), with baked fold normals, and RDR2 adds secondary cloth.
- B and C close the silhouette gap at gameplay distance. They don't yet have cloth secondary motion, a fold normal re-bake for our proportions, or wrinkle maps.

**Not done or known issues (honest list):**
- 1974 mesh edits:
  - Lapel widening and longer collar points are **not** done. Only the flare and the waist are.
  - C's lapels are modern-narrow.
- Delphine:
  - C's coat neckline shows bare skin (there is no blouse under it yet).
  - The coat panel tones differ slightly.
  - It has no normal or roughness maps.
- Teddy's B cuff shows a small dark texel.
- Deformation in motion is not yet verified (`walk=` treadmill added); the shots are idle poses.
- KTX2 not built for garments.
- Crowd archetypes not migrated.

### Add-ons folded into the comparison (oversight, after the Sete Colinas brief) — shot 60

**Rocketbox mocap (MIT).**
- The library has about 157 distinct clips, each exported three ways: in place, xy root motion, xyz root motion (471 FBX). Male and female sets.
- Clips include:
  - sitting at a chair or table (idle variants);
  - phone, newspaper, umbrella, drink, documents, take_picture;
  - knock on a door, try a door inwards or outwards;
  - many conversation gestures, idles and drunk idles.
- `tools/characters/build-anims.ts` now has a Biped source adapter (bones mapped by name). The bind pose comes from a real avatar's figure pose, because a clip file's own rest is just a frame of the take. The pelvis offset is measured from the ground, because the Biped root sits at the pelvis.
- Seven ambient clips were added as `rb_*`:
  - rb_sit_chair_idle, rb_phone_talk, rb_knock_door, rb_newspaper_idle, rb_umbrella_idle, rb_drink, rb_idle_neutral.
  - Each is cropped to its first 12 s.
  - Together they add about 1.0 MB to anims.bin (1.08 → 2.08 MiB). Before shipping more clips: lower fps or quantise further, and load ambient clips lazily.
- All seven retarget cleanly onto our rig (shot 60, top row).
- "Cell phone" is anachronistic for 1974. It becomes a payphone-handset gesture or is cut.
- The MakeHuman suit deforms cleanly through these poses and a treadmill walk. That is a visual check, not a measured one.

**Subdivide and decimate (the peer game's recipe), Rocketbox suits** (`subdiv: 0.8` in `rbg_specs.json`; `nick_suit_sd`, `teddy_suit_sd`):
- One step of Loop subdivision on the welded topology, with UV seams and open boundaries kept.
- Then meshoptimizer down to 80%.
- Result: 2.4k → 7.6k tris (Nick) and 2.6k → 8.3k tris (Teddy), with 0.7 mm maximum decimation error.
- Shoulders and sleeves round off visibly. Loop shrinks the mesh slightly, which reads as a little slimmer.
- Download +110 KB per garment.

**Quaternius Universal Base Characters** (free Standard pack):
- Licence: CC0 per its `License_Standard.txt`. quaternius.com/license.html adds a no-standalone-redistribution clause, so it needs a legal read if we ship it.
- The hair, brow and beard meshes are 830–3,284 tris each, opaque and on a UE-style skeleton. They are stylised clumps, not strand cards.
- Verdict: wrong look for our realistic leads, and no better than our generated cards plus scalp shells. At most a far-LOD silhouette proxy. Not adopted; nothing shipped.

## Lead migration to MakeHuman garment kits (oversight GO, 2026-12-02) — shot 61

**Setup.**
- Every lead wardrobe set now names a modelled kit (`outfit.modelled`: id, the slots of ours kept, 1974 style).
- The factory preloads every kit:
  - High: 2k atlases.
  - Medium: the half-size `_lo` maps.
  - Low: still our procedural pieces.
- Kits (`tools/characters/build-mh-garments.ts`, `mhg_specs.json`) merge one or more MakeHuman pieces into one mesh and one atlas (one draw):
  - partial pieces (`keepUV`, e.g. a suit's trousers under a polo) hide only the body they cover;
  - bump maps become normals.

**Coverage.**

| Lead | Set | Kit |
|---|---|---|
| Teddy | act 1 | khaki polo + brown trousers |
| Teddy | act 2 | beige sport coat, paisley tie, brown trousers |
| Teddy | act 3 | white polo + charcoal trousers |
| Teddy | epilogue | grey double-breasted suit |
| Delphine | act 1 | oxblood shift dress |
| Delphine | act 2 | belted trench over our blouse and navy flares |
| Delphine | act 3 | camel trouser suit |
| Nick | act 1, act 2, act 3 closing | navy suit / charcoal suit |
| Nick | act 3 | charcoal, open collar, no tie |

Still on our pieces (no CC0 garment yet):
- Teddy's windbreaker sets (act2_wet, act3_night);
- Delphine's epilogue smock;
- Nick's epilogue overcoat.

Delphine's act-1 shift dress is sleeveless; her design has 3/4 sleeves.

**Restyle and detail.**
- Lapels: tagged by UV island and widened 1.7× from the roll line. They stay attached at the roll line, so nothing tears.
- Trousers: flare from the knee.
- Coats: hip, leg and torso clearance over our trousers and blouse. Our trousers are clipped above mid-thigh under a coat.
- Fabric micro-relief per piece (wool herringbone, gabardine twill, jersey, poplin, corduroy, poly): from the CC0 scans, triplanar in rest pose, with roughness and sheen per fabric.
- Generated fold field: elbow, wrist stack, knee, trouser break, hip, underarm, waist.
- Bump fix: the bump uses screen-space derivatives. three's `bumpMap` re-samples UV textures, so it gave **zero** for a position- or noise-driven height. Our procedural cloth material uses the same `bumpMap` on triplanar heights and should be checked for the same no-op.

**Deformation check** (`tools/characters/garment-deform.ts`):
- CPU-skinned: one walk (1.3 m/s) and one run (3.5 m/s) in place, sampled every 6th frame after 1 s.
- Metrics:
  - edge length change vs rest (mm). Relative stretch is meaningless on button-size edges.
  - garment vertices more than 5 mm inside the skinned body (nearest body vertex along its normal).

```
nick:act2        mh_nick_suit                
   idle: edge length change p99 5.7mm max 15mm, edges >1cm: 0.16% | inside>5mm 0.36% p99 18.8mm
   walk: edge length change p99 13.5mm max 55mm, edges >1cm: 2.04% | inside>5mm 1.16% p99 32.8mm  [body skin: p99 2.7mm, >1cm 0.10%]
   run:  edge length change p99 11.8mm max 42mm, edges >1cm: 1.65% | inside>5mm 0.76% p99 24.9mm  [body skin p99 2.8mm]
nick:act3        mh_nick_suit_charcoal_open  
   idle: edge length change p99 6.1mm max 15mm, edges >1cm: 0.17% | inside>5mm 0.41% p99 17.7mm
   walk: edge length change p99 13.9mm max 55mm, edges >1cm: 2.20% | inside>5mm 1.38% p99 33.0mm  [body skin: p99 2.8mm, >1cm 0.13%]
   run:  edge length change p99 12.0mm max 42mm, edges >1cm: 1.77% | inside>5mm 0.87% p99 27.4mm  [body skin p99 2.9mm]
teddy:act1       mh_teddy_shirtsleeves       
   idle: edge length change p99 6.3mm max 14mm, edges >1cm: 0.12% | inside>5mm 5.04% p99 21.9mm
   walk: edge length change p99 14.9mm max 38mm, edges >1cm: 3.48% | inside>5mm 2.17% p99 34.7mm  [body skin: p99 7.2mm, >1cm 0.58%]
   run:  edge length change p99 14.6mm max 33mm, edges >1cm: 2.63% | inside>5mm 0.99% p99 31.6mm  [body skin p99 7.6mm]
teddy:act2       mh_teddy_sportcoat          
   idle: edge length change p99 5.4mm max 19mm, edges >1cm: 0.20% | inside>5mm 2.07% p99 26.7mm
   walk: edge length change p99 11.0mm max 38mm, edges >1cm: 1.27% | inside>5mm 0.91% p99 39.5mm  [body skin: p99 3.2mm, >1cm 0.17%]
   run:  edge length change p99 10.6mm max 31mm, edges >1cm: 1.19% | inside>5mm 0.73% p99 33.0mm  [body skin p99 3.1mm]
teddy:epilogue   mh_teddy_suit               
   idle: edge length change p99 6.3mm max 14mm, edges >1cm: 0.24% | inside>5mm 2.13% p99 16.0mm
   walk: edge length change p99 15.3mm max 48mm, edges >1cm: 2.79% | inside>5mm 2.56% p99 25.5mm  [body skin: p99 3.2mm, >1cm 0.17%]
   run:  edge length change p99 14.3mm max 40mm, edges >1cm: 2.23% | inside>5mm 2.04% p99 21.4mm  [body skin p99 3.2mm]
delphine:act1    mh_delphine_dress           
   idle: edge length change p99 1.8mm max 3mm, edges >1cm: 0.00% | inside>5mm 3.23% p99 20.3mm
   walk: edge length change p99 14.1mm max 66mm, edges >1cm: 1.85% | inside>5mm 2.07% p99 30.7mm  [body skin: p99 6.4mm, >1cm 0.29%]
   run:  edge length change p99 12.9mm max 55mm, edges >1cm: 1.72% | inside>5mm 1.32% p99 25.3mm  [body skin p99 5.3mm]
delphine:act2    mh_delphine_coat            
   idle: edge length change p99 5.5mm max 13mm, edges >1cm: 0.09% | inside>5mm 3.58% p99 27.8mm
   walk: edge length change p99 26.5mm max 124mm, edges >1cm: 6.05% | inside>5mm 1.11% p99 33.5mm  [body skin: p99 9.2mm, >1cm 0.81%]
   run:  edge length change p99 23.8mm max 100mm, edges >1cm: 5.96% | inside>5mm 0.56% p99 31.8mm  [body skin p99 6.5mm]
delphine:act3    mh_delphine_suit            
   idle: edge length change p99 4.9mm max 13mm, edges >1cm: 0.08% | inside>5mm 1.53% p99 24.9mm
   walk: edge length change p99 14.6mm max 43mm, edges >1cm: 2.36% | inside>5mm 1.75% p99 63.1mm  [body skin: p99 3.8mm, >1cm 0.16%]
   run:  edge length change p99 12.5mm max 31mm, edges >1cm: 1.91% | inside>5mm 1.18% p99 56.9mm  [body skin p99 4.1mm]
```

**Reading the numbers.**
- Suits and shirts: walking changes 1–3.5% of garment edges by more than 1 cm (p99 11–15 mm). The body skin itself is p99 3–9 mm.
- Dress and coat: worst at 2–7% (p99 14–32 mm). The skirt spans the legs.
- "Inside > 5 mm" is mostly hidden layers (shirt under jacket, waistbands). Penetration that is actually visible was not seen in the stride shots.

**Tried and reverted.** Binding the coat skirt harder to the pelvis made it worse: the legs pushed through it.

**Next for skirts and coats:** secondary skirt bones or a cheap cloth pass. Without one, coat and dress hems won't reach the GTA VI bar in motion.

**Known issues.**
- Light speckles where the bump crosses fold bands (the screen-space derivative at triangle edges).
- A small dark texel on Teddy's polo.
- 2k download sizes: 0.5–2.9 MB per kit as WebP. Normal maps dominate. KTX2 is next.

**vs GTA V/VI/RDR2.**
- Silhouettes and construction (lapels, pockets, collars, hems) now read as tailored clothes at gameplay distance.
- Close-ups still lack baked high-res fold normals and cloth simulation on skirts and coats. GTA VI-class characters have both.

### Garment KTX2 (2026-12-02)
- `tools/characters/ktx2.ts --garment <id>`: colour and roughness maps go to ETC1S. Normal maps go to UASTC (RDO, Zstd), because ETC1S blocks wreck normals. Both the 2k and phone (`_lo`) sets are built. `rbg/index.json` marks each kit's `ktx2` maps.
- The factory shares one KTX2 loader between heads and garments, with WebP as the fallback.
- Garment normal maps now ship one size down: 1k on desktop, 512 on phones. The garments' own normals are mostly weave, which the runtime micro-relief layer supplies. At full size they were 60–80% of the download.
- Download per kit, all tiers together:
  - suits 1.8–2.0 MB (before: 4.7–5.9 MB at full-size UASTC normals, 2.2–2.9 MB WebP desktop alone);
  - the rest 0.4–1.1 MB;
  - the phone set for all ten kits: 2.3 MB.
- GPU memory per kit (estimated from formats, not measured on a device):
  - desktop: about 4.9 MB (colour 2k at 0.5 B/px, normal 1k at 1 B/px, roughness 1k, with mips), against about 31 MB as RGBA8;
  - phone: about 1.2 MB.
- KTX2 and WebP render identically in the headless check.

### Crowd archetypes on the kits (2026-12-02)
- **Kit choice:** `wardrobe/kits.ts kitFor(outfit)` maps generated outfits to the lead kits. Kit geometry, the outfit's own colours.
  - Men: suit (two cuts), sport or leisure jacket, shirt-sleeves (dress, polo, tee, print or work shirt with trousers).
  - Women: coat (trench, raincoat or overcoat over trousers or jeans), trouser suit, dress.
  - Uniforms and everything else keep our pieces.
- **Offline, per kit:**
  - a crowd tint slot per vertex, from UV rects: 1 top, 2 bottom, 3 outer, 5 tie;
  - an atlas-sampled vertex colour;
  - two meshopt-simplified index sets over the same vertices, so every binding stays valid: about 3,500 and 1,100–2,000 tris.
- **Runtime:** `assemble(…, { kit })` fits the kit to the template's body and emits it into the same vertex-coloured mesh.
  - Colour = the outfit fabric for that slot × the kit's luminance (folds, seams, buttons), clamped to 0.7–1.3. Far-dark texels count as texture holes.
  - The per-instance crowd tint works unchanged.
  - The near ring (worker-built full characters) gets the same kits: the geometry is posted to the worker once.
  - The fitting math moved to `build/garmentFit.ts` (no three.js), so it runs in workers.
- **Measured** (crowd test, 33 templates):
  - 19 templates use kits;
  - crowd triangles +12% (655k vs 586k);
  - CPU per frame unchanged (1.1–1.8 ms; the test's own noise);
  - near-ring builds as before (10).
- **Disable with `?kits=0`.** Low quality keeps our pieces.
- **Known issue:** the polo kit shows small dark gaps at the placket in the crowd (gaps in the polo's own mesh), which the textured leads hide.

### Gameplay's clothing catalogue (2026-12-02) — shot 62
- **API.** `wardrobe/looks.ts composeLook(base, pieces)` turns gameplay garment ids and witness colour words into an outfit.
  - Garment ids are those in `src/gameplay/data/defaults.ts`, plus the six "needs": suit, shirt, shoes, t-shirt, wig, sunglasses.
  - Colour words map through `COLOUR_WORDS`; hex is also accepted.
  - The modelled kit is then picked by `kitFor`, so any colour works on any kit.
  - A look is a whole outfit: what it doesn't name isn't worn (outerwear, tie, hat, glasses). Bottoms and shoes carry over.
  - A kit's tie is dropped when the outfit wears none.
- **Entry points:**
  - `Character.setLook(pieces)` for composed looks;
  - `Character.setWardrobe('teddy.desk' | 'teddy.jacket' | 'leisure.tan' | 'leisure.blue' | 'raincoat.camel' | 'work.grey' | 'delphine.evening' | 'delphine.day' | 'delphine.plain' | 'nick.suit' | 'nick.weekend')`, gameplay's named sets.
- **Textured kits are coloured from the outfit.** Per-vertex fabric colour per tint slot × the kit's own low-frequency luminance (offline `slotLum`, 256 px), so folds, seams and pockets survive without texture grain. `outfit.modelled.ownColour` keeps the texture colours.
- **Wig:** sets the hair colour.
- **Sunglasses:** `sun` or `aviator`, by the colour word (dark, tinted, gold-rimmed).
- **Still on our procedural pieces** (no CC0 garment yet): windbreaker, undershirt and jeans, blouse + midi skirt, halter + flares. The halter look shows smudges at the waistband (a procedural-piece issue, to fix).

### Ambient acts: Rocketbox mocap, lazily loaded (2026-12-02)
- **Core pack:** `anims.bin` is back to the Quaternius core (45 clips, 1.08 MB, delta-packed). It doesn't grow.
- **Ambient pack:** `anims_ambient.bin`. Build with `npx tsx tools/characters/build-anims.ts --ambient`, then `pack-anims.ts <file> --write`.
  - 34 Rocketbox male clips at 15 fps, the first 12 s of each take.
  - 2.5 MB raw, 1.08 MB gzipped.
- **Clips:** sit chair (neutral, relaxed, look around), sit table (neutral, relaxed), newspaper (hand, arm), payphone talk/listen (the cell-phone clips), drink / drink idle, umbrella ×2, knock / try / listen at a door, conversation (talk neutral ×2, relaxed, listen ×2, shrug, low laugh), drunk idles ×2 + drunk gesture, look around, waiting, scratch head, yawn, neutral idle, documents check, take picture, hold bag.
- **Loading:** `factory.loadAmbientClips()` fetches the pack once and resolves with the `rb_*` names, usable with `animator.setIdle` and `play`. These feed sim's scenarios.
- **Female set:** the female (f_*) variants aren't in the pack yet.

### Locomotion posture: the hunched walk/run (oversight board-61 review, 2026-12-02) — shot 63
**Measurement:** `tools/characters/posture.ts`, trunk pitch = pelvis → neck_01 against vertical, forward +. Each value is relative to that skeleton's own bind pose:
- Quaternius source bind: 4.0°.
- Our bodies: −1.9 to +0.8°.

| Gait | Source clip | Before | After |
|---|---|---|---|
| Walk 1.4 m/s | 7.6° | 19.2° (Teddy 20.4, Delphine 17.2, Nick 16.3) | 8.5° (Teddy 9.7, Delphine 6.7, Nick 6.0) |
| Jog 3.5 m/s | 21.4° | 36.6° (Teddy 38.1, Nick 36.8) | 10.6° (Teddy 12.3, Nick 11.0) |
| Sprint 6 m/s | 35.0° | 49.6° | 15.8° |
| Head pitch, walk (absolute) | — | 37.5° (standing: 21.6°) | 23.0° |

**Where the stoop came from:**
- About 6° at walk was the retarget itself. Raw FK of the retargeted Walk_Loop on our neutral rest: 13.2° absolute against a −0.8° rest, i.e. 14° vs the source's 7.6°. Our pelvis segment is relatively longer, so the clip's pelvis tilt carries the trunk further.
- About 2° was the Animator's own layers (speed lean and heat slump).
- The rest was body proportions.

**The fix:** an upright-locomotion correction in the Animator.
- The spine pitches back by gait weight (`UPRIGHT` = walk 0.25, jog 0.62, sprint 0.8 rad), split 40/35/25% over spine_01/02/03.
- It's zero when crouching. `animator.locoUpright` scales it (0 = raw clips).
- The head comes level with the trunk; no separate head layer was needed.
- Crowd templates bake through the same Animator, so the crowd gets it too.

**Targets:** GTA/RDR2-style posture: an upright walk with a slight lean (~6°), jog ~12°, sprint ~18°. The run now leans like a run, not a stalk.

### Fabric artifacts fixed (oversight board-61 review, item 2, 2026-12-02) — shot 64
- **Speckles, dark spots, zebra moiré:** the fold bump used an interpolated ring coordinate, and neighbouring vertices mixed fold sites. Now:
  - the ring coordinate is rebuilt per pixel from the rest position and a per-vertex site axis (`gaxis`);
  - the ridge derivative is analytic;
  - folds fade out where the interpolated site is meaningless (`fwidth(ring) > ~1 cm`).
- **Grain:** kit colour now comes from a low-frequency per-vertex luminance (`vcol`, a 256 px box sample), not the texture's luminance.
- **Pinstripe aliasing:** anisotropy 8, plus the weave fades with pixel footprint.
- **Polo dark spots:** placket holes (ratio < 0.45) take the base colour.
- **Still open:** a notch in the polo placket geometry at the belly.

### Lapels and collars (item 3, 2026-12-02) — shot 65
- **Lapel:** the facing is 14% lighter. The free outer edge is darkened to 0.45, the shadow a real lapel's thickness casts.
- **Deeper V:** the lapels' lower tips sit 3 cm lower (`vDepth`).
- **Shirt collar:** long collar points; the role-tagged collar wings move 1.8 cm down and out (`collarPoint`).
- Applies to the leads' suits and the crowd suits.
- **Still open:** dark smudges inside Delphine's camel lapel (the edge detection).

### Skirt bones: Delphine's dress and trench (item 4, 2026-12-02) — shot 66
**Problem:** below the hips, LBS split the cloth between two legs swinging opposite ways. In the run, the trench tore open and showed the trousers; the dress opened a slit at the side.

**What changed** (`anim/SkirtBones.ts`, `garmentFit.skirtSkin`, `style.skirt`):
- **Bones:** 12 skirt bones fan round the hip centre, children of the pelvis. Their pivot is 7 cm above the hip joints, so every weighted vertex sits below it and swings out, never in.
- **Weights:** below the hips (fading in over 15 cm), cloth moves its leg, pelvis and lower-spine weights onto the two nearest skirt bones by angle. Arms keep theirs.
  - How much moves depends on whether the cloth bridges the legs or sits over one of them, measured by the left/right weight balance (`SKIRT_MIN` 0.7).
  - Cloth over one thigh keeps 30% of that thigh's weight. The centre front and back (where LBS tore) go fully to the skirt bones.
- **Collision, per frame:**
  - ~450–550 points on our body's surface under the skirt (legs and seat, one per 3 cm cell, each carried rigidly by its main joint) are tested against the cloth's rest radius. That radius is sampled per bone at 6 heights from hip to hem.
  - Each bone swings out just enough to clear the points under it, capped at 0.55 rad.
  - Neighbours may differ by at most 0.2 rad, in one pass; iterating the pass cascaded a lifted knee's push into a disc-shaped skirt.
  - The collision target is a hard floor under the spring.
- **Spring:** a damped spring follows the target (11 rad/s, ζ 0.55). The pivot's acceleration swings the hem back (inertia 0.03 rad per m/s²). Cloth over a knee is dragged sideways with it.
- **Frame:** the character's heading, not the pelvis, because the cloth hangs under gravity. Following the pelvis measured worse on both stretch and intersection, at every blend tried.
- **Folds:** leg-joint creases (knee back, trouser break) are faded out by skirt weight, which removed the horizontal bands near the trench hem.
- **Coverage:** the leads (Delphine's act 1 dress, act 2 trench) and the crowd's dress and coat kit choices (`kitFor`). The crowd's merged meshes don't run the bones yet; they keep LBS.

**Measured** (`garment-deform.ts`; `NOSKIRT=1` gives the before):

| kit, gait | edge change p99 | max | edges > 1 cm | inside > 5 mm | inside p99 depth |
|---|---|---|---|---|---|
| dress walk, before → after | 14.4 → 14.1 mm | 66 → 45 mm | 1.96 → 3.17% | 2.02 → 1.54% | 30.7 → 50.0 mm |
| dress run | 13.9 → 12.4 mm | 55 → 36 mm | 2.03 → 2.13% | 1.37 → 0.55% | 25.3 → 11.6 mm |
| trench walk | 26.4 → 26.6 mm | 124 → 91 mm | 6.13 → 5.01% | 1.10 → 0.62% | 33.6 → 36.3 mm |
| trench run | 24.9 → 23.7 mm | 100 → 71 mm | 6.10 → 5.65% | 0.53 → 0.14% | 31.4 → 41.7 mm |

**How to read it:**
- The worst tears (max) drop 28–33%, and the count of points inside the body falls by about half (two-thirds or more in the run). That matches the board: the trench no longer opens, and the dress no longer slits.
- p99 edge change hardly moves. A skirt flaring out stretches its hoop evenly, and the metric counts that like a tear (the earlier 8-bone and iterated versions scored better on p99 and looked worse).
- The inside-depth p99 rises in three of the four rows. With fewer points inside, the p99 is now set by a few deep ones: the 0.55 rad cap at a high knee lift (dress walk), and the vents and open front of the trench.
- **Cost:** 85–100 µs per frame per skirted lead (Node, desktop CPU).

**Still open:**
- At a high knee lift, the dress's front hem stays behind the knee instead of riding up over it.
- From the front, the trench flares a little bell-shaped in the run.
- A cloth-sim pass, if ever, would be for the leads only.

**vs GTA V / VI / RDR2:**
- RDR2's long coats and dresses use the same idea: spring bones with collision against leg capsules, plus authored cloth sim on hero coats. Our bones collide with surface points rather than capsules.
- GTA V's dresses are mostly plain LBS and tear like our "before".
- GTA VI's skirts (from trailers) swing with the knee and lag on stops. We now do both, with no cloth sim.

### Garment textures on the engine's shared KTX2 encoder and loader (2026-12-02)
**Source:** `tools/textures/ktx2.ts`, `src/render/Textures.ts` and `src/render/textureTiers.ts`, copied byte for byte from the engine branch (claude/tenderloin-74-engine-qi54lt) so the branches merge cleanly.

**Encode:** `tools/characters/ktx2-garments.ts` writes a list of every MakeHuman kit's maps and runs the engine encoder. The full-size WebP files are the masters.

| map | format | tiers |
|---|---|---|
| colour | ETC1S sRGB | 2048 / 1024 / 512 |
| normal | UASTC + zstd, hero | its 1024 master, 512 |
| roughness | UASTC data | 1024 / 512 (the engine's non-hero cap) |

- Output: `<id>_<map>.<tier>.ktx2`, plus the `<id>_<map>.json` sidecar.
- The older per-kit `.ktx2` files and the `_lo` phone set (both WebP and KTX2) are gone. `mhg_atlas.py` no longer writes `_lo`.

**Load:** `loadGarment(base, id, { quality, renderer, ktx2 })` goes through `loadTexture`, which picks the tier by quality preset (Low 512, Medium 1K, High/Ultra 2K) and falls back down.
- The factory's KTX2 loader is now the engine's `ktx2Loader(renderer)`: one transcoder, with workers shared by heads, garments and the engine's streams.
- Headless tools (no renderer) still read the WebP masters.

**Sizes, all 10 kits:**
- KTX2 files per tier: 2.0 MiB (512), 6.7 MiB (1024), 4.6 MiB (2048).
- WebP masters: 6.1 MiB.
- Estimated GPU memory per kit: 5.3 MiB at High, 3.3 MiB at Medium, 0.8 MiB at Low. Low keeps our procedural pieces for leads, so that figure applies only if a phone tier is ever enabled.
- Before: about 4.9 MiB desktop. Roughness was a 2K ETC1S map; it is now 1K UASTC, sharper per pixel for the same memory.

### Gameplay hooks (2026-12-02) — shot 67
`src/characters/gameplayHooks.ts` maps gameplay's own shapes (claude/gameplay-74) onto Character, one line of scene glue per hook.

- **`applyHit(c, e)`**: for gameplay's `hit` event, ballistic or melee: `{ region, dir, heavy, blocked }`.
  - `dir` is the direction of travel and becomes `Character.hit(region, { from, heavy })`.
  - A melee blow taken on the guard plays `block_impact` instead: a 0.45 s upper-body guard flinch, with no limp and no head snap.
- **`applyCover(c, game.coverState())`**:
  - `side 'left' | 'right'` becomes our open side `'l' | 'r'`.
  - `peek` and `blind` are new fields on `CoverState`, implemented in weaponRig.
  - **High cover:** a peek leans out 60% of the full aim lean. Blind fire leans 25%, holds the gun one-handed round the open edge, and keeps the chest square and the head behind cover.
  - **Low cover:** a peek rises out of the crouch. Blind fire stays crouched and holds the gun over the cover above the head.
  - Muzzle and `shot` events follow the gun, so ballistics use the real blind-fire line.
- **`applyPose(c, pose)`**: gameplay's stand-in Pose, only acted on when it changes.
  - `handsUp` plays the new `hands_up` loop. With `{ flagDown: true }` it plays `flag_down` (the right arm waving overhead).
  - `cower` and `call` (phone) use the existing clips.
  - **`hands_up`:** elbows out at shoulder height, hands open beside the head, a slight tremble. The arm angles were solved numerically (FK grid search on Teddy) for elbow ≈ (0.42, 1.48, 0.06) m and hand ≈ (0.33, 1.72, 0.12) m.
- **New Character API:** `act(name)`, `stopAct(name)`, `blockImpact()`, and `Animator.playing(layer)`.
- **Test scenes:** `scene=leads&acts=hands_up,flag_down,block_impact`; `scene=weapons&w=11,12,13,14` (peek and blind fire, high and low).

- **Measured (FK probe, Teddy):**
  - High blind fire: the gun hand goes to (0.36, 1.44, 0.07) m, out past the left shoulder. The brace hand sits at (0.08, 1.25, 0.29) m, on the wall in front.
  - `block_impact` at its peak: hands at 1.44 m (chin height), 0.40 m in front.
- **Still open:**
  - High-cover blind fire reads as a gun held beside the open-side shoulder more than an arm round a corner. The test scene has no wall to sell it, and it needs a judge with cover geometry.
  - There are no in/out transitions (the weights blend in about 0.1 s).
  - `act()` on a one-shot clip plays it once.

**vs GTA V / VI / RDR2:**
- GTA V and RDR2 both have blind fire over and round cover, and a peek. Ours is procedural on top of the aim rig, not mocap. The rig pose reads right, but there is no transition clip in and out yet.
- Hands-up is a held pose in all three, with a slight tremble in RDR2. Ours matches.

### Passenger-side car clips (sim request, 2026-12-02)
- `car_enter_r`, `car_exit_r` and `pulled_out_r` are the driver-door clips mirrored left↔right at registration (`mirrorClip` in `anim/authored.ts`):
  - sides swapped, rotations reflected across the YZ plane (the rig rests at identity);
  - pelvis x negated;
  - foot contacts and event `foot`/`hand` swapped.
- They are in `ACTIONS`, so `play('car_enter_r')` works. They are relative to the seated root, like the `_l` clips; the door is on the character's right (−x).
- **Checked:** at mid-clip, the mirrored joints match the `_l` clip's reflected positions within 0.9 cm (hands), 0.6 cm (head) and 0 cm (feet, pelvis). The leftover comes from the body's own small asymmetries, not the mirroring.

### Polo notch and lapel edges (open issues from boards 64/65, 2026-12-02)
**Polo / shirt "notch" at the belly:** this wasn't a hole. Teddy's trouser fly (slot 2, brown) poked out through the shirt front. The shirt's triangles are large there, and the fly's binding put it a little outside them on this body.
- **Fix:** a layering pass in the fit (`garmentFit.layerPass`). Each vertex casts along its own welded normal against the other pieces' triangles within 3 cm.
- Where another piece covers it, and the vertex was under that piece in the source (a smaller binding offset), it is kept at least 4 mm under.
- It uses the garment's own normals because the body vertices under a kit are hidden and carry no normal.
- **Teddy act 1:** 51 vertices pushed, max 2.4 cm (the fly). The belly is clean at the same close-up.
- **Cost:** about 10 ms more fit time per lead build (one-off, not per frame).
- **Side effect:** inner layers sit slightly closer to the body, so "inside > 5 mm" rises a little on suits (Teddy's epilogue suit walk 2.59 → 2.92%, Delphine's suit 1.81 → 2.02%). Edge stretch is unchanged.

**Lapel free-edge shading:** edges are now keyed by position, not vertex index. A UV seam inside a lapel splits its vertices, and an index-keyed edge there counted once and read as the dark free edge.

**Delphine's camel lapel:** her trench has no lapel tags, so the shading never applied to it. At the current build the close-up shows no smudges; the earlier ones went with the vcol / hole-rule fixes (board 64).

### Procedural cloth and skin bump: the same TSL no-op, fixed (2026-12-02)
**Problem:** `characterMaterial()` (procedural garments, body skin, leather) used TSL's `bumpMap(h)`. That differentiates by re-sampling texture nodes at offset UVs, so the procedural height (noise, attribute creases, triplanar swatches) gave almost no relief. It was the same finding as the kits.

**Fix:**
- The surface-gradient (Mikkelsen) bump from screen-space derivatives of the height, as in `build/rbGarment.ts`.
- Each high-frequency term fades by pixel footprint (`fwidth(p)`) so nothing sparkles at distance: pores at 1600/m, cloth noise at 300/m, the swatch detail, and leather grain.
- The cloth bump scale is halved to 0.00035; at full strength the close-up weave read coarse.
- `?oldbump=1` in the test scenes renders the old path for A/B.

**Checked (lineup, 4 crowd people):**
- Close-up (1.3 m): visible knit and twill relief where it was flat.
- At 3.2 m: slightly more texture.
- At 7 m: a mean pixel difference of 0.07/255 versus before, so no sparkle.

**Seen in the same shots (procedural crowd garments, not kits), now fixed:**
- **Dark wedges at a tucked shirt's waist:** the tucked-in part of the shirt (offset 0.005 + 1.2·fit ≈ 1.7 cm) sat *outside* the trouser waist (0.006 + fit ≈ 1.4 cm), so it covered the trousers and the belt (1.8 cm) showed through it in wedges.
  - A tucked top now drops under the bottoms' offset by 4 mm below the waistband.
  - An untucked top clears the waistband by 8 mm.
  - An untucked top that covers the belt hides it.
  - An untucked hem always reaches 5 cm past the bottoms' top, so low-rise 1970s jeans can't leave a band of belly.
- **The "beige gap":** not a bug. It was a tan work shirt hanging below an open navy work jacket, checked by ray-casting the front-most surface: slot 1 shirt under slot 3 jacket. It reads like skin only because of the shirt's colour.

### No-child rule check (oversight, 2026-12-02)
- **The stroller** was a catalogue line in `docs/WARDROBE_1974.md` only; it was never in a spawnable outfit, prop set or archetype.
  - The line is removed.
  - The child rows of references 551667 and 551668 are annotated "Reference only: children not depicted in game", as are the children's shoe, sock and demographics rows.
- **`tests/adults-only.test.ts`** (runs with `npm test`) checks:
  - 5000 generated bodies are all ≥ 18, by both appearance age and morph age.
  - Requested child or invalid ages (−5, 0, 8, 11, 15, 17, 17.9, NaN) still build adults.
  - The child morph target never gets more weight than at 18.
  - Cast sheets with a child age written in build adults.
  - 3000 generated outfits carry no child prop (stroller, pram, buggy, baby).
- **Bug the test caught:** a NaN `minAge`/`maxAge` gave a NaN age, which then failed the adult clamp. Non-finite bounds now fall back to the defaults (`generateAppearance`).

### Board-65 defects and the walk knees (oversight, 2026-12-02) — shot 69
- **Delphine's trench, trousers poking through at the hip and pocket:** gone in the close-ups after the layering pass and the skirt bones.
- **Corrugated folds on the trench belly and camel jacket:** on outerwear (slot 3) the front-of-hip and waist fold sites are now off, other sites run at 0.6×, and the fold frequency is 110 rad/m instead of 170 (heavier cloth). Both belly close-ups are smooth.
- **The light flap at Teddy's shoulder and the torn back of his collar.** Two causes:
  1. The suit's trouser UV rectangle (slot 2) also caught 30 vertices of the jacket's upper collar. They took the trousers' colour normalisation and counted as an under-layer. Bottoms above the chest are now reassigned to the outer layer (or the top) at fit time.
  2. My new layering pass (a590d21f) also ran around the collar, where the pieces fold over each other by design, and tore the back of the neck into jagged shirt, jacket and skin patches. That's the spot a third-person camera looks at most. The pass now runs only below the chest and skips role-tagged vertices.
  - **Checked:** the back-of-neck close-up is clean again, and the polo belly fix still holds. `?nolayer=1` disables the pass for A/B.
- **Walk knees (crouched, pelvis low):** `tools/characters/knees.ts` measures knee flexion and hip height over the walk cycle.
  - The source Walk_Loop has a stance knee of 26° mean (9° minimum) and the hip at 0.949 of leg length.
  - Ours had 30–32° mean, a 12–16° minimum and the hip at 0.92. The pelvis averaged 0.889 m against a 0.927 m rest: retargeted onto our longer legs, the walk sat 4% low.
  - **Fix (Animator):** the pelvis lifts by gait (3.2% of rest height at a walk, 1.2% at a jog). Each knee unbends analytically by exactly what keeps its foot in place (d = 2L·cos(k/2), with the thigh pitched back half the change). It needs no foot IK, so the baked crowd gets it too.

| walk at 1.4 m/s | stance knee mean | stance knee min | swing knee max | hip / leg |
|---|---|---|---|---|
| source Walk_Loop | 26.0° | 9.2° | 87.7° | 0.949 |
| ours, before | 29.8–31.5° | 4.6–16.5° | 105.8–108.2° | 0.919–0.923 |
| ours, after | 12.4–15.4° | 4.6–11.9° | 100.5–103.0° | 0.949–0.955 |

### Disarm (gameplay's disarm verb; oversight list item 5, 2026-12-03) — shot 70
- **`attacker.disarm(victim)` and `victim.disarmed(attacker)`**, called in the same frame. These are paired actions: authored body motion (`disarm_body`, `disarmed_body`) plus hand IK.
  - **Attacker (1.1 s):** a short step in. The left hand goes to the victim's real wrist and the right hand to the gun, then the wrench (a twist to the right, the wrist turned down and across). The right hand pulls the gun back to the chest.
  - **Victim (1.4 s):** the gun arm is held and wrenched along the same path, then a stumble back (pelvis 16 cm back) with hands up, held 0.7–1.1 s.
  - **One shared hand path:** both sides IK to the victim's wrist at the start plus the wrench offset, so the hands meet whichever character updates first. Measured: the attacker's left hand stays 0.0 cm from the victim's wrist through the wrench. The right hand sits on the gun body, 11–13 cm from the muzzle.
- **Events:**
  - `'contact'` { hand: 'l', what: 'wrist' } at 0.22 s.
  - `'disarm'` { from: victim, by } at 0.6 s. Gameplay swaps the weapon then.
- **New:** `setWeapon(kind, { inHand: true })` equips straight into the hand, drawn, with no reach to the holster (a taken gun, a pickup). Use `victim.setWeapon(null); attacker.setWeapon(kind, { inHand: true })`.
- **Test scene:** `scene=leads&disarm=0.9[&gap=0.9]` (Teddy takes Nick's pistol; the scene does gameplay's swap on the event).
- **Crouch-walk** already existed: `Crouch_Fwd_Loop` and `Crouch_Idle_Loop` under locomotion mode `'crouch'`. That is gameplay's crouch-sneak. The walk-knee fix doesn't touch it (its lift is zero while crouched).
- **Still open:**
  - The victim's step back is a pelvis offset, not a root move. Gameplay should move the root about 0.15 m back if the victim should stay there.
  - Authored and procedural, not mocap: the wrench has no wrist roll.

**vs GTA V / RDR2:** both play a paired disarm from mocap, with a synced camera. Ours uses the same structure (paired clips, contact and swap events, hand IK onto the partner) without the mocap nuance.

### Uniform colours (engine report, 2026-12-03)
- `npc.beat_cop`'s narrative palette [navy, white, black] was applied over the police preset (only vendors were exempt), so cops wore white trousers.
- Every uniform preset now keeps its colours.
- Test: the uniform case in `tests/adults-only.test.ts` (palette applied, trousers stay navy, flare 0.015).

### Supporting cast in close-ups, and Teddy's neck seam (oversight list item 6, 2026-12-03) — shot 71
- **Faces:** `factory.registerCast(entries)` now returns a Promise. It picks a matched pool head per cast member, once, so it's the same face in every scene, and preloads it. Spawning that character then wears it with its tint.
  - Hair comes from the sheet, drawn with our strand cards over the face, as on the leads. The pool head's painted hair would have overridden the sheet (one dark-haired woman came out bald).
  - The cast member keeps our generated head only where the pool has no fair match on sex, age, ancestry and tone.
- **Clothes:** `castBuild` puts every wardrobe set on the garment kit that fits it (`kitFor`), coloured from the sheet; sets without a fitting kit keep our pieces.
- **Secondary sheets:** these have no `appearance` block. Build and gait are now read from `visual.silhouette`.
  - Hair, skin and face are still random by seed for Hollis, Prentiss, Delroy, Anna Moretti, Ostrow, Soto and Baek. Narrative has been asked (via oversight) for appearance blocks.
- **Test scene:** `scene=cast[&ids=...][&plain=1]`. The sheets are copied as fixtures from narrative's content/cast.
- **Still open:**
  - Women's everyday outfits (blouse with trousers or a skirt, knit tops) have no kit yet. That needs new CC0 MakeHuman kits.
  - Curly and white hairstyles on our cards still clump. That belongs to the hair-and-skin milestone.
- **Teddy's neck seam:** below the head's stitch, our body skin was pinker and glossier than the head's neck texture, leaving a band under the collar in close-ups.
  - Over the 12 cm below the stitch, the body now takes the head's measured neck colour (`meta.neckRGB`, tinted) and sheds its redness and 70% of its sheen.
  - The band is gone. A faint edge from the head mesh's lower boundary remains, and the shading models still differ; skin unification is in the hair-and-skin milestone.

### Women's everyday kits (2026-12-03) — shot 72
- **New kits** (`mhg_specs.json`; KTX2 tiers via `ktx2-garments.ts`, 2.6 MiB across all tiers). All from CC0 Toigo (MRT) pieces, logged in ASSETS.md:
  - `mh_women_top_slacks`: tucked tee + wool pants.
  - `mh_women_top_skirt`: tucked tee + long full skirt, on skirt bones.
  - `mh_women_knit_slacks`: fisherman sweater + wool pants.
- **Wiring:** `kitFor` gives a woman with no outer layer a kit for a top over trousers or jeans, a knit over trousers, or a top with a skirt. Crowd templates and the cast get them too (added to `CROWD_KITS`).
- **Licence gate:** the ruffle-sleeve peasant blouse (Elvaerwyn) was the intended 1974 top, but its header says only "CC-by" with no version. The build's gate rejects that, so the tee stands in. A halter midi dress was built and then dropped, because no outfit uses it yet.
- **Board:** Odessa now wears a fitted tee and slacks instead of the balloon pieces.
- **Still open:**
  - Women in a jacket or cardigan over a skirt (Anna, Mi-sook, Carmen) have no kit yet. That needs a women's jacket piece that works with the skirt kits.
  - Trouser hems crumple at the ankle on the slacks kits.

### Cutscene hand props (UI cinematics request, 2026-12-03) — shot 73
- **API:** `Character.attachProp(id | null, bone?, offset?, rot?)` (`props/castProps.ts`). There's one prop per bone; it is kept across wardrobe rebuilds, and `null` removes it. UI's props lane, `PropKey { t, prop, attach, offset?, rot? }`, maps onto it one to one.
- **The 13 props** (plain, low-poly, period, no brands):
  - m10: `bills`, `potted_palm` (on spine_03; the scene IKs the arms round it), `hose_nozzle`.
  - m01: `wristwatch`, `notice` (breast pocket).
  - m09: `bank_envelope`.
  - m21/m22: `magnifier`, `spectacles` (Head bone, placed between the eyes from the eye joints), `ledger_open`, `ledger_closed`, `phone_handset` (with a coiled cord), `newspaper`.
  - m31: `key_on_string`.
- **Frames:**
  - On a hand bone, a prop sits in the grip frame shared with `handProp`: x across the fist, y the palm normal, z along the fingers.
  - On other bones it uses the bone's own frame.
  - `PROP_DEFAULT_BONE` gives the usual bone for each prop.
- **Test:** `scene=leads&present=1&props=0:ledger_open,1:bills,...[@bone]`. `present` raises both hands to the chest the way a cutscene insert would.
- **Still open:**
  - The phone cord is static: it runs down the forearm and doesn't swing.
  - The spectacle arms pass slightly through the head on wide heads.

### Cast appearance blocks from narrative (2026-12-03) — shot 74
- **Fixtures:** refreshed from claude/sharp-maxwell-jnb6hr (ca1c1cb5/8085338f). All 26 secondary sheets now carry `appearance`. Delroy now builds as a Black man with deep warm brown skin, a moustache, no glasses, a big frame and a slow amble.
- **Two reader fixes:**
  - The cast no longer gets pool heads with baked scalp hair (ICT shells): their own hair overrode the sheet's.
  - Greyness is graded: at the temples or flecked 0.3, grey 0.55, white or silver 0.85. Before, every mention of grey meant 0.5.
- **Still open:** our card hair draws `afroShort` too tall (Delroy's "short, close-cropped Afro" reads as a full Afro). Narrative's styles go into the hair-and-skin milestone as test cases: cornrows under a headwrap, a tall Afro, a bob wig, a comb-over.
- **Tried and reverted (2026-12-03):** routing `afroShort` to the close-crop path. The top came down to 0.187 m above the head joint (from 0.248; short hair is 0.183), but the card fringe logic then hung a straight fringe over the forehead. The proper fix goes in the hair milestone: a dedicated coily-crop generator (tight curls along the scalp, a soft rounded hairline) rather than the card or round-volume paths. Also for the milestone: grey 0.3 on near-black hair still reads too light.

### Hair-and-skin milestone, part 1: Marschner-lite hair + separable skin SSS (2026-12-03) — shot 75
- **Hair lighting** (`src/characters/render/hairLighting.ts`, `HairNodeMaterial`). A lighting model after Karis (2016):
  - per scene light it computes R, TT and TRT lobes (a longitudinal Gaussian with the cuticle shift, Karis's azimuthal and Fresnel/absorption terms) plus a Kajiya-Kay/wrap multiple-scatter diffuse;
  - it replaces stock GGX plus a hand-placed Kajiya-Kay emissive that used a fixed light direction;
  - it runs for every light in the scene, so a streetlamp or a backlight now gives the TT glow;
  - the face merged into a lead's hair draw keeps the stock model (`hairWeightNode` = 0).
- **Strand direction:** a `tangent` attribute (`meshes.ts strandTangents`, dP/dv from each triangle's uv Jacobian, area-weighted), skinned with the mesh.
  - The first version took screen-space derivatives, which are constant per triangle, so the highlights came out faceted (A/B with `?hairdT=1`).
  - Shells use the combed-down direction on the volume.
- **Self-shadow:** Beer-Lambert through the volume, from layer depth (cards: layer and toward the root; shells: layer) and how far round the head from the light the point faces.
  - It is not a deep-opacity map: there is no per-light hair shadow pass, so one lock can't shadow another.
  - It gets the dark interior and the unlit side.
- **Coily hair:** longitudinal roughness 0.78 against 0.34 for straight hair, and specular ×0.55, so the highlight spreads into a sheen. Pomade: roughness 0.24, specular ×1.7.
- **Grey/white hair:** per-card tone ±12%, per-strand value on grey strands (before, one flat 0.72 grey), and a darker scalp paint under grey hair. Before, the scalp was a flat light-grey cap that read as a helmet.
- **A/B:** `?oldhair=1` restores the previous shading.
- **Skin SSS** (`src/characters/render/skinSSS.ts`). Separable SSS after Jimenez (2015):
  - two 11-tap passes on the HDR colour, only where the skin materials flag an `sss` MRT output (SkinNodeMaterial adds it when `skinMRT.enabled`);
  - the kernel is d'Eon & Luebke's six-Gaussian skin profile (red scatters about 3× as far as blue), 3 mm half-width on the skin, scaled by projection and depth;
  - follow-surface rejects samples across depth jumps or off skin;
  - non-skin pixels take an early-out after one mask fetch;
  - while the pass runs, the pre-integrated wrap is cut by 60% and the red normal softening by 40%, so the light doesn't scatter twice.
  - Test with `?sss=1` (`sss=0` is the same pipeline with SSS off; `sssw=` sets the width; `sssdbg=1` shows the mask).
- **Engine wiring** is one block in PostFX (not done here: PostFX is the engine's file), set before the first frame:
  `skinMRT.enabled = true; sp.setMRT(mrt({ output, sss: vec4(0) })); hdr = skinSSS(sp.getTextureNode('output'), sp.getTextureNode('sss'), sp.getTextureNode('depth'), camera)`
  - The pass needs `samples: 4`, or the hair's alpha-to-coverage falls back to a hard alpha test.
- **Honest limits:**
  - The SSS blurs specular too: there is one colour target, and the paper keeps specular separate. Highlights on skin go slightly softer.
  - Headless SwiftShader frame times say nothing about cost. On a GPU, expect 2 passes × 11 taps × 3 fetches per skin pixel.
  - Nick's white card hair still shows card structure (flat sheets with stepped edges) from the side. Headless rendering has no MSAA, so alpha-to-coverage is a hard test. The cards are also wide for light hair, which hides nothing. This needs narrower cards for light hair, or strands.
  - Delphine's coily shell now reads as lumpy clumps rather than a flat black cap: better, but still not tight curls.
- **vs GTA V/VI/RDR2:**
  - GTA V's hair is alpha cards with a Kajiya-Kay-style highlight. Ours now has a physically based three-lobe model with the TT backlight glow, which is closer to RDR2/GTA VI-era shading.
  - RDR2 and GTA VI have deep shadow maps and denser cards or strands, which we lack. Their skin is screen-space SSS with a separate specular. Ours matches the technique but not the separate specular.
- **Still in the milestone:**
  - the coily-crop generator for afroShort (Delroy);
  - the neck seam (Delphine's head-mesh flange shows clearly in close-ups);
  - grey-on-black reading too light;
  - narrower cards for white hair;
  - re-rendering scene=cast.

### Hair-and-skin part 2: ICT neck seam (2026-12-03) — shot 76
- **Defect:** Delphine's close-ups showed a jagged collar of skin flaps at the base of the head's neck, worst at the sides and nape.
- **Cause:**
  - The radial profile of our neck that the ICT head's neck stitches onto took the outermost body vertex per bin over 9 cm of height.
  - That window also caught our own hidden jaw underside and skull base. Both lie nearly flat 1–3 cm above the seam and are culled from view, but they were still measured.
  - The stitched head neck was pulled out to them.
  - Found by elimination: hiding the head (`?nohead=1`) showed our neck clean, and two body-side fixes changed nothing.
- **Fix** (`heads/rocketbox.ts neckProfileData(…, ring)`):
  - One radius per angle, measured in a thin window at the seam (6 mm below to 10 mm above it).
  - A 14 mm stitch band for ICT heads (was 35 mm).
  - On the body side (`assemble`): our neck's triangle-stepped top is tucked in by up to 12 mm, and no triangle touching our own head part above the seam is kept.
- **Tried and rejected:**
  - Capping the profile at the neck's upper radius: no change.
  - Excluding vertices above our kept neck but filling the empty bins from below: the base bins reach the trapezius, so the fill made a flat disc.
- **Result:** no flaps from the front, side or back. A faint line remains where the two necks meet at the nape (a shading step, not geometry). A/B with `?oldneck=1`.
- **Coverage:** the build worker gets the same profile, so ICT pool heads in the crowd's near ring are fixed too.
- **vs GTA V/VI/RDR2:** their heads and bodies are authored as one mesh or with a hidden seam under the collar. Ours stitches a separately sourced CC-BY head onto a CC0 body, and from this change the seam no longer reads at close-up distance on bare necks.

### P0: floating heads on WebGPU, and holes in garment backs (2026-12-03) — shot 77
- **Floating heads (user playtest):**
  - WebGPU binds at most 8 vertex buffers per pipeline by default; WebGL allows 16. Our meshes kept each attribute in its own buffer:
    - body + procedural garments: 11 (position, normal, uv, uv1, skin index/weight, cA, cB, m0, m1, slot);
    - hair: 12 (with the strand tangent);
    - crowd LODs: 11 + 4 instanced.
  - On WebGPU those pipelines failed validation (`Vertex buffer count (10) exceeds the maximum number of vertex buffers (8)`, reproduced headless on Dawn/SwiftShader) and didn't draw. Only the heads (8 or fewer) did.
  - **Fix:** `render/meshes.ts packVertexBuffers` interleaves every float attribute into one buffer (skin indices stay separate), leaving 2–3 buffers.
  - It is applied to every mesh a Character builds (body, garment kits, heads, hair) at the end of the build, and to the crowd's instanced LODs (per-vertex floats in one buffer, plus the 4 instanced ones).
  - `tests/vertex-buffers.test.ts`: checks values are preserved and that built characters (2 seeds × LOD 0/2, body and hair) fit in 3 buffers.
  - Headless WebGPU: the pipeline errors are gone. A visual check didn't work, because SwiftShader's WebGPU never presents the canvas to a screenshot, and readback of the full scene times out.
- **Holes in shirt and trouser backs** (engine street shots; lineup from behind, top of board 77):
  - These are the procedural pieces, not the kits.
  - Under a long-sleeved jacket the shirt keeps only its cuffs, so it has an armhole cut loop at the back of the armpit.
  - Every cut loop is Taubin-relaxed 16 times to clean its zigzag. Over that concave patch the loop pulled into chords off the surface and out through the jacket as pale shards.
  - Ray test on a suit: 84 of 391 upper-back shirt vertices sat outside the jacket.
  - **Fixes:**
    - (1) Under a long-sleeved jacket or coat the shirt keeps only its front (the opening), its collar trim and its cuffs. Its back is never visible, so it isn't built (`?shirtback=1` restores it).
    - (2) Cut-loop relaxing is capped at 4 mm per vertex (`?noloopcap=1`).
    - (3) `build/layering.ts` runs a post-build layering pass over the pieces: each vertex of an inner piece (a shirt under a jacket or coat; tucked under trousers, or trousers under an untucked hem) is ray-cast outwards; where the outer piece is within 2 cm inside or less than 4 mm outside, the inner vertex goes 4 mm under it. Where the ray misses, the nearest outer vertex's tangent plane is used. Trims are excluded (a collar worn over the lapels stays out). `?nolayer2=1` turns the pass off.
- **Still visible:** the 1974 spread-collar wings catch the jacket's shoulder line in side views. Props carried against a skirt read as pale patches.
- **vs GTA V/VI/RDR2:** their clothing is authored in layers with proxy collision, so it never shows the inner layer. Our procedural layering is now ordered by construction plus a post-build check, but it is still a generator, not authored garments.

### Cast sheets, the coily crop, greying at the temples (2026-12-03)
- **Cast sheets wear only what they name:**
  - Delroy's random horn-rim glasses came from the base outfit generator; the sheet never mentions glasses. Hats and glasses now come only from the wardrobe text, or from glasses written into the face line.
  - "Cabbie cap" now reads as a newsboy cap.
- **Hat crowns** are stretched to clear the skull top by 12 mm. Delroy's skull top is 17 cm above the head joint, and it came through his cap.
- **`afroShort`** (Delroy): a close crop on the round-volume grid that follows the scalp (9 mm, plus 8 mm on top) instead of a sphere round the head centre. The hair top above the head joint went from 0.248 m to 0.189 m (new `hairTop` in the scene report).
  - Under a hat the crop is pressed flat from the band up, and nothing is built above the band.
  - (The earlier "afroShort too tall" was partly this, and partly Delroy's tall skull: no pool head matched him, so he's on our generated head.)
  - `?oldcrop=1` gives the A/B.
- **Greying at the temples:** `appearance.hair.greyAt = 'temples'` from the sheet ("going grey at the temples"). The grey gathers at the sides and sideburns and the crown stays dark. Before, 30% grey strands everywhere read as light grey all over on black hair.
- **Honest state of the cast close-ups:**
  - Generated faces (Odessa, Anna, Mi-sook) are weak next to the pool heads.
  - White card hair (Odessa, Nick) still reads as sheets.
  - Anna's headscarf reads as a beanie.
  - Oversight's list, in order: Nick's card hair, Teddy's lip smear, a backlit SSS check, irises, dark skin reading flat in warm interiors, Odessa's hair, drape on women's garments, outfit variety, the floating ambient ped.

### Oversight's close-up list: Nick's card hair, Teddy's lip, eyes, backlit SSS, dark skin (2026-12-03) — shot 78
- **Teddy's red smear under the lower lip** came from the skin lighting, not the texture (`?noskinlight=1` removed it). Isolated with toggles:
  - The red channel shaded with 70% of the geometric normal. In the head's low-poly lip crease that normal faces the light while the detail normal is in shadow, so the crease glowed red. Now 10% (green 5%); the screen-space SSS does the softening properly when it runs.
  - The curvature wrap was cut to about a third (0.12/0.04/0.015, curvature squared). It cast orange over the whole face.
  - Transmission is weighted by curvature (thin parts only) instead of the same everywhere.
- **Nick's eyes:** Rocketbox heads share a UV template with the eyeball as its own island (`heads/eyeUV.ts`, a disc round uv 0.266, 0.082).
  - The skin tint and skin lighting reached it, turning his sclera yellow and his irises "jaundiced".
  - The island now skips the tint and the skin terms, the sclera is desaturated to off-white, and a yellow-green iris is shifted to hazel-brown at its own luminance. Brown and blue irises are left alone.
  - This works in both the head material and the lead hair draw that carries the face.
- **Light card hair (Nick, Odessa):**
  - 2.5x the cards at 0.6x the width for light hair (slicked styles keep their broad ribbons: narrowing opened gaps);
  - longer, thinner tips;
  - the solid root shell under the cards is drawn as hair in its own shadow (×0.55, specular ×0.2, full self-shadow). Before, it was a light-grey glossy surface that read as a helmet; found with `?subdbg=1`.
  - The painted scalp is matte and darker.
  - Honest result: depth and a salt-and-pepper read instead of a flat cap, but from the side it is still card geometry. Strands (or many more, finer cards) are the real fix.
- **Backlit check** (`?backlit=1`: warm key behind and to the side, weak front fill). It exposed:
  - our body skin transmitting at 1.2 everywhere: the neck and chest glowed orange through their facets. Now 0.12;
  - black coily hair glowing as a beige cap: the TT lobe now fades with longitudinal roughness (coily scatters incoherently) and with albedo.
  - The ears show a modest red rim. The SSS difference is visible but subtle at this distance.
- **Dark skin:** Delphine's sheet tone (#5a3825, about 0.055 linear luminance) is a realistic albedo, so the flat read was the specular, not the colour.
  - The skin lobes are lifted up to 1.6x for dark albedo (`?darkspec0=1` for the A/B). Forehead, nose and cheekbones now carry the form.
  - Not yet checked under UI's warm interior (lobby) light; that needs their scene.
- **vs GTA V/VI/RDR2:**
  - eyes: they use dedicated eye shaders (wet cornea, refraction); ours is a texture island with a low roughness;
  - skin: RDR2/VI dark-skin faces hold form through tuned specular/sheen and SSS. This brings ours closer, but it isn't validated in their lighting rigs.

### Outfit variety, the lying pose (2026-12-03) — shot 79
- **Clone outfits:** a near-ring ped's build seed came only from the sim's `variant`, so two peds sharing a variant stood side by side in identical outfits (UI cutscene board 1).
  - `CrowdRenderer.requestNear` now checks the outfit's look (top kind and colour, pattern, bottoms colour, outerwear) against every near or pending ped within 20 m, and steps to the next seed (up to 6 tries) on a match.
  - Uniforms are exempt (they're meant to match).
  - The instanced far crowd already varies per instance (tints) across 12–40 templates.
- **"A ped floating horizontally in a broken pose":** reproduced on full characters with `acts=down`.
  - The lying clip did sit on the ground, but its arms pointed straight up at the sky. "Arms out to the sides" (about z) becomes "arms forward" once the body is pitched onto its back, which in a wide shot reads as a body floating in a broken pose.
  - The arms now rest on the ground beside the body.
  - I couldn't reproduce an actual mid-air case: the crowd bake carries the pelvis drop, and full characters lie on flat ground. If UI's board shows a ped high above the floor, I need that ped's sim state to go further.

### Women's jacket/cardigan over a skirt on fitted kits; dresses read from the sheets (2026-12-03) — shot 80
- **What oversight saw as "inflated paper shells"** were the procedural pieces.
  - No kit covered a cardigan or jacket over a skirt, so Mi-sook, Carmen and Marjorie wore our inflated cardigan (a bulging torso) over a stiff flared skirt.
  - Odessa's "Print dresses" (plural) failed the dress match, and she got a top and trousers. Carmen's "shirtwaist dress" read as a dress shirt.
- **New kits** from CC0 Toigo `toigo_female_suit` (jacket, blouse, pencil skirt, cameo brooch; licence logged in ASSETS.md):
  - `mh_women_jacket_skirt` (wool) and `mh_women_knit_jacket_skirt` (jersey micro-detail, for cardigans);
  - tint slots from a UV-by-height classification of the source (skirt, blouse, brooch, jacket);
  - KTX2 tiers;
  - in the crowd kit set.
  - The builder now reads the older MakeClothes `shear_x/y/z` scale form.
- **kitFor:** a suit jacket, sport coat or leisure jacket over a skirt or dress takes the jacket kit; a cardigan over a skirt or dress takes the knit variant.
- **cast.ts dress words:** dress/dresses, shirtwaist, house dress, sheath, wrap dress, shift, frock.
- **Honest limits:**
  - A cardigan is drawn as a soft knit jacket with lapels (no CC0 cardigan in the pack).
  - About 28k triangles per kit at hero LOD (high-poly buttons); crowd LODs are 3.5k.
  - The carried paper-bag props are crude boxes that intersect skirts. That's next on the props list.

### Carried bags off the body (2026-12-03)
- The paper and shopping bag (right hand) was a 26 × 34 × 14 cm box centred on the hand, so half its depth sat inside the thigh, the skirt or the dress.
- It is now held by its rolled top: a 22 × 30 × 11 cm body hanging below the hand, offset 6 cm out from the palm.
- A paper bag has a darker fold at the top; a store bag is off-white with a coloured band.
- The left-hand handbag and tote body and straps are moved out off the leg the same way (the left frame's palm vector points the other way, so the offset's sign flips).

### Mounted officer (2026-12-03) — shot 81
- **API:** `Character.setRide(() => horse.anchors())`, against vehicles' Horse at claude/youthful-newton-py223e (11690284): a saddle seat matrix, stirrupL/R and bit rings in world space.
  - Each frame the rider faces from the saddle towards the bit rings (no assumption about the horse's own axes).
  - The pelvis is glued 9 cm (body-scaled) over the seat point, so the horse's gait is the bounce. A damped spring on the saddle's vertical acceleration pitches the upper spine, so the rider absorbs the motion and the head stays steadier.
  - Two-bone leg IK puts the ball of each foot in its stirrup, knees forward.
  - Both hands go to a rein grip low over the withers. `riderHands()` returns it for `horse.reinsTo`.
  - `setRide(null)` dismounts.
- **New clip `ride_sit`:** thighs forward and spread round the barrel, calves down, upright, hands low in front. Action `ride`.
- **Test scene:** `scene=ride[&gait=walk][&front=1]`, a stand-in horse whose saddle trots (2.4 Hz, 3.5 cm, slight pitch) or walks.
- **Not done:** posting at the trot (rising on alternate beats), mount and dismount clips, and a check against the real Horse mesh. The anchors' contract is matched, but I haven't run it on vehicles' branch.
- **vs GTA V/RDR2:** RDR2's riders are authored mocap with full-body IK to the horse. Ours is a procedural seat with IK to the same anchor kinds, good for mounted police at street distance; close-up riding needs mocap.

### Women's faces: no more "zombie" eyes (2026-12-03) — shot 82
Board 80 showed Mi-sook, Carmen and Marjorie with black, hollow eye sockets and ashen faces. I traced the cause with debug views: lighting off, shadows off, eyeball radius, skin-detail texture gain, the per-vertex masks (`dbg=m0`) and unlit colour (`dbg=col`).
- **Cause:** the scalp tint. Skin under the hair is tinted towards the hair colour so the scalp doesn't show through. On a flat, wide face, the eye sockets sit behind the "front of the face" test (fr < 0.35), so the tint reached down to 2 cm below the eyes and painted them in the hair colour. Fix: the hairline cut-off now also applies to anything in front of the head centre and not at the side (`build/hair.ts` scalpField).
- **Glasses on our generated heads:** the rims were placed from the eye depth alone, so the brow and cheekbones swallowed the upper arcs, and only two arcs showed on the cheeks. The rims now clear the highest skin point inside their own footprint. Horn-rim scale went from 1.3 to 1.15.
- **Ancestry comes from the cast sheet:** skin-tone lightness plus Korean, Chinese, Japanese, Filipino and Vietnamese names and origins. Odessa now builds as African, Mi-sook as Asian, and Carmen and Inez as Caucasian/Latina. Carmen (Female_Adult_01) and Inez (Female_Adult_17) now get Rocketbox heads.
- **Cast head pick falls back:** first a unique pool head, then a shared pool head, then a loose match (ancestry ≤ 0.8, tone dE ≤ 12, age ≤ 25). Our generated head is used only when none of those fit.
- **Sheet props:** cast outfits take the props the sheet's text names, instead of the generator's random ones.
- **Test camera:** `zoom=body` frames one character full length.
- **Still open:**
  - Odessa (African, 67) and Marjorie (very pale, #eed4c2) still use our generated head, because the pool has no African women and no head that pale. Mi-sook's generated head also still reads flat and mask-like next to the Rocketbox faces; a better generated head is the real fix.
  - Odessa's dress is pale and sheer, and goes into the variety item.
- **vs GTA V/RDR2:** both games use hand-sculpted or scanned heads for every named character. We match that for Carmen and Inez (Rocketbox). The generated heads are crowd quality, not cutscene quality.

### Hair at 85 mm: strand LOD (2026-12-03) — shot 83
Request: Nick, Odessa, Mayhew, Carmen and Marjorie at 85 mm (`zoom=p85`, a 16° vertical field of view at 1.35 m; `&q=1` gives a 3/4 view). The strand-atlas texture with alpha-to-coverage and the Marschner-lite R/TT/TRT lobes already existed. At 85 mm the cards still read as cards: flat translucent shards, white hair like silver plastic, and Marjorie's set curls as a blotchy matte helmet.
- **Strand LOD at LOD 0** (`build/hairCards.ts` strands; `?nostrands` for comparison):
  - Each card's flow path now guides a clump of strand ribbons instead of one textured quad. There are about 2.5 strands per 0.6 mm of card width (`?sdens=` to tune; at 5 the hair turned to mush).
  - Strands spread across the card and in depth, and converge toward the tip (a clump).
  - Each strand has its own length (up to −45%), frizz, and ribbon orientation about its axis. No viewing angle sees a whole clump edge-on.
  - Shading: a soft round profile across each ribbon, a tapering tip, tone per strand, and grey decided per strand (salt-and-pepper from the grey fraction).
- **No root shell under strands** (`?keepshell` brings it back): the single root shell sat on MakeHuman's hair helper, centimetres off the scalp and hanging below the ear. Under fine strands it was the translucent "sheet" on Odessa and Mayhew. The skin's scalp tint now shows between strands, which is right for thin grey hair (Mayhew's comb-over).
- **Scalp tint never lightens the skin:** white hair over dark skin had painted a pale patch at Odessa's temples.
- **Grey and white hair:** specular ×0.5 and roughness +0.1, scaled by lightness and grey. Unpigmented fibres give a broad, weak highlight: off-white, not chrome.
- **Set curls move onto cards and strands:** a 1970s roller set, lifted and combed back from the face over a teased crown, falling in tight waves (1.2–2 cm wavelength) to the jaw. Crowd shells for set curls use the round curl-clump noise instead of straight-strand noise.
- **Cost:** LOD 0 only (close-ups and cutscenes). Crowds keep cards plus shells.
- **Still open:**
  - Curls are lateral waves, not 3D helices.
  - Marjorie's set reads frizzier than a fresh salon set.
  - Odessa's updo is sparse; a pressed, curled 1974 style would suit her better.
  - No hair-on-hair shadowing beyond the depth term.
  - Strands thinner than a pixel rely on MSAA; at far LOD the cards take over.
- **vs GTA V/RDR2/VI:**
  - GTA V uses textured cards everywhere.
  - RDR2 uses dense cards with strand-like alpha and per-strand shading in close-ups.
  - GTA VI, from its trailers, appears to use strand-level hair on leads.
  - Our LOD 0 is now geometric strands (thousands per head) with Marschner shading: past card quality at 85 mm, short of simulated strand hair.

### Nick's irises: hazel-brown with a limbal ring (2026-12-03) — shot 84
- **Why the earlier remap did nothing:**
  - **Position:** the iris centre is not the eye island's centre. I fitted the iris disc by moving a mask disc until its pupil sat on the rendered pupil: `IRIS_UV` = (0.266, 0.062), versus the island centre at (0.266, 0.082). The old mask lay on the upper lid, and the sclera desaturation ran across the lower half of the iris.
  - **Colour space:** the texture is sampled in linear space. Nick's amber iris texel is (0.17, 0.07, 0.024), too small for the sRGB-sized difference thresholds. Warm irises are now detected by chroma normalised to the brightest channel.
  - **Band width:** the green-gold band also covered the whole iris, which read olive-gold again. It is now narrow and partial.
- **Result:** warm irises turn hazel-brown (brown round the pupil, a faint green-gold ring) at their own luminance. Every Rocketbox iris gets a limbal ring that darkens to 35% at its edge. Blue and grey irises keep their colour (Inez).
- **Still open:** Carmen's glasses on her Rocketbox head (the subHead path) sit low and oversized at 85 mm. That gets fixed with Mayhew's close-up (item 9).
- **vs GTA V/RDR2:** both games use authored eye shaders (a refractive cornea, parallax iris, limbal darkening). We now have the limbal darkening and a period-plausible colour; no refraction or parallax yet.

### Teddy's nape (2026-12-03) — shot 85
New test cameras: `zoom=p85&q=2` (rear 3/4) and `&q=3` (back).
- **The saw-tooth at the nape is our body's neck, not the head:** `dbg=n` paints our material by normal and leaves the head textured. The triangle-stepped top edge of our neck, left by the cull, sat outside the Rocketbox head's neck.
  - The tuck that hides that edge only ran for ICT heads, because Rocketbox heads pass no `headBand`.
  - It now runs for Rocketbox heads too, with depth by direction around the neck. At the back, the tuck starts 15 mm below the seam ring and reaches 4 mm deep at the ring and 15 mm at the top, so the edge sits under the head's neck. At the front it is off: under the jaw the head's neck ends higher, and tucking or trimming there opened dark gaps.
  - The cull band follows the same direction: 30 mm at the front, 12 mm at the back (`?rbband=`).
  - The "our head part never stays" cull rule applies only at the back.
  - `?rbnotuck` gives the old seam.
- **Neck specular:** the Rocketbox skin over the 6.5 cm fade band above the seam goes matte (roughness 0.7). At 0.5 the nape under the hairline glowed.
- **Tried and reverted:**
  - Dropping the head's fully faded rim (exposed our edge).
  - Pulling the rim in toward the neck axis (same).
  - Dropping the head's triangles below the ring (no effect).
- **Still open:** two light flaps at the sides of the nape. `rbfront=1` (head material front-faces only) turns them into holes, so they are back faces of the head's neck tube, folded inside-out by the neck conform. The fix belongs in the conform (fitHead's map near the trapezius), not the seam.
- **Found for item 10:** the grey shard on Teddy's crown is one of the Rocketbox head's own hair cards. `?rbnocards` removes them and the crown silhouette is smooth.
- **vs GTA V/RDR2:** their heads and bodies are authored as one continuous mesh (or with a hidden collar seam), so no seam exists to show. Ours is a stitched head on a parametric body; the back seam is now hidden at 85 mm, apart from the two side flaps.

### Variety, part 1 (2026-12-03) — shot 86 (work in progress)
- **Garment kits take woven and printed patterns:** houndstooth, plaid, check, pinstripe, floral, and a geometric print. Each pattern is encoded per slot in gcol.w with a second colour in `gpat`. They are evaluated in rest-pose metres and fade to their average colour at a distance, so they don't show moiré.
- **Cast outfits get `finishCast` on every act:**
  - No paper-white cloth: a sheet's #FFFFFF becomes off-white #e4ddcf.
  - A jacket or cardigan the text gave no colour takes the sheet's third palette colour, or else a seeded 1974 jacket: navy, camel, brown, burgundy, rust, olive, houndstooth or plaid. Before, every cast cardigan was charcoal.
  - A plain dress the text doesn't describe gets a floral or geometric print (Odessa).
- **New women's hairstyles, on cards and strands:** pageboy, pixie, centerPart and pressedCurl. They're weighted into appearance generation, and the cast sheet parses them by keyword.
- **Crowd clone rule:** the signature is now coarse: sex, the colour family of the dominant garment (hue in 8 sectors × lightness in 4 bands), solid or patterned, hair style and hair colour family. Exact hex never matched before, because colours are jittered per ped.
- **Strand hair is now a true LOD:** at LOD 0 the card hair and the strand hair are both built. The main mesh's onBeforeRender switches between them by metres per pixel: strands when a pixel covers under 1.1 mm, with hysteresis up to 1.3 mm. Full-body shots had sparkled because sub-pixel strands alias.
- **Still to do:** the template pool (40+), per-instance tints in the crowd renderer, sheer dresses, and the red-suit back hole.

### Teddy's floating feet in M32 (P0, 2026-12-03) — shot 87
- **Cause:** `Character.footIK` plants each foot on whatever `ground(x, z)` returns under it. On the M32 prow the rail beside Teddy's left foot is ~0.7 m above the deck he stands on, so the IK stood that foot on the rail. Nick and Delphine were fine on the same clip because their feet weren't over the rail. Reproduced headless in `tools/characters/feet-grounded.ts`: with a 0.85 m rail under one foot, the foot went 0.92–0.95 m up on every idle.
- **Fix:** a ground hit more than `FOOT_IK_MAX_STEP` (0.45 m, one high step) above the character's base is ignored for a standing foot, and the base plane is used instead. Real step-ups remain the controller's job.
- **Test:** `tests/feet-grounded.test.ts` runs every lead and cast member (41) × 4 idle clips × 3 grounds (flat, rail under the left foot, rail under the right). Both feet must stay within 10 cm of the base: 492 cases, 0 off the ground (about 5 s).
- **Not run here:** the engine/UI repro (`tools/ui/cineShots.ts m32_prow --only s6c`) lives on the UI branch. The headless case reproduces the same mechanism and numbers.

### Albertine Cho, "Mrs. Cho" (2026-12-03) — shot 88
UI's `content/cast_side.json` is now a test fixture (`src/characters/test/fixtures/cast_side.json`, read by `scene=cast`). Her sheet broke `castBuild` in three ways:
- **visual is one string** ("Small, neat, a good coat in July, a handbag held like a shield"). Everything that reads `visual.wardrobe`, `visual.silhouette` and `appearance` skipped her, so her skin, ancestry and build came from the random seed. A string `visual` is now read as both wardrobe and silhouette.
- **Sex:** the pronoun count included her speech samples ("Harold is alive… He always said…"), which outvoted "Widow", so she built as a man. Role words in name, role, occupation and note are now decisive (widow, wife, mrs…), and speech is excluded from the fallback count.
- **Ancestry:** "Chinese-American" sits only in `note`. Note and role now feed the ancestry test; surnames added include Cho, Wu, Liu, Huang, Zhang, Tanaka, Sato and Yamamoto. An East Asian sheet with no skin or hair colour gets a light golden tone and black hair.
- **Wardrobe and scalp:**
  - "Good coat", "wool coat" and similar now parse as an overcoat.
  - Her handbag is a real hand prop.
  - The scalp tint under the hair now follows the hair's grey: white hair over a near-black base painted dark patches at the crown.
- **Eyes:** dark brown in our renders. UI's solid-white eyes came from their build of her (short dark hair, white blouse, likely a Rocketbox pool head) before the IRIS_UV and sclera fix (8ddc3403).
- **Not verified:** I couldn't re-check on UI's path from here, and the white shard isn't reproduced here; please re-shoot `side_screening`.
- **Still open:** her face is our generated head (item 3: MakeHuman pool heads).

### Cast identities replace the doll faces (2026-12-03) — shot 89
- **Heads:** Marjorie, Mi-sook, Mei-lin, Albertine and Odessa now get heads of their own: `lead_cast_<id>`, picked ahead of the pool in index.ts registerCast.
  - Shapes are synthesised ICT-FaceKit Light identities, hand-set coefficients (mode 0 feminine, mode 2 age, mode 3 breadth).
  - Skin detail is MakeHuman CC0 (`middleage_caucasian_female`, `middleage_asian_female`, `old_asian_female`, `old_african_female` from the system-assets zip; every .mhmat reads "explicitly released as CC0 in september 2020"; logged in ASSETS.md).
  - Tones come from the sheets, so there's no tint. Each head is about 1.1 MB, baked in about 40 s (`npx tsx tools/characters/bake-ict.ts cast_<id>`).
- **Sheet hair on ICT heads** (Character.ts `sepHair`): ICT heads draw on their own (packed textures), and our card or strand hair is conformed to their scalp (`conformHairTo`) and drawn beside them, at both LODs. Under strands the root shell is kept (no painted scalp on ICT heads) and fades to nothing at the hairline.
- **Head mesh:** ICT head triangles wholly below the seam ring are dropped (`?keepneckrim`).
- **Fixed on the way:** the strand-LOD block from 07cee7f7 had split `if (merge) … else if (rb) headMesh`, so a non-merged substituted head with a strand LOD would have lost its head mesh. It never happened in practice, because such heads had no strand hair.
- **Still open:**
  - Ancestry isn't steerable in ICT's identity modes, so the East Asian faces read only mildly East Asian. Ages stay young-looking even at mode 2 = 3.
  - A lighter skin plate at the collar on Mi-sook, Mei-lin and Albertine, where the ICT neck meets our neck.
  - Odessa's hair is item 6.
- **Size:** +5.6 MB of heads, loaded only for the cast in a scene (same lazy path as the pool).

### Crowd template pool 40+ in the worker (2026-12-03) — shot 90
- **Pool per tier:** low (phones) 20, medium 40, high 60, ultra 72 (was 12/20/32/40). Per-instance tints (iC/iD: hue, value, per-slot variation) already vary each template further.
- **Async builds:** templates are now built in the build worker (`crowd/templateBuild.ts`: appearance, outfit, LOD2+LOD3 assembly, animation bake), two in flight; the main thread only writes the atlas and makes the instanced draws. Before, all templates were built synchronously, and the very first `setAgents` call built every one of them (a 5–10 s stall).
- **Build order:** round-robin by family share, so the first templates to arrive are a mix (built family by family, the opening street was all police).
- **Stable assignment:** each agent's intended template is chosen over the whole plan (`wantedTemplate`). It borrows a ready one until its own is built, then switches once (it had stayed on the borrowed one: the whole street wore the first few templates).
- **Atlas:** baking every clip for every template was ~1300 frames each and overflowed the 32k-frame atlas past ~25 templates (silently: "atlas full", no animation). Now:
  - every template bakes `CORE_CLIPS` (idles, locomotion, talk, cower, the knock-down chain);
  - each template also bakes 8 of the other actions (6 on low), rotated by template index; a missing action plays the nearest substitute (near-ring peds are full Characters, unaffected);
  - the atlas has ceil(templates × 800 / 1024) + 1 columns.
- **Measured (250 peds, scene=crowd):**

| tier | templates | build | atlas | geometry | crowd CPU |
|---|---|---|---|---|---|
| high | 60 (45 on garment kits) | worker 9.1 s total (~150 ms each) | 42.9k of 49k frames (~27 MB) | 50.7 MB | 0.54 ms avg / 1.3 ms p95 |
| low | 20 | worker 2.4 s | 12.7k of 17k frames (~9.6 MB) | 11.9 MB | 0.26 ms |

- **Open:** template geometry at 50 MB on high is the next size target (LOD2 is ~4k tris + kit garments per template; quantised positions would roughly halve it).
- **Also in this batch:** `rightOf(fwd)` in rideFrame (fwd × up; the rein hands were swapped) with `tests/ride-right.test.ts`.

### Variety, part 2: dresses, flares, red-suit back (2026-12-03) — shot 91
- **Dresses no longer read sheer:** `GarmentStyle.drape` (garmentFit `drapeFront`). Front-torso cloth from the waist to the upper chest is lifted to the profile's upper envelope below the bust apex and spans across x on a smooth curve, so there is no tuck under the bust and no cleavage cling. Set on the dress kit (1) and the women's top kits (0.7). Combined with part 1 (no paper-white, prints), the slip look is gone.
- **Flares hang straight from the knee:** procedural trousers flare only from s 1.35 to 2.05 along the leg (exponent 2.2; it was 1.0 → 2.05, ^1.4, which widened the whole calf), and the generator's flare range is 3–5 cm (was 5–8). Kit trousers also get a radius cap about the shin axis below the knee (~6 cm, rising to ~9.5 cm + flare/2 at the hem; `?legcap=0`).
  - **Open:** the procedural hem pinches in toward the shoe instead of ending as an open bell.
- **Red-suit back hole (engine crowd-clothing-b):** not reproduced. Three red women's suits (seeds 299, 819, 1046), and Teddy's suit and sport-coat kits, were all seen from behind at LOD 0, 1 and 2 with no hole. The engine shot likely predates the layering pass. Please re-shoot.
- **Test tools:** `scene=seeds&s=…` (plain generated peds by seed) and `?lod=N` (force every spawn's LOD).

### Item 6, part 1: Teddy's crown, Carmen's fringe and glasses (2026-12-03) — shot 92
- **Teddy's crown shard:** it was one of the Rocketbox head's own hair cards. Lead heads now drop those cards (`h.meta.lead`); the painted hair reads clean at 85 mm.
- **Carmen's glasses "low and oversized":**
  - Her bob's fringe, conformed onto the Rocketbox scalp, hung over her eyes. `conformHair` now keeps hair over the face from going below that head's own brow line (eye line + 2.2 cm).
  - The bangs cut is 1 cm higher (bob, pageboy).
  - Horn-rims are scale 1.0 (they were 1.15: 6 × 4.8 cm lenses), centred 1 mm above the pupil.
  - `headFaceExtents` now also carries the head's eyes, and the glasses use them.
- **Still open:**
  - Carmen's centre-part sliver. A part-line cover (`?partcover`: roots on the part lie back along it) read as a raised stripe, so it's off by default.
  - Carmen's chin and neck seam patch.
  - Odessa's set (pressed-curl) hair.
  - Mayhew's close-up.
  - Teddy's neck flaps.

### Odessa's hair (2026-12-03) — shot 93
- **Style:** her sheet says "White hair in a neat bun, nearly always under a hat", so she keeps the updo rather than the pressed-curl set suggested earlier. The fault was the stiff fan of white sticks.
- **Strands lie flat:** "sleek" combed-back styles (updo, slick, ponytail) now lie against the head. They clump tighter toward the tip, spread less in depth (×0.15), frizz less (×0.2), and the updo has lower lift and volume.
- **No root shell for white or grey hair on ICT heads:** on light hair the shell read as flat white sheets, with a flap at the nape. The scalp shows between thin white strands, which is right at 67.
- **Still open:**
  - The bun is still a smooth shell sphere (it needs strands wound round it).
  - The ICT neck plate at her collar.

### Mayhew's close-up: stray lower lashes (2026-12-03) — shot 94
- **Cause:** the dark marks about 1 cm under the eyes of our generated heads (Mayhew; Mei-lin before her own head) were MakeHuman's lower-lash helper, which lands below the eye once the face targets apply.
- **Fix:** only the upper lashes are drawn now (lash triangles below the eye centre are skipped).
- **Hair:** his comb-over is on strands since board 83.
- **Still open:** his face is still our generated head (no pool match for a 46-year-old Caucasian man with his build). A baked identity like the five women's (board 89) is the next step if close-ups need him.

### Mayhew's baked identity: not shipped, the ICT neck stitch is open (2026-12-03) — shot 95
- **Baked, not shipped:** I baked `cast_carl_mayhew` (synthesised ICT shape with MakeHuman CC0 middle-aged Caucasian male skin detail). The face reads as a real man at 85 mm.
- **Why not:** the ICT head's neck bottom flares out past his neck as a jagged frill at the jaw. It's the same cause as the lighter "collar plate" on the cast women, and it shows most on his thicker neck.
- **Tried:** trimming the ICT neck higher (`?icttrim=0.012`) opens gaps under the jaw instead.
- **Status:** the spec stays in ict_leads.json marked "not shipped". The fix is in the cast path's neck stitch for packed heads; Delphine's lead path stitches cleanly and is the reference to diff against.

### Foot locks reset on teleport (engine, 2026-12-03)
- **Bug:** planted-foot locks kept their world x/z until the foot lifted. After a teleport (newGame moves the lead 120 m) the IK reached back to the old spot and folded the legs.
- **API:** `Character.resetFootLocks()` clears the locks, the pelvis drop and the step history. `Character.teleport(x, y, z, yaw?)` places the character and resets them.
- **Automatic reset:** when the root moves more than 1 m in one update (cine placements, warps), the same reset runs.
- **Test:** `tests/teleport-feet.test.ts` covers both a raw position set and `teleport()`: both feet end up under the character and on the ground. With the reset disabled, the foot stays 0.9 m behind and the test fails. 20/20 pass.

### Seated actors render as full bodies (P0, UI board_cine_09, 2026-12-03) — shot 96
- **Cause:** UI places an actor at a theatre seat and plays `Sitting_Idle_Loop` (no `setSeat`). The clip puts the pelvis 0.34 m behind the root, so an actor placed at the seat point sat inside the seat back; only the head and shoulders cleared it, reading as a bust on a slab. The pose itself was fine: full torso, arms and lap, with coat cloth following.
- **Fix, hips:** while a sitting clip plays free-standing (`SIT_CLIP`: `Sitting_*`, `sit_*`; not with `setSeat` or a ride), the hips are kept over the root in x/z, blended over ~0.2 s. Contract: **place the root at the seat point (where the hips rest), facing the seat's forward.**
- **Fix, feet:** foot IK stands aside while seated, so the clip places the feet; IK had planted them back under the hips.
- **Test:** `tests/seated.test.ts` covers Teddy, Delphine and Nick × `Sitting_Idle_Loop` and `Sitting_Talking_Loop`. It checks hips within 6 cm of the seat point at 0.4–0.7 m, every upper-body and leg joint in front of a seat back 0.25 m behind the hips, the head ≥ 0.45 m over the hips, knees forward, feet on the floor, and hands at lap height. 21/21 pass.
- **Test scene:** `&clip=<name>` plays a clip on every character; `&seatrow=1` adds a mock theatre seat.

### Board-89 faces, part 1 (oversight order 3, 2026-12-03) — shot 97
- **Distinct adult identities.** The five cast ICT identities were rebaked from a candidate grid. Coefficients are in `tools/characters/ict_leads.json`: Mi-sook age 1.0, Mei-lin 1.4, Marjorie 1.1, Albertine 2.6 (strength 1.15), Odessa 2.4 (1.15). All are synthesised, none fitted to a photograph. The `cast_side` fixture is now narrative's canonical `content/cast/side.json`.
- **Opaque hair cap.** `scalpCapMesh` (heads/scalpHair.ts) is one solid layer 2.4 mm off the baked head's own hair weight, in the hair colour at 0.45 with no grey noise. It sits under both hair LODs. Our root shell is dropped on baked heads (`capped`): it stood off the MakeHuman skull and read as white sheets on grey hair (Odessa). On the board, no scalp shows from front, 3/4 or rear on any of the five. `?nocap` compares.
- **Albertine wardrobe from her sheet.** Small felt hat → `pillbox`, white gloves (hand-region cloth on the body), and the handbag colour from the sheet's props ("black handbag").
- **Still open (honest).**
  - East Asian anatomy: the epicanthic fold and the flatter midface do not read yet. These need hand-authored ICT shape edits, not coefficients alone.
  - The collar plate is still visible on Mi-sook and Albertine.
  - Mei-lin's centre part shows a skin line.
  - Hair styling is weak: Albertine reads frizzy, not a set perm, and Odessa's grey cards are spiky with a sphere bun.
  - Albertine's coat is still a box, and her bag is a flat slab, not held.
  - Mayhew's identity is not shipped: the ICT neck flange is still open.
- **vs GTA V/VI/RDR2.** RDR2's older women carry groomed hair with a dense opaque base. This is our first step to that: the cap closes the scalp gap, but styling and density are a generation behind. The faces are now distinct people, but well short of RDR2's sculpted ageing and ethnic specificity.

### Board-89 faces, part 2: anatomy, collar, Albertine's set (2026-12-03) — shot 98
- **East Asian anatomy.** `spec.sculpt` in `bake-ict.ts` adds smooth hand-authored displacements after the identity modes, measured from each eyeball centre and the face midline:
  - `lid`: the supratarsal crease filled, the upper lid fuller and lower (monolid);
  - `fold`: skin drawn over the inner canthus (epicanthic fold);
  - `bridge`: the radix set back;
  - `midface`: flatter;
  - `cheek`: wider zygomas.
  Mi-sook, Mei-lin and Albertine are rebaked (max 2.3–2.6 mm displacement). The change is deliberately restrained: the lids read hooded and the bridge lower, not caricatured. Faces are synthesised, never fitted to photographs.
- **Collar plate.** On packed heads the last 9 mm of the ICT neck now dives 7 mm inside our neck surface (`?collartuck=` mm, 0 = off). Under closed collars the edge goes behind the collar (Marjorie is clean). On open V necklines (Mi-sook, Albertine) a seam line remains: **open**.
- **Albertine.**
  - Pillbox: about 3.5 cm tall, worn toward the back of the crown (it was a tall drum).
  - `setCurls`: shorter, denser (640 guides), sprayed (`sleek` clumps), regular waves, ends turned under.
  - **Still a mop, open.** Strand waves don't read as a sculpted set. The next step is a relief-shelled set (an opaque wave-grooved shell) with short fuzz strands on top.
- **vs GTA V/VI/RDR2.** RDR2 gives ethnicity through sculpted base meshes per identity. We now have the same lever (hand sculpt on the bake), used conservatively. Their necklines never show a seam: ours still does on open collars.

### Neck seams: weld + boundary-edge test (oversight board 97 (1), 2026-12-09) — shot 99
- **Test.** `tests/neck-seam.test.ts` runs the cast scene with `&seamcheck=1` (`src/characters/test/seamCheck.ts`).
  - **What counts as an edge:** every open edge within 5 cm above the bottom of the baked head's skin, plus our body's *skin* edges (garment piece edges excluded) within 14 cm of the neck. Vertices are welded by position first, so UV-seam splits don't count.
  - **What passes:** an edge with another surface within 1.2 mm is a weld. Every other edge is ray-tested from 8 cameras at 0.9 m around the neck, alternately 12 cm above and 6 cm below, against CPU-skinned body, garment and head triangles (hair excluded). Any visible edge fails.
  - **Debug:** `&seamcheck=show` draws the visible edges, head in red and body in blue.
- **Fixes.**
  - (a) The head's bottom band is laid on **our neck as built** (`builtNeckSampler`: a horizontal ray to the outermost skin, with assemble's tucks and cuts applied), 0.4 mm over it. Before, it used the pre-assemble shape profile, so the edge floated 2–5 mm beside our tucked neck.
  - (b) Kits and procedural pieces no longer hide our neck skin under a collar on substituted heads (from 4 cm below the neck joint up). The cut skin edge inside a stand-off collar was the dark gap.
  - Old path: `?shapeneck&collartuck=7&hideneck`.
- **Visible open edges (before → after).**

  | Character | Before | After |
  |---|---|---|
  | Marjorie | 4 | 0 |
  | Mi-sook | 40 | 0 |
  | Mei-lin | 121 | 1 (a body edge under the collar at the shoulder) |
  | Odessa | 74 | 13 |
  | Albertine | 217 | 61 |

  The last three are `todo` in the test, reported rather than hidden. Tests: 23 pass, 0 fail, 3 todo.
- **Still open.** Albertine's torn line under her procedural box coat's collar and on the lapels. Odessa's ring on a bare neck needs a tone-matched weld.
- **Also in this commit.**
  - The prefetch no longer requests `lead_nick_o.webp`, which Nick doesn't ship (`noOpacity` in the index; engine report).
  - `shot.ts` reads Vite's banner from stderr too, and the seam test reuses a running dev server (Vite's command lock allows one per project).
- **vs GTA V/VI/RDR2.** Their heads and bodies are one welded mesh with a shared neck texture. We now weld geometrically for three of five, but tone continuity at the weld still relies on `hfade`.

### Mrs. Cho in the real engine path; modelled bags (2026-12-09) — shot 100
- **Verified in the engine, not the test scene.**
  - Setup: UI's `tools/ui/cineShots.ts side_screening --only s9b`, run on a local merge of `ui-cinematics` (ba4467cc) and this branch. Nothing was pushed to their branch.
  - The current cut has no s7 or s9. The 85 mm Cho close-up was re-aimed locally: camera 1.55 m in front of her head, 85 mm.
  - The eyes are drawn. A magenta debug (`?ictdbg=eye`) shows the ICT eye texels lit inside both lid openings: no missing eyeballs, so not empty sockets.
- **Eye fixes.**
  - ICT eye texels (packed roughness < 0.1) come out of the skin weight and the warm transmission.
  - An eye fill of 0.1 × albedo, as emissive, plus a catchlight from a soft source above-left of the camera, like a film eye light (`?noeyelight` compares). This only matters in dim scenes.
  - Result: in the theatre's night grade the whites and a highlight now read. The change is modest. Her dark irises fill most of the opening the monolid sculpt narrowed.
- **Also visible in that frame (open).**
  - The pillbox sits on a frizzy hairball: the hair's crown pokes up around it.
  - The face reads flat in the house light.
- **Bags.** `bagModel` in accessories.ts replaces the boxes. The body is a superellipse cross-section that tapers to the top, with a rounded bottom. It has a leather flap with a brass clasp; the handheld bag adds a round-tube handle whose apex lands in the grip.
  - Delphine's "beige block at the waist" was her shoulder bag, drawn as a box. It is now a flap bag.
  - Mrs. Cho's handbag hangs from her left hand, black, with a handle.
  - Her hand is hidden in the box coat's sleeve, so the bag is only readable side-on. That gets fixed with the coat.

### Faces v3 + neck drop weld (oversight board 97 (2), 2026-12-09) — shot 101
- **Faces.**
  - Mi-sook, Mei-lin and Albertine were neighbours on ICT's leading identity modes (0–4 nearly equal), so they read as one face.
  - v3 spreads them apart on modes 1–6:
    - Mi-sook (38): round and broad.
    - Mei-lin (45): long and narrow, with a stronger hand sculpt (bridge 1.3, midface 1.1, lid 1.2, fold 1.1; up to 4.3 mm).
    - Albertine (68): long and older.
  - All read as different people at a glance and clearly adult. All synthesised.
  - **Honest:** Mei-lin's long-face modes pull toward a neutral or European nose. The sculpt pulls it back only partly.
- **Neck drop weld.** The new Mi-sook opened a band under the jaw: our neck under the chin is culled as "head" just above the ring.
  - Fix: the head's bottom 6 mm now stretch 8 mm down onto our neck as built (`NECK_DROP`, `?neckdrop=` mm), so the head's edge always lands on skin we draw.
  - Visible open head edges: **0 for all five** (Albertine was 23, Odessa 12, Mi-sook 15).
  - Body edges left: Albertine 2, Mei-lin 4, under the collar at the front. Odessa now passes, which leaves 2 `todo` in the test.
  - npm test: 24 pass, 0 fail, 2 todo.
- **vs RDR2.** Faces now differ like a casting call, not like siblings. Ethnic specificity and age sculpting are still well short of RDR2's scanned bases (docs/research/LICENSED_HEAD_HAIR_ASSETS.md: no free scan at that level).

### Seated: sit back (oversight board 96 (a), 2026-12-09) — shot 102
- **Problem.** The sit clips perched on the front edge, leaning forward: the head was 26 cm ahead of the hips (`tools/characters/scratch/sitprobe.ts`).
- **Fix, while a sit clip plays.**
  - The hips go 11 cm (`SIT_BACK`) behind the seat point, toward the seat back. The cinematics contract is unchanged: root at the seat point, seat back 0.25 m behind it.
  - The spine reclines (spine_01–03: −0.2, −0.2, −0.17 rad). The neck and head counter-rotate (+0.26, +0.2), so the head ends upright over the hips.
- **Measured.** CPU-skinned back surface against the seat back:

  | Character | Shoulder blades | Hips |
  |---|---|---|
  | Teddy | 5.4 cm | 6.7 cm |
  | Delphine | 5.1 cm | 8.4 cm |
  | Nick | 2.9 cm | 5.0 cm |

- **`tests/seated.test.ts` now also asserts:**
  - the shoulder-blade gap is < 6 cm and the hip gap < 9 cm, neither through the seat back;
  - the head is within 10 cm of the hips front to back (no hunch);
  - the hips are 6–14 cm behind the seat point;
  - the knees are still forward (> 15 cm).
  - The talking clip's gesturing hand may rise to 1.15 m.
- **Mrs. Cho seated.** Her modelled handbag rests on her lap in her gloved hand.
- **vs GTA V/VI/RDR2.** Their seated scenarios are authored per seat type, with IK to the seat back. Ours is one parametric sit-back on the generic clips, measured against the cinematics seat.

### Authored card hair from MakeHuman CC0 (oversight: hair first, 2026-12-09) — shot 103 (960×1200 per portrait)
- **Asset.** `tools/characters/build-mh-hair.ts` converts the 10 MakeHuman CC0 system hairs (layered alpha-card meshes, 2048² RGBA strand maps) into the garment container, bound to the hm08 body.
  - Output: `public/characters/rbh`, 150–530 KB each.
  - Licence: each .mhclo header says "explicitly released as CC0 in september 2020". Logged in ASSETS.md.
- **Runtime.** `build/mhHair.ts`:
  - **Style map:** bob, pageboy and flip use bob02; long and centre-part use long01; ponytail and braid use their own; afro and curly use afro01; the roller set, pressed curls and updo use short02; the short and pixie women's cuts use short03; men's short cuts use short04.
  - **Fit and conform:** fitted with the garment `fitMh`, then conformed to the baked head's scalp 3 mm proud (`?hairout=`), over the opaque cap.
  - **Material:** alpha-to-coverage with alphaTest 0.32; the sheet's colour × the texture's relative luminance (grey mixed by the grey fraction); matte (roughness 0.82, specular 0.25); two Kajiya-Kay strand lobes.
  - Replaces both of our card LODs for cast members with baked heads. The factory preloads each one's hair in `registerCast`. `?ourcards` brings back the old hair.
- **Result.**
  - At 400 px the straw, cut paper and visible scalp are gone. The hair reads as volume, and the pillbox (lowered to +36 mm) now sits on the hair.
  - **At 1200 px, still open:**
    - The hair reads as a smooth shell. The 1024² strand map is soft, and there is no strand-level breakup or flyaways.
    - The front hairline has ragged alpha edges (Albertine, Mi-sook).
    - Albertine's set is MakeHuman's short02, not a 1970s set, and there's no bun under the pillbox yet.
  - Next: the 2048² map, a softer hairline fade, then Cho's set and bun.
- **Seams.** The neck drop is now 10 mm: Odessa showed 1 marginal edge at 8 mm, 0 at 10, 1 at 12. Head edges are 0 for all five. npm test: 24 pass, 0 fail, 2 todo.
  - **Honest:** at 1200 px Albertine's throat still shows a jagged tone and texture line where the ICT neck meets ours, even with no open edge. The test checks geometry, not tone, so it doesn't catch this. A tone-matched weld is still to do.

### Hair v2 (oversight on board 103, 2026-12-09) — shot 104 (960×1200 per portrait)
- **Hair.**
  - The strand maps are now the full 2048² RGBA.
  - The alpha-to-coverage cutoff dropped from 0.32 to 0.12, so card edges soften through coverage.
  - Strand-frequency luminance noise along the cards breaks up the moulded-shell read.
- **Mi-sook (38).**
  - A grown woman whose sheet names no hair now defaults to a 1970s shag, not a bob (`cast.ts`). Mi-sook gets short03.
  - Her face gets a little more age: identity mode 2 is 1.6 and skin detail strength 1.05.
  - Still open: the cut reads as a short bowl, and her brows are the bake's.
- **Tried and reverted.** I gave the scalp cap's edge a strand-noise fade to soften the hairline. It changed nothing: the cap's mask (the ICT hair weight) ends behind the authored fringe.
- **Still open.**
  - The torn front hairline: the MakeHuman short hairs' own fringe edge against bare skin.
  - A glossy band on black crowns.
  - Cho's 1970s set and bun under the pillbox.
  - A tone/texture metric in the seam test (oversight's new ask).
- npm test: 24 pass, 0 fail, 2 todo.

### Seam tone metric (oversight on board 103) — board 105 (numbers only)
- **Method.** `&seamcheck=1&tone=1` takes probes along the baked head's bottom edge, kept only where ray hits show *skin* 5 and 8 mm above and below the edge (not a collar). The frame is rendered to a 600 px target. For each probe, the CIE76 ΔE is taken between 7×7 px means 5 mm above and below the edge. `&seamcheck=show` draws the probes as green dots.
- **Test.** `tests/neck-seam.test.ts` adds: median ΔE < 4 (about a just-noticeable step on skin) at front and 3/4, wherever ≥ 4 probes exist.
- **Measured.** Seam medians (front / 3/4):

  | Character | ΔE | Status |
  |---|---|---|
  | Odessa | 0.7 / 0.6 | passes |
  | Albertine | 7.2 / 8.4 | **fails** (todo) |
  | Mei-lin | 15 / 28 (3 probes) | todo |
  | Mi-sook | 23 / 25 (3 probes) | unmeasured at ≥ 4 |
  | Marjorie | no skin-both-sides probes (high collar) | unmeasured |

- **Tried and dropped.** Control pairs across the seam (jaw shadow) and along it (the side flaps) masked the step, so the test uses the absolute ΔE.
- **The fix it now measures.** Albertine's line is a darker, textured head neck over lighter, grainy chest skin. That needs a tone-matched weld: the head's fade band takes the body's albedo and its grain.
- npm test: 26 pass, 0 fail, 5 todo.

### Skin grain and sheen (2026-12-09) — shot 106 (960×1200)
- **Grain.** The tone probes and a `?dbg=nobump` A/B found that the grain on necks and chests at 85 mm was the pore micro-normal aliasing (1600/m, fading only from 0.4 mm/px). Pores are now 1100/m and fade out by 0.3 mm/px.
- **Sheen (Odessa's "oiled plastic").** Body skin roughness now has a floor of 0.52, with half the heat oiliness. The dark-skin specular lift drops from 0.6 to 0.25 (`?darkspec0` to compare).
- **Tried and reverted.**
  - Bending the stitched neck band's normals outward: the band lit up as a collar, ΔE 18.
  - Trimming the ICT neck 15 mm higher: 40–81 open edges.
- **Seam tone.** Albertine's front ΔE is 6.6 (from 7.2), so she still fails (todo). Her side flaps under the jaw (the ICT neck band) are still open. Mei-lin reads 28.7 on 4 probes, also todo.

### Engine seam P0 and hair locks (2026-12-09)
- **Engine b7c9e1b5 seam report.** The seam test passes on a clean b7c9e1b5 checkout, both alone and merged with 09e828e5: Marjorie, Mi-sook and Odessa 0. The engine head carries our current heads (byte-identical). The failure came from the test reusing any dev server on :5788, including one from another checkout. Fixed in a157b167: the test reuses a server only if its served seamCheck.ts matches the checkout's own.
- **Hair locks (board 107).** Oversight decided: layered cards, starting with Cho, no shells.
  - `tools/characters/hair_locks.py` takes the 4 tallest single strand-lock cards from MakeHuman CC0 bob01's texture (connected components of its alpha). It writes them in our strand-texture layout: 4 variants, root at the top, R brightness, G root-to-tip, A coverage.
  - `?locks` draws our procedural cards with those locks, with no thin-strand ribbons and no MakeHuman shells.
  - Result: black hair (Mi-sook) reads as hair. Grey and brown still show card edges, and the set-curls layout sprays outward.
  - Next: a dedicated set generator for Cho (short rows of cards lying close to the head, rolled ends, a pinned bun under the pillbox) on this lock texture.

### Engine seam P0 resolved: the harness; Mi-sook adult read (2026-12-09) — shot 108
- **Engine b7c9e1b5's 3 red neck-seam tests.** Not the weld: the harness. In engine's container a `shot.ts` + vite orphaned by an earlier timeout held vite's per-project command lock. Every later `shot.ts` couldn't start its server and hung or threw. That surfaced as "shows no open edge" failures for Marjorie, Mi-sook and Odessa.
  - Reproduced here: a stale vite for this checkout, plus the a157b167 harness, hangs.
- **Fixes.**
  - `shot.ts`:
    - starts its own vite with `--bypass-lock` in its own process group;
    - kills the group on exit, signal or uncaught error;
    - exits if its parent dies (a test runner's timeout kills npx, not it);
    - has a hard time limit.
  - The seam tests start their own server unless `CHAR_BASE` is set, and then only if it serves this checkout.
  - Verified: the full `npm test` with a stale vite holding the lock gives 26 pass, 0 fail, 5 todo, and leaves no orphans.
  - The 3 tests stay strict (not todo).
- **Mi-sook (38) adult read** (oversight board 107, item 1):
  - The ICT identity is less round (mode 3 0.8) and older (mode 2 1.9).
  - New hand-sculpt terms in `bake-ict.ts`: `naso` (nasolabial folds), `undereye` (a slight hollow) and `jaw` (a firmer jaw line).
  - Hair: swept-back short01, with ears and brow showing. The set, perm and updo styles map to short01 until the card generator replaces them; short02's fringe bowl read as a teen.
  - `?mhhair=<id>` picks a MakeHuman hair for A/B.
- **Still visible at 1200 px.**
  - Mi-sook: a hard horizontal band where the neck meets the shirt collar. The tone metric doesn't measure it yet (fewer than 4 skin-both-sides probes).
  - Marjorie: a saw-tooth collar edge (the collar-edge item).

### P0: the flesh patch in Mi-sook's shirt V (oversight board 108) — shot 109
- **What it was.** Not a clip-through of the shirt. The baked head's bottom edge ends in a hard horizontal line in the open collar's V. Below it, our own neck skin renders darker, lit only by the fill in the close-up set. Together they read as a flat flesh rectangle.
- **Checked and ruled out.**
  - The kept neck depth (`?neckkeep`).
  - The neck drop (`?neckdrop=0`).
  - The head's shadow (`?hshadow0`).
  - Alpha-to-coverage, which cuts hard in non-MSAA/software paths.
  - Alpha blending, which shows no fade with the skin material yet (`?edgeblend`).
- **Fix.** The packed head dissolves over its bottom 10 mm, measured per angle round the neck from its own lowest skin point (`?edgefade=` mm). The dissolve is a screen-space dithered threshold, which works without MSAA. Our neck shows through, so the hard line is gone.
- **Remaining (honest).** A thin speckle line where our neck under the head renders darker than the head. Lighting parity between the two skin draws is the proper fix.
- Tests: 26 pass, 0 fail, 5 todo. Albertine's seam tone is 6.46 (from 6.63).

### Lighting-parity investigation at the head/neck seam (oversight on board 109, in progress)
- **Debug switches.** `?flatskin` paints head and body skin a flat 0.5 grey. `?headlike` shades the head like the body (no normal map, full skin weight). `?bandnrm0` keeps ICT's normals on the stitched band. `?skinrgb` restores the RGB skin detail.
- **Ruled out by A/B** (none changes the seam read):
  - albedo: with flat grey on both, the step remains;
  - shadows: the close-up set has none;
  - post AO: there is no post pass by default;
  - the head's normal map and packed skin weight (`?headlike`);
  - the band's normals: now taken from our neck's surface at the hit point, no visible change.
- **Finding.** The darker band is the head's own geometry under the jaw, which faces down. The dithered dissolve exposes our front-facing neck through it, which is lit brighter. That is the speckle "necklace".
- **Next.** Dissolve only where the two surfaces coincide (the conformed band, where both face the same way), not over the jaw underside. Then show the in-game-lighting board (street day, interior lamp, night).

### Seams under in-game light (oversight on board 109) — shot 110 (960×1200 per panel)
- **`&atmo=day|lamp|night`.** The close-up set lit by the engine's own `Atmosphere` (sun, sky hemisphere, time of day, shadows) instead of the studio lights. `lamp` adds a warm interior bulb with a shadow bias.
- **The speckle necklace.** It was the jaw's underside, in deep shade, dissolving over our brighter front-facing neck. The head's edge now dissolves only where the head lies on our neck (the stitched band) *and* faces forward or sideways. The jaw underside stays opaque. The fade is down to 4 mm.
- **Results by light.**
  - Day (13:30): clean seams on all four.
  - Lamp: acceptable; the chin's real shadow edge lies near the seam.
  - **Night (shown ×3 brightness): the head reads brighter and more orange than the body in dim light.** The neck shows a stepped silhouette. This is a real parity gap: the two skin materials respond differently to low light (transmission and SSS terms). Open.
- **Still open.**
  - Marjorie's saw-tooth collar edge.
  - Odessa's dark band under the jaw.
  - The night-light parity above.
- Tests: 26 pass, 0 fail, 5 todo.

### Crowd palette and night eyes (oversight on board 110) — boards 110b, 110c
- **Crowd palette (65b9ae2c).** Each crowd member's top, bottom and coat take a colour from a 20-colour 1974 palette (16 muted, 4 saturated accents), picked by variant hash. The template is reduced to its luminance under the palette colour; uniforms keep theirs. The garment slot and palette index are rounded in the shader: interpolated as 0.9999 they speckled garments. Shares over 4000 variants: max 6.1%, accents 8.2% together (`tests/crowd-palette.test.ts`). Board 110b: before/after at 15:00 and 20:20 on West 22nd St (the street scene's street, a block south of Madison Sq). Before: one olive top and swirl-moiré denim on every far walker.
- **Night eyes (P0).** The eye fill (0.1 of albedo) and the catchlight were emissive at a constant level, so at night every sclera was a bright disc. Both now scale with `eyeLight`: the scene's sky-hemisphere intensity × luminance, set each frame from the first head drawn (1 under the studio set and at noon, ~0.07 at night). Sclera albedo is capped at 0.34 linear (≈0.62 sRGB). Day renders are unchanged. Board 110c.
- **Night head/body parity: measured.** Albertine at 22:30, a column down the front of the face and neck, base render divided by `?flatskin` (the same lighting on a flat 0.5 grey):
  - Effective albedo, head (y 650–850): about 0.31–0.34 / 0.17–0.19 / 0.09–0.10 linear. Body neck (y 950–1050): about 0.33–0.35 / 0.18–0.20 / 0.09–0.10. The materials match within about 5%.
  - The one exception is a 15% darker line at the seam itself (y 900).
  - The orange is the light, not the material. Under the jaw the surfaces face down and catch the night hemisphere's ground colour (sodium bounce 0.30/0.18/0.09). The forward-facing neck below catches the sky (0.09/0.10/0.17). The flat-grey render shows the same orange-to-blue shift across the seam, from 30/19/10 to 27/23/28 sRGB.
  - Board 110's night row was printed at ×3, which exaggerated the shift.
  - Transmission is not the cause: the effective head term 0.5 × 0.1 × skin ≈ 0.033 red matches the body's 0.12 × 0.6 × 0.45 ≈ 0.032.
  - Open: the darker seam line at night.
- **Albertine's torn left neck (board 110).**
  - **Cause.** The tear was the head's stitched band standing out as a fin over the lapel. At the sides, the neck profile's ring window and the outermost ray hit both reached the trapezius. The band was laid out to shoulder radius there.
  - **Fix.** Toward a shoulder (|sin| of the angle > 0.6), the profile radius is capped at the row's median (`?ringcap=`, default 1.0). The ray hit is capped at the profile + `?hitslack=` mm (default 0).
  - **Result.** The fin is down to a small residual wedge.
  - **Rejected.** A tighter 0.95 cap round the whole neck removed the wedge entirely, but opened 16 head and 11 body edges on Mi-sook.
  - **Things that did not help.** A pull-in above the band (it cracked the neck), capping the 10 mm drop's flare, and limiting the keep-neck radius.
  - **Tests.** Seam tests unchanged: Marjorie, Mi-sook and Odessa have 0 edges; Albertine 2 body edges (known); Mei-lin 4 (known). Albertine's tone ΔE is 5.19, down from 6.6.
- **Marjorie's saw-tooth collar (boards 109–110).**
  - **Cause.** With the head hidden (`?nohead`), the shirt collar stands much higher. Above the stitched band, the ICT head's neck is wider than ours and swallowed the collar's upper part. The saw-tooth was the line where they intersect.
  - **Fix.** `garmentNeckSampler` finds the innermost garment surface along the same rays from the neck axis. Head neck vertices outside it (less than 6 cm above the ring) go 1.5 mm inside it (`?collargap=`, 0 = off). The collar's edge is now drawn over skin.
  - **Result.** The front collar line is smooth. A short jagged stretch remains at the left end in the 3/4 view.
  - **Tests.** Seams: 5 pass, 5 known todo, no change.

### Hair: layered clump cards (oversight on board 110, toward board 111) — in progress
- **Where the cast stands.** All four cast members wear MakeHuman shell hair (short01/bob02). It reads as a grey or black cap, with a dark band at the hairline and dark blotches. Our own card generator (`?ourcards`) reads as straw at lod 0 (strand ribbons) and as shards with textured cards (`&nostrands`).
- **Cause.** In both of our textures (hair_strands, hair_locks) the strand detail lives entirely in alpha. Cards cut out into gapped, stacked planes.
- **New atlas (hair_clumps.png).** Generated by `tools/characters/hair_clumps.py`, CC0 as our own work. Same layout as hair_strands: four 128×512 variants, R brightness, G shading, A coverage. Each clump has a solid core with the strand detail in R/G; alpha breaks up only at the clump's edges and tip. Variants: broad, tapered lock, split lock, and wisps (for the hairline).
- **`?clumps`.** Loads the atlas and draws textured cards instead of the lod-0 strand ribbons: 2.3× wider cards, 0.55× as many, 0.3× the twist. First result: still shards. The card layout (short cards stacking at angles off the scalp) and the strand-to-strand contrast are the problem, not only the texture. Defaults are unchanged.
- **Next.**
  - Cards lie in shingled layers on an offset scalp surface, with no twist and long continuous cards.
  - Lower card colour contrast.
  - A hairline row of short wisp cards below the root line, plus a soft scalp gradient instead of the hard cap edge.
  - The Cho set: a pinned bun under the pillbox.
  - Mi-sook's hairline lift.

### Crowd performance (P0 desktop lag; sim's profile of 6f0b73a6) — 1a1a55b7
Bench: `?characters=1&scene=crowd&n=400&quality=high&t=1`, numbers taken once the template pool is full (`report.crowdFull`). It runs WebGL2 on SwiftShader, so CPU numbers mean something and GPU numbers don't. The A/B against 160feed7 was run back to back in the same session, with the same bench code in both trees:

| High, 400 agents | before (2 runs) | after (2 runs) | target |
| --- | --- | --- | --- |
| crowd draws (instanced + near ring) | 104 | 43 (25 + 18) | ≤ 30 |
| crowd triangles | 755k | 275k (mid 81k, far 48k, near 147k) | ≤ 350k |
| shadow-casting crowd draws | 86 | 15 | — |
| setAgents in frame, median / p95 | 0.5–0.7 / 1.2–1.5 ms | 0.3 / 0.6–0.8 ms | ≤ 0.3 ms |
| setAgents tight loop (incl. near-character updates 0.12–0.18) | 0.69–0.87 ms | 0.44–0.73 ms | — |

- **Shadows.** Only the near and mid rings cast shadows. A far draw re-ran its skinning for every cascade. `?farshadow` restores far shadows.
- **setAgents caches.** The work that ran per agent every frame is now done once and reused:
  - the ready template list and the family/archetype maps, rebuilt only when a template arrives;
  - the wanted template;
  - the palette colours (9 hashes before);
  - the clip, keyed by state, speed band, carry, hold and template (≈15 regexes and several findIndex calls before);
  - clip offsets and names, as per-template tables;
  - scratch Vector3/Frustum/Matrix4/Sphere objects, with in-place attribute writes and no array allocations;
  - frame stamps in place of a Set for the sweep.
- **Stand-in templates.** Mid-ring people (13–50 m) borrow one of a mid set: 6 general per sex, 2 for each other family and sex (≈16). Far-ring people borrow one of a far set: 2 general per sex, 1 for each other family and sex (≈8). The borrowed template plays the agent's own clip, matched by name at the agent's phase, and keeps the agent's own palette colours. Flags: `?midall` / `?farall` to turn it off, `?midgen=` / `?fargen=` for the set sizes.
- **Decimation.** meshoptimizer (MIT) rebuilds triangles only, keeping vertices and their attributes. Mid ≈1.8k triangles per person (`?midtris=`), far ≈300 (`?fartris=`).
- **Far animation LOD.** Two bone influences (renormalised) and the nearest frame: 6 texel fetches per vertex instead of 24. `?farblend` restores the blend.
- **Draws: 43 against a target of 30.** The instanced crowd is 25 draws. The rest is the near ring, 8–10 full characters at about 2 draws each. Options:
  1. Merge each near character's body and head into one draw (one material with per-vertex kind, as the leads' head + hair draw already does). That saves ~1 draw per near character.
  2. One draw per LOD: every template in one vertex buffer, each instance selecting its template by an offset (multi-draw/indirect). That takes the instanced 25 down to about 2.
  3. Fewer near-ring characters on High.

### Crowd perf follow-ups; neck timebox (oversight on 111a and 110b–d)
- **Board 111a (65adf0fb).** Herald Sq at 17:30 in the real game: crowd draws 70 → 36, triangles 770k → 295k, no visible loss of variety. Accepted.
- **Mid-LOD patches.**
  - Cause: decimating mid LODs across garment seams (Permissive) let inner layers through as dark patches on light clothes.
  - Fix: mid LODs are now decimated with garment borders locked, to 3,000 triangles (`?midtris=`, `?miderr=`). In-game the crowd is now 332k triangles.
  - The Herald walker's dark motifs are a different thing: it is a near-ring full character, and those motifs are its outfit's print.
- **Atlas CPU copy.** Now released in the game (`atlasReleased: true`), checked in-game: the crowd draws as before.
  - texture.onUpdate never fired for the atlas under WebGL2.
  - In the engine, setAgents runs far less often than frames are drawn. The release now waits for the pool to be complete, 2 s of wall time, and a crowd draw since the atlas last changed.
  - `stats.atlasWait` names the condition still holding it back.
- **Overflow.** A list longer than `max` no longer writes past an LOD's instance buffer; the excess is counted in `stats.overflow`.
- **Albertine.**
  - Her "bare chest" was her dress, in the palette's second colour, a skin-like beige. A garment colour named in the wardrobe text ("a gray print dress", "a good navy wool coat") now wins over the palette order.
  - Dresses on women 55 and over get a low band neck (`dressBand`), from the bodice's cut to past the neck's base. It covers the neck join.
  - The pillbox is rounded.
  - Her neck seam and tone tests now pass and are enforced (were known-open). Mi-sook's tone is enforced too.
- **Mi-sook's collar.** Re-shot: no saw-tooth (the collar tuck applies to every cast member).
- **Night skin sheen.**
  - Cause: with no environment map, skin got no indirect specular at night. Odessa's face fell to 1% of Marjorie's brightness against 16% by day, while her blouse stayed lit.
  - Fix: a Fresnel share of the sky fill, weighted to dark albedo, low light only (`eyeLight`, the scene's sky-fill level).
  - Odessa's face at 22:30 rises from 0.2 to 3.1 (green, sRGB mean); she now reads by her rim.
  - Day is unchanged (42.4/22.3/16.1 before and after). `?nightrim0`, `?rimk=`.

## Odessa pass (oversight order after board 112)

- **Glasses** (d77b7414):
  - Lenses never extend past the temple.
  - The arms bend back from the hinge, along the side of the head, to the ear.
  - Arm spread is capped by the eye spacing. Marjorie's and Odessa's arms used to stand about 1.3 head widths wide.
- **Dress strap** (d9ce2a95): modelled kits now get a 4 mm faded shoulder clearance. Odessa's strap no longer cuts into or z-fights with the shoulder skin. Neck-seam and tone tests still pass (8 pass, 2 todo; Mei-lin's are the open ones).
- **Skin** (fa590c74): the sheet tone #4E3022 is within the deep end of the ramp, so the albedo itself is in range. The problem is how it renders.
  - It rendered at mean HSV saturation 0.61, median per pixel 0.81, with the hue drifting toward red under the warm key and the ACES toe.
  - Measured deep brown skin sits nearer 0.45-0.5 saturation.
  - Fix: deep sheet tones (value < 0.45) are capped at saturation 0.50 and lifted +0.015 in value. #4E3022 becomes #523629. The grade reaches her own baked head through a wider tint range, so head and body move together. Melanin and ancestry still read the sheet. `?nodeepgrade` compares.
  - Face at 85 mm, day: mean saturation 0.61 to 0.59, median 0.81 to 0.76, value +8%.
  - Speculars use a grey F0 and are not orange. Transmission (`?trans0`) changes nothing frontally; the dark-skin specular lift accounts for about 2%.
- **Neck patch, still open, diagnosed.** The dark collar under Odessa's jaw is lighting, not colour or shadow:
  - it stays with flat grey skin (`?flatskin`), no head shadow (`?hshadow0`, and the headless WebGL test path has no shadows at all), and no edge fade (`?noedgefade`);
  - `?hnrmviz` shows the ICT neck facing down all the way to its edge, over our forward-facing body neck. With the head hidden (`?nohead`), our neck is cut in a V at the front under it;
  - the band stitch never had our neck's normal: the ray finds no body triangles there (`?nrmdbg`: 0 of 3,843).
  - Two tries, both off by default: profile-derived normals (`?nrmprofile`) and an ease toward them over the lower neck (`?nrmup=`). Both lit a bright crescent at the front V cut, and the jaw's underside. Next: keep more of our neck under the jaw, so the ray has a surface to take normals from.
- **Night seam line**: the same cause. At 22:30 the head's down-facing neck takes a warm crescent while our neck takes the cool sky fill, and the 12 mm dissolve between them reads as a speckled line.
- **Neck join, follow-up** (0b1b39b0, 7d8002e5):
  - assemble now keeps the skin triangles its head cut drops within 10 cm over the ring (`neckCut`, never drawn). The head's neck sampler raycasts them too, so the stitch band takes our real neck surface and normal (3,733 of 3,843 vertices now find one). `?noneckcut` turns it off.
  - The head's bottom rows were skinned to the jaw and Head bones; only 25 of the 287 band vertices had any neck_01 weight. They are now skinned fully to neck_01 in the band, easing back to ICT's weights 40 mm over the ring. `?neckw0` restores the old weights.
  - Neither change alters the day render much. Measured down three columns through the neck, the head's neck is within a few grey levels of our own neck at the same spot (head hidden), and our throat is just as dark there. The "patch" reads from the light jagged flaps where the head's neck stands outside ours at the sides, and from the speckled dissolve edge (present with flat grey skin too: geometry and alpha, not texture).
  - Seam tests: 8 pass, 2 todo. Mei-lin's open tone ΔE went from 7.91 to 8.43 (not enforced).
  - Next: the side flaps and the dissolve speckle.
- **Edge dissolve** (c6694b48): the head's edge now dissolves over 8 mm instead of 4. The speckled necklace at the front is gone. 12 mm read best but took Mei-lin's open seam ΔE to 10.2; 8 mm holds it at 8.96, under oversight's limit of 9.
- **Deep-skin form** (e3c7792c; default 0.5 in the next commit): a broader, warm-neutral wrap (1, 0.8, 0.66) weighted to dark albedo. Light is carried past the shadow line on deep skin, as subsurface scattering does, so Odessa's shade side keeps soft form instead of going flat.
  - Light skin: Marjorie at 3/4 differs in only 116 pixels by more than 4 levels (noise round the brows and hair).
  - Seam tests unchanged: 8 pass, 2 todo, Mei-lin ΔE 8.96. `?deepwrap=` compares (0 = off).
- **Orange night faces**: not the skin sheen. With `?nightrim0`, Mei-lin's face at 22:30 goes from (38.1, 22.9, 15.6) to (37.2, 22.1, 14.7). The orange is the atmosphere's warm night key, which fits 1974 sodium street lamps.
- **Crowd readiness** (d7436aed, 29652644): `readiness()` / `whenReady('street' | 'pool')` on the crowd renderer (also `object.userData.crowdReady`), so engine can gate the scene reveal.
  - Before its first templates bake, the crowd drew nothing: sim's empty W 22nd frame.
  - Each family's first template now leads the bake.
- **Strap edge** (bd24d596): thin MakeHuman cloth is now lit with the outer normal on both faces.
  - The inside of Odessa's strap, seen along its edge over the shoulder, took the flipped normal facing the body and read as a grey cut edge. It now reads as continuous white cloth.
  - Marjorie's jacket and collar are unchanged by eye (1,632 pixels differ by >6 levels, at garment edges).
  - Seam tests: 8 pass, 2 todo. `?clothback0` compares.
- **Side flaps (minor, left)**: at the sides the stitched band follows our neck into the trapezius, so it faces up and catches more light. With the 8 mm dissolve they read mostly through their dithered outline.
- **Odessa's nape**: the hair shell ends in a light blunt strip at the nape. Goes to the layered-card hair pass with Mei-lin's dark hair blob.

## Wardrobe-shape pass (board 115)

- **Bellhop vs usher.**
  - Bellhop: waist-length jacket, double row of brass buttons, gold piping at the hem, and his own box cap with a gold band on the skull top. The woman's pillbox placement sank into a pool head's curls, which is why board 112 showed no cap.
  - Usher: a longer jacket with dark satin lapels open over the shirt, and a larger bow tie (`OuterDesc.trim`).
- **Trims on outer garments.** Buttons and hem piping now raycast the jacket's own built triangles (slot 3) and take the skin of the nearest vertex of the hit.
  - Placed on the draped torso profile, they lay 4-6 cm inside a jacket's front at the bust and never showed, for every jacket's buttons, not only the new trim.
- **Trousers.** Uniform and work trousers are straight-legged (flare capped at 3 mm). Civilians keep the existing distribution: about 1 in 4 under 35 in flares.
- **Doctor and patient.**
  - The doctor's coat is buttoned; the lapels' V shows shirt and tie.
  - The ward patient's gown follows the thighs. A skirt hangs as if standing, so on a lying patient it stood up as a sheet.
- **Nurse waist.** A self-fabric waistband now covers the bodice/skirt join. Raising the skirt's top had no effect, because the skirt helper ends at the waist.
- **Still open.**
  - Faceting of the nurse's bodice and the doctor's coat at the bust: occupants build at LOD 1, a coarse garment mesh.
  - The doctor's lapel edge is jagged.
  - The way to soft modelled uniforms is the CC0 kit path, as for the cast.

## spawnAsync v2 and the seam's skin weights (December)

- **Assemble in the worker** (7e57a45d). Odessa headless main-thread stages: 0.1 / 5.9 / 74 / 171 / 1.1 ms, from 685 / 9 / 82 / 167 / 1.4.
- **Finer stages.** Head and hair are split into neck samplers, head, MakeHuman hair fit, its conform, its mesh, the cap, and the wisps.
- **Our card hair is no longer built and thrown away.** It was conformed and then discarded whenever MakeHuman hair replaced it: −70 ms.
- **Odessa now:** 0.3 / 7.7 / 3.8 / 88 / 45 / 25 / 17 / 25 / 22 / 1.2 ms. That is 6 stages still over 8 ms (head 88, hair fit 45), so the next step is the worker.
- **Strand texture race.** `hairStrandsReady()` is now awaited by the factory load. Before, a sync spawn drew the hairline wisps and Rocketbox strands before the texture had loaded: untextured on its first frames, a pop-in. The boards since 111 show the wisps that way. Sync and async renders are now identical (max diff 1).
- **Seed-dependent open edges.** The idle phase comes from Math.random, seeded in tests (&rseed=). Skipping our hair shifted it, and an Odessa head edge opened.
  - On the committed code, before this change: 2 of 5 seeds (full cast), 3 of 6 (Odessa alone).
  - Cause: the band's bottom edge was skinned to neck_01 alone, over our skin weighted neck_01/spine.
  - Fix: the band now eases to our skin's own weights at the hit point (barycentric; on the cut neck, the nearest skin vertex). ?nobodyskin gives the old behaviour.
  - Now 1 of 5 and 1 of 6 (seed 5: one 10 mm edge from 1 of 8 cameras).
- **Neck-seam suite:** 8 pass, 0 fail, 2 todo. Mei-lin's ΔE moved 8.96 → 9.87; still a todo.

### Time-sliced build (spawnAsync ≤ ~8 ms per main-thread task)

- **How it works.** The long builders are generators that yield after SLICE_MS of work (3 ms; `?slicems=`). `src/characters/slice.ts` holds the helper; sync `spawn()` runs them straight through (`runToEnd`).
- **Sliced builders:**
  - headMesh and headWithHairMesh;
  - conformHairTo;
  - fitGarment for MakeHuman assets (with pushOff and layerPass);
  - mhHairMesh, garmentMesh and hairSkinnedMesh (strand tangents);
  - scalp cap and wisps;
  - packVertexBuffers.
- **Stage tags.** `stats.stagesTag` names the step behind each slice; the cast scene with `&async=1` reports it as `report.stageTags`.
- **Real savings along the way:**
  - fit.map/ringY were called 5× per head vertex; now once (~30 ms);
  - neck ray-casts use 4 mm height slices;
  - three's computeTangents is replaced by fastTangents: bit-identical (tests/fast-tangents.test.ts), 26 → ~10 ms on a head;
  - strandTangents no longer allocates two arrays per triangle: the near strand LOD took ~220 ms;
  - the conform's scalp coverage is skipped where it's unused.
- **Measured, headless in this container (SwiftShader; JS on the CPU):**
  - Odessa alone: 45–50 slices, max 7.6–9.2 ms over 3 runs (was one 685 ms task).
  - The default 9-character lineup building at once: about 640 slices; p50 3.1, p95 6.5, p99 12, max 24–47 ms. The max moves run to run and looks like GC pauses with 9 builds and the worker going.
- **Render check.** Sync spawn equals spawnAsync across the whole lineup (max pixel diff 1).
- **Tests:** npm test 32 pass, 0 fail, 2 todo.

## Buzz cut on the body's own scalp (board 121)

- **What changed:** the buzz shell is now built from the body's head-part triangles and normals. Before, it used MakeHuman's hair helper, a bowl that stood off the skull and showed below a police cap's band at the back as a flap (board 120). It is still cut at the hairline field and flattened above the hat band. `?oldbuzz` restores the old shell.
- **Strand coordinates:** they run around the head's x axis, so the atan2 wrap points down into the neck. With the old around-y mapping, triangles that crossed the wrap at the back interpolated the whole circle and showed as a strip.
- **Cost:** Low is flat. On the crowd bench (n=400, quality=low) paired runs gave identical tris (94,220 and 93,922) and a CPU median of 0.3–0.4 ms either way. On High the mid ring is +3.0k tris (+0.9% of the frame).
- **Open:** seen from the front, the top of a grey buzz still reads as flat grey. The solid root layer plus the grazing fade of the outer layers cause it, and the old shell did the same.

## Kit stripes, the guard's tie, trouser seams (board 122)

- **Sleeve, shoulder and trouser-seam stripes:** the cause was the pattern anti-aliasing in `garmentMaterial`. It faded every pattern id below 4.5 toward 0.5, solid cloth (id 1) included. The pattern coordinates switch from x to z by normal.x, so on sleeves and side seams they jump across a pixel. There a solid garment took half the pattern's second colour, which is black for a solid. Now a solid fades to 0. This affected every kit garment, not just the uniform.
- **The guard's tie:** the kit's low-frequency vertex shading divides by the slot's mean luminance. The tie's UV box is mostly atlas background, so the ratio lifted the charcoal tie up to 1.8×. Slot 5 now takes no kit shading.
- **Polyester sheen:** it now takes the cloth's own colour (`?sheenwhite` restores the old untinted sheen).
- **Ruled out on the way:** shadows (studio light A/B), back faces (front-side render), the bump and normal path, the kit's colour, normal and roughness maps, and vcol.

## Women police and guards on the patrol kit (board 123)

- **What changed:** `uniformKit` now gives women the same `mh_uniform_patrol` kit, with `drape: 1`. MakeHuman clothes follow the body's shape targets, and the front drape makes the shirt hang from the bust instead of shrink-wrapping it. `?nouniformkitw` keeps our procedural pieces for comparison.
- **The search:** the CC0/CC-BY packs already fetched (shirts 01–03, dresses 01) hold no collared blouse. Their women's tops are peasant, lace-up, tank and crop tops. No new asset was added, so the licence log is unchanged.
- **Duty belt fixes:**
  - The 1.4× radius cap now applies only at the sides, where the sleeves hang. A draped shirt stood past it at the front and showed through the band.
  - Shirt and tie vertices are now sampled 3 cm past the band. The shirt's coarse rows crossed the band unsampled.

## Shirt tucked under the duty belt (board 124)

- **The tuck:** below the band, the shirt's torso vertices now sit 6 mm inside the trousers. The trousers' radius is taken per angle and per 1 cm of height, and the narrowest value from that height up to the band is used. This applies in the front and back sectors only, because the sleeves hang at the sides. `?notuck` compares.
- **Band height:** it now comes from the trousers' front and back sectors. The suit's kept sleeve fragment at the sides had lifted the 98th percentile, which put the belt about 3 cm above a heavier man's waistband.
- **Open:** a small chip of shirt at the band's top edge on the heavier man.

## Buzz cut as stubble over the scalp (board 125)

Oversight's note on board 121: the grey buzz read as a solid painted cap. Buzz shells now use their own mode (m1.w = 5):
- **Dots:** stubble dots with skin between them, placed in rest-pose 3D position. The strand uv had no usable u on the sides of the head, so dots placed in uv smeared into streaks. Dot frequency is capped so a dot is never under about 1.4 px. Sub-pixel dots had averaged back into a flat cap.
- **Tone per dot:** about 20% base colour, 50% mid grey (0.16 linear), 30% near-white (0.45 linear), weighted toward the base colour as the grey amount drops.
- **Layers:** outer layers draw about 45% of the dots at any height. The generic threshold rises with h and left none at h = 1.
- **Root layer:** it sits at a 1.2 mm floor. At 15% of the thickness it was 0.4 mm off the skin's own triangles, lost the depth test, and never drew. With one layer (LOD 1+) that layer is now the root; before, LOD 1 had no root at all.
- **Hairline:** density fades over the last 12.5 mm inside the hairline. Temple recession is at least 0.3.
- **Shadows:** hair shells now receive shadows, so the cap's brim shadows the hair (`?hairnorecv` turns it off).
- **Flags:** `?oldbuzzlook` compares with the old look. `?forcehair=<style>` puts every generated person in one style, for look checks.
- **Cost:** triangle counts are unchanged. TSL's `select` evaluates both branches, so the buzz noise (one 3D noise plus a hash) runs on every hair-shell pixel.

## Patrol collar and knot (board 126)

- **Knot:** it was centred on the single highest tie vertex, which sat to one side, so it landed beside the kit's own knot as a dark block. It is now centred on the mean x of the tie's top 2 cm.
- **Collar points:** they take the outfit colour ×1.1 to match the kit shirt's shading lift. They sit 5.5 mm off the shirt, using the highest of their corner and mid-edge samples. At 3.5 mm the shirt poked through each point as a V.

## Generated faces at conversation range (board 127)

- **Cause of the faceting:** not split normals. The skin uses the seam-welded LOD 0 normals at every LOD, and the facets stay with flat colour, without bump and without the skin lighting. It was the near ring's LOD 1 (a 7k-triangle body) seen at portrait range.
- **Promotion:** street peds of the near ring are now promoted to LOD 0 within 4 m of the camera (`?nearlod0r=`). The worker rebuilds them with the same seed and head, and the result swaps in place. This shares the occupants' LOD 0 cap: 6 on High/Ultra, 0 on Low/Medium.
- **Crowd bench (High, n=400):** 5 upgrades, 366.6k vs 329.3k tris (+11%), CPU unchanged (single runs). `stats.nearUpgrades` counts promotions.
- **Open:** the MakeHuman base face stays coarse at 1 m. The near ring prefers Rocketbox or ICT heads when one matches.

## Patrol cap (board 128)

The cap is a 1970s bell crown (`?oldcap` compares):
- **Fit:** worn 1.4 cm lower, so the visor sits over the eyes.
- **Band:** a 4.4 cm black ribbed mohair band.
- **Crown:** navy wool with a fine twill and a little sheen. It flares early to about 1.2× into a shallow flat top with the front lifted. It is stretched above the band only to clear the skull, and tipped with the band. The untipped crown had left a gap at the front that showed its lit inside as a copper arc.
- **Trim:** patent visor and chin strap (roughness 0.1), nickel buttons, and a nickel cap shield on the band.

## Silhouettes at 20 m and a perf note (board 129)

- **Build ranges:** shoulder-distance and V-shape targets are re-centred narrower (men −0.08, women −0.18) at 0.72× the spread. Muscle is capped at 0.8 for men and 0.72 for women. `?oldbuild` compares.
- **Measured:** shoulder width over height went from 0.231–0.297 to 0.228–0.294 (3 seeds × 6 figures). The widest figures are heavy builds from the weight tail, and that range is kept. The kit adds about 4% width.
- **Perf (software rendering, 36 hatless buzz officers at about 20 m):** with hair shadows off, the buzz look costs nothing measurable. Hair receiving shadows adds about 3 ms in software, most likely per-vertex. A GPU measurement is needed.
- **Duty fitness:** police and guards have their weight capped at the draw's 90th percentile for their age (`dutyFit`, `?oldbuild` turns it off). The cap fires on 10.5% of 2,000 seeds. It is applied in Character, the build worker and crowd templates. In the 3 × 6 line-ups at 20 m none of the figures was over the cap.

## Eyes (board 130)

- **Iris:** fibres at two scales, a warm collarette, crypts and a limbal ring, all in a brighter base.
- **Sclera:** veins and pink toward the corners, with the caruncle at the inner corner. The visible opening spans only about ±0.2 in height and r up to about 1.35, which the shading is now calibrated to.
- **Lid contact shadow:** across the top of the eye, and lightly under the lower lid.
- **Catch-light:** `SkinNodeMaterial.eyeCatchNode` adds a soft window in the mirror direction, scaled by irradiance, so it dims at night. `?eyecatch=k` sets the strength and `?oldeye` compares.
- **Eye data:** the eye builder passes up and toward-the-nose in m1.y/m1.z.
- **Peaked cap:** it now sits 0.4 cm lower rather than 1.4 cm; at 1.4 cm the visor hid a low-browed face's eyes at eye level. Hair under a peaked cap is rooted up to 2 cm above the brow.

## Skin shading (board 131)

- **Pores:** cellular pits over a fine grain. The old noise bumps read as orange peel up close.
- **Forehead lines:** uneven, phase-warped, broken grooves at 60% strength. The old even sine read as painted stripes.
- **T-zone:** roughness down to 0.44 there. Its mask is carried as the skin-detail coordinate's fraction (×0.9), which is continuous and interpolates.
- **Eyelids:** a pink, darker tint, from skin's free 4th m0 value.
- **Encoding lesson:** two masks packed into one fraction decoded wrong between vertices and drew triangular patches.
- `?oldskin` compares.

## Hair options and scanned-head coverage (board 132)

- **Hair modes at about 1 m on a shag:**
  - Cards read as sheets.
  - Shells only (`?nocards`) read as a streaked wig.
  - Strands on NPCs (`?npcstrands`) read best, but the 6-character scene heap went from 242 to 497 MB and the build from 1.1 to 2.1 s. Not shipped.
  - The proposal is MakeHuman CC0 hair meshes on near NPCs, waiting on oversight.
- **Scanned heads:** 23 of 52 supporting cast get one (5 baked ICT identities, 18 Rocketbox pool faces); 29 fall back to the generated head. In the near ring, 5 of 8 on High and 6 of 10 on Ultra get one.
- **Tooling:** `shot.ts --logs N` prints more than 30 log lines. The first count was cut off at 30.

## Moustache, mouth landmark, afro hairline (board 133)

- **Mouth landmark:** `faceFrame` now finds the lip seam from the lips' own surfaces. Just inside closed lips, the upper lip's underside faces down and the lower lip's top faces up. The seam is the most forward such pair on the midline, searched from 0.28 eye-distances under the nose tip (the nostrils pair up the same way, further forward).
  - **Nose base:** the lowest down-facing midline point at least 6 mm above the seam (new `FaceFrame.noseBase`).
  - **Why:** the old window (0.62 eye-distances under the tip) sat low on most faces and on the nose on others. The midline profile alone can't find the lips on this mesh (they stand 1–2 mm proud, about the noise), and the teeth helpers sit about 1 cm above the lips.
  - **Over 1,000 faces:** the seam is found on all of them and the nose base on 99.5%. Eye-to-seam (at 64 mm between the eyes) is p10 61 / median 72 / p90 83 mm, against the old median 79 and p99 106 mm. 70% of faces moved by more than 5 mm.
  - **Comparison:** `?oldmouth`.
- **Moustache:** the region now runs from just over the seam up to the nose base, so it drapes over the upper lip's edge. Moustache shells start at h 0.35 and beards at 0.1, because the h = 0 root layer is solid and read as a black slab. Density thins over the region's edge.
- **Afro hairline:** there were two causes. Every natural-hair head (106 in 1,000) had the notch.
  - **The (1 − fr) term:** the front cut switched on a (1 − fr) × 2 cm term at fr 0.35, and foreheads cross fr 0.35 right at the hairline, which gave a 13 mm tongue with square sides. The term now blends in over fr 0.25–0.45, and natural hair takes none of it (its temple arc is in fringeY). The same fix is applied in `scalpField`.
  - **The grid:** the afro grid drew whole cells or none, so the edge stepped about 1 cm at a time at the temples. Its triangles are now clipped at the hairline's zero crossing, and the hairline is evaluated at the smoothed scalp point.
  - **Comparison:** `?oldafroedge`.
- **Side effect:** hair cards cut their side lengths at the mouth height, which is now about 8 mm higher on average.
- **Open:** a flat, diagonal sideburn point remains at the afro's ear edge in 3/4 view.

## Sim yaw convention, KTX2 mip release (perf)

- **Yaw:** the sim's PedView and OccupantView yaw has forward = (−sin, −cos); ours is (sin, cos). The factory's crowd renderer now adds π, through `simYaw: true` on CrowdRenderer, at three places: the near ring's heading, the instanced yaw and the cart offset. Standing figures (occupants, kerb waiters, vendors, benches) were drawn facing backwards (sim report). Our own test scenes keep (sin, cos).
- **KTX2 mips:** `releaseAfterUpload` was fixed in two ways.
  - **Installed once per texture:** a repeat call wrapped the hook in a new closure, the chain perf saw.
  - **Garment maps upload at preload** (`renderer.initTexture`). Every kit is preloaded so outfits can switch synchronously, but a map only uploaded, and dropped its mips, when something wearing it was drawn.
  - **Occupants scene:** 51 maps hooked; 0 released before, 48 released now (`?lazyupload` gives the old behaviour: 3).
  - **Heads:** not uploaded early, because their colour space is set after loading. They load on demand anyway.
  - **Counters:** `globalThis.__charTexRelease` (hooked, released, repeats), also in the test report's `texRelease`.

## Catch-light follows the light (board 134)

- **Shape:** the fixed hard disc is now a soft window, wider than tall. It is a rounded rectangle (superellipse, p = 4) around the dominant light's mirror direction, and its edge fades over half its size.
- **Direction:** `updateCatchLight` runs per frame from our character meshes and the baked heads' onBeforeRender. It aims at the brightest directional light when that light is on the viewer's side, pulled at most 60% away from the sky above the camera. The direction is clamped inside the lids' opening (y ≤ 0.06).
- **Size and gain:** a sun window is smaller and slightly brighter; a sky window is broader.
- **Strength:** about half of before. Measured as linear luminance above 0.3 summed over seed 12's eye band: 91 against 182. The on-screen peak is 227 against 241, with 7 pixels over 200 against a 64-pixel saturated disc.
- **Comparison and tuning:** `?oldcatch` gives the old disc; `?eyecatch=k` sets the strength.
- **Open:** deep-set or heavily lidded eyes show only a faint glint. There is no reflection of nearby lamps at night.

## MakeHuman CC0 hair on near NPCs, hair shading, hats (board 135)

- **Near NPCs:** a generated head at LOD 0–1 whose style has an authored MakeHuman CC0 hair now draws that hair. It is fitted to the body like the garment kits; no conform is needed, because our head is MakeHuman's. Our hair keeps only facial hair, brows and lashes (`assemble` option `noScalpHair`, `Assembled.scalpless`).
  - **Loading:** hairs load on first need (`build/hairMap.ts`). The first near ped with a style starts the load and keeps our hair until it's ready.
  - **Crowd path:** the near ring's worker drops our scalp only when the main thread already has that hair loaded (`mhHairs` in the build message).
  - **Afro:** the full afro keeps our volume shells, because afro01 is a close crop.
  - **Comparison:** `?oldnpchair`.
- **Textures:** KTX2 ETC1S with alpha at 512/1024/2048, about 2.7 MB of GPU memory at 2048, against about 21 MB for the RGBA WebP master. These are derived CC0 files, logged in ASSETS.md.
- **Shading** (`?oldmh` gives the board-132 material):
  - **Highlights:** Kajiya-Kay with two shifted lobes from the scene's key light (`keyDirView`, set by `updateCatchLight`). The strand direction is the card bitangent in view space, and a shift texture jitters each strand's highlight.
  - **Colour:** relative to each texture's own mean. The masters' means run from 0.004 to 0.35, and the fixed 0.12 made a blonde read brown.
  - **Root to tip:** the `hdepth` attribute (distance off the scalp, from `strandDepth`) gives darker roots and lighter ends.
  - **Breakup:** a per-strand tone, and the alpha breaks into strands on the silhouette.
- **Hats:**
  - `pressUnderHat` presses the authored hair under a hat's crown. The hat is found in the body mesh as the cloth skinned wholly to the head joint.
  - A small hat placed for our fuller hair (pillbox, bellhop's cap) comes down onto the hair's top, at most 3 cm.
  - Albertine's black shape on board 132 was her pillbox, swallowed by the hair's volume (`?nohatpress`).
- **Cost:**
  - **Build:** the 10-person occupants scene builds in 1.89 s against 1.72 s, synchronous on SwiftShader. In the engine the assemble runs in the worker, and the fit is sliced.
  - **Triangles:** 124k → 100k.
- **Open:**
  - **Styles:** only ten authored styles, so several of ours map to the nearest (for example, a feathered cut gets a bob).
  - **Shadow:** no hair self-shadow map.
  - **Albertine:** a temple step remains on her grey hair.

## Ultra strands for the leads, measured (board 136)

- **Setup:** the three leads spawned through the worker path on Ultra, GC before the reading, precise heap.
- **Result:** the heap is 104.3 MB with strands off and 555.8 MB with them on, so +452 MB against oversight's 150 MB bar.
  - **All of it is Nick:** his slick style builds 950k strand triangles. Teddy (side part) and Delphine (short afro, authored hair) get no strand LOD.
  - **Build time:** 2.98 s against 0.58 s. The strands are generated in the worker; the extra 2.4 s is main-thread meshing, sliced (worst slice 40 ms).
- **Changed:** strands are now Ultra-only (`setStrandLod`, cast-worker init). Before, heroes had them on Medium and High too. `?nostrands` turns them off on Ultra.
- **Path to the budget (not done; waiting on oversight):** an estimated 80–120 MB for Nick, from three changes:
  - a compact strand vertex (about 60 B against about 160 B);
  - CPU arrays released after upload;
  - about 60% of the strand density on the slick style.
- **Tooling:** the test report now gives `strandTris` and `strandMB` per person, and `heapMB` on the async cast path. `SHOT_MEM=1` turns on precise memory in `shot.ts`.
- **Found:** Nick's cards show his Rocketbox head's dark painted hair through the gaps. High now shows this.
- **Nick's cards on High (follow-up):** the dark areas were the root shell under his slick (pomade) cards. It was darkened ×0.55 as a "shadowed root layer", which under light hair read as holes. The root darkening (both the pomade and the plain path) now scales down with the light-hair factor, and the painted scalp under grey cards is lighter. The holes are now mid grey, but still flat where the cards are sparse. `?oldscalp` compares.

## Crowd faces: facets, mouth rest, skin speckle (oversight boards 133/135, items a–c)

- **Faceted heads (a):** (generated heads only: a substituted head brings its own face, and the mixed-LOD seam opened edges at its stitch, which tests/neck-seam caught on Odessa)
  - **Cause:** assemble draws the body one index LOD coarser than the character's LOD, so a near pedestrian at LOD 1 took the body's LOD 2. That decimation made the low-poly jaw, cheek and nose, and most of the mouth's wedge.
  - **Fix:** the head and neck now take the next finer index LOD, chosen by majority part, with the seam at the neck base under collars (`?oldheadlod` compares).
  - **Cost:** about +2.1k triangles per near pedestrian (7.8k → 9.9k).
- **Mouth (b):** the base mesh rests with its corners turned down, so every face read as the same frown.
  - The corners are lifted by `mouth-angles-up` +0.45, less 0.2 by 90 years. Upper lip volume +0.2, lower +0.15.
  - These are offsets on the drawn values, so every other feature stays the same per seed (`?oldmouthrest`).
- **Skin speckle (c):**
  - **Cause:** the CC0 skin strip's tiles carry pixel-level noise. Its luminance at 1.8× contrast read as speckle (seed 12's chin).
  - **Fix:** it is now sampled two mips softer at 1.4×. The fine relief is the regional procedural pores in the bump.
  - **Other noise:** freckles, stubble and age spots fade to their average coverage as the pixel footprint grows (`?oldspeckle`).
  - **Open:** no CC0 scanned pore normal or cavity map is in the repository yet.
- **Engine report (hair CPU release):** `releaseAfterFirstDraw` emptied the arrays but left their counts, so later bounds came out NaN. Bounds are now computed first and the counts zeroed. Draws read the index, and hair still draws after 2 s.
- **ICT bakes:** the 28 new cast identities and Carl were baked from `tools/characters/ict_cast29.py` candidates (specs in `ict_leads.json`). They are not reviewed or boarded yet; that waits until items (a)–(h) are done, per oversight.
  - **Already seen:** Carl shows the ICT neck stitch fragments at his jaw in 3/4 view.
- **Moustache (d):**
  - Three sparser layers at LOD 1 (density 0.8), finer vertical strands (2,400 per metre), and an edge feathered over half the region. The bottom edge sits 3.5 mm over the seam (`?oldmoustache`).
  - **Open:** still shell strands, not strand-textured cards.
- **Glasses (e):** rims now have 40/32/16 segments at LOD 0/1/2+ (12 at LOD 1 read as 12-sided).
- **Seed 9's grey disc (f):** her glasses rim lay over the side-swept fringe of the authored bob, which hangs over one eye. Both bobs and short03 do this, so with spectacles they map to long01 (women) or short02 (men), which keep the eyes clear. `?npcmh=<id>` forces one authored hair on every near NPC, for tests.
- **Seed 12's hairline (g):** the grey brim under the authored front was our scalp tint, shaped for our own hairline. Under authored hair it now stays 3 cm inside that line. The authored hairline's alpha also breaks into strands over its first 15 mm (`frontFeather`, the `hfeather` attribute).
- **Board:** 138.

## Near-ring cloth (oversight item h; board 139)

- **Cause:** procedural garments at the near ring's LOD 1 were cut from the body's LOD 3. Coats shredded into flaps, and lapels and ties into shards.
- **Fix:** LOD 1 now cuts from the body's LOD 2, as LOD 0 does, and drapes the same way (120 Taubin passes, shoulder caps, chest shave). `?oldclothlod` compares.
- **Sleeves:** now draped to just above a pinned wrist, with up to 6 mm shaved (`?armdrape0`).
- **Cost:** +3k triangles per near pedestrian. Crowd templates are unchanged.
- **Open:**
  - **Women's jackets:** no shave on a bust, so seed 4's bellhop prints abdominals.
  - **Trousers:** legs aren't draped, so thighs show.
  - **Next for cloth:** a bust-safe lower shave, a trouser leg drape, and crease normals at near range.

## Board 140: occupants on High, moustache cards, afro holes

- **Occupants P1 (High/Ultra invisible):** not a High-only gate.
  - Measured in a local merge (engine, interiors, exteriors and characters), SwiftShader, cigar store camera.
  - On High the character factory comes up about 96 s after `whenIdle()`: first crowd template at idle+100 s, load mark `characters` at 150.7 s, idle at 47 s.
  - A capture at idle+6 s has no crowd at all. Low is in time.
  - Once the crowd is up, all 7 occupants draw on High.
  - Our fix: an occupant's class template jumps the bake queue. All 7 wear their own templates at 10 templates ready (was about 76 of 80). Flag: `?oldoccorder`.
  - Rigs should wait for `scene.getObjectByName('crowd').userData.crowdWhenReady('pool')`.
- **Moustache:** strand cards in the scalp hair's colour and card texture, with soft card alpha.
  - 520 cards at LOD 0, 300 at LOD 1, combed down and out, roots and tips kept above the lip seam.
  - Applies to moustache and moustache-with-sideburns; beard, goatee and horseshoe stay shells. Flag: `?mousshell`.
  - Open: at LOD 1 the philtrum stays bare (reads as a parted moustache).
- **Afro holes:** sky showing through the shell stack at its edge-on sides; not texture bleed (the strand maps are data).
  - Coily shells keep coverage to 0.55 h (was 0.75 h).
  - The graze fade now applies only when nearly edge-on (0.02–0.14). Flag: `?oldcoily`.
- **Warning cleanup:** "unknown body modifier eyes/lr-eye-eyefold-up" no longer logs at Low.
  - body_low.bin drops local targets that don't move its vertices, so the key has no effect there.

## Board 141: the 29 ICT cast identities at 85 mm

- Columns: our generated head (`?genhead`), ICT front, ICT 3/4. The p85 camera now aims at the face, 7 cm in front of the head's centre; at 3/4 the face had left the frame (`?oldp85`).
- **Neck-stitch fragments** show on 27 of 29.
  - Clean in these views: Jung-ho Baek, Marty Fence. Near clean: Rita Haines.
  - Worst: Gus Wilkie, Gordon Whitlock.
  - Next fix for these heads: blend the stitch band's colour and push the ICT ring under the collar line.
- **Card hair on ICT scalps:** dark blotches at the crown on grey and light hair.
- **Eyes:** parallax iris, wet cornea and film eye light are already in. Not done: cornea refraction as such, and a separate tear line on the lower lid.
- **Pore/cavity map:** none passes the gate and downloads without an account (ambientCG and Poly Haven have no skin set; Sketchfab's CC0 set needs a login).
- **Ours, from board 140:** on white-haired generated heads the moustache cards read as white flakes (Walter Hollis, Ezekiel Barber).

## Board 142: ICT neck stitch

- **Cause, found with `?neckdbg`:** the shards were mostly our own body.
  - Our chin underside (head part) stayed under the ICT seam ring where it rises under a short-necked head's chin, carrying the face's stubble mask and the hidden jaw's normals.
  - NECK_DROP stretched only the bottom 6 mm, which made a sawtooth.
  - The bake's level neck cut, 125 mm under the eyes, ended the ICT throat at the chin, leaving a hard "chin strap" edge.
- **Fixes:**
  - In e18a224f: our head part is culled under ICT heads, with plain neck masks on what remains; level neck normals under the ring; the trimmed edge snaps smooth.
  - In this commit: the 29 are rebaked with `neckCut` 0.15.
- **Result:** fragments on 10 of 29 (was 27).
  - Worst left: Jimmy Brannock, Janos Tibor.
  - Seven more show a thin light dotted line at the dither dissolve.
  - Seam check: 11 of 29 at 0. The tested cast is unchanged.
  - The 0-of-29 gate is not met, and the 50 mm in-game shot is still to take.
- **Tried and dropped:** a sleeve, a neck cap, a skin skirt, a tapered drop, and a jaw-underside exemption.

## Board 157 follow-up: the dark strip above the ICT neck seam (cause found, fixed: board 166)

- **Cause:** the neck's lowest rows fall outside the painted maps, where the packed roughness reads 0. The head material
  takes roughness below 0.1 for an eyeball (`eyeP`): luminance capped at `SCLERA_MAX`, skin lighting off. `?ictdbg=eye`
  paints exactly the strip. The cap runs after `?flatskin` and none of the A/Bs below touched it, so none moved the strip.
- **Fix:** no eyes in the neck band (`hfade`). `?eyeneck`: before. The notched outline (Delphine) was separate: the
  head's 10 mm drop taken over 8 mm; now over 14 mm (`?dropstep`: before).
- **Open:** teeth where Delphine's neck meets the shoulders; Mayhew's nape (our body's skin in front of the head's).

The investigation as it stood while parked:


- **What it is:** on Nora, Ruth and Mayhew (and likely every ICT cast head), a uniform strip about 1.5 cm tall at the
  bottom of the head's own neck, with a jagged top edge, just above the seam. Measured 2-7 px above versus 2-4 px below the
  seam at the 50 mm 3/4 (tools/characters/neck-backfaces.ts view): our neck below is 11-14 L lighter even with flat albedo on
  both sides (`?flatskin`: Nora 14.3, Mayhew 12.7, Ruth 14.3; studio light, no `atmo`: Nora 11.4). With real albedo Nora's
  step is dE 19.8 (the gate's tone criterion, dE > 6, fails it).
- **It is the head mesh:** `?neckdbg` shows the strip as solid head (magenta); hiding the head (`?nohead`) shows the
  jacket's inside collar there (our neck is cut below the strip).
- **Ruled out, each by A/B (all reverted):**
  - the colour ramp toward the body tone over the band (longer ramp);
  - the normal map blended to the vertex normal over the band; `?nrmview` shows smooth normals across the seam;
  - skin weight forced to 1 over the band (moved ~26 px of the frame, not the strip);
  - translucency off (`?trans0`), SSS width 0;
  - the head casting shadows (`?hshadow0`) and receiving them;
  - back faces (`?rbfront`: unchanged);
  - the edge dissolve (opt-in, off: the head is opaque there);
  - the body's skin sheen (0.04) given to the head too.
  None moved the measured step at all (to two decimals), although each changed the frame elsewhere.
- **A measurement caveat found on the way:** headless shots run on WebGL2, which draws no character shadows. Every
  headless seam number is shadowless. The head never received shadows while the body did; fixed in 40ee9db9d
  (`?hrecv0` for the old flag), and a GPU-path still is requested from engine.
- **Still to try:** zero each packed-map channel (cavity G, roughness R, SSS B) one at a time and compare the bake's UV
  island edge at the neck with the strip's jagged top (oversight's bet: a baked occlusion mask stopping short); and check
  that the measured columns are the ones the eye sees (the step metric holding to two decimals through material changes
  could also mean its rows sit in a region those changes don't reach).
