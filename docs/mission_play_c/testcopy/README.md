# The test copy with rain (M25, M23)

Neither integration (60 conflicts) nor weather's whole branch goes onto the shared mission set. The rain and the wet streets of 23 December do, picked in this order with `pick.sh`:

    e52537db3 382d40ebf cca07832f f8f139eec 593ced97e db90f1cd9 89583ad9a bab9a83ba 3834da4de 81772922f b736cbfe1 (without its picture) 086073e81 27b528f0f a09cb2d52 fe2930b3b 1ec95a35d

By hand: the first one's conflicts in src/main.ts (both sides stay) and src/render/PostFX.ts (ours, with `this.wet.resolve(color)`), and one double import of registerSection.
Not in it: weather's steam, clouds, haze and everything after 23 December, 21:01. This is for playing only; the shared set gets the rain from integration.

After these, src/world/Rain.ts alone from weather's newest (ed21aefbb): the first version draws 1500 nearly black drops on Low, and no rain is to be seen in play.
