/* Corrections seen on a piece of hardwood furniture (fictive cases) : WD-03 warns only when a joint holds the part rigid across its grain ; DFA-09
   counts the dowels as locating features and the summary counts their kind ; an analytical model reads a wood against its MOR, the safety factor
   asked raised (usage). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { run, WOOD_SF } from "../../web/js/analysis/physics/index.js";
import { mediaValues } from "../../web/js/analysis/physics/media.js";
import { checkWood } from "../../web/js/analysis/dfx_rules_wood.js";
import { material } from "../../web/js/cad/materials.js";

/* a minimal context of the DFx : what checkWood reads */
const ctxOf = (spec, dims, interfaces = []) => { const out = []; return { out, ctx: { spec, mat: material(spec.material), dims, built: { interfaces }, facts: { pockets: [], holes: [] },
  run: (id, f) => f(), add: (id, f) => out.push({ id, ...f }), fix: () => null, patch: () => null } }; };
const screw = (id, o, u = [1, 0, 0], v = [0, 1, 0], pattern = { type: "single" }) => ({ id, type: "wood_screw", frame: { o, u, v, n: [0, 0, 1] }, params: { d: 4, pattern } });

test("WD-03 : an info for a wide board nothing holds across its grain, a warning when screws spread across it", () => {
  const top = { id: "TOP", material: "WOOD-OAK-NR", grain: "x" }, dims = [900, 400, 21];
  let C = ctxOf(top, dims); try { checkWood(C.ctx); } catch (e) { /* other rules may want more of the context */ }
  const w3 = C.out.find((f) => f.id === "WD-03"); assert.ok(w3, "the movement is said"); assert.equal(w3.severity, "info"); assert.match(w3.message, /peut bouger/);
  C = ctxOf(top, dims, [screw("IF1", [450, 20, 21]), screw("IF2", [450, 380, 21])]); try { checkWood(C.ctx); } catch (e) { /* idem */ }
  assert.equal(C.out.find((f) => f.id === "WD-03").severity, "warn", "two screws 360 mm apart across 400 mm : held rigid");
  C = ctxOf(top, dims, [screw("IF1", [100, 200, 21]), screw("IF2", [800, 200, 21])]); try { checkWood(C.ctx); } catch (e) { /* idem */ }
  assert.equal(C.out.find((f) => f.id === "WD-03").severity, "info", "a row along the grain : it still moves");
});

test("models : a wood is read against its MOR, a rupture value, and the safety factor asked is raised", () => {
  const mv = mediaValues("beam_cantilever_point", { mat: "WOOD-OAK-NR" });
  assert.equal(mv.from.Re.prop, "Rm"); assert.equal(mv.values.Re, 99, "MOR of northern red oak, Table 5–3a"); assert.ok(mv.wood && !mv.missing.some((x) => x.key === "Re"));
  const R = run("beam_cantilever_point", { mat: "WOOD-OAK-NR", sf: 1.5 });
  assert.equal(R.inputs.Re, 99); assert.equal(R.inputs.sf, WOOD_SF); assert.ok(R.warnings.some((w) => /module de rupture/.test(w) && /d'usage/.test(w)));
  const A = run("beam_cantilever_point", { mat: "AL6061-T6", sf: 1.5 }); assert.equal(A.inputs.sf, 1.5, "a metal keeps the factor asked");
  assert.equal(run("beam_cantilever_point", { mat: "WOOD-OAK-NR", sf: 6 }).inputs.sf, 6, "a higher factor typed stays");
});

test("DFA-09 : two dowels locate a heavy rail ; the summary counts the dowels as a kind of fastener", async () => {
  const { kernel } = await import("./kernel_helper.mjs"), { buildPart } = await import("../../web/js/cad/build.js"), { checkAssembly } = await import("../../web/js/analysis/dfa_rules.js");
  const K = await kernel(), dowels = (side, face, at) => ({ id: "IF1", type: "dowel", side, face, at, params: { d: 8, length: 30, pattern: { type: "rect", nx: 2, ny: 1, dx: 50, dy: 0 } } });
  const rail = { id: "RAIL", name: "Traverse", material: "WOOD-OAK-NR", process: "woodworking", grain: "x", features: [{ op: "box", size: [1000, 100, 60] }], interfaces: [dowels("A", "-Z", [500, 50])] };
  const leg = { id: "LEG", name: "Pied", material: "WOOD-OAK-NR", process: "woodworking", grain: "z", features: [{ op: "box", size: [100, 100, 700] }], interfaces: [dowels("B", "+Z", [50, 50])] };
  const parts = Object.fromEntries([rail, leg].map((s) => [s.id, { spec: s, built: buildPart(K, s) }]));
  assert.ok(parts.RAIL.built.mass > 2000, `a heavy rail (${Math.round(parts.RAIL.built.mass)} g)`);
  const asm = { id: "T", instances: [{ id: "leg", part: "LEG", fixed: true }, { id: "rail", part: "RAIL" }], mates: [{ id: "M1", a: { inst: "leg", iface: "IF1" }, b: { inst: "rail", iface: "IF1" } }] };
  const r = checkAssembly(asm, { parts, placements: { rail: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -450, 0, 700, 1] } });
  assert.ok(!r.findings.some((f) => f.id === "DFA-09"), "two dowels : two locating features");
  assert.ok(r.metrics.fastenerTypes >= 1, `the dowels are a kind of fastener (${r.metrics.fastenerTypes})`);
});
