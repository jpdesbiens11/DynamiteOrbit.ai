/* DynamiteOrbit.ai — the EXPERIENCE a project starts from : the base memory of the platform (experience/base.js), the experience of the team
   (shared between projects and members : core/team_experience.js) and the lessons the project confirmed (core/lessons.js) — read together, carried
   to every AI instruction for the skills it follows (experienceBlock, inside core/skills_prompt.js skillsBlock), short, with an index for the rest.
   The base is READ-ONLY, like the rules of the industry : a project puts a lesson Off (project.experience.off) or bonifies it — a lesson of its own
   that replaces it (lesson.replaces), the base one kept, Off. Pure : no page, no store. */

import { BASE_LESSONS, BASE_WHEN } from "../experience/base.js";
import { memoryOf, addEntry } from "./memory.js";
import { LESSON_TO, tidyLesson } from "./lesson_bits.js";
import { skillMeta } from "../skills/catalog.js";
import { METHOD_HOW } from "./methods.js";
import { teamId } from "./team_experience.js";

export { BASE_LESSONS, BASE_WHEN };
/** Where a lesson comes from. */
export const ORIGINS = {
  project: { label: "Ce projet", icon: "notebook", color: "#0f766e", tip: "Les leçons que ce projet a confirmées (sa mémoire)" },
  team: { label: "L'équipe", icon: "user", color: "#2563eb", tip: "L'expérience de l'équipe : les leçons confirmées des autres projets et des autres membres, partagées dans le Drive" },
  base: { label: "La base", icon: "star", color: "#b45309", tip: "La mémoire de base livrée avec la plateforme : générique, publique, chaque leçon avec sa source et sa lecture" },
};

/* The team experience the screen has read (core/team_experience.js) : kept here so every instruction, pure, can read it. */
let TEAM = null;
/** The experience of the team, as read from its file (null : none). */
export const teamExperience = () => TEAM;
export function setTeamExperience(doc) { TEAM = doc && Array.isArray(doc.lessons) ? doc : null; return TEAM; }

/** What the project says of the experience it starts from. */
export function experienceOf(project) { const X = (project && project.experience) || {}; return { off: Array.isArray(X.off) ? X.off : [] }; }
function own(project) { const X = (project.experience = project.experience && typeof project.experience === "object" ? project.experience : {}); X.off = Array.isArray(X.off) ? X.off : []; return X; }
/** A lesson of the base or of the team, On / Off in this project (one undoable step of the store). */
export function setLessonOnHere(project, id, on) {
  const X = own(project); X.off = X.off.filter((x) => x !== id); if (!on) X.off.push(id);
  if (!X.off.length) delete project.experience;
  return !on;
}
/** A lesson of the base (or of the team) bonified : a lesson of the project that replaces it — its words to rewrite, proposed until a person
    confirms it — and the one it replaces put Off. → the entry of the memory */
export function bonifyLesson(project, base, o = {}) {
  if (!base) return null;
  setLessonOnHere(project, base.id, false);
  return addEntry(project, { kind: "decided", title: `Leçon bonifiée : ${base.id} — ${String(base.now || "").slice(0, 90)}`, by: o.by || "", why: `La leçon ${base.id} de ${base.origin === "team" ? "l'équipe" : "la base"}, réécrite pour ce projet.`,
    lesson: tidyLesson({ state: "proposed", to: base.to, domain: base.domain, context: base.context, happened: base.happened, now: base.now, replaces: base.id }) }, { now: o.now });
}

const norm = (x, origin) => ({ id: x.id, origin, domain: x.domain || "", to: LESSON_TO[x.to] ? x.to : "project", context: x.context || "", happened: x.happened || "", now: x.now || "",
  ...(x.example ? { example: x.example } : {}), ...(x.how ? { how: x.how } : {}), ...(x.source ? { source: x.source } : {}), ...(x.check ? { check: x.check } : {}), ...(x.by ? { by: x.by } : {}), ...(x.at ? { at: x.at } : {}), ...(x.from ? { project: x.from } : {}) });
/** Every lesson a project starts from : the base, the team, its own confirmed — each with its origin, and whether it is On here. o : { all (the
    Off ones too), team (a team document instead of the one read) } → [lesson] */
export function allLessons(project, o = {}) {
  const off = new Set(experienceOf(project).off), mine = memoryOf(project).filter((e) => e.lesson && e.lesson.state === "confirmed");
  for (const e of memoryOf(project).filter((x) => x.lesson && x.lesson.replaces)) off.add(e.lesson.replaces);
  const team = (o.team === undefined ? TEAM : o.team) || { lessons: [] }, pid = (project && (project.id || project.name)) || "projet";
  const ownIds = new Set(memoryOf(project).filter((e) => e.lesson).map((e) => teamId(pid, e.id)));      // this project's own lessons, back from the team : shown once, as the project's
  const out = [
    ...mine.map((e) => ({ ...norm({ ...e.lesson, id: e.id, now: e.lesson.now || e.title }, "project"), title: e.title, live: !e.lesson.off })),
    ...(team.lessons || []).filter((t) => t && t.id && !t.retired && !ownIds.has(t.id)).map((t) => ({ ...norm(t, "team"), live: !off.has(t.id) && !t.off })),
    ...BASE_LESSONS.map((b) => ({ ...norm(b, "base"), live: !off.has(b.id) })),
  ];
  return o.all ? out : out.filter((x) => x.live);
}
/** The lessons of some skills (an instruction's), On. → [lesson] */
export const lessonsFor = (project, skillIds, o = {}) => { const ids = new Set(skillIds || []); return allLessons(project, o).filter((x) => ids.has(x.domain)); };

/** The block of the experience in an AI instruction : the lessons of the skills it follows, one line each, then an index of the others by domain.
    → text ("" when there is nothing) */
export function experienceBlock(project, skillIds, o = {}) {
  const mine = lessonsFor(project, skillIds, o), rest = allLessons(project, o).filter((x) => !(skillIds || []).includes(x.domain));
  if (!mine.length && !rest.length) return "";
  const line = (x) => `- ${x.id} (${ORIGINS[x.origin].label.toLowerCase()}${x.check ? `, déjà vérifiée par l'outil` : ""}) ${x.now}${x.context ? ` — contexte : ${x.context}` : ""}`;
  const byDomain = {}; for (const x of rest) byDomain[x.domain || "—"] = (byDomain[x.domain || "—"] || 0) + 1;
  return [o.head || "#### L'expérience — ce que les projets d'avant ont appris", "",
    "Des leçons confirmées par des personnes (ce projet, l'équipe) et la mémoire de base de la plateforme. Tiens-en compte comme d'une règle maison ; si l'une ne s'applique pas ici, dis pourquoi. Ce que tu apprends de nouveau peut revenir en entrée de mémoire avec une leçon (`lesson`) : elle arrive « proposée », une personne la confirme.", "",
    ...(mine.length ? mine.map(line) : ["- (aucune leçon pour ces skills)"]), "",
    ...(Object.keys(byDomain).length ? [`Les autres leçons (non jointes) : ${Object.entries(byDomain).map(([d, n]) => `${(skillMeta(d) || {}).fr || d} ${n}`).join(" · ")} — Produit › Expérience les montre.`, ""] : [])].join("\n");
}

/** The words of how a lesson was read. */
export const howText = (x) => (METHOD_HOW[x.how] || METHOD_HOW.none).label;
/** What the guide says of the experience. → [{ level, text }] */
export function experienceGuide(project) {
  const out = [], X = experienceOf(project), all = allLessons(project, { all: true });
  const offBare = X.off.filter((id) => !memoryOf(project).some((e) => e.lesson && e.lesson.replaces === id));
  if (offBare.length) out.push({ level: "tip", text: `${offBare.length} leçon${offBare.length > 1 ? "s" : ""} de la base ou de l'équipe à Off dans ce projet (${offBare.slice(0, 5).join(", ")}${offBare.length > 5 ? "…" : ""}) : l'IA ne la reçoit plus — dites pourquoi en la bonifiant si elle ne s'applique pas telle quelle.` });
  void all;
  return out;
}
/** The rows of the report : [[leçon, origine, domaine, rangée, ce qu'on fait maintenant, état]] */
export const experienceRows = (project) => allLessons(project, { all: true }).filter((x) => x.origin !== "project").map((x) => [x.id, ORIGINS[x.origin].label, (skillMeta(x.domain) || {}).fr || "—", LESSON_TO[x.to].short, x.now, x.live ? "On" : "Off"]);
