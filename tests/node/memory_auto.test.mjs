// The memory that writes itself (JP, 30 novembre 2026, par menu : « Écrire seul ») and the 25 entries a screen shows
// (« Ne jamais montrer plus que 25 entrées et donner l'option de tout voir l'historique au besoin »).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { autoNote, entryOf, AUTO_EVENTS, AUTO_BY, autoOn, byOrbit } from "../../web/js/core/memory_auto.js";
import { memoryOf, addEntry, recentFirst, SHOW_MAX, entryProblems } from "../../web/js/core/memory.js";
import { snapshotLists, journalChange, revertEntry } from "../../web/js/core/ai_door.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";

const at = (d) => `2026-11-${String(d).padStart(2, "0")}T12:00:00.000Z`;
const base = () => ({ id: "p1", name: "Essai", parts: [{ id: "P1", name: "Plaque" }], assemblies: [], boards: [], memory: [] });

test("an AI answer applied writes a decision signed Orbit, linked to what it changed ; undone, it is closed and the undo is written", () => {
  const p = base(), before = snapshotLists(p);
  p.parts[0].name = "Plaque épaisse"; p.parts.push({ id: "P2", name: "Vis" });
  const j = journalChange(before, p, { ask: "épaissir la plaque" });
  const [d] = memoryOf(p);
  assert.equal(d.kind, "decided"); assert.equal(d.by, AUTO_BY); assert.ok(d.title.includes("épaissir la plaque"));
  assert.deepEqual(d.links.sort(), ["part:P1", "part:P2"]); assert.ok(d.how.endsWith(j.id), "« how » names the journal entry, so the undo finds it");
  assert.ok(/1 créé : P2/.test(d.why) && /1 modifié : P1/.test(d.why));
  revertEntry(p, j.id);
  const back = memoryOf(p).find((e) => e.id === d.id), undo = memoryOf(p).find((e) => e.kind === "rejected");
  assert.equal(back.closed.how, "revisited"); assert.ok(undo && byOrbit(undo) && undo.title.startsWith("Réponse d'IA défaite"));
  assert.equal(p.parts.length, 1, "the product is back");
});

test("an answer that only wrote the memory writes nothing more, and its undo neither", () => {
  const p = base(), before = snapshotLists(p);
  addEntry(p, { kind: "next", title: "Par l'IA" }, { now: at(29) });
  const j = journalChange(before, p, { ask: "mémoire" });
  assert.equal(memoryOf(p).length, 1); revertEntry(p, j.id); assert.equal(memoryOf(p).length, 0);
});

test("each moment writes its entry : merge, abandon (and its taking back), freeze, review, alignment applied or set aside", () => {
  const p = base(), now = at(30);
  const m = autoNote(p, { type: "merge", name: "Concept 6", tip: "P14", take: [{ id: "RVR-CASE" }, { id: "RVR-LID" }], lost: [{ id: "RVR-LID" }], offs: [{}], by: "JP" }, { now });
  assert.equal(m.kind, "decided"); assert.equal(m.branch, "Concept 6"); assert.deepEqual(m.links, ["point:P14"]); assert.ok(/2 changements viennent/.test(m.why) && /Fusionnée par JP/.test(m.why));
  const d = autoNote(p, { type: "drop", name: "Concept 2", tip: "P9" }, { now });
  assert.equal(d.kind, "rejected"); assert.ok(d.title.includes("Concept 2"));
  autoNote(p, { type: "resume", name: "Concept 2", tip: "P9" }, { now });
  assert.equal(memoryOf(p).find((e) => e.id === d.id).closed.note, "branche reprise dans l'Historique");
  const f = autoNote(p, { type: "freeze", pn: "RVR-CTRL", rev: "B", key: "board:CTRL", author: "JP" }, { now });
  assert.deepEqual(f.links, ["board:CTRL"]); assert.ok(/Gelée par JP/.test(f.why));
  const r = autoNote(p, { type: "review", pn: "RVR-CTRL", rev: "B", key: "board:CTRL", decision: "rejected", by: "Expert PCBA", why: "découplage loin", open: ["C12", ""] }, { now });
  assert.ok(r.title.endsWith("refusée")); assert.ok(/Expert PCBA/.test(r.why) && /C12/.test(r.why));
  const a = autoNote(p, { type: "align", key: "REQ-002", title: "4,25 V au plus", why: "le banc le montre", from: "4,20 V", to: "4,25 V" }, { now });
  assert.deepEqual(a.links, ["req:REQ-002"]); assert.ok(/Avant : « 4,20 V »/.test(a.why));
  const x = autoNote(p, { type: "align-drop", key: "REQ-008", title: "plage", why: "..." }, { now });
  assert.equal(x.kind, "rejected");
  for (const e of memoryOf(p)) { assert.deepEqual(entryProblems(e), [], e.id); assert.equal(e.by, AUTO_BY); assert.ok(e.why, `${e.id} says why`); }
});

test("a project switches it off, and keeps that in its .dwiz", () => {
  const p = { ...base(), memoryAuto: false };
  assert.equal(autoOn(p), false); assert.equal(autoNote(p, { type: "drop", name: "B2", tip: "P3" }), null); assert.equal(memoryOf(p).length, 0);
  const back = fromDwiz(toDwiz({ dw: "project/1", ...p })); assert.equal((Array.isArray(back) ? back[0] : back).memoryAuto, false);
  assert.equal(entryOf({ type: "inconnu" }), null);
});

test("every moment of AUTO_EVENTS is called by a screen or the journal", () => {
  const src = [];
  for (const dir of ["web/js/core", "web/js/modules", "web/js/pcba"]) for (const f of readdirSync(dir)) if (f.endsWith(".js") && f !== "memory_auto.js") src.push(readFileSync(`${dir}/${f}`, "utf8"));
  const all = src.join("\n");
  for (const t of Object.keys(AUTO_EVENTS)) assert.ok(all.includes(`type: "${t}"`) || (t === "drop" || t === "resume") && all.includes('type: on ? "drop" : "resume"'), `the moment « ${t} » is written somewhere`);
  assert.match(readFileSync("web/js/core/ai_door.js", "utf8"), /autoNote\(project, \{ type: "ai", ask: entry\.ask, journal: entry \}/);
});

test("a screen never shows more than 25 entries : the most recent, in the order of the list — all when asked", () => {
  const list = Array.from({ length: 40 }, (_, i) => ({ id: `M-${String(i + 1).padStart(3, "0")}`, kind: "decided", title: `D${i}`, at: at(1 + (i % 28)) }));
  const R = recentFirst(list); assert.equal(SHOW_MAX, 25); assert.equal(R.shown.length, 25); assert.equal(R.total, 40); assert.equal(R.hidden, 15);
  const kept = new Set(R.shown.map((e) => e.id)), cut = list.filter((e) => !kept.has(e.id));
  assert.ok(Math.min(...R.shown.map((e) => Date.parse(e.at))) >= Math.max(...cut.map((e) => Date.parse(e.at))), "the newest are kept");
  assert.deepEqual(R.shown.map((e) => e.id), list.filter((e) => kept.has(e.id)).map((e) => e.id), "in the order of the list");
  assert.equal(recentFirst(list, true).shown.length, 40); assert.equal(recentFirst(list.slice(0, 10)).hidden, 0);
  const screen = readFileSync("web/js/modules/memory.js", "utf8"), ui = readFileSync("web/js/core/memory_ui.js", "utf8");
  assert.match(screen, /recentFirst\(shownList\(p\), st\.all\)/); assert.match(screen, /data-memory-cap/); assert.match(screen, /Tout voir \(\$\{R\.total\}\)/);
  assert.match(ui, /\.slice\(0, SHOW_MAX\)/, "the margin too");
});
