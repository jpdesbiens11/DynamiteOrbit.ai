/* DynamiteOrbit.ai — the drawing of a wire harness : its formboard (the harness laid flat on the board it is built on, each branch at its
   true length, dimensioned), the face of each connector with its pins numbered and the wire on each, the label of each end, the wire list
   and the bill of materials on the sheet — the drawing the harness makers build from. The usage it follows : the formboard drawings of the
   harness trade and of the electrical modules of the modelers (a flattened harness, branch lengths between nodes, connector tables).
   Everything written on it is in English (the drawings rule), lengths in the units of the drawing. */

import { LW, dimLinear, drawBorder, drawTitleBlock, drawNotes, drawTable, TITLE_BLOCK_H } from "./drafting.js";
import { Room, inked, traced, dry, textQuad, firstWhite, placeLabel } from "./sheet_room.js";
import { len, drawingUnit, inDrawingUnits, inDrawingWords, say } from "./dim_model.js";
import { uosOf, uosLines, UOS_STD } from "./uos.js";
import { formboardLayout, bomRows, ferruleEnds } from "../core/harness_doc.js";
import { tidyHarness, routeFacts } from "../core/harness.js";
import { colorOf } from "../core/harness_data.js";

const SCALES = [[1, "1:1"], [0.5, "1:2"], [0.4, "1:2.5"], [0.25, "1:4"], [0.2, "1:5"], [0.1, "1:10"], [0.05, "1:20"]];
const RIGHT_W = 170;
const LEADER_INK = 4;      // a leader, the centre line of a bundle : four lines against the next leaders — a leader seldom crosses either
const COVER_WORDS = { sleeve: "BRAIDED SLEEVE", conduit: "CONDUIT", tape: "TAPE", heatshrink: "HEAT-SHRINK" };
/** The sheet of a harness. data : { spec, project, opts } → { scale, layout, ends, wires } */
export function composeFormboard(sheet, data) { const o = data.opts || {}; return inDrawingUnits(o.units, () => inDrawingWords(o.say, () => composeSheet(sheet, data))); }
function composeSheet(sheet0, data) {
  const { spec, project } = data, o = data.opts || {}, def = tidyHarness(spec.harness), L = formboardLayout(def), F = routeFacts(def), frame = drawBorder(sheet0, { confidential: o.confidential });
  const room = new Room(2 * frame.x + frame.w, 2 * frame.y + frame.h, { text: 6 }), sheet = inked(sheet0, room);      // everything drawn is inked — a text heavier than a line : the dimensions and the labels go where the sheet is white (draw/sheet_room.js)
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
  const B = bomRows(def, (project && project.parts) || [], { project }), bomTop = frame.y + 2 + wt.h + 4, rows = Math.max(1, Math.floor((frame.y + frame.h - TITLE_BLOCK_H - 4 - bomTop) / rowH) - 2), bomShown = B.slice(0, rows);
  drawTable(sheet, colX, bomTop, [{ title: "Item", width: 10, align: "center" }, { title: "Description", width: 112 }, { title: "Qty", width: 26, align: "right" }, { title: "Unit", width: 14, align: "center" }],
    bomShown.map((r, i) => [String(i + 1), say(r.en || r.name), r.unit === "mm" ? len(r.qty) : String(r.qty), r.unit === "mm" ? drawingUnit() : "pc"]), { size: 2.2, rowH, title: "HARNESS BILL OF MATERIALS" });
  /* the board : the layout at the largest scale that fits left of the column, above the notes — room kept for the connector faces */
  const area = { x: frame.x + 30, y: frame.y + 36, w: colX - frame.x - 60, h: notesY - frame.y - 72 }, [x0, y0, x1, y1] = L.box, W = Math.max(x1 - x0, 1), H = Math.max(y1 - y0, 1);
  let scale = SCALES[SCALES.length - 1]; for (const sc of SCALES) if (W * sc[0] <= area.w && H * sc[0] <= area.h) { scale = sc; break; }
  const k = scale[0], ox = area.x + (area.w - W * k) / 2 - x0 * k, oy = area.y + (area.h - H * k) / 2 - y0 * k, P = (p) => [ox + p.x * k, oy + p.y * k];
  /* where the labels may go : left of the column, between the connector faces and the notes */
  const zone = { x: frame.x + 3, y: frame.y + 24, w: colX - frame.x - 9, h: notesY - frame.y - 26 }, fer = ferruleEnds(def, project);
  facesRow(sheet, ends, L, wires, fer, frame, colX);
  drawNotes(sheet, frame.x + 4, notesY, notesW, notes, { title: "NOTES", size: 2.2 });
  sheet.text(area.x + area.w / 2, notesY - 4, `FORMBOARD — SCALE ${scale[1]} (dimensions are the true lengths)`, { size: 2.8, align: "center", font: "bold" });
  /* the bundles, their centre lines inked : nothing is written inside a bundle */
  const covers = def.coverings.filter((c) => !c.off), segs = L.segs.map((s) => {
    const a = P(L.nodes.get(s.a)), b = P(L.nodes.get(s.b)), d = Math.max(1.2, s.D * k), m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / m, (b[0] - a[0]) / m], u = [n[0] * d / 2, n[1] * d / 2];
    sheet.polyline([[a[0] + u[0], a[1] + u[1]], [b[0] + u[0], b[1] + u[1]], [b[0] - u[0], b[1] - u[1]], [a[0] - u[0], a[1] - u[1]]], { close: true, w: LW.visible, fill: "#e8edf3" }); room.seg(a[0], a[1], b[0], b[1]);
    const cv = covers.find((c) => c.segs.includes(s.id));
    if (cv) sheet.polyline([[a[0] + u[0] * 1.6, a[1] + u[1] * 1.6], [b[0] + u[0] * 1.6, b[1] + u[1] * 1.6]], { w: LW.fine, dash: "hidden" });
    const reach = (id) => (ends.some((e) => e.id === id) ? 5.5 : 1.6);      // a connector box of 6 × 8 (or a fan of ferrules), a breakout dot
    return { ...s, a, b, d, n, cv, pa: L.nodes.get(s.a), pb: L.nodes.get(s.b), ra: reach(s.a), rb: reach(s.b) };
  });
  /* the nodes : their room taken now, drawn after the dimensions (a connector covers the start of the extension lines that leave its centre) ; an end on ferrules fans out its wires */
  const nodes = [], asks = [];
  for (const [id, p] of L.nodes) {
    const q = P(p), e = ends.find((x) => x.id === id), away = awayFrom(q, segs.filter((s) => s.pa === p || s.pb === p));
    if (e && fer.has(id)) { asks.push(...ferruleFan(sheet, L, id, q, P, e, wires)); continue; }
    if (e) { room.rect(q[0] - 3, q[1] - 4, 6, 8); nodes.push({ q, e }); asks.push({ str: `${id} ${say(e.label || "")}`.trim(), size: 2.6, font: "bold", to: q, box: [q[0] - 3, q[1] - 4, q[0] + 3, q[1] + 4], away, kind: "connector", id }); continue; }
    room.rect(q[0] - 1.4, q[1] - 1.4, 2.8, 2.8); nodes.push({ q });
    const nd = def.nodes.find((x) => x.id === id); asks.push({ str: `${id}${nd && nd.label ? ` ${say(nd.label)}` : ""}`, size: 2.2, to: q, box: [q[0] - 1.4, q[1] - 1.4, q[0] + 1.4, q[1] + 1.4], away, kind: "breakout", id, dot: true });
  }
  /* the name of each segment, then its covering, beside it */
  for (const s of segs) {
    const mid = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
    asks.push({ str: `${s.id} · OD ${len(s.D)}`, size: 2, to: mid, tos: alongSeg(s, [0.5, 0.35, 0.65, 0.2, 0.8]), spots: (w, h) => besideSeg(s, w, h), kind: "segment", id: s.id });
    if (s.cv) asks.push({ str: `${COVER_WORDS[s.cv.kind] || "COVER"} (${s.cv.id})`, size: 2, to: alongSeg(s, [0.35])[0], tos: alongSeg(s, [0.35, 0.2, 0.6]), spots: (w, h) => besideSeg(s, w, h, 0.35), kind: "covering", id: s.cv.id });
  }
  /* first the name of each connector and breakout that fits right beside it ; then the dimensions, the shortest segment first (it has the
     least room), around them ; then the other labels, beside what they name or on white room with a leader — and the nodes drawn over the
     start of the extension lines */
  const put = new Map(), later = [];
  const probe = room.clone(), first = inked(sheet, probe);      // the extension lines of the nearest dimensions kept white for them : a ray each way from each end of a segment
  for (const s of segs) for (const q of [s.a, s.b]) for (const sd of [1, -1]) probe.seg(q[0] + s.n[0] * sd * (s.d / 2 + 1), q[1] + s.n[1] * sd * (s.d / 2 + 1), q[0] + s.n[0] * sd * (s.d / 2 + 20), q[1] + s.n[1] * sd * (s.d / 2 + 20));
  for (const a of asks) { const r = a.box ? putLabel(first, probe, zone, a, true) : null; if (r) put.set(a, r); else later.push(a); }
  placeDims(sheet0, sheet, room, zone, segs);
  for (const s of segs) room.seg(s.a[0], s.a[1], s.b[0], s.b[1], LEADER_INK);      // the leaders still to come go around the bundles
  for (const { q, e } of nodes) { if (e) sheet.rect(q[0] - 3, q[1] - 4, 6, 8, { w: LW.visible, fill: "#ffffff" }); else sheet.circle(q[0], q[1], 1.4, { w: LW.thin, fill: "#000000" }); }
  for (const a of later) put.set(a, putLabel(sheet, room, zone, a));
  const labels = asks.map((a) => ({ kind: a.kind, id: a.id, text: a.str, ...put.get(a) }));
  const U = o.uos || uosOf(null);
  drawTitleBlock(sheet, frame, { title: `${say(spec.name) || spec.id}${o.variant ? ` — VARIANT ${say(o.variant)}` : ""}`, partNumber: spec.id, revision: spec.revision || "A", material: "Wire harness", finish: "—", mass: "—",
    scale: scale[1], sheet: "1/1", size: "B (11 × 17)", drawnBy: o.drawnBy || "", checkedBy: o.checkedBy || "", approvedBy: o.approvedBy || "", date: o.date || "", company: o.organisation || "DynamiteOrbit.ai", project: say((project && project.name) || ""),
    projection: (o.projection || "third") === "third" ? "third" : "first", units: drawingUnit(), status: o.status || "Preliminary", uos: { lines: uosLines(U, drawingUnit() === "in"), example: !U.sure, std: UOS_STD } });
  return { scale: scale[1], scaleK: k, kind: "formboard", details: [], detailsLeft: 0, notes, dims: [], datums: [], gdt: [], holes: [], wires: wires.length, ends: ends.length, bom: bomShown.length, uos: U, autoNotes: [],
    board: zone, labels, crowded: labels.filter((l) => l.crowded).length };
}

/* the face of each connector, wire side, pins numbered with the wire on each, along the top of the board area ; an end on ferrules : its card.
   When they do not all fit, every face is narrowed alike (down to 0.6 of its width) ; what still does not fit is said, the wire list gives it. */
function facesRow(sheet, ends, L, wires, fer, frame, colX) {
  const list = [...L.nodes.keys()].map((id) => ends.find((x) => x.id === id)).filter(Boolean), want = (e) => Math.max(fer.has(e.id) ? 48 : 30, e.poles * 4.2 + 6);
  const end = colX - 6, f = Math.max(0.6, Math.min(1, (end - frame.x - 8) / list.reduce((t, e) => t + want(e) + 4, 0)));
  let fx = frame.x + 8, shown = 0;
  for (const e of list) {
    const w = want(e) * f; if (fx + w > end) break;
    shown++;
    if (fer.has(e.id)) { ferruleCard(sheet, fx, frame.y + 6, w, e, wires); fx += w + 4 * f; continue; }
    const pinW = 4.2 * f, title = `${e.id} ${say(e.label || "")} · WIRE SIDE`.replace(/\s+/g, " ");
    sheet.rect(fx, frame.y + 6, w, 12, { w: LW.thin });
    sheet.text(fx + w / 2, frame.y + 9.4, title, { size: Math.min(1.7, 1.7 * (w - 2) / Math.max(sheet.textWidth(title, { size: 1.7 }), 1)), align: "center" });
    for (let i = 1; i <= e.poles; i++) { const cx = fx + 3 + (i - 0.5) * pinW, w0 = wires.find((r) => r.from === `${e.id}.${i}` || r.to === `${e.id}.${i}`), c = w0 ? colorOf(w0.color).main : null;
      sheet.circle(cx, frame.y + 13.5, Math.min(1.5, pinW * 0.36), { w: LW.thin, fill: c ? c.hex : "#ffffff" }); sheet.text(cx, frame.y + 17.2, String(i), { size: 1.6, align: "center" });
      if (w0) sheet.text(cx, frame.y + 20.4, w0.id, { size: 1.5 * Math.min(1, f / 0.9), align: "center" }); }
    fx += w + 4 * f;
  }
  if (shown < list.length) sheet.text(end, frame.y + 22.4, `+${list.length - shown} connector faces not shown: see the wire list`, { size: 1.6, align: "right" });
}
/* the way out of a node, away from its segments : where its label would rather stand */
function awayFrom(q, segs) {
  let x = 0, y = 0; for (const s of segs) { const o = s.a[0] === q[0] && s.a[1] === q[1] ? s.b : s.a, m = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1; x -= (o[0] - q[0]) / m; y -= (o[1] - q[1]) / m; }
  const m = Math.hypot(x, y); return m > 0.2 ? [x / m, y / m] : [0, 1];
}
/* the spots right beside a box (a connector, a dot, a ferrule) for a label of w × h : the nearest first, on the side away from what leaves it */
function aroundBox(b, away, w, h) {
  const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, out = [];
  for (const g of [1.2, 2.6, 4.2]) for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]]) {
    const x = dx > 0 ? b[2] + g : dx < 0 ? b[0] - g - w : cx - w / 2, y = dy > 0 ? b[3] + g : dy < 0 ? b[1] - g - h : cy - h / 2;
    out.push({ x, y, s: 2 * g - 3 * (dx * away[0] + dy * away[1]) / Math.hypot(dx, dy) });
  }
  return out.sort((p, q) => p.s - q.s);
}
/* points on the centre line of a segment, at the fractions t of its length — none under the box of a connector or the dot of a breakout (s.ra,
   s.rb : how far each one reaches along the segment) ; the first one when every one is */
const alongSeg = (s, ts) => { const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), pts = ts.filter((t) => t * L > (s.ra || 0) + 1 && (1 - t) * L > (s.rb || 0) + 1).map((t) => [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]);
  return pts.length ? pts : [[s.a[0] + (s.b[0] - s.a[0]) * ts[0], s.a[1] + (s.b[1] - s.a[1]) * ts[0]]]; };
/* the spots beside a segment for a label of w × h : on the side away from its dimension first, at the middle first (t : where along it) */
function besideSeg(s, w, h, t0 = 0.5) {
  const ext = Math.abs(s.n[0]) * w / 2 + Math.abs(s.n[1]) * h / 2, out = [];
  for (const g of [1, 2.4, 4]) for (const sd of [-(s.side || 1), s.side || 1]) for (const t of [t0, t0 - 0.2, t0 + 0.2, t0 - 0.35, t0 + 0.35].filter((x) => x > 0.08 && x < 0.92)) {
    const r = s.d / 2 + g + ext, c = [s.a[0] + (s.b[0] - s.a[0]) * t + s.n[0] * sd * r, s.a[1] + (s.b[1] - s.a[1]) * t + s.n[1] * sd * r];
    out.push({ x: c[0] - w / 2, y: c[1] - h / 2, s: g + (sd === (s.side || 1) ? 3 : 0) + Math.abs(t - t0) * 6 });
  }
  return out.sort((p, q) => p.s - q.s);
}
/* a label : right beside what it names where the sheet is white, else on white room with a leader to it — a line from a dot on what it names
   to a short horizontal stub (draw/sheet_room.js placeLabel, as the frames of the part drawings). nearOnly : beside it, or nothing (null).
   → { box, leader, crowded } */
function putLabel(sheet, room, zone, a, nearOnly = false) {
  const font = a.font || "sans", w = sheet.textWidth(a.str, { size: a.size, font }), h = a.size;
  const near = firstWhite(room, a.spots ? a.spots(w, h) : aroundBox(a.box, a.away || [0, 1], w, h), w, h, zone);
  if (!near && nearOnly) return null;
  let at = near, lead = null;
  if (!at) {      // a leader : from the point of what it names that gives the best place (a segment offers several)
    for (const to of a.tos || [a.to]) { const p = placeLabel(room, { to, w, h, area: zone, dir: a.away || [1, -1], cross: 20 }); if (p && (!lead || p.score < lead.score)) lead = { ...p, to }; }
    if (!lead) return { box: null, leader: false, crowded: true }; at = lead; a = { ...a, to: lead.to }; }
  if (lead) { const end = lead.x >= lead.stub[0] ? lead.x : lead.x + w;
    sheet.line(a.to[0], a.to[1], lead.stub[0], lead.stub[1], { w: LW.fine }).line(lead.stub[0], lead.stub[1], end, lead.stub[1], { w: LW.fine });
    room.seg(a.to[0], a.to[1], lead.stub[0], lead.stub[1], LEADER_INK); room.seg(lead.stub[0], lead.stub[1], end, lead.stub[1], LEADER_INK);      // the next leaders go around it
    if (!a.dot) sheet.circle(a.to[0], a.to[1], 0.45, { w: 0, fill: "#000000" }); }
  sheet.text(at.x, at.y + 0.75 * h, a.str, { size: a.size, font });
  return { box: { x: at.x, y: at.y, w, h }, leader: !!lead, crowded: !!(lead && lead.crowded) };
}
/* the dimension of a segment : on the side and at the offset where its text, its line and its extension lines cross the least ink — its text
   on white, no line of it across a text, whenever it can be. Weighed on a sheet that draws nothing (traced). → { cost, side, calls } */
function dimChoice(raw, room, zone, s) {
  let best = null;
  for (const side of [1, -1]) for (const off of [4.5, 6.5, 9, 12, 15.5, 20, 25, 31]) {
    const T = traced(raw); dimLinear(T.sheet, s.a, s.b, { dir: "aligned", offset: side * (s.d / 2 + off), text: len(s.length), size: 2.8 });
    let cost = 0.3 * off, lines = 0;
    for (const [kind, g] of T.calls) {
      if (kind === "text") { const q = textQuad(...g); if (q) cost += 100 * room.inkQuad(q, 0.6) + (q.pts.every(([x, y]) => x >= zone.x && y >= zone.y && x <= zone.x + zone.w && y <= zone.y + zone.h) ? 0 : 1000); }
      else if (kind === "line") { const [xa, ya, xb, yb] = g, Lg = Math.hypot(xb - xa, yb - ya) || 1, t = ++lines <= 2 ? Math.min(1, 5.5 / Lg) : 0;      // an extension line : the lines at its node (its bundle, its connector) do not count — a text there does
        cost += (lines <= 2 ? 3 : 4) * room.along([xa + (xb - xa) * t, ya + (yb - ya) * t], [xb, yb], 0) + 400 * room.along([xa, ya], [xb, yb], 0, null, room.textInk) / room.textInk; }
    }
    if (!best || cost < best.cost) best = { cost, side, calls: T.calls };
  }
  return best;
}
/* every dimension, the shortest segment first (it has the least room) ; then each weighed again against all the others, until none moves
   (three rounds at most) ; then drawn. Each segment keeps the side its dimension went to (s.side : 1 along its normal, −1). */
function placeDims(raw, sheet, room, zone, segs) {
  const base = room.clone(), ink = (R, calls) => { const S = inked(dry(raw), R); for (const [k, g] of calls) S[k](...g); };
  const pick = new Map(), grown = base.clone();
  for (const s of [...segs].sort((x, y) => x.length - y.length)) { const c = dimChoice(raw, grown, zone, s); pick.set(s, c); ink(grown, c.calls); }
  for (let round = 0; round < 3; round++) {
    let moved = false;
    for (const s of segs) { const R = base.clone(); for (const [o, c] of pick) if (o !== s) ink(R, c.calls);
      const c = dimChoice(raw, R, zone, s); if (JSON.stringify(c.calls) !== JSON.stringify(pick.get(s).calls)) { pick.set(s, c); moved = true; } }
    if (!moved) break;
  }
  for (const [s, c] of pick) { for (const [k, g] of c.calls) sheet[k](...g); s.side = c.side; }
}

/* the wires of an end on a screw terminal : no housing face — each wire fans out of the bundle and ends in its ferrule (a sleeve and its collar) */
const FER_W = 1.3, FER_L = 4, FER_C = 1.6;
const ferruleTip = (sheet, x, y, ux, uy, hex) => { const nx = -uy, ny = ux, pt = (a, b) => [x + ux * a + nx * b, y + uy * a + ny * b];
  sheet.polyline([pt(0, -FER_W), pt(FER_C, -FER_W), pt(FER_C, FER_W), pt(0, FER_W)], { close: true, w: LW.thin, fill: hex || "#ffffff" });         // the insulating collar, in the wire's colour
  sheet.polyline([pt(FER_C, -FER_W * 0.55), pt(FER_L, -FER_W * 0.55), pt(FER_L, FER_W * 0.55), pt(FER_C, FER_W * 0.55)], { close: true, w: LW.thin, fill: "#d9dde3" }); };  // the metal sleeve
function ferruleFan(sheet, L, id, q, P, e, wires) {
  const s = L.segs.find((x) => x.a === id || x.b === id), o = s ? P(L.nodes.get(s.a === id ? s.b : s.a)) : [q[0] - 1, q[1]], m = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, ux = (q[0] - o[0]) / m, uy = (q[1] - o[1]) / m, nx = -uy, ny = ux;
  const mine = wires.filter((r) => r.from.startsWith(`${e.id}.`) || r.to.startsWith(`${e.id}.`)), n = Math.max(mine.length, 1), gap = 3.2, asks = [], tips = [];
  mine.forEach((r, i) => { const off = (i - (n - 1) / 2) * gap, ex = q[0] + ux * 7 + nx * off, ey = q[1] + uy * 7 + ny * off, c = colorOf(r.color).main;
    sheet.polyline([q, [q[0] + ux * 3 + nx * off, q[1] + uy * 3 + ny * off], [ex, ey]], { w: LW.visible });
    ferruleTip(sheet, ex, ey, ux, uy, c ? c.hex : null);
    const tip = [ex + ux * FER_L, ey + uy * FER_L], pin = (r.from.startsWith(`${e.id}.`) ? r.from : r.to).split(".").pop(); tips.push([ex, ey], tip);
    asks.push({ str: `${pin}·${r.id}`, size: 1.6, to: tip, box: [Math.min(ex, tip[0]) - FER_W, Math.min(ey, tip[1]) - FER_W, Math.max(ex, tip[0]) + FER_W, Math.max(ey, tip[1]) + FER_W], away: [ux, uy], kind: "ferrule", id: `${e.id}.${pin}` }); });
  const xs = [q[0], ...tips.map((t) => t[0])], ys = [q[1], ...tips.map((t) => t[1])];
  asks.unshift({ str: `${e.id} ${say(e.label || "")} · FERRULES`.replace(/\s+/g, " ").trim(), size: 2.4, font: "bold", to: q, box: [Math.min(...xs) - 1.5, Math.min(...ys) - 1.5, Math.max(...xs) + 1.5, Math.max(...ys) + 1.5], away: [-nx, -ny], kind: "connector", id: e.id });
  return asks;
}
/* the card of an end on a screw terminal, in the row of the connector faces : each terminal position, its wire and its ferrule */
function ferruleCard(sheet, fx, fy, w, e, wires) {
  sheet.rect(fx, fy, w, 12, { w: LW.thin, dash: "hidden" });
  sheet.text(fx + w / 2, fy + 3.4, `${e.id} ${say(e.label || "")} · SCREW TERMINAL · FERRULES`.replace(/\s+/g, " "), { size: 1.7, align: "center" });
  const pinW = (w - 6) / Math.max(e.poles, 1);
  for (let i = 1; i <= e.poles; i++) { const cx = fx + 3 + (i - 0.5) * pinW, w0 = wires.find((r) => r.from === `${e.id}.${i}` || r.to === `${e.id}.${i}`), c = w0 ? colorOf(w0.color).main : null;
    if (w0) ferruleTip(sheet, cx, fy + 6.2, 0, 1, c ? c.hex : null);
    sheet.text(cx, fy + 15.4, String(i), { size: 1.6, align: "center" });
    if (w0) sheet.text(cx, fy + 18.6, w0.id, { size: 1.5, align: "center" }); }
}
