/* A member who works outside the browser (Claude) as a teammate of a project kept in Drive : tools/mate.mjs writes an iteration file — the
   person's history kept, the product changed, a point of its own — and Orbit reads it as a branch from the shared point (JP, 29 novembre 2026). */
import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_DRIVE } from "../../web/js/demo/demo_drive.js";
import { fromDwiz, toDwiz } from "../../web/js/core/dwiz.js";
import { historyOf, addPoint, pointOf } from "../../web/js/core/history.js";
import { importPlan, importBranch } from "../../web/js/core/history_branches.js";
import { iteration, iterationDiff, applyChanges, sinceShared, overlaps } from "../../tools/mate.mjs";

const theirProject = () => {
  const p = JSON.parse(JSON.stringify(DEMO_DRIVE)); p.id = "projet-jp"; p.name = "Projet de JP";
  addPoint(p, { kind: "manual", label: "Point de départ", when: "2026-11-29T10:00:00Z", by: "JP" });
  p.parts[1] = { ...p.parts[1], name: `${p.parts[1].name} — retouché par JP` };      // JP keeps working after the point : not saved as a point yet
  return p;
};

test("an iteration leaves the shared point, keeps the person's history, and does not carry their unsaved work", () => {
  const jp = theirProject(), id0 = jp.parts[0].id;
  const { project, point } = iteration(jp, (doc) => ({ set: { [`part:${id0}`]: { ...doc.parts[0], name: "Pièce changée par Claude" } } }), { label: "Itération 1 — essai", note: "Ce qui change et pourquoi.", branch: "Claude — itération 1", by: "Claude", when: "2026-11-29T11:00:00Z" });
  const h = historyOf(project);
  assert.equal(point.parent, "P1"); assert.equal(point.by, "Claude"); assert.equal(point.branch, "Claude — itération 1"); assert.equal(h.head, point.id);
  assert.equal(project.parts[0].name, "Pièce changée par Claude");
  assert.equal(project.parts[1].name, DEMO_DRIVE.parts[1].name, "JP's work since the point stays his");
  assert.equal(jp.parts[0].name, DEMO_DRIVE.parts[0].name, "the person's project is not touched");
  assert.deepEqual(iterationDiff(jp, project, "P1"), { added: [], removed: [], changed: [`part:${id0}`] });
});

test("Orbit reads the iteration file as a branch from the shared point, with its title and its note", () => {
  const jp = theirProject(), id0 = jp.parts[0].id;
  const { project } = iteration(jp, (doc) => { doc.parts[0].name = "Pièce changée par Claude"; }, { label: "Itération 1 — essai", note: "Pourquoi.", branch: "Claude — itération 1", when: "2026-11-29T11:00:00Z" });
  const other = fromDwiz(toDwiz(project)), h = historyOf(jp), plan = importPlan(h, other, { by: "Claude", name: "Claude — itération 1" });
  assert.equal(plan.base, "P1"); assert.equal(plan.how, "common"); assert.deepEqual(plan.changes.changed.map((x) => x.key), [`part:${id0}`]);
  const own = pointOf(other.history, other.history.head);
  const pt = importBranch(jp, other, plan, { by: "Claude", label: own.label, note: own.note });
  assert.equal(pt.parent, "P1"); assert.equal(pt.branch, "Claude — itération 1"); assert.equal(pt.label, "Itération 1 — essai"); assert.equal(pt.note, "Pourquoi.");
  assert.equal(jp.parts[1].name.endsWith("retouché par JP"), true, "« vous êtes ici » does not move : JP's product is untouched");
});

test("changes : set replaces or adds an artefact, remove takes one out, a key is replaced whole", () => {
  const doc = { parts: [{ id: "A", name: "a" }], boards: [], description: "x" };
  applyChanges(doc, { set: { "part:A": { id: "A", name: "A2" }, "part:B": { id: "B" }, "board:C": { id: "C" }, "key:description": "y" }, remove: ["part:B"] });
  assert.deepEqual(doc, { parts: [{ id: "A", name: "A2" }], boards: [{ id: "C" }], description: "y" });
  assert.throws(() => applyChanges(doc, { set: { "thing:X": {} } }), /inconnu/);
  assert.throws(() => iteration(theirProject(), () => {}, { from: "P1" }), /ne change rien/);
});

test("the script gets the person's product as it is now ; an artefact both sides changed since the point is said (overlaps)", () => {
  const jp = theirProject(), id1 = jp.parts[1].id;
  let seen = null;
  const kept = iteration(jp, (doc, ctx) => { seen = ctx.current; return { set: { [`part:${id1}`]: { ...ctx.current.parts[1], material: "PA66-GF30" } } }; }, { label: "Sur sa version", when: "2026-11-29T11:00:00Z" });
  assert.ok(seen && !seen.history, "the product, without its history"); assert.ok(seen.parts[1].name.endsWith("retouché par JP"));
  assert.ok(kept.project.parts[1].name.endsWith("retouché par JP"), "built on theirs : their unsaved change rides along");
  assert.deepEqual(sinceShared(jp, "P1"), [`part:${id1}`]);
  assert.deepEqual(overlaps(jp, kept.project, "P1"), [{ key: `part:${id1}`, same: false }]);
  const same = iteration(jp, (doc, ctx) => ({ set: { [`part:${id1}`]: ctx.current.parts[1] } }), { label: "Sa version telle quelle", when: "2026-11-29T11:00:00Z" });
  assert.deepEqual(overlaps(jp, same.project, "P1"), [{ key: `part:${id1}`, same: true }]);
  const other = iteration(jp, (doc) => { doc.parts[0].name = "Autre pièce"; }, { label: "Ailleurs", when: "2026-11-29T11:00:00Z" });
  assert.deepEqual(overlaps(jp, other.project, "P1"), [], "an artefact only the person changed is not an overlap : it stays theirs");
});
