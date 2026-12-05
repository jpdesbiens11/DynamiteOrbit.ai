/* PCBA: the order package for a prototype made and assembled by the shop (JLCPCB by default, LCSC parts) ; the router keeps the trunk of a power net. */
import test from "node:test";
import assert from "node:assert/strict";
import { jlcBom, jlcCpl, jlcChecks, orderReady, jlcPackage, jlcZip, JLC, JLC_SOURCES, rotOffset, lcscOf } from "../../web/js/pcba/order_jlc.js";
import { autoroute } from "../../web/js/pcba/route.js";
import { resolveBoard, boardBom } from "../../web/js/pcba/model.js";
import { unzip } from "../../web/js/core/unzip.js";
import { isMarked } from "../../web/js/core/brand.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { LIB, smallBoard } from "./pcba_fixture.mjs";

const routed = () => { const b = smallBoard(); autoroute(b, LIB); return b; };
const withLcsc = (b) => { b.parts.forEach((p, i) => { p.lcsc = `C${1000 + i}`; p.mpn = p.mpn || `FICT-${1000 + i}`; }); return b; };      // buyable : an LCSC number AND a maker part number (v0.297.0 : a line without an MPN stops the order)

test("the BOM and the CPL in the shop's columns : one line per part number, designators upper case, coordinates in mm from the Gerber origin", () => {
  const b = withLcsc(routed()); b.parts.find((p) => p.ref === "R1").dnp = true;
  const bom = jlcBom(b, LIB); assert.ok(bom.every((l) => l.lcsc && l.footprint && l.refs.length)); assert.ok(!bom.some((l) => l.refs.includes("R1")), "a part not fitted is not a line");
  const cpl = jlcCpl(b, LIB), u1 = cpl.find((c) => c.ref === "U1"), R = resolveBoard(b, LIB), r = R.parts.find((p) => p.ref === "U1");
  assert.equal(u1.x, r.x); assert.equal(u1.y, r.y); assert.equal(u1.layer, "Top"); assert.equal(u1.rot, (r.rot + 270) % 360, "SOIC : the offset of the LCSC footprint, a proposal");
  assert.equal(rotOffset("SOT-23"), 180); assert.equal(rotOffset("0603"), 0);
  const pk = jlcPackage(b, LIB), csv = pk.files.find((f) => /BOM/.test(f.name)).text, cp = pk.files.find((f) => /CPL/.test(f.name)).text;
  assert.match(csv.split("\r\n")[0], /^Comment,Designator,Footprint,LCSC Part #/); assert.match(cp.split("\r\n")[0], /^Designator,Mid X,Mid Y,Layer,Rotation$/); assert.match(cp, /U1,\d+\.\d{3}mm,\d+\.\d{3}mm,Top,\d+/);
  assert.ok(!isMarked(csv) && !isMarked(cp), "the shop's importer reads every line : no note in the BOM and the CPL"); assert.ok(isMarked(pk.files.find((f) => /commande\.txt$/.test(f.name)).text));
  assert.equal(lcscOf({ lcsc: " C25804 " }, {}), "C25804"); assert.equal(lcscOf({}, { lcsc: "C1" }), "C1");
  assert.equal(boardBom(b, LIB).find((l) => l.refs.includes("U1")).lcsc, "C1001");
});

test("ready to order : a part without its LCSC number, an open link, a DRC error stop it ; the shop's limits are checked with their page", () => {
  const open = orderReady(smallBoard(), LIB); assert.equal(open.ok, false); assert.match(open.items.map((x) => x.text).join(" "), /sans référence LCSC/); assert.match(open.items.map((x) => x.text).join(" "), /liaison\(s\) à router/);
  const b = withLcsc(routed()), r = orderReady(b, LIB); assert.equal(r.ok, true, JSON.stringify(r.items.filter((x) => x.level === "error"))); assert.match(r.items.map((x) => x.text).join(" "), /aperçu de placement/);
  const c = jlcChecks(b, LIB); assert.ok(c.every((x) => x.ok)); assert.ok(c.find((x) => x.what === "Largeur de piste").limit === JLC.track[2]);
  b.tracks.push({ net: "LED_A", layer: "bottom", w: 0.08, pts: [[10, 2], [20, 2]] }); assert.ok(!jlcChecks(b, LIB).find((x) => x.what === "Largeur de piste").ok);
  assert.ok(Object.values(JLC_SOURCES).every((s) => /^https:\/\/jlcpcb\.com\//.test(s.url) && s.read === "2026-11-29"));
});

test("the package : the Gerbers and drills zipped for the board upload, then the BOM, the CPL and the notes", async () => {
  const b = withLcsc(routed()), files = (await unzip(jlcZip(b, LIB))).files, names = files.map((f) => f.name);
  assert.equal(names.length, 4); assert.ok(names.some((n) => n.endsWith("-gerbers.zip")));
  const gz = (await unzip(files.find((f) => f.name.endsWith("-gerbers.zip")).bytes)).files, inner = gz.map((f) => f.name);
  for (const ext of [".GTL", ".GBL", ".GTS", ".GBS", ".GTO", ".GKO", "-PTH.DRL"]) assert.ok(inner.some((n) => n.endsWith(ext)), ext);
  assert.ok(!inner.some((n) => /\.(csv|txt|ipc)$/.test(n)), "only what the board shop reads");
  const drl = new TextDecoder().decode(gz.find((f) => f.name.endsWith("-PTH.DRL")).bytes); assert.ok(/^[\x00-\x7f]*$/.test(drl), "the drill file is ASCII");
});

test("the router keeps the trunk of a power net at the width of its current", () => {
  const b = smallBoard(); b.nets.find((n) => n.name === "+12V").current = 2; autoroute(b, LIB);
  const R = resolveBoard(b, LIB), need = R.rules.of("+12V").need, small = Math.min(...R.pads.filter((p) => p.net === "+12V").map((p) => Math.min(p.w, p.h))) - 0.1;
  assert.ok(need > 0.2); assert.ok(R.tracks.filter((t) => t.net === "+12V").every((t) => t.w >= Math.min(need, small) - 1e-9), "never below the current, but to enter a small pad");
});

test("the JLCPCB preset : track and space 0.1 mm, vias of 0.6 / 0.2 mm (ring 0.2 mm, no surcharge), power vias keep their ring", async () => {
  const { FAB, netRules, viaFor } = await import("../../web/js/pcba/model.js");
  assert.deepEqual(viaFor([0.6, 0.3], FAB.jlc), [0.6, 0.2]); assert.deepEqual(viaFor([0.8, 0.4], FAB.jlc), [0.8, 0.4]); assert.deepEqual(viaFor([0.6, 0.3], FAB.standard), [0.6, 0.3]);
  const b = smallBoard(); b.rules.fab = "jlc"; const r = netRules(b, { class: "signal" }); assert.equal(r.track, 0.25); assert.equal(r.clearance, 0.15); assert.deepEqual(r.via, [0.6, 0.2]);
  assert.ok(FAB.jlc.viaD >= JLC.viaPadCheap && FAB.jlc.drill >= JLC.viaDrillCheap - 1e-9 && FAB.jlc.track >= JLC.track.n && (FAB.jlc.viaD - FAB.jlc.drill) / 2 >= JLC.ringRec.n - 1e-9, "inside what the shop holds at its standard price");
});

test("the SWD header in surface mount : the land pattern Samtec publishes for FTSH-1XX-XX-XXX-DV (rev. H, sheet 1)", async () => {
  const { footprint } = await import("../../web/js/pcba/footprints.js"), { addBlock } = await import("../../web/js/pcba/synth.js"), { emptyBoard } = await import("../../web/js/pcba/model.js");
  const f = footprint("HDR-2x05-1.27-SMD"); assert.equal(f.pads.length, 10); assert.ok(f.pads.every((p) => !p.drill && p.w === 0.74 && p.h === 2.79));
  const p = (n) => f.pads.find((q) => q.n === String(n)); assert.ok(Math.abs(p(3).x - p(1).x - 1.27) < 1e-9 && p(1).x === p(2).x, "pitch 1.27, pins 1 and 2 face to face");
  assert.ok(Math.abs((p(2).y + p(2).h / 2) - (p(1).y - p(1).h / 2) - 6.86) < 1e-9, "6.86 mm over both rows"); assert.ok(p(1).y < 0 && p(2).y > 0, "seen from the top, the odd pins on the lower row");
  const def = LIBRARY["J-SWD-2x05-SMD"]; assert.ok(def && def.pads.every((q) => !q.drill) && def.pins.length === 10);
  const b = emptyBoard("T", "t"); addBlock(b, "conn_swd", { smd: 1 }); assert.equal(b.parts[0].comp, "J-SWD-2x05-SMD");
  const c = emptyBoard("T", "t"); addBlock(c, "conn_swd", {}); assert.equal(c.parts[0].comp, "J-SWD-2x05", "the default stays through-hole : the boards made before do not move");
});
