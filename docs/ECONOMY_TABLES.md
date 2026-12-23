# What things cost and what work pays

Made by `tools/gameplay/economyTable.ts` from the game's own tables; do not edit by hand. Where narrative's item files name a price, that price is used.

## Things to buy

| Item | Id | Price |
|---|---|---|
| Akers .25 “Vestpocket” | `item.akers_25_vestpocket` | $25 |
| 12-gauge shells (box of 25) | `item.ammo_12` | $5.25 |
| 12-gauge shells (box of 25) | `item.ammo_12ga` | $6 |
| .22 cartridges (box of 50) | `item.ammo_22` | $2 |
| .25 cartridges (box of 50) | `item.ammo_25` | $5 |
| .30 cartridges (box of 20) | `item.ammo_30` | $8 |
| .38 cartridges (box of 50) | `item.ammo_38` | $7 |
| .45 cartridges (box of 50) | `item.ammo_45` | $11 |
| 9mm cartridges (box of 50) | `item.ammo_9` | $9 |
| Aspirin tin | `item.aspirin` | 79¢ |
| Gym bag | `item.bag` | $4.50 |
| Gauze and tape | `item.bandage` | 79¢ |
| Softball bat | `item.bat` | $6 |
| Beer, bar | `item.beer` | 50¢ |
| Blue-plate special | `item.blue_plate` | $1.85 |
| Boone .22 “Parlor” | `item.boone_22_parlor` | $30 |
| Bottle of rye | `item.bottle` | $4.29 |
| Candles (box) | `item.candles` | 60¢ |
| Pack of cigarettes (invented brand: Harbor Lights) | `item.cigarettes` | 55¢ |
| Coffee, to go | `item.coffee` | 20¢ |
| Crowbar | `item.crowbar` | $4 |
| Delacroix 9mm “Continental” | `item.delacroix_9_continental` | $240 |
| Dime (payphone) | `item.dime` | 10¢ |
| Blue-plate special | `item.diner_meal` | $1.75 |
| 8-track | `item.eight_track` | $2.50 |
| "Gold" watch (it isn't) | `item.fake_watch` | $10 |
| Ferrante 12-gauge “Farmhand” | `item.ferrante_12_farmhand` | $95 |
| Instant-camera film pack | `item.film_pack` | $4.50 |
| First-aid kit (drugstore) | `item.first_aid` | $3 |
| A carnation | `item.flower` | 50¢ |
| A bunch of flowers | `item.flowers` | $2 |
| Handbag | `item.handbag` | $6 |
| Hartwell .30 “Longshot” | `item.hartwell_30_longshot` | $160 |
| Ice block (5 lb) | `item.ice` | 40¢ |
| Folding knife | `item.knife` | $4.50 |
| Lyle-Brandt .45 “Commissioner” | `item.lyle_brandt_45_commissioner` | $210 |
| Halvorsen .38 “Pocketbook” | `item.mercer_38_pocketbook` | $45 |
| Firebomb | `item.molotov` | $3 |
| Newspaper | `item.newspaper` | 15¢ |
| Nightstick | `item.nightstick` | $9 |
| Pennant | `item.pennant` | $1.50 |
| Pie (Royal Cafeteria) | `item.pie` | 30¢ |
| Length of pipe | `item.pipe` | $1.89 |
| Semi-automatic pistol | `item.pistol` | $125 |
| Set of plates | `item.plates` | $40 |
| Pump shotgun | `item.pump` | $135 |
| Hartwell .38 “Patrolman” | `item.revolver_service` | $110 |
| Hunting rifle | `item.rifle` | $160 |
| A dozen roses | `item.roses` | $6 |
| Ham on rye | `item.sandwich` | 95¢ |
| Sawn-off shotgun | `item.sawnoff` | $90 |
| Service revolver | `item.service` | $110 |
| Submachine gun | `item.smg` | $600 |
| Snub revolver | `item.snub` | $75 |
| Straight razor | `item.straight_razor` | $4 |
| Folding street map | `item.street_map` | 75¢ |
| Subway token | `item.subway_token` | 35¢ |
| Sunglasses | `item.sunglasses` | $3 |
| Tire iron | `item.tire_iron` | $3 |
| Umbrella | `item.umbrella` | $2 |
| Police-issue vest | `item.vest` | $150 |
| Whiskey, shot | `item.whiskey` | $1 |

## Clothes: the usual price by kind (a shop's better pieces cost more)

| Kind | Price |
|---|---|
| full | $45 |
| outer | $30 |
| top | $8 |
| bottom | $14 |
| shoes | $25 |
| hat | $12 |
| hair | $15 |
| eyes | $5 |

## Getting about, and trouble

- Subway token: 35¢
- Cab: 60¢ for the first fifth of a mile, 10¢ for each one after
- Payphone: 10¢
- Bail: $50

## Main missions: pay

| Job | Pay |
|---|---|
| M1 Dusk on Broadway | 0 |
| M2 Night Desk | teddy_arce $120 |
| M3 Hack | teddy_arce $380 |
| M4 Surcharge | teddy_arce $450 |
| M5 Contact Sheet | teddy_arce $500 |
| M6 The Club | delphine_moore $450 |
| M7 Yes | teddy_arce $500; +$500 teddy_arce if mayhew_saw_photo |
| M8 Back Stairs | delphine_moore $600 |
| M9 Independence Day | teddy_arce $2000, delphine_moore $600 |
| M10 Five A.M. | teddy_arce $1500 |
| M11 Tax Day | delphine_moore $1000 |
| M12 Lunch Counter | 0; +$1000 teddy_arce if branch_a_wire |
| M13 Contact Prints | delphine_moore $1200 |
| M14 Cold Room | teddy_arce $2000 |
| M15 Brownout | 0 |
| M16 Margin Call | nick_varelas $4000 |
| M17 The Lease | delphine_moore $1500 |
| M18 Cold Storage | nick_varelas $19000, teddy_arce $5000, delphine_moore $3500 |
| M19 Rewiring | 0 |
| M20 Partners' Meeting | nick_varelas $6000 |
| M21 Carbon Copy | teddy_arce $2500, nick_varelas $1500; +$2500 teddy_arce if branch_a_burned |
| M22 The Address | teddy_arce $2000, delphine_moore $1500, nick_varelas $3000 |
| M23 Below Thirty-Fourth | delphine_moore $4000 |
| M24 Flip | nick_varelas $8000 |
| M25 The Car | 0 |
| M26 Fire Watch | teddy_arce $2000, delphine_moore $1500 |
| M27 Exposure | delphine_moore $6500, nick_varelas $3000 |
| M28 The March | 0 |
| M29 The Ledger | 0; +$7500 teddy_arce if ledger_to_prosecutor; +$10000 teddy_arce if ledger_to_press; +$35000 teddy_arce if ledger_kept; +$0 teddy_arce if ledger_burned |
| M30 Closing | 0; +$40000 nick_varelas if corwin_sold_on; -$10000 nick_varelas if corwin_kept; -$1 nick_varelas if corwin_to_council |
| M31 Lease | delphine_moore $4000; -$3000 delphine_moore if delphine_shop |
| M32 Labor Day | teddy_arce $6000, delphine_moore $6000, nick_varelas $6000 |

## Side pieces: pay

| Job | Pay |
|---|---|
| Mirror on the Next Bench | $10 |
| Brownout Relief | $150 |
| Break It Up | $60 |
| Bulldog Edition: The Scoop | $400 |
| The Buyers' Banquet | $3500 |
| Caption Wanted | $15 |
| Pennington, Fast | 0 |
| Ten a Week | $300 |
| The Dukes' Weekly List | $6000 |
| The Club's Emergencies | 0 |
| The Club's Last IOUs | 0 |
| Marked Money | $1500 |
| Who Took the Champion? | $75 |
| Corner Pocket | $800 |
| Night Desk Requests | $120 |
| Mind the Door | $2 |
| Snatch and Pedal | 0 |
| Cart on Fire | 0 |
| Light Fingers | 0 |
| In the Doorway | 0 |
| No Radio | 0 |
| Stoop Opera | 0 |
| Marty's Want List | $5500 |
| Fight Night at the Garden | $900 |
| Fire-Escape Gardens | 0 |
| Four Pianos | $400 |
| The Runaway from the Garden | $40 |
| Garment Rush: Racks and Gridlock | $300 |
| Ghost Sign | $10 |
| Getting Licensed | $-25 |
| Hack: Call Your Turns | $200 |
| Hat in the Wind | $10 |
| Freight on the High Line | $10 |
| Murray Hill Wagers | $5000 |
| Hollis's Postcards | 0 |
| Hydrant War | 0 |
| Nick Can't Sleep | 0 |
| Last Train Home | $250 |
| Teddy's Keys: Call-Outs | $300 |
| Four Minutes to the Showing | $10 |
| Which Way's Up? | $20 |
| Marquee Letters | $100 |
| Three-Card Monte | $700 |
| Night Rate: Stunt Driver | $1200 |
| Earl's Runner | $500 |
| Old Beat Favors | 0 |
| The Teletrack Tip | $2500 |
| Overdue Since 1898 | 0 |
| Own a Business | 0 |
| Behind the Passage Gate | $1500 |
| Whose Corner Is It? | $50 |
| The Night Desk at the Ticker | $600 |
| Leg Bands | $300 |
| The Pigeon Commodore | $200 |
| The Dip at Rush Hour | $40 |
| The Practice Chair | 0 |
| The Projectionist's Reels | 0 |
| Snatch on Thirty-Fourth | $50 |
| Rent Day | $2000 |
| Ring Down the Grate | $10 |
| RIZO 147 | 0 |
| Nobody at the Wheel | $10 |
| Runaway Rack | 0 |
| You've Been Served | $15 |
| Side of Beef | $5 |
| Abend's Board of Skips | $7500 |
| Lights for Hire | $20 |
| Between Floors | $150 |
| Sundays with Sully | 0 |
| Tar Beach Thief | $10 |
| The Last Telegrams | $150 |
| Mrs. Cho's Late Husband | 0 |
| The Three A.M. Phone | 0 |
| Tin Birds on Thirty-First | $8 |
| The Sidewalk Wire | 0 |
| Vito, a Summer Later | $40 |
| The Posters of '71 | 0 |
| The Water-Tank Voice | 0 |
| The Man Who Sells the Weather | $50 |
| The Whispering Corner | 0 |
| Wrong Bag | $5 |

## Repeatable jobs in the story: pay a shift

| Job | Pay |
|---|---|
| Hack: Cab Fares | perFare $3 to $7 |
| Collections | weekly $200 |
| Night Desk Requests | money $0 |
| Bulldog Edition Run | perRun $12 |
| Garment Rush | perRun $15 |
| Flower Truck at Dawn | perRun $10 |
| Tenant Canvass | money $0 |
| Club Rounds | money $0 |
| Photo Jobs | perJob $15 to $40 |
| Walk Her Home | money $0 |
| Numbers Slips | perRun $10 |
| Read the Room | money $5 |
| Coats Out of Storage | perRun $20 |
| Gentlemen's Wager | stake $20 to $100 |
| Patronage | cost $25 to $200 |
| The Buyers' Tour | perTour $30 |
| Postcards | perPhoto $5 |
| Brownout Relief | money $0 |
| Payphone Calls | money $0 |
| Hot Pavement | perRun $8 |

## Money-making in the open city: pay a go

| Work | Pay |
|---|---|
| Hack cab fares | $3 to $7 |
| Garment rush | $15 |
| Locksmith call-outs | $10 to $25 |
| Night photos (tabloid desk) | $10 to $75 |
| Bail skips | 0¢ |
| Tow and repo | $8 to $30 |
| Pickpocketing | $8 to $60 |
| Collections (loan shark) | $150 to $600 |
| Payroll stick-up | $1500 to $4000 |
| Sticking up a card game | $800 to $3000 |
| Warehouse job | $1000 to $3500 |
