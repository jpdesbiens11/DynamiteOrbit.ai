/* What a project holds, key by key, for the exchange with an AI or an expert (core/exchange_kinds.js) : every key of every project the platform
   makes is declared — source, record, derived, local or meta — and what a package leaves out is said with how the tool brings it back. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { EXCHANGE_KEYS, EXCHANGE_KINDS, EXCHANGE_CLASSES, REGENERATED, exchangeKeyOf, classOf, classify, artefactsOf, fieldsOf, withoutDerived, leftOut } from "../../web/js/core/exchange_kinds.js";
import { KINDS } from "../../web/js/core/dwiz_names.js";
import { DEMO_ROVER } from "../../web/js/demo/demo_rover.js";
import { DEMO_ROCKET } from "../../web/js/demo/demo_rocket.js";
import { DEMO_DRIVE } from "../../web/js/demo/demo_drive.js";
import { inverterProject } from "../../web/js/demo/demo_inverter.js";
import { moldedProject } from "../../web/js/demo/demo_molded.js";
import { imProject } from "../../web/js/demo/demo_cast_im.js";

const demos = () => [DEMO_ROVER, DEMO_ROCKET, DEMO_DRIVE, inverterProject(), moldedProject(), imProject()];
const blank = { dw: "project/1", id: "x", name: "", description: "", created: "", updated: "", author: "", parts: [], assemblies: [], log: [] };      // core/store.js : blank()

test("every key of every demonstration, of a blank project and of the .dwiz project schema is declared", () => {
  for (const p of [...demos(), blank]) for (const k of Object.keys(p)) assert.ok(exchangeKeyOf(k), `clé de projet non déclarée : ${k} (${p.id})`);
  const schema = KINDS.project; for (const [, keys] of schema.sections) for (const k of keys) assert.ok(exchangeKeyOf(k), `clé du schéma .dwiz non déclarée : ${k}`);
  for (const k of Object.keys(schema.kids)) assert.ok(exchangeKeyOf(k), k); for (const k of Object.keys(schema.embed)) assert.ok(exchangeKeyOf(k), k);
});

test("every key the screens read on the open project is declared (store.project.<key>)", () => {
  const files = [], walk = (dir) => { for (const e of readdirSync(new URL(`../../${dir}`, import.meta.url), { withFileTypes: true })) { if (e.isDirectory()) walk(`${dir}/${e.name}`); else if (e.name.endsWith(".js")) files.push(`${dir}/${e.name}`); } };
  walk("web/js");
  const seen = new Set(); for (const f of files) for (const m of readFileSync(new URL(`../../${f}`, import.meta.url), "utf8").matchAll(/store\.project\.([a-zA-Z_]+)/g)) seen.add(m[1]);
  assert.ok(seen.size > 8);
  for (const k of seen) assert.ok(exchangeKeyOf(k), `store.project.${k} : clé non déclarée dans EXCHANGE_KEYS (core/exchange_kinds.js)`);
});

test("each line has a class that exists, a kind of artefact when it travels, and a way back when it is left out", () => {
  for (const [k, line] of Object.entries(EXCHANGE_KEYS)) {
    assert.ok(EXCHANGE_CLASSES[line.cls], `${k} : classe ${line.cls}`); assert.ok(line.fr, k);
    if (line.cls === "source" || line.cls === "record") assert.ok(EXCHANGE_KINDS[line.kind], `${k} : genre ${line.kind}`);
    if (line.cls === "derived" || line.cls === "local") assert.ok(line.how, `${k} : dire comment l'outil le retrouve`);
  }
  for (const [kind, K] of Object.entries(EXCHANGE_KINDS)) { assert.ok(K.fr && K.where && K.color && K.icon, kind); assert.ok(K.own || K.dw, `${kind} : un genre de fichier`); }
  assert.ok(REGENERATED.length >= 8 && REGENERATED.every((r) => r.what && r.how));
  assert.equal(classOf("parts"), "source"); assert.equal(classOf("plm"), "record"); assert.equal(classOf("simulations"), "derived"); assert.equal(classOf("history"), "local");
  assert.equal(classOf("not-a-key"), "source", "a key no line declares is never lost : it travels as a source of its own");
});

test("the Rover : its artefacts, by kind — sources and records in, the history and the clocks out", () => {
  const A = artefactsOf(DEMO_ROVER), by = (kind) => A.filter((a) => a.kind === kind);
  assert.equal(A[0].kind, "product"); assert.deepEqual(A[0].keys.sort(), ["author", "description", "name"]);
  assert.equal(by("part").length, DEMO_ROVER.parts.length); assert.equal(by("assembly").length, DEMO_ROVER.assemblies.length); assert.equal(by("board").length, DEMO_ROVER.boards.length);
  assert.equal(by("software").length, 1); assert.ok(by("case").length >= 1); assert.equal(by("plm")[0].cls, "record"); assert.equal(by("physics")[0].cls, "record");
  assert.ok(!A.some((a) => a.keys.includes("history") || a.keys.includes("log")), "local keys stay out");
  assert.ok(A.every((a) => EXCHANGE_KINDS[a.kind] && a.key && a.id), "every artefact has a kind and a key");
  assert.equal(new Set(A.map((a) => a.key)).size, A.length, "one key per artefact");
  const C = classify(DEMO_ROVER); assert.ok(C.local.includes("history")); assert.ok(C.meta.includes("id")); assert.deepEqual(C.unknown, []);
  const L = leftOut(DEMO_ROVER); assert.ok(L.some((x) => x.key === "history" && x.how)); assert.ok(L.every((x) => x.how));
});

test("a key no line declares travels as « autres », whole ; derived fields are dropped, kept fields are named", () => {
  const p = { dw: "project/1", id: "Z", name: "Z", parts: [], assemblies: [], futureThing: { a: 1 }, boards: [{ id: "B1", isolation: { pairs: 3 }, lab: { readings: [] }, nets: [] }] };
  const A = artefactsOf(p), o = A.find((a) => a.kind === "other"); assert.equal(o.key, "other:futureThing"); assert.deepEqual(o.value, { a: 1 });
  assert.deepEqual(classify(p).unknown, ["futureThing"]);
  assert.deepEqual(fieldsOf("board"), { keep: ["lab"], drop: ["isolation"], file: [] }); assert.deepEqual(fieldsOf("part").file, ["step"]); assert.deepEqual(fieldsOf("hilRig").keep, ["runs"]);
  const b = A.find((a) => a.kind === "board"); assert.equal(withoutDerived("board", b.value).isolation, undefined); assert.ok(withoutDerived("board", b.value).lab, "the lab notebook travels, to be read");
  assert.ok(leftOut(p).some((x) => x.key === "board:B1.isolation" && x.cls === "derived"));
});
