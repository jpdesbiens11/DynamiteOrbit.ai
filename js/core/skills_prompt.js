/* DynamiteOrbit.ai — the skills an AI instruction carries (JP, 5 décembre 2026 : « orchestrer des projets plus complexes dans Orbit en s'appuyant
   sur les skills… donner à Claude les bons intrants pour vraiment créer des produits complets avec moins de flou » ; 6 décembre, par menu :
   « Orchestrer un produit complet », the skills in the instructions first). ONE way for every instruction that opens or covers a project across
   disciplines — the door « Avec l'IA » of the Shop, the first design, « Concevoir avec l'IA » of the Requirements, the exchange package and the
   Écosystème package « tout le projet », the DFE, the HIL rig, the loop of the Software :
   - which skills apply (promptSkillIds : the disciplines the project allocates, the skill of each process its parts and boards follow) ;
   - in the TEXT of the instruction : the house rules On first (they prevail), then the MUST rules of those skills, then a short index of the
     other skills (skillsBlock) — the rule conseillée to JP on 4 December : all the skills at once weigh about 46 000 tokens ;
   - the whole skills as files « skill-<id>.md » when the instruction leaves in a .zip (skillFilesOf).
   Pure : the caller loads the skills (skills/catalog.js loadSkills) and passes them. */

import { SKILLS, skillMeta, processSkillsOf } from "../skills/catalog.js";
import { activeRules, agentName, skillSingle, LEVELS } from "./skills.js";
import { experienceBlock, lessonsFor } from "./experience.js";

/** The topic skills of each discipline (M · E · L) : the whole group for a package of the whole project ; the DESIGN core for an instruction that
    designs (the other topics of the group — drawings, simulation, isolation, lab, HIL — go to the index). */
const GROUP_OF = { mech: "mech", elec: "elec", sw: "soft" };
const DESIGN = { mech: ["mech-parts", "assembly"], elec: ["pcba-circuit", "pcba-layout"], sw: ["embedded-sw", "sw-verification"] };
export const ALWAYS = ["requirements", "co-design"];
/** The kinds of instruction, what each carries besides its disciplines, and where it is written (for the tests and docs/SKILLS.md). */
export const PROMPT_KINDS = {
  project: { fr: "Paquet d'échange et Écosystème « tout le projet »", where: "core/exchange.js, core/eco.js" },
  door: { fr: "Porte « Avec l'IA » de l'Atelier", where: "core/ai_door.js doorPrompt" },
  first: { fr: "Premier design avec une IA", where: "core/first_design.js firstDesignPrompt" },
  reqs: { fr: "« Concevoir avec l'IA » des Exigences", where: "core/reqs.js designPrompt" },
  dfe: { fr: "DFE · analyse du cycle de vie", where: "core/lca_ai.js lcaPrompt" },
  hil: { fr: "HIL rig", where: "pcba/hil_ai.js hilPrompt" },
  loop: { fr: "Boucle IA du Logiciel", where: "sw/sw_loop.js loopPrompt" },
};

/** The disciplines a project covers : its requirements' allocation (M · E · L) when it has one, else what it holds. → { mech, elec, sw } */
export function disciplinesOf(project) {
  const p = project || {}, alloc = Object.values((p.reqs && p.reqs.alloc) || {});
  return alloc.length ? { mech: alloc.some((a) => a && a.mech), elec: alloc.some((a) => a && a.elec), sw: alloc.some((a) => a && a.sw) }
    : { mech: !!((p.parts || []).length || (p.assemblies || []).length), elec: !!(p.boards || []).length, sw: !!(p.software || []).length };
}
/** The process skills a discipline of the project follows : the skill of the process of each part (mech ; a simplified model and the twin of a board left out) ; the bare PCB then its assembly for
    the boards (elec — o.boards : also when the project has no board yet, a design that will make one). → [ids] */
export function processIdsOf(project, disc, o = {}) {
  const p = project || {};
  if (disc === "mech") return [...new Set((p.parts || []).filter((x) => x && !x.study && x.process !== "pcb").flatMap((x) => processSkillsOf("part", x.id, p)))];      // a board's twin follows the board (elec)
  if (disc === "elec") return (p.boards || []).length || o.boards ? processSkillsOf("board", null, p) : [];
  return [];
}
const only = (ids) => [...new Set(ids)].filter((id) => skillMeta(id));
/** The skills an instruction carries. kind : a key of PROMPT_KINDS ; o : { disc (reqs : mech · elec · sw) } → [skill ids], the design skills first,
    then the processes, then « requirements » and « co-design ». */
export function promptSkillIds(kind, project, o = {}) {
  const p = project || {};
  if (kind === "project") {
    const on = disciplinesOf(p), ids = [];
    for (const d of Object.keys(GROUP_OF)) if (on[d]) ids.push(...SKILLS.filter((s) => s.group === GROUP_OF[d]).map((s) => s.id), ...processIdsOf(p, d));
    if ((p.lca || []).length) ids.push("dfe-lca");
    return only([...ids, ...ALWAYS]);
  }
  if (kind === "door") return only([...DESIGN.mech, ...processIdsOf(p, "mech"), ...ALWAYS]);
  if (kind === "first") return only([...DESIGN.mech, ...DESIGN.elec, ...processIdsOf(p, "mech"), ...processIdsOf(p, "elec", { boards: true }), ...ALWAYS]);
  if (kind === "reqs") { const d = DESIGN[o.disc] ? o.disc : "mech"; return only([...DESIGN[d], ...processIdsOf(p, d, { boards: true }), ...ALWAYS]); }
  if (kind === "dfe") return only(["dfe-lca", ...ALWAYS]);
  if (kind === "hil") return only(["hil", "sw-verification", ...ALWAYS]);
  if (kind === "loop") return only([...DESIGN.sw, ...ALWAYS]);
  return only(ALWAYS);
}

/** The MUST rules of a skill, the house rules first (every house rule On, whatever its level : the team's expertise prevails). → [lines] */
export function mustLines(skill, project) {
  const rows = activeRules(skill, project), house = rows.filter((r) => r.origin === "house"), must = rows.filter((r) => r.origin !== "house" && r.level === "must");
  return [`### ${skill.fr || skill.title} — \`${agentName(skill)}\` (${house.length ? `${house.length} maison, ` : ""}${must.length} MUST)`, "",
    ...house.map((r) => `- ${r.id} (maison, ${(LEVELS[r.level] || LEVELS.should).label}) ${r.text}`), ...must.map((r) => `- ${r.id} ${r.text}`), ""];
}
/** The index of the skills an instruction does not carry : one line each. → [lines] */
export function skillIndex(carried) {
  const have = new Set((carried || []).map((k) => (typeof k === "string" ? k : k.id)));
  return SKILLS.filter((s) => !have.has(s.id)).map((s) => `- \`orbit-${s.id}\` — ${s.fr} : ${s.title}`);
}
/** The block of the rules of the trade in an instruction. skills : the loaded skills ; o : { head (the title line), files (the folder of the whole
    skills in the .zip : "" at its root, "skills-metier/"… ; false : a text alone), index (false : no index) } → text ("" without skills) */
export function skillsBlock(skills, project, o = {}) {
  const books = skills || [];
  if (!books.length) return "";
  const files = o.files === undefined || o.files === false ? null : String(o.files);
  return [o.head || "## Les règles du métier (skills)", "",
    `Ce travail suit ${books.length} skill${books.length > 1 ? "s" : ""} : ${books.map((k) => `\`${agentName(k)}\``).join(", ")}. Leurs règles maison d'abord (elles l'emportent), puis leurs règles MUST : une règle MUST se tient, ou tu dis pourquoi elle ne peut pas l'être — jamais en silence. Cite l'id d'une règle quand un choix en découle.`,
    files !== null ? `Les skills entiers (SHOULD, TIP, la revue d'un expert, les livrables, les sources) sont dans ${books.map((k) => `\`${files}skill-${k.id}.md\``).join(", ")}.` : "Les règles SHOULD et TIP, la revue d'un expert et les livrables de chaque skill sont dans le skill entier : DynamiteOrbit.ai › Produit › Skills les exporte (et Claude Code les lit dans `.claude/skills/`).", "",
    ...books.flatMap((k) => mustLines(k, project)),
    ...(o.experience === false ? [] : [experienceBlock(project, books.map((k) => k.id))].filter(Boolean)),      // the lessons of the base, of the team and of the project for these skills (core/experience.js)
    ...(o.index === false ? [] : ["#### Les autres skills (non joints)", "", "S'il te faut l'un d'eux, demande-le : la personne l'exporte de Produit › Skills.", "", ...skillIndex(books), ""])].join("\n");
}
/** The whole skills, as files of a .zip. dir : their folder ("" at the root). → [{ name, text }] */
export const skillFilesOf = (skills, project, dir = "") => (skills || []).map((k) => ({ name: `${dir}skill-${k.id}.md`, text: skillSingle(k, project, { lessons: lessonsFor(project || {}, [k.id]) }) }));
/** About how many tokens a text weighs (4 characters a token : an estimate, said as one). */
export const tokensOf = (text) => Math.round(String(text || "").length / 4);
