/* « Importer une carte » — a fabrication package (JP, 5 décembre 2026 : « PCBA, ajouter à la plateforme import Gerber, ODB++, projet Altium
   ou KiCad »). Gerber X2 / X3 + drill (XNC) of the sample « capteur », written by tools/ecad_samples_gerber.mjs from the published
   specifications, is the SAME board as the KiCad sample ; the same copper without any attribute is read BARE (lands, nets of the copper,
   said) ; and the package this platform writes for a shop (Gerber, drill, IPC-D-356, placement, BOM) gives the board back.
   node --test tests/node/pcba_import_gerber.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importFiles, detect } from "../../web/js/pcba/board_import.js";
import { parseGerber } from "../../web/js/pcba/gerber_parse.js";
import { parseExcellon } from "../../web/js/pcba/excellon_parse.js";
import { parseIpc356, parseCpl, parseBom, parseCsv } from "../../web/js/pcba/fab_text_read.js";
import { fabKind, gerberRole, readFabSet } from "../../web/js/pcba/gerber_import.js";
import { fabPackage } from "../../web/js/pcba/fabfiles.js";
import { resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { erc } from "../../web/js/pcba/erc.js";
import { zip } from "../../web/js/core/zip.js";
import { SAMPLES } from "../../tools/ecad_samples.mjs";

const near = (a, b, t = 1e-3) => Math.abs(a - b) <= t;
const S = SAMPLES(), D = { date: new Date("2026-12-05") };
const set = (pre) => Object.entries(S).filter(([p]) => p.startsWith(pre)).map(([p, text]) => ({ name: p.split("/").pop(), text }));
const kicad = () => importFiles(set("kicad/"), D);

test("the sample files on disk are what the tool writes", () => {
  const mine = Object.entries(S).filter(([q]) => q.startsWith("gerber/"));
  assert.ok(mine.length >= 14);
  for (const [p, text] of mine) assert.equal(readFileSync(new URL(`../fixtures/ecad/${p}`, import.meta.url), "utf8"), text, `${p} : node tools/ecad_samples.mjs`);
});

test("Gerber : apertures, a macro and its arithmetic, arcs in G75, polarity, regions with their attributes, step and repeat, inches", () => {
  const g = parseGerber(["%FSLAX26Y26*%", "%MOIN*%", "%ADD10C,0.010*%", "%ADD11R,0.060X0.040*%", "%ADD12O,0.060X0.040*%", "%ADD13P,0.100X6X30*%",
    "%AMBOX*0 a box*21,1,$1+$1,$2x2,0,0,$3/2*%", "%ADD14BOX,0.02X0.03X90*%", "D11*", "X1000000Y1000000D03*", "D12*", "X2000000Y1000000D03*", "D13*", "X3000000Y1000000D03*", "D14*", "X4000000Y1000000D03*",
    "D10*", "X0Y0D02*", "G01X500000D01*", "Y500000D01*", "G75*", "G03X0Y1000000I-500000J0D01*", "%LPC*%", "X5000000Y0D03*", "%LPD*%",
    "%TO.N,GND*%", "G36*", "X0Y0D02*", "X100000Y0D01*", "X100000Y100000D01*", "X0Y0D01*", "G37*", "%TD*%", "%SRX2Y1I0.5J0*%", "X0Y2000000D03*", "%SR*%", "M02*"].join("\n"));
  assert.equal(g.units, "inch");
  const [r, o, p, m, line, clear, region, ...sr] = g.objects;
  assert.deepEqual([r.ap.shape, near(r.ap.w, 1.524), near(r.ap.h, 1.016), r.at], ["rect", true, true, [25.4, 25.4]]);
  assert.equal(o.ap.shape, "oval"); assert.equal(p.ap.shape, "round"); assert.match(p.ap.approx, /polygone/);
  assert.ok(near(m.ap.w, (0.04 + 0.06) * Math.SQRT1_2 * 25.4, 1e-6), "$1+$1 by 2, $2x2, turned $3/2 = 45° : the box that holds it");
  assert.equal(line.t, "draw"); assert.deepEqual(line.pts.slice(0, 3), [[0, 0], [12.7, 0], [12.7, 12.7]], "two lines and an arc : one polyline");
  assert.ok(line.pts.slice(2).every((q) => near(Math.hypot(q[0], q[1] - 12.7), 12.7, 1e-6)), "the arc about (0, 12.7)"); assert.deepEqual(line.pts.at(-1), [0, 25.4]);
  assert.equal(clear.dark, false); assert.equal(region.t, "region"); assert.deepEqual(region.o.N, ["GND"]);
  assert.deepEqual(sr.map((q) => q.at), [[0, 50.8], [12.7, 50.8]]); assert.ok(g.notes.some((t) => /SR 2 × 1/.test(t)));
  const t = parseGerber("%FSTAX24Y24*%\n%MOMM*%\n%ADD10C,0.1*%\nD10*\nX15Y2D03*\nM02*"); assert.deepEqual(t.objects[0].at, [15, 20], "trailing zeros omitted : the digits from the left, 2.4");
});

test("drill files : XNC with its attributes and whole numbers, Excellon with leading or trailing zeros, inches, rout and G85 slots", () => {
  const lz = parseExcellon(["M48", "METRIC,LZ", "T1C0.300", "T2C1.000", "%", "G05", "T1", "X005Y01", "T2", "X0123Y004", "M30"].join("\n"));
  assert.deepEqual(lz.hits.map((h) => [h.at, h.d]), [[[5, 10], 0.3], [[12.3, 4], 1]], "leading zeros kept : the digits from the left, 3.3");
  const tz = parseExcellon(["M48", "INCH,TZ", "T01C0.0394", "%", "T01", "X10000Y5000", "M30"].join("\n"));
  assert.deepEqual(tz.hits[0].at, [25.4, 12.7]); assert.ok(near(tz.hits[0].d, 1.00076, 1e-6));
  const x = parseExcellon(["M48", "; #@! TF.FileFunction,Plated,1,2,PTH", "METRIC", "; #@! TA.AperFunction,Plated,PTH,ViaDrill", "T1C0.3", "%", "G90", "T1", "X1.5Y2.25", "G00X3Y3", "M15", "G01X5Y3", "M16", "G05", "X7.Y8.G85X9.Y8.", "M30"].join("\n"));
  assert.equal(x.attrs.FileFunction, "Plated,1,2,PTH"); assert.deepEqual(x.hits.map((h) => h.at), [[1.5, 2.25]]); assert.equal(x.hits[0].plated, true);
  assert.deepEqual(x.slots.map((s) => [s.a, s.b]), [[[3, 3], [5, 3]], [[7, 8], [9, 8]]], "a rout, then a G85 slot ; « X3 » in a decimal file is 3");
});

test("text files : the IPC-D-356 netlist, the placement and the bill of materials ; a netlist in CSV is neither", async () => {
  const pk = fabPackage((await kicad()).board, LIBRARY, D), f = (k) => pk.files.find((x) => x.key === k).text;
  const ipc = parseIpc356(f("ipc"));
  assert.ok(ipc.points.length >= 25); const u1 = ipc.points.find((p) => p.ref === "U1" && p.pin === "2");
  assert.equal(u1.net, "SDA"); assert.equal(u1.side, "top"); assert.ok(ipc.points.some((p) => p.via));
  const cpl = parseCpl(f("pnp")), c1 = cpl.find((c) => c.ref === "C1");
  assert.equal(c1.side, "bottom"); assert.ok(cpl.length >= 6);
  const bom = parseBom(f("bom")); assert.equal(bom.get("R1").value, "4.7k"); assert.equal(bom.get("U1").lcsc, "C999999");
  assert.equal(parseCpl(f("netcsv")), null); assert.equal(parseBom(f("netcsv")), null);
  assert.deepEqual(parseCsv('a;"b;c";d\n1;2;3\n'), [["a", "b;c", "d"], ["1", "2", "3"]]);
  assert.deepEqual(fabKind({ name: "x.ipc", text: f("ipc") }), { kind: "ipc356" }); assert.equal(fabKind({ name: "readme.txt", text: "hello" }), null);
  assert.deepEqual(gerberRole("a.G2", {}), { role: "copper", inner: 2, side: "Inr" }); assert.equal(gerberRole("b.gbr", { FileFunction: "Soldermask,Top" }).role, "other");
});

test("the Gerber X2 package is the KiCad board : the same pads at the same places, the same nets, vias, planes, outline and holes", async () => {
  const a = (await kicad()).board, r = await importFiles(set("gerber/x2/"), D), b = r.board;
  assert.equal(r.kind, "gerber"); assert.equal(b.imported.from, "gerber"); assert.equal(b.imported.tool, "Gerber"); assert.equal(b.name, "capteur");
  const RA = resolveBoard(a, LIBRARY), RB = resolveBoard(b, LIBRARY);
  assert.deepEqual(RB.problems, []); assert.equal(RB.pads.length, RA.pads.length);
  for (const p of RA.pads) { const q = RB.pads.find((x) => x.pin === p.pin); assert.ok(q, p.pin); assert.ok(near(q.x, p.x) && near(q.y, p.y), `${p.pin} : (${q.x}, ${q.y}) ≠ (${p.x}, ${p.y})`); assert.equal(q.net, p.net, p.pin); assert.equal(q.drill, p.drill, p.pin); }
  assert.deepEqual(b.nets.map((n) => n.name).sort(), a.nets.map((n) => n.name).sort());
  for (const v of a.vias) assert.ok(b.vias.some((u) => u.net === v.net && near(u.at[0], v.at[0]) && near(u.at[1], v.at[1]) && near(u.drill, v.drill)), `via ${v.net}`);
  assert.equal(b.vias.length, a.vias.length);
  /* the tracks : drawn one after the other, a polyline ; every point of KiCad's tracks is on one of them */
  for (const t of a.tracks) for (const q of [t.pts[0], t.pts.at(-1)]) assert.ok(b.tracks.some((u) => u.net === t.net && u.layer === t.layer && near(u.w, t.w) && u.pts.some((x) => near(x[0], q[0]) && near(x[1], q[1]))), `track ${t.net} on ${t.layer}`);
  assert.deepEqual(b.planes.map((p) => `${p.net}@${p.layer}`), a.planes.map((p) => `${p.net}@${p.layer}`));
  assert.deepEqual(b.board.size, a.board.size); assert.deepEqual(b.board.holes, a.board.holes); assert.equal(b.board.cutouts.length, 1);
  const P = Object.fromEntries(b.parts.map((p) => [p.ref, p]));
  assert.deepEqual(Object.keys(P).sort(), a.parts.map((p) => p.ref).sort(), "the component layer names them, the mounting hole included");
  assert.equal(P.C1.side, "bottom"); assert.equal(P.U1.mpn, "EX-SENSOR-01"); assert.equal(P.R1.value, "4.7k"); assert.equal(P.D1.rot, 0);
  for (const p of a.parts) assert.ok(near(P[p.ref].at[0], p.at[0], 0.02) && near(P[p.ref].at[1], p.at[1], 0.02), `${p.ref} : its centre (no courtyard in a Gerber : the middle of its pads)`);
  assert.ok(b.parts.every((p) => p.origin === "externe:Gerber"));
  assert.ok(P.U1.nc.includes("5"), "N/C : a net of one pad"); assert.equal(erc(b, LIBRARY).summary.error, 0);
  assert.ok(b.imported.unread.some((t) => /empilage/.test(t))); assert.ok(b.imported.approx.some((t) => /RoundRect/.test(t)));
});

test("the same copper without attributes is read bare : one footprint of lands, not fitted ; nets from the copper, the planes' clearances read", async () => {
  const r = await importFiles(set("gerber/bare/"), D), b = r.board, R = resolveBoard(b, LIBRARY);
  assert.deepEqual(R.problems, []); assert.equal(b.parts.length, 1);
  const L = b.parts[0]; assert.equal(L.ref, "LANDS"); assert.equal(L.dnp, true);
  assert.equal(R.pads.length, 21, "every land but the bare mounting hole"); assert.equal(b.vias.length, 3, "the holes under 0.6 mm"); assert.equal(b.board.holes.length, 2);
  const pinsOf = (x, y) => R.pads.find((p) => near(p.x, x) && near(p.y, y));
  const j4 = pinsOf(3, 21.62), r1 = pinsOf(9.175, 20), j1 = pinsOf(3, 14);
  assert.ok(j4.net && j4.net === r1.net, "a track joins them"); assert.ok(j1.net && j1.net !== j4.net, "J1.1 on the GND plane, cleared from the +3V3 plane");
  assert.ok(b.nets.every((n) => /^N\$\d+$/.test(n.name)));
  for (const re of [/lue nue/, /connexité/, /« LANDS »/]) assert.ok([...b.imported.unread, ...b.imported.approx].some((t) => re.test(t)), String(re));
  assert.ok(b.imported.approx.some((t) => /0,6 mm/.test(t)));
});

test("the package this platform writes for a shop gives the board back : Gerber, drill, IPC-D-356, placement and BOM ; also in a .zip", async () => {
  const a = (await kicad()).board, pk = fabPackage(a, LIBRARY, D), files = pk.files.map((f) => ({ name: f.name, text: f.text }));
  assert.equal(detect(files), "gerber");
  const b = (await importFiles(files, D)).board, RA = resolveBoard(a, LIBRARY), RB = resolveBoard(b, LIBRARY);
  assert.deepEqual(RB.problems, []); assert.equal(RB.pads.length, RA.pads.length);
  for (const p of RA.pads) { const q = RB.pads.find((x) => x.pin === p.pin); assert.ok(q, p.pin); assert.ok(near(q.x, p.x) && near(q.y, p.y), p.pin); assert.equal(q.net, p.net, p.pin); }
  const P = Object.fromEntries(b.parts.map((p) => [p.ref, p]));
  assert.equal(P.U1.lcsc, "C999999"); assert.equal(P.C1.side, "bottom"); assert.equal(P.R1.value, "4.7k");
  assert.equal(b.vias.length, a.vias.length); assert.equal(b.planes.length, a.planes.length);
  const z = await importFiles([{ name: "commande.zip", bytes: zip(files.map((f) => ({ name: `gerber/${f.name}`, bytes: f.text })), new Date("2026-12-05T12:00:00")) }], D);
  assert.equal(z.kind, "gerber"); assert.deepEqual(z.board.parts.map((p) => [p.ref, p.at]), b.parts.map((p) => [p.ref, p.at]));
  assert.throws(() => readFabSet([{ name: "a.drl", text: "M48\nMETRIC\nT1C0.3\n%\nX1Y1\nM30" }]), /Aucun fichier Gerber/);
});
