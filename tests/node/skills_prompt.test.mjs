/* The skills in every AI instruction that opens or covers a project across disciplines (JP, 5 décembre 2026 : « donner à Claude les bons intrants pour
   vraiment créer des produits complets avec moins de flou » ; 6 décembre, par menu : « Orchestrer un produit complet », the skills in the instructions
   first). Each instruction names its skills, carries their MUST rules, the house rules first, and an index of the others ; the whole skills go as
   files when the instruction leaves in a .zip.   node --test tests/node/skills_prompt.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { promptSkillIds, skillsBlock, skillFilesOf, skillIndex, disciplinesOf, processIdsOf, tokensOf, PROMPT_KINDS, ALWAYS } from "../../web/js/core/skills_prompt.js";
import { SKILLS, loadSkills } from "../../web/js/skills/catalog.js";
import { addOwn, activeRules } from "../../web/js/core/skills.js";
import { exchangeSkillIds, exchangeFiles } from "../../web/js/core/exchange.js";
import { doorPrompt } from "../../web/js/core/ai_door.js";
import { firstDesignPrompt } from "../../web/js/core/first_design.js";
import { designPrompt } from "../../web/js/core/reqs.js";
import { lcaPrompt, lcaFiles } from "../../web/js/core/lca_ai.js";
import { hilPrompt } from "../../web/js/pcba/hil_ai.js";
import { loopPrompt, loopFiles } from "../../web/js/sw/sw_loop.js";
import { rover } from "./exchange_fixture.mjs";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const dec = (b) => (typeof b === "string" ? b : new TextDecoder().decode(b));
/** The Rover, with one house rule in mech-parts (it must come first, before any MUST). */
async function project() {
  const p = rover(), [mp] = await loadSkills(["mech-parts"]);
  addOwn(p, mp, { level: "should", text: "Toute pièce du Rover garde un chanfrein de 0,5 mm sur ses arêtes extérieures.", why: "maison" });
  return p;
}
const C0 = { profiles: [], rows: [], counts: {}, unread: [], when: "2026-12-06" }, D0 = { objects: [] }, INV = { scope: { asm: null }, kg: 1, kwh: 0, lines: [], notes: [], missing: [] }, TOT = { total: 0, credits: 0, byStage: {}, perKwh: 0 };
/** Every instruction listed, built with its skills : [kind, text, [files of its .zip]]. */
async function prompts(p) {
  const K = async (kind, o) => loadSkills(promptSkillIds(kind, kind === "first" ? null : p, o));      // a first design opens a new project, as its screen does
  const door = await K("door"), first = await K("first"), dfe = await K("dfe"), hil = await K("hil"), loop = await K("loop"), proj = await loadSkills(exchangeSkillIds(p));
  const ex = exchangeFiles(p, { skills: proj, ask: "tout revoir" }), lf = lcaFiles(p, { inv: INV, tot: TOT, skills: dfe }), sf = loopFiles(p, D0, C0, { skills: loop });
  return [
    ["door", doorPrompt(p, { ask: "un boîtier", skills: door }), door, []],
    ["first", firstDesignPrompt({ description: "un module", skills: first, project: null }), first, []],
    ...await Promise.all(["mech", "elec", "sw"].map(async (disc) => { const s = await K("reqs", { disc }); return [`reqs:${disc}`, designPrompt(p.reqs, disc, p, { skills: s }), s, []]; })),
    ["dfe", lf.find((f) => f.name === "consigne_acv.md").text, dfe, lf.map((f) => f.name)],
    ["hil", hilPrompt(p, { channels: [], d: {} }, "", { skills: hil }), hil, []],
    ["loop", dec(sf.find((f) => f.name === "PROMPT.md").bytes), loop, sf.map((f) => f.name)],
    ["project", ex.files.find((f) => f.name === "consigne.md").text, proj, ex.files.map((f) => f.name)],
  ];
}

test("which skills : the design core of each discipline, the skill of each process the parts and boards follow, requirements and co-design always", async () => {
  const p = await project(), on = disciplinesOf(p); assert.deepEqual(on, { mech: true, elec: true, sw: true }, "the Rover allocates M · E · L");
  const proc = processIdsOf(p, "mech"); assert.ok(proc.length >= 1 && proc.every((id) => SKILLS.some((s) => s.id === id && s.processes)), `the process skills of the Rover's parts : ${proc}`);
  for (const k of Object.keys(PROMPT_KINDS)) { const ids = promptSkillIds(k, p); for (const a of ALWAYS) assert.ok(ids.includes(a), `${k} carries ${a}`); assert.equal(new Set(ids).size, ids.length); }
  assert.deepEqual(promptSkillIds("door", p).slice(0, 2), ["mech-parts", "assembly"]); assert.ok(proc.every((id) => promptSkillIds("door", p).includes(id)), "the door : the processes of the parts");
  assert.ok(["pcb-fab", "pcba-assembly"].every((id) => promptSkillIds("first", null).includes(id)), "a first design makes a board : its processes");
  assert.ok(["pcb-fab", "pcba-assembly"].every((id) => promptSkillIds("reqs", p, { disc: "elec" }).includes(id)) && !promptSkillIds("reqs", p, { disc: "elec" }).includes("mech-parts"));
  assert.deepEqual(promptSkillIds("loop", p), ["embedded-sw", "sw-verification", "requirements", "co-design"]); assert.ok(promptSkillIds("hil", p).includes("hil")); assert.ok(promptSkillIds("dfe", p).includes("dfe-lca"));
  assert.deepEqual(exchangeSkillIds(p), promptSkillIds("project", p), "one way : the exchange package reads the same list");
  assert.ok(proc.every((id) => exchangeSkillIds(p).includes(id)), "the package of the whole project : the process skills too (it carried only the topics before)");
  assert.ok(!promptSkillIds("project", { parts: [{ id: "A" }] }).some((id) => ["embedded-sw", "pcba-circuit"].includes(id)), "without requirements : what the project holds");
});

test("every instruction listed names its skills and carries their MUST rules, the house rules first, then an index of the others", async () => {
  const p = await project(), all = await prompts(p), weights = [];
  for (const [kind, text, skills, files] of all) {
    assert.ok(skills.length >= 3, `${kind} : skills loaded`);
    for (const k of skills) {
      assert.ok(text.includes(`orbit-${k.id}`), `${kind} names orbit-${k.id}`);
      for (const r of activeRules(k, p).filter((x) => x.level === "must")) assert.ok(text.includes(`- ${r.id} `), `${kind} carries the MUST ${r.id} of ${k.id}`);
    }
    if (kind !== "first" && skills.some((k) => k.id === "mech-parts")) {      // a first design opens a new project : no house rule yet
      const at = text.indexOf("— `orbit-mech-parts` ("), h = text.indexOf("- MP-H1 (maison", at), m = text.slice(at).search(/\n- MP-\d+ /);
      assert.ok(at > 0 && h > at, `${kind} : the house rule of mech-parts`); assert.ok(m < 0 || h < at + m, `${kind} : the house rule before the MUST of the industry`);
    }
    assert.match(text, /Les autres skills \(non joints\)/, `${kind} : the index of the others`);
    for (const s of SKILLS.filter((x) => !skills.some((k) => k.id === x.id))) assert.ok(text.includes(`orbit-${s.id}`), `${kind} : ${s.id} in the index`);
    if (files.length) for (const k of skills) assert.ok(files.some((f) => f.endsWith(`skill-${k.id}.md`)), `${kind} : skill-${k.id}.md in its .zip`);
    weights.push([kind, tokensOf(text), skills.length]); if (process.env.SKILL_WEIGHTS) console.log(`WEIGHT ${kind} ${tokensOf(text)} ${tokensOf(skillsBlock(skills, kind === "first" ? {} : p))} ${skills.length}`);
  }
  /* what docs/SKILLS.md says each instruction weighs : each within 25 % of the measure (the catalogue grows, the order of magnitude holds) */
  const doc = read("docs/SKILLS.md");
  for (const [kind, tok] of weights) { const m = new RegExp(`\\| ${kind.replace(":", "\\s*:\\s*")} \\|[^\\n]*?\\| ~?([\\d ]+) tokens`).exec(doc); assert.ok(m, `docs/SKILLS.md gives the weight of « ${kind} » (${tok} tokens measured)`); const said = Number(m[1].replace(/ /g, "")); assert.ok(Math.abs(said - tok) <= 0.25 * tok, `${kind} : ${said} said, ${tok} measured`); }
});

test("the block : nothing without skills ; the files where the .zip carries them ; the index leaves out what is carried", async () => {
  const p = await project(), sk = await loadSkills(["co-design", "requirements"]);
  assert.equal(skillsBlock([], p), ""); assert.equal(doorPrompt(p, { ask: "x" }).includes("RÈGLES DU MÉTIER"), false, "a door without skills : as before");
  assert.match(skillsBlock(sk, p, { files: "skills-metier/" }), /`skills-metier\/skill-co-design\.md`/); assert.match(skillsBlock(sk, p), /Produit › Skills/);
  assert.ok(!skillIndex(sk).some((l) => l.includes("orbit-co-design")) && skillIndex(sk).length === SKILLS.length - 2);
  assert.deepEqual(skillFilesOf(sk, p, "x/").map((f) => f.name), ["x/skill-co-design.md", "x/skill-requirements.md"]);
  assert.ok(lcaPrompt(p, { inv: INV, tot: TOT, skills: sk }).includes("orbit-requirements") && !lcaPrompt(p, { inv: INV, tot: TOT }).includes("orbit-"));
  assert.ok(!loopPrompt(p, D0, C0).includes("orbit-"), "the loop without skills : as before");
});

test("the screens load the skills of their instruction from the one function", () => {
  for (const [f, kind] of [["web/js/modules/shop_ai.js", "door"], ["web/js/modules/first_design.js", "first"], ["web/js/modules/reqs_page.js", "reqs"], ["web/js/modules/dfe_out.js", "dfe"], ["web/js/modules/hil_rig_ai.js", "hil"], ["web/js/modules/sw_loop_ui.js", "loop"]])
    assert.match(read(f), new RegExp(`promptSkillIds\\("${kind}"`), `${f} : promptSkillIds("${kind}")`);
  assert.match(read("web/js/modules/eco_exchange.js"), /exchangeSkillIds\(project\)/);
  assert.doesNotMatch(read("CLAUDE.md"), /\*\*pas encore\*\* les consignes qui ouvrent un projet transversal/, "the rule « Skills » no longer says « pas encore »");
});
