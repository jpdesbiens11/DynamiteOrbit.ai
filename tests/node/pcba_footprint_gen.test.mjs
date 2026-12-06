/* Land patterns of the project library : generated from the dimensions of a package (pcba/footprint_gen.js), read from a KiCad .kicad_mod or a
   JSON file (pcba/footprint_import.js), and a board answer that names one nobody knows no longer refused whole (modules/pcba_out.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { generate, parseName, FAMILIES, CHIP_SIZES, lands, GOALS } from "../../web/js/pcba/footprint_gen.js";
import { fromKicadMod, fromFootprintJson, readFootprintFile, sexpr } from "../../web/js/pcba/footprint_import.js";
import { putFootprint, putComponent, syncBoardLibraries, footprintProblems } from "../../web/js/pcba/project_library.js";
import { emptyBoard, resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { boardAiCheck } from "../../web/js/modules/pcba_out.js";

test("the case to hold : a surface-mount 2 × 4 header, 2.0 mm pitch, rows 5 mm apart — generated, in the library, on a board", () => {
  const fp = generate("header", { rows: 2, n: 4, pitch: 2.0, rowPitch: 5.0, mount: "smd" });
  assert.equal(fp.name, "HDR-2x04-P2.00-R5.00-SMD");
  assert.equal(fp.pads.length, 8); assert.equal(fp.mount, "smd");
  assert.deepEqual([...new Set(fp.pads.map((p) => p.y))].sort((a, b) => a - b), [-2.5, 2.5], "rows 5 mm apart");
  const xs = [...new Set(fp.pads.map((p) => p.x))].sort((a, b) => a - b); assert.deepEqual(xs, [-3, -1, 1, 3], "2.0 mm pitch");
  assert.deepEqual(fp.pads.find((p) => p.n === "1"), { n: "1", x: -3, y: 2.5, w: 1, h: 2.48, shape: "rect" }, "pin 1 at the top of the left column");
  assert.ok(!footprintProblems(fp).some((p) => p.level === "error"));
  assert.deepEqual(parseName(fp.name), { family: "header", params: { rows: 2, n: 4, pitch: 2, rowPitch: 5, mount: "smd", angle: "straight" } });
  const p = { boards: [{ ...emptyBoard("B1"), parts: [{ ref: "J1", comp: "J-IO", at: [20, 20] }] }] }, { notes, ...keep } = fp;
  putFootprint(p, keep, { how: "generated" }); putComponent(p, { id: "J-IO", kind: "connector", name: "Barrette 2 × 4", package: fp.name });
  syncBoardLibraries(p);
  const R = resolveBoard(p.boards[0], LIBRARY);
  assert.deepEqual(R.problems, []); assert.equal(R.pads.length, 8);
});

test("chip land patterns : the nominal calculation, and the pads Vishay recommends for reflow", () => {
  for (const [size, s] of Object.entries(CHIP_SIZES)) {
    const calc = generate("chip", { size });
    assert.equal(calc.pads.length, 2, size);
    assert.ok(!footprintProblems(calc).some((p) => p.level === "error"), size);
    if (!s.vishay) continue;
    const v = s.vishay, maker = generate("chip", { size, pads: "maker" }), [a, b] = maker.pads;
    assert.equal(+(b.x + b.w / 2 - (a.x - a.w / 2)).toFixed(2), v.Z, `${size} Z`); assert.equal(+(b.x - b.w / 2 - (a.x + a.w / 2)).toFixed(2), v.G, `${size} G`); assert.equal(a.h, v.X, `${size} X`);
    const [c1, c2] = calc.pads, Z = c2.x + c2.w / 2 - (c1.x - c1.w / 2);
    assert.ok(Math.abs(Z - v.Z) <= 0.45, `${size} : the calculation stays near the maker (${Z.toFixed(2)} / ${v.Z})`);
  }
  assert.deepEqual(lands(1.55, 0.3, 0.85, { toe: 0.3, heel: 0.1, side: 0.05 }), { Z: 2.15, G: 0.75, X: 0.95, len: 0.7, c: 0.73 });
  assert.equal(GOALS.chip.find(([top]) => 1.55 <= top)[1], 0.3, "PCB Libraries, table 7.02, nominal, 1.30 to 2.85 mm : toe 0.30");
});

test("every family and every preset makes a land pattern that can be used", () => {
  for (const [fam, F] of Object.entries(FAMILIES)) {
    const presets = F.presets ? Object.keys(F.presets) : [null];
    for (const k of presets) {
      const params = fam === "header" ? { rows: 1, n: 6, pitch: 2.54, mount: "tht" } : fam === "chip" ? { size: k } : { preset: k };
      const fp = generate(fam, params), errs = footprintProblems(fp).filter((p) => p.level === "error");
      assert.deepEqual(errs, [], `${fam} ${k} : ${errs.map((e) => e.text).join(" ")}`);
      assert.ok(fp.courtyard[0] > 0 && fp.body[2] > 0 && fp.source.how === "generated" && fp.gen.family === fam, `${fam} ${k}`);
    }
  }
  const th = generate("header", { rows: 2, n: 5, pitch: 2.54, mount: "tht" });
  assert.equal(th.pads[0].shape, "rect"); assert.equal(th.pads[1].shape, "round"); assert.equal(th.pads[0].drill, 1); assert.equal(th.pads[0].w, 1.7);
  const sot = generate("sot", { preset: "SOT-23-3" }).pads;
  assert.equal(+(sot[0].y - sot[1].y).toFixed(2), 1.9, "SOT-23 : its two leads 1.9 mm apart");
  assert.equal(generate("qfn", { preset: "QFN-24" }).pads.length, 25, "24 terminals and the exposed pad");
  assert.throws(() => generate("nope", {}), /inconnue/);
});

/* a fictitious KiCad footprint : what KiCad writes (s-expression, Y down), with what the reader must handle */
const KICAD = `(footprint "FICT_SW_2P" (version 20240108) (generator "pcbnew")
  (layer "F.Cu")
  (descr "Interrupteur fictif, deux pattes, un trou de fixation")
  (attr smd)
  (fp_line (start -3 -2) (end 3 -2) (stroke (width 0.1) (type solid)) (layer "F.Fab"))
  (fp_line (start 3 -2) (end 3 2) (stroke (width 0.1) (type solid)) (layer "F.Fab"))
  (fp_line (start 3 2) (end -3 2) (stroke (width 0.1) (type solid)) (layer "F.Fab"))
  (fp_rect (start -4.25 -2.5) (end 4.25 2.5) (stroke (width 0.05) (type solid)) (layer "F.CrtYd"))
  (pad "1" smd roundrect (at -3.5 -1) (size 1.2 0.8) (layers "F.Cu" "F.Paste" "F.Mask") (roundrect_rratio 0.25))
  (pad "2" smd rect (at 3.5 1 90) (size 1.2 0.8) (layers "F.Cu" "F.Paste" "F.Mask"))
  (pad "3" smd rect (at 0 0) (size 1 1) (layers "B.Cu" "B.Mask"))
  (pad "" np_thru_hole circle (at 0 1.5) (size 1 1) (drill 1) (layers "*.Cu" "*.Mask"))
  (model "\${KICAD8_3DMODEL_DIR}/Button.3dshapes/FICT_SW_2P.wrl" (offset (xyz 0 0 0)))
)`;
test("a KiCad .kicad_mod : pads, rotation, faces, holes, courtyard, body and model — Y turned up", () => {
  assert.equal(sexpr('(a "b c" (d 1 2))')[1], "b c");
  const { fp, notes, warnings } = fromKicadMod(KICAD, "FICT_SW_2P.kicad_mod");
  assert.equal(fp.name, "FICT_SW_2P"); assert.equal(fp.mount, "smd");
  const [p1, p2, p3, mh] = fp.pads;
  assert.deepEqual([p1.x, p1.y, p1.w, p1.h], [-3.5, 1, 1.2, 0.8], "Y down in KiCad, up here");
  assert.deepEqual([p2.w, p2.h], [0.8, 1.2], "a quarter turn swaps the size");
  assert.equal(p3.layer, "bottom"); assert.equal(p3.paste, false);
  assert.deepEqual([mh.n, mh.plated, mh.drill], ["MP1", false, 1], "a pad without a number : MP1, as the board import names it");
  assert.deepEqual(fp.courtyard, [8.5, 5]); assert.deepEqual(fp.body, [6, 4, 1]);
  assert.ok(/FICT_SW_2P\.wrl/.test(fp.model.step));
  assert.ok(notes.some((t) => /MP1/.test(t)) && notes.some((t) => /Hauteur du corps inconnue/.test(t)));
  assert.deepEqual(warnings, []);
  assert.throws(() => fromKicadMod("(kicad_pcb (version 1))"), /pas une empreinte KiCad/);
  assert.equal(readFootprintFile("x.kicad_mod", KICAD).fp.name, "FICT_SW_2P");
});

test("a JSON land pattern in the format of the brief, or the library's own", () => {
  const brief = { name: "HDR_2x4_2mm_SMD", kind: "header", mount: "smd", pitch: 2, rows: 2, cols: 4, pins: Array.from({ length: 8 }, (_, i) => ({ number: i + 1, x: (Math.floor(i / 2) - 1.5) * 2, y: i % 2 ? -2.5 : 2.5, pad: { shape: "rect", w: 1, h: 2.5 }, layer: "top" })), body: { w: 8, h: 5, height: 4.5 }, courtyard: { w: 8.8, h: 8.2 } };
  const { fp } = fromFootprintJson(brief);
  assert.equal(fp.pads.length, 8); assert.deepEqual(fp.body, [8, 5, 4.5]); assert.deepEqual(fp.courtyard, [8.8, 8.2]); assert.equal(fp.pads[0].n, "1");
  assert.equal(readFootprintFile("a.json", JSON.stringify({ name: "OWN", pads: [{ n: "1", x: 0, y: 0, w: 1, h: 1, drill: 0.6 }] })).fp.mount, "tht");
  assert.throws(() => fromFootprintJson({ pins: [] }), /nom/);
});

test("a board answer that names a land pattern nobody knows is not refused whole : it says how to make it", () => {
  const before = { ...emptyBoard("B9"), parts: [] };
  const doc = { ...emptyBoard("B9"), parts: [{ ref: "J1", comp: "J-NEW", at: [10, 10] }, { ref: "R1", comp: "R-0603", at: [20, 10] }], nets: [{ name: "IO0", pins: ["J1.1", "R1.1"] }],
    library: { "J-NEW": { kind: "connector", name: "Barrette", package: "HDR-2x04-P2.00-R5.00-SMD" } } };
  const items = boardAiCheck(before, doc);
  assert.ok(!items.some((x) => x.severity === "block"), JSON.stringify(items));
  const w = items.find((x) => x.act);
  assert.match(w.text, /HDR-2x04-P2\.00-R5\.00-SMD/); assert.match(w.act.label, /Générer/);
  const doc2 = { ...doc, parts: [...doc.parts, { ref: "U9", comp: "U-NOWHERE", at: [30, 10] }] };
  assert.ok(boardAiCheck(before, doc2).some((x) => x.act && /Créer U-NOWHERE/.test(x.act.label)));
});
