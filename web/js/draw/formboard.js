/* DynamiteOrbit.ai — the drawing of a wire harness : its formboard (the harness laid flat on the board it is built on, each branch at its
   true length, dimensioned), the face of each connector with its pins numbered and the wire on each, the label of each end, the wire list
   and the bill of materials on the sheet — the drawing the harness makers build from. The usage it follows : the formboard drawings of the
   harness trade and of the electrical modules of the modelers (a flattened harness, branch lengths between nodes, connector tables).
   Everything written on it is in English (the drawings rule), lengths in the units of the drawing. */

import { LW, dimLinear, drawBorder, drawTitleBlock, drawNotes, drawTable, TITLE_BLOCK_H } from "./drafting.js";
import { len, drawingUnit, inDrawingUnits, inDrawingWords, say } from "./dim_model.js";
import { uosOf, uosLines, UOS_STD } from "./uos.js";
import { formboardLayout, bomRows } from "../core/harness_doc.js";
import { tidyHarness, routeFacts } from "../core/harness.js";
import { colorOf } from "../core/harness_data.js";

const SCALES = [[1, "1:1"], [0.5, "1:2"], [0.4, "1:2.5"], [0.25, "1:4"], [0.2, "1:5"], [0.1, "1:10"], [0.05, "1:20"]];
const RIGHT_W = 170;
const COVER_WORDS = { sleeve: "BRAIDED SLEEVE", conduit: "CONDUIT", tape: "TAPE", heatshrink: "HEAT-SHRINK" };
/** The sheet of a harness. data : { spec, project, opts } → { scale, layout, ends, wires } */
export function composeFormboard(sheet, data) { const o = data.opts || {}; return inDrawingUnits(o.units, () => inDrawingWords(o.say, () => composeSheet(sheet, data))); }
function composeSheet(sheet, data) {
  const { spec, project } = data, o = data.opts || {}, def = tidyHarness(spec.harness), L = formboardLayout(def), F = routeFacts(def), frame = drawBorder(sheet, { confidential: o.confidential });
  const ends = def.ends.filter((e) => !e.off), wires = L.wires;
  const notes = [`Formboard: the harness laid flat, branch lengths along the centre line of the bundle, between the ends and the breakouts; ${drawingUnit() === "in" ? "inches" : "millimetres"}. Cut length of a wire = its path + ${def.service ?? 30} mm service loop at each end.`,
    `Minimum bend radius ${F.bend.ratio} x bundle OD, ${F.bend.best} x preferred (NASA-STD-8739.4A, Table 7-1). Ties spaced per NASA-STD-8739.4A, Table 9-1, one on each side of a breakout.`,
    "Wire colours: IEC 60757 two-letter codes (a stripe after the slash). Wire markers at 20 mm from each contact, marked with the wire number.",
    "Workmanship: to the harness maker's process; IPC/WHMA-A-620 class to be agreed (not read by the tool).", ...(spec.notes || []).filter((n) => !/^(Harnais|Rayon|Longueurs)/.test(n)).map(say)];
  const notesW = 150, nH = 46, notesY = frame.y + frame.h - nH - 3, colX = frame.x + frame.w - RIGHT_W;
  /* the right column : the wire list on top, the bill of materials under it, down to the title block */
  const rowH = 4.4, wireRowsShown = wires.slice(0, 26);
  const wt = drawTable(sheet, colX, frame.y + 2, [{ title: "Wire", width: 14, align: "center" }, { title: "From", width: 30 }, { title: "To", width: 30 }, { title: "AWG", width: 12, align: "center" }, { title: "Colour", width: 18, align: "center" }, { title: "Signal", width: 36 }, { title: "Length", width: 22, align: "right" }],
    wireRowsShown.map((r) => [r.id, `${r.from}`, `${r.to}`, String(r.awg), r.color, r.net || "-", r.length === null ? "-" : len(r.length)]), { size: 2.2, rowH, title: "WIRE LIST" });
  const B = bomRows(def, (project && project.parts) || []), bomTop = frame.y + 2 + wt.h + 4, room = Math.max(1, Math.floor((frame.y + frame.h - TITLE_BLOCK_H - 4 - bomTop) / rowH) - 2), bomShown = B.slice(0, room);
  drawTable(sheet, colX, bomTop, [{ title: "Item", width: 10, align: "center" }, { title: "Description", width: 112 }, { title: "Qty", width: 26, align: "right" }, { title: "Unit", width: 14, align: "center" }],
    bomShown.map((r, i) => [String(i + 1), say(r.en || r.name), r.unit === "mm" ? len(r.qty) : String(r.qty), r.unit === "mm" ? drawingUnit() : "pc"]), { size: 2.2, rowH, title: "HARNESS BILL OF MATERIALS" });
  /* the board : the layout at the largest scale that fits left of the column, above the notes — room kept for the connector faces */
  const area = { x: frame.x + 30, y: frame.y + 36, w: colX - frame.x - 60, h: notesY - frame.y - 72 }, [x0, y0, x1, y1] = L.box, W = Math.max(x1 - x0, 1), H = Math.max(y1 - y0, 1);
  let scale = SCALES[SCALES.length - 1]; for (const sc of SCALES) if (W * sc[0] <= area.w && H * sc[0] <= area.h) { scale = sc; break; }
  const k = scale[0], ox = area.x + (area.w - W * k) / 2 - x0 * k, oy = area.y + (area.h - H * k) / 2 - y0 * k, P = (p) => [ox + p.x * k, oy + p.y * k];
  const covers = def.coverings.filter((c) => !c.off);
  for (const s of L.segs) {
    const a = P(L.nodes.get(s.a)), b = P(L.nodes.get(s.b)), d = Math.max(1.2, s.D * k), n = [-(b[1] - a[1]), b[0] - a[0]], m = Math.hypot(n[0], n[1]) || 1, u = [n[0] / m * d / 2, n[1] / m * d / 2];
    sheet.polyline([[a[0] + u[0], a[1] + u[1]], [b[0] + u[0], b[1] + u[1]], [b[0] - u[0], b[1] - u[1]], [a[0] - u[0], a[1] - u[1]]], { close: true, w: LW.visible, fill: "#e8edf3" });
    const cv = covers.find((c) => c.segs.includes(s.id));
    if (cv) { sheet.polyline([[a[0] + u[0] * 1.6, a[1] + u[1] * 1.6], [b[0] + u[0] * 1.6, b[1] + u[1] * 1.6]], { w: LW.fine, dash: "hidden" }); sheet.text((a[0] + b[0]) / 2 * 0.6 + a[0] * 0.2 + b[0] * 0.2 - u[0] / (d / 2) * (d / 2 + 4), (a[1] + b[1]) / 2 * 0.6 + a[1] * 0.2 + b[1] * 0.2 - u[1] / (d / 2) * (d / 2 + 4) + 1 - 3, `${COVER_WORDS[cv.kind] || "COVER"} (${cv.id})`, { size: 2, align: "center" }); }
    dimLinear(sheet, a, b, { dir: "aligned", offset: 7 + d / 2, text: len(s.length), size: 2.8 });
    const t = [-u[0] / (d / 2) * (d / 2 + 4), -u[1] / (d / 2) * (d / 2 + 4)];      // the name of the segment on the side away from its dimension
    sheet.text((a[0] + b[0]) / 2 + t[0], (a[1] + b[1]) / 2 + t[1] + 1, `${s.id} · OD ${len(s.D)}`, { size: 2, align: "center" });
  }
  /* each node : a breakout dot, or a connector with its label ; the face of each connector, pins numbered, each with its wire and colour */
  const faces = [];
  for (const [id, p] of L.nodes) {
    const q = P(p), e = ends.find((x) => x.id === id);
    if (!e) { sheet.circle(q[0], q[1], 1.4, { w: LW.thin, fill: "#000000" }); const nd = def.nodes.find((x) => x.id === id); sheet.text(q[0], q[1] + 6, `${id}${nd && nd.label ? ` ${say(nd.label)}` : ""}`, { size: 2.2, align: "center" }); continue; }
    sheet.rect(q[0] - 3, q[1] - 4, 6, 8, { w: LW.visible, fill: "#ffffff" });
    sheet.text(q[0], q[1] - 6, `${id} ${say(e.label || "")}`.trim(), { size: 2.6, align: "center", font: "bold" });
    faces.push({ e, q });
  }
  /* the connector faces, along the top of the board area */
  const pinW = 4.2; let fx = frame.x + 8;
  for (const { e } of faces) {
    const w = Math.max(30, e.poles * pinW + 6); if (fx + w > colX - 6) break;
    sheet.rect(fx, frame.y + 6, w, 12, { w: LW.thin });
    sheet.text(fx + w / 2, frame.y + 9.4, `${e.id} ${say(e.label || "")} · WIRE SIDE`.replace(/\s+/g, " "), { size: 1.7, align: "center" });
    for (let i = 1; i <= e.poles; i++) { const cx = fx + 3 + (i - 0.5) * pinW, w0 = wires.find((r) => r.from === `${e.id}.${i}` || r.to === `${e.id}.${i}`), c = w0 ? colorOf(w0.color).main : null;
      sheet.circle(cx, frame.y + 13.5, 1.5, { w: LW.thin, fill: c ? c.hex : "#ffffff" }); sheet.text(cx, frame.y + 17.2, String(i), { size: 1.6, align: "center" });
      if (w0) sheet.text(cx, frame.y + 20.4, w0.id, { size: 1.5, align: "center" }); }
    fx += w + 4;
  }
  drawNotes(sheet, frame.x + 4, notesY, notesW, notes, { title: "NOTES", size: 2.2 });
  sheet.text(area.x + area.w / 2, notesY - 4, `FORMBOARD — SCALE ${scale[1]} (dimensions are the true lengths)`, { size: 2.8, align: "center", font: "bold" });
  const U = o.uos || uosOf(null);
  drawTitleBlock(sheet, frame, { title: `${say(spec.name) || spec.id}${o.variant ? ` — VARIANT ${say(o.variant)}` : ""}`, partNumber: spec.id, revision: spec.revision || "A", material: "Wire harness", finish: "—", mass: "—",
    scale: scale[1], sheet: "1/1", size: "B (11 × 17)", drawnBy: o.drawnBy || "", checkedBy: o.checkedBy || "", approvedBy: o.approvedBy || "", date: o.date || "", company: o.organisation || "DynamiteOrbit.ai", project: say((project && project.name) || ""),
    projection: (o.projection || "third") === "third" ? "third" : "first", units: drawingUnit(), status: o.status || "Preliminary", uos: { lines: uosLines(U, drawingUnit() === "in"), example: !U.sure, std: UOS_STD } });
  return { scale: scale[1], scaleK: k, kind: "formboard", details: [], detailsLeft: 0, notes, dims: [], datums: [], gdt: [], holes: [], wires: wires.length, ends: ends.length, bom: bomShown.length, uos: U, autoNotes: [] };
}
