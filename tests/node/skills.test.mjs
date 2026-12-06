/* The Skills (JP, 1er décembre 2026 : « un bouton "Skill" pour chaque module… voir et lire les règles que l'IA doit suivre… ajouter des règles… les
   bonifier » ; « export/import or EDIT functions to manage the skill content »). Every screen of the top bar follows a skill ; every skill holds what a
   rule book must hold — levels, why, sources that exist and say how they were read, checks the tool really has ; the house layer of a project is
   edited, bonified, put Off ; it leaves as an agent skill and comes back the same ; teammates' rules merge ; an AI answer is journaled and undone ;
   the packs of the repository are up to date.   node --test tests/node/skills.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { SKILLS, SKILL_GROUPS, SKILL_FAMILIES, PROCESS_PLAN, RULE_MOVES, SECTION_MOVES, skillsFor, skillsOfTarget, processSkillOf, familyOf, skillMeta, loadSkill, loadSkills } from "../../web/js/skills/catalog.js";
import { PROCESSES } from "../../web/js/cad/materials.js";
import { migrateSkills, hasMoves, mustChecks, skillView, activeRules, addOwn, bonify, setOwn, copyOwn, removeOwn, setIndustry, skillFiles, skillSingle, skillBrief, readSkillText, readRuleLine, importPlan, applyImport, planCount, mergeSkills, skillGuide, skillRows, agentDescription, LEVELS, layerOf } from "../../web/js/core/skills.js";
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
    /* JP, 6 décembre 2026, par menu : « L'essentiel + vérifications » — no floor of rules : the MUST and the numbers that count, each MUST held by a
       check of the tool or saying why not (a process skill) ; its review and its deliverables */
    if (s.id !== "co-design") { assert.ok(rules.some((r) => r.level === "must"), `${s.id} has MUST rules`); assert.ok(s.review.length >= 5 && s.deliverables.length >= 3, `${s.id} : review and deliverables`); }
    if (familyOf(s.id).id === "process") for (const r of rules.filter((x) => x.level === "must")) assert.ok(r.check || (r.nocheck && r.nocheck.length > 10), `${r.id} : a MUST of a process skill has its check, or says why the tool cannot hold it (nocheck)`);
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

/* The skills by process, then by topic (JP, 6 décembre 2026 : « réorganiser les skills par procédés… et le reste par sujet clé de l'industrie »). */
test("two families : every process of the tool has its process skill, one prefix each ; the skill of a part follows its process", () => {
  assert.deepEqual(SKILL_FAMILIES.map((f) => f.id), ["process", "topic"]); assert.ok(SKILL_GROUPS.every((g) => SKILL_FAMILIES.some((f) => f.id === g.family)));
  for (const k of Object.keys(PROCESSES).filter((x) => x !== "purchased")) assert.ok(processSkillOf(k), `the process « ${k} » has its skill in PROCESS_PLAN`);
  assert.equal(processSkillOf("purchased"), null);
  const all = [...SKILLS, ...PROCESS_PLAN.filter((s) => !s.ready)];
  assert.equal(new Set(all.map((s) => s.id)).size, all.length, "one id per skill"); assert.equal(new Set(all.map((s) => s.prefix)).size, all.length, "one prefix per skill");
  for (const s of PROCESS_PLAN) { assert.equal(familyOf(s.id).id, "process"); assert.equal(!!skillMeta(s.id), s.ready, `${s.id} : listed when ready`); if (s.ready) assert.ok(existsSync(new URL(`../../web/js/skills/data/${s.id}.js`, import.meta.url))); }
  const p = { parts: [{ id: "A", process: "injection_molding" }, { id: "B", process: "purchased" }], boards: [{ id: "B1" }] }, im = processSkillOf("injection_molding");
  assert.deepEqual(skillsOfTarget("part:A", p), [...(im.ready ? [im.id] : []), "mech-parts"], "the skill of its process first, then the part");
  assert.deepEqual(skillsOfTarget("part:B", p), ["mech-parts"]); assert.deepEqual(skillsOfTarget("part:A"), ["mech-parts"], "without the project : the topics");
  assert.deepEqual(skillsOfTarget("board:B1", p).slice(0, 2), ["pcba-circuit", "pcba-layout"]);
});

test("rules that moved : a house rule that bonifies an old id, an old id Off, a house rule of a section that left — each finds its new skill", () => {
  const moves = { "MP-56": ["injection-molding", "IM-03"], "MP-68": ["hpdc", "HPDC-04"] }, secs = { "mech-parts/injection-molding": "injection-molding" };
  const S = { "mech-parts": { own: [{ id: "MP-H1", text: "Our draft", why: "w", replaces: "MP-56", section: "injection-molding" }, { id: "MP-H2", text: "Our gate rule", why: "w", section: "injection-molding" }, { id: "MP-H3", text: "Our pocket rule", why: "w", section: "cnc-milling" }], off: ["MP-56", "MP-68", "MP-10"] },
    "injection-molding": { own: [{ id: "IM-H1", text: "Already ours", why: "w", section: "house" }], off: [] } };
  assert.ok(hasMoves(S, moves, secs)); const { skills, moved } = migrateSkills(S, moves, secs);
  assert.deepEqual(skills["mech-parts"], { own: [S["mech-parts"].own[2]], off: ["MP-10"] }, "what did not move stays");
  const im = skills["injection-molding"]; assert.deepEqual(im.own.map((r) => [r.id, r.replaces || null, r.was || null]), [["IM-H1", null, null], ["IM-H2", "IM-03", "mech-parts/MP-H1"], ["IM-H3", null, "mech-parts/MP-H2"]]);
  assert.deepEqual(im.off, ["IM-03"]); assert.deepEqual(skills.hpdc, { own: [], off: ["HPDC-04"] }); assert.equal(moved.length, 4);
  assert.ok(!hasMoves(skills, moves, secs)); assert.deepEqual(migrateSkills(skills, moves, secs).skills, skills, "read again : the same");
  assert.deepEqual(migrateSkills(undefined, moves, secs).skills, {});
  /* the table of the catalogue : each old id names a rule of a written skill, and is gone from the skill it left */
  for (const [old, [to, id]] of Object.entries(RULE_MOVES)) { const t = byId[to]; assert.ok(t, `${old} → ${to} : a written skill`); assert.ok(t.sections.some((x) => x.rules.some((r) => r.id === id)), `${old} → ${to}/${id} exists`); assert.ok(!all.some((s) => s.sections.some((x) => x.rules.some((r) => r.id === old))), `${old} has left its old skill`); }
  for (const [k, to] of Object.entries(SECTION_MOVES)) { const [from, sec] = k.split("/"); assert.ok(byId[to], `${k} → ${to}`); assert.ok(!byId[from].sections.some((x) => x.id === sec), `${k} has left`); }
});

test("the MUST rules held by a check of the tool, counted skill by skill", () => {
  for (const s of all) { const c = mustChecks(s); assert.ok(c.checked <= c.must); }
  const c = mustChecks({ sections: [{ id: "a", rules: [{ id: "X-1", level: "must", check: "MLD-01" }, { id: "X-2", level: "must", nocheck: "geometry not read" }, { id: "X-3", level: "should" }] }] });
  assert.deepEqual(c, { must: 2, checked: 1, reasoned: 1 });
});

/* The process skills of molding and casting (v0.314.0) : the rules of mech-parts that moved keep their old ids in RULE_MOVES ; a house rule of a
   project written against MP-56 bonifies IM-04 now ; the part follows the skill of its process ; IM-09 has its check, MLD-12. */
test("injection molding and HPDC : the moved rules are found again by a project's house rules, and a molded part follows its skill", async () => {
  assert.ok(skillMeta("injection-molding") && skillMeta("hpdc"), "both written");
  const im = byId["injection-molding"], mp = byId["mech-parts"], p = P();
  p.skills = { "mech-parts": { own: [{ id: "MP-H1", section: "injection-molding", level: "must", text: "Our walls stay at 2.2 mm in PC/ABS", why: "Our molder's tools", replaces: "MP-54", on: true }], off: ["MP-54", "MP-68"] } };
  const v = skillView(im, p), rows = v.sections.flatMap((x) => x.rules), at = rows.findIndex((r) => r.id === "IM-01");
  assert.equal(rows[at].on, false, "IM-01 is replaced"); assert.equal(rows[at + 1].replaces, "IM-01"); assert.equal(rows[at + 1].origin, "house");
  assert.ok(!skillView(mp, p).sections.flatMap((x) => x.rules).some((r) => r.origin === "house"), "nothing left in mech-parts");
  assert.ok(layerOf(p, "hpdc").off.includes("HPDC-04"));
  addOwn(p, im, { text: "A second house rule", why: "w" }); assert.ok(!hasMoves(p.skills), "a change writes the move into the project");
  assert.deepEqual(p.skills["injection-molding"].own.map((r) => r.id), ["IM-H1", "IM-H2"]);
  /* an old SKILL.md of mech-parts, exported before the move, comes back into the new skill */
  const old = { skill: "mech-parts", rules: [{ id: "MP-56", level: "must", text: "Draft every face 2° in our tools", why: "w", house: false }], off: ["MP-66"] }, plan = importPlan(im, P(), old);
  assert.equal(plan.bonify.length, 1); assert.equal(plan.bonify[0].of, "IM-04"); assert.deepEqual(plan.off, ["IM-24"]);
  const proj = { parts: [{ id: "C", process: "injection_molding" }, { id: "D", process: "die_casting" }] };
  assert.deepEqual(skillsOfTarget("part:C", proj), ["injection-molding", "mech-parts"]); assert.deepEqual(skillsOfTarget("part:D", proj), ["hpdc", "mech-parts"]);
  for (const s of [im, byId.hpdc]) { const c = mustChecks(s); assert.equal(c.checked + c.reasoned, c.must, `${s.id} : every MUST checked or said why`); }
});

test("MLD-12 : the wall of a bored boss against the wall it stands on", async () => {
  const { bossWalls } = await import("../../web/js/analysis/dfx_rules_plastic.js");
  const facts = (d, hd) => ({ bosses: [{ d, h: 8, source: "B1", at: [0, 0, 0] }], holes: [{ d: hd, source: "B1", inBoss: d }] });
  assert.deepEqual(bossWalls(facts(5, 2.5), 2.5), [], "1.25 mm in a 2.5 mm wall : 50 %");
  const info = bossWalls(facts(7, 2.5), 3); assert.equal(info.length, 1); assert.equal(info[0].severity, "info"); assert.equal(info[0].limit, 1.8);
  const warn = bossWalls(facts(10, 3), 2.5); assert.equal(warn[0].severity, "warn"); assert.match(warn[0].message, /plus épaisse que la paroi/);
  assert.deepEqual(bossWalls(facts(6, 3), 1.2), [], "the 2 × hole of MLD-03 forces a 1.5 mm wall : not a fault");
  const ins = { bosses: [{ d: 11.5, h: 8, source: "I", at: [0, 0, 0] }], holes: [{ d: 5.6, source: "I", inBoss: 11.5, insert: true }] };
  assert.deepEqual(bossWalls(ins, 2.5), [], "a heat-set insert boss at 2 × the insert, as its maker asks");
  assert.deepEqual(bossWalls(facts(10, 3), null), [], "no wall : nothing said"); assert.deepEqual(bossWalls({ bosses: [{ d: 10, h: 3, source: "A", arch: true }], holes: [] }, 2), []);
});

test("sand, low pressure and gravity : three process skills, separate, each followed by its parts", () => {
  const proj = { parts: [{ id: "S", process: "sand_casting" }, { id: "L", process: "lp_die_casting" }, { id: "G", process: "permanent_mold" }] };
  assert.deepEqual(["S", "L", "G"].map((id) => skillsOfTarget(`part:${id}`, proj)[0]), ["sand-casting", "lpdc", "permanent-mold"]);
  for (const id of ["sand-casting", "lpdc", "permanent-mold"]) { const c = mustChecks(byId[id]); assert.equal(c.checked + c.reasoned, c.must, `${id} : every MUST checked or said why`); assert.ok(c.checked >= 5, `${id} : the DFx engine holds most of its MUST`); }
});

test("PCBA-13 accepts what the trade accepts : thermal vias in an exposed pad of their net, a filled and capped via-in-pad (pcb-fab PCB-19)", async () => {
  const { viaInPadOk } = await import("../../web/js/pcba/drc.js");
  assert.equal(viaInPadOk({ net: "GND" }, { n: "EP", net: "GND" }), true, "a thermal via in the exposed pad");
  assert.equal(viaInPadOk({ net: "VIN" }, { n: "EP", net: "GND" }), false, "another net in the exposed pad");
  assert.equal(viaInPadOk({ net: "D1" }, { n: "3", net: "D1" }), false, "an open via in a signal pad");
  assert.equal(viaInPadOk({ net: "D1", fill: "filled" }, { n: "3", net: "D1" }), true, "filled and capped");
  assert.equal(byId["pcb-fab"].sections.flatMap((x) => x.rules).find((r) => r.id === "PCB-19").check, "PCBA-13");
});
