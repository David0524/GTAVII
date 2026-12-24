# Image ingest: Images001 (2026-12-10)

Source: GitHub release `Images001`, asset `GTA.Image.zip` (150 PNG masters; the release is the archive, masters are not in git).
Tool: `python3 narrative/tools/ingest_images.py <folder>`. It trims plain borders toward the slot aspect, fits to the slot size (never upscales), and writes JPEG q88 for opaque textures and PNG for the five pre-keyed window decals. The check results are in `assets/prompts/ingest_review.json`.

**Result: 149 ingested; 147 accepted (6 with soft-legibility notes); 2 failed and re-prompted.** 44 queue entries were not in the batch. Total size 149 files, about 39 MB.

## Failed (re-prompted; status todo)

| id | why |
|---|---|
| `lm.mercys_emblem` | reads as a star (the real Macy's mark); accept says no star shapes; re-prompted as a price ticket |
| `lm.airline_emblem` | blue sphere with white curved lines reads as the Pan Am globe; re-prompted as a teal ring and wing |

## Accepted with notes

| id | note |
|---|---|
| `int.corwin_notice_rules` | Text correct. Glass crack crosses the final L of HOTEL (soft legibility). Black frame visible (as prompted) so card does not fully fill frame. |
| `sign.hotel_corwin.blade` | Text correct; letters E, L, R are unlit grey and much dimmer than the red neon letters, slightly reducing legibility. |
| `sign.shamrock_rail.blade` | Text correct; the O in SHAMROCK is unlit/dim grey, a soft legibility issue. |
| `int.precinct_memo_1` | first letter of BLACK and the A of AND are smudged/partly dropped; B reads like a clipped glyph |
| `int.precinct_notice_booking` | typewriter glyphs smudged: Y in EMPTY reads close to I, N in ONE heavy; text correct but soft |
| `int.precinct_pba_flyer` | Text matches spec. The small hall line is smeared (SHAMROCK RAIL blotchy) but still readable; check at 512 px. |

## Aspect: the image is wider or taller than the slot allows

ChatGPT's widest canvas is 3:1, so every slot wider than about 3.4:1 came back as a 3:1 board filling the frame. Cropping would cut the lettering, so these ship at their **native aspect**, with the slot's long side kept and no upscale. The owner decides per item: size the board or mesh to the image, or pad with the board's end color (engine's fascia rule), or re-run. Prompts for the remaining entries now ask for a thin strip on plain black, so ingest can crop to the slot.

| owner | id | image vs slot | shipped | path |
|---|---|---|---|---|
| interiors | `int.ashgrove_trust_sign` | 3.00:1 vs slot 7.00:1 (-57%) | 2100×700 | `art/interiors/ashgrove_trust_sign.jpg` |
| interiors | `int.ashgrove_whitlock_nameplate` | 3.00:1 vs slot 4.00:1 (-25%) | 1600×533 | `art/interiors/ashgrove_whitlock_nameplate.jpg` |
| interiors | `int.gc.booth_fascia` | 3.00:1 vs slot 6.67:1 (-55%) | 2000×667 | `art/interiors/gc/booth_fascia.jpg` |
| interiors | `int.gc.sign_atlas_wire` | 3.04:1 vs slot 5.20:1 (-41%) | 2188×719 | `art/interiors/gc/sign_atlas_wire.jpg` |
| interiors | `int.gc.sign_commuter_counter` | 2.98:1 vs slot 5.45:1 (-45%) | 2166×726 | `art/interiors/gc/sign_commuter_counter.jpg` |
| interiors | `int.gc.sign_eastbound_cigar` | 3.00:1 vs slot 4.44:1 (-33%) | 2000×667 | `art/interiors/gc/sign_eastbound_cigar.jpg` |
| interiors | `int.gc.sign_gate_shine` | 3.00:1 vs slot 4.00:1 (-25%) | 1600×533 | `art/interiors/gc/sign_gate_shine.jpg` |
| interiors | `int.gc.sign_last_train_liquor` | 3.00:1 vs slot 4.40:1 (-32%) | 2172×724 | `art/interiors/gc/sign_last_train_liquor.jpg` |
| interiors | `int.gc.sign_oyster_room` | 3.00:1 vs slot 5.33:1 (-44%) | 2172×724 | `art/interiors/gc/sign_oyster_room.jpg` |
| interiors | `int.gc.sign_trackside_news` | 3.00:1 vs slot 4.80:1 (-38%) | 2172×724 | `art/interiors/gc/sign_trackside_news.jpg` |
| interiors | `int.gc.slat_blank` | 4.51:1 vs slot 10.00:1 (-55%) | 2172×482 | `art/interiors/gc/slat_blank.jpg` |
| interiors | `int.lisle_nameplate` | 3.00:1 vs slot 4.00:1 (-25%) | 1600×533 | `art/interiors/lisle_nameplate.jpg` |
| interiors | `int.penn_7th_ave_exit` | 2.94:1 vs slot 4.40:1 (-33%) | 2149×732 | `art/interiors/penn_7th_ave_exit.jpg` |
| interiors | `int.penn_amtrak_tickets` | 5.26:1 vs slot 11.00:1 (-52%) | 1316×250 | `art/interiors/penn_amtrak_tickets.jpg` |
| interiors | `int.penn_departures_board` | 3.00:1 vs slot 8.90:1 (-66%) | 2173×724 | `art/interiors/penn_departures_board.jpg` |
| interiors | `int.penn_ind_tablet` | 3.00:1 vs slot 4.80:1 (-38%) | 2172×724 | `art/interiors/penn_ind_tablet.jpg` |
| interiors | `int.penn_information` | 3.00:1 vs slot 4.00:1 (-25%) | 2000×667 | `art/interiors/penn_information.jpg` |
| interiors | `int.penn_lirr_tickets` | 6.64:1 vs slot 11.00:1 (-40%) | 1315×198 | `art/interiors/penn_lirr_tickets.jpg` |
| interiors | `int.penn_police_post` | 3.01:1 vs slot 5.50:1 (-45%) | 2173×723 | `art/interiors/penn_police_post.jpg` |
| interiors | `int.penn_station_sign` | 3.00:1 vs slot 6.00:1 (-50%) | 2172×724 | `art/interiors/penn_station_sign.jpg` |
| interiors | `int.penn_track_0` | 3.00:1 vs slot 6.00:1 (-50%) | 2172×724 | `art/interiors/penn_track_0.jpg` |
| interiors | `int.penn_track_1` | 3.00:1 vs slot 6.00:1 (-50%) | 2172×724 | `art/interiors/penn_track_1.jpg` |
| interiors | `int.penn_track_2` | 3.00:1 vs slot 6.00:1 (-50%) | 2172×724 | `art/interiors/penn_track_2.jpg` |
| interiors | `int.penn_wayfinding` | 3.00:1 vs slot 4.40:1 (-32%) | 2172×724 | `art/interiors/penn_wayfinding.jpg` |
| interiors | `int.pennington_ambulance_sign` | 3.00:1 vs slot 4.00:1 (-25%) | 1400×467 | `art/interiors/pennington_ambulance_sign.jpg` |
| interiors | `int.pennsylvanian_cafe_rouge` | 3.00:1 vs slot 6.00:1 (-50%) | 2172×724 | `art/interiors/pennsylvanian_cafe_rouge.jpg` |
| interiors | `int.pennsylvanian_desk_sign` | 3.00:1 vs slot 7.00:1 (-57%) | 2100×700 | `art/interiors/pennsylvanian_desk_sign.jpg` |
| interiors | `int.precinct_desk_officer` | 3.00:1 vs slot 5.50:1 (-45%) | 2172×724 | `art/interiors/precinct_desk_officer.jpg` |
| interiors | `int.precinct_plaque` | 3.00:1 vs slot 5.30:1 (-43%) | 2120×707 | `art/interiors/precinct_plaque.jpg` |
| narrative | `lm.kodiak_sign` | 3.00:1 vs slot 8.00:1 (-62%) | 1536×512 | `art/landmarks/kodiak_sign.jpg` |
| narrative | `lm.mercys_banner` | 3.00:1 vs slot 8.00:1 (-62%) | 1536×512 | `art/landmarks/mercys_banner.jpg` |
| narrative | `lm.mercys_canopy` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/landmarks/mercys_canopy.jpg` |
| narrative | `lm.psg_marquee` | 3.00:1 vs slot 4.00:1 (-25%) | 1536×512 | `art/landmarks/psg_marquee.jpg` |
| narrative | `lm.psg_marquee.night` | 3.17:1 vs slot 4.00:1 (-21%) | 1536×484 | `art/landmarks/psg_marquee_night.jpg` |
| narrative | `sign.ashgrove_trust.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/ashgrove_trust_fascia.jpg` |
| narrative | `sign.comet.marquee` | 3.00:1 vs slot 4.00:1 (-25%) | 1536×512 | `art/signs/comet_marquee.jpg` |
| narrative | `sign.cormorant.marquee` | 3.00:1 vs slot 4.00:1 (-25%) | 1536×512 | `art/signs/cormorant_marquee.jpg` |
| narrative | `sign.gilded_lyre.marquee` | 3.00:1 vs slot 4.00:1 (-25%) | 1536×512 | `art/signs/gilded_lyre_marquee.jpg` |
| narrative | `sign.hotel_arden.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/hotel_arden_fascia.jpg` |
| narrative | `sign.iron_gate.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/iron_gate_fascia.jpg` |
| narrative | `sign.kafeneio_kastoria.awning` | 3.23:1 vs slot 4.80:1 (-33%) | 1536×476 | `art/signs/kafeneio_kastoria_awning.jpg` |
| narrative | `sign.kallis_furs.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/kallis_furs_fascia.jpg` |
| narrative | `sign.krause.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/krause_fascia.jpg` |
| narrative | `sign.lucky_quarter.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/lucky_quarter_fascia.jpg` |
| narrative | `sign.moretti.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/moretti_fascia.jpg` |
| narrative | `sign.pharaoh.marquee` | 3.00:1 vs slot 4.00:1 (-25%) | 1536×512 | `art/signs/pharaoh_marquee.jpg` |
| narrative | `sign.royal_cafeteria.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/royal_cafeteria_fascia.jpg` |
| narrative | `sign.seoul_star.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/seoul_star_fascia.jpg` |
| narrative | `sign.shamrock_rail.blade` | 0.32:1 vs slot 0.25:1 (+27%) | 486×1536 | `art/signs/shamrock_rail_blade.jpg` |
| narrative | `sign.velvet_moon.marquee` | 3.00:1 vs slot 4.00:1 (-25%) | 1536×512 | `art/signs/velvet_moon_marquee.jpg` |
| narrative | `sign.wmhc.fascia` | 3.00:1 vs slot 6.00:1 (-50%) | 1536×512 | `art/signs/wmhc_fascia.jpg` |

## Files by owner

- **interiors** (107): `art/interiors/` …
- **narrative** (40): `art/landmarks/` …

Opaque textures ship as `.jpg`, where the queue's ingest path says `.png`; the five window decals and the Lisle door gold leaf ship as `.png` with alpha.

## Remaining for the user's next session (46, in queue order)

010. `lm.mercys_emblem` (narrative)
081. `int.lisle_lobby_directory` (interiors)
100. `int.precinct_bail_schedule` (interiors)
123. `lm.airline_emblem` (narrative)
152. `vendor.sunrise_cart.cart` (narrative)
153. `vendor.sunrise_cart.umbrella` (narrative)
154. `int.corwin_gus_calendar` (interiors)
155. `int.fs_buyers_banquet_before` (interiors)
156. `int.fs_chop_list_before` (interiors)
157. `int.fs_fence_wants_before` (interiors)
158. `int.fs_hack_license_before` (interiors)
159. `int.fs_high_line_after` (interiors)
160. `int.fs_practice_chair_before` (interiors)
161. `int.fs_rent_day_before` (interiors)
162. `int.fs_skip_board_before` (interiors)
163. `int.fs_stuck_elevator_before` (interiors)
164. `int.fs_telegrams_before` (interiors)
165. `int.fs_wanted_1971_before` (interiors)
166. `int.pennington_ambulances_only` (interiors)
167. `int.velvet_moon_onesheet_blood_moon` (interiors)
168. `int.velvet_moon_onesheet_brass_fist` (interiors)
169. `int.velvet_moon_onesheet_hot_asphalt` (interiors)
170. `int.velvet_moon_onesheet_switchyard` (interiors)
171. `lm.psg_emblem` (narrative)
172. `sign.ardito.fascia` (narrative)
173. `sign.bodega_25.awning` (narrative)
174. `sign.botanica.window` (narrative)
175. `sign.dorfman.fascia` (narrative)
176. `sign.halpern.window` (narrative)
177. `sign.kaplowitz.fascia` (narrative)
178. `sign.ludwick.blade` (narrative)
179. `sign.marlowe.fascia` (narrative)
180. `sign.mr_lucky.fascia` (narrative)
181. `sign.orbit.blade` (narrative)
182. `sign.papadakis.fascia` (narrative)
183. `sign.pawn_8th.blade` (narrative)
184. `sign.penny_lantern.fascia` (narrative)
185. `sign.pinsky.fascia` (narrative)
186. `sign.rivkin.fascia` (narrative)
187. `sign.silverglass.fascia` (narrative)
188. `sign.zissis.fascia` (narrative)
189. `vendor.brothers.umbrella` (narrative)
190. `vendor.pennant` (narrative)
191. `ui.lead_portrait.delphine` (ui)
192. `ui.lead_portrait.nick` (ui)
193. `ui.lead_portrait.teddy` (ui)
