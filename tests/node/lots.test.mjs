/* The work packages (core/lots.js) : the example of the Rover holds — its artefacts, its slice of the ICD and of the requirements exist, its budgets
   fit the program charter ; a lot is ready when its inputs are complete ; the brief of its 📐 DSG session carries everything ; the integration is
   ticked by a person, never by an AI ; the lean gates and the measures ; it travels in the exchange package, read back exactly. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOT_STATES, lotsOf, addLot, setLot, copyLot, removeLot, tickCheck, tickGate, lotLinks, lotSkillIds, readiness, integrationChecks, allocated, lotBrief, sessionTitle,
  milestones, measures, lotsGuide, lotRows, lotsDoc, lotsCheck, lotsApply } from "../../web/js/core/lots.js";
import { roverLots } from "../../web/js/demo/demo_rover_lots.js";
import { roverIcd } from "../../web/js/demo/demo_rover_icd.js";
import { roverProgram } from "../../web/js/demo/demo_rover_program.js";
import { roverSources } from "../../web/js/demo/demo_rover_sources.js";
import { programGuide, programMargins, freezeProgram } from "../../web/js/core/program.js";
import { freezeIcd } from "../../web/js/core/icd.js";
import { aiBlock } from "../../web/js/core/memory.js";
import { examplesIn, dropExample, asExample } from "../../web/js/core/examples.js";
import { moreKey, moreDoc, moreApply } from "../../web/js/core/ai_more.js";
import { aiTargetOf, stairOf } from "../../web/js/core/stairs.js";
import { exchangeFiles, valueOfDoc, contentHash } from "../../web/js/core/exchange.js";
import { fromDwiz } from "../../web/js/core/dwiz.js";
import { ensureUids, isUid } from "../../web/js/core/uid.js";
import { skillsFor } from "../../web/js/skills/catalog.js";
import { rover } from "./exchange_fixture.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const withAll = () => { const p = rover(); p.icd = asExample(roverIcd(), "roverIcd"); p.program = asExample(roverProgram(), "roverProgram"); p.sources = asExample(roverSources(), "roverSources"); p.lots = asExample(roverLots(), "roverLots"); return p; };

test("the example of the Rover : every lot ties to what the Rover has, its budgets fit the charter, every state of the board is used", () => {
  const p = withAll(), L = lotsOf(p);
  for (const r of L.rows) for (const l of lotLinks(p, r)) assert.ok(l.ok, `${r.id} : ${l.text}`);
  assert.ok(!lotsGuide(p).some((x) => x.level === "error"), JSON.stringify(lotsGuide(p)));
  assert.deepEqual([...new Set(L.rows.map((r) => r.state))].sort(), Object.keys(LOT_STATES).filter((s) => s !== "done").sort());
  const al = allocated(p); assert.ok(Math.abs(al.mass - 2.28) < 1e-9 && al.cost === 235 && al.power === 25 && al.thermal === 6);
  const m = programMargins(p, { allocated: al }); assert.ok(m.every((x) => x.allocated <= x.limit), "the lots share no more than the charter");
  assert.ok(!programGuide(p, { margins: m }).some((x) => /les lots se partagent/.test(x.text)));
  assert.deepEqual(lotSkillIds(p, L.rows[1]).slice(0, 4), ["pcba-circuit", "pcba-layout", "pcb-fab", "pcba-assembly"], "a board : its topics, then its processes");
  assert.deepEqual(examplesIn(p).find((x) => x.kind === "lots"), { kind: "lots", id: "lots", name: "Les lots de travail", example: "roverLots" });
  const q = withAll(); assert.ok(dropExample(q, "lots", "lots").length); assert.equal(q.lots, undefined);
});

test("a lot : added in the backlog, ready when its inputs are complete ; a broken link, a lot past the backlog without inputs, budgets over the charter said", () => {
  const p = withAll(), r = addLot(p, { title: "Câblage" }); assert.deepEqual([r.id, r.state, r.owner.kind], ["WP-05", "backlog", "human"]);
  assert.ok(readiness(p, r).some((x) => !x.ok)); setLot(p, r.id, { state: "doing" }); assert.ok(lotsGuide(p).some((x) => x.id === "WP-05" && /sans ses artéfacts, son responsable/.test(x.text)));
  setLot(p, r.id, { artefacts: ["part:RVR-2211-01", "part:NOPE"], owner: { kind: "claude", who: "Session" }, reqs: "DEMO2-35", accept: [{ text: "Fuite", op: "=", value: "0", unit: "" }], budgets: { mass: "0,5" } });
  assert.equal(lotsOf(p).rows.at(-1).budgets.mass, 0.5); assert.ok(lotsGuide(p).some((x) => x.level === "error" && /part:NOPE : artéfact absent/.test(x.text)));
  assert.ok(lotsGuide(p).some((x) => x.level === "error" && /Mass budget : les lots se partagent 2,78 kg/.test(x.text)), "over the charter");
  setLot(p, r.id, { artefacts: ["part:RVR-2211-01"] }); assert.ok(readiness(p, lotsOf(p).rows.at(-1)).every((x) => x.ok));
  const c = copyLot(p, r.id); assert.deepEqual([c.off, c.state, c.checks], [true, "backlog", undefined]); assert.ok(removeLot(p, c.id));
});

test("the brief of the 📐 DSG session : its title, its inputs, the charter, its skills, the memory and the sources, how to give the work back", () => {
  const p = withAll(), b = lotBrief(p, "WP-02", { skillsText: "## Les règles du métier (skills)\n\n- PCB-19 …", memory: aiBlock(p), when: "2026-12-06" });
  assert.equal(sessionTitle(p, roverLots().rows[1], "2026-12-06"), "📐 DSG 12-06 · Rover · WP-02 Carte d'interface");
  for (const s of ["ICD-004", "DEMO2-31", "C2 — Coupure de la traction", "≤ 0,8 s", "PRG-001 Target cost", "PRG-001", "PCB-19", "SOURCES DU PROJET", "tools/mate.mjs", "--branch \"Lot WP-02 — Carte d'interface\"", "Isolation", "Table du labo", "DFE", "Depuis Drive"]) assert.ok(b.includes(s), s);
  assert.doesNotMatch(b, /ICD-008/, "only its slice of the ICD"); assert.doesNotMatch(b, /Campagne HIL/, "no software in this lot : no HIL campaign to check");
  assert.match(lotBrief(p, "WP-03"), /Campagne HIL/); assert.match(lotBrief(p, "WP-03"), /charge-les \(`\.claude\/skills\/`\)/, "without the loaded skills, the brief names them");
});

test("the integration and the gates are ticked by a person ; an answer of an AI never ticks ; the lean gates read the project ; the measures", () => {
  const p = withAll(); const C = integrationChecks(p, lotsOf(p).rows[1]); assert.deepEqual(C.slice(0, 5).map((c) => c.id), ["merge", "disturb", "isolation", "lab", "dfe"]);
  tickCheck(p, "WP-02", "merge", { by: "JP", at: "2026-12-06" }); setLot(p, "WP-02", { state: "done" }); assert.ok(lotsGuide(p).some((x) => /WP-02 est « Intégré » avec \d+ vérifications/.test(x.text)));
  let M = milestones(p); assert.deepEqual(M.map((m) => m.ok), [false, false, false, false, false, false]); assert.match(M[0].how, /l'ICD n'est pas gelée/);
  for (const r of p.icd.rows) r.sure = true; freezeIcd(p, { by: "JP" }); for (const r of p.program.rows) r.sure = true; freezeProgram(p, { by: "JP" }); tickGate(p, "samples", { by: "JP", at: "2026-12-20" });
  M = milestones(p); assert.deepEqual(M.map((m) => m.ok), [true, true, false, true, false, false]); assert.deepEqual(M[3].tick, { by: "JP", at: "2026-12-20" });
  const d = lotsDoc(p); d.rows[1].checks = { merge: { by: "IA" }, hil: { by: "IA" } }; d.rows[0].title = "Plateau v2"; assert.ok(lotsCheck(p, d).some((x) => /ne coche pas/.test(x.text)));
  lotsApply(p, d); assert.deepEqual(Object.keys(lotsOf(p).rows[1].checks), ["merge"], "a person's ticks stay hers"); assert.equal(lotsOf(p).rows[0].title, "Plateau v2"); assert.ok(lotsOf(p).gates.samples);
  const ms = measures(p, { skills: [{ id: "a" }, { id: "b" }], mustOf: () => ({ must: 4, checked: 3 }) }); assert.deepEqual(ms.find((m) => m.id === "must"), { id: "must", label: "MUST tenus par l'outil", value: 6, of: 8, text: "règles MUST des skills des lots que l'outil vérifie lui-même" });
  assert.ok(ms.find((m) => m.id === "oracles").of > 0); assert.ok(ms.some((m) => m.id === "iter:WP-01"));
  assert.deepEqual(moreKey("lots:all", p), { kind: "lots", of: "project", id: "lots" }); const doc = moreDoc(p, "lots:all"); doc.rows[3].goal = "Rouler 30 min"; moreApply(p, "lots:all", doc); assert.equal(lotsOf(p).rows[3].goal, "Rouler 30 min");
  assert.deepEqual(aiTargetOf("lots", [], p), { key: "lots:all", label: "les lots de travail" }); assert.equal(stairOf("lots", [], p).hash, "#/review");
  assert.equal(lotRows(p)[1][2], "Intégré et revu");
});

test("in the exchange package : its file, a uid per lot, read back exactly", () => {
  const p = withAll(); ensureUids(p); assert.ok(p.lots.rows.every((r) => isUid(r.uid)));
  const { manifest, files } = exchangeFiles(p), l = manifest.artefacts.find((x) => x.key === "lots"); assert.equal(l.file, "programme/lots.dwiz");
  const text = files.find((f) => f.name === l.file).text; assert.match(text, /^lot WP-02 review/m); assert.match(text, /^\s+criterion C1 /m); assert.equal(contentHash("lots", valueOfDoc("lots", fromDwiz(text))), l.sha256);
});

test("wiring : the tab Lots of the tile Programme, its skill, the report, the glossary, the format", () => {
  assert.match(read("web/js/main.js"), /import "\.\/modules\/lots\.js";/); assert.ok(skillsFor("lots").some((s) => s.id === "co-design"));
  assert.match(read("web/js/modules/report.js"), /lotRows\(store\.project\)/); assert.match(read("web/js/core/terms.js"), /LOT_STATES/); assert.match(read("web/js/core/format_ref.js"), /lots\/1/);
  const m = read("web/js/modules/lots.js"); assert.match(m, /programTabs\("lots"\)/); assert.match(m, /lotBrief\(p, r\.id, \{ skillsText, memory: aiBlock\(p\), point: /); assert.match(m, /briefNeedsPoint\(store\.project\)/); assert.match(m, /class: "studio" \}, left/);
});
