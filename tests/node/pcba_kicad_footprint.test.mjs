/* One reader of a KiCad footprint (pcba/footprint_import.js : kicadFootprintNode, libraryFootprint) for a .kicad_mod of a library and for
   a (footprint …) of a .kicad_pcb — the two have the same grammar ; in a board file of KiCad 6+, the angle of a pad includes the rotation of
   the footprint (MIX, 5 décembre 2026 : « la même empreinte lue par un .kicad_mod ou par un .kicad_pcb ne doit pas donner deux résultats dans
   project.library.footprints »). A fictional footprint, posed at 0°, 90° and 37° on a fictional board.
   node --test tests/node/pcba_kicad_footprint.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { kicadFootprintNode, libraryFootprint, fromKicadMod, sexpr } from "../../web/js/pcba/footprint_import.js";
import { kids } from "../../web/js/pcba/sexpr.js";
import { importFiles, importIntoProject } from "../../web/js/pcba/board_import.js";

const near = (a, b, t = 1e-3) => Math.abs(a - b) <= t;
/* a fictional 3-pin part : a rounded pad, a pad turned 30° in the footprint, a through-hole pin, a mounting hole without a number */
const BODY = (pa) => [
  `(pad "1" smd roundrect (at -2 -1${pa(0)}) (size 1.2 0.8) (layers "F.Cu" "F.Paste" "F.Mask") (roundrect_rratio 0.25))`,
  `(pad "2" smd rect (at 2 -1${pa(30)}) (size 1.2 0.6) (layers "F.Cu" "F.Paste" "F.Mask"))`,
  `(pad "3" thru_hole circle (at 0 1.5${pa(0)}) (size 1.6 1.6) (drill 0.9) (layers "*.Cu" "*.Mask"))`,
  `(pad "" np_thru_hole circle (at 0 -2.5${pa(0)}) (size 1.1 1.1) (drill 1.1) (layers "*.Cu" "*.Mask"))`,
  `(fp_rect (start -3.5 -3.5) (end 3.5 2.5) (stroke (width 0.05) (type solid)) (fill none) (layer "F.CrtYd"))`,
  `(fp_rect (start -3 -3) (end 3 2) (stroke (width 0.1) (type solid)) (fill none) (layer "F.Fab"))`].join("\n  ");
const MOD = `(footprint "FICT_3P" (version 20240108) (generator "pcbnew") (layer "F.Cu")\n  (descr "Composant fictif, trois broches")\n  (attr smd)\n  ${BODY((a) => (a ? ` ${a}` : ""))}\n)`;
const pcb = (angles) => [`(kicad_pcb (version 20240108) (generator "pcbnew")`, `(general (thickness 1.6))`, `(layers (0 "F.Cu" signal) (31 "B.Cu" signal) (44 "Edge.Cuts" user))`, `(net 0 "")`,
  ...angles.map((t, i) => `(footprint "Fict:FICT_3P" (layer "F.Cu") (at ${20 + 15 * i} 20${t ? ` ${t}` : ""}) (property "Reference" "U${i + 1}") (property "Value" "FICT")\n  ${BODY((a) => (a + t ? ` ${a + t}` : ""))}\n)`),
  `(gr_rect (start 0 0) (end 70 40) (stroke (width 0.05) (type default)) (fill none) (layer "Edge.Cuts"))`, `)`].join("\n");

test("the same footprint, read from a .kicad_mod and from a board where it is posed at 0°, 90° and 37°, gives the same pads in its own frame", () => {
  const ref = kicadFootprintNode(sexpr(MOD)), board = sexpr(pcb([0, 90, 37]));
  assert.deepEqual(ref.pads.map((p) => p.n), ["1", "2", "3", "MP1"], "a pad without a number : MP1");
  assert.equal(ref.pads[1].angle, 30, "the exact angle of a pad in its footprint");
  for (const [i, t] of [0, 90, 37].entries()) {
    const F = kids(board, "footprint")[i], geo = kicadFootprintNode(F, { fpAngle: t });
    assert.equal(geo.pads.length, ref.pads.length);
    geo.pads.forEach((p, k) => { const q = ref.pads[k]; assert.deepEqual([p.n, p.at, p.w, p.h, p.drill, p.kind, p.shape], [q.n, q.at, q.w, q.h, q.drill, q.kind, q.shape], `${t}° : pad ${q.n}`); assert.ok(near(p.angle, q.angle, 1e-6), `${t}° : the angle of pad ${q.n}`); });
    const L = (g) => { const { pads, courtyard, body, mount } = libraryFootprint(g).fp; return { pads, courtyard, body, mount }; };
    assert.deepEqual(L(geo), L(ref), `${t}° : the same land pattern`);
  }
});

test("a .kicad_mod and a board bring the same entry into the project library — pads, holes, courtyard, body", async () => {
  const mod = fromKicadMod(MOD).fp;
  assert.deepEqual(mod.pads.map((p) => [p.n, p.x, p.y]), [["1", -2, 0.5], ["2", 2, 0.5], ["3", 0, -2], ["MP1", 0, 2]], "the origin at the centre of the courtyard, Y up");
  assert.ok(near(mod.pads[1].w, 1.2 * Math.cos(Math.PI / 6) + 0.6 * Math.sin(Math.PI / 6)) && mod.pads[1].angle === 30, "a pad turned 30° : the rectangle that holds it, its angle kept");
  assert.deepEqual([mod.courtyard, mod.body.slice(0, 2)], [[7, 6], [6, 5]]);
  for (const t of [0, 90]) {
    const r = await importFiles([{ name: `fict-${t}.kicad_pcb`, text: pcb([t]) }], { date: new Date("2026-12-05") }), project = { boards: [] };
    importIntoProject(project, r.board, { date: new Date("2026-12-05") });
    const got = project.library.footprints.FICT_3P;
    assert.ok(got, `${t}° : the footprint enters the library of the project`);
    assert.deepEqual(got.pads.map((p) => p.n), mod.pads.map((p) => p.n));
    got.pads.forEach((p, k) => { const q = mod.pads[k]; assert.ok(near(p.x, q.x) && near(p.y, q.y) && near(p.w, q.w) && near(p.h, q.h), `${t}° : pad ${q.n} (${p.x}, ${p.y}, ${p.w} × ${p.h}) ≠ (${q.x}, ${q.y}, ${q.w} × ${q.h})`); assert.equal(p.drill || 0, q.drill || 0, `${t}° : drill of ${q.n}`); });
    assert.deepEqual(got.courtyard, mod.courtyard); assert.deepEqual(got.body.slice(0, 2), mod.body.slice(0, 2));
  }
});
