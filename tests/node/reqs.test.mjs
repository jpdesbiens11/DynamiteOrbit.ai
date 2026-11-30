/* The requirements of the product for every discipline (demande de JP, 25 novembre 2026 : « une page Exigences 1. dans Mécanique et
   Électronique… concevoir avec l'IA à partir des requis de DynamiteAgile, au format de DynamiteAgile »).   node --test tests/node/reqs.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { AGILE_COLUMNS, readAgile, makeReqs, forDiscipline, parentsOf, keyOf, toAgileCsv, reqsGuide, designPrompt, proposeAlloc } from "../../web/js/core/reqs.js";
import { NAV } from "../../web/js/core/app.js";

const csv = readFileSync(new URL("../../web/examples/exemple_exigences_rover.csv", import.meta.url), "utf8");

test("the export of DynamiteAgile is read as it is : every column, in its order, a « ; » inside a cell stays text", () => {
  const r = readAgile(csv); assert.ok(r.ok); assert.deepEqual(r.list.head, AGILE_COLUMNS, "the format of reference");
  assert.equal(r.list.rows.length, 33); const x = r.list.rows.find((z) => z.key === "DEMO2-47"); assert.equal(x.acceptance_criteria, "Fonctionne après 6 chutes ; aucune pièce détachée."); assert.equal(x.test_ref, "TST-MEC-05");
  assert.ok(r.list.rows.every((z) => /^\d{4}-/.test(z.updated_at)), "no row shifted"); assert.equal(readAgile("a,b\n1,2").ok, false);
});

test("each requirement goes to the disciplines that carry it : said by the list, otherwise proposed and to confirm ; a need is the why", () => {
  const R = makeReqs(readAgile(csv).list), M = forDiscipline(R, "mech"), E = forDiscipline(R, "elec");
  assert.ok(M.reqs.some((r) => r.key === "DEMO2-47"), "the drop test : mechanical"); assert.ok(E.reqs.some((r) => r.key === "DEMO2-43"), "the battery voltage : electronics");
  assert.ok(M.needs.length && M.needs.every((n) => n.kind === "Need")); assert.ok(Object.values(R.alloc).every((a) => !a.sure), "nothing said by the list : all proposed");
  assert.deepEqual(parentsOf(R, R.rows.find((r) => r.key === "DEMO2-47")).map(keyOf), ["DEMO2-21", "DEMO2-24"], "DEMO-21 read as DEMO2-21 : the export renumbered");
  assert.deepEqual(proposeAlloc({ allocation: "Software", statement: "chute" }), { mech: false, elec: false, sw: true, said: true }, "what the list says wins");
  assert.ok(reqsGuide(R, "mech").some((g) => g.level === "warn" && /confirmez/.test(g.text))); assert.equal(reqsGuide(null, "mech")[0].level, "todo");
});

test("back to DynamiteAgile : the same columns, the allocation filled ; the prompt designs from the requirements and cites their keys", () => {
  const R = makeReqs(readAgile(csv).list), back = readAgile(toAgileCsv(R)).list;
  assert.deepEqual(back.head, AGILE_COLUMNS); assert.equal(back.rows.length, 33); assert.match(back.rows.find((r) => r.key === "DEMO2-47").allocation, /Mechanical/);
  for (const k of AGILE_COLUMNS) if (k !== "allocation") assert.equal(back.rows[20][k], R.rows[20][k], k);
  const P = designPrompt(R, "elec", { name: "Rover" }); assert.match(P, /DEMO2-43/); assert.match(P, /```json```|bloc ```json```/); assert.match(P, /EXEMPLE/);
});

test("the page is the first tile of Mécanique and of Électronique", () => {
  assert.equal(NAV.find((g) => g.id === "mech").keys[0], "mreq"); assert.equal(NAV.find((g) => g.id === "elec").keys[0], "ereq");
  const m = readFileSync(new URL("../../web/js/modules/reqs_page.js", import.meta.url), "utf8"); assert.match(m, /key: "mreq"/); assert.match(m, /key: "ereq"/); assert.match(readFileSync(new URL("../../web/js/main.js", import.meta.url), "utf8"), /reqs_page\.js/);
});

test("the example travels with the site : its file is not ignored by git (a « data/ » folder is)", () => {
  const f = fileURLToPath(new URL("../../web/examples/exemple_exigences_rover.csv", import.meta.url));
  let ignored = true; try { execFileSync("git", ["check-ignore", "-q", f], { stdio: "ignore" }); } catch (e) { ignored = e.status === 0; }
  assert.equal(ignored, false, "git check-ignore : the example is published");
});

/* ---------- a list in draft (JP, 27 novembre 2026 : « une section requis à chacune des branches… la même base des trois métiers… je vais loader en
   mode brouillon au début ; après, des itérations dans DynamiteAgile ; une fois terminés, on les exporte, on les ramène ») ---------- */
import { stageOf, maturityOf, hasTbd, mergePlan, mergeReqs, isNeed, DISCIPLINES } from "../../web/js/core/reqs.js";
import { agileReqs } from "../../web/js/sw/sw_req_import.js";

/* the vocabulary Goldmine accepts (DynamiteAgile, modules/agile/goldmine.py) and the Test Base every Space starts with (modules/testing/data_tests.py) */
const AGILE = { category: ["Functional", "Performance", "Interface", "Environmental", "Safety", "Personnel Safety", "Standard / Regulatory"],
  lifecycle: ["Design", "Cost (DTC)", "Part Manufacturing (DFM)", "Assembly (DFA)", "Test & Verification (DFT)", "Transport & Storage", "Installation & Integration", "Operation (Use)", "Maintenance & Repair", "Appearance & Appeal", "Second Life", "End of Life (Disassembly, Recycling)"],
  stakeholder: ["Customer / Buyer", "End User", "Standards Body / Regulator", "Integrator / Distributor", "Production / Assemblers", "Maintenance & Repair", "Logistics", "Recycling / End of Life", "Marketing / Sales", "Project Management", "Health & Safety"],
  source: ["Customer", "Standard", "Internal", "Derived"] };
const TESTS = new Set(["TST-FUN-01", "TST-FUN-02", "TST-FUN-03", "TST-ELE-01", "TST-ELE-02", "TST-ELE-03", "TST-ELE-04", "TST-ELE-05", "TST-ELE-06", "TST-EMC-01", "TST-EMC-02", "TST-EMC-03", "TST-EMC-04", "TST-THR-01", "TST-ENV-01", "TST-ENV-02", "TST-ENV-03",
  "TST-IP-01", "TST-IP-02", "TST-MEC-01", "TST-MEC-02", "TST-MEC-03", "TST-LIF-01", "TST-LIF-02", "TST-MAT-01", "TST-MAT-02", "TST-SW-01", "TST-USA-01", "TST-PRD-01", "TST-VER-01", "TST-VER-02", "TST-VER-03", "TST-VER-04", "TST-CUS-01"]);

test("a list leaves the product : « Retirer la liste… », « Retirer l'exemple » for the Rover — one undoable step, the page empty again (JP, 30 novembre 2026)", () => {
  const m = readFileSync(new URL("../../web/js/modules/reqs_page.js", import.meta.url), "utf8");
  assert.match(m, /"Retirer l'exemple" : "Retirer la liste…"/); assert.match(m, /store\.commit\([^;]*\(p\) => \{ delete p\.reqs; \}\)/); assert.match(m, /confirmBox\(/);
  assert.match(m, /readText\(await \(await fetch\(ROVER\)\)\.text\(\), "exemple_exigences_rover\.csv", "rover"\)/, "the Rover is loaded as an example, marked so");
  assert.match(m, /if \(example\) p\.reqs\.example = example/); assert.match(m, /data-rq-example/);
  const p = { reqs: makeReqs(readAgile(csv).list, "exemple_exigences_rover.csv", "2026-11-30T12:00:00Z") }; p.reqs.example = "rover"; delete p.reqs;
  assert.equal(p.reqs, undefined);
});
