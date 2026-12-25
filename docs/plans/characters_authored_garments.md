# Near-ring clothing on authored MakeHuman garments (plan and size)

Oversight (16:36): cutting clothes from the body has hit its ceiling. The near ring moves to authored MakeHuman CC0 garment meshes over the body, fitted with the existing deform and skin weights, with crease normals and the body masked under the garment.

## Where we stand (measured, `tools/characters/kit_coverage.ts`)

The pipeline already exists and is used by both crowd templates and near-ring builds:
- 16 MakeHuman kits (public/characters/rbg); every source is CC0 except two that are CC-BY.
- Fitting: rbGarment `fitGarment`.
- Choosing a kit: `wardrobe/kits.ts kitFor`.
- Near-ring builds: buildWorker → assemble `opts.kit`.
- Body under the kit: hidden by `mhHide`, neck kept.

What the near ring lacks today:
- **Detail:** near-ring kits are drawn vertex-coloured in the body mesh, with the kit's luminance baked per vertex. The kits' crease and normal maps (`_n` KTX2, already shipped at 512/1024) are bound only on leads.
- **Coverage:** the share of outfits that get a kit (4000 seeds per street archetype; 400 per occupant class):

| Archetype | On a kit | Crowd share |
|---|---|---|
| general street | 88.9% | 0.74 |
| beat cop | 100% | 0.08 |
| worker (handcart) | 53.0% | 0.12 |
| vendor | 0% | 0.06 |
| **weighted street** | **80.1%** | |
| occupants: office teller, guard | 100% | |
| occupants: nurse, doctor, orderly, desk clerk, bellhop, usher, concession, patient | **0%** | |

- **Largest uncovered general outfits:** men's shirt + jeans (workShirt 3.0%, dressShirt 2.8%, tee 1.9%, tank 0.6%, polo 0.5%), workJacket + jeans 1.3%, and shorts at 0.1–0.5% each.
- **Occupants:** these are the faces board 139 showed shredding (the doctor's coat, the bellhop). Their uniforms route to `uniformKit`, which only knows police and guard.
- **Low:** loads no kits (heap budget) and stays on body-cut clothing. That is out of scope here.

## Plan, in order, with sizes

1. **Occupant uniforms onto existing kits** (~1 day). Tinted per slot from the uniform fabrics:
   - Nurse: women → shift dress, white; men → shirtsleeves, white.
   - Orderly: shirtsleeves + suit trousers, white.
   - Desk clerk and usher: suit / sportcoat kits in house colours.
   - Bellhop: sportcoat kit, short; the cap stays ours.
   - Concession: shirtsleeves / top-slacks; the apron stays our accessory over the kit.
   - Doctor: office suit kit + a knee-length white coat. Needs a men's long-coat kit; the only coat we have is punkduck's women's winter coat (CC-BY 3.0). First task: a CC0 lab or long coat search in the MakeHuman repository, logged in ASSETS.md. Fallback: the women's coat re-fitted to men's shapes (MakeHuman clothes follow the shape targets).
   - Patient: keeps ours, since the bed covers them.
   - Expected: occupant coverage goes from 2/10 classes to 9/10.
2. **Jeans and shorts on the trouser kits** (~0.5 day). Denim tint plus the denim fabric micro-normal on the existing suit/wool trousers. Shorts as a cut-down leg, using the same keep and clip as the coat's `clipKeptAbove`. Expected: general street ~89% → ~98%.
3. **Workers and vendors** (~1 day, including the asset search). A CC0 work jacket / overalls kit; aprons, sleeve garters and caps stay our accessories over the shirtsleeves kit. Expected: workers 53% → ~90%, vendors 0% → ~80%, weighted street ~80% → ~95%.
4. **Crease normals at the near ring** (~1.5 days). A near-ring Character with a kit draws it as its own textured mesh, the way leads do:
   - the kit's `_n` (512 KTX2) and `_r`;
   - colour from per-slot tints in the shader, in place of the leads' `_c`;
   - body masking unchanged.
   - Cost: one extra draw per near ped; about 0.35 MB of VRAM per kit normal map at 512 with mips, about 6 MB for 16 kits loaded once; build time is the kit fit we already pay. Triangles are those of the kit LOD we already use (5–28k at LOD 0, the idx_l2 set at LOD 1).
5. **Masking and fit check** (~0.5 day). Seamcheck and the dbg views over 200 near-ring seeds per kit: no skin poking through and no cut edges at collars or cuffs. Fix through each kit's `hide` groups and style (flare/drape), never by shaving.
6. **Board and measurements** (~0.5 day). Before/after at 85 mm and 4 m; heap, triangles and build ms per near ped; kit coverage re-measured.

Total: about 5 working days. Order by visible win: 1 (occupants are seen at 1–4 m), 4, 2, 3, 5, 6.

## Not doing

- No more shave/drape patches on body-cut garments (oversight).
- Body-cut clothing stays only where no kit fits (patients, rare outfits) and on Low.

## Licence

Every new kit has to pass the gate (CC0 / MIT / BSD / Apache / zlib / CC-BY), with the .mhclo header read and logged in docs/licenses/ASSETS.md before it is committed.
