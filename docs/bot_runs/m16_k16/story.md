Story run: missions 16 to 16, seed 1974. Jumps, clock changes and rigged fights are the bot's; see the script's header.

| t (s) | step | result | notes | errors | MB |
|---|---|---|---|---|---|
| 233 | Continue from before_M16_wire.json | PASS | debug handles {"missions":true,"player":true,"party":true,"driving":true,"interiors":true,"gameplay":true,"sim":true,"physics":true,"orbit":true,"worldClock":true} | Failed to load resource: the server responded with a status of 404 (Not Found); Failed to load resource: the server responded with a status of 404 (Not Found) | 2749 |
| 274 | M16 margin_call begins | PASS | waypoint on the map; to its start: WALKED 1 m in 1 game s; eleni_varelas stands 4 m off; WALKED up to him, 2 m; context talk; available, act 2, 1974-07-22 |  | 2838 |
| 504 | M16.o1 enter_interior: Ashgrove Trust, 34th St branch | PASS | to interior.bank_branch: WALKED in 814 m in 181 game s; in by the door ("Go in"); HUD "Talk to Whitlock at the bank" [186 game s] |  | 3367 |
| 560 | M16.o2 dialogue: Talk to Whitlock at the bank | PASS | HUD "Talk to Whitlock at the bank"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 5 m; char.gordon_whitlock 1.9 m; room ashgrove_whitlock_office (interior.bank_branch): 23 m2, 1 places, 0 m above the street;  [15 game s] |  | 3428 |
| 886 | M16.o3 enter_interior: Kallis wants a word, 29th & Seventh | PASS | to interior.kallis_salon: WALKED in 1004 m in 212 game s; in by the door ("Go in"); HUD "Hear Kallis's 'fair' price" [223 game s] |  | 3552 |
| 944 | M16.o4 dialogue: Hear Kallis's 'fair' price | PASS | HUD "Hear Kallis's 'fair' price"; WALKED in 0 m in 0 game s; already in it; the scene waited; walked up from 10 m; char.stavros_kallis 1.7 m; room shop (interior.kallis_salon): 87 m2, 3 places, 0 m above the street;  [15 game s] |  | 3179 |
| 995 | M16.o4b left alone on purpose | PASS | failed after 14 game s, as meant |  | 3339 |
| 1020 | Retry of M16.o4b | FAIL | before {"at":[-585.5,-2,-505.4],"clock":"1974-07-22 12:54","lead":"char.nick_varelas","money":30000,"step":"o4b","hp":null}, after Retry {"at":[-583.4,-1.9,-491.2],"clock":"1974-07-22 12:49","lead":"char.nick_varelas","money":30000,"step":"o4b","hp":null}, 14.4 m apart |  | 3365 |
| 1072 | M16.o4b chase: Kallis's men are tailing you. Lose them. | PASS | out to the street; shake: he is there, 39 m; up to 39 m off after 3 game s; RAN to a safe place, 51 m; LOST him without a jump in 14 game s;  [27 game s] |  | 3414 |
| 1198 | M16.o5 goto: The Baeks' shop, W 29th St | PASS | to loc.baek_wholesale: WALKED 290 m in 80 game s; HUD "Hear the Baeks' offer at their shop" [81 game s] |  | 3632 |
| 1281 | M16.o6 dialogue: Hear the Baeks' offer at their shop | PASS | the scene waited; walked up from 14 m; char.jung_ho_baek 2.9 m, char.mi_sook_baek 1.8 m;  [22 game s] |  | 3299 |
| 1545 | M16.o7 enter_interior: Lisle's office, Fifth & 36th | PASS | to interior.lisle_office: WALKED in 825 m in 178 game s; in by the door ("Go in"); ; "Talk to Lisle in his office": elevator to 11; HUD "Talk to Lisle in his office" [193 game s] |  | 3697 |
| 1597 | M16.o8 dialogue: Talk to Lisle in his office | PASS | spoken to on the way there; HUD "Talk to Lisle in his office"; WALKED in 0 m in 0 game s; already in it; char.howard_lisle 2.7 m, char.marjorie_kell 2.6 m; room lisle_private_office (interior.lisle_office): 48 m2, 1 places, 43.4 m above the street;  [13 game s] |  | 3513 |
| 1604 | M16 margin_call ends | PASS | PLAYED; before anyone has looked at the pictures; {"status":"done","act":2} |  | 3527 |
