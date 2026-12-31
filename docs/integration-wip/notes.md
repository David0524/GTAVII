Herald step: 346fe561b, then 284740bd1 (crown). Joint rooms commit (interiors). Do NOT run heraldgone.py (removes the new rooms; owner corrected 19:00): interiors index as it is. LUNCH_OPEN, LOBBY_LIVE true. Post Office colliders + massing open (engine).
Tenderloin off: NOT_MINE += 577,1744,2070,2525,3853 in tenderloin/index.ts; 5163 out of loop over TENDERLOIN_SETBACKS but KEEP in STACKED (5164,5172,5173 would come back). t_w30n_67a also holds 2317 (stays). 5163 = parts 5160-5175: tests/heroShellLeft.test.ts must confirm none left standing.
Garment: areaOwners test; drop THEIRS; bayfloors.ts after merge; join garmentCut (GARMENT_SETBACKS). Fifth: 271dc10c7, shopsOff 4369, landmark_far.patch. KIT 1.4: kit owner wants 120 m IRON_END, keep 'reach' + settle fix.
Sim b2e3cbbe0 after Herald: sidewalkSpot theirs, keep keepClearEarly. Weather 8dea903c6 own step: main.ts exposure * (1 - 0.62*storm.strength*(1-light.night)); MissionRuntime requires: ours; air.ts theirs; air.test: both; setWeather: (w) => { if (!climate.on) worldClock.weather = w; }
Characters 46b16141c+ then movement e2de8f818+ (walk_heavy off), then crowd. After Fifth: send commit to exteriors 4.
Tenderloin ground floors: head of branch 'Board 5: caption corrected', needs kit owner's yes on facade.ts bb6f20469.
Streets: 76bd4a608 is the last until sim sha; then 04cb79578 (newsstand with neutral headlines + Pershing, needs sim lanes). NEVER c3296c583 (story spoilers) nor 4d4ace130..d625d5fc3 (cover). Regenerate lawns.ts on conflict.
DEADLINE: return visit unproven by 20:15 UTC -> push candidate WITHOUT fronts fix (fault named in list), fix as own step. Then: Herald+crown+lobby+rooms; Garment ced963e63 (merges clean; patches wait for engine); KIT 1.4 when released (4b8e37390 has Garment's kit changes); Fifth 271dc10c7 (without the 277 corner).
Baked blocks: w23 dfa18dbc8 {"id":"w23","box":[-440,-284,-136,80]}; times42 f76fdc494 + timesnorth 2b0873727 only with 42nd's buildings. Herald baking.
Check per area: 10 shop windows, nobody sees sky through a shop (tools/integration/windows.ts); tests/doorsOpen.test.ts on every exteriors merge.
- 9.4.3 (421f10356: near-car fix, 15X 0001+0004) directly after the candidate, before Herald (optimizations first; oversight). CrowdRenderer.ts + tests/perfCrowdAgents.test.ts: engine's. Then 9.4.4 96d9fc5e6: glow.ts engine's, keep our adaptation, baked light, haze.
22:42: sim is 4917aca63 (replaces b2e3cbbe0); streets: wait for sim sha holding Pershing+Vanderbilt+Madison (b43c02ee8 not before). Fifth: 271dc10c7 + landmark_far.patch from 85e78f6ff + stand_out.patch (engine yes), later commits not (corner 271-281). 42nd: FacadeMaterial/meshBuilder out since aab0c9a76; send commit after Fifth. Garment racks patch only with sim 3b0688aa+ ; hero_signs patch yes. Crowd 49184011 (replaces fb542c46), needs sim 4de0c3f82/42c21ccf0+, NOT faces e4fee5458; CrowdRenderer keep both. Vehicles' bus riders step after sim. Low: weather 8191bb40 +11.9%, vehicles 3cc15850 +11-14% largest.
9.4.3: areaPower gone from facadeUniforms: powerAt() in Fringe/Skyline.
23:05: sim = 53f672058 (was 7590f5a27) (contains streets f5ab3ee14, tested). Herald: take f891c578c or newest (brown brick, waits KIT 1.4 brick). Food ec6e45fa5 after Herald. Fringe+Skyline+terrace from exteriors 4 BEFORE the opening is judged. Player let go order fixed 231450793. Loading 44b3ad998 = 7086c3e65 + 9.4.4. Corwin block to be baked again; w28 cbee00e03.
Light patch 96cb494c9 -> branch next37 (worktree lite) on next36; then golden-hour set fifth,bway,park,wflatiron; name the build to look critic; Low before/after. Oversight checks next step at frames 2, 8, 32. Streets newest 6436f50f7 only with sim building lanes.
- vehicles 0fe79c055 + 78153b1f7 cherry-picked on next37 (light step)
Oversight: story=0 for everyone's pictures: cherry-pick into next36/37 too
Weather newest 984d5b93d (replaces 8dea903c6). Baked: w23+w28+fd013597c cherry-picked in next32 (Herald). Loading 3e5d54f0e with KIT 1.4.
03:50: Fifth 271dc10c7 + landmark_far + stand_out = branch next38 (worktree fifth) on next37 (light): goes BEFORE Herald. 277 corner stays out.
Herald open: old collision above 9 lowered buildings (479,4126-4129,2626,61,456,4188,4189): ask engine to drop cut shell above new roof; far skyline check 4126,4128,4129,61,456.
Vegetation 225538de merged in next38 with own lawns; run tools/vegetation/lawns.ts AGAIN when streets Madison ground comes (or take theirs).
Crowd merged = next39 (n94) on next38; moves.bin kept in repo for tests, fetched only with ?newwalk
Crowd: wait for crowd's own pictures of 49184011.
faces 4862f8969 (cast heads 1024) with characters step: conflicts alone.
Food 167c5527f (?food=0) after Herald; interiors 2's rebuilt Mercy's 4590c4747 not in it (24 conflicts) - ask interiors; both sides in main.ts/testScene.ts.
old_steps.patch (exteriors 6, 4770f975a): waits for engine
Food: newest of food-74 (tool only over 167c5527f): run npx tsx tools/food/stands.ts after merge. Rebuilt Mercy's 4590c4747 (interiors-look-74) NOT in df272c33e: separate step after Herald, ask interiors for joint.
04:26 GARMENT: take 0cc1d4211 (exteriors-garment-74), replaces 104fdd2f8. Merges cleanly into cb6a852d7; both patches docs/patches/garment_racks.patch + hero_signs_all_fronts.patch still apply. Merged tree NOT looked at in the game by them. Restart Garment merge (next33) from it, on Herald.
04:26 HERALD: 92f7187ac = head, WAIT for final sha (W 34th Sixth-Fifth 17 buildings, new Garden, bank, New Yorker base; n35_2447 -> row2447). Engine must remove collision of Garden pieces 4190,4191,4192,4196,4197 in the SAME step (open plaza) + new heights W 34th. W 34th to Fifth: run areaOwners against Fifth/Empire State.
bakeCuts.ts: neighbour walls at fitted doors (d8550046a) keep on every interiors merge.
04:30 FOOD: take 6ff846dfd instead of 167c5527f, after Herald. ?food=0. Full suite last at 86669cf23: run it here. Since then models/pictures/tools/docs + 1 line src/food/places.ts (check that diff).
04:34 INTERIORS joint: claude/interiors-herald 9c1f17ab9 (both chats, incl 214b11244). After GARMENT fronts run in order: tools/interiors/m8Roofs.ts, clearHeroes.ts, bakeCuts.ts, doorsOpen.ts. After CHELSEA fronts: tools/interiors/perla.ts. tests/interiorsPins.test.ts fails until run. 3975 shopsOff not checked by them. WebGPU not tested by them. doorsOpen test at every exteriors merge.
next32 now has interiors joint 9c1f17ab9 + next38 (28a5d372b); door/area/pins tests pass 514; full suite + build still to run
04:34 HAIR: 45527e704 (claude/characters-74-hair, contains cb6a852d7; take whole branch) WITH the characters step (46b16141c+, faces 4862f8969). Not checked by them: Low frame time, Ultra, build time per person (staged build sliced?), Nick's dark bar in front of the ear being fixed -> wait for that sha. Look at: rain, dark hair, long hair over collar, WebGPU.
04:37 ENGINE 9.4.6 cccf36c3f (tag eng946): city data redrawn (117 new, 59 redrawn, 54 gone, 28 lower). NOT whole: 34 chunks clash with streets' work on ours (W 33rd as street, curb tapers, fence, furniture). Own step; code part can go first. After it: streets replays curb work on new tiles, interiors index/cuts/doors, exteriors on gone ids. data:shapes = npm run data:shapes. code clashes: main.ts PostFX.ts look.ts Atmosphere.ts chunkWorker.ts. Engine left out loading's rehearsal: keep ours.
ORDER (oversight 04:38): light -> Fifth -> engine 9.4.6 as own step -> Herald/Garment/42nd. crowd after Fifth. In 9.4.6 step: owners test, far version, baked light blocks with changed ids rebaked (ask baked light).
04:41 FIFTH in the 9.4.6 step: add 2834, 4130, 319, 3934, 3981, 2835 to SKIP in src/world/exteriors/fifth/index.ts (houses gone/moved/split). 152, 3137 fronts too tall until owner fixes (same outline). 213 false hit. Fifth owner merges 9.4.6 once it is on the branch, then new delivery.
04:43 STREETS: 85d775c6c (claude/streets-74) has weather's ground shader merged; in the WEATHER step take GroundMaterial.ts + streetDecals.ts from there, but keep PERF's lite branch (e7a6cdfcf / d02786bc5) - check it is in theirs. Their bus-sign test fails until sim's lanes. Checkerboard: judge on MY n38 New Game opening.png (opening crane camera), tell streets.
04:44 OVERSIGHT: once Low hdr + their 2 WebGPU runs pass: own commit look=hdr + gi=1 DEFAULT (?look=film, ?gi=0 back) BEFORE Fifth push; one line to every chat; gi falls back cleanly without bake; fix comment look.ts; check cutscene grades (a day film, a night film) and Low download.
08:40 LIGHT STEP passed: High night/rain/diner, Low hdr 12 pics + New Game, WebGPU both (mine + oversight). Only timing open. ORDER now (oversight 08:37): look=hdr+gi default (branch nexthdr in $S/lite) -> Fifth -> 9.4.6 (building changes only via engine's tool) -> Herald -> Garment -> sim -> crowd.
HERALD final 7594c1a42 (LOBBY_LIVE, LUNCH_OPEN I set true; six houses out of it). GARMENT: wait, they refit after I push 9.4.6; send them that sha at once even unchecked. Their cams (x,z -> x,y,z): church -458,-1155 -> -486,8,-1140; Ninth/W37 -1167,-1150 -> -1139,9,-1186; parking -1112,-1144.5 -> -1100,3,-1172; 1411 -500,-1312 -> -530,5,-1330; freight -801,-1157.4 -> -803.6,1.7,-1161.5. 920027 church height wrong in 9.4.6 (8 m, should be 25.4 to the peak).
KIT 1.4 passes (Low 0.98/1.01, High 0.92/1.01), sha to come, contains 7784d54da.
crowd n39: 2118/2119 (camera timing under load), 405 gameplay.
9.4.6 MERGE DONE LOCALLY: branch next946 in $S/shapes on next38 (tiles joined, rooms.ts run). To do: Tenderloin's 16 fronts, nexthdr merged in, full suite, pictures, far version, baked light blocks. Engine's glow.ts left out (ask look critic). Then push -> tell garment + fifth at once.
08:46 MOVEMENT c56d8f168 (walk_heavy ON, released by oversight; keep larger atlas number 870 when crowd comes; carries characters to 29daa6095). CROWD: 49184011 minus person i=285; nothing newer. KIT 1.4 = 09d4c6fc6 (exteriors-madison-sq; map heights 1 Madison + 1107 Bway: after 9.4.6 run tools/exteriors/mapHeights.ts + bakeCuts). HERALD hold: new sha on 9.4.6. BAKED LIGHT: all blocks rebaked (d4bb3a0d1), own step; newsstand black at noon gi=1: WAIT for cause before default look push. SHADOW FIX soon: CachedCSM.ts + Atmosphere.ts 1 line. ENGINE b1faf57e5: npm run data:graft -- <commit> --base 421f10356 (same result as mine); next batch with church height coming; also flower stand shopwork.json at -459.1,-444.9.
Cutscene grades neutral in HDR (oversight). First view blocked by pillar: UI session_01H4ZSJ9Htu5DPCDMJHKesiQ.
08:51 HERALD new sha coming, on 7784d54da + KIT 1.4 (09d4c6fc6), NEEDS 9.4.6 tiles. New ids drawn: 920010,18,19,22,66,68-71. So KIT 1.4 arrives WITH Herald (or take it as own small step before, after 946: mapHeights.ts + bakeCuts). Mercy's 6108-6116, One Penn 4199-4202/6129 on new blocks. My next946 already fixes 5 story marks, t_in4043, bay 10. Then rooms: interiors 9c1f17ab9 index again: rooms.ts, clearHeroes, bakeCuts, doorsOpen.
08:55 KIT 1.4 on top of 946: git merge keeps HEAD's chunks -1_-1,0_-1,1_-1 (graft/mergeTiles stops on them); then tools/exteriors/mapHeights.ts + bakeCuts.ts. Footbridge = code only. CORRECTED: 4653-4656 and 4658 are GONE in 9.4.6 (block 853), so mapHeights.ts throws; 4657, 4354 stay, 4355 already 66.4. Exteriors 1 must adapt the list and check the 1 Madison front.
08:58 15X SAVINGS: branch nextsv in $S/fix (on integration-74 82b801d8c, before default look): Low -10% main thread, High -6/-4%. ?stilltables=0. RULE for later merges: instance buffers written without needsUpdate would freeze (check crowd, characters, movement, sim, food, vehicles for DynamicDrawUsage); once-a-frame values = frameUniform(). weather's haze/cloud/wetness files will clash: keep frameUniform there.
09:04 ORDER (oversight): 15X savings/default -> Fifth -> 9.4.6 -> Herald -> 42nd (exteriors 4, sha on 9.4.6) -> Garment -> sim -> crowd. Take playtest camera patch 0c122ce62. DEFAULT look only Medium/High/Ultra; Low stays film/no gi until look critic fixes pale overcast (P_low_new_light.jpg), note in commit.
09:05 INTERIORS 2 merged: claude/interiors-look-74 020532ee1 (contains 9c1f17ab9; MERGE not squash; not run in game/WebGPU). Food conflicts: take rooms' side except src/interiors/foodSpots.ts (food's). STOPPER: WebGPU ULTRA black near shops (ext_shopglass 1 target vs 2) -> Ultra WebGPU in every step's checks.
09:09 FOOD e27897bbc (replaces 6ff846dfd; merges cleanly with interiors 020532ee1). ENGINE 9.4.7 263535e37 = with GARMENT, after 42nd. CAMERA: engine agrees one version (engine/missions/playtest); I have 0c122ce62 alone in nextsv: replace by theirs when it comes. WEATHER ground fix 8eccc60ca -> small step.
09:12 ULTRA WebGPU: confirmed by oversight (ext_streak, shopglass); ENGINE makes the fix; I take it when oversight confirms. UI: claude/ui-cutscene-triggers 84f2032d1+ (start pos -2.25,-22.2) comes with UI step, check with camera patch.
09:45 FIX fronts never complete on Low (>4MB set): next38 92ea0336e buildBudget.hold; cherry-picked to next946, next39, next32. Engine told.
09:30 BIG ROUND:
- DEFAULT LOOK now (Med/High/Ultra), tell every chat the sha, ask to merge before next pictures. Shadow fix 92b9a89e5 (look critic; docs/look/patches/shadow-offset.patch) same push if pictures hold. NOT low-cloud a995439de (new version coming).
- TENDERLOIN 3572c938e: fronts for 9.4.6 behind MAP_946 (tenderloin/map.ts): merge in next946, set true, remove my REDRAWN. 63119159c Low bay gap fixed. 9.4.7 version later same switch.
- KIT 1.4 = 09d4c6fc6 + cherry-pick 64cd87d93; nothing newer.
- HERALD 25828907c (for 9.4.6; not the head). glow.test out here; check claudette_bijou feet.
- 42ND 547682ead: merge code FIRST, then graft/rooms (rooms.ts etc.), patch docs/exteriors/cityShapes_test.patch. cams: 42nd W -690,5.25,-1549,94.2,2.7; S -752,4.81,-1560.5,167.2,13.5; N -812,2.67,-1534,-11.3,18.6; 7th -605,5.54,-1561,135,13.7; bus -868,1.54,-1404,46.7,10.6; 12:00 + 21:30.
- FIFTH later: 4030,494,3981,2655,3317 hand-built, their next delivery.
- CHARACTERS 0a4ddae20 (contains movement c56d8f168, faces f0ba22b3a). heavy walk ON (oversight released 24 Dec). Run full suite. Hair separately (sha pending).
- GAMEPLAY set 9 247ccdaa2; UI 587e0e6cc carries my build + set 7. I propose: gameplay merges my build after Herald is in.
- 15X stilltables check: per step.
PLAN: 9.4.6 with 16 fronts off = one step; then STEP KIT 1.4 (09d4c6fc6+64cd87d93) + Tenderloin 3572c938e MAP_946=true, remove REDRAWN, mapHeights, bakeCuts; then Herald 25828907c.
09:35 oversight: if one step blocks > 1 h, let the next independent one go first and tell. Oversight runs WebGPU Low/High/Ultra on each push.
WEATHER 34c194d6b replaces 984d5b93d (contains streets 85d775c6c). air.ts+test theirs; lanes.bin, sim/index.ts = sim's; main.ts: evenRain.on before any material; world.groundDry in applyLampLight list. frameUniform keep.
LOADING on 82b801d8c WebGL2: High start 34.4 MB (limit 25 FAIL), textures 394/616 MB (700 PASS); Low start 24.2 (limit 22 FAIL), 113 MB. Not 3e5d54f0e. Take cc18d7684, 5619da0ed, 88510b90c (9066f6653 already in).
TENDERLOIN after MAP_946=true run tools/exteriors/tenderloin_handover.ts + tenderloin_florists.ts.
09:38 STREETS: wait for next push (sim's lanes, Broadway, Times Sq east). NEWSSTAND numbers for list: (-233,-646.5) 12:30 High: gi=1 counter 3,6,5 vs 48,65,57 gi=0; page 32 vs 102; shaded walk 70 vs 104.
09:41 CHELSEA (exteriors 7) 0ab1107d5 claude/exteriors-chelsea-74: contains 7784d54da; after merge: tools/interiors/perla.ts (claude/interiors-tenderloin or 9c1f17ab9); on 9.4.6 set MASSES_IN=true in chelsea/pending.ts. Low +7..12% triangles, +8..12% draws there: ask timing (limit +5% frame). Unseen on WebGPU. ORDER unknown: ask oversight (propose after 42nd/Garment).
09:42 ORDER: ... 42nd -> Garment+9.4.7 -> Chelsea (with its Low trim) -> sim -> crowd. RULE for fronts: Low within +3% triangles and no more draws at the block's two worst views, or a time showing no loss.
09:43 VEGETATION dd2ce2bc (replaces 225538de): take WITH KIT 1.4+Tenderloin step (florists_w28.json is there); skeletons.bin+json together; lawns.ts on own chunks again. Check milky wet leaves (asked).
09:43 STREETS a08da155b (claude/streets-74): contains 82b801d8c, weather ground 8eccc60ca (the -16.5% one), sim 0603b5b5b, new ground Bway W27-32, W35-42, Times Sq E, Greeley. Data files together: lanes.bin busstops streets furniture curbtrash shopwork parks chunks. On 946: tiles via mergeTiles.py (GRND/PNT theirs, BLDG/WAO/DOOR ours); furniture/parks/shopwork via lists3 method; then lawns.ts, cityShapes (lanes vs houses). Not seen in game by them. = own step, propose right after 9.4.6.
09:44 42ND: a516e7f14 replaces 547682ead (stand-in marquees off in chunkFormat.ts). Rest of notes same.
09:45 ORDER AGREED: a1 -> Fifth -> 946 -> streets(+weather one commit, asked both) -> KIT1.4+Tenderloin+plants dd2ce2bc -> Herald -> 42nd a516e7f14 -> Garment+947 -> Chelsea -> sim -> crowd. If crowd's fixed release (seat heights, high stool pose: seated diner guests READ AS CHILDREN) comes earlier: before Chelsea+sim. NO PICTURES WITH SEATED PEOPLE until then.
09:45 STREETS fbed637bf instead of a08da155b (one curb fix). Expect ONE joint commit with weather 34c194d6b.
09:47 STREETS makes joint commit (fbed637bf + weather 9070a4ed0), then merges my a1 push (15X patches inside), full suite, sends sha. SEND THEM a1 sha.
09:47 GARMENT 66d7c986a (for 9.4.6, KIT 1.4 + 82b801d8c inside): after merge run tools/exteriors/garment_bays.ts, garment_doors.ts, bayfloors.ts in that order. 12 failures in their mixed tree untraced (cuts, story rooms, load spots, railings, 2 cutscene checks, b1107/row3782 signs, door of 436): check here. Not seen: 1411 at night, WebGPU, Low. Goes with 9.4.7.
09:47 PERF: foot shade (low-cloud.patch) costs 0.1-0.25% on Low: passes. Wait for look critic's NEW version (High too, not a995439de), then Low default look can follow.
PUSHED a1 7e2461348
10:00 BAKED 73db64bb5 (claude/baked-light-74): new bakes + tools/gi/rebake.mts --since <commit> [--dry]. 946 step MUST rebake (black patches where houses went). Later one line: if (gi) gi.powerCuts = () => power.cuts().
INTERIORS joint = head of claude/interiors-herald (=interiors-tenderloin) newer than 9c1f17ab9/020532ee1; after 946 push send them sha -> they run tools/interiors/refit.ts. Keep OUR index.
ENGINE offers 4824e437c (946+947 houses): NO, 946 now (owners fitted to it). Later commits: 1ca1e497c pillar (have), e5d4e1d9b lensCars, 282e1e6cb collision Post Office steps/1411/lot (needed for Herald/Garment), e97055918 businesses (3 clashes main.ts), e3a5f8117 skip (have 15X).
TIMING: light free; gi=1 costs High +10% frame, +10.5% main thread (2.6 ms).
TENDERLOIN: 3572c938e + git checkout 2a2deb9b3 -- src/world/exteriors/tenderloin/corwin.ts; decide on 507c050b4 (window variety; not seen night/Low/WebGPU).
NEWSSTAND: not light's fault; streets gives it a lamp; off the list.
PUSHED FIFTH 044040817
13:55 STREETS JOINT 5250a3510. BAKED 15b9e197f (removes 2.1 of 2.3 ms main thread; take). LOOK CRITIC 86b97ebb2 low-cloud (WAIT for their word on 7e2461348). WEATHER: later keep audio's thunder, drop 2 lines in AudioGlue. TIMING light step Low passes: -17.5% vs dcde, +15.4% vs 9.4 (was +45.9). Bus hitch 526->119 ms. 
nextkit = $S/fix (kit+Tenderloin+plants on 946, tests ok, chkkit.sh prepared incl. rebake w28+corwin). nextstr = $S/lite.
14:00 taken into next946: 15X eye-light repair, unmarked.ts, vehicles 2d5b8340d + 1542a62b2. Vehicles ready later in order: 5e32dfb48 0d2f7b490 3e2463343 297c4004b(main wiring) 1542a62b2 e3be54a5c. NOT their merge 21ef435b3. RULE half 2: no frameUniform for a value set in onBeforeRender.

## 14:02 UTC messages
- STREETS cameras (x,y,z,yaw,pitch; 12:30 clear; tools/streets/views.ts): bway_38 -447.5,4.839,-1165,15.28,0.10 | tsq_44 -588,5.173,-1728,13.50,-2.23 | w24_cross -33,1.234,-108,45,-7.69 | greeley -317.3,2.583,-758,1.25,-1.09 | stand_open -230.5,2.342,-648.9,137.6,-6.88. NEVER start a run at 20:15-20:30 (opening scene takes the camera). Newer streets head later.
- HAIR: 3d7e3d982 claude/characters-74-hair replaces 45527e704 (7e2461348 merged); full tests result to come. Ask timing for Low's frame time.
- OVERSIGHT: 044040817 WebGPU High PASS 15/15, 231/231. Ultra, Low running. Herald only with interiors' sha that clears the McAlpin lobby+canopy, one eye-height picture of the entrance to oversight.
- STREETS STEP now = streets 5250a3510 + baked light 15b9e197f (in) + LOOK CRITIC 1552240e3 patches (docs/look/patches/low-cloud.patch, then dark-values.patch; made on 7e2461348). Then Low default look HDR. 24-spot scorecard is taken on it.
- HERALD sha now d2c5d1082 (instead of 25828907c) on claude/exteriors-herald-74. Conditions: contains claude/interiors-herald 7cbda1a24 or newer with LOBBY_LIVE true; ~3 shop bays west of the McAlpin entrance have clear glass with nothing behind (interiors has it): look from (-270.5,1.7,-908) before release.
- OVERSIGHT: engine's fix for black WebGPU Ultra picture comes as one commit with their next push: take in next step after 9.4.6. From then: WebGPU High+Ultra TRIP with tile unloads (W 23rd -> Herald -> 42nd), __T74.shaderOutputs.wrong = 0, one picture at the end. 044040817 Ultra NOT passed (plain corner, no ESB, floating pieces, links stale 268 vs 33); High passed.
- nextstr2 ($S/fifth) = streets step joined with next946 newest + look critic's 2 patches + Low HDR + tree fix. nextkit ($S/fix) merged it (c88c44451).
## 14:18 UTC
- SEAT FIX = whole crowd 2a2485d84 merged as branch nextcrowd ($S/n94, on nextstr2): own step after streets, before KIT. Oversight wants looked at: necks closed on a dozen people; nobody under 1.52 m; a seat picture of each kind (tools probe --sit); Low's people cost vs step before. Hair 3d7e3d982 NOT in it (45527e704 is) -> merge it in.
- Low HDR default only if a time on Low shows no loss (?look=film vs default, two views, few rounds); else Low film in this step. Send streets sha to look critic together with oversight (24-spot scorecard).
- ENGINE: c98adf4cc (Ultra WebGPU wrong shader; __T74.shaderOutputs.wrong is a LIST) -> nextstr2; 9475ebe76 dropGoneFronts + houseIds.json (npx tsx tools/pipeline/massing/houseIds.ts) -> nextkit. Camera: base = mission play's ThirdPersonCamera.ts + overCars.ts with playtest's lensCap; leave e5d4e1d9b out. Lit office share: exteriors 1 can match (offices 16% at full night, homes 40%).
- LOOK: medium-shadows.patch (newest claude/look-critic-74) take; headlight-pools.patch WAIT.
- FOOD: 4f6362fdf instead of e27897bbc. With interiors 2's 3f202dd7e: main.ts keep both lines.
- HERALD branch nextherald ($S/build2): Herald d2c5d1082 + interiors 7cbda1a24 (index joined unit by unit, rooms.ts/refit/clearHeroes run) in progress.
## 14:36 UTC: PUSHED 9bcaf1b92 = houses 9.4.6. WebGPU High New Game still running (bi03lbu20). Asked interiors for the joint rooms sha for Herald (on 9bcaf1b92 + d2c5d1082 + 3572c938e); my trial = nextherald ($S/build2). Ext 3: take windows 2fcbb84be in KIT step (nothing later: not bf6b7c6d8, dc8c48375, a9ba46ca2). Ext 6's empty_sets patch NOT needed (hold).
## 14:42
- INTERIORS: for Herald take bdc49d277 (claude/interiors-herald), index theirs whole, LOBBY_LIVE true; crossed with my message (index must fit 9.4.6 houses) -> wait for their answer.
- STACK now: main 9bcaf1b92 -> nextstr2 ($S/fifth, build dist/str2) -> nextcrowd ($S/n94, +hair 3d7e3d982 +15X lamp patch 0002) -> nextkit ($S/fix, +Tenderloin 2fcbb84be +kit 2b29eaf43 +engine 9475ebe76) -> nextherald ($S/build2).
- Running: next1.sh (streets: timing Low looks logs/lowlook.txt, pictures, New Games, WebGPU), next2.sh (check label crowd). Then: people pictures (tools/crowd/probe.ts --sit, serves <root>/dist), chkkit.sh.
- TIMING measures Low look=hdr+gi vs look=film on 9bcaf1b92 (~1 h). 15X: five rain starts on WebGPU clean. Weather 8eccc60ca worth taking, not urgent.
- EXT 3: lot 990002 (Broadway/W 31st north side) must be in the KIT rebake (old house shadow on the wall behind). Whole 2fcbb84be merged in nextkit.
- 9bcaf1b92 PASS WebGPU High+Low at oversight. CHECK in streets build: Low corner house's flat tan shop panels at New Game (High has lit windows): play/str2-low-gl/play.png
## 18:50 UTC PUSHED c96fa64fc = streets step (Low film). nextcrowd ($S/n94) has Low HDR without bake (a6c1e78c9). Crowd: tests/crowd-same-clothes fails on their head too -> asked crowd (bake?). nextkit has veg b01aa98e + crownLight line. RULE (oversight): step adding >2% to High main thread needs named owner+plan. Timing: houses pass, Low look hdr+gi +21%, hdr gi=0 free.
## 19:15 UTC: Unreal OFF, freeze lifted (docs/PLAN.md on claude/awesome-keller-i9tmmu: own engine; renderer = chat "own engine" claude/own-engine-74, nobody else writes renderer code; download limits lifted; High/Ultra first; Low playable; 2% rule High main thread stays).
- nextcrowd de6889509 = c96fa64fc + crowd a3652769f + low-contact + headlight-pools + Low HDR + doors fixed; run next5.sh (label crowd3). Waiting for crowd: 2684 / photo_assistant (child rule), bake.
- nextkit must merge nextcrowd (index: door fixes!), then w28+corwin bake (chkkit.sh, check line commented out). next42 on it: 6 fronts lack houses 940051-53, marquee places houses[8],[9]; answers of ext 4 pending. STATE.md: mark Unreal parts overtaken at next push.
- GAMEPLAY 029b60cd3 (shop set, playtest passed; owner waits for food buying): 46 conflicts with nextcrowd, shop commits not separable. Asked gameplay to merge my pushed crowd sha themselves; goes in as own step right after crowd (oversight to confirm).
- MOVEMENT 55d401bfe (movement-74): full round clean on 998f01323; ladders line for KIT: marks: () => ladderDebug.length ? ladderDebug : [...(interiors?.ladders() ?? []), ...(escapes?.ladders ?? [])]
- nextkit: tests/ladder 'roof -1 seed 5: foot_l 5.9 m/s' (limit 5) fails only with crowd+movement joined; asked movement.
## 19:40 CROWD waits for its bake (late evening; new sha + 60a0839df headless fix, 523a89378 photo_assistant seed). So KIT goes FIRST without crowd: branch nextkit2 in $S/fifth (kit, Tenderloin 2fcbb84be, plants, Low HDR no bake, look patches, 15X lamp, headless fix, doors). next6.sh label kit2. nextcrowd/nextkit/next42 then get rebuilt on it. Movement 55d401bfe with crowd (needs their bake for hems). Gameplay told to merge only d4fec54a6.
- MOVEMENT f69d3cc21 (foot jump off ladders) cherry-picked into old nextkit ($S/fix = crowd+movement+kit).
## 19:32 GARMENT (ext 5): take with engine 9.5.0 map (63484ac1d), NOT 9.4.7; final sha to come; main.ts patches docs/patches: garment_racks, hero_signs_all_fronts (approved), garment_lot_cars, garment_stands (engine asked). FAULT: lamps/signals/poles black on 2nd page in same browser (engine told). Survey runs: story=0.
## 19:40 nextkit3 ($S/lite) = nextkit2 + Tenderloin 6444b0dd8 (kit d07ce9d4f): replaces nextkit2. 
- FOOD c50604b51 (replaces 4f6362fdf; merges clean on 9bcaf1b92; docs/food/cart.patch wait for vehicles). SIM 35cbd40de claude/nice-sagan-2jh4m2 (on own ground, not with streets' lanes: failures expected; separate sha to come; sim.setLoadingBays(list, chairs)). CHELSEA 77e5bf8fa (merges clean with tip; perla.ts; CINEMA_IN, NINTH_IN stay off). GARMENT with engine 9.5.0.
- ENGINE tip 1f28867a0: 9edad5eaa camera, 1f28867a0 (carts, canvas, New Game gate) -> nextkit4 ($S/fifth); 10ae97c99 walls by material (code only, then npm run data:walls) + 0c21c139f 3rd batch -> later with Garment (9.5.0)
- headlight-pools NEWER version 037bd05f7 -> $S/lighting_new.ts, copy over src/vehicles/lighting.ts in nextkit4 once tests/bake are done
- LOADING: feaf801ff + 0a1032e40 after KIT (small step together with engine camera e5d4e1d9b+9edad5eaa); a71c5e60a leave out; not 97678c043. UI newer 9d2c884f2; eb5551097 fails 4 tests.
- HERALD final c2908191a: needs engine batch 3 0c21c139f (=9.5.0, same as Garment) + interiors (LOBBY_LIVE, LUNCH_OPEN true). Told interiors to fit to KIT+0c21c139f+c2908191a, ext 3 to prepare map data for 0c21c139f. KIT 1.5 = 278d9e6bf (ext 1 will name), own step.
## Dec 30 10:20 (weekly limit back). KIT step = nextkit5 ($S/fifth): nextkit4 + bake + kit dad6779a6 (1.5, Low shop fix) + Tenderloin 3110d898f + engine fe599fe89, 8c61db540 (asyncLinks part) + two test fixes. Then: rebake madison,w23 (corner rebuilt), full check label k5, New Games, pictures, push. Save joins as bundle on integration-74 (no side branch: user's rule).
Next heads: Herald a795bfba6 + Garment + engine batch 3 (0c21c139f) together; gameplay shops; 42nd 533f4673e; crowd 36cc40aeb; Chelsea 69bc49034; Times Square 17de0faf5; sim 8fb297ba3.
## Dec 30 10:45 nextmap ($S/fix) = nextkit5 + batch 3 houses (0c21c139f, walls 10ae97c99) + Herald a91809588 (live rooms off) + Garment cf808c931 (racks, signs patches; lot_cars + stands wait for engine) + Tenderloin 8b3db618f MAP=950. Front tests 4948 pass, 3 fail: chairs in loading_bays.json inside houses (ext 5), row3505 gap 0.019 m2 (ext 2), 3109 shell over its top (ext 1).
Recipe: put the 3 mapHeights tiles back to c96fa64fc, graft.ts 0c21c139f, mapHeights.ts, walls/houseIds/rooms/clearHeroes/bakeCuts, doorsOpen --fix.
- HAIR e1e50280a; FOOD branch head + docs/food/cart.patch (only the food on carts) after 1f28867a0; TIMING wants KIT sha.
- nextmap = +Herald a0d8a46d5 + interiors 73a813fd4 + ba917b1b4 (index OURS unfitted, LOBBY_LIVE/LUNCH_OPEN true): waits for interiors' fitting. Give it to them in the bundle right after the KIT push (bundle needs KIT's commits on the server).
- nextsmall ($S/n94) on nextkit5: baked light 243a7dc0e, engine camera, loading feaf801ff+0a1032e40. Rebase onto pushed KIT, then full check.
- STREETS 559eafd19 (c96fa64fc in, suite clean): curb corners Fifth/W 23rd, crossing, stands, shed; sim still testing corners, lanes.bin not rebuilt; WAIT for the sha they recommend. Look critic's join hints: atlasKtx2 both lists; tiles take ours then tools/streets/corners.ts; main.ts keep shedLampList and crownLight.
- nextmap: engine 4da985c8b corrected houses, cityShapes test from engine tip, lot_cars in (engine yes to lot_cars + garment_stands). Engine tip has --exe= and nightrain patch for six.ts/play.ts.
- nextcrowd2 ($S/n94) = nextsmall + crowd 6b19e6c30 + characters/movement e7a51d3fe + hair e1e50280a; same-clothes, heads, seats, ladder tests pass. ORDER now: KIT -> small step + crowd together (nextcrowd2) -> map/Herald/Garment (nextmap, after interiors' fitting) -> shops -> 42nd. nextmap includes porch fix + Herald 1e044b9c3.
- nextcrowd2: + HUD waits for lens (core of UI 083f3a992). KIT k5: 2393 unit, 405 gameplay, 0 fail.
- ORDER confirmed by oversight: KIT, crowd+small, Herald+Garment, shops, 42nd, Chelsea, Times Square, sim. Crowd: stricter child rule (<1.62 m from behind; 1.68 m adult places) asked; no build is DONE before it is in.
- UI full step: UI tries joint head with gameplay a14b57564; until then only HUD wait is in.
- [30 Dec 11:06] GAMEPLAY sha for the shops step: a14b57564 (claude/gameplay-74-set), has d4fec54a6; own suite 2817/2821. Contains sim 8fb297ba3 + knock-out, rooms merge bdc49d277. OWN door repair in interiors/index.json (about 240 doors, 120 units out) = same fault as my 239 in KIT: two repairs, on merge take OURS then rerun doorsOpen, re-add only its shop rooms + Hanyang door. Keep: roomPeople.ts speaker, asyncLinks hurry/castPending (ours: 8c61db540 version).
  Fault (gameplay, not seen by me): Hanyang House (M4/M5 Mr. Baek) behind 1250 Broadway, street side plain dark wall; ext 3 tower1250.ts needs storefront 7 m from -238.5,-725.1 to -232.0,-727.8. Shut shop's rooms lit at night (interiors know).
- LOADING: asyncLinks-only closes the empty frame by reading; proof running, not closed yet.
- [11:10] KIT BAKES WRONG AT NIGHT (confirmed in code): scene.mts:125 hw uses raw green, kit 1.5 adds kind*10. Shop light far too strong at night on madison/w23/corwin/w28 (High; Low has no bake). Daylight fine. DECISION: KIT ships with them unless High night pictures too wrong; list as KNOWN FAULT, owner baked light, who rebakes all four on KIT's sha (fix, hours, name boards, orange band). Don't bake here until their scene.mts is in.
- characters 281ee30ce (level hems on Low) in nextcrowd2; check two people at Greeley Square on Low pictures; ask crowd whether bake must follow.
- [11:16] LOOK CRITIC joined copy (reachable from claude/look-critic-74 a8c03cb9f): 1380992ce = c96fa64fc + ext1 0284bb389 + streets 0c5f509ce + veg b002e905d + crowd a98986bc1 + weather 43e1a692e; e4219d1d9 = + low-contact + moon by phase. TESTS NOT RUN, tsc errors in tools/characters, CREDITS.md incomplete (don't take). Use as RECIPE for the streets/weather steps, not as a base: furniture/shopwork.json = streets; tiles -1_-1,0_-1 = ext1 then tools/streets/corners.ts (-25,-31 reach 45); props.ts trash bags = streets; atlasKtx2.ts = ext1 + streets' FINE "papers"; main.ts line shedLampList + crownLight. Weather's calendar will replace the moon patch.
- [11:20] KIT WebGPU High New Game PASS: opening + play pictures looked at: fronts 7/7 and 17/17, no black, cart/people/cars there; 687 draws, 3.10 M tris at play. Near-street wait gave up at 60 s (4 frames on rig; 48/58). Look at: big round gray steam ball over Cyrus cart in play.png (compare c96fa64fc; owner food/weather).
- [11:19] WEATHER sha: 52bb85ad8 (claude/weather-74) = c96fa64fc + streets-74 to 3bbce1a6e (Ninth Ave stand, Duffy Sq, site sheds; furniture/shopwork joined item by item) + low sun table, no green evening sky, Low haze, Low wet streaks 4 lamps, steam without grain + headlight-pools a6578b10d (skip, we have 037bd05f7: compare). 2138 tests ok on 43e1a692e. Low NOT seen since e1079456d (before sun table) -> look at Low myself. With this, weather + newer streets become ONE step, after sim (or earlier if a slot is blocked).
- [11:25] KIT Low noon looked at: w23rd, wflatiron, park, greeley, bwaynorth OK (bwaynorth settled after greeley: waiting-front fault gone in this one visit). FAULT small: Low hoopcard fence gray at Greeley (black before), plane tree on the fence line -> vegetation asked. Not blocking.
- [15:33] LOADING withdrew the frame worry: KIT 78 frames vs 044040817 82 (same span) -> no hold. Empty frame closed with asyncLinks only (GL+GPU).
- EXT1 2ac365a16: WebGPU High NIGHT ok; DAY not yet on it (they do it). Merged in $S/fix (uncommitted, index staged; front tests running).
- SHOPS joint head UI+gameplay: fae2b2be7 on claude/ui-cutscene-triggers (= a14b57564 + UI + narrative 0ef1f47dc + food's 35 pictures, on d4fec54a6); 2398 pass, 1 known (layers seed 10); 405 gameplay + New Game not run; 083f3a992 core clash trivial. USE THIS for the shops step instead of a14b57564.
- KIT Ultra/lot runs were killed 15:37 by memory (bayfloors.ts tool beside two browsers). RULE: no tsc/bayfloors/tests beside 2 browsers.
- nextmap: Garment 3c148aa3e merged + stands line in main.ts; racks' sim.tailgates arg only WITH the sim step. bayFloors regenerated. Open: front tests, interiors' fitting, full check.
- Herald 9d5b4eea4 merged in nextmap. Two Penn steps switches stay OFF until ext2 sends two lines (engine a1f842a4b).
- [15:42] Oversight: HAIR with the crowd step (e1e50280a in). Crowd newer head 175884f1d (faces, characters 626530477, police shirt license fix); asked crowd for one sha + bake/hair + child rule. Hair newer 821f1123a.
- [15:48] CHELSEA sha: 3ba57f88f (claude/exteriors-chelsea-74), replaces 77e5bf8fa/69bc49034. 2298 pass. In the step: BATCH3=true in src/world/exteriors/chelsea/parts.ts (nine more fronts, not in full suite), run tools/interiors/perla.ts after; CINEMA_IN, NINTH_IN stay off; six.ts only views added.
- [15:50] ENGINE batch 3 now 3cb6ce97d (instead of 4da985c8b): +7 houses, 3 lots, 511-517 Ninth, Two Penn forecourt a1f842a4b (off), shop boards ebed1ebc6 (shopfronts.json, src/interiors/shopList.ts; WebGPU unseen). After KIT push: graft in $S/fix. WATCH play.ts WebGPU High on it: "renderPipeline_veh-shared-signs_416 Binding type buffer vs sampler" -> vehicles + engine.
- [15:51] CROWD sha c8b2de59d WITH the height rule (instead of 6b19e6c30); full suite + board of shortest twenty pending; NOT done before oversight has seen the board.
- [15:53] FIFTH sha: ea20ba662 (claude/exteriors-fifth-74), 2212 pass; many new Fifth fronts + Marble Collegiate. After merge: npx tsx tools/interiors/shopsOff.ts 4369 4030 494 4080 2066 3981 2655 3317 1055 2835 2834 536 2433 3325 4910 947 948 (check ids vs batch 3 and our index first). fifth444.ts to be registered when batch 3 is in. LOW NOT MEASURED, WebGPU not seen. Slot: right after the map step (needs batch 3); not in oversight's order -> tell them.
## 16:00 KIT PUSHED ec4861d42 (named to oversight, timing, PERF, baked light). nextmap fb9186d88 = KIT + batch 3 (3cb6ce97d data+code, frontSolids 282e1e6cb) + Herald 9d5b4eea4 + Garment 3c148aa3e + kit 2ac365a16 + rooms code; 8059 doors 0 blocked before fitting. e97055918 businesses (engine) NOT in: ask gameplay in shops step. nextcrowd2 26b06785e = KIT + crowd c8b2de59d + small step; check c1 running.
KIT fault: corwin_lobby traced light stale -> interiors.
- [16:03] Oversight confirms FIFTH right after batch 3 (after ext6 measured Low + WebGPU). NARRATIVE a828388c5 (claude/sharp-maxwell-jnb6hr) tests/oldNames.test.ts + json: take in the shops step, send lines to owners. TIMING: c96fa64fc High measured vs 9bcaf1b92: frame -16.7%, main +1.7% clear; rain frame -21.4%, main +8.4% (range -13 to 18). KIT timing after own engine's lamps (~1h).
- [16:15] c1: 3 failures (m12 layout came via crowd from interiors' df272c33e; reverted to main's. In the MAP step the counter moves: there take the moved layout 2c8a03611 = c8b2de59d's; content/lights excluded in massing/spots.ts -> tell engine). Crowd step carries ~3100 lines of newer room code + new corwin light: check Corwin lobby warning in pictures.
- [16:18] ENGINE: e97055918 (OwnersBook, bought cars, 27 lines main.ts) goes in the shops step WITH fae2b2be7; on clash keep engine's, tell them. ead3c522d = 12 heights, 11 tiles: graft on nextmap (base 3cb6ce97d). veh-shared-signs fix coming.
- WEATHER sha now 4a1411423 (streets to d2cee346e; moon.ts, CachedCSM no shadow maps on moonless nights; drop a6578b10d; skyModel.test one line changed on purpose, look critic must agree; WebGPU/Ultra unseen).
- [16:25] nextmap: Herald b790b2136 merged, Two Penn's steps ON (FORECOURT.live). Unit walk test passes; BEFORE THE MAP PUSH walk the three flights in the game once (z -710, -743, -776; x -625 to -644): if feet off -> live false, tell ext 2. Interiors work on 720a91034/fb9186d88 -> merge theirs on top.
- [16:35] c1 result 26 fail: crowd's branch carries interiors' newer room code (NEEDED: kit/seats.ts measures seats). Fixed: liveBays.json = KIT's (theirs is for the later map), M12 layout = KIT's, Arden lobby light baked again; Corwin lobby fits in this step (cures KIT fault 4). ladder seed 24 flickers by lot. IN MAP MERGE: liveBays + m12 layout + Arden light must come from nextmap/interiors, not from the crowd step.
- running: next10.sh (bake + check c2), then next9.sh (pictures c1 label).
- [16:13] FIFTH: Low measured by ext 6 (church +1.3% tris, 264 +0.2%, facade draws unchanged) = within limits. Final sha to come after WebGPU pictures (6d3a5e7a6 now; NOT ea20ba662). Set MAP_952=true in src/world/exteriors/fifth/index.ts on the batch 3 map. fifth444 stays OUT (no houses 900109-111). shopsOff list += 900031 900032 900038 900068 940001 (1055 is now 940001).
- [16:18] nextmap: engine 9ca74a80d grafted (444-448 Fifth three houses back -> fifth444 CAN go in, ask ext 6). Interiors + ext 6 told.
- [16:16] FIFTH now 41ba8fb1f (262 party wall fixed); 77/77 with MAP_952; full suite + WebGPU still to come. INTERIORS: ~1 h to one sha from 720a91034, will merge b8d97b00f; contains their 1400d0993+, shut shops' night lights fixed.
- [16:20] hair 98f80822d merged in nextcrowd2 (not c8b2..cbced4ab5: grass sitting, owner has not named it). check c2 restarted, then next9.
- [16:21] ENGINE patch docs/patches/shell_swap_nextkit.patch (claude/tenderloin-74-engine-qi54lt): front + plain house drawn together 1-2 pictures. WAIT for engine's OK, then map step. veh-shared-signs: 1 clean High start, 2 more running.
- [16:25] EXT 3: lot cameras in lot.json (lotb, lot; noon) for the MAP step. SHOPS step: Tenderloin 941829f19 (Hanyang House front, needs a14b57564's door; 6371 slab cut at 1250 Bway). Kit saving 5dcdce6b0: -7% triangles over all fronts on High -> via exteriors 1; take in the map step or Fifth if ext 1 agrees.
- [16:29] EXT 5: no black lamps on c96+batch 3 (7 views High WebGL2 day). Garment stays 3c148aa3e; tip has 133 new fronts W 35-39 Fifth-Sixth, NOT yet.
- [16:38] GREELEY SUBWAY STAIR (after the map step, e.g. with Fifth): engine 381563dd0 (3821, 3875 out, covered stair cut) TOGETHER with Herald d9ea315f6+ (COVERED_SUBWAYS, 'subwaycovered', Two Penn landing/hedges), streets' newsstand, ext 3 takes both ids out of rows. Tell ext 2 when pushed (they look at stair + 412 Eighth 1452/1454).
- [16:39] SIM sha 0a54fd823 (claude/nice-sagan-2jh4m2) on d4fec54a6, replaces 8fb297ba3/35cbd40de; take public/data/lanes.bin WITH it (check vs streets' newer sidewalks + weather step). No police changes of gameplay in it (a14b57564 has them; shops step brings sim 8fb297ba3 + knock-out: keep). With it: racks' sim.tailgates arg in main.ts. Headless only, never seen in a browser.
- [16:40] STREETS ef3f69c30 = Greeley newsstand, one furniture entry, only with/after engine 381563dd0. Rest of streets-74: sha comes separately.
- [20:38] ORDER (oversight): crowd, map, shops, 42nd, Fifth, Chelsea, Times Sq, sim 0a54fd823, vegetation, weather. Crowd needs board of twenty + NEW SKIN TONES. KIT TIMING passes: Low -2.2/-3.0, walk -1.6/-1.6; High -0.4/+1.0; Sixth W30 High main +5.0 (repeat). 
- [20:55] steam ball + checker patch: trying weather's Steam.ts (54e6014f7) alone in n94 (uncommitted), run next12 (build c3, New Game High GL); weather asked. wflatiron low head: next11 lists people.
- [21:00] n94: lane fix + steam committed; Corwin/Arden to be seen in browser (c3).
- [20:50] SIM small fix coming (sim.setInteriorTier throws if interiors ready before sim) -> crowd step. play.ts now fails without rooms.
- [20:52] CROWD: take none of 243be6bfb/63f042c7e/32c3d714a; one sha with bake (skin tones, hair as head, umbrellas, 42 new people, raincoats) ~1 h, then board of twenty. Low head can be watch (bent), pickup, seat. While waiting: map step may go first when interiors' sha is there; prepare SHOPS join in $S/lite (branch nextshops from nextmap + UI/gameplay).
- [20:56] deleting old dists was DENIED by auto mode: don't; 8.6 GB free, reuse labels c1-c3/k5. Asked user.
- mannequin fix f8813dd96 (stage.ts) in n94 and nextmap (+windowSets). Check a Fifth show window picture.
- [20:54] CHELSEA sha now 5bc3fdc0f (2333 pass). areas.ts: take THEIR two live chelsea lines. Switches on batch 3 map: BATCH3 (chelsea/parts.ts), LOW_ROW_IN (chelsea/w23eighth.ts), LOWER_IN (chelsea/w23rest.ts, only if 3424 is ~21.5 m). perla.ts after.
- [20:55] FIFTH FINAL sha 6ba45d279 (2212 pass; WebGPU High day+night seen; Low ok). Recipe: conflicts outside src/world/exteriors/fifth = nextmap's; then facade.ts BuildingSpec `covers?: number[]` after gameId; garmentCut.test.ts family uses q.covers; MAP_952=true; after interiors: shopsOff 4369 4030 494 4080 2066 3981 2655 3317 1055 2835 2834 536 2433 3325 4910 947 948 (NOT 9000xx/940001). They must look at mannequins (asked). Old walls inside fronts: mcalpin_roof_5660, _5659, sb5177_g_16_0 (ext 2 / ?).
- SHOPS joint head now 9ae84952d (UI; full suite pending); UI merges the pushed map step itself, with e97055918 + 941829f19.
- nextfifth in $S/lite committed (MAP_952 on); front tests to run; shopsOff after interiors.
- [21:00] baked light fe11c97b7 merged in n94 (four blocks redone; look: Herald 21:30, W 23rd sidewalk ~107-110; blackout). Light files 2x bigger (tell loading). c3 build includes only if not built yet.
- [21:06] curb corners Fifth/W 23rd in n94 (tool corners.ts -25 -31 45 --write + callbox). SAME must be run on nextmap after merge (tiles binary: rerun tool).
- [21:07] SHOPS: UI's head from 20:59 on also holds food-74 72a17f541; sha + suite numbers to come.
- [21:09] GREELEY STAIR complete set: engine 381563dd0 + Herald 416ec6c19 (in ac4dc6d8b) + ext 3 65f1f57a0 (one commit) + streets ef3f69c30 (one furniture entry). Join right after the map step (with Fifth). Then tell ext 2.
- [21:16] nextmap: Herald ac4dc6d8b + square.ts of 29a3ad8af in. MAP PUSH BLOCKER (ext 2): interiors must drop units of 4380 (rooms stand inside Krumpette's windows). Look at Krumpette's windows + McAlpin at eye level.
- [21:20] nextmap has kit e8ff41dcc (+ 3587 20.2 m). WAIT for ext 1's WebGPU day/night result before pushing. After interiors' sha: merge, mapHeights again, bayfloors, corners.ts -25 -31 45, callbox, doorsOpen, Fifth. Kit commits c33a9b584 etc of ext 3 not in.
- [21:22] VEHICLES 11a28d4f4 (claude/youthful-newton-py223e, on e0c9caa0f): needs a slot, ask oversight; conflicts effects/lighting/VendorProps. veh-shared-signs still open there. Kill: vehdrivers, vehsame, vehnightmirror, vehcabin.
- [21:25] low head = id 1319 seated man 32, 1.71 m on a park bench: harmless. Engine shell_swap patch checked (Low): put in n94. ENGINE NEXT MAP a6db75ee6 (on 381563dd0: Greeley stair, 7 heights, 3 houses Bway W 29-30, 4-6 W 40th) = batch 3's successor, with the Greeley set.
- [21:27] OVERSIGHT: whatever is ready goes, one step at a time. VEHICLES own step (conditions: full suite on KIT, WebGPU High, rain picture, TIMING at Fifth/W 23rd). Small ones when shas come, each alone: sim interiors fix (crowd step), 15X drawing order, baked light day eye (+1 stop shade), engine release of merged fronts' arrays (~360 MB). CROWD sha condition: short striped dress person (reads as girl) out.
- [21:29] STREETS sha a7114833e (2153 pass; contains newsstand ef3f69c30). Join in ONE step with engine a6db75ee6 (Greeley stair; chunks/world/parks/StreetFurniture/World.ts clash: use graft, then check round corners Fifth/W 23rd + north chunks -4_-10,-3_-10), Herald stair, ext 3 65f1f57a0, weather 4a1411423. papers.py/sheet = streets'. Fringe.ts streets+ext 8. WebGPU being checked by them.
- [21:31] STREETS: WAIT with a7114833e (fruit stand too heavy); new sha to come. Fallback 479840f85 (tested, no single fruits).
- [21:34] SHOPS sha 898ff797b (UI joint; 2481/2491, 4 known fails: cabLive, footEscape lvl 3 (gameplay), layers, oldNames). Head 39165feb6 = + missions 2 dbf6c5eab. UI waits for map AND crowd step (M32 pretzel needs movement clips). Tell them on push.
- [21:44] cart ball CURED (seen). Plume checker NOT cured by weather's Steam.ts alone -> weather, picture pushed. Rooms 8846 in play check.
- [21:46] 42ND sha af1b20898 (contains d4fec54a6 + Herald d2c5d1082; Low/WebGPU seen on 64a713fbf). Told to go onto nextmap (batch 3 -> new house numbers, RESHAPED out). garmentCut rule: record whose middle lies in our outline = own slice; HERO_GROUPS no neighbors.
- [21:48] GREELEY: engine 66bbf62f9 (has 381563dd0 + paving under stair, one bench out); Herald newest de0dfe7d3.
- [21:52] crowd b86af6613 merged n94; check c2 running, next15 = New Games + pictures (GPU High, Low, High, Ultra).
- [21:58] LAMP GLARE fix: streets a931d0fc1 StreetLights.ts + tests/lampGlare.test.ts only; take after streets shows a night picture (S/glare.patch).
- [22:00] SIM sha 37f250703 replaces 0a54fd823 (sidewalk fullness, no trucks parked at night outside Garment, sirens); lanes.bin same.
- [22:03] MISSION PLAY (session_01H4ZSJ7p9WiNf89evYHxCtn): docs/kit_merge/ on claude/mission-play-74 = solved conflicts KIT vs missions; passed to UI (asyncLinks: KIT records + castPending/hurry).
- [22:05] crowd 6a3858e78 in n94 (dist c2 pool.json copied). NO PUSH before oversight has seen the board. 42ND now a8701819c (on 97419e2e7), full suite to come; told to go onto nextmap.
- [22:09] crowd f2705c175 in n94 (hair shine mid distance). next15 rebuilds c2 first.
- [22:11] VEGETATION 6ae1773d7 (claude/vegetation-74; 2148 pass, WebGPU High 0 errors): main.ts 4 spots (crownLight in gi.sunAt, Beasts+parkLife imports, beasts line after pigeons, guard.run('animals')), new public/vegetation/benches.json. After sim, per order. Greeley fence later.
- [22:13] kit e8ff41dcc WebGPU High day+night OK -> map step waits ONLY for interiors. 9e26558fb (12 more fronts) = step after.
- [22:16] nextmap has interiors 44cca545d (trial, not final): 7807 doors 0 blocked; Arden light stale in my tree (rebake at the end with bakeRooms --threads 4); index row 3587 via mapHeights.
- [22:21] GREELEY newsstand: ef3f69c30 + 69aacab3e -> ["newsstand",-314.85,-755.4,0]; engine 66bbf62f9.
- [22:20] c2 FULL PASS (2519 unit, 405 gameplay, 10 neck) on b86af6613+; since then: 6a3858e78 pool line, f2705c175 shader line, windows.ts, lamp glare (streets a493f76e9). Remaining: build+pictures (next15), OVERSIGHT's board OK, sim rooms fix if it comes, streets' night picture.
- [22:27] LOBBY LIGHT works in game (0 failed; Corwin noon+night, Arden noon). Faults seen in c3 (crowd c8b2+hair 98f8): flakes floating round head seed 400389912 -> hair; 1.75 m woman 50 in short dress reads young seated, seed 3203132074 -> crowd.
- [22:29] FIFTH later commits (step after): shopsOff + 1441; after interiors' LISLE_DOOR also 1036,1623 (1364 interiors does); engine map de886e5e7+ -> MAP_953=true. Final sha to come. 6ba45d279 stays for now.
- [22:33] CROWD: skirts 11-17 cm below knee for all women w/o gray hair; new sha ~22:35 server time +30 min, board 40-60 min after. next15 runs on f2705c175 meanwhile (New Games count, people pictures must be redone). Map trial full check m1 started.
- [22:36] lamp glare seen by streets (22d5f21e1 shots/streets/23_lamp_glare.jpg): condition met; look at it once on WebGPU.
- [22:40] nextmap: square.ts + letterGlow.ts + tests/frontNumbers.test.ts from Herald d401cccea (NaN in McALPIN's P).
- [22:42] VEHICLES frozen fc837f1c5 (KIT merged; 2420 pass; WebGPU High PASS; rain seen; Low/Ultra in the city unseen). Waits only for TIMING (~2 h). On joining: lighting.ts tintRear theirs; VendorProps/effects theirs (superset of cart steam). 42ND: WAIT, do not take a8701819c; final sha to come (doorsOpen 48 fixed on their old map; must go onto nextmap anyway).
- [22:46] nextmap: square.ts+letterGlow.ts from Herald f5d9c448c (glow without hard corner; unseen in game: LOOK at Krumpette's at night).
- [22:55] BAKED LIGHT own small step 6ec8fb3df (on fe11c97b7): day eye (?dayeye=0), lamps 34 m (?lamprange=20), 4 block files re-encoded (take with code). Look: Low by day in a shaded street, WebGPU, High. PICTURE TOOL must move the PLAYER with the camera (six.ts only moves camera!) or eye reads shade as sun. Conflicts main.ts setLampGrid + eye line.
- [02:50 Dec 31] SMALL STEPS on KIT (branch step1 in $S/build2): 1) asyncLinks eceaaff90 + gate + lamp glow [label s1]; 2) shell swap; 3) front memory (patch + 1 line World.ts); 4) baked light 6ec8fb3df. Tool: smallstep.sh <tree> <label>.
- [02:39 Dec 31] BAKED LIGHT: WAIT with 6ec8fb3df, final sha to come (WebGPU, Low, Ultra, walk film, cost on Low first).
- step2 = step1+shell swap; step3 = step2+front memory (branch step3 in $S/fifth).
- [02:41] INTERIORS final sha in ~30 min (nextmap 8790a515a merged, 7805 doors, all lights fit; 4380's 18 units flagged GONE=16 in field 11 = fine). FOOD 559cb24e8 (needs interiors 2 8a3292085+; cart.patch still open; tell food + look critic the commit). EXT1: after-step sha to come; interiors: storeys 3665 4.60, 3554 4.40, 1395 4.40; 28-30 W 23rd columns no collision. STREETS rest: c870b273f tested / 50420983c running; wants base: gave nextfifth.
- [02:50] n94 = crowd f0c99f99e (skirts) + hair d33f19209 + step1. Full check + pictures to run AFTER step1's run (label c2 again): look at Corwin sofa, bar stool, hair flecks seed 1660203641, flakes 400389912. Board -> oversight.
- [02:53] sim rooms fix fd8cf0e7c cherry-picked in n94.
- [02:52] s1 checks: 2397 unit, 405 gp pass. next18 = crowd final pictures after s1 + c2 check.

## 02:53 streets
- 50420983c full suite 2158/0 fail (take over c870b273f). eb186c032 (poles, trenches, flags) pushed, own tests only.
- Streets merged eb186c032 onto nextfifth 86f96e83e, suite running, bundle to come. Touches also chunks -1_-1, 0_-1, -3_-10, -4_-10, furniture/curbtrash/shopwork/busstops.json, lanes.bin.
- On a later map: take that map's versions, then in order: northGround.ts --write; corners.ts -18 -32 30 --write; furniture.ts --write; curbTrash.ts; shopWork.ts <tenderloin bays from heraldbays.ts '^tl'> content/exteriors/garment_doors.json; busSigns.ts --write; data:lanes.
- CHECK: my own corners recipe was "-25 -31 45" + callbox; theirs is "-18 -32 30".

## 03:00 F fault (oversight)
- 82a797134's controller change reads F twice in a car: nobody gets out. In gameplay-74-next/-set, UI 898ff797b, ui-cutscene-triggers. NOT in KIT, steps 1-3, nextcrowd2, nextmap, nextfifth, fc837f1c5. Fix 7e42f57c6 (mission-play-74-b, src/main.ts + tests/pressedOnce.test.ts). UI + gameplay told; shops/gameplay go in only with it.
- tools/integration/carStep.ts in play.ts (67b6d672a, merged in step1): car in, drive, out with F, walk. NOT YET PROVEN in a game: first proof = s1 low/high GL runs. --nocar leaves it out.

## 03:00 exteriors 1
- Next step sha = 5ba1d1efe (not 2e3d7735a: that moved shop bays of 184 Fifth and 43-47 W 23rd). They compared all fronts with e8ff41dcc: shop heights, bay edges, trades same; interiors need no refit. Two columns at 28-30 W 23rd stay. Suite 0 fail (theirs). Frame time vs KIT + WebGPU day/night to come. Not based on nextmap yet. NOT part of the map step (that has e8ff41dcc).

## 03:02 UI shops step: take 61b92a6b6 (claude/ui-cutscene-triggers), NOT 898ff797b
- 898ff797b: F fault + M2's Hollis film 21 m from his room. 61b92a6b6 has both cured, d442ee65c merged (conflicts main.ts, asyncLinks.ts [castPending + hurry kept], bakeCuts, rooms index/cuts, window_cards, CREDITS).
- New: film ground cleared of carts/steam (tests/filmGround). Low: people in rooms take room light by default (?roomlight=0 off), +0.5 % but scatter 6 %, being measured again.
- Full suite not run on it (theirs). When joining: asyncLinks also has engine eceaaff90 from step1. LOOK at Hollis's film on High (they saw Low only).

## 03:08 memory
- s1 WebGPU High New Game was OOM-killed (renderer 4.4 GB) because I ran check.sh beside it. New rule: WebGPU High runs ALONE. s1 GPU had reached control with 17/17 fronts, guard 0.
- Oversight: sim fd8cf0e7c (rooms before sim) goes right behind step 1. Cherry-picked onto step1 in build2; ONE run for both (label s1, small2.sh), two commits. After PASS: push, new KIT sha, tell TIMING and PERF first, then all builders. Then step 2 (tree fifth, branch step2, label s2; not tested yet), step 3.

## 03:06 food
- 8e5401d7d (claude/food-74) replaces 559cb24e8; needs Interiors 2 at 2d49b16c9+ (loaves). UI brings it into the shops step (UI has the sha).
- After vehicles fc837f1c5: docs/food/cart.patch (new version, only src/main.ts). Conflict only docs/CREDITS.md: keep both. Carts not run on that merge by them: LOOK. Their last full suite was on e7dba78d3.

## 03:11 car step PROVEN on KIT Low WebGL2 (k5-car): in (smash), drove 2.2 m, out with F, walks; 8846 rooms; PASS.
- Small: engine sound worklet t74-grains gets rate < 1 while the car stops (clamped, warning only) -> audio. /content/barks/witness.json asked for, 404 -> gameplay/narrative.

## 03:14 streets map step ready
- claude/streets-74 1ab618227: docs/streets-wip/mapstep.bundle -> local branch streets-mapstep a5d78f404 = nextfifth 86f96e83e + eb186c032 + everything laid out again. README beside it has the steps for a later map.
- 7136 tests, 6 fail = same six as nextfifth alone (clearance x2, Arden light x3, tenderloinDoors): interiors' sha cures them.
- Greeley newsstand needs engine 381563dd0 in the map, then furniture.ts and the later steps again.

## 03:15 crowd board of the twenty shortest: shots/crowd/014_shortest_twenty.jpg on claude/crowd-74 (from f0c99f99e), with oversight; push waits for their word.
- Optional baf386dbc (clear umbrellas out) = pick alone, AFTER the crowd step (c2 is built without it). Known, next step: no. 693 barefoot look, hair under ice cream seller's cap.

## 03:15 interiors' final map sha 960318eca (claude/interiors-map-fit; contains nextmap 8790a515a). Not seen by them: WebGPU, Low, Herald show windows, frame times. They changed exteriors' facade.ts bayKinds(). Re-run order: docs/INTERIORS_PROGRESS.md "Rooms on the new map". Open, later: missing walls towards next room. Full suite 7011/1 on the commit before.
## crowd: board passed by oversight with a condition: a NEW sha (raincoat off one person, broken umbrella out, shoes). Then difference + New Games only. I picked baf386dbc onto nextcrowd2 (8f422c51a); c2 build stopped, next18 stopped -> rebuild and relaunch with new sha.

## 03:17 
- weather: PostFX steam steps 16/20/28 (was 16/12/16) taken into nextcrowd2: checker plume cure. LOOK again at 20:16 vent 7,-24. Weather branch now c0366acf5 (2151/0; contains streets up to d2cee346e; keep KIT's headlight pools; new SunGlare.ts, moon.ts); newer sha soon.
- map step: 960318eca joined = 2423200b5 in $S/fix; mapHeights nothing to do, doorsOpen 7805/0. Round corners NOT in map step (crowd step has them: whichever is second reruns corners.ts + callbox).
- nextmap has step1 merged (531ae4793); asyncLinks = step1's. quiet tests label m1q (quiet.sh: killed first when memory runs out)

## 03:19 crowd: new sha ~03:35-03:40 (long coats only >= 1.70 m, shoes, umbrellas, bags in near hand a396f28a5 ef06d5de7). NOT 8d02001ab (does not compile). My 8f422c51a pick = same as theirs, expect trivial conflict.

## 03:20 42nd: aacd39387 (claude/exteriors-42nd-74) on nextmap 8790a515a, NOT final (their Low + WebGPU checks run)
- Suite on a2815a105: 7321/7331, 6 fail (5 = nextmap's known, 6th garage fixed). Three houses to engine's map: 920002 (z -1454.3..-1446.2, 13.2 m), 920140 (from -1446.2), 984 (13.4 m, map has 50). Marks: 9000 light box, 9100-9400 marquee, 9500 bulbs. garmentCut rule: ids.txt piece with own front = own house (not tried with Fifth's `covers`: CHECK in join). Main thread: 64 draws/frame, half shadow casters; next = one caster mesh for near fronts (ExteriorHeroes.ts, engine/15X).

## 03:23 Times Square (ext 8), AFTER 42nd: e3df2e73a+ (claude/exteriors-timessq-74) TOGETHER with streets 7fa10dd6a / head (northGround).
- Fringe.ts: both imports; streets' slab line (inNorth, -0.25) AND their condition (no slab between Broadway and Seventh). roadFields.ts: keep ...NORTH_FIELDS and DUFFY.flat(). duffyIsland.ts needs a caller (they hung it on duffy_statue group as own spec; ask streets). gameId 0 fronts with `host` stay.
- LOOK: plain gray road strip before W 46th and on Seventh south of W 47th. Known fails already on 547682ead: garmentCut "terminal", interiorsPins "every hero room's street door".

## 03:27 hair 94bb0e950 joined into nextcrowd2 = 63056ffbe (mhHair.ts: hair's file whole). Types clean. Own tests next, full unit after crowd's sha.
- LOOK: seeds 400389912, 1660203641 in the Corwin; gray curls had holes by the ear on their T1 board (told hair).

## 03:34 map step: rooms vs new kit: 1167 of 1172 fronts equal; row3587 shop height 3.9/3.7, row3983 + row2395 one door 30 cm, row294 + row863_s one trade. Told interiors, no refit needed before the step. LOOK at 170 Fifth's W 22nd side + 40 W 23rd doors.

## 03:35 crowd d662845d1 (194 people) joined clean: nextcrowd2 = 587de98cc (with hair 94bb0e950, steam line). Oversight releases after two pictures. next19: tests quiet after m1q, then build c2, WebGPU High alone, pictures, GL Low+High, Ultra.

## 03:35 audio step ready: claude/audio-hooks-74 cff3b5636 on d442ee65c (ears near the player via player.pos in main.ts, full range with a mouse, game ~7 dB quieter on a desk, earsAt + test); + a7cd873e8 grains rate >= 1 (claude/audio-tenderloin-74). Fits only with interiors 1400d099 (mad_telegraph = lunch counter, western_reunion = telegraph). Nobody judged by ear. Place in order: ask oversight; suggest right after map step.

## 03:47 hair 5dac7624d joined into nextcrowd2 (moustaches, hairline, round afros' texture; 1660203641 no flecks). Hair moves to characters' perObject.ts later. Weather quiet state eedd7479d (rain on Low). Steam steps cost only in front of steam.
- car step on WebGPU High took 800 s for the drive: use --nocar on GPU, keep it on GL Low + High.
- trash bags read as glass on WebGPU High (streets told 03:50)

## 03:52 Chelsea 7656a861e replaces 5bc3fdc0f (3601/0): areas.ts keep their 2 lines; BATCH3 OFF fits map step (9ca74a80d map; their ten gone houses still stand). Engine's NEXT map 66bbf62f9 + a8c5f39fe = own later step (Greeley + Chelsea), after 42nd + Fifth: tell ext 7 the joined sha FIRST; ext 3's 3466 3467 3878 3879 3978-3980 4059 366 fail there.
## 03:55 map step tests: 7015/0/2 skipped + 405. bundle pushed 01530c892. NEXT for map: next20 = build m1, New Games, pictures after next19.

## 03:51 ORDER (oversight): step 1 + rooms -> push -> crowd (push ONLY after their yes on d662845d1's two pictures) -> map -> audio -> shops 61b92a6b6+ -> 42nd -> Fifth -> engine's next map (Greeley + Chelsea) -> Times Square e3df2e73a. Vehicles fc837f1c5 wherever TIMING's repeated number arrives. After each push: sha to TIMING + PERF first, then all builders.

## 03:57 s1 WebGPU High PASS (0 refused, 8846 rooms, car in/drive/out/walk). GL Low+High next, then empty frames, then push.
- audio: head of claude/audio-hooks-74 (556e77850 Merge branch 'claude/audio-tenderloin-74' into claude/audio-hooks-74): new desk setting, speech only 2 dB quieter, speech over street 7.8 -> 11.4 dB (7th Ave), 9.7 -> 12.7 (W 37th). Real cutscene figure to come.
- Chelsea: 7656a861e+ gets a separate table file for a8c5f39fe on its own branch, one command switches it on. s1 Low GL PASS.

## 08:45 STEP 1 PUSHED = KIT 390ed320a (stopped 04:05-08:37 by the usage limit). Told timing, PERF, oversight. Crowd c2 all gates pass (2528/0, 405, neck 10; GPU/GL starts), waits for oversight's yes. Map: GPU High pass, rest = next21 (ba7vdu7pf).
- audio + narrative content/barks `hours` (claude/sharp-maxwell-jnb6hr) must go in TOGETHER.
- ext 1's new panes stay OUT. Which sha? e8ff41dcc is before them? check.
- 09:00 crowd pictures looked at: 2 hair faults at 1-2 m (tufts off short curls; seed 2400497856 bald, lone gray sideburn) -> hair; asked oversight wait or push. shots/integration/crowd.

## 09:15 CROWD STEP PUSHED = KIT 4ce397cad (includes shell swap = small step 2; s2 test run now superfluous). ORDER NOW: vehicles fc837f1c5 -> shared materials (characters' version; hair's fixes with it) -> rain smear 7bf2b9e56 -> map -> sim 4964e35dc + lanes.bin -> audio 556e77850 + narrative hours -> shops -> 42nd -> Fifth -> next map + Greeley/Chelsea -> Times Square. Kit 5ba1d1efe after map (NOT cfe203936). Gameplay 5cb7c7ce4 later, wait for sha; never 82a797134 / 3c1d288b2.

## 09:25
- UI: shops step = their NEWEST head + suite result to come (not 61b92a6b6); room light on people off by default; hair 5dac + narrative 8a07e0b69 in.
- timing: vehicles PASS; measures 390ed320a, then 4ce397cad. ASK: 3499 (Sixth/W 30th) four shops closed by 6bd05904b, 2939 one: right?
- Delphine bald over the shoulder with newer hair? hair checks 5dac7624d.
- streets' new road 62455bb7c (critic 42:12) = own step after map (needs timing + green sha). Map sha to: mission play, both research chats, critic DIRECTLY.

## 09:35 narrative 281432bc4: audio step takes content/barks ONLY (hours). WHOLE content/ (merge, not copy; district_life.json + window_cards.json theirs) goes with the SHOPS step with UI's head, because of places.json (rerun tools/ui/places.ts), char.mr_lefkowitz without body (M1 o7b, o8), oldNames tests. Recordings are not shipped (voice/manifest.json 404), so texts out of step harm nothing until then.

## 10:00 LADDERS: 4ce397cad had lost ladders.update/setClimb (my merge 85b76fedf, 12-30, crowd 6b19e6c30). Repaired; tests/ladderWired, tools/integration/ladderStep.ts, tools/integration/lostLines.py (RUN IT ON EVERY MERGE). Proof run: play/ladder-low (dist c1). stepveh + nextmap need this merged in. nextmap has no ladders until it joins the crowd step.
- audit written docs/MERGE_AUDIT.md: 408 merges, nothing else lost. hands.ts by helper.

## 10:20 KIT = 9d09e5531 (crowd + ladder repair, climb SEEN on Low: play/ladder-low). Told oversight, playtest, 3 mission chats (7p9W, 5SxF, 9DrK), movement (camera inside the shop while climbing; ladder not drawn on Low?), critic, timing. Content 404: barks/witness.json, barks/holiday_stroller.json asked for (narrative/gameplay).
- ALWAYS: lostLines.py per merge; hands.ts green before naming a KIT.

## 10:30 crowd: Low, ~27 of 194 wear tops near their skin color (look undressed). Fix = ONE sha with 38 bakes to come (NOT 2685a68b4 alone); own step after ladder repair if green, else after vehicles. No Low people pictures for the owner until then. missions 2 stands on 390ed320a, takes KIT with UI/gameplay's next state.

## 11:00 map step joined onto KIT 9d09e5531(+60b9bb15e) = 138f7355b in $S/fix (types clean, lostLines read: map's versions newer, FRONT.now mechanism replaced by interiors' newer roomLight). lot black = old baked light: baking corwin w28 madison w23 (bake.sh). Then: tests, build m1, all New Games again, hands. after21.sh ends next21 when High pictures are done.

## 11:10
- nextmap 9b59aaa5f: row522 out of the Arden's rear lot, wing's own fire escape off (mission play/ext 5). M8 roofs: interiors placed them already (index has arden in 5588,1296,2730). mission play's ardenRoofs.ts/locate cameraCell/hall box: via interiors, later (tests leap, cameraCell).
- Garment f2b537683 (132 new fronts W 35-39, food row) = own later step, needs room fitting. ASK oversight order.
- narrative f39fc5f08 replaces 647425a5d for shops. holdStill in repo: capture.sh ... --hold.

## 11:12
- GAMEPLAY 5cb7c7ce4 (claude/gameplay-74-set; 3237/3245, 2 known foreign fails) released: own step after shared materials, before map if free, else right after. PREFER missions 1's merge of it with 9d09e5531 (mission play branch) when pushed. Needs hands run. Never 3c1d288b2/82a797134.
- ext 3 head (exteriors-tenderloin-74 "The Varelas loft on its right house"): shared storefrontText.ts (de24d2c59: owner names not repeated within 300 m, ~460 signs change), ExteriorHeroes.ts + sight.ts (fronts hidden behind a block draw far version; not timed; ?herosight=0). NEXT MAP: engine 4d2b88b05 data + tenderloin/map.ts = 950 in the SAME commit; then bayfloors.ts. Left failing: 1577, 3109, 3587, mad_prow_cigar (436).
ORDER: crowd clothes sha (if green) -> vehicles -> shared materials -> gameplay set -> rain smear -> map -> sim -> audio -> shops -> 42nd -> Fifth -> next map.
- 11:15 DECIDED: Garment f2b537683+ (final sha, green on map step) + ext 3 head (after timing's herosight figure, narrative's check of 460 signs) go WITH engine's next map in one step. MAP STEP IS CLOSED: nothing more goes in.
- ext 3 CORRECTION: storefrontText changes 1,570 of 6,364 signs (460 = names dropped)
