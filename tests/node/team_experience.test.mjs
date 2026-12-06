// The experience of the team : each member's file, what a project gives it, merged by id, read by every project (JP, 6 décembre 2026, par menu :
// « Confirmée = partagée »).   node --test tests/node/team_experience.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { teamId, sharedOf, publishInto, mergeExperience, teamOf, parseExperience, writeExperience, emptyExperience, takeTeamRules, teamRulesPlan, teamGuide, retireFromTeam } from "../../web/js/core/team_experience.js";
import { addEntry } from "../../web/js/core/memory.js";
import { confirmLesson, unconfirmLesson } from "../../web/js/core/lessons.js";
import { allLessons, setTeamExperience, experienceBlock } from "../../web/js/core/experience.js";
import { addOwn } from "../../web/js/core/skills.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const now = "2026-12-06T12:00:00.000Z";
function project(id, name) {
  const p = { id, name, memory: [] };
  const a = addEntry(p, { kind: "decided", title: "Évent", lesson: { to: "skill", domain: "assembly", now: "Une membrane sur chaque évent" } }, { now });
  const b = addEntry(p, { kind: "decided", title: "Cote", lesson: { to: "project", now: "Propre à ce projet" } }, { now });
  addEntry(p, { kind: "decided", title: "Proposée", lesson: { to: "skill", domain: "assembly", now: "Pas encore relue" } }, { now });
  confirmLesson(p, a.id, {}, { by: "JP", now }); confirmLesson(p, b.id, {}, { by: "JP", now });
  return { p, a, b };
}

test("what a project gives the team : its lessons confirmed, On, not « ce projet seulement » — under an id that does not change", () => {
  const { p, a } = project("pA", "Projet A"), S = sharedOf(p);
  assert.equal(S.length, 1); assert.equal(S[0].id, teamId("pA", a.id)); assert.equal(S[0].from, "Projet A"); assert.equal(S[0].by, "JP");
  assert.equal(teamId("pA", a.id), teamId("pA", a.id)); assert.notEqual(teamId("pA", a.id), teamId("pB", a.id));
});

test("publish : added, changed, retired when the project takes it back — never deleted ; the house rules go with it", () => {
  const { p, a } = project("pA", "Projet A");
  addOwn(p, { id: "assembly", sections: [] }, { text: "Une vis par trou", why: "w", now: new Date(now) });
  let P = publishInto(null, p, { owner: "jp", now });
  assert.deepEqual([P.added.length, P.changed.length, P.retired.length], [1, 0, 0]); assert.equal(P.doc.owner, "jp"); assert.ok(P.doc.skills.assembly.own.length === 1);
  assert.equal(publishInto(P.doc, p, { now }).added.length, 0, "twice : nothing more");
  unconfirmLesson(p, a.id);
  P = publishInto(P.doc, p, { now: "2026-12-07T00:00:00.000Z" }); assert.equal(P.retired.length, 1); assert.equal(P.doc.lessons[0].retired, "2026-12-07");
  assert.equal(retireFromTeam(emptyExperience(), "T-x").lessons.length, 0);
});

test("two members merged by id, the latest standing ; read by every project, its own lessons shown once ; carried by the instructions", () => {
  const A = project("pA", "Projet A"), B = project("pB", "Projet B");
  const da = publishInto(null, A.p, { owner: "jp", now }).doc, db = publishInto(null, B.p, { owner: "ami", now }).doc;
  const t = teamOf(da, [db]); assert.equal(t.lessons.length, 2); assert.equal(t.owner, "jp");
  const later = { ...db, lessons: db.lessons.map((x) => ({ ...x, now: "Membrane ePTFE", at: "2026-12-08" })) };
  const m = mergeExperience(t, later); assert.equal(m.changed.length, 1); assert.equal(m.doc.lessons.find((x) => x.id === db.lessons[0].id).now, "Membrane ePTFE");
  assert.equal(mergeExperience(m.doc, db).changed.length, 0, "an older copy changes nothing");
  setTeamExperience(t);
  const L = allLessons(A.p); assert.equal(L.filter((x) => x.origin === "team").length, 1, "the other project's lesson ; this one's is the project's");
  assert.ok(L.some((x) => x.origin === "project" && x.id === A.a.id));
  assert.match(experienceBlock({ id: "pC", memory: [] }, ["assembly"]), /\(l'équipe\) Une membrane sur chaque évent/);
  setTeamExperience(null);
});

test("the file : .dwiz written and read back exactly ; a file that is not one is refused ; the team's house rules taken in one step", () => {
  const { p } = project("pA", "Projet A"); addOwn(p, { id: "assembly", sections: [] }, { text: "Une vis par trou", why: "w", now: new Date(now) });
  const d = publishInto(null, p, { owner: "jp", now }).doc, text = writeExperience(d);
  assert.match(text, /^dwiz experience\/1/); assert.match(text, /lesson T-/);
  assert.deepEqual(parseExperience(text), d); assert.deepEqual(parseExperience(JSON.stringify(d)), d);
  assert.throws(() => parseExperience("dwiz project/1 x"), /pas une expérience d'équipe/);
  const q = { id: "pC", memory: [] }; assert.equal(teamRulesPlan(q, d).added.length, 1); takeTeamRules(q, d); assert.equal(q.skills.assembly.own[0].text, "Une vis par trou");
  assert.ok(teamGuide(q, null)[0].text.includes("Synchroniser"));
  assert.ok(teamGuide(p, emptyExperience()).some((g) => /pas encore dans l'expérience d'équipe/.test(g.text)));
});

test("the screen : a section of Produit › Expérience, the member's own file in his Drive, the cache read by every project", () => {
  const ui = read("web/js/modules/team_experience_ui.js");
  assert.match(ui, /role: "experience"/); assert.match(ui, /session\.drive\.replace\(id/); assert.match(ui, /pickInDrive\(/); assert.match(ui, /setTeamExperience\(t\)/);
  assert.match(read("web/js/modules/experience.js"), /teamSection\(p, \(\) => draw\(\)\)/);
  assert.ok(!/@[a-z0-9._-]+\.(com|ca|org)/i.test(ui), "no address in the code");
});
