# Gameplay: where it stands (30 Dec; claude/gameplay-74-next is ahead of claude/gameplay-74-set)

1. **Shops**: a14b57564. Integration takes them with interiors' index.json as the base.
2. **Police on foot**: 2d5d62c58 on -set. 24 runs each on the real streets (tools/gameplay/footEscape.ts): level one 10 away by running, 11 through a door; level three 3 and 2.
   Seen in the built game on Low at Eighth & W 38th (day) and Broadway & W 28th (night): tools/gameplay/copsRun.mjs. **By car is open**: sim measured heat from 1 to over 5 in 40 s at level one.
3. **Fists** knock a passer-by out for about half a minute; seen in the game, day and night.
4. **Merged on -next**: UI fae2b2be7, missions 1 a27daf2b2, 2 40941d6be, 3 2c2572002, narrative ad98aac7e. Not merged: interiors 1400d099a (integration does it), movement be8cbc699, hair 821f1123a, weather, audio.
5. **On -next, tested, not seen in play**: the revolver stays holstered over a brawl; "Hands up" beside "Pay off" and while officers walk up; one controller button for two offers (tap, hold), look behind and lock on;
   side jobs wait for the end card; a street game lets a passer-by go; roofs and fences on the radio only up there.
6. **Next**: the story bot over M1 to M3 on the merged build, then -set; the controller and the phone at the door in the running game; blows in a real fight; anything on High.
