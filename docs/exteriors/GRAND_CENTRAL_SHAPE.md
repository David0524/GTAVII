# Grand Central: measured shape

From the public USGS laser survey (NY_NewYorkCity, about 1 m), read with `tools/exteriors/lidar_heights.py` over x 136 to 476, z -1745 to -1470.
Heights are metres above 42nd Street's roadway west of the viaduct (17.2 m NAVD88). The survey is recent; the terminal and the viaduct are the
same buildings as in 1974. The game's own ground may differ: seat everything by the game's terrain.

| Part | Where (game x, z) | Height |
|---|---|---|
| South front, top of the main cornice | z about -1579, x 244 to 330 | 30.5 |
| Attic and foot of the roof, set back 2 to 3 m | z -1583 | 38.5 |
| Roof over the front wing | z -1595 | 40.2 |
| West wing, outer edge and ridge | x 242 and 256, z -1655 to -1610 | 37.4 and 42.7 |
| Mercury and the clock | x 280 to 294, front plane | 40 rising to 50.4 |
| Light courts either side of the link to the concourse | z -1611 | 19.7 |
| Concourse roof, eaves and ridge (a barrel running east-west) | x 262 to 312, z -1617 and -1635 | 32.8 and 41.0 |
| Roadway round the terminal: south, west, east side | outer edge z about -1564, x about 228 and 345 | 5.3, 5.4, 4.6 |
| Viaduct over 42nd St | x 281 to 295, about 14 m wide | 5.7 |
| Its ramp south of 42nd St | z -1500 and -1480 | 6.7 and 7.1 |

**What the game has:** one block, 45.8 m to a flat roof, eleven office storeys; no raised roadway and no viaduct over 42nd St that can be seen.
The outline fits. The front stands about 2.5 m further back than the survey's.

**Still to settle:** the raised roadway needs collision and traffic, so its shape goes to engine as a request before it is drawn.
The hotel (4479) has been reclad since 1974; its outline here still shows the 1919 building's two wings round a court open to 42nd St.
