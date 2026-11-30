/* PCBA: galvanic domains and the barriers between them — read from the isolators, kept apart by the rules, the placement, the router and the planes. */
import test from "node:test";
import assert from "node:assert/strict";
import { emptyBoard, resolveBoard, defaultPlanes } from "../../web/js/pcba/model.js";
import { checkBoard } from "../../web/js/pcba/drc.js";
import { isoGap, BARRIERS, barrierOf, ISO_DEFAULT_V } from "../../web/js/pcba/domains.js";
import { makeGrid, netMaps } from "../../web/js/pcba/route_grid.js";
import { connectivity } from "../../web/js/pcba/connect.js";
import { placeParts } from "../../web/js/pcba/place.js";
import { layerArt } from "../../web/js/pcba/art.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { LIB } from "./pcba_fixture.mjs";

/* an isolator in a SOIC-8 : pins 1–4 on the left (side 1), 5–8 on the right (side 2) */
const ISO = { ...LIB.SOIC8, id: "ISO8", name: "Isolateur d'essai", pins: ["VDD1", "IN", "NC1", "GND1", "GND2", "NC2", "OUT", "VDD2"].map((name, i) => ({ n: String(i + 1), name, type: "passive" })),
  barrier: { sides: [["VDD1", "IN", "GND1"], ["GND2", "OUT", "VDD2"]], what: "Isolateur d'essai" } };
const L = { ...LIB, ISO8: ISO };
/** 60 × 30 mm, 4 layers : the isolator in the middle, a capacitor and a resistor on each side. */
function isoBoard() {
  const b = emptyBoard("T-ISO", "Carte isolée"); b.board.size = [60, 30]; b.board.layers = 4;
  b.parts = [{ ref: "U1", comp: "ISO8", at: [30, 15] }, { ref: "C1", comp: "C0603", value: "100 nF", at: [20, 15] }, { ref: "R1", comp: "R0603", value: "1 kΩ", at: [20, 10] }, { ref: "C2", comp: "C0603", value: "100 nF", at: [40, 15] }, { ref: "R2", comp: "R0603", value: "1 kΩ", at: [40, 10] },
    { ref: "J1", comp: "HDR2", at: [5, 15], rot: 90 }, { ref: "J2", comp: "HDR2", at: [55, 15], rot: 90 }];
  b.nets = [{ name: "+3V3", class: "power", voltage: 3.3, pins: ["U1.VDD1", "C1.1", "J1.1"] }, { name: "GND", class: "ground", pins: ["U1.GND1", "C1.2", "R1.2", "J1.2"] }, { name: "SIG", class: "signal", pins: ["U1.IN", "R1.1"] },
    { name: "+5V_ISO", class: "power", voltage: 5, pins: ["U1.VDD2", "C2.1", "J2.1"] }, { name: "GND_ISO", class: "ground", pins: ["U1.GND2", "C2.2", "R2.2", "J2.2"] }, { name: "ISO_SIG", class: "signal", pins: ["U1.OUT", "R2.1"] }];
  return b;
}
const rules = (r, id) => r.findings.filter((f) => f.rule === id);

test("domains are read from the barriers : two grounds, every net on its side ; a connector or a Y capacitor ties nothing", () => {
  const b = isoBoard(), D = resolveBoard(b, L).domains;
  assert.deepEqual(D.domains.map((d) => d.name).sort(), ["GND", "GND_ISO"]); assert.equal(D.of("SIG"), "GND"); assert.equal(D.of("+5V_ISO"), "GND_ISO"); assert.ok(D.separated("SIG", "ISO_SIG") && !D.separated("SIG", "+3V3"));
  assert.equal(D.bands.length, 1); const band = D.bands[0].rect; assert.ok(band[0] < 30 && band[2] > 30 && Math.abs(band[2] - band[0] - (5.4 - 1.55)) < 1e-9, "the strip between the two rows of pads");
  b.parts.push({ ref: "J3", comp: "HDR2", at: [30, 26], rot: 0 }, { ref: "CY", comp: "C0603", value: "2,2 nF", at: [30, 5] }); b.nets.find((n) => n.name === "GND").pins.push("J3.1", "CY.1"); b.nets.find((n) => n.name === "GND_ISO").pins.push("J3.2", "CY.2");
  const D2 = resolveBoard(b, L).domains; assert.equal(D2.domains.length, 2, "a harness connector and a capacitor between the two grounds do not merge them"); assert.deepEqual(D2.bridges.map((x) => x.ref), ["CY"]);
  assert.ok(barrierOf(LIBRARY["U-ISO-SOIC16W"]) && barrierOf(LIBRARY["U-DCDC-ISO-SIP4"]) && !barrierOf(LIBRARY["U-RS485-SOIC8"])); assert.ok(Object.keys(BARRIERS).every((id) => LIBRARY[id]), "every barrier of the table is in the trade library");
});

test("the spacing between domains is IPC-2221B Table 6-1 at the working voltage : B2 outside, B1 inside, A5 coated ; 50 V supposed until declared", () => {
  assert.equal(ISO_DEFAULT_V, 50); assert.equal(isoGap(50), 0.6); assert.equal(isoGap(50, true), 0.1); assert.equal(isoGap(50, false, true), 0.13); assert.equal(isoGap(200), 1.25); assert.equal(isoGap(30), 0.1);
  const b = isoBoard(); let R = resolveBoard(b, L);
  assert.equal(R.rules.clearance("SIG", "ISO_SIG"), 0.6); assert.equal(R.rules.clearanceOn("SIG", "ISO_SIG", "in1"), 0.15, "inner : B1 0.1 mm, the class clearance wins"); assert.equal(R.rules.clearance("SIG", "+3V3"), 0.2);
  const w = rules(checkBoard(b, L), "PCBA-09"); assert.equal(w.length, 1); assert.equal(w[0].severity, "warn"); assert.match(w[0].message, /50 V supposés — un exemple à confirmer/);
  b.rules.isolation = { V: 200, sure: true }; R = resolveBoard(b, L); assert.equal(R.rules.clearance("GND", "GND_ISO"), 1.25);
  const i = rules(checkBoard(b, L), "PCBA-09"); assert.equal(i[0].severity, "info"); assert.match(i[0].message, /200 V, 1,25 mm en externe/);
  b.rules.isolation = { V: 30, sure: true, pairs: [{ a: "GND", b: "GND_ISO", V: 120 }] }; assert.equal(resolveBoard(b, L).rules.clearance("SIG", "ISO_SIG"), 0.6, "a declared pair wins over the board value");
});

test("the rule check : copper of two domains too close (PCBA-06), copper under the barrier (PCBA-07), a stranger in an island (PCBA-08)", () => {
  const b = isoBoard();
  b.tracks = [{ net: "GND", layer: "top", w: 0.25, pts: [[10, 25], [20, 25]] }, { net: "GND_ISO", layer: "top", w: 0.25, pts: [[10, 25.55], [20, 25.55]] }];
  let r = checkBoard(b, L), f = rules(r, "PCBA-06");
  assert.equal(f.length, 1); assert.equal(f[0].severity, "error"); assert.ok(Math.abs(f[0].measured - 0.3) < 1e-9 && f[0].limit === 0.6); assert.match(f[0].message, /deux domaines isolés \(GND et GND_ISO, 50 V de travail supposés\).*B2, externe nu/);
  assert.ok(!rules(r, "PCBA-02").length, "the fault is said once, as a fault of isolation");
  b.tracks.forEach((t) => { t.layer = "in2"; }); assert.ok(!rules(checkBoard(b, L), "PCBA-06").length, "on an inner layer B1 holds 0.3 mm");
  b.tracks = [{ net: "SIG", layer: "bottom", w: 0.25, pts: [[25, 15], [35, 15]] }]; b.vias = [{ net: "GND", at: [30, 13], d: 0.6, drill: 0.3 }];
  r = checkBoard(b, L); f = rules(r, "PCBA-07"); assert.equal(f.length, 2); assert.ok(f.every((x) => x.severity === "error" && x.refs.includes("U1"))); assert.match(f.map((x) => x.message).join(" "), /piste SIG passe sous U1/);
  b.tracks = []; b.vias = []; b.parts.push({ ref: "R9", comp: "R0603", value: "1 kΩ", at: [41, 12.5] }); b.nets.find((n) => n.name === "SIG").pins.push("R9.1"); b.nets.find((n) => n.name === "GND").pins.push("R9.2");
  f = rules(checkBoard(b, L), "PCBA-08"); assert.equal(f.length, 1); assert.match(f[0].message, /Îlot GND_ISO : R9 \(GND\)/);
});

test("the router keeps out of the band and keeps the domain spacing ; the placement keeps the parts of two domains apart", () => {
  const b = isoBoard(), R = resolveBoard(b, L), G = makeGrid(R, 0.25), band = R.bands[0].rect, k = G.near([30, 15]);
  assert.ok(G.shapes.some((s) => s.net === "#barrière"));
  const m = netMaps(G, "SIG", 0.25, [0.6, 0.3]); assert.ok(m.blocked.every((l) => l[k]) && m.viaNo[k], "no track on any layer, no via, under the isolator");
  const near = G.near([20 + 0.8 + 0.6 + 0.125 - 0.05, 15]), mo = netMaps(G, "ISO_SIG", 0.25, [0.6, 0.3]);
  assert.ok(mo.blocked[0][near], "a track of the isolated domain keeps 0.6 mm from the pad of C1");
  assert.ok(band[2] - band[0] > 3);
  const p = isoBoard(); for (const x of p.parts) if (x.ref !== "U1" && !x.ref.startsWith("J")) delete x.at; p.parts.find((x) => x.ref === "U1").fixed = true; p.parts.filter((x) => x.ref.startsWith("J")).forEach((x) => { x.fixed = true; });
  const res = placeParts(p, L, {}); assert.equal(res.failed.length, 0);
  const RP = resolveBoard(p, L), box = (ref) => RP.parts.find((x) => x.ref === ref).box, gapOf = (a, c) => Math.hypot(Math.max(0, a[0] - c[2], c[0] - a[2]), Math.max(0, a[1] - c[3], c[1] - a[3]));
  for (const a of ["C1", "R1"]) for (const c of ["C2", "R2"]) assert.ok(gapOf(box(a), box(c)) >= 0.6 - 1e-9, `${a} and ${c} : ${gapOf(box(a), box(c))} mm`);
  assert.ok(RP.parts.find((x) => x.ref === "C2").x > 30 && RP.parts.find((x) => x.ref === "C1").x < 30, "each one on its side of the barrier");
});

test("planes are cut by domain : the main ground around the islands, an isolated ground over its island, neither under the barrier", () => {
  const b = isoBoard(), planes = defaultPlanes(b, 4, L);
  assert.deepEqual(planes.filter((p) => p.layer === "in1").map((p) => p.net).sort(), ["GND", "GND_ISO"]); assert.ok(planes.some((p) => p.net === "+3V3" && p.layer === "in2"), "the rail of the main domain");
  assert.deepEqual(defaultPlanes(b, 4).filter((p) => p.layer === "in1").map((p) => p.net), ["GND"], "without the library : as before");
  b.planes = planes; const R = resolveBoard(b, L), iso = R.planes.find((p) => p.net === "GND_ISO"), main = R.planes.find((p) => p.net === "GND");
  assert.ok(iso.region.rect && iso.region.rect[0] > 30, "the isolated plane covers its island only"); assert.ok(!iso.region.inside([20, 15]) && iso.region.inside([40, 15]));
  assert.equal(main.region.rect, null); assert.ok(!main.region.inside([40, 15]) && !main.region.inside([30, 15]) && main.region.inside([20, 15]), "the main plane : not in the island, not under the barrier");
  const art = layerArt(R, b).layers.in1; assert.ok(art.some((x) => x.t === "region" && x.net === "GND_ISO" && x.pts.length === 4)); assert.ok(art.filter((x) => x.clear && x.t === "pad" && Math.abs(x.x - 30) < 1e-9).length >= 2, "the band is cleared from both planes");
  b.vias = [{ net: "GND_ISO", at: [10, 25], d: 0.6, drill: 0.3 }, { net: "GND_ISO", at: [44, 18], d: 0.6, drill: 0.3 }]; b.tracks = [{ net: "GND_ISO", layer: "bottom", w: 0.3, pts: [[10, 25], [10, 26]] }];
  const c = connectivity(resolveBoard(b, L)); assert.ok(c.nets.find((n) => n.name === "GND_ISO").groups.length >= 2, "a via outside the island does not reach the isolated plane");
});

test("a plane cut by domain : a through pad of its net outside its island gets a track to a via in the island (router and connectivity read the same region)", async () => {
  const { autoroute } = await import("../../web/js/pcba/route.js");
  const b = isoBoard(); b.planes = defaultPlanes(b, 4, L); b.parts.find((p) => p.ref === "J2").at = [55, 4];
  const R = resolveBoard(b, L), j = R.pads.find((p) => p.pin === "J2.2"), iso = R.planes.find((p) => p.net === "GND_ISO");
  assert.ok(!iso.region.inside([j.x, j.y]), "the connector pin is outside the island");
  autoroute(b, L, { maxMs: 20000 }); assert.equal(connectivity(resolveBoard(b, L)).nets.find((n) => n.name === "GND_ISO").groups.length, 1);
});

test("placement : no part in the band of a barrier on either side ; a part with no room is left unplaced, not on the edge", () => {
  const p = isoBoard(); for (const x of p.parts) if (x.ref !== "U1") delete x.at; p.parts.find((x) => x.ref === "U1").fixed = true;
  p.parts.push({ ref: "TP1", comp: "R0603", value: "", side: "bottom" }); p.nets.find((n) => n.name === "SIG").pins.push("TP1.1"); p.nets.find((n) => n.name === "ISO_SIG").pins.push("TP1.2");
  placeParts(p, L, {}); const R = resolveBoard(p, L), band = R.bands[0].rect, tp = R.parts.find((x) => x.ref === "TP1");
  assert.ok(!(tp.box[0] < band[2] && band[0] < tp.box[2] && tp.box[1] < band[3] && band[1] < tp.box[3]), "the part on the back stays out of the band");
  const q = isoBoard(); q.board.size = [9, 8]; q.parts.forEach((x) => { x.at = [4.5, 4]; }); q.parts.forEach((x) => { delete x.rot; }); q.parts.find((x) => x.ref === "U1").fixed = true;
  const res = placeParts(q, L, {}); assert.ok(res.failed.length); assert.ok(res.failed.every((ref) => !q.parts.find((x) => x.ref === ref).at), "no stale position");
});

test("the router never lays two drills of one net on top of each other : top → inner → bottom at one node is one via", async () => {
  const { lay } = await import("../../web/js/pcba/route.js"), b = isoBoard(), G = makeGrid(resolveBoard(b, L), 0.25), k = G.near([10, 25]);
  const res = lay(G, [{ l: 0, k }, { l: 2, k }, { l: 3, k }, { l: 3, k: k + 1 }], "SIG", 0.25, [0.6, 0.3], null, null);
  assert.equal(res.vias.length, 1); assert.equal(res.tracks.length, 1);
});

test("a sample is ordered bare : the barriers are judged without coating by the order, and the rule check says the bare gap of a coated board", async () => {
  const { barrierGaps } = await import("../../web/js/pcba/iso_gaps.js"), { orderReady } = await import("../../web/js/pcba/order_jlc.js");
  const b = isoBoard(); b.rules.isolation = { V: 50, sure: true }; b.board.coating = { type: "AR", sides: "both" };
  b.tracks = [{ net: "GND", layer: "top", w: 0.25, pts: [[10, 25], [20, 25]] }, { net: "GND_ISO", layer: "top", w: 0.25, pts: [[10, 25.55], [20, 25.55]] }];
  const g = barrierGaps(resolveBoard(b, L)).find((x) => x.a === "GND" && x.b === "GND_ISO");
  assert.ok(Math.abs(g.outer.gap - 0.3) < 1e-9 && g.needOuter === 0.6 && !g.okOuter, "0.3 mm bare against 0.6");
  const d = checkBoard(b, L); assert.ok(!rules(d, "PCBA-06").length, "coated, the product holds 0.13 mm (A5)"); assert.ok(rules(d, "PCBA-09").some((f) => f.severity === "info" && /0,6 mm sont demandés à nu/.test(f.message)));
  const r = orderReady(b, L); assert.ok(r.items.some((x) => x.level === "error" && /Barrière GND ↔ GND_ISO : 0,3 mm à nu en externe \(B2\), 0,6 mm demandés/.test(x.text))); assert.equal(r.ok, false);
  b.tracks[1].pts = [[10, 26.0], [20, 26.0]]; assert.ok(orderReady(b, L).items.some((x) => x.level === "ok" && /Barrière GND ↔ GND_ISO : 0,75 mm à nu en externe/.test(x.text)));
});
