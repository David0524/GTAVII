#!/usr/bin/env python3
"""Builds the Pocketbook's handwriting faces: Latin WOFF2 subsets of three SIL OFL 1.1 families from
github.com/google/fonts (none declares a Reserved Font Name, so the names are kept). One hand per lead:
  Patrick Hand (ofl/patrickhand)            Teddy's printed ballpoint, block capitals on the names
  Caveat (ofl/caveat, variable, 400-700)    Delphine's quick looped steno hand
  Cedarville Cursive (ofl/cedarvillecursive) Nick's slanted fountain pen
    python3 tools/fonts/build_hands.py <PatrickHand-Regular.ttf> <Caveat[wght].ttf> <Cedarville-Cursive.ttf>
"""
import sys, os
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'fonts')
UNICODES = 'U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2122,U+2212'

def build(src, out, wght=None):
    f = TTFont(src, lazy=False)
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'calt']; o.name_IDs = ['*']; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=subset.parse_unicodes(UNICODES)); s.subset(f)
    if wght: f = instancer.instantiateVariableFont(f, {'wght': wght})
    f.flavor = 'woff2'; f.save(os.path.join(OUT, out)); print(out, os.path.getsize(os.path.join(OUT, out)))

build(sys.argv[1], 'PatrickHand-400.woff2')
build(sys.argv[2], 'Caveat-400-700.woff2', (400, 700))
build(sys.argv[3], 'CedarvilleCursive-400.woff2')
