/* The Skills (JP, 1er décembre 2026 : « un bouton "Skill" pour chaque module… voir et lire les règles que l'IA doit suivre… ajouter des règles… les
   bonifier » ; « export/import or EDIT functions to manage the skill content »). Every screen of the top bar follows a skill ; every skill holds what a
   rule book must hold — levels, why, sources that exist and say how they were read, checks the tool really has ; the house layer of a project is
   edited, bonified, put Off ; it leaves as an agent skill and comes back the same ; teammates' rules merge ; an AI answer is journaled and undone ;
   the packs of the repository are up to date.   node --test tests/node/skills.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { SKILLS, SKILL_GROUPS, skillsFor, skillsOfTarget, loadSkill, loadSkills } from "../../web/js/skills/catalog.js";
import { skillView, activeRules, addOwn, bonify, setOwn, copyOwn, removeOwn, setIndustry, skillFiles, skillSingle, skillBrief, readSkillText, readRuleLine, importPlan, applyImport, planCount, mergeSkills, skillGuide, skillRows, agentDescription, LEVELS, layerOf } from "../../web/js/core/skills.js";
import { NAV } from "../../web/js/core/app.js";
import { stairOf, aiTargetOf } from "../../web/js/core/stairs.js";
import { snapshotLists, journalChange, revertEntry } from "../../web/js/core/ai_door.js";
import { putDefinition } from "../../web/js/core/history.js";
import { ecoFiles } from "../../web/js/core/eco.js";
import { toolChecks } from "../../tools/skill_from_json.mjs";
import { packFiles } from "../../tools/gen_skill_packs.mjs";

const HOW = new Set(["read", "page", "excerpt", "unread", "usual", "own", "tested"]);
const all = await loadSkills(SKILLS.map((s) => s.id)), byId = Object.fromEntries(all.map((s) => [s.id, s]));
const P = () => ({ id: "P1", name: "Essai", parts: [], assemblies: [], boards: [] });
const first = (s) => s.sections[0].rules[0];

test("every screen of the top bar follows at least one skill, and every skill has its rule book", () => {
  const keys = NAV.flatMap((g) => g.keys).filter((k) => k !== "skills");
  assert.deepEqual(keys.filter((k) => !skillsFor(k).length), [], "a screen of the top bar without a skill : give it its line in skills/catalog.js (screens)");
  for (const s of SKILLS) { assert.ok(existsSync(new URL(`../../web/js/skills/data/${s.id}.js`, import.meta.url)), `skills/data/${s.id}.js`); assert.ok(SKILL_GROUPS.some((g) => g.id === s.group)); assert.match(s.prefix, /^[A-Z]+$/); }
  assert.equal(new Set(SKILLS.map((s) => s.prefix)).size, SKILLS.length, "one prefix per skill");
  assert.deepEqual(skillsFor("pcba").map((s) => s.id), ["pcba-circuit", "pcba-layout"], "the PCBA : the circuit first, then the layout");
  assert.deepEqual(skillsOfTarget("board:B1"), ["pcba-circuit", "pcba-layout"]); assert.deepEqual(skillsOfTarget("part:X"), ["mech-parts"]);
});

test("every rule book : unique ids of its prefix, known levels, why, existing sources that say how they were read, real checks of the tool", async () => {
  const checks = await toolChecks();
  for (const s of all) {
    const ids = new Set(), src = new Set(s.sources.map((x) => x.id)), rules = s.sections.flatMap((x) => x.rules), texts = new Set();
    assert.ok(s.when && s.when.length > 20, `${s.id} says when it is used`); assert.ok(src.has("practice") || s.id === "co-design", `${s.id} has the source « practice »`);
    for (const x of s.sources) { assert.ok(HOW.has(x.how), `${s.id} source ${x.id} : how « ${x.how} »`); assert.ok(x.title, `${s.id} source ${x.id} has a title`); if (x.how === "read" || x.how === "page") assert.match(x.url, /^https?:\/\//, `${s.id} source ${x.id} read : its address`); }
    for (const sec of s.sections) { assert.ok(sec.id && sec.title, `${s.id} : a section has an id and a title`); assert.ok(sec.rules.length, `${s.id} : section ${sec.id} is empty`); }
    for (const r of rules) {
      assert.match(r.id, new RegExp(`^${s.prefix}-\\d+$`), `${s.id} : id ${r.id}`); assert.ok(!ids.has(r.id), `${s.id} : ${r.id} twice`); ids.add(r.id);
      assert.ok(LEVELS[r.level], `${r.id} : level ${r.level}`); assert.ok(r.text && r.text.length <= 400, `${r.id} : text`); assert.ok(r.why, `${r.id} says why`);
      assert.ok(!texts.has(r.text), `${r.id} : the same text as another rule`); texts.add(r.text);
      assert.ok(r.src.length && r.src.every((x) => src.has(x)), `${r.id} : its sources exist (${r.src})`);
      if (r.check) assert.ok(checks.has(r.check), `${r.id} : « ${r.check} » is a check of the tool`);
    }
    if (s.id !== "co-design") { assert.ok(rules.length >= 30, `${s.id} : ${rules.length} rules — a rule book of the trade holds at least 30`); assert.ok(rules.some((r) => r.level === "must"), `${s.id} has MUST rules`); assert.ok(s.review.length >= 5 && s.deliverables.length >= 3, `${s.id} : review and deliverables`); }
  }
});

test("the house layer : add, bonify, rewrite, copy born Off, remove (the industry rule comes back), put Off — and the view merges them", () => {
  const s = byId["pcba-layout"], p = P(), r0 = first(s);
  const h1 = addOwn(p, s, { text: "Keep 1 mm from the board edge for every SMD part on our panels", why: "Our depaneling router chips parts closer than that", level: "must", section: s.sections[0].id, now: new Date("2026-12-01") });
  assert.equal(h1.id, "PCL-H1"); assert.equal(h1.on, true);
  const h2 = bonify(p, s, r0.id, { text: `${r0.text} (house wording)` }); assert.equal(h2.id, "PCL-H2"); assert.equal(h2.replaces, r0.id); assert.ok(layerOf(p, s.id).off.includes(r0.id));
  const v = skillView(s, p), rows = v.sections.flatMap((x) => x.rules), at = rows.findIndex((x) => x.id === r0.id);
  assert.equal(rows[at + 1].id, "PCL-H2", "the bonified rule stands right after the rule it replaces"); assert.equal(rows[at].on, false); assert.equal(rows[at].replacedBy, "PCL-H2");
  assert.equal(v.counts.house, 2); assert.equal(v.counts.off, 1);
  const act = activeRules(s, p); assert.deepEqual(act.slice(0, 2).map((x) => x.id).sort(), ["PCL-H1", "PCL-H2"], "house rules first"); assert.ok(!act.some((x) => x.id === r0.id));
  setOwn(p, s, "PCL-H1", { level: "should", text: "Keep 1.2 mm" }); assert.equal(layerOf(p, s.id).own[0].level, "should");
  const c = copyOwn(p, s, "PCL-H1"); assert.equal(c.on, false); assert.equal(c.id, "PCL-H3");
  assert.ok(removeOwn(p, s, "PCL-H2")); assert.ok(!layerOf(p, s.id).off.includes(r0.id), "removing the bonification puts the industry rule back On");
  setIndustry(p, s, r0.id, false); assert.ok(layerOf(p, s.id).off.includes(r0.id)); setIndustry(p, s, r0.id, true); assert.ok(!layerOf(p, s.id).off.includes(r0.id));
  removeOwn(p, s, "PCL-H1"); removeOwn(p, s, "PCL-H3"); assert.equal(p.skills, undefined, "an empty layer leaves nothing in the project");
});

test("out as an agent skill, and back : SKILL.md and rules.json bring the house rules and what is Off", () => {
  const s = byId["pcba-circuit"], p = P(), r0 = first(s), r1 = s.sections[0].rules[1];
  addOwn(p, s, { text: "Fuse every cell tap with a 0.5 A thin-film fuse at the connector", why: "An unfused tap shorted in the harness burns the PCB", level: "must" });
  bonify(p, s, r0.id, { text: `${r0.text} — house version` }); setIndustry(p, s, r1.id, false);
  const files = skillFiles(s, p, { project: "Essai", now: new Date("2026-12-01") }), md = files[0].text;
  assert.deepEqual(files.map((f) => f.name), ["orbit-pcba-circuit/SKILL.md", "orbit-pcba-circuit/references/sources.md", "orbit-pcba-circuit/references/review.md", "orbit-pcba-circuit/rules.json"]);
  const fm = /^---\nname: (.*)\ndescription: (.*)\n---\n/.exec(md); assert.ok(fm, "the frontmatter an agent loads"); assert.equal(fm[1], "orbit-pcba-circuit"); assert.ok(fm[2].length <= 1024 && !/[<>]/.test(fm[2])); assert.match(fm[2], /Use when/);
  assert.ok(md.split("\n").length < 500, "SKILL.md under 500 lines"); assert.match(md, /## Not applied in this project/);
  for (const f of [md, skillSingle(s, p), files[3].text]) {
    const got = readSkillText(f), fresh = P(), plan = importPlan(s, fresh, got);
    assert.equal(plan.add.length, 2, "the house rule and the bonification come back"); assert.equal(plan.add.filter((a) => a.replaces === r0.id).length, 1, "the bonification still replaces its rule");
    assert.ok(plan.off.includes(r1.id), "what was Off stays Off"); assert.ok(!plan.off.includes(r0.id), "the replaced rule goes Off with its bonification, not twice"); assert.equal(plan.left.length, 0);
    applyImport(fresh, s, plan); const L = layerOf(fresh, s.id);
    assert.equal(L.own.length, 2); assert.ok(L.off.includes(r0.id) && L.off.includes(r1.id));
    assert.equal(planCount(importPlan(s, fresh, got)), 0, "read twice, nothing new");
  }
});

test("what an AI writes back : a House rules section, a tagged rule in a section, a bonified industry rule, a rule of another skill left out", () => {
  const s = byId["pcba-layout"], r0 = first(s), sec = s.sections[1];
  const answer = ["Here is what I propose.", "", "### House rules", "- Put a 2 mm keep-out around every mounting hole on both layers — Why: the washer bites the copper", "",
    `### ${sec.title}`, "- [MUST, house] Route every net above 30 V on inner layers — Why: our coating is optional", `- **${r0.id}** [MUST] ${r0.text} Always.`, "- **PCC-01** [MUST] Something of the circuit skill", "", "## Not applied in this project", "", `- ${s.sections[2].rules[0].id}`].join("\n");
  const got = readSkillText(answer), plan = importPlan(s, P(), got);
  assert.equal(plan.add.length, 2); assert.equal(plan.add[0].section, "house"); assert.equal(plan.add[1].section, sec.id); assert.equal(plan.add[1].level, "must");
  assert.equal(plan.bonify.length, 1); assert.equal(plan.bonify[0].of, r0.id); assert.deepEqual(plan.off, [s.sections[2].rules[0].id]); assert.equal(plan.left.length, 1, "PCC-01 is not a rule of this skill");
  assert.equal(readRuleLine("- **PCL-H3** [TIP, house, replaces PCL-02] Text — Why: because · Sources: practice").replaces, "PCL-02");
  assert.ok(readSkillText("nothing here").error);
  const other = importPlan(s, P(), { skill: "drawings", rules: [], off: [] }); assert.equal(other.left.length, 1, "a file of another skill is said, not applied");
});

test("teammates : their house rules come in, renumbered when the id is taken, Off stays Off, nothing is erased", () => {
  const s = byId["assembly"], mine = P(), theirs = P();
  addOwn(mine, s, { text: "Mine", why: "w" }); addOwn(theirs, s, { text: "Theirs", why: "w" }); addOwn(theirs, s, { text: "Mine", why: "w" }); setIndustry(theirs, s, first(s).id, false);
  const m = mergeSkills(mine.skills, theirs.skills), L = m.skills.assembly;
  assert.deepEqual(L.own.map((r) => [r.id, r.text]), [["ASM-H1", "Mine"], ["ASM-H2", "Theirs"]], "the same text is not doubled ; a taken id is renumbered"); assert.equal(L.own[1].was, "ASM-H1");
  assert.ok(L.off.includes(first(s).id)); assert.equal(m.added.length, 1);
});

test("the AI and the skills : the brief puts the house rules first ; the common loop, the ecosystem package and the report carry them", () => {
  const s = byId["drawings"], p = P(); addOwn(p, s, { text: "Every drawing carries our standard note block N-12", why: "Our customers' incoming inspection asks for it", level: "must" });
  const b = skillBrief(s, p); assert.ok(b.indexOf("DWG-H1") < b.indexOf(first(s).id), "house rules before industry rules"); assert.match(b, /MUST/);
  const files = ecoFiles({ ...p, parts: [{ id: "A", name: "A" }] }, { target: { key: "part:A", label: "A" }, skills: [byId["mech-parts"]] });
  assert.ok(files.some((f) => f.name === "skill-mech-parts.md")); assert.match(files[0].text, /skill-mech-parts\.md/);
  assert.deepEqual(skillRows(p).map((r) => r.slice(0, 3)), [["drawings", "DWG-H1", "MUST"]]);
  assert.ok(skillGuide(s, P()).some((g) => g.level === "tip"), "no house rule : the guide invites one");
  assert.ok(skillGuide(s, { ...P(), skills: { drawings: { own: [{ id: "DWG-H1", text: "x", why: "" }], off: [] } } }).some((g) => g.level === "todo"), "a house rule without why is to be entered");
  assert.ok(agentDescription(s).length <= 1024);
});

test("an AI answer on a skill is journaled and undone ; a return to a point keeps the house rules", () => {
  const s = byId["simulation"], p = P(), before = snapshotLists(p);
  addOwn(p, s, { text: "Run three meshes for every result we report", why: "Review board asks for convergence" });
  const e = journalChange(before, p, { ask: "bonify" }); assert.ok(e && e.modified.some((m) => m.kind === "skills"));
  revertEntry(p, e.id); assert.equal(p.skills, undefined, "« Revenir à avant » takes the rules of that answer away");
  const q = P(); addOwn(q, s, { text: "Keep", why: "w" }); putDefinition(q, { id: "P1", name: "Old point", parts: [], assemblies: [] });
  assert.equal(layerOf(q, s.id).own.length, 1, "going back to a point takes no house rule away");
});

test("the Skills screen : the step up leads back to where one came from ; the « IA » button hands the skill", () => {
  const p = P();
  assert.equal(stairOf("skills", ["pcba-layout", "pcba/B1"], p).hash, "#/pcba/B1"); assert.equal(stairOf("skills", ["pcba-layout"], p), null);
  assert.equal(aiTargetOf("skills", ["hil"], p).key, "skill:hil");
  const ui = readFileSync(new URL("../../web/js/core/skill_ui.js", import.meta.url), "utf8"); assert.match(ui, /head-skill/); assert.match(ui, /\.head-share/, "after « Partager »");
  assert.match(readFileSync(new URL("../../web/js/core/app.js", import.meta.url), "utf8"), /installSkill\(\)/);
});

test("the packs are where Claude Code reads them (.claude/skills) and up to date — node tools/gen_skill_packs.mjs", async () => {
  for (const f of await packFiles()) { const p = new URL(`../../.claude/skills/${f.name}`, import.meta.url); assert.ok(existsSync(p), `.claude/skills/${f.name} — run node tools/gen_skill_packs.mjs`); assert.equal(readFileSync(p, "utf8"), f.text, `.claude/skills/${f.name} is up to date — run node tools/gen_skill_packs.mjs`); }
  for (const f of (await packFiles()).filter((x) => /SKILL\.md$/.test(x.name))) { const name = /^name: (.*)$/m.exec(f.text)[1]; assert.equal(`${name}/SKILL.md`, f.name, "the folder is the name of the skill"); assert.ok(f.text.startsWith("---\n"), "the frontmatter first"); }
  assert.ok(!existsSync(new URL("../../skills/orbit", import.meta.url)), "one place for the packs");
});

/* The rules read in French (JP, 4 décembre 2026 : « les règles en français avec tous les termes techniques et les termes "skill" en anglais
   pour faciliter la revue ») : every skill has its French words — every rule, section and line —, the same numbers as the English ; what is
   read in French is a copy for the eyes : the agent skill, the AI and the import stay English. */
test("every skill reads in French : all its rules, sections and lines, the same numbers as the English", async () => {
  const { loadSkillFr } = await import("../../web/js/skills/catalog.js"), { numbersOf } = await import("../../tools/skill_from_json.mjs");
  for (const s of all) {
    const fr = await loadSkillFr(s.id); assert.ok(fr, `web/js/skills/fr/${s.id}.js`); assert.ok(fr.when);
    for (const sec of s.sections) { assert.ok(fr.sections[sec.id], `${s.id} : section ${sec.id} in French`);
      for (const r of sec.rules) { const t = fr.rules[r.id]; assert.ok(t && t[0] && t[1], `${r.id} in French`); assert.equal(numbersOf(t[0]), numbersOf(r.text), `${r.id} : the same numbers`); assert.equal(numbersOf(t[1]), numbersOf(r.why), `${r.id} : the same numbers in why`); } }
    assert.equal(Object.keys(fr.rules).length, s.sections.flatMap((x) => x.rules).length, `${s.id} : no rule that is not in the skill`);
    for (const k of ["review", "deliverables", "gaps"]) assert.equal(fr[k].length, s[k].length, `${s.id} : ${k}`);
  }
});

test("French for the eyes only : localize keeps ids and the English beside ; the agent skill and the AI stay English ; the review document carries both", async () => {
  const { loadSkillFr } = await import("../../web/js/skills/catalog.js"), { localize } = await import("../../web/js/core/skills.js"), { skillReviewDoc, skillReviewMd } = await import("../../web/js/core/skills_doc.js");
  const s = byId["pcba-circuit"], fr = await loadSkillFr("pcba-circuit"), shown = localize(s, fr), r0 = first(s), f0 = shown.sections[0].rules[0];
  assert.equal(f0.id, r0.id); assert.equal(f0.en.text, r0.text); assert.notEqual(f0.text, r0.text); assert.equal(shown.lang, "fr");
  assert.equal(skillFiles(s, P())[0].text, skillFiles(s, P())[0].text); assert.ok(skillFiles(s, P())[0].text.includes(r0.text), "SKILL.md : the English");
  assert.ok(skillBrief(s, P()).includes(r0.text), "the AI : the English");
  const md = skillReviewMd(shown, P()); assert.ok(md.includes(f0.text) && md.includes(`EN : ${r0.text}`));
  const doc = skillReviewDoc(shown, P()); assert.ok(doc.blocks.some((b) => b.type === "table" && b.rows.some((row) => row[1].includes(f0.text) && row[2].includes(r0.text))));
  assert.equal(localize(s, null), s, "no French : the English as it is");
  const ui = readFileSync(new URL("../../web/js/modules/skills.js", import.meta.url), "utf8"); assert.match(ui, /data-skill-lang/); assert.match(ui, /dw\.skills\.lang/);
});
