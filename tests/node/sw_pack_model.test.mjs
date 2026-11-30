/* The module on the bench as a 1.5D system model, and a mission by phases (JP, 28 novembre 2026 : « les paramètres du pack… performance et aspect
   thermique transitoire… de manière système 1.5D comme dans LMS Amesim… les conditions aux frontières… la partie profil de mission »).
   node --test tests/node/sw_pack_model.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MODEL_GROUPS, MODEL_PARAMS, MODEL_GAPS, modelOf, setParam, confirmAll, unsureParams, rFactor, capFactor, solvePower, thermalStart, thermalStep, modelSummary } from "../../web/js/sw/sw_pack_model.js";
import { packStart, packDrive, packStep, packState } from "../../web/js/sw/sw_pack.js";
import { examplePhases, parsePhases, phaseSummary, phaseProfile } from "../../web/js/sw/sw_phases.js";
import { playMission } from "../../web/js/sw/sw_campaign.js";
import { PLANT_VARS } from "../../web/js/sw/sw_profiles.js";
import { SIGNALS } from "../../web/js/core/req_oracle.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what} : ${a} vs ${b}`);

test("the physics : the resistance follows Arrhenius and rises when nearly empty ; the capacity falls in the cold ; a power gives the current that holds P = (V − IR)·I", () => {
  const v = modelOf(null).v;
  near(rFactor(25, 0.5, v), 1, 0.01, "25 °C, half charged"); assert.ok(rFactor(0, 0.5, v) > 2 && rFactor(45, 0.5, v) < 0.6, "cold : higher ; hot : lower"); assert.ok(rFactor(25, 0.05, v) > 1.4, "nearly empty : higher");
  assert.equal(capFactor(25, v), 1); near(capFactor(0, v), 0.9, 1e-9, "capCold at 0 °C"); assert.ok(capFactor(-20, v) < 0.9);
  const V = 21.6, R = 0.09;
  for (const P of [200, 800, -150]) { const { i } = solvePower(P, V, R), I = -i; near((V - I * R) * I, P, 1e-6, `P = ${P} W`); }
  assert.ok(solvePower(200, V, R).i < 0, "+ : discharge, the current leaves the pack"); assert.ok(solvePower(-150, V, R).i > 0);
  assert.equal(solvePower(V * V / (4 * R) * 1.2, V, R).max, true, "beyond the most the module can give : held there, and said");
});

test("the 1.5D network : heat is kept (nothing leaves when every way out is closed) ; the ends are cooler beside their lids ; the pump cools and the coolant warms along the stack", () => {
  const v = { ...modelOf(null).v, hExt: 0, gEnd: 0, ends: "adiabatic" }, C = v.mCell / 1000 * v.cpCell * v.np * v.inertia, Th = thermalStart(6, v), q = [0, 0, 0, 40, 0, 0];
  for (let s = 0; s < 600; s++) thermalStep(Th, q, v);
  near(Th.tk.reduce((a, t) => a + C * (t - 25), 0) + v.cCase * (Th.tc - 25), 40 * 600, 1e-6, "the energy of the nodes : all the heat given");
  const w = modelOf(null).v, A = thermalStart(6, w), B = thermalStart(6, w), q6 = new Array(6).fill(10);
  for (let s = 0; s < 1800; s++) { thermalStep(A, q6, w); thermalStep(B, q6, w, { pump: true }); }
  assert.ok(A.tk[0] < A.tk[2] && A.tk[5] < A.tk[3], `the ends : ${A.tk.map((t) => t.toFixed(1)).join(" ")}`);
  assert.ok(Math.max(...B.tk) < Math.max(...A.tk) - 3, "the pump cools"); assert.ok(B.cool[6] > B.cool[0], "the coolant leaves warmer than it came");
});

test("a mission by phases : the example scaled to the module, a table pasted from a spreadsheet, the events of a profile of the bank ; wiring of the panel, the window and the views", () => {
  const E = examplePhases(10); assert.deepEqual(E.map((p) => p.name), ["Idle", "Start", "Ramp up", "Transport", "Ramp down", "Maneuver"]); assert.ok(phaseSummary(E).kwhOut < 1.04, "it fits one module");
  const r = parsePhases("Phase\tkW\tmin\nStart\t6\t1,5\nCharge;-2;10\nbad line\n"); assert.deepEqual(r.phases, [{ name: "Start", kw: 6, min: 1.5 }, { name: "Charge", kw: -2, min: 10 }]); assert.equal(r.errors.length, 1, "the header is skipped, the bad line said");
  const S = phaseSummary(r.phases); near(S.kwhOut, 0.15, 1e-9, "6 kW × 1,5 min"); near(S.kwhIn, 2 / 6, 1e-9, "2 kW × 10 min"); assert.equal(S.peak, 6);
  const p = phaseProfile(r.phases, { id: "x", name: "X" }); assert.equal(p.events.length, 4); assert.deepEqual(p.events.map((e) => e.t), [0, 90000, 690000, 810000]);
  assert.deepEqual([p.events[0].plant.mode, p.events[0].plant.power, p.events[1].plant.power, p.events[2].plant.mode], ["power", 6, -2, "rest"]); assert.ok(p.events[0].phase.color && p.events[1].phase.name === "Charge");
  assert.match(read("web/js/modules/sw.js"), /plantSections\(d, change/); assert.match(read("web/js/modules/sw.js"), /openPhases\(design, change/);
  const ui = read("web/js/modules/sw_plant_ui.js"); for (const w of [/data-sw-param/, /swp-row\$\{sure \? "" : " guess"\}/, /confirmAll/, /sketch\(n, v\.liquid === "present"\)/, /data-sw-plant-use/]) assert.match(ui, w);
  const mi = read("web/js/modules/sw_mission.js"); for (const w of [/"SoC"/, /"Puissance"/, /x\.tk\[q\]/, /e\.phase \? e\.phase\.color/]) assert.match(mi, w);
});

test("a default of the engine is a generic example : a project declares its own module, model and cycle in its data, and they win", async () => {
  const { BALANCE_DEFAULTS } = await import("../../web/js/sw/sw_balance.js");
  const { DUTY_CYCLE, dutyCycleOf } = await import("../../web/js/sw/sw_pack.js");
  const bare = { plant: { vmax: "v" } }, P0 = packStart(bare);
  assert.equal(P0.S.n, BALANCE_DEFAULTS.n, "with nothing declared, the example of the tool"); assert.equal(dutyCycleOf(bare), DUTY_CYCLE);
  const own = { plant: { vmax: "v", pack: { n: 4, spread: [0, 0.01, -0.01, 0.02] }, model: { values: { capCell: 5, np: 3 } }, cycle: [["Idle", 0.1, 2], ["Work", 1, 5]] } }, P = packStart(own);
  assert.equal(P.S.n, 4); assert.equal(P.soc.length, 4); assert.equal(P.S.capAh, 15, "the capacity follows the cell and the parallel count of the project");
  assert.deepEqual(dutyCycleOf(own), own.plant.cycle, "the project's own cycle of use");
});
