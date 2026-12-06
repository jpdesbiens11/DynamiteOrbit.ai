/* The exchange package of a whole project, dynamiteorbit/exchange@1 (core/exchange.js) : one readable .dwiz per artefact, read back EXACTLY ;
   the manifest cites each one by the SHA-256 of its canonical content ; a STEP in a file of its own ; what is left out said ; the instruction
   carries the memory and the rules of the trades. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exchangeFiles, artefactFile, valueOfDoc, contentHash, exchangeSkillIds, exchangeWords, EXCHANGE_FORMAT } from "../../web/js/core/exchange.js";
import { artefactsOf, withoutDerived, EXCHANGE_KINDS } from "../../web/js/core/exchange_kinds.js";
import { fromDwiz } from "../../web/js/core/dwiz.js";
import { isUid } from "../../web/js/core/uid.js";
import { rover } from "./exchange_fixture.mjs";
import { loadSkills } from "../../web/js/skills/catalog.js";
import { DEMO_ROCKET } from "../../web/js/demo/demo_rocket.js";
import { DEMO_DRIVE } from "../../web/js/demo/demo_drive.js";
import { inverterProject } from "../../web/js/demo/demo_inverter.js";
import { moldedProject } from "../../web/js/demo/demo_molded.js";
import { imProject } from "../../web/js/demo/demo_cast_im.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const clean = (v) => JSON.parse(JSON.stringify(v, (k, x) => (k === "uid" ? undefined : x)));

test("every artefact of every demonstration is written and read back exactly — its value, its fingerprint", () => {
  for (const p of [rover(), DEMO_ROCKET, DEMO_DRIVE, inverterProject(), moldedProject(), imProject()]) {
    const { manifest, files } = exchangeFiles(p, { when: "2026-12-05T12:00:00.000Z" }), byName = new Map(files.map((f) => [f.name, f.text])), A = new Map(artefactsOf(p).map((a) => [a.key, a]));
    assert.equal(manifest.format, EXCHANGE_FORMAT); assert.equal(new Set(manifest.artefacts.map((l) => l.file)).size, manifest.artefacts.length, `${p.id} : un fichier par artéfact`);
    for (const l of manifest.artefacts) {
      const text = byName.get(l.file); assert.ok(text, `${p.id} ${l.key} : ${l.file}`); assert.match(text, /^dwiz /);
      const v = valueOfDoc(l.kind, fromDwiz(text)); assert.equal(contentHash(l.kind, v), l.sha256, `${p.id} ${l.key} : l'empreinte du fichier relu est celle du manifeste`);
      let want = withoutDerived(l.kind, JSON.parse(JSON.stringify(A.get(l.key).value))); if (l.kind === "part" && want.step && want.step.text) { const { text: t, ...rest } = want.step; want = { ...want, step: rest }; }
      const got = clean(v); if (l.kind === "part" && got.step) { delete got.step.path; delete got.step.sha256; delete got.step.bytes; }
      if (EXCHANGE_KINDS[l.kind].own) delete got.dw, delete want.dw;
      assert.deepEqual(got, clean(want), `${p.id} ${l.key} : relu à l'identique`);
      assert.ok(isUid(l.uid), l.key); assert.match(l.sha256, /^[0-9a-f]{64}$/);
    }
  }
});

test("the Rover : the manifest, the files beside it, what is left out, the size", () => {
  const p = rover(), { manifest: M, files } = exchangeFiles(p, { version: "0.292.0", when: "2026-12-05T12:00:00.000Z" }), names = files.map((f) => f.name);
  for (const n of ["manifest.json", "README.md", "consigne.md", "EXCLUDED.md", "produit.dwiz", "exigences/exigences.dwiz", "cartes/RVR-PCBA.board.dwiz", "logiciel/RVR-SW.software.dwiz", "memoire/memoire.dwiz", "lecture-seule/revisions.dwiz", "contexte/dependances.md", "contexte/cadre.md"]) assert.ok(names.includes(n), n);
  assert.ok(!names.includes("contexte/projet.dwiz") && !names.includes("contexte/consigne.md"), "the single file of before is replaced by the artefacts");
  assert.equal(M.base.point, p.history.head); assert.equal(M.base.branch, "Rover v2 — RVR-PCBA"); assert.equal(M.project.id, p.id); assert.equal(M.made.version, "0.292.0"); assert.deepEqual(M.removed, []);
  const board = M.artefacts.find((l) => l.key === "board:RVR-PCBA"); assert.deepEqual(board.keep, ["lab"]);
  const asm = M.artefacts.find((l) => l.key === "assembly:RVR-ASM"); assert.ok(asm.depends.length >= 2 && asm.depends.every((k) => M.artefacts.some((l) => l.key === k)), "an assembly depends on what it mounts");
  assert.equal(M.artefacts.find((l) => l.key === "plm").class, "record"); assert.equal(M.artefacts.find((l) => l.key === "reqs").class, "source");
  assert.ok(M.left_out.some((x) => x.key === "history") && M.left_out.every((x) => x.how)); assert.ok(M.regenerated.some((r) => /Gerber/.test(r.what)));
  assert.ok(M.size.files === files.length && M.size.bytes > 100000); assert.match(exchangeWords(M), /fichiers · .* ko · \d+ sources, \d+ en lecture seule · \d+ laissés dehors/);
  const readme = files.find((f) => f.name === "README.md").text; assert.match(readme, /"remove": true/); assert.match(readme, /returned_by/); assert.match(readme, /Un fichier manquant n'est jamais lu comme un retrait/);
  const ex = files.find((f) => f.name === "EXCLUDED.md").text; assert.match(ex, /historique/i); assert.match(ex, /Gerber/);
  const reqDoc = fromDwiz(files.find((f) => f.name === "exigences/exigences.dwiz").text); assert.equal(reqDoc.rows.length, p.reqs.rows.length); assert.ok(reqDoc.rows.every((r) => isUid(r.uid)), "every requirement carries its uid");
  assert.match(files.find((f) => f.name === "exigences/exigences.dwiz").text, /^req DEMO/m, "one line per requirement");
  assert.match(files.find((f) => f.name === "logiciel/RVR-SW.software.dwiz").text, /^object ain_vbat pin_adc/m, "one line per block of the software");
});

test("a part imported in STEP : its geometry in a file of its own, cited by its SHA-256", () => {
  const p = rover(), text = "ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\n#1=CARTESIAN_POINT('',(0.,0.,0.));\nENDSEC;\nEND-ISO-10303-21;\n";
  p.parts.push({ dw: "part/1", id: "IMP-1", name: "Support importé", family: "purchased", process: "purchased", material: "", step: { text, file: "support.step" }, features: [] });
  const { manifest: M, files } = exchangeFiles(p), l = M.artefacts.find((x) => x.key === "part:IMP-1");
  assert.deepEqual(l.attached.map((a) => a.path), ["pieces/IMP-1.step"]); assert.equal(files.find((f) => f.name === "pieces/IMP-1.step").text, text);
  const doc = fromDwiz(files.find((f) => f.name === l.file).text); assert.equal(doc.step.path, "pieces/IMP-1.step"); assert.equal(doc.step.text, undefined); assert.equal(doc.step.sha256, l.attached[0].sha256);
  const twice = artefactFile(artefactsOf(p).find((a) => a.key === "part:IMP-1"), new Set(["pieces/imp-1.part.dwiz"])); assert.equal(twice.path, "pieces/IMP-1.part-2.dwiz", "two artefacts never share a file");
});

test("the instruction : the request, the memory, the MUST rules of the trades the project allocates ; the whole skills in their folder", async () => {
  const p = rover(), ids = exchangeSkillIds(p); assert.ok(ids.includes("mech-parts") && ids.includes("pcba-layout") && ids.includes("embedded-sw") && ids.includes("requirements") && ids.includes("co-design"));
  assert.deepEqual(exchangeSkillIds({ parts: [{ id: "A" }], assemblies: [] }).filter((x) => !["requirements", "co-design"].includes(x)).every((x) => ["mech-parts", "assembly", "drawings", "simulation"].includes(x)), true, "without requirements : what the project holds");
  const skills = await loadSkills(["mech-parts", "co-design"]), { files } = exchangeFiles(p, { ask: "alléger la plaque de 10 %", skills, target: { key: "part:RVR-2200-04", label: "la plaque" } });
  const c = files.find((f) => f.name === "consigne.md").text;
  assert.match(c, /alléger la plaque de 10 %/); assert.match(c, /Châssis en tôle d'acier/, "the memory : what was rejected"); assert.match(c, /MP-\d+/, "the MUST rules of the trade, by id");
  assert.ok(files.some((f) => f.name === "skills-metier/skill-mech-parts.md")); assert.match(c, /dérange/);
});

test("a key no line declares travels in « autres », whole", () => {
  const p = { dw: "project/1", id: "Z", name: "Z", parts: [], assemblies: [], futureThing: { a: [1, 2] } }, { manifest: M, files } = exchangeFiles(p);
  const l = M.artefacts.find((x) => x.key === "other:futureThing"); assert.equal(l.file, "autres/futureThing.dwiz");
  assert.deepEqual(valueOfDoc("other", fromDwiz(files.find((f) => f.name === l.file).text)), { a: [1, 2] });
});

test("the screen : the Écosystème builds the exchange package and lists it by kind ; the uids are written in the project first", () => {
  const eco = read("web/js/modules/eco.js"), ui = read("web/js/modules/eco_exchange.js");
  assert.match(eco, /buildPackage\(request\(\)\)/); assert.match(eco, /packageSection\(pkg\)/); assert.match(eco, /packageButtons\(request\)/);
  assert.match(ui, /store\.commit\(`Identifiants stables posés/); assert.match(ui, /saveFolder/); assert.match(ui, /data-exchange-kind/);
});

test("what is not the design leaves the fingerprint : the ids of an element in its tools (ext), the copies of the project's library a board carries", async () => {
  const { contentHash: H } = await import("../../web/js/core/exchange.js"), { withoutDerived: W } = await import("../../web/js/core/exchange_kinds.js"), { designOf } = await import("../../web/js/core/uid.js"), { signature } = await import("../../web/js/core/review.js");
  const b = { id: "B", parts: [{ ref: "R1", at: [1, 2], ext: { kicad: "1234-abcd" } }], nets: [], library: { "R-0603": { id: "R-0603", from: "project" }, "J-OWN": { id: "J-OWN" } } };
  const c = JSON.parse(JSON.stringify(b)); c.parts[0].ext.kicad = "9999-ffff";
  assert.equal(H("board", W("board", b)), H("board", W("board", c)), "a new id in KiCad is not a change of design"); assert.equal(signature(b), signature(c));
  assert.deepEqual(designOf(b.parts[0]), { ref: "R1", at: [1, 2] });
  assert.deepEqual(Object.keys(W("board", b).library), ["J-OWN"], "the copies of the project's library are made again by the tool");
  assert.equal(W("board", { id: "B", library: { a: { from: "project" } } }).library, undefined);
  c.parts[0].at = [5, 5]; assert.notEqual(H("board", W("board", b)), H("board", W("board", c)));
});
