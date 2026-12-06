// A replayed iteration keeps the time of its memory entries, and a closure by id closes the entry it names (v0.346.0). Seen by the 🔀 MIX on
// 6 December 2026, replaying the iterations of the Rover (a fictitious example) : entries dated at each run, so the closure of M-040 and M-027
// in the next iteration came in as copies and the questions stayed open.   node --test tests/node/memory_replay.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { addPoint } from "../../web/js/core/history.js";
import { addEntry, closeEntry, reopenEntry, mergeMemory, memoryOf, sameEntry, touched } from "../../web/js/core/memory.js";
import { iteration, withMemory } from "../../tools/mate.mjs";
import { readEntriesWith } from "../../tools/memory.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), tool = (t) => path.join(root, "tools", t);
const dir = mkdtempSync(path.join(tmpdir(), "replay-")), file = (name, v) => { const f = path.join(dir, name); writeFileSync(f, JSON.stringify(v)); return f; };
const Q = "Le pneu : TPE ou silicone ?";

/* The owner's file : a fictitious Rover, a point, two entries of its own (and one by Orbit when `orbit`, so the next ids differ). */
function base(o = {}) {
  const p = { dw: "project/1", id: "rover-essai", name: "Rover (fictif)", parts: [{ id: "RVR-1", name: "Roue" }, { id: "RVR-2", name: "Châssis" }], assemblies: [], boards: [], memory: [] };
  addEntry(p, { kind: "decided", title: "Châssis en aluminium plié", by: "JP" }, { now: "2026-11-30T10:00:00.000Z" });
  addEntry(p, { kind: "question", title: "J2 : UART ou I2C ?", by: "JP" }, { now: "2026-11-30T10:05:00.000Z" });
  if (o.orbit) addEntry(p, { kind: "decided", title: "Branche « roues » fusionnée dans MAIN", by: "Orbit" }, { now: "2026-12-02T09:00:00.000Z" });
  addPoint(p, { label: "Avant les roues", by: "JP", when: "2026-11-30T11:00:00.000Z" });
  return p;
}
/* One iteration, as tools/mate.mjs runs it : its point at `run` (this run, or --when), then its memory entries (--memory). */
async function play(theirs, change, entries, o) {
  const { project, point } = iteration(theirs, change, { label: o.label, by: "Claude", when: o.when || o.run });
  const r = await withMemory(project, entries, { by: "Claude", when: o.when, point });
  return { project, r };
}
const tyre = (doc) => { doc.parts[0].name = "Roue, pneu en TPE"; };
const hub = (doc) => { doc.parts[0].mass = 0.12; };
const entriesN = (when) => file(`n-${when || "sans"}.json`, { ...(when ? { when } : {}), memory: [{ kind: "question", title: Q, links: ["part:RVR-1"], why: "La roue doit tenir 2 h sur gravier." }, { kind: "next", title: "Essai d'usure du pneu", order: 1 }] });
/* The next iteration, written by the 📐 DSG session from ITS file : it closes the question by its id and its date there, without repeating the why. */
const entriesN1 = (q, j2, when) => file(`n1-${q.id}-${when || "sans"}.json`, { ...(when ? { when } : {}), memory: [
  { id: q.id, kind: "question", title: Q, at: q.at, by: "Claude", closed: { how: "answered", note: "TPE retenu (P7)" } },
  { id: j2.id, kind: "question", title: j2.title, at: j2.at, by: "JP", closed: { how: "answered", note: "UART (P7)" } },
  { kind: "session", title: "Itération n+1 : moyeu" }] });
const find = (p, title) => memoryOf(p).filter((e) => e.title === title);

test("the same iteration replayed on two files, then the next one closing a question by its id : the same memory in both", async () => {
  const W = "2026-12-01T10:00:00.000Z", W1 = "2026-12-03T15:00:00.000Z";
  // the 📐 DSG session plays iteration n on 1 December ; the 🔀 MIX replays it on 6 December — the file of entries says its time
  const A = await play(base(), tyre, entriesN(W), { run: "2026-12-01T10:00:07.000Z", label: "Roues" });
  const B = await play(base(), tyre, entriesN(W), { run: "2026-12-06T21:00:00.000Z", label: "Roues" });
  assert.deepEqual(A.project.memory, B.project.memory, "iteration n : the same entries, at the same time");
  assert.equal(find(A.project, Q)[0].at, W); assert.deepEqual(A.r.notes, [], "nothing to say : the time is the file's");
  // iteration n+1, written from the DSG's file, replayed on both — given --when this time
  const q = find(A.project, Q)[0], j2 = find(A.project, "J2 : UART ou I2C ?")[0], E1 = entriesN1(q, j2);
  const A1 = await play(A.project, hub, E1, { when: W1, label: "Moyeu" }), B1 = await play(B.project, hub, E1, { run: "2026-12-06T21:05:00.000Z", when: W1, label: "Moyeu" });
  assert.deepEqual(A1.project.memory, B1.project.memory, "iteration n+1 : the same memory in both files");
  for (const p of [A1.project, B1.project]) {
    const [x] = find(p, Q); assert.equal(find(p, Q).length, 1, "no copy");
    assert.equal(x.id, q.id); assert.equal(x.closed.how, "answered"); assert.equal(x.closed.at, W1); assert.equal(x.closed.by, "Claude");
    assert.equal(x.why, "La roue doit tenir 2 h sur gravier.", "a closure by id keeps what it does not repeat"); assert.equal(x.was, undefined);
    assert.equal(find(p, "J2 : UART ou I2C ?").length, 1); assert.equal(find(p, "J2 : UART ou I2C ?")[0].closed.note, "UART (P7)"); assert.equal(find(p, "J2 : UART ou I2C ?")[0].by, "JP", "the author of an entry stays");
  }
  assert.deepEqual(A1.r.changed.sort(), [j2.id, q.id].sort()); assert.equal(A1.r.added.length, 1); assert.deepEqual(A1.r.notes, []);
  // played again on a file that has it already : nothing comes in twice
  const again = await withMemory(JSON.parse(JSON.stringify(A1.project)), E1, { when: W1 }); assert.deepEqual([again.added, again.changed], [[], []]);
});

test("entries dated at each run (as on v0.342) : the closure still closes the question it names, and the tool says the time was this run's", async () => {
  const A = await play(base(), tyre, entriesN(), { run: "2026-12-01T10:00:07.000Z", label: "Roues" });
  const B = await play(base(), tyre, entriesN(), { run: "2026-12-06T21:00:00.000Z", label: "Roues" });
  assert.notEqual(find(A.project, Q)[0].at, find(B.project, Q)[0].at, "dated at each run : two times");
  assert.match(B.r.notes.join("\n"), /2 entrées sans heure, datées de cette exécution \(2026-12-06T21:00:00\.000Z\) : un rejeu les daterait autrement/);
  const q = find(A.project, Q)[0], j2 = find(A.project, "J2 : UART ou I2C ?")[0], E1 = entriesN1(q, j2);
  const A1 = await play(A.project, hub, E1, { run: "2026-12-03T15:00:00.000Z", label: "Moyeu" }), B1 = await play(B.project, hub, E1, { run: "2026-12-06T21:05:00.000Z", label: "Moyeu" });
  const shape = (p) => memoryOf(p).map((e) => [e.id, e.kind, e.title, e.closed ? e.closed.how : "open", e.was || ""]);
  assert.deepEqual(shape(A1.project), shape(B1.project), "the same entries, closed the same way — only their times differ");
  assert.equal(find(B1.project, Q).length, 1); assert.equal(find(B1.project, Q)[0].closed.how, "answered", "M-040 is closed, not copied");
  assert.equal(find(B1.project, Q)[0].at, find(B.project, Q)[0].at, "its date in this file stays");
  assert.equal(B1.project.memory.filter((e) => e.was).length, 0, "no copy under another number");
});

test("Orbit reads the other file (« Depuis Drive… ») : the same entry dated otherwise is not a copy, and its closure comes with it", async () => {
  const A = await play(base(), tyre, entriesN(), { run: "2026-12-01T10:00:07.000Z", label: "Roues" });
  const B = await play(base(), tyre, entriesN(), { run: "2026-12-06T21:00:00.000Z", label: "Roues" });
  const m = mergeMemory(memoryOf(B.project), memoryOf(A.project)); assert.deepEqual([m.added, m.changed, m.renamed], [[], [], []], "the DSG's file brings nothing twice");
  const q = find(A.project, Q)[0]; closeEntry(A.project, q.id, "answered", { by: "JP", now: "2026-12-04T09:00:00.000Z" });
  const m2 = mergeMemory(memoryOf(B.project), memoryOf(A.project)); assert.deepEqual(m2.changed, [q.id]); assert.equal(m2.added.length, 0);
  const x = m2.list.find((e) => e.id === q.id); assert.equal(x.closed.by, "JP"); assert.equal(x.at, find(B.project, Q)[0].at, "ours keeps its date");
  // reopened here after their closure : ours stands
  const C = JSON.parse(JSON.stringify(B.project)); closeEntry(C, q.id, "answered", { now: "2026-12-04T08:00:00.000Z" }); reopenEntry(C, q.id, { now: "2026-12-05T08:00:00.000Z" });
  assert.equal(mergeMemory(memoryOf(C), memoryOf(A.project)).list.find((e) => e.id === q.id).closed, undefined, "a later reopening is not undone");
  // the rule
  assert.ok(sameEntry({ id: "M-1", at: "a", by: "x", kind: "next", title: "T" }, { id: "M-1", at: "b", by: "x", kind: "next", title: "T" }));
  assert.ok(!sameEntry({ id: "M-1", at: "a", by: "x", kind: "next", title: "T" }, { id: "M-1", at: "b", by: "x", kind: "next", title: "U" }));
  assert.equal(touched({ at: "2026-12-01" }), ""); assert.equal(touched({ at: "a", edited: "2026-12-02", closed: { at: "2026-12-03" } }), "2026-12-03");
  // a closure from a file of entries, without `edited`, closes the entry with the same date and author too (it was ignored before)
  const D = mergeMemory(memoryOf(A.project), [{ ...find(A.project, "Essai d'usure du pneu")[0], closed: { at: "2026-12-05T10:00:00.000Z", how: "done" } }]);
  assert.equal(D.list.find((e) => e.title === "Essai d'usure du pneu").closed.how, "done");
});

test("what does not match is said, never swallowed : an id that is another entry here, an id absent here, numbered otherwise", async () => {
  // the owner's file has an entry by Orbit more : iteration n numbers its entries one further than in the DSG's file
  const A = await play(base(), tyre, entriesN(), { run: "2026-12-01T10:00:07.000Z", label: "Roues" });
  const C = await play(base({ orbit: true }), tyre, entriesN(), { run: "2026-12-06T21:00:00.000Z", label: "Roues" });
  const q = find(A.project, Q)[0], j2 = find(A.project, "J2 : UART ou I2C ?")[0]; assert.notEqual(find(C.project, Q)[0].id, q.id);
  const C1 = await play(C.project, hub, entriesN1(q, j2), { run: "2026-12-06T21:05:00.000Z", label: "Moyeu" }), said = C1.r.notes.join("\n");
  assert.match(said, new RegExp(`${q.id} est ici « Branche « roues » fusionnée dans MAIN » \\(decided\\), pas « ${Q.replace(/[?]/g, "\\?")} » \\(question\\) : elle entre sous un autre numéro, et rien d'ici n'est fermé`));
  assert.equal(memoryOf(C1.project).find((e) => e.title.startsWith("Branche")).closed, undefined, "the entry of Orbit is not closed");
  assert.equal(find(C1.project, "J2 : UART ou I2C ?")[0].closed.how, "answered", "J2 has the same number in both : closed");
  assert.ok(C1.r.renamed.some(([a]) => a === q.id)); assert.deepEqual(C1.r.unmatched.map((u) => u.id), [q.id]);
  // dated by the file, the same entry numbered otherwise is found by its date and author : closed under its number here, and said
  const W = "2026-12-01T10:00:00.000Z", A2 = await play(base(), tyre, entriesN(W), { run: "2026-12-01T10:00:07.000Z", label: "Roues" }), C2 = await play(base({ orbit: true }), tyre, entriesN(W), { run: "2026-12-06T21:00:00.000Z", label: "Roues" });
  const q2 = find(A2.project, Q)[0], C3 = await play(C2.project, hub, entriesN1(q2, find(A2.project, "J2 : UART ou I2C ?")[0], "2026-12-03T15:00:00.000Z"), { run: "2026-12-06T21:05:00.000Z", label: "Moyeu" });
  assert.equal(find(C3.project, Q).length, 1); assert.equal(find(C3.project, Q)[0].closed.how, "answered");
  assert.match(C3.r.notes.join("\n"), new RegExp(`${q2.id} « .* » est ici ${find(C2.project, Q)[0].id} \\(même date, même auteur\\) : fermée sous ce numéro`));
  // a closure of an id this memory does not have
  const lone = await readEntriesWith(file("lone.json", [{ id: "M-090", kind: "question", title: "Ailleurs", closed: { how: "answered" } }]), memoryOf(A.project), "Claude", { when: W });
  assert.match(lone.notes.join("\n"), /M-090 « Ailleurs » n'est pas dans cette mémoire : elle entre telle quelle, fermée/);
  // a bad time is refused
  await assert.rejects(() => readEntriesWith(file("bad.json", { when: "hier", memory: [] }), []), /« when » du fichier d'entrées : une date ISO/);
});

test("the tools : mate.mjs --when dates the point and the entries ; memory.mjs add --when ; a module may export its when", () => {
  const p = base(), proj = path.join(dir, "rover.project.dwiz"); writeFileSync(proj, toDwiz(p));
  const script = path.join(dir, "tyre.mjs"); writeFileSync(script, "export default (doc) => { doc.parts[0].name = 'Roue, pneu en TPE'; };\n");
  const ents = file("cli.json", [{ kind: "question", title: Q }]), out = path.join(dir, "it.dwiz");
  const said = execFileSync("node", [tool("mate.mjs"), proj, out, "--script", script, "--memory", ents, "--when", "2026-12-01T10:00:00.000Z", "--label", "Roues"], { encoding: "utf8" });
  assert.match(said, /mémoire : 1 entrée\(s\) ajoutée\(s\), 0 modifiée\(s\)/); assert.doesNotMatch(said, /sans heure/);
  const d = [fromDwiz(readFileSync(out, "utf8"))].flat()[0]; assert.equal(d.history.points.find((x) => x.label === "Roues").at, "2026-12-01T10:00:00.000Z"); assert.equal(find(d, Q)[0].at, "2026-12-01T10:00:00.000Z");
  const undated = execFileSync("node", [tool("memory.mjs"), "add", proj, path.join(dir, "add.dwiz"), "--entries", ents], { encoding: "utf8" });
  assert.match(undated, /1 entrée sans heure, datée de cette exécution/);
  const mod = path.join(dir, "ents.mjs"); writeFileSync(mod, `export const when = "2026-12-02T08:00:00.000Z";\nexport default [{ kind: "next", title: "Commander les pneus" }];\n`);
  execFileSync("node", [tool("memory.mjs"), "add", proj, path.join(dir, "add2.dwiz"), "--entries", mod, "--when", "2026-12-09T00:00:00.000Z"], { encoding: "utf8" });
  assert.equal(find([fromDwiz(readFileSync(path.join(dir, "add2.dwiz"), "utf8"))].flat()[0], "Commander les pneus")[0].at, "2026-12-02T08:00:00.000Z", "the file's own time first");
  assert.match(read("tools/mate.mjs"), /\[--when ISO\]/); assert.match(read("tools/memory.mjs"), /\[--when ISO\]/); assert.match(read("docs/MEMOIRE.md"), /when/);
});
const read = (p) => readFileSync(path.join(root, p), "utf8");
