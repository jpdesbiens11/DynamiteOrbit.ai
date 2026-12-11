"""Writes tools/brand_glyphs.py: the outlines of « DynamiteOrbit.ai » in Baloo 2 ExtraBold, the face DynamiteAgile writes its
own name in (JP, 11 décembre 2026 : « le nom doit être dans le même style… même font, gras, 3 couleurs avec le .ai »).

Run once, with fontTools, on the woff2 of Baloo 2 ExtraBold (SIL Open Font License 1.1 — docs/licenses/OFL-Baloo2.txt), e.g. the
file baloo-2-latin-800-normal.woff2 of the npm package @fontsource/baloo-2:
    python3 tools/make_brand_glyphs.py <baloo-2-latin-800-normal.woff2>
It also writes web/css/brand_font.css, the same glyphs subset as a woff2 in a data URL, for the name in the top bar.
The output is committed, so tools/make_sketch_assets.py stays on the standard library.
"""
import base64
import io
import pathlib
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

TEXT = "DynamiteOrbit.ai"
ROOT = pathlib.Path(__file__).resolve().parent.parent


def main(src):
    font = TTFont(src)
    cmap, gs = font.getBestCmap(), font.getGlyphSet()
    rows = []
    for c in sorted(set(TEXT)):
        g = gs[cmap[ord(c)]]
        pen = SVGPathPen(gs, lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
        g.draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))  # y down, baseline at 0
        rows.append("    {!r}: ({}, {!r}),".format(c, g.width, pen.getCommands()))
    head = ('"""Outlines of « DynamiteOrbit.ai » in Baloo 2 ExtraBold (SIL OFL 1.1, Copyright 2019 The Baloo 2 Project Authors,\n'
            'https://github.com/EkType/Baloo2), written by tools/make_brand_glyphs.py: units per em 1000, y down, baseline 0."""\n')
    (ROOT / "tools/brand_glyphs.py").write_text(head + "UPEM, CAP = {}, {}\nBOLD = {{\n{}\n}}\n".format(
        font["head"].unitsPerEm, font["OS/2"].sCapHeight, "\n".join(rows)), encoding="utf-8")
    sub = TTFont(src)
    opt = Options()
    opt.flavor, opt.name_IDs, opt.layout_features = "woff2", ["*"], ["kern"]
    s = Subsetter(opt)
    s.populate(text=TEXT)
    s.subset(sub)
    buf = io.BytesIO()
    sub.flavor = "woff2"
    sub.save(buf)
    b64 = base64.b64encode(buf.getvalue()).decode()
    (ROOT / "web/css/brand_font.css").write_text(
        "/* The face of the name in the top bar : Baloo 2 ExtraBold, the face DynamiteAgile writes its own name in — only the glyphs of\n"
        "   « DynamiteOrbit.ai », in a data URL (no resource from outside). SIL Open Font License 1.1, Copyright 2019 The Baloo 2 Project\n"
        "   Authors (https://github.com/EkType/Baloo2) : docs/licenses/OFL-Baloo2.txt. Written by tools/make_brand_glyphs.py. */\n"
        '@font-face { font-family: "DO Logo"; src: url("data:font/woff2;base64,' + b64 + '") format("woff2"); font-weight: 800; font-display: swap; }\n',
        encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1])
