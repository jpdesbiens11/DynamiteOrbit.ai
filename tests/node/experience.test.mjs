// The experience a project starts from : the base memory of the platform, the team, its own confirmed lessons — and the instructions that carry
// them (JP, 6 décembre 2026 : « la première installation de la plateforme viendrait avec une mémoire de base » ; par menu : « Français seulement »).
//   node --test tests/node/experience.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BASE_LESSONS, allLessons, lessonsFor, experienceBlock, setLessonOnHere, bonifyLesson, experienceGuide, experienceRows, setTeamExperience, ORIGINS } from "../../web/js/core/experience.js";
import { skillMeta, loadSkills } from "../../web/js/skills/catalog.js";
import { METHOD_HOW } from "../../web/js/core/methods.js";
import { LESSON_TO } from "../../web/js/core/lesson_bits.js";
import { skillsBlock } from "../../web/js/core/skills_prompt.js";
import { addEntry, memoryOf } from "../../web/js/core/memory.js";
import { confirmLesson } from "../../web/js/core/lessons.js";
import { EXCHANGE_KEYS } from "../../web/js/core/exchange_kinds.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const now = "2026-12-06T12:00:00.000Z";

test("the base memory : each lesson its id, a skill, a home, three sentences in French, a source and how it was read ; the checks say their version", () => {
  assert.equal(new Set(BASE_LESSONS.map((x) => x.id)).size, BASE_LESSONS.length, "ids are unique");
  for (const x of BASE_LESSONS) {
    assert.match(x.id, /^XP-\d{3}$/); assert.ok(skillMeta(x.domain), `${x.id} : ${x.domain} is a skill`); assert.ok(LESSON_TO[x.to], x.id);
    for (const k of ["context", "happened", "now", "source"]) assert.ok(String(x[k] || "").length > 15, `${x.id} : ${k}`);
    assert.ok(METHOD_HOW[x.how] && x.how !== "none", `${x.id} : how it was read`);
    assert.ok(/[éèàçù]|\b(le|la|les|un|une|des)\b/.test(x.now), `${x.id} is written in French (JP, par menu : « Français seulement »)`);
    if (x.to === "check") assert.match(x.check || "", /^v0\.\d+\.\d+/, `${x.id} : a check says the version that made it one`);
  }
  assert.ok(BASE_LESSONS.filter((x) => x.to === "check").length >= 7, "the lessons of the Rover already checks of the tool, shown as such");
  assert.ok(BASE_LESSONS.every((x) => /fictif/.test(x.example || x.source)), "the examples are the fictitious ones of the platform");
});

test("read-only : Off in a project, bonified by a lesson of the project that replaces it ; the team's ; what an instruction carries", () => {
  const p = { id: "p", name: "Essai", memory: [] };
  assert.equal(allLessons(p).length, BASE_LESSONS.length); assert.ok(allLessons(p).every((x) => x.origin === "base"));
  setLessonOnHere(p, "XP-001", false); assert.ok(!allLessons(p).some((x) => x.id === "XP-001")); assert.deepEqual(p.experience, { off: ["XP-001"] });
  setLessonOnHere(p, "XP-001", true); assert.equal(p.experience, undefined, "nothing Off : the key leaves the project");
  const b = allLessons(p).find((x) => x.id === "XP-007"), e = bonifyLesson(p, b, { now });
  assert.equal(e.lesson.replaces, "XP-007"); assert.equal(e.lesson.state, "proposed"); assert.ok(!allLessons(p).some((x) => x.id === "XP-007"), "the original goes Off");
  assert.ok(!allLessons(p).some((x) => x.id === e.id), "proposed : not yet carried"); confirmLesson(p, e.id, { now: "Membrane ePTFE et chicane" }, { by: "JP", now });
  assert.ok(allLessons(p).some((x) => x.id === e.id && x.origin === "project" && x.now === "Membrane ePTFE et chicane"));
  setTeamExperience({ lessons: [{ id: "T-ab12", domain: "assembly", to: "skill", now: "Une vis par trou, jamais deux longueurs sur une pièce", by: "ami", from: "Projet B" }] });
  assert.ok(allLessons(p).some((x) => x.id === "T-ab12" && x.origin === "team")); setTeamExperience(null);
  const blk = experienceBlock(p, ["wire-harness"]); assert.match(blk, /XP-001 \(la base\)/); assert.ok(!/XP-007/.test(blk.split("Les autres")[0]), "only the lessons of the skills of the instruction, in full");
  assert.match(blk, /Les autres leçons \(non jointes\) : .*Assemblage \d/);
  assert.ok(Array.isArray(experienceGuide(p)));
  assert.deepEqual(Object.keys(ORIGINS), ["project", "team", "base"]);
  assert.ok(experienceRows(p).some((r) => r[0] === "XP-007" && r[5] === "Off"));
  assert.ok(EXCHANGE_KEYS.experience, "the key of a project has its line in EXCHANGE_KEYS");
});

test("every instruction that carries skills carries the experience of those skills — skillsBlock, the one way", async () => {
  const skills = await loadSkills(["wire-harness", "assembly"]), t = skillsBlock(skills, { memory: [] }, {});
  assert.match(t, /#### L'expérience — ce que les projets d'avant ont appris/); assert.match(t, /XP-002 \(la base\)/);
  assert.ok(!/expérience — ce que/.test(skillsBlock(skills, {}, { experience: false })));
  assert.match(read("web/js/core/skills_prompt.js"), /experienceBlock\(project, books\.map\(\(k\) => k\.id\)\)/);
  assert.equal(lessonsFor({}, ["isolation"]).length, 0);
});
