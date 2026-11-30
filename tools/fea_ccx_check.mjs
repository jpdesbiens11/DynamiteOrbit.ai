/* DynamiteOrbit.ai — the validation examples of the Simulation replayed in CalculiX, the free code, at the same mesh (demande de JP,
   28 novembre 2026 : « compare results with the same mesh size… that would confirm that our Orbit FEA solver is well tuned »).
   For each example (analysis/fea/bench.js) : Orbit solves it, its CalculiX deck is written (analysis/fea/deck_ccx.js), ccx runs it, and the
   two are compared — the largest displacement, the largest and the smallest temperature of the nodes, and the sums of RF on the held nodes, direction by direction.
   Not part of the application and not run by the tests : it needs CalculiX (`ccx` on the PATH ; Debian / Ubuntu : apt-get install calculix-ccx).
     node tools/fea_ccx_check.mjs [output folder]
   It prints one line per example and exits with 1 when a gap is above 0,01 %. See docs/SIMULATION.md (§ 5 quater). */
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BENCHES, benchPart, studyMaterial } from "../web/js/analysis/fea/bench.js";
import { buildModel, solveStructure, solveThermal } from "../web/js/analysis/fea/index.js";
import { reduceModel, cutSetup } from "../web/js/analysis/fea/symmetry.js";
import { deckData } from "../web/js/analysis/fea/deck.js";
import { ccxDeck } from "../web/js/analysis/fea/deck_ccx.js";
import { boxMesh } from "../web/js/analysis/validation_fea.js";

const dir = process.argv[2] || join(tmpdir(), "orbit_ccx"); mkdirSync(dir, { recursive: true });
const DIRS = { "+X": [1, 0, 0], "-X": [-1, 0, 0], "+Y": [0, 1, 0], "-Y": [0, -1, 0], "+Z": [0, 0, 1], "-Z": [0, 0, -1] }, face = (k) => ({ face: k.replace("face:", "") });
/** The case of an example as the screen gives it to the worker, and what Orbit finds. */
function orbit(b) {
  const made = benchPart(b.id), c = made.case, cuts = c.cuts || [], whole = buildModel({ bodies: [{ name: b.short, ...boxMesh(0, 0, 0, ...made.part.features[0].size), material: studyMaterial(made.part) }], h: c.h, planes: cuts }), model = reduceModel(whole, cuts);
  const fixed = (c.fixed || []).map((x) => (typeof x === "string" ? face(x) : { region: face(x.region), dofs: x.dofs }));
  if (c.kind === "thermal") { const load = { power: c.power.map((x) => ({ region: face(x.region), P: x.P })), fixedT: c.fixedT.map((x) => ({ region: face(x.region), T: x.T })), convection: c.conv.on ? [{ region: "exterior", h: c.conv.h, Tamb: c.conv.Tamb }] : [] }; return { model, load, kind: c.kind, r: solveThermal(model, cutSetup(model, load, "thermal")) }; }
  if (c.kind === "thermo") { const load = { fixed, loads: [], Tref: c.thermo.Tref, thermal: { uniform: c.thermo.T } }; return { model, load, kind: c.kind, r: solveStructure(model, cutSetup(model, { fixed, loads: [], thermal: { T: c.thermo.T, Tref: c.thermo.Tref } }, "structure")) }; }
  const load = { fixed, loads: c.loads.map((l) => (l.mode === "pressure" ? { region: face(l.region), pressure: l.p } : { region: face(l.region), force: DIRS[l.dir].map((v) => v * l.F) })) };
  return { model, load, kind: c.kind, r: solveStructure(model, cutSetup(model, load, "structure")) };
}
/** The blocks of a CalculiX .dat file : { "displacements": [[node, ux, uy, uz]], "temperatures": [[node, T]], "total force NFIXX": [[fx, fy, fz]] … } */
function datBlocks(text) {
  const out = {}; let cur = null;
  for (const line of text.split("\n")) {
    const m = /^\s*(displacements|temperatures|total force)\b.*?(?:for set (\w+))?/.exec(line);
    if (m && /for set/.test(line)) { cur = m[1] === "total force" ? `total force ${/for set (\w+)/.exec(line)[1]}` : m[1]; out[cur] = []; continue; }
    if (cur && line.trim()) { const v = line.trim().split(/\s+/).map(Number); if (v.every(Number.isFinite)) out[cur].push(v); else cur = null; }
  }
  return out;
}
let worst = 0;
for (const b of BENCHES) {
  const o = orbit(b), d = deckData(o.model, o.kind, o.load, { name: b.id, result: o.r });
  writeFileSync(join(dir, `${b.id}.inp`), ccxDeck(d).replace("*END STEP", o.kind === "thermal" ? "*END STEP" : "*NODE PRINT, NSET=NALL\nU\n*END STEP"));
  execFileSync("ccx", ["-i", b.id], { cwd: dir, stdio: "ignore" });
  const dat = datBlocks(readFileSync(join(dir, `${b.id}.dat`), "utf8")), rel = (a, x) => (Math.abs(x) > 1e-12 ? (a - x) / Math.abs(x) : a - x);
  if (o.kind === "thermal") {
    const T = dat.temperatures.map((r) => r[1]), hi = rel(Math.max(...T), o.r.maxT.value), lo = rel(Math.min(...T), o.r.minT.value); worst = Math.max(worst, Math.abs(hi), Math.abs(lo));      // the fin is read at its coldest node, its tip
    console.log(`${b.id.padEnd(16)} T max : Orbit ${o.r.maxT.value.toFixed(5)} °C · CalculiX ${Math.max(...T).toFixed(5)} °C · écart ${(100 * hi).toFixed(4)} % | T min : Orbit ${o.r.minT.value.toFixed(5)} °C · CalculiX ${Math.min(...T).toFixed(5)} °C · écart ${(100 * lo).toFixed(4)} %`);
  } else {
    const U = Math.max(...dat.displacements.map((r) => Math.hypot(r[1], r[2], r[3]))), gap = rel(U, o.r.maxU.value); worst = Math.max(worst, Math.abs(gap));
    const rf = [0, 1, 2].map((k) => { const t = dat[`total force NFIX${"XYZ"[k]}`]; return t ? t[0][k] : null; }), want = d.heldKu;
    console.log(`${b.id.padEnd(16)} U max : Orbit ${o.r.maxU.value.toPrecision(7)} mm · CalculiX ${U.toPrecision(7)} mm · écart ${(100 * gap).toFixed(4)} % | RF (X, Y, Z) : CalculiX ${rf.map((v) => (v === null ? "—" : v.toFixed(3))).join(", ")} · Orbit K u ${want.map((v) => v.toFixed(3)).join(", ")}`);
  }
}
console.log(`Plus grand écart : ${(100 * worst).toFixed(5)} % — fichiers dans ${dir}`);
process.exit(worst > 1e-4 ? 1 : 0);
