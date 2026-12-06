/* The formboard reads well with short branches (found by the 🔀 MIX session on the Rover, itération 3 « Harnais », 6 décembre 2026 : a harness of
   7 connectors and 9 segments at 1:2, segments of 20 to 104 mm — the name of a connector on the main bundle, a dimension on a housing, « OD » on
   another label) : every label of a connector, of a breakout, of a segment, of a covering, every dimension goes where the sheet is white
   (draw/sheet_room.js), with a leader when it must. Held on the sheet as drawn : no text box on another, none on a line, none inside a bundle
   or a housing. FICTITIOUS : a generic harness with short branches.
   node --test tests/node/formboard_labels.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { SvgSheet } from "../../web/js/draw/svg.js";
import { resolveText } from "../../web/js/draw/sheet.js";
import { composeFormboard } from "../../web/js/draw/formboard.js";
import { harnessPart, routeFacts, exampleHarness, blankHarness } from "../../web/js/core/harness.js";

/* 7 ends, 3 breakouts, 9 segments of 20 to 104 mm between their points (a little more along the bundle : each end leaves its housing straight) */
function shortBranches() {
  const P = (x, y) => [x, y, 20], pts = { P1: P(0, 0), N1: P(104, 0), P2: P(104, 20), N2: P(134, 0), P6: P(104, -24), P3: P(134, 25), N3: P(194, 0), P4: P(194, 22), P5: P(234, 0), P7: P(194, -35) };
  const ends = ["P1", "P2", "P3", "P4", "P5", "P6", "P7"].map((id, k) => ({ id, label: `J${k + 1} ${["CTRL", "SNS-A", "SNS-B", "LED", "MOTOR", "FAN", "SW"][k]}`, poles: [8, 3, 3, 2, 2, 2, 2][k], at: pts[id], dir: [1, 0, 0] }));
  const nodes = ["N1", "N2", "N3"].map((id, k) => ({ id, label: `BO${k + 1}`, at: pts[id] }));
  const segments = [["S1", "P1", "N1"], ["S2", "N1", "P2"], ["S3", "N1", "N2"], ["S4", "N2", "P3"], ["S5", "N2", "N3"], ["S6", "N3", "P4"], ["S7", "N3", "P5"], ["S8", "N1", "P6"], ["S9", "N3", "P7"]].map(([id, from, to]) => ({ id, from, to, via: [] }));
  const W = (id, from, to, awg, color, net) => ({ id, from, to, awg, color, net });
  const wires = [W("W1", "P1.1", "P2.1", 24, "RD", "+5V"), W("W2", "P1.2", "P2.2", 24, "BK", "GND"), W("W3", "P1.3", "P2.3", 24, "WH", "SNS_A"), W("W4", "P1.4", "P3.1", 24, "BU", "SNS_B"),
    W("W5", "P1.5", "P4.1", 24, "GN", "LED"), W("W6", "P1.6", "P5.1", 20, "RD/WH", "MOT+"), W("W7", "P1.7", "P5.2", 20, "BK/WH", "MOT-"), W("W8", "P1.8", "P6.1", 22, "YE", "FAN"),
    W("W9", "P3.2", "P7.1", 24, "VT", "SW"), W("W10", "P3.3", "P7.2", 24, "GY", "GND")];
  return { service: 30, ends, nodes, segments, wires, coverings: [{ id: "C1", kind: "sleeve", segs: ["S1"] }, { id: "C2", kind: "heatshrink", segs: ["S5"] }] };
}

/* the sheet as drawn : every text as its box (turned with it), every line as segments, every filled shape as a polygon */
function drawn(spec, project) {
  const sheet = new SvgSheet({ width: 431.8, height: 279.4, title: "x" }), texts = [], lines = [], fills = [];
  const seg = (a, b) => lines.push([a, b]), poly = (P, close) => { for (let i = 1; i < P.length; i++) seg(P[i - 1], P[i]); if (close && P.length > 2) seg(P[P.length - 1], P[0]); };
  const rec = new Proxy(sheet, { get(t, k) {
    const v = t[k]; if (typeof v !== "function") return v;
    return (...a) => {
      if (k === "text") { const r = resolveText(a[2], a[3]); if (r.str) texts.push({ str: r.str, x: a[0], y: a[1], r }); }
      else if (k === "line") seg([a[0], a[1]], [a[2], a[3]]);
      else if (k === "polyline") { const st = a[1] || {}; poly(a[0], st.close || st.fill); if (st.fill && st.fill !== "none" && a[0].length > 2 && (st.w ?? 1) > 0) fills.push(a[0]); }
      else if (k === "rect") { const [x, y, w, h, st] = a, P = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; poly(P, true); if (st && st.fill && st.fill !== "none") fills.push(P); }
      else if (k === "circle") { const [x, y, r] = a, P = [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]; poly(P, true); }
      const out = v.apply(t, a); return out === t ? rec : out;
    };
  } });
  const info = composeFormboard(rec, { spec, project, opts: {} });
  return { info, texts, lines, fills, svg: sheet.toString(0) };
}
/* a text box, shrunk by e on every side (what only touches does not count) */
function quad(t, e) {
  const { r } = t, a = r.angle * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), x0 = t.x + r.dx + e, x1 = t.x + r.dx + r.width - e, y0 = t.y + r.dy - 0.75 * r.size + e, y1 = t.y + r.dy + 0.25 * r.size - e;
  const P = (px, py) => [t.x + (px - t.x) * cs - (py - t.y) * sn, t.y + (px - t.x) * sn + (py - t.y) * cs];
  return [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
}
/* convex shapes (a segment is one of two points) that meet : no separating axis */
const axes = (P) => P.map((p, i) => { const q = P[(i + 1) % P.length]; return [-(q[1] - p[1]), q[0] - p[0]]; });
const span = (P, u) => { let lo = Infinity, hi = -Infinity; for (const p of P) { const v = p[0] * u[0] + p[1] * u[1]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; };
const meet = (A, B) => [...axes(A), ...axes(B)].every((ax) => { const m = Math.hypot(ax[0], ax[1]); if (m < 1e-12) return true; const u = [ax[0] / m, ax[1] / m], [a0, a1] = span(A, u), [b0, b1] = span(B, u); return a1 > b0 && b1 > a0; });
const inside = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const inZone = (P, z) => P.every(([x, y]) => x >= z.x - 1e-6 && y >= z.y - 1e-6 && x <= z.x + z.w + 1e-6 && y <= z.y + z.h + 1e-6);

/* what a drawing says that is wrong : a text on a text, on a line, inside a bundle or a housing — within the board, where the labels go */
function clashes(D) {
  const z = D.info.board, T = D.texts.filter((t) => inZone(quad(t, 0), z)), L = D.lines.filter((l) => inZone(l, z)), out = [];
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) if (meet(quad(T[i], 0.1), quad(T[j], 0.1))) out.push(`« ${T[i].str} » on « ${T[j].str} »`);
  for (const t of T) { const q = quad(t, 0.2), c = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
    const l = L.find((s) => meet(q, s)); if (l) out.push(`« ${t.str} » on a line (${l.map((p) => p.map((v) => v.toFixed(1)).join(", ")).join(" → ")})`);
    if (D.fills.some((P) => inZone(P, z) && inside(c, P))) out.push(`« ${t.str} » inside a bundle or a housing`); }
  return out;
}

test("a harness of 7 connectors and 9 segments of 20 to 104 mm, at 1:2 : no text box on another, none on a line", () => {
  const d = shortBranches(), F = routeFacts(d), lengths = [...F.segs.values()].map((s) => s.length);
  assert.equal(d.ends.length, 7); assert.equal(F.segs.size, 9); assert.ok(Math.min(...lengths) >= 20 && Math.max(...lengths) <= 110, `lengths ${lengths}`);
  const D = drawn(harnessPart(d, { id: "HRN-T", name: "Short branches" }), { name: "P", parts: [] });
  assert.equal(D.info.scale, "1:2");
  assert.deepEqual(clashes(D), []);
  const L = D.info.labels, kinds = (k) => L.filter((l) => l.kind === k).map((l) => l.id).sort();
  assert.deepEqual(kinds("connector"), ["P1", "P2", "P3", "P4", "P5", "P6", "P7"]); assert.deepEqual(kinds("breakout"), ["N1", "N2", "N3"]);
  assert.deepEqual(kinds("segment"), ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9"]); assert.deepEqual(kinds("covering"), ["C1", "C2"]);
  assert.ok(L.every((l) => l.box && !l.crowded), "every label on white room");
  for (const s of d.segments) assert.ok(D.svg.includes(`>${s.id} · OD `), `the label of ${s.id} is on the sheet`);
  for (const v of lengths) assert.ok(D.svg.includes(`>${v}<`), `the dimension ${v} is on the sheet`);
  for (const e of d.ends) assert.ok(D.svg.includes(`>${e.id} ${e.label} · WIRE SIDE<`), `the face of ${e.id} is in the row of the faces (seven : narrowed to fit)`);
});

test("the example of the harness and an end on ferrules : the same, and each label right beside what it names when there is room", async () => {
  const ex = drawn(harnessPart(exampleHarness(), { id: "HRN-001", name: "Example harness" }), { name: "P", parts: [] });
  assert.deepEqual(clashes(ex), []);
  assert.ok(ex.info.labels.filter((l) => l.kind === "connector").every((l) => !l.leader), "three branches : every connector named beside its housing");
  const { roverBoard } = await import("../../web/js/demo/demo_rover_board.js"), board = roverBoard(), project = { name: "P", boards: [board], parts: [], assemblies: [] }, d = blankHarness();
  d.ends[0] = { ...d.ends[0], label: "J1", board: board.id, ref: "J1", poles: 2 }; for (const w of d.wires) w.awg = 20;
  const fer = drawn(harnessPart(d, { id: "HRN-F", name: "F" }), project);
  assert.deepEqual(clashes(fer), []);
  assert.deepEqual(fer.info.labels.filter((l) => l.kind === "ferrule").map((l) => l.text).sort(), d.wires.map((w, i) => `${i + 1}·${w.id}`).sort(), "each ferrule with its terminal and its wire");
});
