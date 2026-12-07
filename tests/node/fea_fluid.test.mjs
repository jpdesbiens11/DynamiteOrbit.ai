// The coolant network of the Simulation (v0.352.0 ; JP, 7 décembre 2026 : « du fluidique simple (ex. tuyau de cooling rectangulaire avec flow
// d'eau unidirectionnel comme un waterjacket) pour jauger des pertes de charge en PSI (kPa) » ; par menu : « Réseau 1D + couplage ») : the laws
// and their known values, the network, its CalculiX deck and what CalculiX gave back, the case and its guide, the coupling to the Thermique
// (the walls of a channel cooled by its water, not by the air too), the validation example.
//   node --test tests/node/fea_fluid.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { solveNet, passage, sectionOf, fReRect, nuH1Rect, colebrook, coolantFilm, blankNet, PSI, LIQUIDS, MINOR_K } from "../../web/js/analysis/fea/hydro.js";
import { ccxNetDeck, ccxNetFlow } from "../../web/js/analysis/fea/deck_net.js";
import { FLUIDS } from "../../web/js/analysis/physics/props.js";
import { blankCase, CASE_KEYS } from "../../web/js/analysis/fea/case_store.js";
import { caseIssues } from "../../web/js/analysis/fea/case_check.js";
import { bcGroups, bcTree } from "../../web/js/analysis/fea/bc_tree.js";
import { buildModel, thermalSystem, solveThermal } from "../../web/js/analysis/fea/index.js";
import { boxMesh } from "../../web/js/analysis/validation_fea.js";
import { benchById, benchPart, benchRows, benchDrift, BENCH_SHOWN, BENCH_GROUPS } from "../../web/js/analysis/fea/bench.js";
import { sensorKindsFor } from "../../web/js/analysis/fea/sensors.js";

const near = (a, b, tol) => Math.abs(a - b) <= tol * Math.abs(b);
const water = (n) => ({ fluid: "water", T: 25, Q: 3, P: 0, ...n });

test("the laws : Shah & London's polynomials at their known values, Colebrook against its explicit form", () => {
  assert.ok(near(fReRect(1), 56.91, 1e-3) && near(fReRect(0), 96, 1e-12), "f Re : the square 56,91, the infinite plates 96");
  assert.ok(near(nuH1Rect(1), 3.61, 2e-3) && near(nuH1Rect(0), 8.235, 1e-12), "Nu H1 : the square 3,61, the infinite plates 8,235");
  for (const [Re, rel] of [[5000, 0], [2e4, 1e-4], [1e5, 1e-3], [1e6, 5e-4]]) {
    const f = colebrook(Re, rel), sj = 0.25 / Math.log10(rel / 3.7 + 5.74 / Re ** 0.9) ** 2;
    assert.ok(near(f, sj, 0.015), `Re ${Re} : Colebrook ${f} vs Swamee-Jain ${sj}`);
    assert.ok(Math.abs(1 / Math.sqrt(f) + 2 * Math.log10(rel / 3.7 + 2.51 / (Re * Math.sqrt(f)))) < 1e-9, "it satisfies Colebrook");
  }
  const g = sectionOf({ shape: "rect", a: 10, b: 4 }); assert.ok(near(g.Dh, 4 * 40e-6 / 0.028, 1e-12) && near(g.alpha, 0.4, 1e-12));
  assert.ok(LIQUIDS.every((l) => FLUIDS[l.id].phase === "liquid") && LIQUIDS.some((l) => l.id === "water")); assert.ok(MINOR_K.every((k) => k.K > 0 && k.label && k.fr));
});

test("a round tube in laminar flow : Hagen-Poiseuille, exactly", () => {
  const net = water({ Q: 0.05, segs: [{ id: "C1", shape: "round", d: 4, L: 1000, eps: 0, K: 0 }] }), r = solveNet(net), F = r.F, Q = 0.05 / 60000;
  assert.equal(r.rows[0].regime, "laminar"); assert.ok(near(r.dp, 128 * F.mu * 1 * Q / (Math.PI * 0.004 ** 4), 1e-12), "128 μ L Q / π d⁴");
  assert.ok(near(r.kPa * 1000, r.dp, 1e-12) && near(r.psi * PSI, r.dp, 1e-12), "kPa and psi"); assert.ok(near(r.rows[0].Nu, 4.364, 1e-12));
});

test("the network : minor losses, passages side by side, what is off, the warming of the liquid", () => {
  const one = solveNet(water({ segs: [{ id: "C1", shape: "rect", a: 10, b: 4, L: 500, eps: 1.5, K: 1.5 }] })), p = one.rows[0], q = one.F.rho * p.v * p.v / 2;
  assert.ok(near(p.dpK, 1.5 * q, 1e-12) && near(one.dp, p.dpF + p.dpK, 1e-12)); assert.equal(p.regime, "turbulent");
  const three = solveNet(water({ Q: 9, segs: [{ id: "C1", shape: "rect", a: 10, b: 4, L: 500, eps: 1.5, K: 1.5, n: 3 }] }));
  assert.ok(near(three.dp, one.dp, 1e-9), "three passages side by side at three times the flow : the drop of one");
  const off = solveNet(water({ segs: [{ id: "C1", shape: "rect", a: 10, b: 4, L: 500, eps: 1.5, K: 1.5 }, { id: "C2", shape: "round", d: 2, L: 900, off: true }] }));
  assert.ok(near(off.dp, one.dp, 1e-12), "a passage put aside counts for nothing");
  const hot = solveNet(water({ P: 300, segs: [{ id: "C1", shape: "rect", a: 10, b: 4, L: 500, eps: 1.5, K: 1.5 }] }));
  assert.ok(near(hot.Tout - hot.Tin, 300 / (hot.m * hot.F.cp), 1e-9) && near(hot.Tm, 25 + (hot.Tout - 25) / 2, 1e-12), "ΔT = P / ṁ cp, the properties at the mean");
  assert.ok(hot.h > 1000 && hot.Twall > hot.Tm, "a coolant wall : h in thousands, the wall above the water");
  const tr = solveNet(water({ Q: 1.2, segs: [{ id: "C1", shape: "rect", a: 10, b: 4, L: 500 }] })); assert.equal(tr.rows[0].regime, "transition"); assert.ok(tr.warnings.some((w) => /incertain/.test(w)));
  assert.ok(solveNet({ ...blankNet(), fluid: "air" }).issues.some((w) => /liquide/.test(w)), "a gas is not read");
  assert.ok(solveNet({ ...blankNet(), Q: 0 }).issues.some((w) => /débit/.test(w)));
  assert.ok(solveNet({ ...blankNet(), segs: [{ id: "C1", shape: "rect", a: 0, b: 4, L: 10 }] }).issues.some((w) => /C1 : sa section/.test(w)));
  const c = coolantFilm(blankNet()); assert.ok(c.h > 0 && near(c.Tamb, solveNet(blankNet()).Tm, 1e-12)); assert.equal(coolantFilm({}), null);
});

test("the CalculiX deck : PIPE WHITE-COLEBROOK, its form factor, and the mass flow CalculiX gave back", () => {
  const net = water({ P: 300, segs: [{ id: "C1", shape: "rect", a: 10, b: 4, L: 500, eps: 1.5, K: 1.5 }] }), t = ccxNetDeck(net, "T");
  assert.match(t, /TYPE=PIPE WHITE-COLEBROOK/); assert.match(t, /TYPE=PIPE INOUT/); assert.match(t, /\*FLUID CONSTANTS/); assert.match(t, /^2,2,2,/m);
  const phi = Number(/WHITE-COLEBROOK,MATERIAL=LIQUID\n(?:[^,]+,){4}([^\n]+)/.exec(t)[1]); assert.ok(near(phi, fReRect(0.4) / 64, 1e-6), "φ = f Re / 64");
  assert.equal(ccxNetFlow(" displacements (vx,vy,vz) for set NALL and time  0.1000000E+01\n\n         1  4.984505E-02  0.000000E+00  0.000000E+00\n"), 0.04984505);
  assert.equal(ccxNetDeck({ fluid: "water", Q: 0, T: 25, segs: [] }), null);
  /* what ccx 2.21 printed for these three networks (their decks written by ccxNetDeck, run during the development) */
  const RAN = [[net, 0.04984505], [water({ Q: 0.3, segs: [{ id: "C1", shape: "rect", a: 10, b: 4, L: 500, eps: 1.5, K: 0 }] }), 0.004985078],
    [{ fluid: "glycol50", T: 40, Q: 4, P: 500, segs: [{ id: "C1", shape: "round", d: 8, L: 300, eps: 10, K: 0.5 }, { id: "C2", shape: "rect", a: 12, b: 3, L: 600, eps: 1.5, K: 2, n: 3 }] }, 0.07048715]];
  for (const [n, m] of RAN) { const r = solveNet(n); assert.ok(near(r.m, m, 1e-4), `${r.rows.map((x) => x.regime).join("+")} : Orbit ${r.m} vs CalculiX ${m}`); }
});

test("the case, the guide and the tree know the network and the water of a channel", () => {
  assert.ok(CASE_KEYS.includes("net") && CASE_KEYS.includes("coolant")); assert.deepEqual(blankCase().net, blankNet()); assert.deepEqual(blankCase().coolant, []);
  const fluid = { ...blankCase(), kind: "fluid" };
  assert.equal(caseIssues(fluid).filter((x) => x.level === "error").length, 0, "the blank network reads, and asks no support");
  assert.ok(caseIssues({ ...fluid, net: { ...blankNet(), Q: 0 } }).some((x) => x.level === "error" && /Réseau : entrez le débit/.test(x.text)));
  assert.deepEqual(bcGroups(fluid), [], "no condition on the part"); assert.deepEqual(sensorKindsFor("fluid"), []);
  const heat = { ...blankCase(), kind: "thermal", power: [{ region: "face:+Z", P: 10 }], conv: { on: false, h: 10, Tamb: 25 }, coolant: [{ region: "zone:canal" }] };
  assert.ok(bcGroups(heat).some((g) => g.key === "coolant")); assert.ok(!caseIssues(heat).some((x) => x.level === "error"), "the water is an outlet of the heat");
  assert.match(bcTree(heat)[2].items[0].text, /^Eau du canal · h \d+ W\/m²·K, 25(,\d)? °C$/);
  assert.ok(caseIssues({ ...heat, net: { ...blankNet(), segs: [] } }).some((x) => x.level === "error" && /Eau du canal : le réseau/.test(x.text)));
});

/* a cold plate of 120 × 42 × 12 mm, a channel of 10 × 4 mm through it along X — four bodies around the channel, bonded */
const AL = { name: "Al", E: 69000, nu: 0.33, k: 209, rho: 2700 };
const plate = () => buildModel({ h: 2, bodies: [[0, 0, 0, 120, 42, 4], [0, 0, 8, 120, 42, 12], [0, 0, 4, 120, 16, 8], [0, 26, 4, 120, 42, 8]].map((b, i) => ({ name: `P${i}`, ...boxMesh(...b), material: AL })) });
test("the coupling : the walls of the channel take the water's h and temperature, and are no longer in the air", () => {
  const m = plate(), c = coolantFilm(water({ P: 100, segs: [{ id: "C1", shape: "rect", a: 10, b: 4, L: 120, eps: 1.5, K: 1.5 }] })), wall = { box: [0, 16, 4, 120, 26, 8] };
  const film = (conv) => thermalSystem(m, { power: [{ region: { face: "+Z" }, P: 100 }], convection: conv }).film.reduce((a, b) => a + b, 0);
  const walls = 2 * (10 + 4) * 120, outside = 2 * (120 * 42 + 120 * 12 + 42 * 12) - 2 * 40;
  assert.ok(near(film([{ region: wall, h: c.h, Tamb: c.Tamb }]), c.h * 1e-6 * walls, 1e-9), "the walls : 3 360 mm²");
  assert.ok(near(film([{ region: wall, h: c.h, Tamb: c.Tamb }, { region: "exterior", h: 10, Tamb: 25 }]), (c.h * walls + 10 * outside) * 1e-6, 1e-9), "the air everywhere else, not on the walls");
  const r = solveThermal(m, { power: [{ region: { face: "+Z" }, P: 100 }], convection: [{ region: wall, h: c.h, Tamb: c.Tamb }] });
  assert.ok(near(r.balance.out, 100, 1e-4), "the 100 W leave by the water"); assert.ok(r.minT.value > c.Tamb && r.maxT.value < c.Tamb + 100 / (c.h * walls * 1e-6) + 5, "the plate a little above the water");
});

test("the validation example : a cold plate, its expected values, its drift, its walls named for the Thermique", () => {
  assert.equal(BENCH_SHOWN.fluid, "F-COLDPLATE"); assert.ok(BENCH_GROUPS.some((g) => g.kind === "fluid"));
  const b = benchById("F-COLDPLATE"), made = benchPart(b.id), rows = benchRows(b, solveNet(made.case.net));
  assert.ok(rows.every((x) => x.ok), JSON.stringify(rows.map((x) => [x.key, x.obtained, x.expected])));
  assert.ok(near(solveNet(made.case.net).m, b.ccx.value, b.ccx.tol), "CalculiX's mass flow");
  assert.deepEqual(made.part.study.regions[0].key, "zone:canal"); assert.equal(made.case.coolant[0].region, "zone:canal");
  const st = { ...made.case, net: { ...made.case.net, Q: 4 } }; assert.match(benchDrift(b, made.part, st).map((d) => d.text).join(), /débit de 4 L\/min au lieu de 3 L\/min/);
  assert.deepEqual(benchDrift(b, made.part, made.case), []);
});

test("the screen : a physics, its panels, its files under 500 lines", () => {
  const f = readFileSync(new URL("../../web/js/modules/fea.js", import.meta.url), "utf8");
  assert.match(f, /\["fluid", "Fluide — réseau 1D, perte de charge"\]/); assert.match(f, /fluidPanel\(body/); assert.match(f, /fluidSections\(\{ st, changed \}\)/);
  for (const file of ["web/js/modules/fea.js", "web/js/modules/fea_fluid.js", "web/js/analysis/fea/hydro.js", "web/js/analysis/fea/deck_net.js", "web/js/analysis/fea/bench.js"]) assert.ok(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8").split("\n").length < 500, file);
});
