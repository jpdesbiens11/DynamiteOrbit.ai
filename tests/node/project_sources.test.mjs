/* The library of sources of a project (core/project_sources.js) : each source says how it was read, by whom, when ; what cites it is found by
   its id or its reference ; a cited id the library does not hold is said ; every AI request carries what the project has read (aiBlock) ; an
   answer of an AI never says a source was read ; it travels in the exchange package, read back exactly ; a file is cited, never copied. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SOURCE_KINDS, sourcesOf, addSource, setSource, copySource, removeSource, sourceCites, danglingCites, sourcesGuide, sourceRows, sourcesBlock,
  sourcesDoc, sourcesCheck, sourcesApply } from "../../web/js/core/project_sources.js";
import { roverSources } from "../../web/js/demo/demo_rover_sources.js";
import { roverIcd } from "../../web/js/demo/demo_rover_icd.js";
import { roverProgram } from "../../web/js/demo/demo_rover_program.js";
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
const withAll = () => { const p = rover(); p.icd = asExample(roverIcd(), "roverIcd"); p.program = asExample(roverProgram(), "roverProgram"); p.sources = asExample(roverSources(), "roverSources"); return p; };

test("the example of the Rover : the ICD cites the integrator's document by its reference, the charter the course plan ; the unread standard said", () => {
  const p = withAll(), S = sourcesOf(p);
  assert.equal(sourceCites(p, S.rows[1]).filter((c) => c.kind === "icd").length, roverIcd().rows.length, "every line of the ICD cites ICD-RVR-001");
  assert.ok(sourceCites(p, S.rows[2]).every((c) => c.kind === "program" && c.by === "ref"));
  const g = sourcesGuide(p); assert.ok(!g.some((x) => x.level === "error" || x.level === "todo"), JSON.stringify(g.filter((x) => x.level !== "tip")));
  assert.deepEqual(examplesIn(p).find((x) => x.kind === "sources"), { kind: "sources", id: "sources", name: "Les sources du projet", example: "roverSources" });
  const q = withAll(); assert.ok(dropExample(q, "sources", "sources").length); assert.equal(q.sources, undefined);
  assert.equal(sourceRows(p)[3][4], "page lue");
});

test("add, change, copy born Off and unread, remove ; what is missing said ; a cited id the library lacks is an error ; a file is cited by name and SHA-256", () => {
  const p = { parts: [], assemblies: [], icd: { rows: [{ id: "ICD-001", kind: "power", title: "24 V", value: "24", source: "SRC-001, p. 4 ; SRC-009" }] } };
  const r = addSource(p, { kind: "standard", title: "IEC 60664-1" }); assert.equal(r.id, "SRC-001"); assert.equal(r.how, "unread");
  assert.deepEqual(sourceCites(p, r).map((c) => c.key), ["icd:ICD-001"]); assert.match(sourcesGuide(p).find((x) => x.level === "error").text, /cite SRC-009, absente/);
  setSource(p, "SRC-001", { how: "read" }); assert.ok(sourcesGuide(p).some((x) => /lue — par qui, et quand/.test(x.text)));
  setSource(p, "SRC-001", { by: "JP", at: "2026-12-06T10:00", file: { name: "iec.pdf", sha256: "a".repeat(64), size: 1200, text: "never kept" } });
  assert.deepEqual(sourcesOf(p).rows[0].file, { name: "iec.pdf", sha256: "a".repeat(64), size: 1200 }, "the file is cited, its content never kept"); assert.equal(sourcesOf(p).rows[0].at, "2026-12-06");
  const c = copySource(p, "SRC-001"); assert.deepEqual([c.off, c.how, c.by], [true, "unread", undefined]); assert.ok(removeSource(p, c.id));
  assert.deepEqual(danglingCites(p).map((d) => d.id), ["SRC-009"]);
});

test("every AI request carries what the project has read ; an answer never says a source was read ; the « IA » button of the screen", () => {
  const p = withAll(); assert.match(aiBlock(p), /MÉMOIRE DU PROJET[\s\S]*SOURCES DU PROJET[\s\S]*SRC-004 Standard — ICES-003.*: page lue/);
  assert.equal(aiBlock({ name: "x" }), "", "nothing to say : nothing said"); assert.match(sourcesBlock({ sources: { rows: [{ id: "SRC-001", kind: "guide", title: "G", how: "read" }] } }), /^SOURCES DU PROJET/);
  const d = sourcesDoc(p); d.rows[3].how = "read"; d.rows[3].by = "Une IA"; d.rows[3].covers = "Classe B : limites d'émission rayonnée"; d.rows.push({ id: "SRC-005", kind: "datasheet", title: "Fiche du servo", how: "read" });
  assert.ok(sourcesCheck(p, d).filter((x) => x.severity === "warn").length >= 2); sourcesApply(p, d);
  const S = sourcesOf(p).rows; assert.deepEqual([S[3].how, S[3].by, S[3].covers], ["page", undefined, "Classe B : limites d'émission rayonnée"]); assert.equal(S[4].how, "unread");
  assert.deepEqual(moreKey("sources:all", p), { kind: "sources", of: "project", id: "sources" }); const doc = moreDoc(p, "sources:all"); doc.rows[0].note = "revue"; moreApply(p, "sources:all", doc); assert.equal(sourcesOf(p).rows[0].note, "revue");
  assert.deepEqual(aiTargetOf("sources", [], p), { key: "sources:all", label: "la bibliothèque de sources du projet" }); assert.equal(stairOf("sources", [], p).hash, "#/review");
});

test("in the exchange package : its file, a uid per source, read back exactly", () => {
  const p = withAll(); ensureUids(p); assert.ok(p.sources.rows.every((r) => isUid(r.uid)));
  const { manifest, files } = exchangeFiles(p), l = manifest.artefacts.find((x) => x.key === "sources"); assert.equal(l.file, "programme/sources.dwiz");
  const text = files.find((f) => f.name === l.file).text; assert.match(text, /^source SRC-002 oem/m); assert.equal(contentHash("sources", valueOfDoc("sources", fromDwiz(text))), l.sha256);
});

test("wiring : the tab Sources of the tile Programme, its skill, the report, the glossary, the format ; confidential : no project source in the platform", () => {
  assert.match(read("web/js/core/app.js"), /also: \{ sources: "program", lots: "program"[ ,}]/); assert.match(read("web/js/main.js"), /import "\.\/modules\/sources\.js";/);
  assert.ok(skillsFor("sources").some((s) => s.id === "co-design")); assert.match(read("web/js/modules/report.js"), /sourceRows\(store\.project\)/); assert.match(read("web/js/core/terms.js"), /SOURCE_KINDS/);
  assert.match(read("web/js/core/format_ref.js"), /sources\/1/); assert.ok(Object.keys(SOURCE_KINDS).length >= 5);
  const m = read("web/js/modules/sources.js"); assert.match(m, /programTabs\("sources"\)/); assert.match(m, /crypto\.subtle\.digest\("SHA-256"/); assert.doesNotMatch(m, /readAsText|f\.text\(\)/, "the file is never read as text into the project");
});
