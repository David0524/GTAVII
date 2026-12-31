# Gameplay: where it stands (30 Dec, evening)

-set: 82a797134 (M1 to M3 played in a row on Low, full suite with the one known failure). -next: ahead of it with UI d49f103fd, narrative be28ccbde, missions 1 fc8421b7d, 2 7a4d93133, 3 ed4f3f621, sim 0a54fd823.

1. **First hour** (playtest's list): the first fights teach (src/gameplay/combat/lesson.ts; M1 seen in play, 15 s), cars hurt from 15 km/h, whole health until M3 is done, Mayhew's talk waits and goes on, M1 pays $8.
2. **Police**: on foot, 24 runs each (tools/gameplay/footEscape.ts): level one 12 and 12 away, level three 4 and 1. By car, 12 each (tools/sim/escape.ts): 8 and 2. From the call to the arrest: 48 of 48, 60 s on average (policeChain.ts).
3. **Controller**: tap and hold for two offers on one button, look behind, lock on; seen in play on Low (tools/gameplay/padCheck.mjs), lock on not.
4. **Fails in the suite, others' part**: lens rule in m10_five_am and m32_prow (UI or narrative), old names in the rooms (interiors 1400d099a has them), cab at Madison Square (sim), suit shirt 11 mm (characters).
5. **Next**: M1 to M3 on -next, then -set; the knock-out on High with two men down; blows in a street fight; the rice pot at Carmen's; interiors, movement, hair, weather and audio are not merged.
