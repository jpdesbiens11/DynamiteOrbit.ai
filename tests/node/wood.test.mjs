/* The wood (JP, 9 décembre 2026 : « le bois d'abord ») : the species read in the Wood Handbook, the movement of a board, the holes of a
   wood screw, the process and its DFx rules, the skill. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { WOOD_SPECIES, WOOD_PANELS, WOOD_MATERIALS, WOOD_SOURCES, WOOD_TERMS, rho12, shrinkTo, movement, seasonalMove, acrossGrain, screwHoles, grainOf, species, INDOOR_MC, FSP } from "../../web/js/cad/wood.js";
import { MATERIALS, PROCESSES, material, materialFamily, materialMenu } from "../../web/js/cad/materials.js";
import { props } from "../../web/js/analysis/physics/props.js";
import { checkPart, RULEBOOK } from "../../web/js/analysis/dfx_rules.js";
import { laserProfile } from "../../web/js/cad/special_processes.js";
import { natureKey } from "../../web/js/core/shop_levels.js";
import { processSkillOf, loadSkill } from "../../web/js/skills/catalog.js";
import { fabPlayable } from "../../web/js/core/fab_path.js";
import { LEAD } from "../../web/js/cad/order.js";
import { glossary } from "../../web/js/core/terms.js";
import { CONVENTIONS } from "../../web/js/core/format_ref.js";

test("the species : the numbers of the Wood Handbook, each with its table and page", () => {
  assert.equal(WOOD_SPECIES.length, 9); assert.equal(new Set(WOOD_SPECIES.map((s) => s.id)).size, 9);
  const oak = species("WOOD-OAK-NR");      // Table 5–3a, northern red oak at 12 % : 0.63, 99 000 kPa, 12 500 MPa ; Table 4–3 : 4.0 / 8.6 / 13.7 ; Table 13–5 : 0.00137 / 0.00304
  assert.deepEqual([oak.G, oak.MOR, oak.E, oak.comp, oak.shear, oak.hard], [0.63, 99, 12.5, 46.6, 12.3, 5700]); assert.deepEqual(oak.S, { R: 4.0, T: 8.6, V: 13.7 }); assert.deepEqual(oak.C, { R: 0.00137, T: 0.00304 });
  const pine = species("WOOD-PINE-EW"); assert.deepEqual([pine.G, pine.MOR, pine.E], [0.35, 59, 8.5]); assert.deepEqual(pine.C, { R: 0.00071, T: 0.00212 });
  for (const s of WOOD_SPECIES) {
    assert.ok(["softwood", "hardwood"].includes(s.kind) && s.fr && s.name, s.id); assert.match(s.at.mech, /^Table 5–3a, p\. 5–[4-8]$/); assert.match(s.at.k, /^Table 4–7, p\. 4–1[56]$/);
    assert.ok(s.S.T > s.S.R && s.S.V > s.S.T, `${s.id} : tangential shrinks more than radial`); assert.ok(s.C.T > s.C.R && s.C.T < 0.005, s.id);
    assert.ok(s.G > 0.3 && s.G < 0.7 && s.E > 8 && s.E < 15 && s.MOR > 50 && s.MOR < 120, s.id);
  }
  for (const k of Object.keys(WOOD_SOURCES)) assert.match(WOOD_SOURCES[k].url, /^https:\/\/research\.fs\.usda\.gov\/download\/treesearch\/\d+\.pdf$/);
  assert.equal(rho12(0.50), 0.56, "Table 4–6a : G 0.50 at 12 % → 560 kg/m³");
});

test("moisture : Eq. 4–9 and Eq. 13–3, the handbook's own example", () => {
  assert.equal(FSP, 30); assert.equal(shrinkTo(8.6, 30), 0); assert.ok(Math.abs(shrinkTo(8.6, 12) - 8.6 * 0.6) < 1e-12); assert.equal(shrinkTo(8.6, 0), 8.6);
  assert.ok(Math.abs(movement(232, 0.00245, 8, 11) - 1.705) < 0.001, "chap. 13, p. 13–16 : a flat-grained white fir board 232 mm wide, 8 → 11 % : 1.705 mm");
  assert.ok(movement(100, 0.003, 10, 6) < 0, "drying : negative");
  assert.deepEqual(INDOOR_MC.range, [6, 10]); assert.equal(INDOOR_MC.avg, 8);
  const m = seasonalMove("WOOD-OAK-NR", 250); assert.equal(m.mm, 3.04); assert.equal(m.C, 0.00304);
  assert.equal(seasonalMove("WOOD-OAK-NR", 250, { quarter: true }).C, 0.00137); assert.equal(seasonalMove("MDF", 250), null);
  assert.deepEqual(acrossGrain([400, 250, 19], "x"), { width: 250, thick: 19, along: 400 }); assert.equal(acrossGrain([1, 2, 3], "w"), null);
  assert.equal(grainOf({ grain: "y" }), "y"); assert.equal(grainOf({ grain: "q" }), null); assert.equal(grainOf(null), null);
});

test("a wood screw : lead hole by the kind of wood, clearance, penetration, distances (chap. 8)", () => {
  const soft = screwHoles(4, "softwood"), hard = screwHoles(4, "hardwood");
  assert.equal(soft.pilotShare, 0.7); assert.equal(hard.pilotShare, 0.9); assert.ok(hard.pilot >= soft.pilot); assert.equal(soft.rootUsual, true);
  assert.equal(soft.penetration, 28); assert.equal(soft.clearance, 4.5); assert.equal(soft.endMin(19), 19); assert.equal(soft.edgeMin(19), 9.5);
  assert.equal(screwHoles(4, "hardwood", 2.8).pilot, 2.5, "90 % of 2.8, to the half millimetre"); assert.equal(screwHoles(4, "hardwood", 2.8).rootUsual, false);
});

test("the materials : nine woods and three panels, each a medium with its properties along the grain", () => {
  assert.equal(WOOD_MATERIALS.length, 12); for (const w of WOOD_MATERIALS) { const m = material(w.id); assert.ok(m && m.cls === "wood" && m.basis && m.processes.includes("woodworking"), w.id); }
  assert.equal(PROCESSES.woodworking.label, "Woodworking (saw, drill, router)"); assert.ok(PROCESSES.woodworking.fr);
  assert.equal(materialFamily(material("WOOD-ASH-W")), "Wood (solid)"); assert.equal(materialFamily(material("MDF")), "Wood panels (plywood, MDF)");
  assert.ok(materialMenu().some((f) => f.family === "Wood (solid)" && f.list.length === 9));
  const p = props("WOOD-MAPLE-S"); assert.equal(p.E, 12.6); assert.equal(p.Rm, 109); assert.equal(p.Re, null); assert.equal(p.nu, 0.424); assert.equal(p.orthotropic, true); assert.equal(p.rho, 706);
  for (const id of ["PLY-BIRCH", "MDF"]) { assert.equal(laserProfile(id).key, "wood"); assert.ok(material(id).processes.includes("laser_cut")); }
  assert.equal(laserProfile("PLY-SOFTWOOD"), null, "a sheathing plywood is not offered to the laser"); assert.ok(WOOD_PANELS.every((x) => x.thick.length >= 4));
});

const OAK = { process: "woodworking", material: "WOOD-OAK-NR", features: [] };
const BUILT = { bbox: [0, 0, 0, 400, 250, 19], facts: { holes: [{ d: 4, at: [5, 100, 19], axis: [0, 0, -1], through: true, source: "h1" }, { d: 4, at: [200, 0, 9], axis: [0, 1, 0], through: false, source: "h2" }],
  pockets: [{ w: 40, h: 20, rMin: 0, depth: 6, through: false, face: "+Z", source: "p1" }] } };
const ids = (r) => r.findings.map((f) => f.id);

test("the DFx of woodworking : grain, movement, router corner, screw distances, end grain, sold thickness", () => {
  assert.ok(RULEBOOK.some((b) => b.process === "woodworking" && b.rules.length === 8));
  const none = checkPart(OAK, BUILT); assert.ok(ids(none).includes("WD-01")); const f1 = none.findings.find((f) => f.id === "WD-01"); assert.equal(f1.fix.patch[0].value, "x", "the grain along the long side");
  const x = checkPart({ ...OAK, grain: "x" }, BUILT), wd3 = x.findings.find((f) => f.id === "WD-03");
  assert.equal(wd3.value, 3.04); assert.equal(wd3.severity, "info", "nothing holds it across its grain : it can move (v0.388.0)"); assert.match(wd3.message, /Éq\. 13–3/);
  const sc = (id, y) => ({ id, type: "wood_screw", frame: { o: [200, y, 19], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }, params: { d: 4, pattern: { type: "single" } } });
  const held = checkPart({ ...OAK, grain: "x" }, { ...BUILT, interfaces: [sc("S1", 20), sc("S2", 230)] }).findings.find((f) => f.id === "WD-03");
  assert.equal(held.severity, "warn", "two screws 210 mm apart across 250 mm : held rigid across the grain");
  const wd5 = x.findings.find((f) => f.id === "WD-05"); assert.equal(wd5.limit, 19, "along the grain : the end distance is the thickness"); assert.match(wd5.message, /du bout/);
  assert.ok(ids(x).includes("WD-04")); assert.ok(!ids(x).includes("WD-02"));
  const y = checkPart({ ...OAK, grain: "y" }, BUILT); assert.equal(y.findings.find((f) => f.id === "WD-05").limit, 9.5, "across : half the thickness"); assert.ok(ids(y).includes("WD-06"), "h2 goes into the end grain");
  const z = checkPart({ ...OAK, grain: "z" }, BUILT); assert.ok(ids(z).includes("WD-02"), "fibres 19 mm long across 400 : short grain");
  const mdf = checkPart({ process: "woodworking", material: "MDF" }, { bbox: [0, 0, 0, 300, 200, 17], facts: { holes: [{ d: 4, at: [150, 0, 8], axis: [0, 1, 0], through: false, source: "e1" }] } });
  assert.deepEqual(ids(mdf).filter((k) => k.startsWith("WD")).sort(), ["WD-06", "WD-07"], "MDF : no grain asked ; an edge screw, a thickness not sold");
  const ok = checkPart({ process: "woodworking", material: "PLY-BIRCH", grain: "x" }, { bbox: [0, 0, 0, 300, 200, 12], facts: { holes: [{ d: 4, at: [50, 50, 12], axis: [0, 0, -1], through: true, source: "h" }] } });
  assert.deepEqual(ids(ok).filter((k) => k.startsWith("WD")), [], "a plywood shelf drilled away from its edges : nothing to say");
});

test("the process in the tool : nature, lead time, not played by the virtual shop, its skill, its words, its convention", async () => {
  assert.equal(natureKey({ process: "woodworking" }), "wood"); assert.equal(natureKey({ process: "laser_cut", material: "PLY-BIRCH" }), "laser");
  assert.ok(LEAD.woodworking.proto); assert.equal(fabPlayable({ process: "woodworking" }).ok, false);
  const s = processSkillOf("woodworking"); assert.equal(s.id, "woodworking"); assert.equal(s.ready, true);
  const sk = await loadSkill("woodworking"), rules = sk.sections.flatMap((x) => x.rules), checks = new Set(RULEBOOK.flatMap((b) => b.rules.map((r) => r.id)));
  for (const r of rules) if (r.check) assert.ok(checks.has(r.check), `${r.id} → ${r.check}`);
  assert.ok(rules.some((r) => r.id === "WOOD-12" && /120 V/.test(r.text)), "what the skill does not promise");
  const g = glossary(); for (const [en] of WOOD_TERMS) assert.ok(g.some((r) => r.en === en), en);
  assert.ok(CONVENTIONS.some((c) => c.id === "grain"));
  assert.ok(!MATERIALS.some((m) => /ikea/i.test(m.name)));
});
