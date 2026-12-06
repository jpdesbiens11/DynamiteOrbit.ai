/* The program charter (core/program.js) : the example of the Rover ties to its requirements ; a line is an example until a person confirms it ;
   frozen under a letter like the ICD ; each budget read against the product — the mass from the kernel's masses, the cost of the boards by the
   prices of their library ; an answer of an AI never confirms ; it travels in the exchange package, read back exactly. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROGRAM_KINDS, BUDGETS, programOf, programState, programGuide, programRows, programMargins, programBlock, productMass, productCost,
  addProgramRow, setProgramRow, copyProgramRow, removeProgramRow, freezeProgram, programDoc, programCheck, programApply } from "../../web/js/core/program.js";
import { roverProgram } from "../../web/js/demo/demo_rover_program.js";
import { examplesIn, dropExample, asExample } from "../../web/js/core/examples.js";
import { moreKey, moreDoc, moreCheck, moreApply } from "../../web/js/core/ai_more.js";
import { aiTargetOf, stairOf } from "../../web/js/core/stairs.js";
import { exchangeFiles, valueOfDoc, contentHash } from "../../web/js/core/exchange.js";
import { readPackage, exchangePlan, applyExchange } from "../../web/js/core/exchange_read.js";
import { fromDwiz, toDwiz } from "../../web/js/core/dwiz.js";
import { ensureUids, isUid } from "../../web/js/core/uid.js";
import { skillsFor } from "../../web/js/skills/catalog.js";
import { scopeOf } from "../../web/js/core/lca.js";
import { rover } from "./exchange_fixture.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const withProgram = () => { const p = rover(); p.program = asExample(roverProgram(), "roverProgram"); return p; };

test("the example of the Rover : every nature has a line, every line its source and its requirements found, every budget a limit", () => {
  const p = withProgram(), I = programOf(p);
  assert.deepEqual([...new Set(I.rows.map((r) => r.kind))].sort(), Object.keys(PROGRAM_KINDS).sort(), "every nature has a line");
  assert.ok(I.rows.every((r) => !r.sure && r.source), "an example : every value to confirm, each with its source");
  for (const B of BUDGETS) assert.ok(I.rows.some((r) => r.kind === B.kind && Number.isFinite(r.limit)), `${B.id} has its limit`);
  assert.ok(!programGuide(p).some((x) => x.level === "error"), "every requirement it cites exists");
  assert.deepEqual(examplesIn(p).find((x) => x.kind === "program"), { kind: "program", id: "program", name: "Le cadre de programme", example: "roverProgram" });
  const q = withProgram(); assert.ok(dropExample(q, "program", "program").length); assert.equal(q.program, undefined);
  assert.match(programBlock(p), /PRG-001 Target cost .*budget ≤ 250 \$.*\[EXEMPLE, à confirmer\]/);
});

test("the margins : the mass from the kernel's masses, the cost of the boards, what is not read said ; the work packages over a budget said", () => {
  const p = withProgram(), sc = scopeOf(p), masses = Object.fromEntries([...sc.counts.keys()].map((id) => [id, { g: 100 }]));
  const M = productMass(p, masses), n = [...sc.counts.values()].reduce((s, x) => s + x, 0); assert.ok(M.kg > 0 && M.missing.length === 0);
  assert.ok(Math.abs(M.kg - (n * 100) / 1000) < 1e-9 || M.kg < (n * 100) / 1000 + 1, "parts × count");
  const C = productCost({ boards: [{ id: "B1", parts: [{ ref: "R1", comp: "R-0603" }, { ref: "R2", comp: "R-0603" }], nets: [] }] }); assert.ok(C.cost > 0, "a resistor of the library has its price");
  const m = programMargins(p, { measured: { mass: { value: 2.4 } }, allocated: { power: 30 } }), mass = m.find((x) => x.id === "mass"), power = m.find((x) => x.id === "power"), heat = m.find((x) => x.id === "thermal");
  assert.equal(mass.state, "tight"); assert.ok(Math.abs(mass.margin - 0.1) < 1e-9); assert.equal(heat.state, "unread"); assert.match(heat.how, /ne se lit pas du produit/);
  const g = programGuide(p, { margins: m }); assert.ok(g.some((x) => /Mass budget : il reste 0,1 kg/.test(x.text))); assert.ok(g.some((x) => x.level === "error" && /les lots se partagent 30 W/.test(x.text)), String(power.allocated));
  assert.equal(programMargins(p, { measured: { mass: { value: 3 } } }).find((x) => x.id === "mass").state, "over");
});

test("add, change, copy born Off, remove ; a budget has a limit in numbers ; frozen only once confirmed ; the next change opens the next letter", () => {
  const p = { parts: [], assemblies: [] };
  const r = addProgramRow(p, { kind: "mass", title: "Masse" }); assert.equal(r.id, "PRG-001"); assert.equal(r.unit, "kg"); assert.equal(r.sure, false);
  assert.match(programGuide(p).map((x) => x.text).join(" "), /un budget a une limite en nombre/); setProgramRow(p, "PRG-001", { limit: "2,5" }); assert.equal(programOf(p).rows[0].limit, 2.5);
  const c = copyProgramRow(p, "PRG-001"); assert.equal(c.off, true); assert.ok(removeProgramRow(p, c.id));
  assert.equal(freezeProgram(p, { by: "JP" }).ok, false, "an example is not frozen"); setProgramRow(p, "PRG-001", { sure: true, source: "Plan d'affaires rév. 2" });
  assert.equal(freezeProgram(p, {}).ok, false, "who freezes is said"); const f = freezeProgram(p, { by: "JP", when: "2026-12-06T12:00:00Z" }); assert.deepEqual([f.ok, f.rev], [true, "A"]);
  assert.equal(programState(p).state, "frozen"); assert.ok((p.memory || []).some((e) => e.by === "Orbit" && /Cadre de programme rév\. A gelé/.test(e.title)), "the memory writes itself");
  setProgramRow(p, "PRG-001", { limit: 2.2 }); assert.equal(programState(p).state, "changed"); assert.equal(programOf(p).revisions[0].rows[0].limit, 2.5, "a frozen revision never changes");
  assert.equal(freezeProgram(p, { by: "JP" }).rev, "B"); assert.ok(programRows(p)[0][3].includes("≤ 2,2"));
});

test("an answer of an AI : read, checked, its values back to confirm, the frozen revisions untouched ; the « IA » button of the screen", () => {
  const p = withProgram(); for (const r of p.program.rows) r.sure = true; freezeProgram(p, { by: "JP" });
  const d = programDoc(p); assert.equal(d.dw, "program/1"); d.rows[0].limit = 230; d.rows.push({ id: "PRG-011", kind: "volume", title: "Deuxième cours", value: "24", sure: true });
  const chk = programCheck(p, d); assert.ok(chk.some((x) => /PRG-001 : une réponse d'IA ne confirme pas/.test(x.text))); assert.ok(!chk.some((x) => x.severity === "block"));
  programApply(p, d); const I = programOf(p); assert.equal(I.rows[0].sure, false, "a changed limit is an example again"); assert.equal(I.rows[1].sure, true); assert.equal(I.rows.at(-1).sure, false); assert.equal(I.revisions[0].rows[0].limit, 250);
  assert.ok(programCheck(p, { rows: [{ id: "X", kind: "nope" }, { id: "Y", kind: "mass", limit: "lourd" }] }).filter((x) => x.severity === "block").length === 2);
  assert.deepEqual(moreKey("program:all", p), { kind: "program", of: "project", id: "program" }); const doc = moreDoc(p, "program:all"); doc.rows[2].title = "Plaque revue";
  assert.ok(!moreCheck(p, "program:all", doc).some((x) => x.severity === "block")); moreApply(p, "program:all", doc); assert.equal(programOf(p).rows[2].title, "Plaque revue");
  assert.deepEqual(aiTargetOf("program", [], p), { key: "program:all", label: "le cadre de programme" }); assert.equal(stairOf("program", [], p).hash, "#/review");
});

test("in the exchange package : one file, one line per line, a uid each, read back exactly ; a limit changed in the file comes back", () => {
  const p = withProgram(); ensureUids(p); assert.ok(p.program.rows.every((r) => isUid(r.uid)));
  const { manifest, files } = exchangeFiles(p), l = manifest.artefacts.find((x) => x.key === "program"); assert.equal(l.file, "programme/cadre.dwiz");
  const text = files.find((f) => f.name === l.file).text; assert.match(text, /^line PRG-008 mass/m);
  assert.equal(contentHash("program", valueOfDoc("program", fromDwiz(text))), l.sha256);
  const d = fromDwiz(text); d.rows[7].limit = 2.2; const back = files.map((f) => (f.name === l.file ? { name: f.name, text: toDwiz(d) } : f));
  const pl = exchangePlan(p, readPackage(back)), row = pl.rows.find((r) => r.key === "program"); assert.equal(row.group, "apply");
  const q = JSON.parse(JSON.stringify(p)); applyExchange(q, pl, readPackage(back), { choices: {}, when: "2026-12-06T12:00:00Z" }); assert.equal(programOf(q).rows[7].limit, 2.2);
});

test("wiring : the tile after the ICD in Produit, its tabs, the step up, its skill, the report, the glossary, the format, the example button", () => {
  assert.match(read("web/js/core/app.js"), /"icd", "program", "history"/); assert.match(read("web/js/main.js"), /import "\.\/modules\/program\.js";/);
  assert.ok(skillsFor("program").some((s) => s.id === "design-review")); assert.match(read("web/js/modules/report.js"), /programRows\(store\.project\)/);
  assert.match(read("web/js/core/terms.js"), /PROGRAM_KINDS/); assert.match(read("web/js/core/dwiz_names.js"), /icd, program/); assert.match(read("web/js/core/format_ref.js"), /program\/1/);
  const m = read("web/js/modules/program.js"); assert.match(m, /class: "studio" \}, left/); assert.match(m, /asExample\(roverProgram\(\), "roverProgram"\)/); assert.match(m, /freezeProgram/); assert.match(m, /programTabs\("program"\)/);
});
