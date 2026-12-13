/* DynamiteOrbit.ai — the words of a LESSON, shared by the memory (core/memory.js keeps the field of an entry) and the lessons (core/lessons.js).
   No import : the memory reads this without reading the lessons. A lesson is an entry of the memory that is worth more than its project (JP,
   6 décembre 2026 : « qu'est-ce qui va nous permettre de repartir pour un projet x et aller un peu plus vite… » ; par menu : « ça va en mémoire
   automatique déjà incluse dans la plateforme et les users se prêtent cette mémoire, qui est l'expérience d'équipe en quelque sorte »).
   The usage followed : the LESSONS LEARNED of a project (PMBOK : lessons learned register ; NASA : Lessons Learned Information System) and the
   « retour d'expérience » (REX) of a design office — a lesson says its context, what happened, what one does now, and where it is filed so that
   the next project finds it. Repris de mémoire (registre des sources, « lessons-learned »).
   entry.lesson = { state: "proposed" | "confirmed", to: LESSON_TO, domain? (a skill id), context?, happened?, now?, from? (the moment that proposed
   it), by?, at? (who confirmed it, when), rule? (the house rule it became), off?, team? (shared with the team) }. */

/** Where a lesson is filed : the four homes of the request. */
export const LESSON_TO = {
  check: { label: "Vérification de l'outil", short: "Vérification", icon: "check", color: "#16a34a", tip: "Une carte 🛠 PF : l'outil la vérifiera pour tout projet. Écrite sans aucune donnée du projet (le cas se refait sur un exemple fictif)." },
  skill: { label: "Règle maison (skill)", short: "Règle maison", icon: "library", color: "#9333ea", tip: "Une règle maison du skill de son domaine : toute consigne d'IA de ce domaine la porte en premier." },
  library: { label: "Entrée de bibliothèque", short: "Bibliothèque", icon: "chip", color: "#0891b2", tip: "Un composant, une empreinte, un bloc, une série, une pièce du commerce : la donnée corrigée, que tout projet reprend." },
  project: { label: "Ce projet seulement", short: "Ce projet", icon: "notebook", color: "#64748b", tip: "Elle reste dans la mémoire de ce projet : rien de général à en tirer." },
};
export const LESSON_STATES = {
  proposed: { label: "Proposée", tip: "Proposée par Orbit ou par une IA : une personne la relit, la range et la confirme. Une réponse d'IA ne confirme jamais." },
  confirmed: { label: "Confirmée", tip: "Confirmée par une personne : elle part dans l'expérience de l'équipe et dans les consignes d'IA de son domaine." },
};
const cut = (s, n) => String(s === undefined || s === null ? "" : s).replace(/\s+/g, " ").trim().slice(0, n);

/** A lesson as kept : cleaned, empty fields left out. → the lesson, or undefined */
export function tidyLesson(L) {
  if (!L || typeof L !== "object") return undefined;
  const x = { state: L.state === "confirmed" ? "confirmed" : "proposed", to: LESSON_TO[L.to] ? L.to : "project" };
  for (const [k, n] of [["domain", 60], ["context", 600], ["happened", 600], ["now", 600], ["from", 120], ["by", 80], ["at", 40], ["rule", 40], ["replaces", 40]]) if (cut(L[k], n)) x[k] = cut(L[k], n);
  if (L.off) x.off = true;
  if (L.team) x.team = true;
  if (x.state !== "confirmed") { delete x.by; delete x.at; }
  return x;
}
/** A lesson brought by an AI (an answer, an iteration of Claude) : never confirmed — a person confirms. */
export const unconfirmed = (L) => { const x = tidyLesson(L); if (!x) return undefined; x.state = "proposed"; delete x.by; delete x.at; delete x.team; return x; };
