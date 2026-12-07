// The lessons of a project : an entry of the memory worth more than its project (JP, 6 décembre 2026 : « qu'est-ce qui va nous permettre de
// repartir pour un projet x et aller un peu plus vite… » ; par menu : « ça va en mémoire automatique… l'expérience d'équipe en quelque sorte »).
//   node --test tests/node/lessons.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { citedRules, lessonHint, lessonsOf, proposeLesson, confirmLesson, unconfirmLesson, dropLesson, setLessonOn, copyLesson, checkCard, ruleOf, lessonGuide, branchLessons, lessonCandidates, lessonRows, LESSON_TO, LESSON_MOMENTS } from "../../web/js/core/lessons.js";
import { addEntry, memoryOf, mergeMemory, tidyEntry } from "../../web/js/core/memory.js";
import { autoNote, AUTO_EVENTS } from "../../web/js/core/memory_auto.js";
import { answerPlan } from "../../web/js/core/memory_ai.js";
import { integrationChecks, lotBrief, addLot, setLot } from "../../web/js/core/lots.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { addOwn, layerOf } from "../../web/js/core/skills.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const now = "2026-12-06T12:00:00.000Z";
const base = () => ({ id: "p1", name: "Essai", parts: [{ id: "P1", name: "Plaque" }], assemblies: [], boards: [], memory: [], reqs: { rows: [{ key: "DEMO2-28", statement: "x" }] } });

test("the rules a text cites : a skill's prefix says its skill, the others are checks ; requirement keys and memory ids are not rules", () => {
  const c = citedRules("PCL-12 tenue, HRN-03 aussi ; M-024, WP-01, DEMO2-28, ICD-001 ne sont pas des règles ; IM-07", base());
  assert.deepEqual(c.map((x) => x.id), ["PCL-12", "HRN-03", "IM-07"]);
  assert.equal(c[0].skill, "pcba-layout"); assert.equal(c[2].skill, "injection-molding"); assert.equal(c[1].skill, undefined, "HRN : a check of the tool (the DFx rules of the harness)");
});

test("Orbit proposes a lesson : a decision that cites a rule, an AI answer undone ; a plain entry carries none", () => {
  const p = base();
  const d = autoNote(p, { type: "review", pn: "X", rev: "A", decision: "refused", why: "PCL-12 non tenue" }, { now });
  assert.equal(d.lesson.state, "proposed"); assert.equal(d.lesson.to, "skill"); assert.equal(d.lesson.domain, "pcba-layout"); assert.equal(d.lesson.from, "cite");
  const f = autoNote(p, { type: "freeze", pn: "Y", rev: "B", author: "JP" }, { now }); assert.equal(f.lesson, undefined, "nothing cited : no lesson");
  const u = autoNote(p, { type: "ai-undo", ask: "épaissir", id: "J-1", out: {} }, { now }); assert.equal(u.lesson.from, "ai-undo"); assert.equal(u.lesson.to, "project");
  assert.equal(lessonHint({ kind: "next", title: "PCL-12" }, p), null, "a next action is not a lesson");
  assert.equal(lessonHint({ kind: "decided", title: "DFA-01 tenu", why: "x" }, p).to, "check");
  for (const k of ["cite", "ai-undo", "lot", "session"]) assert.ok(LESSON_MOMENTS[k], k);
});

test("a person confirms ; an AI never does — an answer's lesson arrives proposed, a confirmed one it repeats stays as it was", () => {
  const p = base(), e = addEntry(p, { kind: "decided", title: "Jour sous la carte", why: "4,3 mm de jour, toron de 3,8 mm" }, { now });
  proposeLesson(p, e.id, { to: "check", context: "Une carte vissée sous un couvercle", happened: "le harnais ne passe pas", now: "vérifier R ≥ 3 D avant de figer les hauteurs" }, { now });
  assert.equal(confirmLesson(p, e.id, {}, { now }), null, "no name, no confirmation");
  const c = confirmLesson(p, e.id, {}, { by: "JP", now }); assert.equal(c.lesson.state, "confirmed"); assert.equal(c.lesson.by, "JP");
  const plan = answerPlan(p, [{ id: e.id, kind: "decided", title: e.title, lesson: { ...c.lesson, now: "autre chose" } }, { kind: "rejected", title: "Nouvelle", why: "w", lesson: { state: "confirmed", by: "IA", to: "skill" } }], { now: "2026-12-06T13:00:00.000Z", by: "IA" });
  const edited = plan.list.find((x) => x.id === e.id), added = plan.list.find((x) => x.title === "Nouvelle");
  assert.equal(edited.lesson.state, "proposed", "a lesson the AI rewrites goes back to proposed"); assert.equal(added.lesson.state, "proposed"); assert.equal(added.lesson.by, undefined);
  const same = answerPlan(p, [{ id: e.id, kind: "decided", title: "Jour sous la carte (titre)", lesson: c.lesson }], { now: "2026-12-06T13:00:00.000Z" });
  assert.equal(same.list.find((x) => x.id === e.id).lesson.state, "confirmed", "the AI repeats the lesson as it is : the person's confirmation stays");
  unconfirmLesson(p, e.id); assert.equal(memoryOf(p)[0].lesson.state, "proposed");
});

test("On / Off, a copy born Off, dropped ; filed in the .dwiz and read back ; merged by id with a teammate", () => {
  const p = base(), e = addEntry(p, { kind: "decided", title: "Évent", why: "IPX4", lesson: { to: "skill", domain: "assembly", now: "une membrane ePTFE sur chaque évent" } }, { now });
  setLessonOn(p, e.id, false); assert.equal(lessonsOf(p, { live: true }).length, 0);
  const cp = copyLesson(p, e.id, { now }); assert.equal(cp.lesson.off, true); assert.equal(cp.lesson.state, "proposed"); assert.notEqual(cp.id, e.id);
  const back = fromDwiz(toDwiz(p)); const B = Array.isArray(back) ? back[0] : back;
  assert.deepEqual(B.memory.find((x) => x.id === e.id).lesson, memoryOf(p).find((x) => x.id === e.id).lesson, "the lesson goes through the .dwiz");
  const theirs = JSON.parse(JSON.stringify(memoryOf(p))); theirs[0] = { ...theirs[0], lesson: { ...theirs[0].lesson, state: "confirmed", by: "JP", at: now, off: false }, edited: "9999-12-31T00:00:00.000Z" }      // later than any edit made here by the real clock (setLessonOn);
  const m = mergeMemory(memoryOf(p), theirs); assert.equal(m.list.find((x) => x.id === e.id).lesson.state, "confirmed", "a teammate's confirmation comes in, like any later edit");
  dropLesson(p, e.id); assert.equal(memoryOf(p).find((x) => x.id === e.id).lesson, undefined); assert.ok(memoryOf(p).find((x) => x.id === e.id), "the entry stays");
  assert.equal(tidyEntry({ id: "M-1", kind: "next", title: "t", lesson: { state: "confirmed", to: "nowhere" } }).lesson.to, "project");
  assert.equal(tidyEntry({ id: "M-1", kind: "next", title: "t", lesson: { state: "proposed", by: "x", at: "y" } }).lesson.by, undefined, "only a confirmed lesson names who confirmed it");
});

test("what a lesson becomes : a house rule of its skill, the card of a PF session written from its words only", () => {
  const p = base(), e = addEntry(p, { kind: "decided", title: "T", lesson: { to: "skill", domain: "assembly", context: "Un boîtier fermé", happened: "un évent sans membrane", now: "Chaque ouverture d'un boîtier fermé a son étanchéité." } }, { now });
  const R = ruleOf(e); assert.equal(R.text, "Chaque ouverture d'un boîtier fermé a son étanchéité."); assert.ok(R.why.includes("évent"));
  const skill = { id: "assembly", sections: [] }, r = addOwn(p, skill, R); assert.ok(layerOf(p, "assembly").own.some((x) => x.id === r.id));
  const C = checkCard({ title: "t", lesson: { to: "check", domain: "wire-harness", context: "carte sous couvercle", happened: "jour trop petit", now: "jour ≥ 2 R du toron" } }, { now });
  assert.match(C.title, /^🛠 PF 12-06 · Harnais de fils · /); assert.ok(C.prompt.includes("orbit-wire-harness")); assert.deepEqual(C.warn, []);
  assert.ok(checkCard({ title: "t", lesson: { to: "check", happened: "RVR-2200-04 trop court" } }).warn.length === 2, "no « now », and a name of an artefact : both said");
});

test("the guide, the candidates, the rows of the report", () => {
  const p = base(); addEntry(p, { kind: "decided", title: "A", why: "parce que" }, { now });
  assert.equal(lessonCandidates(p).length, 1);
  const e = addEntry(p, { kind: "rejected", title: "B", why: "w", lesson: { to: "skill", from: "cite" } }, { now });
  assert.ok(lessonGuide(p).some((g) => g.id === e.id && g.level === "todo"));
  confirmLesson(p, e.id, {}, { by: "JP", now });
  const G = lessonGuide(p); assert.ok(G.some((g) => /ne dit pas « ce qu'on fait maintenant »/.test(g.text))); assert.ok(G.some((g) => /sans skill/.test(g.text)));
  assert.deepEqual(lessonRows(p)[0].slice(0, 2), [e.id, "Règle maison"]);
  assert.equal(Object.keys(LESSON_TO).join(","), "check,skill,library,project");
});

test("a lot capitalises : its integration has « Capitaliser », reading the lessons of its branch ; ticked, Orbit writes it ; the brief asks for lessons", () => {
  const p = base(), lot = addLot(p, { title: "Plateau", artefacts: ["part:P1"] }); setLot(p, lot.id, { branch: "Lot WP-01" });
  addEntry(p, { kind: "decided", title: "x", branch: "Lot WP-01", lesson: { to: "check" } }, { now });
  const cap = integrationChecks(p, p.lots.rows[0]).find((c) => c.id === "capitalize");
  assert.ok(cap && cap.hash === "#/experience" && /0 confirmée, 1 proposée/.test(cap.why));
  const n = autoNote(p, { type: "capitalize", lot: "WP-01", branch: "Lot WP-01", by: "JP", confirmed: [], proposed: ["M-001"] }, { now });
  assert.match(n.title, /WP-01 capitalisé — 0 leçon rangée/); assert.ok(/1 encore proposée/.test(n.why)); assert.ok(AUTO_EVENTS.capitalize);
  assert.match(lotBrief(p, lot.id, { when: now }), /porte une leçon \(`lesson`/);
  assert.deepEqual(branchLessons(p, "Lot WP-01").proposed.map((e) => e.id), ["M-001"]);
  assert.match(read("web/js/modules/lots.js"), /type: "capitalize"/);
});

test("the screens : Produit › Expérience, the lesson card in the Mémoire, the moments said where they are written", () => {
  const xp = read("web/js/modules/experience.js"), card = read("web/js/modules/lesson_card.js"), mem = read("web/js/modules/memory.js"), app = read("web/js/core/app.js");
  assert.match(xp, /registerModule\(\{ key: "experience"/); assert.match(app, /"memory", "experience", "eco"/); assert.match(read("web/js/main.js"), /modules\/experience\.js/);
  assert.match(mem, /lessonSection\(p, e\)/); assert.match(mem, /lessonHint\(e0, x, "cite"\)/);
  assert.match(card, /confirmLesson\(x, e\.id, \{\}, \{ by \}\)/, "a confirmation carries a name typed by a person");
  const all = ["core", "modules"].flatMap((d) => readdirSync(new URL(`../../web/js/${d}`, import.meta.url)).map((f) => read(`web/js/${d}/${f}`))).join("\n");
  assert.match(read("tools/memory.mjs"), /unconfirmed\(e\.lesson\), from: "session"/, "a lesson of a session of Claude arrives proposed");
  for (const [k, M] of Object.entries(LESSON_MOMENTS)) if (k !== "session") for (const w of M.where.split(", ")) assert.ok(all.includes(w.split(" ").pop()) || all.includes(w), `${k} : ${w}`);
});
