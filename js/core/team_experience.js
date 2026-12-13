/* DynamiteOrbit.ai — the EXPERIENCE OF THE TEAM : the lessons its members confirmed in their projects and their house rules, shared between projects
   and between members (JP, 6 décembre 2026 : « les users se prêtent cette mémoire, qui est l'expérience d'équipe en quelque sorte » ; par menu :
   « Confirmée = partagée »). It lives with the team, never in this public repository : each member keeps HIS file in his own Drive (« DynamiteOrbit.ai ›
   Expérience d'équipe — @nom.dwiz ») and lets the others read it, exactly like the mirror of a project (core/team_sync.js, docs/EQUIPE.md) — the
   permission stays drive.file : a member never writes another's file ; he points at it once with the picker, and reads it again alone.
   A lesson confirmed in a project goes to the team at the next synchronisation (publishInto) ; « ce projet seulement », Off or put back to proposed : it
   is retired from the team (kept, `retired`, so every member's copy follows). Merged by id, the latest date standing (mergeExperience) ; the house rules
   by mergeSkills. Read by every project (core/experience.js setTeamExperience). Pure : the reader and the writer are the screen's. */

import { fromDwiz, toDwiz } from "./dwiz.js";
import { memoryOf } from "./memory.js";
import { mergeSkills } from "./skills.js";

export const DW = "experience/1";
const clone = (x) => JSON.parse(JSON.stringify(x));
const stamp = (x) => String((x && (x.edited || x.at)) || "");
/** A stable id for a lesson of a project : the project and the entry, folded (FNV-1a, 32 bits) — the same lesson keeps its id in every file. */
export function teamId(projectId, entryId) {
  let h = 0x811c9dc5; for (const c of `${projectId}/${entryId}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return `T-${h.toString(36).padStart(7, "0")}`;
}
/** An empty experience, for a member. */
export const emptyExperience = (owner = "") => ({ dw: DW, id: "experience", owner, at: "", lessons: [], skills: {} });
/** Read a file of the team experience (.dwiz or JSON). Throws when it is not one. */
export function parseExperience(text) {
  const t = String(text || ""); let d;
  try { d = /^\s*\{/.test(t) ? JSON.parse(t) : fromDwiz(t); } catch (e) { throw new Error("Ce fichier ne se lit pas comme une expérience d'équipe DynamiteOrbit.ai."); }
  if (Array.isArray(d)) d = d[0];
  if (!d || String(d.dw || "").split("/")[0] !== "experience" || !Array.isArray(d.lessons)) throw new Error("Ce fichier n'est pas une expérience d'équipe : il n'a pas de leçons (dw experience/1).");
  return { ...emptyExperience(d.owner || ""), ...d, skills: d.skills && typeof d.skills === "object" ? d.skills : {} };
}
export const writeExperience = (doc) => toDwiz({ ...emptyExperience(), ...doc, dw: DW });

/** The lessons of a project that leave for the team : confirmed, On, not « ce projet seulement ». → [team lesson] */
export function sharedOf(project) {
  const p = project || {};
  return memoryOf(p).filter((e) => e.lesson && e.lesson.state === "confirmed" && !e.lesson.off && e.lesson.to !== "project").map((e) => {
    const L = e.lesson, x = { id: teamId(p.id || p.name || "projet", e.id), domain: L.domain || "", to: L.to, now: L.now || e.title, at: L.at || e.at };
    for (const k of ["context", "happened", "by", "replaces"]) if (L[k]) x[k] = L[k];
    x.from = p.name || "un projet";
    return x;
  });
}
/** My file, with what this project gives the team now : its lessons confirmed (new or changed), those it took back marked retired, its house rules
    merged in. Nothing of another project is touched. o : { owner, now } → { doc, added, changed, retired } */
export function publishInto(doc, project, o = {}) {
  const out = clone(doc || emptyExperience(o.owner)), now = o.now || new Date().toISOString(), p = project || {}, added = [], changed = [], retired = [];
  out.owner = out.owner || o.owner || ""; out.lessons = out.lessons || [];
  const mine = sharedOf(p), ids = new Set(mine.map((x) => x.id));
  for (const x of mine) {
    const i = out.lessons.findIndex((y) => y.id === x.id);
    if (i < 0) { out.lessons.push(x); added.push(x.id); continue; }
    const { retired: _r, ...was } = out.lessons[i]; void _r;
    if (JSON.stringify(was) !== JSON.stringify(x) || out.lessons[i].retired) { out.lessons[i] = x; changed.push(x.id); }
  }
  const pid = p.id || p.name || "projet";
  for (const e of memoryOf(p).filter((y) => y.lesson)) {      // taken back in the project : retired from the team, never deleted
    const id = teamId(pid, e.id), i = out.lessons.findIndex((y) => y.id === id);
    if (i >= 0 && !ids.has(id) && !out.lessons[i].retired) { out.lessons[i] = { ...out.lessons[i], retired: now.slice(0, 10) }; retired.push(id); }
  }
  const S = mergeSkills(out.skills || {}, p.skills || {}); out.skills = S.skills;
  if (added.length || changed.length || retired.length || S.added.length || S.changed.length) out.at = now;
  return { doc: out, added, changed, retired, rules: S.added.length + S.changed.length };
}
/** Retire one of MY lessons from the team (« Retirer de l'équipe ») : kept, marked. → the doc */
export function retireFromTeam(doc, id, now = new Date().toISOString()) {
  const out = clone(doc); const i = (out.lessons || []).findIndex((x) => x.id === id); if (i >= 0) { out.lessons[i] = { ...out.lessons[i], retired: now.slice(0, 10) }; out.at = now; } return out;
}
/** Two experiences merged : a lesson by its id, the latest date standing ; the house rules by mergeSkills. The owner is the first's. → { doc, added, changed } */
export function mergeExperience(mine, theirs) {
  const out = clone(mine || emptyExperience()), added = [], changed = [];
  out.lessons = out.lessons || [];
  for (const t of (theirs && theirs.lessons) || []) {
    if (!t || !t.id || !t.now) continue;
    const i = out.lessons.findIndex((x) => x.id === t.id);
    if (i < 0) { out.lessons.push(clone(t)); added.push(t.id); }
    else if (stamp({ at: t.retired || t.at }) > stamp({ at: out.lessons[i].retired || out.lessons[i].at }) && JSON.stringify(t) !== JSON.stringify(out.lessons[i])) { out.lessons[i] = clone(t); changed.push(t.id); }
  }
  const S = mergeSkills(out.skills || {}, (theirs && theirs.skills) || {}); out.skills = S.skills;
  return { doc: out, added, changed, rules: S.added.length + S.changed.length };
}
/** The team as every project reads it : my file and the members' files, merged. → doc */
export const teamOf = (mine, others = []) => others.reduce((d, o) => mergeExperience(d, o).doc, clone(mine || emptyExperience()));

/** What taking the team's house rules into a project would bring : the plan of mergeSkills. → { skills, added, changed } */
export const teamRulesPlan = (project, doc) => mergeSkills((project && project.skills) || {}, (doc && doc.skills) || {});
/** Take them, in one undoable step of the store. → the plan */
export function takeTeamRules(project, doc) { const P = teamRulesPlan(project, doc); if (P.added.length || P.changed.length) project.skills = P.skills; return P; }
/** What the screen says of the team experience. → [{ level, text }] */
export function teamGuide(project, doc, o = {}) {
  const out = [];
  if (!doc) return [{ level: "tip", text: "Aucune expérience d'équipe : « Synchroniser » écrit la vôtre dans votre Drive (DynamiteOrbit.ai › Expérience d'équipe) ; « Lire le fichier d'un coéquipier » ajoute la sienne. Tous vos projets la lisent." }];
  const waiting = sharedOf(project).filter((x) => !(doc.lessons || []).some((y) => y.id === x.id && !y.retired && JSON.stringify({ ...y, retired: undefined }) === JSON.stringify(x)));
  if (waiting.length) out.push({ level: "todo", text: `${waiting.length} leçon${waiting.length > 1 ? "s" : ""} confirmée${waiting.length > 1 ? "s" : ""} dans ce projet pas encore dans l'expérience d'équipe : « Synchroniser » ${waiting.length > 1 ? "les" : "la"} partage.` });
  const P = teamRulesPlan(project, doc); if (P.added.length) out.push({ level: "tip", text: `${P.added.length} règle${P.added.length > 1 ? "s" : ""} maison de l'équipe pas encore dans ce projet : « Prendre les règles maison de l'équipe ».` });
  if (o.stale) out.push({ level: "warn", text: "L'expérience d'équipe n'a pas été relue depuis plus d'une semaine : « Synchroniser »." });
  return out;
}
