/* « Importer une carte » — an IPC-2581 file, the XML Altium, Allegro or KiCad export (JP, 5 décembre 2026 : « PCBA, ajouter à la plateforme
   import Gerber, ODB++, projet Altium ou KiCad »). The standard is sold by IPC and was not read : the structure is the one of the test cases
   the IPC-2581 consortium publishes (revisions B and C), which are not copied here. The sample « capteur » written in IPC-2581 by
   tools/ecad_samples_ipc2581.mjs (fictional) is the SAME board as the KiCad sample. An Altium project (.PrjPcb) says its documents.
   node --test tests/node/pcba_import_ipc2581.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseXml, child, children, descendants } from "../../web/js/core/xml.js";
import { readIpc2581, primitive, polyPoints } from "../../web/js/pcba/ipc2581_read.js";
import { importFiles, detect, prjPcbDocs, IMPORT_FORMATS } from "../../web/js/pcba/board_import.js";
import { resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { erc } from "../../web/js/pcba/erc.js";
import { SAMPLES } from "../../tools/ecad_samples.mjs";

const near = (a, b, t = 1e-3) => Math.abs(a - b) <= t;
const S = SAMPLES(), D = { date: new Date("2026-12-05") };
const kicad = () => importFiles(Object.entries(S).filter(([p]) => p.startsWith("kicad/")).map(([p, text]) => ({ name: p.split("/").pop(), text })), D);
const X = (body, units = "MILLIMETER") => `<?xml version="1.0"?><IPC-2581 revision="C" xmlns="http://webstds.ipc.org/2581"><Content><DictionaryStandard units="${units}"><EntryStandard id="R"><RectCenter width="1" height="0.5"/></EntryStandard></DictionaryStandard></Content><Ecad name="t"><CadHeader units="${units}"/><CadData><Layer name="TOP" layerFunction="CONDUCTOR" side="TOP" polarity="POSITIVE"/><Layer name="BOT" layerFunction="CONDUCTOR" side="BOTTOM" polarity="POSITIVE"/><Step name="t"><Profile><Polygon><PolyBegin x="0" y="0"/><PolyStepSegment x="20" y="0"/><PolyStepSegment x="20" y="10"/><PolyStepSegment x="0" y="10"/><PolyStepSegment x="0" y="0"/></Polygon></Profile>${body}</Step></CadData></Ecad></IPC-2581>`;

test("the sample files on disk are what the tool writes", () => {
  for (const [p, text] of Object.entries(S).filter(([q]) => /^(ipc2581|altium)\//.test(q))) assert.equal(readFileSync(new URL(`../fixtures/ecad/${p}`, import.meta.url), "utf8"), text, `${p} : node tools/ecad_samples.mjs`);
});

test("the XML reader : elements, attributes and their entities, CDATA, comments, a prefix dropped ; a badly formed file refused with its line", () => {
  const r = parseXml(`<?xml version="1.0"?>\n<!DOCTYPE r [<!ENTITY e "z">]>\n<p:r xmlns:p="u" a="1 &amp; 2 &#233;"><!-- c --><b c='q'>x&lt;<![CDATA[<raw>]]></b><e/></p:r>`);
  assert.equal(r.name, "r"); assert.equal(r.attrs.a, "1 & 2 é"); assert.equal(child(r, "b").text, "x<<raw>"); assert.equal(children(r, "e").length, 1); assert.equal(descendants(r, "b").length, 1);
  assert.throws(() => parseXml("<a>\n<b></a>"), /ligne 2/); assert.throws(() => parseXml("<a></a><b/>"), /deux éléments racine/); assert.throws(() => parseXml("<a>"), /pas fermé/);
});

test("shapes and outlines : a primitive in its dictionary's units, turned, offset ; an arc of a polygon in chords", () => {
  const e = (x) => parseXml(`<EntryStandard id="x">${x}</EntryStandard>`);
  assert.deepEqual(primitive(e('<RectCenter width="0.04" height="0.02"><Xform rotation="90"/></RectCenter>'), 25.4), { shape: "rect", w: 1.016, h: 0.508, rot: 90 });
  const rr = primitive(e('<RectRound width="1" height="0.5" radius="0.125"/>'), 1); assert.equal(rr.shape, "roundrect"); assert.equal(rr.rr, 0.25);
  const c = primitive(e('<Contour><Polygon><PolyBegin x="1" y="1"/><PolyStepSegment x="3" y="1"/><PolyStepSegment x="3" y="2"/><PolyStepSegment x="1" y="1"/></Polygon></Contour>'), 1);
  assert.deepEqual([c.w, c.h, c.off], [2, 1, [2, 1.5]]); assert.match(c.approx, /rectangle/);
  const pts = polyPoints(parseXml('<Polygon><PolyBegin x="1" y="0"/><PolyStepCurve x="-1" y="0" centerX="0" centerY="0" clockwise="false"/></Polygon>'), 1);
  assert.ok(pts.length > 10 && pts.every((p) => near(Math.hypot(p[0], p[1]), 1, 1e-9) && p[1] >= -1e-9), "counter-clockwise from (1, 0) to (−1, 0) : the upper half");
});

test("a component is turned counter-clockwise, then mirrored in X on the bottom — the convention of the published test cases", () => {
  const pkg = `<Package name="P2" type="OTHER"><Pin number="1" type="SURFACE"><Location x="1" y="0"/><StandardPrimitiveRef id="R"/></Pin><Pin number="2" type="SURFACE"><Location x="-1" y="0.5"/><StandardPrimitiveRef id="R"/></Pin></Package>`;
  const comp = (ref, layer, rot, mir) => `<Component refDes="${ref}" packageRef="P2" layerRef="${layer}" part="X"><Xform rotation="${rot}"${mir ? ' mirror="true"' : ""}/><Location x="10" y="5"/></Component>`;
  const E = readIpc2581(X(pkg + comp("U1", "TOP", 90, false) + comp("U2", "BOT", 90, true)));
  const at = (ref, n) => E.comps.find((c) => c.ref === ref).pads.find((p) => p.n === n).at;
  assert.deepEqual(at("U1", "1").map((v) => +v.toFixed(6)), [10, 6], "(1, 0) turned 90° counter-clockwise : (0, 1)");
  assert.deepEqual(at("U1", "2").map((v) => +v.toFixed(6)), [9.5, 4]);
  assert.deepEqual(at("U2", "1").map((v) => +v.toFixed(6)), [10, 6], "turned, then x → −x : (0, 1) stays");
  assert.deepEqual(at("U2", "2").map((v) => +v.toFixed(6)), [10.5, 4]);
  const U2 = E.comps.find((c) => c.ref === "U2"); assert.equal(U2.side, "bottom"); assert.equal(U2.angle, 270, "on the bottom : the platform's angle is the other way round");
  assert.ok(E.notes.approx.some((t) => /boîtier/.test(t)), "no copper drawn : the pins of the package, said");
});

test("the IPC-2581 board is the KiCad board : the same pads at the same places, nets, vias, planes, outline, holes ; heights and part numbers read", async () => {
  const a = (await kicad()).board, files = [{ name: "capteur.xml", text: S["ipc2581/capteur.xml"] }];
  assert.equal(detect(files), "ipc2581");
  const r = await importFiles(files, D), b = r.board, RA = resolveBoard(a, LIBRARY), RB = resolveBoard(b, LIBRARY);
  assert.equal(r.kind, "ipc2581"); assert.equal(b.imported.from, "ipc2581"); assert.equal(b.imported.tool, "IPC-2581"); assert.match(b.imported.version, /révision C/);
  assert.deepEqual(RB.problems, []); assert.equal(RB.pads.length, RA.pads.length);
  for (const p of RA.pads) { const q = RB.pads.find((x) => x.pin === p.pin); assert.ok(q, p.pin); assert.ok(near(q.x, p.x) && near(q.y, p.y), `${p.pin} : (${q.x}, ${q.y}) ≠ (${p.x}, ${p.y})`); assert.equal(q.net, p.net, p.pin); assert.equal(q.drill, p.drill, p.pin); }
  assert.deepEqual(b.nets.map((n) => n.name).sort(), a.nets.map((n) => n.name).sort());
  assert.equal(b.vias.length, a.vias.length);
  for (const v of a.vias) assert.ok(b.vias.some((u) => u.net === v.net && near(u.at[0], v.at[0]) && near(u.at[1], v.at[1]) && near(u.d, v.d) && near(u.drill, v.drill)), `via ${v.net}`);
  for (const t of a.tracks) for (const q of [t.pts[0], t.pts.at(-1)]) assert.ok(b.tracks.some((u) => u.net === t.net && u.layer === t.layer && near(u.w, t.w) && u.pts.some((x) => near(x[0], q[0]) && near(x[1], q[1]))), `track ${t.net} on ${t.layer}`);
  assert.deepEqual(b.planes.map((p) => `${p.net}@${p.layer}`), a.planes.map((p) => `${p.net}@${p.layer}`)); assert.equal(b.pours.length, a.pours.length);
  assert.deepEqual(b.board.size, a.board.size); assert.deepEqual(b.board.holes, a.board.holes); assert.equal(b.board.cutouts.length, 1);
  assert.equal(b.board.t, 1.6); assert.equal(b.board.copper, 35);
  const P = Object.fromEntries(b.parts.map((p) => [p.ref, p]));
  for (const p of a.parts) { assert.ok(P[p.ref], p.ref); assert.ok(near(P[p.ref].at[0], p.at[0]) && near(P[p.ref].at[1], p.at[1]), `${p.ref} : its centre`); assert.equal(P[p.ref].rot, p.rot, p.ref); assert.equal(P[p.ref].side, p.side, p.ref); }
  assert.equal(P.U1.mpn, "EX-SENSOR-01"); assert.equal(P.U1.maker, "Exemple"); assert.equal(P.U1.lcsc, "C999999"); assert.equal(P.R1.mpn, "EX-RC0603-4K7"); assert.equal(P.R1.value, "4.7k");
  assert.ok(b.parts.every((p) => p.origin === "externe:IPC-2581"));
  const soic = Object.values(b.library).find((d) => /SOIC/.test(d.id));
  assert.equal(soic.body[2], 1.75, "the height of a part, read from the file"); assert.ok(!soic.zGuess, "a height read is not an example");
  assert.equal(erc(b, LIBRARY).summary.error, 0);
  for (const re of [/sérigraphie/, /Finition/]) assert.ok(b.imported.unread.some((t) => re.test(t)), String(re));
});

test("an Altium project (.PrjPcb) names its documents ; alone, it says what to export ; an XML that is not IPC-2581 is not taken", async () => {
  assert.deepEqual(prjPcbDocs(S["altium/capteur.PrjPcb"]), ["capteur.SchDoc", "capteur.PcbDoc", "capteur.PcbLib"]);
  await assert.rejects(importFiles([{ name: "capteur.PrjPcb", text: S["altium/capteur.PrjPcb"] }, { name: "capteur.PcbDoc", text: "binaire" }]), /capteur\.PcbDoc.*IPC-2581/s);
  const r = await importFiles([{ name: "capteur.xml", text: S["ipc2581/capteur.xml"] }, { name: "capteur.PrjPcb", text: S["altium/capteur.PrjPcb"] }], D);
  assert.equal(r.kind, "ipc2581"); assert.ok(r.left.some((l) => /PrjPcb/.test(l.name) && /capteur\.PcbDoc/.test(l.why)));
  assert.equal(detect([{ name: "notes.xml", text: "<?xml version=\"1.0\"?><notes/>" }]), null);
  assert.throws(() => readIpc2581("<a/>"), /IPC-2581/);
  assert.ok(IMPORT_FORMATS.read.some((f) => f.kind === "ipc2581"));
});
