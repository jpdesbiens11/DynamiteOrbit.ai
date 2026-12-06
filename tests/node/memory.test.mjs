// The memory of a project : entries, the work queue, the merge with a teammate's file, the mini-scrum and its card, the .dwiz, the history.
//   node --test tests/node/memory.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MEM_KINDS, KIND_ORDER, memoryOf, nextId, addEntry, editEntry, closeEntry, reopenEntry, moveNext, mergeMemory, entryProblems, tidyEntry, scrumOf, scrumText,
  memoryNote, memoryKeysOf, entriesFor, searchMemory, byDay, byArtefact, byBranch, memoryGuide, aiBlock, memoryMd, linkLabel, sortMemory } from "../../web/js/core/memory.js";
import { scrumFigure, scrumSvg, MEM_SHAPES, shortDay, fit } from "../../web/js/core/memory_card.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { addPoint, restoreInto, cut } from "../../web/js/core/history.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const at = (m) => `2026-11-29T10:${String(m).padStart(2, "0")}:00.000Z`;
function sample() {
  const p = { dw: "project/1", id: "x", name: "Module d'essai", description: "Un produit", log: [],
    parts: [{ id: "P-1", name: "Connecteur" }, { id: "P-2", name: "Couvercle" }], assemblies: [{ id: "A-1", name: "Module", instances: [{ id: "i1", part: "P-1" }, { id: "i2", asm: "A-2" }] }, { id: "A-2", name: "Bout", instances: [{ id: "i1", part: "P-2" }] }], boards: [{ id: "B-1", name: "Carte" }] };
  addEntry(p, { kind: "decided", title: "Châssis + plaque porte-modules", why: "La plaque se découpe au laser.", by: "JP", how: "menu", options: ["Plaque découpée", "Plaque imprimée"], chosen: 2, links: ["part:P-1", "req:R-3"], branch: "variante 2" }, { now: at(0) });
  addEntry(p, { kind: "next", title: "Commander les cartes", links: ["board:B-1"] }, { now: at(1) });
  addEntry(p, { kind: "next", title: "Alléger le couvercle", links: ["part:P-2"] }, { now: at(2) });
  addEntry(p, { kind: "question", title: "200 A contre 220 A", gauge: { have: 200, need: 220, unit: "A" }, links: ["part:P-1"] }, { now: at(3) });
  addEntry(p, { kind: "rejected", title: "Concept 2", why: "pas correct", branch: "concept 2", by: "JP" }, { now: at(4) });
  addEntry(p, { kind: "waiting", title: "Revue PCBA", on: "expert", due: "2026-11-30" }, { now: at(5) });
  return p;
}

test("an entry has a kind, a title and the next free id ; the queue keeps its order ; nothing is ever deleted, an entry closes", () => {
  assert.deepEqual(KIND_ORDER, ["next", "waiting", "question", "decided", "rejected", "parked", "session"]);
  for (const k of KIND_ORDER) assert.ok(MEM_KINDS[k].label && MEM_KINDS[k].icon && /^#[0-9a-f]{6}$/.test(MEM_KINDS[k].color), k);
  const p = sample(), L = memoryOf(p);
  assert.deepEqual(L.map((e) => e.id), ["M-002", "M-003", "M-006", "M-004", "M-001", "M-005"], "sorted : the queue first, by its order, then the kinds in their order");
  assert.equal(nextId(L), "M-007"); assert.equal(nextId([]), "M-001"); assert.equal(nextId([{ id: "M-041" }, { id: "X-9" }]), "M-042");
  assert.deepEqual(L.filter((e) => e.kind === "next").map((e) => e.order), [1, 2]);
  assert.ok(moveNext(p, "M-003", -1)); assert.deepEqual(memoryOf(p).filter((e) => e.kind === "next").map((e) => e.id), ["M-003", "M-002"]); assert.equal(moveNext(p, "M-003", -1), false);
  closeEntry(p, "M-003", null, { now: at(9), by: "JP" }); const c = memoryOf(p).find((e) => e.id === "M-003");
  assert.deepEqual(c.closed, { at: at(9), by: "JP", how: "done" }); assert.equal(memoryOf(p).length, 6, "closed, kept");
  reopenEntry(p, "M-003", { now: at(10) }); assert.equal(memoryOf(p).find((e) => e.id === "M-003").closed, undefined);
  editEntry(p, "M-001", { title: "Châssis et plaque porte-modules", at: "2000-01-01" }, { now: at(11) }); const d = memoryOf(p).find((e) => e.id === "M-001");
  assert.equal(d.title, "Châssis et plaque porte-modules"); assert.equal(d.at, at(0), "the date of an entry is that of its writing"); assert.equal(d.edited, at(11));
  assert.deepEqual(entryProblems({ kind: "idée", title: "" }).length, 2); assert.ok(entryProblems({ kind: "next", title: "x", links: ["nowhere:1"] }).length);
  assert.equal(tidyEntry({ id: "M-1", kind: "decided", title: "  a   b  ", options: ["x"], chosen: 3 }).chosen, undefined, "a choice outside the options is dropped");
});

test("the memory goes in the .dwiz right after the description, with its counts in a comment, and comes back the same", () => {
  const p = sample(), text = toDwiz(p), back = fromDwiz(text);
  assert.deepEqual(back.memory, p.memory); assert.equal(back.description, p.description);
  assert.ok(text.indexOf("# Mémoire du projet") > text.indexOf("description") && text.indexOf("# Mémoire du projet") < text.indexOf("# Journal"));
  assert.match(text, /\n# 2 à faire · 1 en attente · 1 question · 1 décidé · 1 écarté · 0 de côté\n/);
  assert.match(text, /\nentry M-001 decided title="Châssis \+ plaque porte-modules"/);
  assert.deepEqual(memoryNote({}), [], "no memory, no comment");
  assert.deepEqual(JSON.parse(JSON.stringify(fromDwiz(toDwiz(p)).memory)), JSON.parse(JSON.stringify(p.memory)), "the keys come back in the order they were written");
});

test("the memory is not in the restore points : going back to a point undoes no decision", () => {
  const p = sample(); assert.ok(!cut(p).some(([k]) => k === "key:memory"), "not cut into the points");
  addPoint(p, { label: "Avant" }); const first = p.history.head; p.parts.push({ id: "P-9", name: "Nouveau" });
  addEntry(p, { kind: "decided", title: "Décidé après le point" }, { now: at(20) }); addPoint(p, { label: "Après" });
  restoreInto(p, first); assert.ok(!p.parts.some((x) => x.id === "P-9"), "the product is back"); assert.ok(memoryOf(p).some((e) => e.title === "Décidé après le point"), "the memory stays");
  assert.match(read("web/js/core/history.js"), /const SKIP = new Set\(\["history", "log", "memory"/);
});

test("merging a teammate's memory : the same entry keeps its latest edit, a new one comes in, a taken id is renumbered", () => {
  const mine = sample().memory, theirs = JSON.parse(JSON.stringify(mine));
  theirs.find((e) => e.id === "M-004").why = "réponse attendue de l'atelier"; theirs.find((e) => e.id === "M-004").edited = at(30);
  theirs.push({ id: "M-007", kind: "session", title: "Itération 6", at: at(31), by: "Claude" }, { id: "M-002", kind: "question", title: "Une autre question", at: at(32), by: "Claude" }, { id: "M-050", kind: "idée", title: "illisible" });
  const m = mergeMemory(mine, theirs);
  assert.deepEqual(m.changed, ["M-004"]); assert.deepEqual(m.added, ["M-007", "M-008"]); assert.deepEqual(m.renamed, [["M-002", "M-008"]]);
  assert.equal(m.list.find((e) => e.id === "M-008").was, "M-002"); assert.equal(m.list.length, 8, "an entry that does not read is left out");
  assert.deepEqual(mergeMemory(m.list, theirs).added, [], "merging twice brings nothing more");
  const older = JSON.parse(JSON.stringify(m.list)); older.find((e) => e.id === "M-004").why = "vieux"; delete older.find((e) => e.id === "M-004").edited;
  assert.deepEqual(mergeMemory(m.list, older).changed, [], "an older edit does not win");
});

test("the mini-scrum : where one stands, the counts, the next three actions, what waits, the decisions, the questions, what was rejected", () => {
  const p = sample(); addPoint(p, { label: "Variante 2", branch: "variante 2" });
  const S = scrumOf(p, { now: at(40), seen: at(2) });
  assert.equal(S.here.label, "Variante 2"); assert.deepEqual(S.counts, { next: 2, waiting: 1, question: 1, decided: 1, rejected: 1, parked: 0, session: 0 });
  assert.deepEqual(S.next.map((e) => e.title), ["Commander les cartes", "Alléger le couvercle"]); assert.equal(S.fresh.length, 3, "written after the last opening");
  assert.ok(S.tree.rejected.has("concept 2"), "a branch rejected as a whole"); assert.equal(S.questions[0].gauge.need, 220);
  const t = scrumText(S); assert.match(t[0], /^Module d'essai · mini-scrum · 2026-11-29$/); assert.ok(t.some((l) => /^Prochaine +1\. Commander les cartes {2}2\. Alléger le couvercle$/.test(l)));
  assert.ok(t.some((l) => /^Écarté +Concept 2$/.test(l)));
});

test("the card of the mini-scrum : one drawing, every figure read from the memory, the pictograms those of the sprite", () => {
  const p = sample(); addPoint(p, { label: "Variante 2", branch: "variante 2" });
  const S = scrumOf(p, { now: at(40) }), F = scrumFigure(S), svg = scrumSvg(S);
  assert.equal(F.width, 240); assert.ok(F.height > 150 && F.height < 260);
  for (const s of ["Reprendre « Module d&apos;essai »", "Commander les cartes", "OÙ ON EN EST", "CE QUI ATTEND", "PROCHAINES ACTIONS", "NE PAS REPROPOSER", "Châssis + plaque porte-modules", "Concept 2", "200 A contre 220 A", "JP · menu", "DynamiteOrbit.ai™"]) assert.ok(svg.includes(s) || svg.includes(s.replace("&apos;", "'")), s);
  assert.ok(!/<script|onload=/i.test(svg)); assert.equal(shortDay("2026-11-30"), "30 nov."); assert.ok(fit("x".repeat(200), 20, { size: 2.5 }).endsWith("…"));
  const empty = scrumSvg(scrumOf({ name: "Vide" }, { now: at(0) })); assert.ok(empty.includes("Aucune prochaine action") && empty.includes("Aucun point posé"));
  const py = read("tools/sketch_icons.py"), nums = (t) => (t.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  for (const [name, shapes] of Object.entries(MEM_SHAPES)) {
    const start = py.indexOf(`"${name}": [`); assert.ok(start > 0, `${name} in tools/sketch_icons.py`);
    const end = py.indexOf("\n    \"", start + 3), chunk = py.slice(start, end > 0 ? end : undefined);
    assert.deepEqual(nums(chunk.slice(chunk.indexOf("["))).slice(0, nums(JSON.stringify(shapes)).length), nums(JSON.stringify(shapes)), `${name} : the same numbers as the sprite`);
    for (const f of ["icons.svg", "icons-crisp.svg"]) assert.match(read(`web/img/${f}`), new RegExp(`id="i-${name}"`), `${f} ${name}`);
  }
  for (const k of KIND_ORDER) assert.ok(MEM_SHAPES[MEM_KINDS[k].icon], `${k} draws its pictogram`);
});

test("finding one's way : by artefact along the structure, by day, by branch, by what a screen shows, by words", () => {
  const p = sample(), L = memoryOf(p), tree = byArtefact(p);
  const a1 = tree.find((n) => n.key === "assembly:A-1"); assert.ok(a1, "the top assembly");
  assert.deepEqual(a1.children.map((n) => n.key), ["part:P-1", "assembly:A-2"]); assert.equal(a1.children[1].children[0].key, "part:P-2", "a part of a sub-assembly, under it");
  assert.equal(a1.total, 3); assert.ok(tree.some((n) => n.key === "board:B-1")); assert.ok(tree.find((n) => n.key === "reqs").children.some((n) => n.key === "req:R-3"));
  assert.ok(tree.find((n) => n.key === "project").entries.some((e) => e.title === "Revue PCBA"), "what is linked to nothing is under the project");
  const D = byDay(p); assert.deepEqual(D.days, ["2026-11-29"]); assert.ok(D.rows.every((r) => r.counts.length === 1));
  assert.deepEqual(byBranch(p).map((g) => g.branch), ["variante 2", "concept 2", ""]);
  assert.deepEqual(memoryKeysOf({ key: "drawing:part:P-1" }), ["part:P-1"]); assert.deepEqual(memoryKeysOf({ key: "case:A-1" }), ["part:A-1", "assembly:A-1"]); assert.deepEqual(memoryKeysOf({ key: "project" }), []);
  assert.deepEqual(entriesFor(L, ["part:P-1"]).map((e) => e.id).sort(), ["M-001", "M-004"]);
  assert.deepEqual(searchMemory(L, "plaque decoupee").map((e) => e.id), ["M-001"], "accents do not count, an option is searched");
  assert.deepEqual(searchMemory(L, "M-004 220").map((e) => e.id), ["M-004"]); assert.equal(searchMemory(L, "").length, L.length);
  assert.equal(linkLabel(p, "part:P-1"), "P-1 · Connecteur"); assert.equal(linkLabel(p, "req:R-3"), "R-3");
});

test("the guide of the memory, the block every AI reads, the Markdown file", () => {
  const p = sample(); addEntry(p, { kind: "waiting", title: "Pièces de l'atelier" }, { now: at(50) }); addEntry(p, { kind: "parked", title: "Galet" }, { now: at(51) });
  const G = memoryGuide(p, { now: "2026-12-05T00:00:00Z" }).map((x) => `${x.level} ${x.text}`);
  assert.ok(G.some((t) => /^todo M-007 : en attente de qui/.test(t))); assert.ok(G.some((t) => /^warn M-006 : l'attente du 2026-11-30 est dépassée/.test(t))); assert.ok(G.some((t) => /^tip M-008 : quand la rouvrir/.test(t)));
  assert.deepEqual(memoryGuide({}).map((x) => x.level), ["tip"]);
  const A = aiBlock(p); assert.match(A, /^MÉMOIRE DU PROJET/); assert.match(A, /Écarté — NE PAS reproposer[^\n]*\n- M-005 Concept 2 — pas correct \[concept 2\]/); assert.equal(aiBlock({}), "");
  const md = memoryMd(p, { foot: "Note de la marque" }); assert.match(md, /^# Mémoire du projet — Module d'essai/); assert.match(md, /## Décidé\n\n- \*\*M-001\*\* Châssis \+ plaque porte-modules — 2026-11-29, JP par menu · variante 2/);
  assert.match(md, /Options vues : Plaque découpée ; \*\*Plaque imprimée\*\* \(retenue\)/); assert.match(md, /Note de la marque\n$/);
  assert.deepEqual(sortMemory([{ id: "M-2", kind: "session", at: at(1) }, { id: "M-1", kind: "next", at: at(0), order: 1 }]).map((e) => e.id), ["M-1", "M-2"]);
});

test("the memory with an AI : what it receives, what it brings back read and previewed — an existing id without a date is an edit", async () => {
  const { memoryPrompt, readMemoryAnswer, answerPlan } = await import("../../web/js/core/memory_ai.js");
  const p = sample(), P = memoryPrompt(p, "relis les questions");
  assert.match(P, /Ce que je te demande : relis les questions/); assert.match(P, /NE PAS reproposer/); assert.match(P, /part:P-1 \(Connecteur\)/); assert.match(P, /entry M-001 decided title="Châssis/);
  const text = "Voici :\n```\nentry M-004 question title=\"200 A contre 220 A\"\n  why=\"Le catalogue donne 200 A à 40 °C.\"\nentry M-020 decided title=\"Garder ce connecteur\" why=\"Le seul qui tienne 80 N.\"\nentry M-021 idea title=\"x\"\n```\nEt voilà.";
  const got = readMemoryAnswer(text); assert.equal(got.entries.length, 3);
  const plan = answerPlan(p, got.entries, { now: at(59), by: "IA" });
  assert.deepEqual(plan.changed, ["M-004"], "kept under its id, without a date of its own : an edit"); assert.deepEqual(plan.added, ["M-020"]); assert.equal(plan.left.length, 1);
  const q = plan.list.find((e) => e.id === "M-004"); assert.equal(q.at, at(3), "its date stays"); assert.equal(q.edited, at(59)); assert.equal(q.gauge.need, 220, "what the answer did not say stays");
  assert.equal(plan.list.find((e) => e.id === "M-020").by, "IA");
  assert.deepEqual(readMemoryAnswer(JSON.stringify({ memory: [{ kind: "next", title: "a" }] })).entries.length, 1); assert.ok(readMemoryAnswer("rien").error); assert.ok(readMemoryAnswer("").error);
});

test("the AI journal keeps the memory before an answer, and « Revenir à avant » gives it back", async () => {
  const { snapshotLists, journalChange, revertEntry } = await import("../../web/js/core/ai_door.js");
  const p = sample(), before = snapshotLists(p), was = JSON.parse(JSON.stringify(p.memory));
  addEntry(p, { kind: "decided", title: "Par l'IA" }, { now: at(30) }); const e = journalChange(before, p, { ask: "mémoire" });
  assert.deepEqual(e.modified.map((m) => m.kind), ["memory"]); revertEntry(p, e.id); assert.deepEqual(p.memory, was);
});

test("Claude's tool : the mini-scrum of a file, entries added to their project without touching anything else", async () => {
  const { readEntries, withEntries } = await import("../../tools/memory.mjs");
  const { writeFileSync, mkdtempSync } = await import("node:fs"); const { tmpdir } = await import("node:os"); const { join } = await import("node:path");
  const dir = mkdtempSync(join(tmpdir(), "mem-")), f = join(dir, "e.json"); writeFileSync(f, JSON.stringify([{ kind: "session", title: "Séance d'essai" }, { kind: "next", title: "Suite", order: 9 }]));
  const p = sample(), list = await readEntries(f, p.memory, "Claude");
  assert.deepEqual(list.map((e) => [e.id, e.by]), [["M-007", "Claude"], ["M-008", "Claude"]]);
  const r = withEntries(p, list); assert.deepEqual(r.added, ["M-007", "M-008"]); assert.deepEqual(r.project.parts, p.parts); assert.equal(memoryOf(p).length, 6, "their project is not changed in place");
  writeFileSync(f, JSON.stringify([{ kind: "idée", title: "" }])); await assert.rejects(() => readEntries(f, []), /genre inconnu/);
});

test("the screens of the memory : a studio, its route, its button, its window, its round trip", () => {
  const screen = read("web/js/modules/memory.js"), ui = read("web/js/core/memory_ui.js"), app = read("web/js/core/app.js");
  assert.match(screen, /registerModule\(\{ key: "memory"/); assert.match(screen, /class: "studio"/); assert.match(screen, /el\("aside", \{ class: "side right" \}\)/);
  assert.match(app, /keys: \["dfx", "dfe", "review", "report", "icd", "program", "history", "memory", "experience", "eco", "skills", "backup"\]/); assert.match(app, /memoryButton\(\), newsButton\(\)/); assert.match(app, /installMemory\(\);/);
  assert.match(read("web/js/main.js"), /import "\.\/modules\/memory\.js";/); assert.match(read("web/js/main.js"), /\/\^memory:\/\.test\(key\) && app\.memoryAi/);
  assert.match(read("web/js/core/stairs.js"), /case "memory": return \{ key: "memory:all"/);
  assert.match(ui, /const PAUSE = 2 \* 3600 \* 1000/); assert.match(ui, /navigator\.webdriver/); assert.match(ui, /reprise\(\{ last \}\)/, "the last opening is read before anything writes over it");
  assert.match(ui, /export function resumeButton/); assert.match(ui, /reprise\(\{ force: true \}\)/); assert.match(ui, /data-memory-resume/);
  assert.match(screen, /resumeButton\(\)/, "Produit › Mémoire has « Reprendre »"); assert.match(ui, /resumeButton\(\{ small: true, before: closePeek \}\)/, "so has the margin of the button « Mémoire »");
  assert.match(read("web/js/modules/history_branches_ui.js"), /mergeMemory\(memoryOf\(store\.project\), memoryOf\(other\)\)/); assert.match(read("web/js/core/team.js"), /mergeMemory\(mine\.memory \|\| \[\], theirs\.memory\)/);
  assert.match(read("web/index.html"), /css\/memory\.css/); assert.match(read("web/js/core/backup.js"), /Mémoire du projet\.md/);
});

test("a file whose product is the one open here only brings its memory, even when work was saved since the last point", async () => {
  const { sameProduct } = await import("../../web/js/core/history_branches.js");
  const p = sample(); addPoint(p, { label: "P" }); p.parts[0].name = "Connecteur, changé depuis le point";
  const theirs = JSON.parse(JSON.stringify(p)); theirs.parts[0] = { name: theirs.parts[0].name, id: theirs.parts[0].id }; addEntry(theirs, { kind: "session", title: "Séance de Claude", by: "Claude" }, { now: at(45) });
  assert.ok(sameProduct(p, theirs), "the memory is not the product, nor the order of the keys"); theirs.parts[1].name = "Autre";
  assert.ok(!sameProduct(p, theirs)); assert.match(read("web/js/modules/history_branches_ui.js"), /const current = sameProduct\(store\.project, other\)/);
});
