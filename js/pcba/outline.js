/* DynamiteOrbit.ai — PCBA: board outlines that are not rectangles (v0.289.0 — a round board, a polygon, the profile of the mechanical part).
   A board document carries `board.outline` : a closed polygon [[x, y], …], counter-clockwise, its bounding box from (0, 0) ; `board.size` is
   that bounding box, `board.r` is 0 ; `board.shape` says where it comes from ("rect" | "round" | "poly" | "part") ; `board.cutouts` are the
   inner cut-outs of the board [{ kind: "cutout", pts: [[x, y], …] }] (clockwise) ; `board.origin` is where the board's (0, 0) sits in the
   coordinates of its mechanical part. A board with none of these is the rectangle size + r, as before. Pure : no DOM, no kernel. */

import { normalizeProfile } from "../cad/profile.js";
import { polyArea } from "./geom2d.js";

const r3 = (v) => Math.round(v * 1000) / 1000;
export const OUTLINE_TOL = 0.05;           // mm : the largest gap between an arc and the chords that stand for it
export const SHAPES = { rect: "Rectangle", round: "Rond", poly: "Polygone", part: "Comme la pièce mécanique" };

/** Points of one normalised loop (cad/profile.js) : each arc cut into chords no farther than tol from it, with a vertex at every angle
    of 0°, 90°, 180° and 270° that the arc sweeps — so that the bounding box of a disc is its diameter. */
export function loopPoints(loop, tol = OUTLINE_TOL) {
  const pts = [];
  for (const s of loop) {
    if (s.t === "L") { pts.push(s.a); continue; }
    const sweep = s.a1 - s.a0, n = Math.max(2, Math.ceil(Math.abs(sweep) / (2 * Math.acos(Math.max(0, 1 - tol / Math.max(s.r, tol * 1.01)))))), ts = [];
    for (let k = 0; k < n; k++) ts.push(k / n);
    const lo = Math.min(s.a0, s.a1), hi = Math.max(s.a0, s.a1);
    for (let q = Math.ceil(lo / (Math.PI / 2)); q * Math.PI / 2 < hi; q++) { const t = (q * Math.PI / 2 - s.a0) / sweep; if (t > 1e-9 && t < 1 - 1e-9) ts.push(t); }
    ts.sort((a, b) => a - b);
    for (const t of ts) { const a = s.a0 + sweep * t; pts.push([s.c[0] + s.r * Math.cos(a), s.c[1] + s.r * Math.sin(a)]); }
  }
  return pts;
}
/** A polygon cleaned : rounded to the µm, repeated points and straight-through vertices dropped, turned counter-clockwise (ccw) or clockwise. */
export function cleanPoly(pts, ccw = true) {
  let out = [];
  for (const p of pts) { const q = [r3(+p[0]), r3(+p[1])]; if (!out.length || Math.hypot(q[0] - out[out.length - 1][0], q[1] - out[out.length - 1][1]) > 1e-6) out.push(q); }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-6) out.pop();
  out = out.filter((p, i) => { const a = out[(i + out.length - 1) % out.length], b = out[(i + 1) % out.length]; return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 1e-9; });
  if ((polyArea(out) > 0) !== ccw) out.reverse();
  return out;
}
export function bboxOf(pts) { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
/** A loop that is a circle (every segment an arc on the same centre and radius) → { c, d }, else null. */
function circleOf(loop) {
  if (!loop.length || loop.some((s) => s.t !== "A")) return null;
  const c = loop[0].c, r = loop[0].r;
  return loop.every((s) => Math.hypot(s.c[0] - c[0], s.c[1] - c[1]) < 1e-6 && Math.abs(s.r - r) < 1e-6) ? { c, d: 2 * r } : null;
}
/** The largest round hole a board takes as a drilled hole (NPTH) rather than a routed cut-out. */
export const DRILL_MAX = 6.5;

/** A profile of the part language (circle, poly, path, rect, outer / holes) → the outline of a board, its bounding box from (0, 0).
    → { outline, size, shift: [dx, dy] (added to the profile's coordinates), cutouts, drills: [{ at, d }], notes } */
export function outlineFromProfile(def, tol = OUTLINE_TOL) {
  const prof = normalizeProfile(def), raw = cleanPoly(loopPoints(prof.outer, tol), true), bb = bboxOf(raw), shift = [-bb[0], -bb[1]], move = (p) => [r3(p[0] + shift[0]), r3(p[1] + shift[1])];
  const outline = raw.map(move), cutouts = [], drills = [], notes = [];
  for (const h of prof.holes) {
    const c = circleOf(h);
    if (c && c.d <= DRILL_MAX) { drills.push({ at: move(c.c), d: r3(c.d) }); continue; }
    const pts = cleanPoly(loopPoints(h, tol), false).map(move);
    if (pts.length >= 3) cutouts.push({ kind: "cutout", pts }); else notes.push("Un trou du profil de la pièce n'a pas pu être lu : il n'est pas repris sur la carte.");
  }
  if (cutouts.length) notes.push(`${cutouts.length} découpe(s) intérieure(s) reprise(s) du profil de la pièce : détourées par l'atelier (Edge.Cuts), aucun cuivre ni composant dedans.`);
  return { outline, size: [r3(bb[2] - bb[0]), r3(bb[3] - bb[1])], shift: [r3(shift[0]), r3(shift[1])], cutouts, drills, notes };
}
/** The outline of a round board of diameter D, its bounding box from (0, 0). */
export const roundOutline = (D, tol = OUTLINE_TOL) => outlineFromProfile({ circle: [D / 2, D / 2, D] }, tol).outline;

/** True when the board has an outline of its own (a polygon) or cut-outs : what reads the board then works on the polygon, not on its box. */
export const isShaped = (b) => !!b && ((Array.isArray(b.outline) && b.outline.length >= 3) || (Array.isArray(b.cutouts) && b.cutouts.length > 0));
/** Where the outline of a board comes from : "rect", "round", "poly" or "part". */
export const shapeOf = (b) => (b && SHAPES[b.shape] ? b.shape : Array.isArray(b && b.outline) && b.outline.length >= 3 ? "poly" : "rect");
/** True when the outline is not an axis-aligned rectangle (rounded corners aside) : a panel then needs rails and tabs. */
export function notRectangular(b) {
  if (!isShaped(b)) return false;
  if ((b.cutouts || []).length) return true;
  const o = b.outline, bb = bboxOf(o);
  return Math.abs(Math.abs(polyArea(o)) - (bb[2] - bb[0]) * (bb[3] - bb[1])) > 0.01 * (bb[2] - bb[0]) * (bb[3] - bb[1]);
}
/** The note on panelisation of a board that is not a rectangle, or null. */
export const panelNote = (b) => (notRectangular(b) ? "Contour non rectangulaire : en panneau, l'atelier ajoute des bords techniques (rails) et des languettes sécables (mouse bites) autour du contour ; la surface facturée est celle du rectangle englobant." : null);

/** Sets the shape of a board (in place) : "rect" keeps size and r ; "round" takes a diameter ; "poly" takes vertices ; size follows the box. */
export function setShape(b, shape, value) {
  if (shape === "rect") { const bb = isShaped(b) && b.outline ? bboxOf(b.outline) : null; if (bb) b.size = [r3(bb[2] - bb[0]), r3(bb[3] - bb[1])]; delete b.outline; delete b.cutouts; delete b.origin; b.shape = "rect"; return b; }
  if (shape === "round") { const D = +value > 0 ? +value : Math.min(...(b.size || [50, 50])); b.outline = roundOutline(D); b.size = [r3(D), r3(D)]; b.r = 0; b.shape = "round"; return b; }
  if (shape === "poly") {
    const pts = Array.isArray(value) && value.length >= 3 ? value : Array.isArray(b.outline) && b.outline.length >= 3 ? b.outline : [[0, 0], [(b.size || [60, 40])[0], 0], [(b.size || [60, 40])[0], (b.size || [60, 40])[1]], [0, (b.size || [60, 40])[1]]];
    const o = cleanPoly(pts, true); if (o.length < 3) return b;
    const bb = bboxOf(o); b.outline = o; b.size = [r3(bb[2] - bb[0]), r3(bb[3] - bb[1])]; b.r = 0; b.shape = "poly"; return b;
  }
  return b;
}

/** Part of a polygon inside an axis-aligned rectangle (Sutherland–Hodgman : the rectangle is convex). */
export function clipToRect(poly, r) {
  let out = poly;
  const edges = [[(p) => p[0] >= r[0], (a, b) => [r[0], a[1] + (b[1] - a[1]) * (r[0] - a[0]) / (b[0] - a[0])]], [(p) => p[0] <= r[2], (a, b) => [r[2], a[1] + (b[1] - a[1]) * (r[2] - a[0]) / (b[0] - a[0])]],
    [(p) => p[1] >= r[1], (a, b) => [a[0] + (b[0] - a[0]) * (r[1] - a[1]) / (b[1] - a[1]), r[1]]], [(p) => p[1] <= r[3], (a, b) => [a[0] + (b[0] - a[0]) * (r[3] - a[1]) / (b[1] - a[1]), r[3]]]];
  for (const [inside, cut] of edges) {
    const src = out; out = [];
    for (let i = 0; i < src.length; i++) { const a = src[(i + src.length - 1) % src.length], b = src[i]; if (inside(b)) { if (!inside(a)) out.push(cut(a, b)); out.push(b); } else if (inside(a)) out.push(cut(a, b)); }
    if (!out.length) return [];
  }
  return out;
}
/** Area of the board (outline less cut-outs) inside a rectangle [x0, y0, x1, y1]. */
export function areaIn(outline, cutouts, r) {
  const a = (p) => { const c = clipToRect(p, r); return c.length >= 3 ? Math.abs(polyArea(c)) : 0; };
  return Math.max(0, a(outline) - (cutouts || []).reduce((s, c) => s + a(c), 0));
}
