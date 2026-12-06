// The tools of Claude read and write the experience : memory.mjs (brief, lessons, add), mate.mjs (--memory, --team, ctx.experience),
// gen_skill_packs.mjs (the lessons of each trade in its pack ; --team refused into this repository).   node --test tests/node/experience_tools.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { addEntry } from "../../web/js/core/memory.js";
import { confirmLesson } from "../../web/js/core/lessons.js";
import { publishInto, writeExperience } from "../../web/js/core/team_experience.js";
import { packFiles } from "../../tools/gen_skill_packs.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), tool = (t) => path.join(root, "tools", t);
const now = "2026-12-06T12:00:00.000Z", dir = mkdtempSync(path.join(tmpdir(), "xp-"));
function files() {
  const p = { dw: "project/1", id: "pX", name: "Essai", parts: [], assemblies: [], boards: [], memory: [] };
  const e = addEntry(p, { kind: "decided", title: "Évent", lesson: { to: "skill", domain: "assembly", now: "Une membrane sur chaque évent du projet X" } }, { now });
  confirmLesson(p, e.id, {}, { by: "JP", now });
  addEntry(p, { kind: "decided", title: "À relire", lesson: { to: "check", domain: "wire-harness", now: "Pas encore confirmée" } }, { now });
  const other = { id: "pY", name: "Autre", memory: [] }, f = addEntry(other, { kind: "decided", title: "Clip", lesson: { to: "skill", domain: "wire-harness", now: "Un clip tous les 150 mm sur un toron libre" } }, { now });
  confirmLesson(other, f.id, {}, { by: "ami", now });
  const proj = path.join(dir, "p.project.dwiz"), team = path.join(dir, "team.dwiz");
  writeFileSync(proj, toDwiz(p)); writeFileSync(team, writeExperience(publishInto(null, other, { owner: "ami", now }).doc));
  return { proj, team };
}

test("memory.mjs : the brief says the lessons to confirm and what the project starts from ; « lessons » lists them, or gives the block of some skills", () => {
  const { proj, team } = files();
  const brief = execFileSync("node", [tool("memory.mjs"), "brief", proj, "--team", team], { encoding: "utf8" });
  assert.match(brief, /Leçons +1 à confirmer · ce projet 1 · l'équipe 1 · la base \d+/); assert.match(brief, /\? M-002 Vérification — Pas encore confirmée/);
  const list = execFileSync("node", [tool("memory.mjs"), "lessons", proj, "--team", team], { encoding: "utf8" });
  assert.match(list, /XP-001 +La base/); assert.match(list, /T-\w+ +L'équipe +wire-harness/);
  const blk = execFileSync("node", [tool("memory.mjs"), "lessons", proj, "--team", team, "--skills", "wire-harness"], { encoding: "utf8" });
  assert.match(blk, /\(l'équipe\) Un clip tous les 150 mm/); assert.match(blk, /XP-001 \(la base\)/);
});

test("memory.mjs add and mate.mjs --memory : a lesson of a session of Claude arrives proposed, never confirmed ; the script reads ctx.experience", () => {
  const { proj, team } = files(), ent = path.join(dir, "e.json"), out = path.join(dir, "o.dwiz");
  writeFileSync(ent, JSON.stringify([{ kind: "decided", title: "Jour sous la carte", why: "4,3 mm", lesson: { state: "confirmed", by: "Claude", to: "check", domain: "wire-harness", now: "Vérifier R ≥ 3 D" } }]));
  execFileSync("node", [tool("memory.mjs"), "add", proj, out, "--entries", ent], { encoding: "utf8" });
  const got = [fromDwiz(readFileSync(out, "utf8"))].flat()[0].memory.find((e) => e.title === "Jour sous la carte");
  assert.equal(got.lesson.state, "proposed"); assert.equal(got.lesson.from, "session"); assert.equal(got.lesson.by, undefined);
  const script = path.join(dir, "it.mjs"), out2 = path.join(dir, "o2.dwiz");
  writeFileSync(script, "export default (doc, ctx) => { doc.description = `lessons ${ctx.experience.filter((x) => x.origin === 'team').length}`; };\n");
  execFileSync("node", [tool("mate.mjs"), proj, out2, "--script", script, "--team", team, "--memory", ent, "--label", "essai"], { encoding: "utf8" });
  const d = [fromDwiz(readFileSync(out2, "utf8"))].flat()[0];
  assert.equal(d.description, "lessons 1"); assert.equal(d.memory.find((e) => e.title === "Jour sous la carte").lesson.state, "proposed");
});

test("gen_skill_packs : each pack carries the lessons of its trade — the base in this repository ; the team's only outside it", async () => {
  const pub = await packFiles({}), harness = pub.find((f) => f.name === "orbit-wire-harness/SKILL.md").text;
  assert.match(harness, /## Lessons learned/); assert.match(harness, /XP-001\*\* \(base\)/); assert.ok(!/projet X|Un clip tous les/.test(harness));
  const { proj, team } = files(), withTeam = await packFiles({ project: [fromDwiz(readFileSync(proj, "utf8"))].flat()[0], team: [fromDwiz(readFileSync(team, "utf8"))].flat()[0] });
  assert.match(withTeam.find((f) => f.name === "orbit-wire-harness/SKILL.md").text, /\(team\) Un clip tous les 150 mm/);
  assert.match(withTeam.find((f) => f.name === "orbit-assembly/SKILL.md").text, /\(project\) Une membrane sur chaque évent du projet X/);
  const r = spawnSync("node", [tool("gen_skill_packs.mjs"), "--team", team], { encoding: "utf8" });
  assert.notEqual(r.status, 0); assert.match(r.stderr, /experience of a team is confidential/);
});
