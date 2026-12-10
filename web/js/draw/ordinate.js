/* DynamiteOrbit.ai — ORDINATE DIMENSIONING on a view (ASME Y14.5 : a zero at the datum edge, each distance written at the end of its own extension
   line, no dimension line) : the many positions of a profile or of a run of notches, in one row outside the view, none on another. Two texts that
   would touch are moved apart along the row and their extension lines jog to them, as a draughtsman does. The dimensions themselves are found by
   draw/profile_dims.js. */

import { LW } from "./drafting.js";

const SIZE = 2.5, STEP = 3.2;      // text height, the least distance between two texts along the row (mm of sheet)

/** Draws one row. dir "h" : the distances along the sheet X, the row at y = row ; "v" : along the sheet Y, the row at x = row.
    side : +1 when the row lies after the view (below it, or right of it), −1 before it. items : [{ at: [x, y] the feature on the sheet, text }] ;
    zero : the sheet coordinate of the datum edge (its « 0 » is written too). */
export function ordinateRow(sheet, { dir, row, side, zero, items }) {
  const thin = { w: LW.fine, color: "#000" }, H = dir === "h";
  const all = [{ at: H ? [zero, row - side * 4] : [row - side * 4, zero], text: "0" }, ...items].map((t) => ({ ...t, pos: H ? t.at[0] : t.at[1] })).sort((p, q) => p.pos - q.pos);
  let last = -Infinity;
  for (const t of all) { t.place = Math.max(t.pos, last + STEP); last = t.place; }
  const over = last - all[all.length - 1].pos; if (over > 0) for (const t of all) t.place -= over / 2;      // spread both ways round the run
  for (const t of all) {
    const gap = 1.2, jog = 2.2;
    if (H) { const y0 = t.at[1] + side * gap, y1 = row - side * jog;
      sheet.line(t.pos, y0, t.pos, y1, thin); sheet.line(t.pos, y1, t.place, row, thin);
      sheet.text(t.place + SIZE * 0.35, row + side * 1, t.text, { size: SIZE, angle: -90, align: side > 0 ? "right" : "left" }); }
    else { const x0 = t.at[0] + side * gap, x1 = row - side * jog;
      sheet.line(x0, t.pos, x1, t.pos, thin); sheet.line(x1, t.pos, row, t.place, thin);
      sheet.text(row + side * 1, t.place + SIZE * 0.35, t.text, { size: SIZE, align: side > 0 ? "left" : "right" }); }
  }
}
