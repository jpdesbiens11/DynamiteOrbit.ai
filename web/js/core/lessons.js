/* DynamiteOrbit.ai — the LESSONS of a project : the entries of its memory that are worth more than it (JP, 6 décembre 2026, after three iterations
   of the Rover : « qu'est-ce qui va nous permettre de repartir pour un projet x et aller un peu plus vite… le AI LLM sera en mesure d'avoir appris
   via son prompt de ce qu'on fait actuellement ou il repart de presque zéro ? » ; « je veux m'assurer qu'on fait quelque chose qui sera utile pour
   d'autres ingénieurs »). A model learns nothing from one session to the next : only what is written and read again stays — the checks of the tool,
   the skills, the libraries, the examples and the memory. A lesson says where it is FILED so that the next project finds it (core/lesson_bits.js
   LESSON_TO) : a check of the tool, a house rule of a skill, an entry of a library, or this project only.
   Orbit PROPOSES a lesson at the moments one appears (LESSON_MOMENTS) ; a person reads it, files it and CONFIRMS it — an answer of an AI never
   confirms (unconfirmed). The usage followed : the lessons learned register of a project and the « retour d'expérience » of a design office.
   Pure : no page, no store. */

import { memoryOf, editEntry, addEntry, isOpen } from "./memory.js";
import { LESSON_TO, tidyLesson } from "./lesson_bits.js";
import { SKILLS, skillMeta } from "../skills/catalog.js";

export { LESSON_TO, LESSON_STATES, tidyLesson, unconfirmed } from "./lesson_bits.js";
/** The moments where Orbit proposes a lesson. A new moment has its line here, its call and its test (tests/node/lessons.test.mjs). */
export const LESSON_MOMENTS = {
  cite: { label: "une décision ou une idée écartée qui cite une règle ou une vérification", where: "core/memory_auto.js autoNote, modules/memory.js" },
  "ai-undo": { label: "une réponse d'IA défaite", where: "core/memory_auto.js autoNote" },
  lot: { label: "l'intégration d'un lot : « Capitaliser »", where: "core/lots.js integrationChecks, modules/lots.js" },
  session: { label: "une séance de Claude (tools/mate.mjs --memory)", where: "tools/memory.mjs readEntries" },
};

/** The ids of rules a text cites (« PCL-12 », « HRN-03 », « MLD-12 ») : those of a skill (its prefix) say their skill ; the others are checks of
    the tool (the DFx rules, the guide). The keys of the project's requirements, the ids of the memory, of the lots and of the ICD are not rules.
    → [{ id, skill? }] */
export function citedRules(text, project) {
  const keys = new Set(((project && project.reqs && project.reqs.rows) || []).map((r) => r.key || r.external_id).filter(Boolean)), out = [];
  for (const m of String(text || "").matchAll(/\b([A-Z][A-Z0-9]{0,5})-(H?\d{1,3})\b/g)) {
    const id = m[0], pre = m[1];
    if (keys.has(id) || /^(M|WP|ICD|PRG|SRC|REQ|ORB|DEMO\d*|P|SWR|CN|J|U|R|C|Q|D|TP)$/.test(pre) || out.some((x) => x.id === id)) continue;
    const k = SKILLS.find((s) => s.prefix === pre);
    out.push(k ? { id, skill: k.id } : { id });
  }
  return out;
}
/** The lesson Orbit proposes on an entry, or null. from : a key of LESSON_MOMENTS (« cite » : only when the text cites a rule). */
export function lessonHint(e, project, from = "cite") {
  if (!e || e.lesson) return null;
  if (from === "cite" && !(e.kind === "decided" || e.kind === "rejected")) return null;
  const cites = citedRules(`${e.title || ""} ${e.why || ""}`, project);
  if (from === "cite" && !cites.length) return null;
  const sk = cites.find((c) => c.skill);
  return tidyLesson({ state: "proposed", from, to: from === "ai-undo" ? "project" : sk ? "skill" : cites.length ? "check" : "project", domain: sk ? sk.skill : undefined,
    context: e.title, happened: e.why ? String(e.why).slice(0, 600) : "" });
}

/** The entries that carry a lesson. o : { state, to, live (not Off) } → [entry] */
export function lessonsOf(project, o = {}) {
  return memoryOf(project).filter((e) => e.lesson && (!o.state || e.lesson.state === o.state) && (!o.to || e.lesson.to === o.to) && (!o.live || !e.lesson.off));
}
/** Propose (or rewrite) the lesson of an entry — a person or Orbit ; a lesson rewritten goes back to « proposée ». → the entry, or null */
export function proposeLesson(project, id, patch = {}, o = {}) {
  const e = memoryOf(project).find((x) => x.id === id); if (!e) return null;
  const L = tidyLesson({ ...(e.lesson || {}), ...patch, state: "proposed", by: undefined, at: undefined });
  return editEntry(project, id, { lesson: L }, o);
}
/** A PERSON confirms a lesson : where it is filed, its domain, its words. o : { by (required : a name), now } → the entry, or null */
export function confirmLesson(project, id, patch = {}, o = {}) {
  const by = String(o.by || "").trim(), e = memoryOf(project).find((x) => x.id === id); if (!e || !by) return null;
  const now = o.now || new Date().toISOString();
  return editEntry(project, id, { lesson: tidyLesson({ ...(e.lesson || {}), ...patch, state: "confirmed", by, at: now }) }, { now });
}
/** Back to « proposée » (a lesson confirmed too fast) ; or the lesson taken off the entry (drop). */
export function unconfirmLesson(project, id, o = {}) { const e = memoryOf(project).find((x) => x.id === id); if (!e || !e.lesson) return null; return editEntry(project, id, { lesson: tidyLesson({ ...e.lesson, state: "proposed" }) }, o); }
export function dropLesson(project, id, o = {}) { const e = memoryOf(project).find((x) => x.id === id); if (!e || !e.lesson) return null; const { lesson, ...rest } = e; void lesson; return editEntry(project, id, { ...rest, lesson: undefined }, o); }
/** On / Off : kept, but it goes to no prompt and not to the team. */
export function setLessonOn(project, id, on, o = {}) { const e = memoryOf(project).find((x) => x.id === id); if (!e || !e.lesson) return null; return editEntry(project, id, { lesson: tidyLesson({ ...e.lesson, off: !on }) }, o); }
/** A copy of a lesson, born Off : a new entry, the lesson proposed (to compare two ways of saying it). → the new entry */
export function copyLesson(project, id, o = {}) {
  const e = memoryOf(project).find((x) => x.id === id); if (!e || !e.lesson) return null;
  const { id: _i, at: _a, edited: _e, closed: _c, was: _w, ...rest } = e; void _i; void _a; void _e; void _c; void _w;
  return addEntry(project, { ...rest, title: `${e.title} (copie)`, lesson: tidyLesson({ ...e.lesson, state: "proposed", off: true, rule: undefined }) }, o);
}

/** What a lesson says, in three sentences (the card, the prompts, the PF card). → text */
export function lessonText(e) {
  const L = (e && e.lesson) || {};
  return [L.context ? `Contexte : ${L.context}` : "", L.happened ? `Ce qui est arrivé : ${L.happened}` : "", L.now ? `Ce qu'on fait maintenant : ${L.now}` : ""].filter(Boolean).join(" ") || (e && e.title) || "";
}
/** The task card of a lesson filed « Vérification de l'outil » : the title a 🛠 PF session carries and its prompt — written from the words of the
    lesson ONLY (no artefact, no number of the project : the platform carries no project ; the case is done again on a fictitious example).
    → { title, prompt, warn: [text] } */
export function checkCard(e, o = {}) {
  const L = (e && e.lesson) || {}, k = skillMeta(L.domain), when = String(o.now || new Date().toISOString()).slice(5, 10);
  const warn = []; if (!L.now) warn.push("« Ce qu'on fait maintenant » est vide : la vérification à coder n'est pas dite.");
  if (/\b[A-Z]{2,5}-\d{2,4}-\d{2}\b|RVR-|\.dwiz\b/.test(`${L.context} ${L.happened} ${L.now}`)) warn.push("Le texte semble nommer un artéfact ou un fichier : réécrivez-le sans aucune donnée du projet.");
  return { title: `🛠 PF ${when} · ${k ? k.fr : "Vérification"} · ${String(L.now || e.title || "").slice(0, 60)}`, warn,
    prompt: [`Une vérification à ajouter à DynamiteOrbit.ai (session 🛠 PF : aucun choix de design ; le cas se refait sur un exemple fictif — la plateforme ne porte aucun projet).`,
      L.context ? `Contexte : ${L.context}` : "", L.happened ? `Ce qui est arrivé : ${L.happened}` : "", L.now ? `Ce que l'outil doit vérifier : ${L.now}` : "",
      k ? `Domaine : le skill « ${k.fr} » (\`orbit-${k.id}\`) — la règle qu'elle tient y prend son \`check\`.` : "",
      "Attendu : une fonction pure du moteur, son essai sur un cas fictif, sa ligne au guide, et la règle du skill qui la cite."].filter(Boolean).join("\n") };
}
/** The house rule a lesson filed « Règle maison » becomes : what addOwn of core/skills.js receives. → { text, why, level } */
export function ruleOf(e) {
  const L = (e && e.lesson) || {};
  return { text: String(L.now || e.title || "").slice(0, 400), why: [L.happened, L.context].filter(Boolean).join(" — ").slice(0, 300) || "Leçon d'un projet.", level: "should" };
}

/** What the guide of the memory and of the lessons says. → [{ level, text, id }] */
export function lessonGuide(project) {
  const out = [];
  for (const e of lessonsOf(project, { state: "proposed" })) if (!e.lesson.off) out.push({ level: "todo", id: e.id, text: `${e.id} : une leçon proposée${e.lesson.from === "session" ? " par Claude" : e.lesson.from ? " par Orbit" : ""} — à relire, ranger (${Object.values(LESSON_TO).map((x) => x.short.toLowerCase()).join(", ")}) et confirmer.` });
  for (const e of lessonsOf(project, { state: "confirmed" })) {
    if (!e.lesson.now) out.push({ level: "warn", id: e.id, text: `${e.id} : la leçon confirmée ne dit pas « ce qu'on fait maintenant » — c'est la phrase que le prochain projet lira.` });
    if (e.lesson.to === "skill" && !skillMeta(e.lesson.domain)) out.push({ level: "todo", id: e.id, text: `${e.id} : rangée en règle maison sans skill — dites son domaine.` });
    if (e.lesson.to === "skill" && skillMeta(e.lesson.domain) && !e.lesson.rule) out.push({ level: "tip", id: e.id, text: `${e.id} : « En faire une règle maison » l'écrit dans le skill « ${skillMeta(e.lesson.domain).fr} » — l'IA la suivra en premier.` });
  }
  return out;
}
/** The lessons of a branch (the lot that came back) : what « Capitaliser » reads. → { proposed: [entry], confirmed: [entry] } */
export function branchLessons(project, branch) {
  const L = lessonsOf(project).filter((e) => e.branch === branch);
  return { proposed: L.filter((e) => e.lesson.state === "proposed"), confirmed: L.filter((e) => e.lesson.state === "confirmed") };
}
/** The entries that could become a lesson and carry none yet : the decisions and the ideas set aside that say why, open. */
/** The words of the trade, for the glossary of the Help (core/terms.js) : [English, French, what it is]. */
export const LESSON_TERMS = [
  ["Lessons learned", "leçons apprises", "ce qu'un projet a appris et qui vaut pour les suivants : contexte, ce qui est arrivé, ce qu'on fait maintenant"],
  ["Lessons learned register", "registre des leçons apprises", "la liste des leçons d'un projet, chacune rangée là où le prochain la trouvera : Produit › Expérience"],
  ["Post-project review (REX)", "retour d'expérience (REX)", "l'usage d'un bureau d'études : ce qu'un projet rend à l'équipe en le terminant — « Capitaliser » d'un lot"],
  ["Knowledge management", "gestion des connaissances", "garder l'expertise d'une équipe au-delà de ses projets : l'expérience d'équipe, la mémoire de base"],
];
/** The lines of the report : [[entrée, rangée, domaine, état, ce qu'on fait maintenant]] */
export const lessonRows = (project) => lessonsOf(project).map((e) => [e.id, LESSON_TO[e.lesson.to].short, (skillMeta(e.lesson.domain) || {}).fr || "—", `${e.lesson.state === "confirmed" ? `Confirmée (${e.lesson.by})` : "Proposée"}${e.lesson.off ? " · Off" : ""}`, e.lesson.now || e.title]);
export const lessonCandidates = (project) => memoryOf(project).filter((e) => isOpen(e) && !e.lesson && (e.kind === "decided" || e.kind === "rejected") && e.why);
