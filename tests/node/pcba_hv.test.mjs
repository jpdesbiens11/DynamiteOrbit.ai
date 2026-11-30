// The high-voltage nets of a board (JP, 29 novembre 2026, par menu : « Corriger avant de commander ») : B2 outside the courtyards of their pins,
// B1 inside the board, the router leading them on the inner layers — pcba/hv.js, hv_drc.js, route_grid.js.
import test from "node:test";
import assert from "node:assert/strict";
import { hvVolts, hvCoated, hvOf, outsideYards, HV_V } from "../../web/js/pcba/hv.js";
import { resolveBoard } from "../../web/js/pcba/model.js";
import { autoroute } from "../../web/js/pcba/route.js";
import { checkBoard } from "../../web/js/pcba/drc.js";
import { orderReady } from "../../web/js/pcba/order_jlc.js";
import { trackShapes } from "../../web/js/pcba/geom2d.js";
import { LIB, smallBoard } from "./pcba_fixture.mjs";

const len = (s) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);

test("a net is of the high-voltage class above 30 V, or named in rules.hv ; the outer layers are judged bare unless coated and not « bare »", () => {
  assert.equal(HV_V, 30);
  assert.equal(hvVolts({}, { name: "A", voltage: 24 }), 0); assert.equal(hvVolts({}, { name: "A", voltage: 34 }), 34); assert.equal(hvVolts({}, { name: "A", voltage: -48 }), 48);
  assert.equal(hvVolts({ rules: { hv: ["A"] } }, { name: "A" }), 50, "named, without a voltage : the example of the isolation rules");
  assert.equal(hvVolts({ rules: { hv: ["A"], isolation: { V: 40 } } }, { name: "A", voltage: 12 }), 12);
  const coat = { board: { coating: { type: "AR" } } };
  assert.equal(hvCoated({}), false); assert.equal(hvCoated(coat), true); assert.equal(hvCoated({ ...coat, rules: { isolation: { bare: true } } }), false);
});

test("the spacing : B2 outside, B1 inside ; the voltage between two nets that both declare one is their difference", () => {
  const nets = [{ name: "HV", voltage: 34, pads: [] }, { name: "HV2", voltage: 33.9, pads: [] }, { name: "GND", pads: [] }];
  const H = hvOf({}, nets, [], []);
  assert.equal(H.gap("HV", "GND", false), 0.6); assert.equal(H.gap("HV", "GND", true), 0.1);
  assert.equal(H.gap("HV", "HV2", false), 0.1, "0,1 V apart : the smallest row"); assert.equal(H.gap("GND", null), 0);
  assert.equal(hvOf({ board: { coating: { type: "AR" } } }, nets, [], []).gap("HV", "GND", false), 0.13, "A5 once coated");
});

test("outside the courtyards : a track is cut, a pad or a via is in or out by its centre", () => {
  const yard = [[0, 0, 10, 10]];
  const pieces = outsideYards({ a: [-5, 5], b: [15, 5], r: 0.1 }, yard);
  assert.equal(pieces.length, 2); assert.equal(len(pieces[0]) + len(pieces[1]), 10);
  assert.deepEqual(outsideYards({ a: [2, 2], b: [8, 2], r: 0.1 }, yard), []);
  assert.deepEqual(outsideYards({ rect: [1, 1, 2, 2] }, yard), []); assert.equal(outsideYards({ rect: [11, 1, 12, 2] }, yard).length, 1);
  assert.equal(outsideYards({ a: [20, 5], b: [20, 5], r: 0.3 }, yard).length, 1);
});

/** The 12 V of the small board raised to 48 V, on four layers without planes. */
const hvBoard = () => { const b = smallBoard(); b.board.layers = 4; b.planes = []; b.nets.find((n) => n.name === "+12V").voltage = 48; return b; };

test("the check : a high-voltage track at 0,3 mm of another net is an error on an outer layer out of the pins, nothing on an inner one", () => {
  const b = hvBoard();
  b.tracks.push({ net: "+12V", layer: "top", w: 0.3, pts: [[8, 26], [30, 26]] }, { net: "GND", layer: "top", w: 0.3, pts: [[8, 26.6], [30, 26.6]] });
  let r = checkBoard(b, LIB), e = r.findings.filter((f) => f.rule === "PCBA-14" && f.severity === "error");
  assert.equal(e.length, 1); assert.equal(e[0].limit, 0.6); assert.match(e[0].message, /hors de la courtyard/); assert.match(e[0].message, /B2/);
  assert.ok(orderReady(b, LIB).items.some((x) => x.level === "error" && /PCBA-14/.test(x.text)), "the order waits");
  b.tracks.forEach((t) => { t.layer = "in1"; }); r = checkBoard(b, LIB);
  assert.ok(!r.findings.some((f) => f.rule === "PCBA-14" && f.severity === "error"), "0,3 mm hold B1 (0,1 mm) inside the board");
});

test("the router leads a high-voltage net inside and keeps on the outer layers only the stubs from its pins ; the check finds nothing", () => {
  const b = hvBoard(); autoroute(b, LIB);
  const R = resolveBoard(b, LIB), yards = R.hv.yards("+12V");
  let inner = 0, outerOut = 0;
  for (const t of R.tracks.filter((x) => x.net === "+12V")) for (const s of trackShapes(t)) { if (t.layer.startsWith("in")) inner += len(s); else outerOut += outsideYards(s, yards).reduce((a, p) => a + len(p), 0); }
  assert.ok(inner > outerOut, `inner ${inner.toFixed(1)} mm, outer out of the courtyards ${outerOut.toFixed(1)} mm`);
  const r = checkBoard(b, LIB);
  assert.ok(!r.findings.some((f) => f.rule === "PCBA-14" && f.severity === "error"), r.findings.filter((f) => f.rule === "PCBA-14").map((f) => f.message).join(" / "));
  assert.ok(!orderReady(b, LIB).items.some((x) => x.level === "error" && /PCBA-14/.test(x.text || "")), "ordering reads the same check");
});
