/* The ICD, the interface with the OEM (core/icd.js) : the example of the Rover ties to what the Rover has ; a line is an example until a person
   confirms it ; frozen under a letter, changed only by the next one ; the guide says what is missing and what no longer holds ; an answer of an
   AI never confirms ; it travels in the exchange package, read back exactly. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ICD_KINDS, icdOf, icdState, icdLinks, icdGuide, icdRows, addRow, setRow, copyRow, removeRow, freezeIcd, icdDoc, icdCheck, icdApply } from "../../web/js/core/icd.js";
import { roverIcd } from "../../web/js/demo/demo_rover_icd.js";
import { examplesIn, dropExample, asExample } from "../../web/js/core/examples.js";
import { moreKey, moreDoc, moreCheck, moreApply } from "../../web/js/core/ai_more.js";
import { aiTargetOf, stairOf } from "../../web/js/core/stairs.js";
import { exchangeFiles, valueOfDoc, contentHash } from "../../web/js/core/exchange.js";
import { readPackage, exchangePlan } from "../../web/js/core/exchange_read.js";
import { fromDwiz } from "../../web/js/core/dwiz.js";
import { ensureUids, isUid } from "../../web/js/core/uid.js";
import { skillsFor } from "../../web/js/skills/catalog.js";
import { rover } from "./exchange_fixture.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const withIcd = () => { const p = rover(); p.icd = asExample(roverIcd(), "roverIcd"); return p; };

test("the example of the Rover : every line ties to what the Rover has — its plate, its connectors and their nets, its requirements", () => {
  const p = withIcd(), I = icdOf(p);
  assert.ok(I.rows.length >= 10); assert.deepEqual([...new Set(I.rows.map((r) => r.kind))].sort(), Object.keys(ICD_KINDS).sort(), "every nature has a line");
  for (const r of I.rows) for (const l of icdLinks(p, r)) assert.ok(l.ok, `${r.id} : ${l.text}`);
  assert.ok(icdLinks(p, I.rows.find((r) => r.id === "ICD-004")).filter((l) => l.kind === "pin").length === 6, "the pinout of J2, pin by pin");
  assert.ok(I.rows.every((r) => !r.sure && r.source), "an example : every value to confirm, each with its source");
  assert.deepEqual(examplesIn(p).find((x) => x.kind === "icd"), { kind: "icd", id: "icd", name: "L'ICD", example: "roverIcd" });
  const q = withIcd(); assert.ok(dropExample(q, "icd", "icd").length); assert.equal(q.icd, undefined);
});

test("a broken link is said : a connector gone, a net that does not pass through the pin, a requirement absent", () => {
  const p = withIcd(); setRow(p, "ICD-011", { link: { board: "RVR-PCBA", ref: "J99", pins: [] } }); setRow(p, "ICD-003", { link: { board: "RVR-PCBA", ref: "J1", pins: [{ n: 1, signal: "BATT+", net: "GND" }] }, reqs: ["NOPE-1"] });
  const g = icdGuide(p), errs = g.filter((x) => x.level === "error").map((x) => x.text).join(" | ");
  assert.match(errs, /J99 : connecteur absent de RVR-PCBA/); assert.match(errs, /J1\.1 BATT\+ : le net GND ne passe pas par cette broche/); assert.match(errs, /NOPE-1 : exigence absente/);
  assert.ok(icdRows(p).some((r) => r[6].includes("✗ ")), "the report marks it");
});

test("add, change, copy born Off, remove ; frozen under a letter only once every line is confirmed ; the next change opens the next letter", () => {
  const p = { parts: [], assemblies: [] };
  const r = addRow(p, { kind: "power", title: "Entrée 24 V", value: "18 à 32", unit: "V" }); assert.equal(r.id, "ICD-001"); assert.equal(r.sure, false);
  assert.match(icdGuide(p).map((x) => x.text).join(" "), /d'où vient cette valeur/);
  const c = copyRow(p, "ICD-001"); assert.equal(c.id, "ICD-002"); assert.equal(c.off, true); assert.ok(removeRow(p, "ICD-002"));
  assert.equal(freezeIcd(p, { by: "JP" }).ok, false, "an example is not frozen"); setRow(p, "ICD-001", { sure: true, source: "Fiche OEM rév. 3, p. 12" });
  assert.equal(freezeIcd(p, {}).ok, false, "who freezes is said"); const f = freezeIcd(p, { by: "JP", when: "2026-12-05T12:00:00Z" }); assert.deepEqual([f.ok, f.rev], [true, "A"]);
  assert.equal(icdState(p).state, "frozen"); assert.equal(icdOf(p).rev, "B"); assert.ok((p.memory || []).some((e) => e.by === "Orbit" && /ICD rév\. A gelée/.test(e.title)), "the memory writes itself"); assert.equal(freezeIcd(p, { by: "JP" }).ok, false, "nothing changed : nothing to freeze");
  setRow(p, "ICD-001", { value: "18 à 36" }); const S = icdState(p); assert.equal(S.state, "changed"); assert.deepEqual(S.changed, ["ICD-001"]);
  assert.equal(icdOf(p).revisions[0].rows[0].value, "18 à 32", "a frozen revision never changes");
  assert.equal(freezeIcd(p, { by: "JP" }).rev, "B");
});

test("an answer of an AI : read, checked, its values back to confirm, the frozen revisions untouched ; the round trip of the ICD screen", () => {
  const p = withIcd(); for (const r of p.icd.rows) r.sure = true; freezeIcd(p, { by: "JP" });
  const d = icdDoc(p); assert.equal(d.dw, "icd/1"); assert.deepEqual(d.frozen, ["A"]);
  d.rows[0].value = "260 × 100 × 70"; d.rows.push({ id: "ICD-012", kind: "bus", title: "CAN", value: "500 kbit/s", sure: true });
  const chk = icdCheck(p, d); assert.ok(chk.some((x) => /ICD-012 : une réponse d'IA ne confirme pas/.test(x.text))); assert.ok(!chk.some((x) => x.severity === "block"));
  icdApply(p, d); const I = icdOf(p); assert.equal(I.rows.find((r) => r.id === "ICD-001").sure, false, "a changed value is an example again"); assert.equal(I.rows.find((r) => r.id === "ICD-002").sure, true, "an unchanged confirmed value stays");
  assert.equal(I.rows.find((r) => r.id === "ICD-012").sure, false); assert.equal(I.revisions.length, 1); assert.equal(I.revisions[0].rows[0].value, "258 × 100 × 70");
  assert.ok(icdCheck(p, { rows: [{ id: "X", kind: "nope" }] }).some((x) => x.severity === "block"));
  assert.deepEqual(moreKey("icd:all", p), { kind: "icd", of: "project", id: "icd" }); assert.equal(moreDoc(p, "icd:all").dw, "icd/1");
  const doc = moreDoc(p, "icd:all"); doc.rows[1].title = "Fixation revue"; assert.ok(!moreCheck(p, "icd:all", doc).some((x) => x.severity === "block")); moreApply(p, "icd:all", doc); assert.equal(icdOf(p).rows[1].title, "Fixation revue");
  assert.deepEqual(aiTargetOf("icd", [], p), { key: "icd:all", label: "l'ICD (interface avec l'OEM)" }); assert.equal(stairOf("icd", [], p).hash, "#/review");
});

test("the ICD in the exchange package : one line per line, one per pin, a uid each, read back exactly ; a line changed in the file comes back", () => {
  const p = withIcd(); ensureUids(p); assert.ok(p.icd.rows.every((r) => isUid(r.uid)));
  const { manifest, files } = exchangeFiles(p), l = manifest.artefacts.find((x) => x.key === "icd"); assert.equal(l.file, "icd/icd.dwiz");
  const text = files.find((f) => f.name === l.file).text; assert.match(text, /^line ICD-004 connector/m); assert.match(text, /^\s+pin 5 /m);
  assert.equal(contentHash("icd", valueOfDoc("icd", fromDwiz(text))), l.sha256);
  const d = fromDwiz(text); d.rows[4].value = "7,4 nominal, 6,4 à 8,4"; const F = files.map((f) => (f.name === l.file ? { name: f.name, text: (() => { return JSON.stringify(d); })() } : f));
  const back = F.map((f) => (f.name === l.file ? { name: "icd/icd.json", text: f.text } : f)); const pl = exchangePlan(p, readPackage(back));
  assert.equal(pl.rows.find((r) => r.key === "icd").group, "apply", "a file of the package may also come back as JSON");
});

test("wiring : the tile 5 of Produit, after the report, a step up, the « IA » target, its skill, the report, the glossary, the format, the example button", () => {
  assert.match(read("web/js/core/app.js"), /keys: \["dfx", "dfe", "review", "report", "icd", "program", "history"/); assert.match(read("web/js/main.js"), /import "\.\/modules\/icd\.js";/);
  assert.ok(skillsFor("icd").some((s) => s.id === "requirements")); assert.match(read("web/js/modules/report.js"), /icdRows\(store\.project\)/);
  assert.match(read("web/js/core/terms.js"), /ICD_KINDS/); assert.match(read("web/js/core/dwiz_names.js"), /icd: \{ fr|, icd(, program)? \};/);
  const m = read("web/js/modules/icd.js"); assert.match(m, /class: "studio" \}, left/); assert.match(m, /asExample\(roverIcd\(\), "roverIcd"\)/); assert.match(m, /freezeIcd/);
  assert.match(m, /stepSpec\(text, f\.name\)/); assert.match(m, /setRow\(x, r\.id, \{ link: \{ \.\.\.L, part: spec\.id \} \}\)/, "the envelope of the OEM : imported and tied to its line in one step");
});
