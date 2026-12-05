/* The PCBA library of the project (pcba/project_library.js) : components, land patterns and blocks a project adds, shared by its boards (a copy
   in each board that follows), merged entry by entry, out of the restore points, written in the .dwiz. Cases are fictitious. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { libraryOf, putFootprint, putComponent, projectComponents, projectLibrary, syncBoardLibraries, promoteComponent, mergeLibrary, footprintProblems,
  dropEntry, libraryUses, missingIn, completeBoardLibrary, libraryRows, libraryGuide, courtyardOf } from "../../web/js/pcba/project_library.js";
import { emptyBoard, resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY, makeComponent } from "../../web/js/pcba/library.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { addPoint, restoreInto } from "../../web/js/core/history.js";

/* a surface-mount 2 × 4 header at 2.0 mm, rows 5 mm apart : the case a real project could not make (a fictitious one here) */
const HDR = { name: "HDR-2x04-P2.00-R5.00-SMD", mount: "smd", pads: Array.from({ length: 8 }, (_, i) => ({ n: String(i + 1), x: (Math.floor(i / 2) - 1.5) * 2, y: i % 2 ? -2.5 : 2.5, w: 1.0, h: 2.6, shape: "rect" })), body: [8, 4, 4.5], courtyard: [8.8, 8.2] };
const project = () => ({ dw: "project/1", id: "LIB-T", name: "Essai bibliothèque", parts: [], assemblies: [], boards: [{ ...emptyBoard("B1", "Carte essai"), parts: [{ ref: "J1", comp: "J-IO-2x4", at: [10, 10] }] }] });

test("a land pattern and a component of the project : resolved with the project land patterns, seen by the boards", () => {
  const p = project();
  putFootprint(p, HDR, { how: "drawn", by: "essai" });
  putComponent(p, { id: "J-IO-2x4", kind: "connector", name: "Barrette CMS 2 × 4, pas de 2 mm", package: HDR.name, mpn: "FICT-2x4-SMD", maker: "Fictif", lcsc: "C0000001" }, { how: "drawn" });
  const { lib, problems } = projectComponents(p);
  assert.deepEqual(problems, []);
  assert.equal(lib["J-IO-2x4"].pads.length, 8); assert.equal(lib["J-IO-2x4"].prefix, "J"); assert.equal(lib["J-IO-2x4"].from, "project");
  assert.ok(projectLibrary(p)["R-0603"] && projectLibrary(p)["J-IO-2x4"]);
  assert.throws(() => putComponent(p, { id: "X", package: "NOPE" }), /Boîtier inconnu/);
  assert.throws(() => putFootprint(p, { name: "BAD", pads: [{ n: "1", x: 0, y: 0, w: 1, h: 1 }, { n: "2", x: 0.2, y: 0, w: 1, h: 1 }] }), /recouvrent/);
});

test("a board keeps a copy of the project components it uses, and the copy follows the library ; a board's own component is left alone", () => {
  const p = project();
  putFootprint(p, HDR); putComponent(p, { id: "J-IO-2x4", kind: "connector", name: "Barrette", package: HDR.name });
  assert.deepEqual(syncBoardLibraries(p), ["B1"]);
  const B = p.boards[0];
  assert.equal(B.library["J-IO-2x4"].from, "project");
  assert.deepEqual(resolveBoard(B, LIBRARY).problems, []);
  assert.equal(resolveBoard(B, LIBRARY).pads.length, 8);
  assert.deepEqual(syncBoardLibraries(p), [], "nothing to do the second time");
  putFootprint(p, { ...HDR, pads: HDR.pads.map((x) => ({ ...x, w: 1.1 })) });
  assert.deepEqual(syncBoardLibraries(p), ["B1"]);
  assert.equal(B.library["J-IO-2x4"].pads[0].w, 1.1, "the board follows the edit");
  B.library["J-IO-2x4"] = { ...B.library["J-IO-2x4"], from: undefined, name: "La mienne" }; delete B.library["J-IO-2x4"].from;
  syncBoardLibraries(p);
  assert.equal(B.library["J-IO-2x4"].name, "La mienne", "a board's own definition wins");
});

test("a component a board carries alone becomes a project component, with its land pattern", () => {
  const p = project(), own = makeComponent({ id: "U-FICT", kind: "ic", name: "Circuit fictif", package: "SOIC-8", pins: ["A", "B", "C", "GND", "D", "E", "F", "VDD"] });
  p.boards[0].library = { "U-FICT": { ...own, package: "SO8-MAISON" } };
  const r = promoteComponent(p, p.boards[0], "U-FICT", "essai");
  assert.equal(r.footprint, "SO8-MAISON");
  assert.equal(libraryOf(p).footprints["SO8-MAISON"].pads.length, 8);
  assert.equal(libraryOf(p).components["U-FICT"].package, "SO8-MAISON");
  assert.equal(p.boards[0].library["U-FICT"].from, "project");
  assert.deepEqual(libraryUses(p).footprints["SO8-MAISON"], ["U-FICT"]);
  assert.throws(() => dropEntry(p, "footprints", "SO8-MAISON"), /sert encore/);
  assert.ok(dropEntry(p, "components", "U-FICT"));
  assert.equal(p.boards[0].library["U-FICT"].from, undefined, "the board keeps its copy, now its own");
});

test("two libraries merge entry by entry : new ones come in, the latest edit stands, nothing is erased", () => {
  const a = { components: { A: { id: "A", package: "0603", source: { at: "2026-12-01" } }, B: { id: "B", package: "0603", source: { at: "2026-12-05" } } }, footprints: {} };
  const b = { components: { A: { id: "A", package: "0805", source: { at: "2026-12-04" } }, B: { id: "B", package: "0805", source: { at: "2026-12-02" } }, C: { id: "C", package: "0402" } }, footprints: { F: HDR } };
  const M = mergeLibrary(a, b);
  assert.deepEqual(M.added.sort(), ["components/C", "footprints/F"]);
  assert.deepEqual(M.changed, ["components/A"]); assert.deepEqual(M.kept, ["components/B"]);
  assert.equal(M.library.components.A.package, "0805"); assert.equal(M.library.components.B.package, "0603");
  assert.deepEqual(mergeLibrary(M.library, b).added, []);
});

test("the library travels in the .dwiz of the project and stays out of the restore points", () => {
  const p = project();
  putFootprint(p, HDR, { how: "generated" }); putComponent(p, { id: "J-IO-2x4", kind: "connector", name: "Barrette", package: HDR.name, mpn: "FICT-2x4", lcsc: "C0000001", jlc: "extended" });
  const back = fromDwiz(toDwiz(p));
  assert.deepEqual(back.library.footprints[HDR.name].pads, HDR.pads);
  assert.equal(back.library.components["J-IO-2x4"].jlc, "extended");
  addPoint(p, { label: "avant" });
  const id = p.history.points[0].id;
  putComponent(p, { id: "R-NEW", kind: "resistor", name: "R", package: "0402" });
  restoreInto(p, id);
  assert.ok(libraryOf(p).components["R-NEW"], "going back to a point takes no library entry away");
});

test("what a board answer names and nobody knows is listed, not refused whole", () => {
  const p = project();
  putFootprint(p, HDR);
  const doc = { ...emptyBoard("B2"), parts: [{ ref: "J9", comp: "J-NOWHERE" }, { ref: "J2", comp: "J-OWN" }, { ref: "J3", comp: "J-TWO" }], library: { "J-OWN": { kind: "connector", package: HDR.name, pins: [] }, "J-TWO": { kind: "connector", package: "HDR-2x04-P2.00-R9.99-SMD" } } };
  const m = missingIn(p, doc);
  assert.deepEqual(m.parts, [{ ref: "J9", comp: "J-NOWHERE" }]);
  assert.deepEqual(m.packages, [{ comp: "J-TWO", package: "HDR-2x04-P2.00-R9.99-SMD" }]);
  const c = completeBoardLibrary(p, doc);
  assert.equal(c.doc.library["J-OWN"].pads.length, 8); assert.deepEqual(c.unknown, [{ comp: "J-TWO", package: "HDR-2x04-P2.00-R9.99-SMD" }]);
});

test("a land of the other face, the checks of a land pattern, the report and the guide", () => {
  const fp = { name: "SW-SIDE", pads: [{ n: "1", x: -2, y: 0, w: 1, h: 1 }, { n: "2", x: 2, y: 0, w: 1, h: 1, layer: "bottom" }], body: [5, 2, 1] };
  const p = project(); putFootprint(p, fp); putComponent(p, { id: "SW-X", kind: "switch", name: "Interrupteur", package: "SW-SIDE" });
  p.boards[0].parts = [{ ref: "SW1", comp: "SW-X", at: [10, 10] }]; syncBoardLibraries(p);
  const R = resolveBoard(p.boards[0], LIBRARY);
  assert.deepEqual(R.pads.map((x) => x.layers[0]), ["top", "bottom"]);
  assert.ok(footprintProblems({ name: "H", pads: [{ n: "1", x: 0, y: 0, w: 1, h: 1, drill: 1.2 }] }).some((x) => x.level === "error"));
  assert.ok(footprintProblems(fp).some((x) => /occupation/.test(x.text)), "a missing courtyard is said");
  assert.deepEqual(courtyardOf(fp.pads, fp.body), [5.5, 2.5]);
  assert.equal(libraryRows(p).length, 2);
  assert.ok(libraryGuide(p).some((g) => g.level === "todo" && /MPN/.test(g.text)));
});
