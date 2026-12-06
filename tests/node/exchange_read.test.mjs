/* The exchange package read back in three ways (core/exchange_read.js) : the Rover exported, a part and a requirement changed in the files, a
   line of removal → the preview shows exactly that ; a conflict when Orbit changed the same artefact since ; what changed here only is kept ;
   a record is refused ; applied in one step, undone by the journal of the AI answers ; a person's work arrives locked. */
import test from "node:test";
import assert from "node:assert/strict";
import { exchangeFiles } from "../../web/js/core/exchange.js";
import { readPackage, exchangePlan, applyExchange, exchangePlanWords, chosenRows, unstampStep } from "../../web/js/core/exchange_read.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { stampText } from "../../web/js/core/brand.js";
import { ensureUids, isLocked } from "../../web/js/core/uid.js";
import { revertEntry } from "../../web/js/core/ai_door.js";
import { rover } from "./exchange_fixture.mjs";

/** The Rover as the screen exports it : its uids written first. */
const project = () => { const p = rover(); ensureUids(p); return p; };
/** The files of the package as they come back from a .zip : every file carries the note of the platform. */
const packed = (p) => { const { manifest, files } = exchangeFiles(p, { when: "2026-12-05T12:00:00.000Z" }); return { manifest, files: files.map((f) => ({ name: f.name, text: stampText(f.name, f.text) })) }; };
const edit = (files, name, fn) => { const f = files.find((x) => x.name === name), d = fromDwiz(f.text); fn(d); f.text = toDwiz(d); };
const setManifest = (files, fn) => { const f = files.find((x) => x.name === "manifest.json"), m = JSON.parse(f.text); fn(m); f.text = JSON.stringify(m); };
const by = (plan, key) => plan.rows.find((r) => r.key === key);

test("the Rover : a part and a requirement changed in the files, a line of removal → the preview shows exactly that, and nothing else", () => {
  const p = project(), { files } = packed(p), req = p.reqs.rows.find((r) => !/need/i.test(r.kind));
  edit(files, "pieces/RVR-2200-04.part.dwiz", (d) => { d.name = "Plaque v2 allégée"; });
  edit(files, "exigences/exigences.dwiz", (d) => { d.rows.find((r) => r.key === req.key).statement = "Le Rover doit s'arrêter à 0,3 m d'un obstacle."; });
  setManifest(files, (m) => { m.artefacts.find((l) => l.key === "part:RVR-5220-01").remove = true; m.returned_by = "ia"; });
  const pkg = readPackage(files); assert.deepEqual(pkg.errors, []); assert.ok(pkg.manifest);
  const plan = exchangePlan(p, pkg), apply = plan.rows.filter((r) => r.group === "apply").map((r) => `${r.action} ${r.key}`).sort();
  assert.deepEqual(apply, ["modify part:RVR-2200-04", "modify reqs", "remove part:RVR-5220-01"]);
  assert.equal(plan.counts.ask, 0); assert.equal(plan.counts.refuse, 0); assert.equal(plan.counts.keep, 0, "nothing changed here since the export");
  assert.equal(plan.counts.same, plan.rows.length - 3, "every other artefact reads back unchanged, through the note of the platform and the .dwiz");
  assert.ok(by(plan, "part:RVR-5220-01").disturb.length >= 1, "a part an assembly mounts : its removal disturbs it"); assert.match(exchangePlanWords(plan), /3 à appliquer/);
  assert.equal(plan.base.point, p.history.head); assert.equal(plan.sameProject, true);
  const r = applyExchange(p, plan, pkg, { when: "2026-12-05T13:00:00.000Z" });
  assert.equal(r.applied, 3); assert.equal(p.parts.find((x) => x.id === "RVR-2200-04").name, "Plaque v2 allégée"); assert.ok(!p.parts.some((x) => x.id === "RVR-5220-01"));
  assert.equal(p.reqs.rows.find((x) => x.key === req.key).statement, "Le Rover doit s'arrêter à 0,3 m d'un obstacle."); assert.equal(p.parts.find((x) => x.id === "RVR-2200-04").origin, "ia");
  assert.ok(r.entry && p.aiJournal[0].id === r.entry.id, "in the journal of the AI answers"); assert.ok(p.memory.some((e) => e.by === "Orbit"), "the memory writes itself");
  const back = revertEntry(p, r.entry.id); assert.ok(back.restored.includes("reqs") && back.restored.includes("RVR-2200-04") && back.restored.includes("RVR-5220-01"));
  assert.equal(p.reqs.rows.find((x) => x.key === req.key).statement, req.statement, "« Revenir à avant » undoes all of it"); assert.equal(p.parts.find((x) => x.id === "RVR-2200-04").name, project().parts.find((x) => x.id === "RVR-2200-04").name);
});

test("a conflict when Orbit changed the same artefact since the export ; what changed here only is kept ; theirs when chosen", () => {
  const p = project(), { files } = packed(p);
  edit(files, "pieces/RVR-2210-01.part.dwiz", (d) => { d.name = "Boîtier — leur version"; });
  p.parts.find((x) => x.id === "RVR-2210-01").name = "Boîtier — ma version";
  p.parts.find((x) => x.id === "RVR-3100-01").name = "Capteur — changé ici seulement";
  const pkg = readPackage(files), plan = exchangePlan(p, pkg);
  assert.equal(by(plan, "part:RVR-2210-01").group, "ask"); assert.equal(by(plan, "part:RVR-2210-01").state, "conflict"); assert.equal(by(plan, "part:RVR-3100-01").group, "keep");
  applyExchange(p, plan, pkg); assert.equal(p.parts.find((x) => x.id === "RVR-2210-01").name, "Boîtier — ma version", "a conflict keeps mine unless chosen");
  assert.equal(p.parts.find((x) => x.id === "RVR-3100-01").name, "Capteur — changé ici seulement");
  const q = project(), f2 = packed(q).files; edit(f2, "pieces/RVR-2210-01.part.dwiz", (d) => { d.name = "Boîtier — leur version"; }); q.parts.find((x) => x.id === "RVR-2210-01").name = "Boîtier — ma version";
  const pk2 = readPackage(f2), pl2 = exchangePlan(q, pk2); assert.equal(chosenRows(pl2, { "part:RVR-2210-01": "theirs" }).length, 1);
  applyExchange(q, pl2, pk2, { choices: { "part:RVR-2210-01": "theirs" } }); assert.equal(q.parts.find((x) => x.id === "RVR-2210-01").name, "Boîtier — leur version");
});

test("a record is refused ; a missing file is kept, never read as a removal ; a part renamed here since the export is found by its uid", () => {
  const p = project(), { files } = packed(p);
  edit(files, "lecture-seule/revisions.dwiz", (d) => { d.releases[0].state = "released"; d.releases[0].rev = "Z"; });
  const gone = files.findIndex((f) => f.name === "pieces/RVR-3110-01.part.dwiz"); files.splice(gone, 1);
  const part = p.parts.find((x) => x.id === "RVR-3120-01"); part.id = "RVR-3120-99";
  const plan = exchangePlan(p, readPackage(files));
  assert.equal(by(plan, "plm").group, "refuse"); assert.match(by(plan, "plm").why, /lecture seule/);
  assert.equal(by(plan, "part:RVR-3110-01").state, "absent"); assert.match(by(plan, "part:RVR-3110-01").why, /un retrait s'écrit dans le manifeste/);
  const ren = plan.rows.find((r) => r.mineKey === "part:RVR-3120-99"); assert.ok(ren, "found by its uid under its new id"); assert.equal(ren.group, "keep"); assert.equal(ren.state, "mine");
});

test("created by them, a STEP part comes back whole, a person's work arrives locked ; without a manifest, every difference is a conflict", () => {
  const p = project(), text = "ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\nENDSEC;\nEND-ISO-10303-21;\n";
  p.parts.push({ dw: "part/1", id: "IMP-1", name: "Support importé", family: "purchased", process: "purchased", material: "", step: { text, file: "s.step" }, features: [] });
  const { files } = packed(p); assert.notEqual(files.find((f) => f.name === "pieces/IMP-1.step").text, text, "the STEP carries the note"); assert.equal(unstampStep(files.find((f) => f.name === "pieces/IMP-1.step").text), text);
  edit(files, "pieces/IMP-1.part.dwiz", (d) => { d.material = "PA66-GF30"; });
  files.push({ name: "pieces/NEW-1.part.dwiz", text: toDwiz({ dw: "part/1", id: "NEW-1", name: "Cale", process: "cnc_milling", material: "AL6061-T6", stock: { form: "plate", L: 20, W: 10, t: 3 }, features: [] }) });
  setManifest(files, (m) => { m.returned_by = "humain"; });
  const pkg = readPackage(files), plan = exchangePlan(p, pkg); assert.equal(plan.origin, "humain");
  assert.equal(by(plan, "part:NEW-1").action, "create"); assert.equal(by(plan, "part:IMP-1").action, "modify");
  applyExchange(p, plan, pkg);
  const imp = p.parts.find((x) => x.id === "IMP-1"); assert.equal(imp.step.text, text, "the geometry comes back from its file, unchanged"); assert.equal(imp.material, "PA66-GF30");
  assert.ok(isLocked(imp) && isLocked(p.parts.find((x) => x.id === "NEW-1")), "a person's work arrives locked : a regeneration will not move it");
  const loose = [{ name: "RVR-2200-04.part.dwiz", text: (() => { const d = fromDwiz(files.find((f) => f.name === "pieces/RVR-2200-04.part.dwiz").text); d.name = "Ailleurs"; return toDwiz(d); })() }];
  const q = project(), lp = exchangePlan(q, readPackage(loose)); assert.equal(lp.rows.length, 1); assert.equal(lp.rows[0].group, "ask"); assert.match(lp.rows[0].why, /sans manifeste/);
});

test("a package of another project is said ; a file of an unknown kind is said, never applied", () => {
  const p = project(), { files } = packed(p); setManifest(files, (m) => { m.project.id = "AUTRE"; });
  files.push({ name: "pieces/x.dwiz", text: "dwiz rocket/1 X\nfoo 1\n" });
  const pkg = readPackage(files); assert.ok(pkg.errors.some((e) => /rocket/.test(e.message))); assert.equal(exchangePlan(p, pkg).sameProject, false);
});

test("a conflict merged element by element : a change of theirs on one operation, one of mine on another — both kept ; the same element changed on both sides stays mine", async () => {
  const { addPoint } = await import("../../web/js/core/history.js"), { baseOf, mergeArtefact, mergeWords } = await import("../../web/js/core/exchange_merge.js");
  const p = project(); addPoint(p, { kind: "export", label: "Paquet d'échange", when: "2026-12-05T12:00:00.000Z" });
  const { manifest, files } = packed(p), part = p.parts.find((x) => x.id === "RVR-2200-04"), [f0, f1] = part.features;
  assert.equal(manifest.base.point, p.history.head); assert.ok(baseOf(p, manifest, manifest.artefacts.find((l) => l.key === "part:RVR-2200-04")), "the base, from the point the package left from");
  edit(files, "pieces/RVR-2200-04.part.dwiz", (d) => { d.features[0].name = "Plancher — leur nom"; });
  f1.name = "Longeron — mon nom";
  const pkg = readPackage(files), plan = exchangePlan(p, pkg), r = by(plan, "part:RVR-2200-04");
  assert.equal(r.group, "ask"); assert.ok(r.merge, "the merge is offered"); assert.equal(r.merge.taken, 1); assert.equal(r.merge.kept, 1); assert.equal(r.merge.conflicts, 0); assert.match(r.mergeWords, /1 changement d'eux, 1 changement d'ici/);
  applyExchange(p, plan, pkg, { choices: { "part:RVR-2200-04": "merge" } });
  const got = p.parts.find((x) => x.id === "RVR-2200-04"); assert.equal(got.features[0].name, "Plancher — leur nom"); assert.equal(got.features[1].name, "Longeron — mon nom");
  assert.equal(got.features[0].origin, "ia", "what was taken from them carries their origin"); assert.equal(got.features.length, part.features.length);
  const same = mergeArtefact("part", { id: "X", features: [{ id: "a", d: 1 }] }, { id: "X", features: [{ id: "a", d: 2 }] }, { id: "X", features: [{ id: "a", d: 3 }] });
  assert.equal(same.conflicts, 1); assert.equal(same.value.features[0].d, 3, "both changed it : mine stays"); assert.match(mergeWords(same), /1 conflit/);
  const q = project(); delete q.history; const f2 = packed(q).files; edit(f2, "pieces/RVR-2200-04.part.dwiz", (d) => { d.name = "x"; }); q.parts.find((x) => x.id === "RVR-2200-04").name = "y";
  assert.equal(by(exchangePlan(q, readPackage(f2)), "part:RVR-2200-04").merge, undefined, "no point to read the base from : the artefact is chosen whole");
  void f0;
});
