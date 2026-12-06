/* The return without loss (v0.327.0, PF · History — the dry run of lot WP-01, 6 December 2026). The Rover loaded with its examples
   (requirements, ICD, frame, sources, lots) and no point posed after : a .dwiz round trip is no change ; an iteration of tools/mate.mjs keeps
   the person's work first ; read as a teammate's branch and merged into MAIN, the product keeps everything, the part changed included ; a
   merge that would lose something names it before. And a history of before (fingerprints of the raw text) is read without everything changing. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEMO_ROVER } from "../../web/js/demo/demo_rover.js";
import { roverIcd } from "../../web/js/demo/demo_rover_icd.js";
import { roverProgram } from "../../web/js/demo/demo_rover_program.js";
import { roverSources } from "../../web/js/demo/demo_rover_sources.js";
import { roverLots } from "../../web/js/demo/demo_rover_lots.js";
import { asExample } from "../../web/js/core/examples.js";
import { readAgile, makeReqs } from "../../web/js/core/reqs.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { historyOf, pointOf, sinceThen, changeCount, treeNow, fingerprint, putDefinition, addPoint, migrateHistory } from "../../web/js/core/history.js";
import { importPlan, importBranch, mergePlan, mergeLoses } from "../../web/js/core/history_branches.js";
import { briefNeedsPoint, lotBrief } from "../../web/js/core/lots.js";
import { iteration } from "../../tools/mate.mjs";

const LOADED = ["reqs", "icd", "program", "sources", "lots"];
const PART = "RVR-2200-04";
/** The Rover loaded with its examples, no point posed after the loading (as the owner had it in the dry run). */
function loaded() {
  const p = JSON.parse(JSON.stringify(DEMO_ROVER));
  const r = readAgile(readFileSync("web/examples/exemple_exigences_rover.csv", "utf8"));
  p.reqs = makeReqs(r.list, "exemple_exigences_rover.csv", "2026-12-06T00:00:00.000Z"); p.reqs.example = "rover";
  p.icd = asExample(roverIcd(), "roverIcd"); p.program = asExample(roverProgram(), "roverProgram");
  p.sources = asExample(roverSources(), "roverSources"); p.lots = asExample(roverLots(), "roverLots");
  return p;
}
const note = (doc) => { const x = doc.parts.find((q) => q.id === PART); x.notes = [...(x.notes || []), "WP-01 : itération de Claude"]; };
const keysOf = (d) => [...d.added, ...d.changed, ...d.removed].map((x) => x.key).sort();

test("a .dwiz round trip is no change : the order of the keys is not a change", () => {
  const p = loaded(), q = fromDwiz(toDwiz(p)), head = p.history.head;
  assert.deepEqual(keysOf(sinceThen(q, head)), keysOf(sinceThen(p, head)));
  assert.deepEqual(sinceThen(q, head).changed, [], "nothing changed : only what was loaded is new");
  assert.deepEqual(sinceThen(q, head).added.map((x) => x.key).sort(), LOADED.map((k) => `key:${k}`).sort());
  const byKey = (t) => [...t].sort(([a], [b]) => (a < b ? -1 : 1)); assert.deepEqual(byKey(treeNow(q)), byKey(treeNow(p)), "the same artefacts, the same fingerprints — the order of the keys of the project aside");
  addPoint(p, { kind: "manual", label: "Tout", when: "2026-12-06T01:00:00Z" });
  const r = fromDwiz(toDwiz(p)); assert.equal(changeCount(sinceThen(r, r.history.head)), 0);
});

test("the dry run of WP-01 replayed : iteration, read as a branch, merged into MAIN — the product keeps everything, and the part changed", () => {
  const owner = fromDwiz(toDwiz(loaded())), from0 = owner.history.head;
  assert.ok(briefNeedsPoint(owner), "the brief of a lot poses a point first : the product changed since « ici »");
  const it = iteration(fromDwiz(toDwiz(owner)), (doc) => { note(doc); }, { label: "WP-01 — plateau", branch: "WP-01 — plateau", by: "Claude", when: "2026-12-06T02:00:00Z" });
  assert.equal(it.kept.parent, from0, "their work kept first by a point of theirs"); assert.equal(it.point.parent, it.kept.id);
  for (const k of LOADED) assert.ok(it.project[k], `the iteration carries ${k}`);
  const file = fromDwiz(toDwiz(it.project)), h = historyOf(owner), plan = importPlan(h, file, { by: "Claude", name: "WP-01 — plateau", now: owner });
  assert.equal(plan.how, "current"); assert.deepEqual(keysOf(plan.changes), [`part:${PART}`], "only the iteration's change shows");
  importBranch(owner, file, plan, { by: "Claude", label: "WP-01 — plateau" });
  const merge = mergePlan(historyOf(owner), "WP-01 — plateau");
  assert.ok(merge && !merge.nothing); assert.deepEqual(mergeLoses(owner, merge), [], "the open product loses nothing");
  const before = JSON.parse(JSON.stringify(owner));
  putDefinition(owner, merge.doc);
  for (const k of LOADED) assert.deepEqual(owner[k], before[k], `${k} kept`);
  assert.ok(owner.parts.find((x) => x.id === PART).notes.includes("WP-01 : itération de Claude"));
});

test("a merge that would take something out of the open product names it before", () => {
  const owner = fromDwiz(toDwiz(loaded())), from0 = owner.history.head;
  const it = iteration(fromDwiz(toDwiz(owner)), (doc) => { note(doc); }, { from: from0, label: "Depuis le point", branch: "Ancienne", by: "Claude", when: "2026-12-06T02:00:00Z" });
  const file = fromDwiz(toDwiz(it.project)), h = historyOf(owner), plan = importPlan(h, file, { by: "Claude", name: "Ancienne" });      // read without the product open : from the shared point
  assert.equal(plan.how, "common"); assert.equal(plan.base, from0); assert.deepEqual(keysOf(plan.changes), [`part:${PART}`]);
  importBranch(owner, file, plan, { by: "Claude" });
  const loses = mergeLoses(owner, mergePlan(historyOf(owner), "Ancienne"));
  assert.deepEqual(loses.map((x) => x.key).sort(), LOADED.map((k) => `key:${k}`).sort()); assert.ok(loses.every((x) => x.name));
});

test("a history of before v0.327.0 (fingerprints of the raw text) is read once re-keyed : its points keep their products, nothing seems changed", () => {
  const p = loaded(), h = p.history, raw = {}, to = new Map();
  for (const [f, t] of Object.entries(h.objects)) { const v = JSON.parse(t), shuffled = v && typeof v === "object" && !Array.isArray(v) ? JSON.stringify(Object.fromEntries(Object.entries(v).reverse())) : t, g = fingerprint(shuffled); raw[g] = shuffled; to.set(f, g); }
  const old = { ...p, history: { v: 1, head: h.head, objects: raw, points: h.points.map((pt) => ({ ...pt, tree: pt.tree.map(([k, f]) => [k, f ? to.get(f) : f]) })) } };
  const back = fromDwiz(toDwiz(old));
  assert.deepEqual(keysOf(sinceThen(back, h.head)), LOADED.map((k) => `key:${k}`).sort());
  assert.equal(back.history.v, 2);
  const once = JSON.stringify(back.history); migrateHistory(back.history); assert.equal(JSON.stringify(back.history), once, "idempotent");
  assert.ok(pointOf(back.history, h.head));
});

test("the brief of a lot says the point it leaves, and that the tool keeps the work in progress first", () => {
  const p = loaded(); addPoint(p, { kind: "lot", label: "Consigne de WP-01", when: "2026-12-06T01:00:00Z" });
  assert.equal(briefNeedsPoint(p), false);
  const text = lotBrief(p, p.lots.rows[0].id, { point: { id: p.history.head, label: "Consigne de WP-01" } });
  assert.match(text, new RegExp(`le point ${p.history.head} « Consigne de WP-01 »`)); assert.match(text, /Avant l'itération/);
});
