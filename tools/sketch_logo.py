"""Logo of DynamiteOrbit.ai (see tools/make_sketch_assets.py and docs/BRAND.md): constructed, not hand-drawn.

The mark is the yellow square with an ink outline of the DynamiteAgile family (6..58 on a 64-unit grid, radius 8, outline 4)
and, in it, the rocket at 45° on its dotted trajectory (eight dots 6 apart along the curve M12 40 Q14 16 44 12), drawn as a
sketch: dashed construction lines (dash 2.2 / 1.8, width 1.8) and two thin blue axes; only its flame is real, orange.
« On bâtit la fusée en plein vol » (JP, 11 December 2026, by menu). The rocket is the figure of the old mark (nose up, body
M34 14 C39.5 18 40.8 26 38.8 39 H29.2 C27.2 26 28.5 18 34 14) turned 45° about (34, 32) and moved by (3, 4).
The numbers are the ones of LOGO in web/js/core/brand.js: a test holds web/img/logo/mark.svg equal to logoSvg().
The name is « Dynamite » black, « Orbit » blue, « .ai » teal, like « DynamiteAgile » on its own site.
The words are drawn with a single-stroke technical lettering (cap height 10, x-height 7, bowls of radius 3.5), so the
images contain no <text> and look the same on every machine. No randomness here: the output is deterministic.
"""
import math

INK, BLUE, YELLOW, PAPER, MUTED = "#26323f", "#0c66e4", "#ffd23f", "#fcfbf7", "#5e6c84"


def f(v):
    return ("%.2f" % v).rstrip("0").rstrip(".")


ORANGE, CORE = "#ff8f4a", "#fff3c4"
WORD = {"dynamite": "#15191e", "orbit": BLUE, "ai": "#0e8a8a"}  # Dynamite black, Orbit blue, .ai the teal of « Agile »
TILE = ((50, 6), (53.06, 6.61), (55.66, 8.34), (57.39, 10.94), (58, 14), (58, 50), (57.39, 53.06), (55.66, 55.66), (53.06, 57.39), (50, 58), (14, 58), (10.94, 57.39), (8.34, 55.66), (6.61, 53.06), (6, 50), (6, 14), (6.61, 10.94), (8.34, 8.34), (10.94, 6.61), (14, 6))
DOTS, DOT_R = ((12, 40), (13, 34.09), (15.13, 28.49), (18.48, 23.53), (22.89, 19.49), (28.05, 16.42), (33.62, 14.24), (39.43, 12.76)), 1.7
SKETCH = (((49.73, 23.27), (49.85, 25.79), (49.44, 28.3), (48.47, 30.84), (46.96, 33.41), (44.9, 36.03), (42.3, 38.71), (39.15, 41.48), (35.44, 44.34), (28.66, 37.56), (31.52, 33.85), (34.29, 30.7), (36.97, 28.1), (39.59, 26.04), (42.16, 24.53), (44.7, 23.56), (47.21, 23.15)), ((44.07, 33.17), (42.73, 33.95), (41.17, 33.95), (39.83, 33.17), (39.05, 31.83), (39.05, 30.27), (39.83, 28.93), (41.17, 28.15), (42.73, 28.15), (44.07, 28.93), (44.85, 30.27), (44.85, 31.83)), ((33.82, 32.82), (23.21, 34.94), (28.87, 37.77)), ((40.18, 39.18), (38.06, 49.79), (35.23, 44.13)))
DASH = (2.2, 1.8)
AXES = (((53.97, 19.03), (28.51, 44.49)), ((32.05, 28.22), (44.78, 40.95)))
FLAME = ((29.65, 38.55), (23.56, 49.44), (34.45, 43.35))
FLAME_CORE = ((30.35, 40.67), (27.1, 45.9), (32.33, 42.65))


def mark_body(edge=INK, tile=YELLOW, blue=BLUE, sketch=None, flame=ORANGE, core=CORE):
    """SVG fragment of the mark on its 64 × 64 grid, in the order of logoShapes() in brand.js. Colours may be 'currentColor' or
    'var(--acc, …)'; core=None: no core in the flame."""
    sketch = sketch or edge
    pts = lambda p: "L".join("{} {}".format(f(x), f(y)) for x, y in p)  # noqa: E731
    out = ['<path d="M{}Z" fill="{}" stroke="{}" stroke-width="4" stroke-linejoin="round"/>'.format(pts(TILE), tile, edge)]
    out += ['<circle cx="{}" cy="{}" r="{}" fill="{}"/>'.format(f(x), f(y), f(DOT_R), blue) for x, y in DOTS]
    out += ['<path d="M{}" fill="none" stroke="{}" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/>'.format(pts(a), blue)
            for a in AXES]
    out += ['<path d="M{}Z" fill="none" stroke="{}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="{} {}"/>'
            .format(pts(s), sketch, f(DASH[0]), f(DASH[1])) for s in SKETCH]
    out.append('<path d="M{}Z" fill="{}" stroke="{}" stroke-width="2" stroke-linejoin="round"/>'.format(pts(FLAME), flame, edge))
    if core:
        out.append('<path d="M{}Z" fill="{}"/>'.format(pts(FLAME_CORE), core))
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


def words(x, y, scale, ink=WORD["dynamite"], accent=WORD["ai"], muted=MUTED, center=False):
    """« DynamiteOrbit.ai » with « by DynamiteAgile™ » under it, starting at x; y = baseline of the name."""
    sub = scale * 0.46
    step = lambda s: (text_width(s) + TRACK) * scale  # noqa: E731
    out = (lettering("Dynamite", x, y, scale, ink) + lettering("Orbit", x + step("Dynamite"), y, scale, WORD["orbit"])
           + lettering(".ai", x + step("Dynamite") + step("Orbit"), y, scale, accent))
    by_w = text_width("by DynamiteAgile") * sub
    sx = x + (text_width("DynamiteOrbit.ai") * scale - by_w - 9 * sub) / 2 if center else x
    sy = y + 3.8 * scale + 10 * sub
    return out + lettering("by DynamiteAgile", sx, sy, sub, muted, 1.5) + lettering("™", sx + by_w + 1.6 * sub, sy, sub, muted, 1.1)


def svg(w, h, body, extra=""):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {} {}" role="img" aria-label="DynamiteOrbit.ai"{}>{}</svg>'
            .format(w, h, extra, body))


def mark_svg():
    return svg(64, 64, mark_body())


def mark_mono_svg():
    return svg(64, 64, mark_body("currentColor", "none", "currentColor", "currentColor", "currentColor", None))


def favicon_svg():
    """The mark itself: its square reads on light and dark browser tabs down to 16 px."""
    return svg(64, 64, mark_body())


def logo_symbol():
    """<symbol id="i-logo"> of the sprite: follows the theme (currentColor) and the module accent (--acc) for the square."""
    return '<symbol id="i-logo" viewBox="0 0 64 64">{}</symbol>'.format(
        mark_body("currentColor", "var(--acc, {})".format(YELLOW), "currentColor", "currentColor", "currentColor", None))


def wordmark_svg():
    scale = 2.6
    width = 64 + 16 + text_width("DynamiteOrbit.ai") * scale + 8
    return svg(f(width), 64, mark_body() + words(80, 33, scale))


def stacked_svg():
    scale = 2.3
    w = text_width("DynamiteOrbit.ai") * scale + 16
    body = '<g transform="translate({} 0) scale(1.25)">{}</g>'.format(f(w / 2 - 40), mark_body()) + words(8, 116, scale, center=True)
    return svg(f(w), 150, body)


def construction_svg():
    """The construction of the mark for docs/BRAND.md: module grid, the square, the 45° axis of the rocket, the trajectory, clear space."""
    g = ['<rect x="-16" y="-16" width="96" height="96" fill="{}"/>'.format(PAPER)]
    for k in range(0, 65, 8):
        g.append('<path d="M{0} 0V64M0 {0}H64" stroke="{1}" stroke-opacity=".28" stroke-width=".35"/>'.format(k, BLUE))
    g.append('<rect x="0" y="0" width="64" height="64" fill="none" stroke="{}" stroke-width=".5"/>'.format(BLUE))
    g.append('<rect x="-8" y="-8" width="80" height="80" fill="none" stroke="{}" stroke-width=".4" stroke-dasharray="2 2"/>'.format(MUTED))
    g.append('<path d="M12 40Q14 16 44 12" fill="none" stroke="{}" stroke-width=".4" stroke-dasharray="1.5 1.5"/>'.format(INK))
    g.append('<path d="M17 61L61 17" stroke="{}" stroke-width=".4" stroke-dasharray="3 1 .6 1"/>'.format(INK))
    g.append('<g opacity=".82">{}</g>'.format(mark_body()))
    g.append('<circle cx="37" cy="36" r="1" fill="{}"/>'.format(INK))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -16 96 96" role="img" aria-label="Construction">{}</svg>'
            .format("".join(g)))


def og_svg(emblems):
    """Social card 1200 × 630: paper grid, the mark, the constructed wordmark, the ten brick emblems. emblems: SVG fragments."""
    g = ['<defs><pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="{}" '
         'stroke-opacity=".09"/></pattern></defs><rect width="1200" height="630" fill="{}"/><rect width="1200" height="630" fill="url(#grid)"/>'
         .format(BLUE, PAPER)]
    g.append('<path d="M96 388H1104" stroke="{}" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round"/>'.format(INK))
    g.append('<g transform="translate(96 96) scale(3.9)">{}</g>'.format(mark_body()))
    g.append(words(400, 232, 6.2))
    colors = ("#ffd23f", "#9b7bff", "#2ec4b6", "#4d8dff", "#3ec6e0", "#5fd08a", "#ff8a3d", "#ff5a4f", "#ff6f91", "#4d8dff")
    for i, emblem in enumerate(emblems):
        x = 96 + i * 102.4
        g.append('<rect x="{}" y="446" width="86" height="100" rx="12" fill="{}" fill-opacity=".38"/>'.format(f(x), colors[i]))
        g.append('<g transform="translate({} 452) scale(1.34)" color="{}">{}</g>'.format(f(x), INK, emblem))
    return svg(1200, 630, "".join(g))
