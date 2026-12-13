/* DynamiteOrbit.ai — DfE : the pictograms of the life cycle (JP, 28 novembre 2026 : « y'a pas beaucoup de visuel dans tes documents mais beaucoup de texte…
   des icônes comme je proposais et une iconographie pour tagger les étapes du cycle de vie : raw material, transport, process, recyclage, 2nd life »).
   One pictogram per stage — raw material (an ore heap and its pick), transport (a truck), manufacturing (a factory), module assembly (two cells
   joined by their busbar), use (the bolt, out of the scope here), end of life (the hourglass of a service life), recycling (three chasing arrows,
   the usual loop of recycling), second life (a battery and its U-turn) — and the three tags : eco (a leaf), waste (a bin), toxic (the biohazard
   trefoil). Drawn by the tool on the 24-unit grid of its icons, in the « mission line » family : the same shapes are in tools/sketch_icons.py
   (« lca-… », leaf, trash, biohazard) for the sprite of the screen ; here, they are drawn on a sheet — vectors in the PDF, an image in Word and
   PowerPoint. No icon set is copied. Pure. */

const PI = Math.PI;
/** A gear outline, as tools/sketch_rough.py writes it. */
export function gearPoints(cx, cy, rOut, rIn, teeth = 8) { const p = []; for (let i = 0; i < teeth * 2; i++) { const a = (PI * i) / teeth, r = i % 2 ? rIn : rOut; for (const da of [-0.18, 0.18]) p.push([cx + r * Math.cos(a + da), cy + r * Math.sin(a + da)]); } return p; }

/** The shapes : ["poly", points, closed] · ["line", x1, y1, x2, y2] · ["ellipse", cx, cy, rx, ry] · ["arc", cx, cy, rx, ry, start, sweep] (radians, y down) · ["rect", x, y, w, h]. */
export const LCA_ICONS = {
  raw: [["poly", [[2.8, 20.6], [7, 14], [10, 16.6], [14.4, 11], [21.2, 20.6]], true], ["line", 11.5, 11, 18.5, 4.5], ["poly", [[14.8, 3.2], [18.6, 4.2], [20.8, 8.2]], false]],
  transport: [["rect", 2.5, 7, 11.5, 9.5], ["poly", [[14, 10], [18.2, 10], [21.5, 13.4], [21.5, 16.5], [14, 16.5]], true], ["ellipse", 6.6, 18.4, 1.9, 1.9], ["ellipse", 17.4, 18.4, 1.9, 1.9]],
  process: [["poly", [[2.5, 21], [2.5, 11], [7.5, 14], [7.5, 11], [12.5, 14], [12.5, 11], [17, 14], [17, 3.5], [21, 3.5], [21, 21]], true], ["rect", 5, 16.5, 2.5, 2], ["rect", 10, 16.5, 2.5, 2]],
  assembly: [["rect", 3.5, 10, 6.5, 10.5], ["rect", 14, 10, 6.5, 10.5], ["poly", [[6.75, 10], [6.75, 6], [17.25, 6], [17.25, 10]], false], ["ellipse", 6.75, 6, 0.8, 0.8], ["ellipse", 17.25, 6, 0.8, 0.8]],
  use: [["poly", [[15.02, 3], [9.14, 11.82], [13.34, 11.82], [10.82, 19.8], [17.54, 9.72], [13.13, 9.72]], true]],
  eol: [["poly", [[6, 3.5], [18, 3.5], [12, 12], [18, 20.5], [6, 20.5], [12, 12]], true], ["line", 4.5, 3, 19.5, 3], ["line", 4.5, 21, 19.5, 21]],
  recycle: [["arc", 12, 12.3, 7.2, 7.2, -2.618, 1.3614], ["poly", [[11.45, 6.86], [14.22, 5.45], [12.81, 2.68]], false],
    ["arc", 12, 12.3, 7.2, 7.2, -0.5236, 1.3614], ["poly", [[16.98, 14.54], [16.82, 17.65], [19.92, 17.81]], false],
    ["arc", 12, 12.3, 7.2, 7.2, 1.5708, 1.3614], ["poly", [[7.57, 15.49], [4.96, 13.8], [3.26, 16.41]], false]],
  second: [["rect", 3, 10.5, 14.5, 9.5], ["rect", 17.5, 13, 2.5, 4.5], ["line", 7.5, 13.5, 7.5, 17], ["line", 10.5, 13.5, 10.5, 17], ["arc", 10.25, 8.2, 4.5, 4.5, 3.1416, 3.1416], ["poly", [[12.95, 6.4], [14.75, 8.6], [16.55, 6.4]], false]],
  leaf: [["poly", [[4.6, 19.4], [5.2, 12.8], [9.2, 7.4], [14.6, 4.6], [20.4, 3.6], [19.8, 9.4], [17, 14.6], [11.6, 18.4], [4.6, 19.4]], false], ["line", 3.2, 20.8, 15.2, 8.8], ["line", 9.6, 14.4, 9.6, 10.6], ["line", 12.4, 11.6, 15.6, 11.6]],
  trash: [["line", 3.5, 6.5, 20.5, 6.5], ["poly", [[9, 6.5], [9, 3.5], [15, 3.5], [15, 6.5]], false], ["poly", [[5.5, 6.5], [6.5, 20.8], [17.5, 20.8], [18.5, 6.5]], false], ["line", 10, 10.5, 10, 17], ["line", 14, 10.5, 14, 17]],
  biohazard: [["ellipse", 12, 8.2, 4.3, 4.3], ["ellipse", 15.72, 14.65, 4.3, 4.3], ["ellipse", 8.28, 14.65, 4.3, 4.3], ["ellipse", 12, 12.5, 1.5, 1.5]],
};
/** The pictogram of each stage of core/lca.js (STAGES), and its name in the sprite of the screen (« lca-… »). */
export const STAGE_ICON = { A1: "raw", A2: "transport", A3p: "process", A3a: "assembly", B: "use", C: "eol", D: "recycle" };
export const spriteOf = (key) => (["leaf", "trash", "biohazard"].includes(key) ? key : `lca-${key}`);

const arcPts = (cx, cy, rx, ry, a, s, n = 10) => Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.cos(a + (s * i) / n), cy + ry * Math.sin(a + (s * i) / n)]);
/** Draws a pictogram on a sheet (core/pdfdoc.js, draw/svg.js) : its 24 units fit in a square of `size` mm at (x, y). o : { color, w (mm), fill (behind) } */
export function drawIcon(sheet, key, x, y, size, o = {}) {
  const k = size / 24, P = (px, py) => [x + px * k, y + py * k], st = { color: o.color || "#1f2937", w: o.w || Math.max(0.18, size * 0.07), cap: "round" };
  for (const s of LCA_ICONS[key] || []) {
    if (s[0] === "poly") sheet.polyline(s[1].map(([a, b]) => P(a, b)), { ...st, close: !!s[2] });
    else if (s[0] === "line") sheet.line(...P(s[1], s[2]), ...P(s[3], s[4]), st);
    else if (s[0] === "rect") { const [a, b] = P(s[1], s[2]); sheet.rect(a, b, s[3] * k, s[4] * k, st); }
    else if (s[0] === "ellipse") sheet.polyline(arcPts(s[1], s[2], s[3], s[4], 0, 2 * PI, 24).map(([a, b]) => P(a, b)), { ...st, close: true });
    else if (s[0] === "arc") sheet.polyline(arcPts(s[1], s[2], s[3], s[4], s[5], s[6]).map(([a, b]) => P(a, b)), st);
  }
}
/** A pictogram in a round badge : the disc tinted, the ring of the colour, the pictogram inside. */
export function drawBadge(sheet, key, cx, cy, r, color, o = {}) {
  sheet.circle(cx, cy, r, { fill: o.fill || tint(color, 0.14), color: o.ring === false ? null : color, w: o.dash ? 0.3 : 0.45, dash: o.dash ? [1.2, 0.9] : null });
  drawIcon(sheet, key, cx - r * 0.62, cy - r * 0.62, r * 1.24, { color: o.ink || color, w: Math.max(0.2, r * 0.11) });
}
/** A colour mixed with white. */
export function tint(hex, a) { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ""); if (!m) return "#f1f5f9"; const c = [1, 2, 3].map((i) => Math.round(255 - (255 - parseInt(m[i], 16)) * a)); return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`; }
