"""Logo of DynamiteOrbit.ai (see tools/make_sketch_assets.py and docs/BRAND.md): constructed, not hand-drawn.

The mark is the yellow square with an ink outline of the DynamiteAgile family (6..58 on a 64-unit grid, radius 8, outline 4)
and, in it, the compass standing as a launch pad: two legs from the pivot (32, 19.2) down to (18, 45.2) and (46, 45.2), the pivot
a white ring of radius 3.2, and the blue arc it traces as the deck, M13 43.2 Q32 51.2 51 43.2, width 4, the whole centred in the square. No rocket, no dotted line:
simple enough for a trademark (JP, 11 December 2026, by menu).
The numbers are the ones of LOGO in web/js/core/brand.js: a test holds web/img/logo/mark.svg equal to logoSvg().
The name is « Dynamite » black, « Orbit » blue, « .ai » teal, like « DynamiteAgile » on its own site.
The name is drawn with the outlines of Baloo 2 ExtraBold (tools/brand_glyphs.py, SIL OFL 1.1), the face of DynamiteAgile's own
name; « by DynamiteAgile™ » with a single-stroke technical lettering (cap height 10, x-height 7, bowls of radius 3.5), so the
images contain no <text> and look the same on every machine. No randomness here: the output is deterministic.
"""
import math

from brand_glyphs import BOLD, CAP

INK, BLUE, YELLOW, PAPER, MUTED = "#26323f", "#0c66e4", "#ffd23f", "#fcfbf7", "#5e6c84"


def f(v):
    return ("%.2f" % v).rstrip("0").rstrip(".")


WORD = {"dynamite": "#15191e", "orbit": BLUE, "ai": "#0e8a8a"}  # Dynamite black, Orbit blue, .ai the teal of « Agile »
TILE = ((50, 6), (53.06, 6.61), (55.66, 8.34), (57.39, 10.94), (58, 14), (58, 50), (57.39, 53.06), (55.66, 55.66), (53.06, 57.39), (50, 58), (14, 58), (10.94, 57.39), (8.34, 55.66), (6.61, 53.06), (6, 50), (6, 14), (6.61, 10.94), (8.34, 8.34), (10.94, 6.61), (14, 6))
LEGS = (((28.6, 23.2), (18, 45.2)), ((35.4, 23.2), (46, 45.2)))
PIVOT = ((35.2, 19.2), (34.96, 20.42), (34.26, 21.46), (33.22, 22.16), (32.0, 22.4), (30.78, 22.16), (29.74, 21.46), (29.04, 20.42), (28.8, 19.2), (29.04, 17.98), (29.74, 16.94), (30.78, 16.24), (32.0, 16.0), (33.22, 16.24), (34.26, 16.94), (34.96, 17.98))
ARC = ((13.0, 43.2), (15.38, 44.14), (17.75, 44.95), (20.12, 45.64), (22.5, 46.2), (24.88, 46.64), (27.25, 46.95), (29.62, 47.14), (32.0, 47.2), (34.38, 47.14), (36.75, 46.95), (39.12, 46.64), (41.5, 46.2), (43.88, 45.64), (46.25, 44.95), (48.62, 44.14), (51.0, 43.2))


def mark_body(edge=INK, tile=YELLOW, blue=BLUE, leg=None, pivot="#ffffff"):
    """SVG fragment of the mark on its 64 × 64 grid, in the order of logoShapes() in brand.js. Colours may be 'currentColor' or
    'var(--acc, …)'."""
    leg = leg or edge
    pts = lambda p: "L".join("{} {}".format(f(x), f(y)) for x, y in p)  # noqa: E731
    line = '<path d="M{}" fill="none" stroke="{}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
    out = ['<path d="M{}Z" fill="{}" stroke="{}" stroke-width="4" stroke-linejoin="round"/>'.format(pts(TILE), tile, edge)]
    out += [line.format(pts(p), leg) for p in LEGS]
    out.append('<path d="M{}Z" fill="{}" stroke="{}" stroke-width="2.4" stroke-linejoin="round"/>'.format(pts(PIVOT), pivot, edge))
    out.append(line.format(pts(ARC), blue))
    return "".join(out)


# ---------------------------------------------------------------- single-stroke lettering: glyph → (advance, path)
BOWL = "M7 -3.5A3.5 3.5 0 1 0 0 -3.5A3.5 3.5 0 1 0 7 -3.5"
GLYPHS = {
    "D": (7.5, "M0 -10V0H2.5A5 5 0 0 0 2.5 -10H0"), "O": (8.6, "M4.3 -10A4.3 5 0 1 0 4.3 0A4.3 5 0 1 0 4.3 -10"), "W": (12, "M0 -10L3 0L6 -8.2L9 0L12 -10"), "A": (8.4, "M0 0L4.2 -10L8.4 0M1.5 -3.4H6.9"),
    "a": (7, BOWL + "M7 -7V0"), "b": (7, "M0 -10V0" + BOWL), "d": (7, BOWL + "M7 -10V0"),
    "e": (7, "M0 -3.5H7A3.5 3.5 0 1 0 5.97 -1.03"), "g": (7, BOWL + "M7 -7V0A3.5 3.5 0 0 1 .47 1.75"),
    "i": (0, "M0 -7V0M0 -9.8V-9.7"), "l": (0, "M0 -10V0"), "m": (10, "M0 -7V0M0 -4.5A2.5 2.5 0 0 1 5 -4.5V0M5 -4.5A2.5 2.5 0 0 1 10 -4.5V0"),
    "n": (7, "M0 -7V0M0 -3.5A3.5 3.5 0 0 1 7 -3.5V0"), "r": (4.4, "M0 -7V0M0 -4A3 3 0 0 1 4.4 -6.65"),
    "s": (5, "M4.8 -5.9A1.75 1.75 0 0 0 3.2 -7H2.25A1.75 1.75 0 0 0 2.25 -3.5H2.75A1.75 1.75 0 0 1 2.75 0H1.8A1.75 1.75 0 0 1 .2 -1.1"),
    "t": (4.4, "M1.8 -9.6V-1.6A1.6 1.6 0 0 0 3.4 0H4.4M0 -7H4.4"), "y": (6.4, "M0 -7L3.44 -.4M6.4 -7L2.1 2.6"),
    "z": (5.6, "M.2 -7H5.4L.2 0H5.6"), ".": (0, "M0 -.1V0"), " ": (2.6, ""),
    "™": (7.4, "M0 -10H3M1.5 -10V-6.2M4.4 -6.2V-10L5.9 -7.8L7.4 -10V-6.2"),
}
TRACK = 2.6


def text_width(text):
    return sum(GLYPHS[c][0] for c in text) + TRACK * (len(text) - 1)


def lettering(text, x, y, scale, color, weight=1.7):
    """One <path> per run: text drawn from (x, baseline y), 1 glyph unit = scale."""
    d, cx = [], 0.0
    for c in text:
        adv, path = GLYPHS[c]
        if path:
            d.append('<path transform="translate({} {}) scale({})" d="{}"/>'.format(f(x + cx * scale), f(y), f(scale), path))
        cx += adv + TRACK
    return ('<g fill="none" stroke="{}" stroke-width="{}" stroke-linecap="round" stroke-linejoin="round">{}</g>'
            .format(color, f(weight), "".join(d)))


SPACING = -5  # font units between letters: the letter-spacing of DynamiteAgile's name (-.005em)


def name_width(scale, text="DynamiteOrbit.ai"):
    """Width of the name in Baloo 2 ExtraBold, its cap height 10 × scale (the cap height of the lettering)."""
    k = 10 * scale / CAP
    return (sum(BOLD[c][0] for c in text) + SPACING * (len(text) - 1)) * k


def bold(text, x, y, scale, color):
    """The name's glyphs, filled, from (x, baseline y): Baloo 2 ExtraBold outlines (tools/brand_glyphs.py), no <text>."""
    k, cx, out = 10 * scale / CAP, 0.0, []
    for c in text:
        adv, d = BOLD[c]
        out.append('<path transform="translate({} {}) scale({})" d="{}"/>'.format(f(x + cx * k), f(y), ("%.5f" % k).rstrip("0"), d))
        cx += adv + SPACING
    return '<g fill="{}">{}</g>'.format(color, "".join(out))


def words(x, y, scale, ink=WORD["dynamite"], accent=WORD["ai"]):
    """« DynamiteOrbit.ai » — Dynamite black, Orbit blue, .ai teal, bold like DynamiteAgile's own name (JP, 11 décembre 2026 :
    « enlève le DynamiteAgile sous l'autre nom et uniformisons ») — from x; y = baseline of the name."""
    k = 10 * scale / CAP
    return (bold("Dynamite", x, y, scale, ink) + bold("Orbit", x + name_width(scale, "Dynamite") + SPACING * k, y, scale, WORD["orbit"])
            + bold(".ai", x + name_width(scale, "DynamiteOrbit") + SPACING * k, y, scale, accent))


def svg(w, h, body, extra=""):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {} {}" role="img" aria-label="DynamiteOrbit.ai"{}>{}</svg>'
            .format(w, h, extra, body))


def mark_svg():
    return svg(64, 64, mark_body())


def mark_mono_svg():
    return svg(64, 64, mark_body("currentColor", "none", "currentColor", pivot="none"))


def favicon_svg():
    """The mark itself: its square reads on light and dark browser tabs down to 16 px."""
    return svg(64, 64, mark_body())


def logo_symbol():
    """<symbol id="i-logo"> of the sprite: follows the theme (currentColor) and the module accent (--acc) for the square."""
    return '<symbol id="i-logo" viewBox="0 0 64 64">{}</symbol>'.format(
        mark_body("currentColor", "var(--acc, {})".format(YELLOW), "currentColor", pivot="none"))


def wordmark_svg():
    scale = 2.6
    width = 64 + 16 + name_width(scale) + 8
    return svg(f(width), 64, mark_body() + words(80, 45, scale))


def stacked_svg():
    scale = 2.3
    w = name_width(scale) + 16
    body = '<g transform="translate({} 0) scale(1.25)">{}</g>'.format(f(w / 2 - 40), mark_body()) + words(8, 122, scale)
    return svg(f(w), 134, body)


def construction_svg():
    """The construction of the mark for docs/BRAND.md: module grid, the square, the axis of symmetry, clear space."""
    g = ['<rect x="-16" y="-16" width="96" height="96" fill="{}"/>'.format(PAPER)]
    for k in range(0, 65, 8):
        g.append('<path d="M{0} 0V64M0 {0}H64" stroke="{1}" stroke-opacity=".28" stroke-width=".35"/>'.format(k, BLUE))
    g.append('<rect x="0" y="0" width="64" height="64" fill="none" stroke="{}" stroke-width=".5"/>'.format(BLUE))
    g.append('<rect x="-8" y="-8" width="80" height="80" fill="none" stroke="{}" stroke-width=".4" stroke-dasharray="2 2"/>'.format(MUTED))
    g.append('<path d="M32 8V56" stroke="{}" stroke-width=".4" stroke-dasharray="3 1 .6 1"/>'.format(INK))
    g.append('<g opacity=".82">{}</g>'.format(mark_body()))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -16 96 96" role="img" aria-label="Construction">{}</svg>'
            .format("".join(g)))


def og_svg(emblems):
    """Social card 1200 × 630: paper grid, the mark, the constructed wordmark, the ten brick emblems. emblems: SVG fragments."""
    g = ['<defs><pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="{}" '
         'stroke-opacity=".09"/></pattern></defs><rect width="1200" height="630" fill="{}"/><rect width="1200" height="630" fill="url(#grid)"/>'
         .format(BLUE, PAPER)]
    g.append('<path d="M96 388H1104" stroke="{}" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round"/>'.format(INK))
    g.append('<g transform="translate(96 96) scale(3.9)">{}</g>'.format(mark_body()))
    g.append(words(400, 252, 6.2))
    colors = ("#ffd23f", "#9b7bff", "#2ec4b6", "#4d8dff", "#3ec6e0", "#5fd08a", "#ff8a3d", "#ff5a4f", "#ff6f91", "#4d8dff")
    for i, emblem in enumerate(emblems):
        x = 96 + i * 102.4
        g.append('<rect x="{}" y="446" width="86" height="100" rx="12" fill="{}" fill-opacity=".38"/>'.format(f(x), colors[i]))
        g.append('<g transform="translate({} 452) scale(1.34)" color="{}">{}</g>'.format(f(x), INK, emblem))
    return svg(1200, 630, "".join(g))
