/* One reading of what an AI gives back, for every door (core/ai_answer.js, core/ai_guard.js, modules/answer_drop.js ; JP, 6 décembre 2026 :
   « Fichier et .zip partout, maintenant ») : for every kind of artefact the « IA » button hands over (core/stairs.js aiTargetOf), the same answer
   gives the same preview pasted, in a .dwiz or in a .zip ; a .zip of two artefacts is shown as a plan ; a whole exchange package goes to the
   three-way reading ; a locked element is kept, what comes in carries origin « ia », the records and the history of a project stay. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { answerFiles, routeAnswer, exchangeOf, targetKind, guardAnswer, stampIa, KEPT_KEYS, answerAsFile, ANSWER_ACCEPT } from "../../web/js/core/ai_answer.js";
import { aiRead, aiDiff, aiBrief } from "../../web/js/core/ai_loop.js";
import { planAnswer, doorPrompt } from "../../web/js/core/ai_door.js";
import { aiTargetOf } from "../../web/js/core/stairs.js";
import { moreDoc } from "../../web/js/core/ai_more.js";
import { toDwiz } from "../../web/js/core/dwiz.js";
import { dwizFileName } from "../../web/js/core/dwiz_names.js";
import { zip } from "../../web/js/core/zip.js";
import { exchangeFiles } from "../../web/js/core/exchange.js";
import { readPackage } from "../../web/js/core/exchange_read.js";
import { IMPORT_RULES } from "../../web/js/core/format_ref.js";
import { rover } from "./exchange_fixture.mjs";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const enc = new TextEncoder();
const clone = (x) => JSON.parse(JSON.stringify(x));
/** The three ways an answer comes back : pasted in prose, a .dwiz file, a .zip with a note beside it. */
async function threeWays(name, text, target) {
  const pasted = routeAnswer([{ name: "texte collé", text: `Voici la version modifiée.\n\n\`\`\`dwiz\n${text.trimEnd()}\n\`\`\`\n\nÀ vérifier : rien.` }], target);
  const file = await answerFiles([{ name, bytes: enc.encode(text) }]), asFile = routeAnswer(file.texts, target, file.skipped);
  const z = await answerFiles([{ name: "reponse.zip", bytes: zip([{ name, bytes: enc.encode(text) }, { name: "NOTES.md", bytes: enc.encode("Ce que j'ai changé : le nom.") }]) }]), inZip = routeAnswer(z.texts, target, z.skipped);
  return [pasted, asFile, inZip];
}
/** What the preview shows, whatever the way. */
function preview(r, project, before) {
  if (r.way === "one") { const d = aiRead(r.text); return { way: r.way, diff: aiDiff(before, d).map((x) => x.text) }; }
  if (r.way === "many") return { way: r.way, plan: planAnswer(project, r.docs).map((x) => [x.kind, x.id, x.action, x.changes || 0]) };
  return { way: r.way };
}

test("every kind of artefact the « IA » button hands over : the same answer gives the same preview, pasted, in a .dwiz or in a .zip", async () => {
  const p = rover(), part = p.parts.find((x) => !x.step), asm = p.assemblies[0], board = p.boards[0];
  assert.ok(part && asm && board, "the Rover has a part, an assembly and a board");
  const screens = [["parts", [part.id]], ["assembly", [asm.id]], ["pcba", [board.id]], ["drawings", [part.id]], ["fea", [part.id]], ["creepage", [asm.id]], ["icd", []], ["program", []], ["sources", []], ["lots", []]];
  const keys = new Set(screens.map(([k, a]) => (aiTargetOf(k, a, p) || {}).key).filter(Boolean)); keys.add("project");
  for (const k of ["part:", "assembly:", "board:", "drawing:", "case:", "iso:", "icd:", "program:", "project"]) assert.ok([...keys].some((x) => x.startsWith(k)), `a target ${k}`);
  for (const key of keys) {
    const kind = targetKind(key), base = kind === "part" ? part : kind === "assembly" ? asm : kind === "board" ? board : kind === "project" ? { ...clone(p), dw: "project/1" } : moreDoc(p, key);
    assert.ok(base, key);
    const doc = clone(base); doc.name = `${doc.name || doc.id || "x"} (revu par l'IA)`;
    const [a, b, c] = await threeWays(dwizFileName(doc), toDwiz(doc), key);
    assert.equal(a.way, "one", `${key} : pasted`); assert.equal(b.way, "one", `${key} : .dwiz`); assert.equal(c.way, "one", `${key} : .zip`);
    const pa = preview(a, p, base), pb = preview(b, p, base), pc = preview(c, p, base);
    assert.deepEqual(pb, pa, `${key} : the .dwiz gives what the pasted text gives`); assert.deepEqual(pc, pa, `${key} : the .zip gives it too`);
    assert.ok(pa.diff.some((t) => /name/.test(t)), `${key} : the change is seen`);
    assert.ok(c.skipped.some((s) => s.name === "NOTES.md" && /à lire par vous/.test(s.why)), `${key} : the note beside it is said, not applied`);
  }
});

test("a .zip of two artefacts in the board's window : shown as a plan — the board changed, the new part created — the same pasted as one object", async () => {
  const p = rover(), board = clone(p.boards[0]); board.name = "Carte revue";
  const part = { dw: "part/1", id: "P-NEW", name: "Support de carte", material: "PA12", process: "am_sls", features: [{ id: "f1", op: "box", size: [40, 20, 3] }], interfaces: [] };
  const z = await answerFiles([{ name: "reponse.zip", bytes: zip([{ name: dwizFileName(board), bytes: enc.encode(toDwiz(board)) }, { name: dwizFileName(part), bytes: enc.encode(toDwiz(part)) }]) }]);
  const r = routeAnswer(z.texts, `board:${board.id}`, z.skipped); assert.equal(r.way, "many");
  const plan = planAnswer(p, r.docs).map((x) => [x.kind, x.id, x.action]);
  assert.deepEqual(plan.sort(), [["board", board.id, "modify"], ["part", "P-NEW", part.features && plan.find((x) => x[1] === "P-NEW")[2]]].sort());
  assert.ok(plan.some((x) => x[0] === "board" && x[2] === "modify"));
  const pasted = routeAnswer([{ name: "texte collé", text: `\`\`\`json\n${JSON.stringify({ boards: [board], parts: [part] })}\n\`\`\`` }], `board:${board.id}`);
  assert.equal(pasted.way, "many"); assert.deepEqual(planAnswer(p, pasted.docs).map((x) => [x.kind, x.id, x.action]).sort(), plan.sort());
  /* a single .dwiz of another artefact than the screen's is shown as a plan too : never read as the screen's own */
  const other = routeAnswer([{ name: dwizFileName(part), text: toDwiz(part) }], `board:${board.id}`); assert.equal(other.way, "many");
});

test("a whole exchange package dropped on any AI window goes to the three-way reading, never read as an answer", async () => {
  const p = rover(), { files } = exchangeFiles(p, { when: "2026-12-06T12:00:00.000Z" });
  const z = await answerFiles([{ name: "paquet.zip", bytes: zip(files.map((f) => ({ name: f.name, bytes: enc.encode(f.text) }))) }]);
  for (const target of [null, "board:RVR-PCBA", "part:x", "project"]) { const r = routeAnswer(z.texts, target, z.skipped); assert.equal(r.way, "exchange", String(target)); }
  assert.ok(exchangeOf(z.texts)); const pkg = readPackage(z.texts); assert.ok(pkg.manifest && pkg.docs.length > 5 && !pkg.errors.length, "the three-way reading reads the same files");
  /* the files of a folder, picked one by one with their manifest : the same */
  assert.equal(routeAnswer(files.map((f) => ({ name: `paquet/${f.name}`, text: f.text }))).way, "exchange");
});

test("what is refused says why ; an unreadable answer changes nothing", async () => {
  const r = await answerFiles([{ name: "photo.png", bytes: new Uint8Array([137, 80, 78, 71]) }, { name: "piece.step", bytes: enc.encode("ISO-10303-21;\nEND-ISO-10303-21;") }]);
  assert.ok(r.skipped.some((s) => s.name === "photo.png" && /une réponse d'IA ne vient pas/.test(s.why)));
  const w = routeAnswer(r.texts, "board:X", r.skipped); assert.equal(w.way, "none"); assert.ok(w.skipped.some((s) => /STEP s'importe par l'Assemblage/.test(s.why)));
  const bad = await answerFiles([{ name: "casse.zip", bytes: enc.encode("pas une archive") }]); assert.ok(bad.skipped.length && !bad.texts.length);
  assert.equal(routeAnswer([{ name: "texte collé", text: "Bonjour, je n'ai rien changé." }], null).way, "none");
  assert.equal(ANSWER_ACCEPT, ".dwiz,.json,.zip,.txt,.md");
  /* a File of a recent browser has a bytes() METHOD (Chromium) : the data comes from arrayBuffer(), never from the method */
  const like = { name: "P1.part.dwiz", bytes: () => null, arrayBuffer: async () => enc.encode("dwiz part/1\nid P1\n").buffer };
  const got = await answerFiles([like]); assert.equal(got.texts.length, 1); assert.match(got.texts[0].text, /^dwiz part\/1/);
});

test("a locked element is kept as it is ; what comes in carries origin « ia » ; a project keeps its records, history and journal", () => {
  const before = { dw: "part/1", id: "P1", features: [{ id: "f1", op: "box", size: [1, 1, 1], origin: "humain" }, { id: "f2", op: "hole", d: 3 }], interfaces: [] };
  const after = { dw: "part/1", id: "P1", features: [{ id: "f1", op: "box", size: [9, 9, 9] }, { id: "f2", op: "hole", d: 4 }, { id: "f3", op: "fillet", r: 1 }], interfaces: [] };
  const g = guardAnswer("part", before, after);
  assert.deepEqual(g.doc.features.find((f) => f.id === "f1").size, [1, 1, 1], "a person's feature stays"); assert.equal(g.conflicts.length, 1); assert.match(g.conflicts[0].why, /verrouillé/);
  const s = stampIa("part", before, g.doc);
  assert.equal(s.origin, "ia"); assert.equal(s.features.find((f) => f.id === "f2").origin, "ia"); assert.equal(s.features.find((f) => f.id === "f3").origin, "ia"); assert.equal(s.features.find((f) => f.id === "f1").origin, "humain");
  const whole = guardAnswer("part", { ...before, origin: "externe:Onshape" }, after); assert.deepEqual(whole.doc.features, before.features, "a part made elsewhere is not changed by an answer");
  /* an answer that claims an origin for what it changed : not taken */
  const claim = stampIa("part", before, { ...clone(after), features: [{ id: "f2", op: "hole", d: 5, origin: "humain" }] }); assert.equal(claim.features[0].origin, "ia");
  const p = { dw: "project/1", id: "X", parts: [before], history: { points: [1] }, plm: [{ rev: "A" }], aiJournal: [{ id: "j" }] }, ans = { dw: "project/1", id: "X", parts: [after], plm: [], history: null, review: { x: 1 } };
  const gp = guardAnswer("project", p, ans);
  assert.deepEqual(gp.doc.history, p.history); assert.deepEqual(gp.doc.plm, p.plm); assert.deepEqual(gp.doc.aiJournal, p.aiJournal); assert.equal(gp.doc.review, undefined, "a review the answer brings is not taken");
  assert.deepEqual(gp.doc.parts[0].features.find((f) => f.id === "f1").size, [1, 1, 1]);
  for (const k of ["review", "mvp", "plm", "history", "aiJournal"]) assert.ok(KEPT_KEYS.includes(k), k);
});

test("the instructions ask for a file back ; the reference of the formats says what is read ; every door uses the one reading", () => {
  assert.ok(answerAsFile().join(" ").includes(".zip de fichiers .dwiz"));
  assert.match(aiBrief({ dw: "board/1", id: "RVR-PCBA" }, "x"), /RENDS UN FICHIER[^\n]*RVR-PCBA\.board\.dwiz/);
  assert.match(doorPrompt({ parts: [] }, { ask: "x" }), /UN FICHIER : un \.zip de fichiers \.dwiz/);
  assert.match(read("web/js/core/eco.js"), /Rends-les en FICHIERS/);
  assert.ok(IMPORT_RULES.accepts.some((l) => /Une seule lecture de la réponse/.test(l) && /exchange@1|paquet d'échange/.test(l)));
  assert.match(read("docs/FORMAT.md"), /Une seule lecture de la réponse/);
  const loop = read("web/js/modules/ai_loop.js"), door = read("web/js/modules/shop_ai.js"), eco = read("web/js/modules/eco_import.js");
  assert.match(loop, /routeAnswer\(/); assert.match(loop, /answerPicker\(/); assert.match(loop, /dropOn\(m\.box/); assert.match(loop, /applyPlan\(/); assert.match(loop, /stampIa\(/);
  assert.match(door, /routeAnswer\(/); assert.match(door, /answerFiles\(/); assert.match(eco, /answerFiles\(/); assert.match(eco, /o\.texts/);
  for (const f of ["elab", "render", "flex", "flex_tree", "labels", "sw_sheet", "mvp", "memory_ai", "interfaces", "drawing_words"]) assert.match(read(`web/js/modules/${f}.js`), /fileIntoField\(/, `${f} : the answer as a file too`);
  assert.match(read("web/js/core/whats_new.js"), /Importer un fichier/);
});
