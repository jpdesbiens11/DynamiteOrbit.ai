/* DynamiteOrbit.ai — the dimensions of what a profile and a fixed-size cut define (JP, 10 décembre 2026 : « attention aux cotes de dimension pour
   coter toutes les distances, ton exemple de support à vélo n'a pas toutes les cotes internes des crochets »). Until then a drawing dimensioned the
   overall sizes, the bolt patterns, the holes and the design parameters of a rectangle : the corners of a polygon profile (an extrude `poly`), the
   centre of a circle cut, a notch of numbers alone had none. Now every one of them is located from the datum edges of its view by ORDINATE
   DIMENSIONING (ASME Y14.5 : the distances from a zero, written along the extension lines — the usage of drawings with many features on one
   view), each value once per view ; the radii of the corners and the diameters of the circles by a leader note, grouped (« 4× R 3 ») ; a run
   of notches of one size by one note (« 23× 1 × 7 »). Pure : no kernel, no DOM. */

import { evaluate } from "../cad/expr.js";
import { faceKey } from "../cad/vec.js";

/** The view that shows a sketch plane, and the two world axes it shows. */
export const VIEW_OF_PLANE = { XY: ["top", 0, 1], XZ: ["front", 0, 2], YZ: ["right", 1, 2] };
const AX = ["X", "Y", "Z"], r3 = (v) => Math.round(v * 1000) / 1000;

/** The ordinate and leader dimensions of a part. len : how a length is written ; say : how a name of the project is said.
    → [{ key, kind: "ordinate", on, dir, value, text, from: [u, v], label } | { key, kind: "detail", on, leader, value, text, radius?, label }] */
export function profileDims(spec, built, len = String, say = (t) => t) {
  const scope = Object.fromEntries(Object.entries(spec.params || {}).map(([k, p]) => [k, p && typeof p === "object" ? p.value : p]));
  const num = (e) => { try { const v = typeof e === "number" ? e : evaluate(String(e), scope); return Number.isFinite(v) ? v : null; } catch (x) { return null; } };
  const bb = built.bbox || [0, 0, 0, 0, 0, 0], pts = new Map(), groups = new Map();
  const point = (view, a, b, u, v) => { if (!pts.has(view)) pts.set(view, { a, b, list: [] }); pts.get(view).list.push([u, v]); };
  const group = (view, kind, size, at, text, label) => { const k = `${view}:${kind}:${size}`; if (!groups.has(k)) groups.set(k, { view, kind, size, at, n: 0, text, label }); groups.get(k).n++; };
  for (const f of spec.features || []) {
    if (!f || f.suppressed || f.off) continue;
    const prof = f.profile || {}, name = say(f.name || f.id || "");
    if (f.op === "extrude" && VIEW_OF_PLANE[f.plane || "XY"]) {
      const [view, a, b] = VIEW_OF_PLANE[f.plane || "XY"];
      if (Array.isArray(prof.poly)) for (const q of prof.poly) { const u = num(q[0]), v = num(q[1]), r = q.length > 2 ? num(q[2]) : null; if (u === null || v === null) continue;
        point(view, a, b, u, v); if (r > 0) group(view, "R", r3(r), [u, v], (n) => `${n > 1 ? `${n}× ` : ""}R ${len(r)}`, `${name} — corner radius`); }
      if (Array.isArray(prof.circle)) { const [u, v, d] = prof.circle.map(num); if ([u, v, d].every((x) => x !== null)) { point(view, a, b, u, v);
        group(view, "D", r3(d), [u + d / 2 * Math.SQRT1_2, v + d / 2 * Math.SQRT1_2], (n) => `${n > 1 ? `${n}× ` : ""}Ø ${len(d)}${f.mode === "cut" ? " THRU" : ""}`, `${name} — diameter`); } }
    } else if ((f.op === "pocket" || f.op === "pad") && ["+Z", "-Z"].includes(faceKey(f.face || "+Z"))) {
      const rect = Array.isArray(f.rect) ? f.rect : Array.isArray(prof.rect) ? prof.rect : null;
      if (rect && rect.every((x) => typeof x === "number")) { const [x, y, w, h] = rect;      // numbers alone : a rectangle of parameters is dimensioned by them (dim_model.js locateParams)
        const ux = [Math.max(x, bb[0]), Math.min(x + w, bb[3])], vy = [Math.max(y, bb[1]), Math.min(y + h, bb[4])], cw = ux[1] - ux[0], ch = vy[1] - vy[0];      // what the part keeps of it
        if (Math.min(cw, ch) <= 3) { const narrowU = cw <= ch; point("top", 0, 1, narrowU ? (ux[0] + ux[1]) / 2 : ux[0], narrowU ? vy[0] : (vy[0] + vy[1]) / 2);      // a notch : its centre line, and its size once
          group("top", "S", `${r3(cw)}x${r3(ch)}`, [ux[1], vy[1]], (n) => `${n > 1 ? `${n}× ` : ""}${len(cw)} × ${len(ch)}`, `${name} — notch width × depth`); }
        else { point("top", 0, 1, ux[0], vy[0]); point("top", 0, 1, ux[1], vy[1]); }
      } else if (Array.isArray(prof.circle) && prof.circle.every((x) => typeof x === "number")) { const [u, v, d] = prof.circle; point("top", 0, 1, u, v);
        group("top", "D", r3(d), [u + d / 2 * Math.SQRT1_2, v + d / 2 * Math.SQRT1_2], (n) => `${n > 1 ? `${n}× ` : ""}Ø ${len(d)}${f.depth === "through" ? " THRU" : ` ↧ ${len(num(f.depth) || 0)}`}`, `${name} — diameter`); }
    }
  }
  const out = [];
  for (const [view, { a, b, list }] of pts) {
    for (const [dir, i, j] of [["h", 0, 1], ["v", 1, 0]]) {      // h : the distances along the first axis of the view ; v : along the second
      const ax = dir === "h" ? a : b, lo = bb[ax], hi = bb[ax + 3], seen = new Map();
      for (const p of list) { const w = r3(p[i]); if (w <= lo + 0.005 || w >= hi - 0.005) continue;      // the datum edge is the zero, the far edge the overall size
        const prev = seen.get(w); if (!prev || p[j] < prev[j]) seen.set(w, p); }      // the extension line starts from the feature nearest the row side
      for (const [w, p] of [...seen].sort((x, y) => x[0] - y[0]))
        out.push({ key: `ord:${view}:${dir}:${w}`, kind: "ordinate", on: view, dir, value: w - lo, text: len(w - lo), from: [p[0], p[1]], label: `${AX[ax]} ${len(w - lo)} from datum edge — ${view} view` });
    }
  }
  for (const [k, g] of groups) out.push({ key: `lead:${k}`, kind: "detail", on: g.view, leader: g.at, value: g.size, text: g.text(g.n), radius: g.kind === "R", label: g.label });
  return out;
}
