"""Makes the font files in public/fonts from the originals in the Google Fonts repository.

    python3 scripts/fonts.py <the folder "ofl" of github.com/google/fonts> <folder to write to> [names]

Each file gets Latin with Latin Extended, only the weights Hibi uses, and capitals that sit in the middle of
their line, so changing the letters doesn't move anything. Needs fonttools and brotli.
"""
import math
import sys
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

CHARS = [*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x218, 0x21C), 0x237, 0x2BC, *range(0x2C6, 0x2C8), *range(0x2D8, 0x2DE), *range(0x300, 0x32A), 0x331,
         *range(0x1E00, 0x1EA0), 0x2002, 0x2009, 0x200B, 0x2010, 0x2011, *range(0x2012, 0x2015), *range(0x2018, 0x201F), *range(0x2020, 0x2023), 0x2026, 0x2030, 0x2032, 0x2033, 0x2039, 0x203A, 0x2044, 0x20AC, 0x20B9, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212, 0x2215, 0x2248, 0x2260, 0x2264, 0x2265]
FEATURES = ["ccmp", "locl", "kern", "mark", "mkmk", "liga", "calt", "rvrn", "rlig", "tnum"]
FONTS = {
    # name: folder of the original, the part of each axis to keep, and what is special about it
    "bricolage": ("bricolagegrotesque", {"wdth": 100, "wght": 720}, {}),
    "geist": ("geist", {"wght": (500, 750)}, {}),
    "besley": ("besley", {"wght": 800}, {"drop": ["tnum"]}),  # its equal-width 0 stays thin at every weight
    "baloo": ("baloo2", {"wght": 700}, {}),
    "nunito": ("nunito", {"wght": (595, 845)}, {"shift": -95}),  # drawn lighter: its 595 looks like 500 in the others, so it gets that number
    "literata": ("literata", {"opsz": (12, 56), "wght": (500, 750)}, {}),
    "playpen": ("playpensans", {"wght": 380}, {"slant": 9, "drop": ["calt"]}),  # the handwriting on postcards: it leans, as if written quickly
}

def lean(f, degrees):
    gs, by = f.getGlyphSet(), math.tan(math.radians(degrees))
    drawn = {}
    for name in f.getGlyphOrder():
        shape, pen = DecomposingRecordingPen(gs), TTGlyphPen(None)
        gs[name].draw(shape); shape.replay(TransformPen(pen, (1, 0, by, 1, 0, 0)))
        drawn[name] = pen.glyph()
    for name, glyph in drawn.items():
        if glyph.numberOfContours: glyph.flags[0] |= 0x40  # parts of a letter overlap
        f["glyf"][name] = glyph
        glyph.recalcBounds(f["glyf"])
        f["hmtx"][name] = (f["hmtx"][name][0], getattr(glyph, "xMin", 0))

def make(name, src, out, axes, drop=(), shift=0, slant=0):
    f = TTFont(src)
    o = Options()
    o.layout_features = [x for x in FEATURES if x not in drop]
    o.hinting, o.notdef_outline, o.name_IDs, o.name_languages = False, True, [0, 1, 2, 3, 4, 5, 6, 13, 14, 16, 17], [0x409]
    s = Subsetter(o); s.populate(unicodes=CHARS); s.subset(f)
    f = instancer.instantiateVariableFont(f, axes)
    for t in ("MVAR", "vhea", "vmtx", "VVAR"):
        if t in f: del f[t]
    if shift:
        for a in f["fvar"].axes:
            if a.axisTag == "wght": a.minValue, a.defaultValue, a.maxValue = a.minValue + shift, a.defaultValue + shift, a.maxValue + shift
        f["fvar"].instances = []
    if slant: lean(f, slant)
    gs, up = f.getGlyphSet(), f["head"].unitsPerEm
    p = BoundsPen(gs); gs[f.getBestCmap()[ord("H")]].draw(p); cap = round(p.bounds[3])
    hh, os2 = f["hhea"], f["OS/2"]
    size = hh.ascent - hh.descent
    hh.ascent, hh.lineGap = round((size + cap) / 2), 0
    hh.descent = hh.ascent - size
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap, os2.usWinAscent, os2.usWinDescent = hh.ascent, hh.descent, 0, hh.ascent, -hh.descent
    f.flavor = "woff2"; f.save(out)
    print(f"{name:10} {Path(out).stat().st_size / 1024:5.1f} KB  {len(f.getBestCmap())} characters")

if __name__ == "__main__":
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for name, (folder, axes, more) in FONTS.items():
        if len(sys.argv) > 3 and name not in sys.argv[3:]: continue
        original = next(x for x in sorted((src / folder).glob("*.ttf")) if "Italic" not in x.name)
        make(name, original, out / f"{name}.woff2", axes, **more)
