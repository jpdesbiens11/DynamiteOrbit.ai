/* The assembly instructions (step 6 of the wood, JP by menu : « Étape 6 : notice illustrée ») : the steps follow the order the solver places
   the parts, a step gathers the joints that do the same thing, its hardware is that of its joints (the whole adds up to the hardware of the
   assembly), the holes of a wood screw come from the Wood Handbook ; the document has one page and one picture per step. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { hardware } from "../../web/js/core/assembly_logic.js";
import { screwHoles } from "../../web/js/cad/wood.js";
import { noticeOf, noticeDoc, placingOrder } from "../../web/js/core/assembly_notice.js";
import { drawerParts, drawerAsm } from "../../web/js/demo/demo_wood_drawer.js";
import { utensilBoxParts, utensilBoxAsm } from "../../web/js/demo/demo_wood_examples.js";

const make = (K, parts) => { const built = {}, names = {}; for (const p of parts) { built[p.id] = buildPart(K, p); names[p.id] = p.name; } return { built, nameOf: (id) => names[id] }; };
const total = (steps) => { const m = {}; for (const s of steps) for (const h of s.hardware) m[h.id] = Math.round(((m[h.id] || 0) + h.qty) * 100) / 100; return m; };

test("the drawer organizer : four steps — the walls, the sides, the corners, the dividers", async () => {
  const K = await kernel(), asm = drawerAsm(), { built, nameOf } = make(K, drawerParts()), N = noticeOf(asm, built, { nameOf });
  assert.equal(N.base, "fond"); assert.deepEqual(N.floating, []);
  assert.deepEqual(N.steps.map((s) => [s.type, s.arrive, s.fresh.length]), [["wood_screw", true, 2], ["wood_screw", true, 2], ["wood_screw", false, 4], ["planar", true, 3]]);
  assert.match(N.steps[0].title, /^Visser 2 × « Paroi avant et arrière » sur « Fond de l'organisateur »$/);
  assert.match(N.steps[3].title, /^Poser 3 × « Séparateur »/);
  const h = screwHoles(4, "panel"); assert.ok(N.steps[0].how.some((t) => t.includes(`l'avant-trou Ø ${String(h.pilot).replace(".", ",")} mm`) && t.includes(`passage Ø ${String(h.clearance).replace(".", ",")} mm`)), "the holes of the Wood Handbook");
  assert.deepEqual(total(N.steps), Object.fromEntries(hardware(asm, built).map((x) => [x.id, x.qty])), "the hardware of the steps adds up to that of the assembly");
  assert.deepEqual(N.steps.map((s) => s.shown.length), [3, 5, 5, 8], "each picture shows what is placed so far");
  assert.deepEqual(N.need.parts.map((p) => p.qty), [1, 2, 2, 3]); assert.ok(N.need.tools.includes("Tournevis"));
  K.flush();
});

test("the utensil box : glued finger joints, each step with its glue ; the document, one page and one picture per step", async () => {
  const K = await kernel(), asm = utensilBoxAsm(), { built, nameOf } = make(K, utensilBoxParts()), N = noticeOf(asm, built, { nameOf });
  assert.equal(N.steps.length, 5); assert.deepEqual(N.steps.slice(1).map((s) => s.type), ["finger_joint", "finger_joint", "finger_joint", "finger_joint"]);
  assert.ok(N.steps.slice(1).every((s) => s.hardware.some((h) => h.id === "ADH-PVA")), "a glued joint asks for glue");
  assert.ok(N.need.tools.includes("Colle à bois (PVA)") && !N.need.tools.includes("Tournevis"));
  const D = noticeDoc(N, { cover: "data:image/jpeg;base64,AA", steps: N.steps.map(() => "data:image/jpeg;base64,AA") }, { size: [4, 3] });
  assert.equal(D.blocks.filter((b) => b.type === "figure").length, 6, "the cover and one per step");
  assert.equal(D.blocks.filter((b) => b.type === "pagebreak").length, N.steps.length + 1, "one page per step, then how it is made");
  assert.ok(N.notes.some((t) => /séchage/.test(t)), "what the tool does not know is said");
  K.flush();
});

test("the order of placing : a part that holds to nothing is said, never placed by guess", () => {
  const asm = { instances: [{ id: "a", part: "A", fixed: true }, { id: "b", part: "B" }, { id: "c", part: "C" }, { id: "d", part: "D" }],
    mates: [{ id: "M1", a: { inst: "c", iface: "x" }, b: { inst: "d", iface: "y" } }, { id: "M2", a: { inst: "a", iface: "x" }, b: { inst: "b", iface: "y" } }] };
  const O = placingOrder(asm); assert.deepEqual(O.seq.map((s) => s.m.id), ["M2"]); assert.deepEqual(O.floating, ["c", "d"]); assert.deepEqual(O.loose, ["M1"]);
});
