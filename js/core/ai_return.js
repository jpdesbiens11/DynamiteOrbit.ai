/* DynamiteOrbit.ai — what every instruction asks back from an AI, and what a door accepts (JP, 6 décembre 2026 : « Fichier et .zip partout »).
   Its own file : the instruction of the common loop (core/ai_loop.js) needs it, and the reading of the answers (core/ai_answer.js) reads after it. Pure. */

/** What the file input of a door accepts. */
export const ANSWER_ACCEPT = ".dwiz,.json,.zip,.txt,.md";

/** What every instruction asks back (the common loop, the door of the Shop, the context package of the Écosystème) : a FILE — the artefact alone
    in its .dwiz, several in a .zip of .dwiz, one per artefact, named as the reference of the formats names them (core/format_ref.js) —, the
    pasted text still accepted. o.file : the name of the file the artefact came in. → the lines of the instruction */
export function answerAsFile(o = {}) {
  return [`- RENDS UN FICHIER : l'artéfact complet dans un fichier .dwiz${o.file ? ` (le même nom : ${o.file})` : ""} s'il est seul ; quand tu crées ou modifies PLUSIEURS artéfacts, un .zip de fichiers .dwiz, un par artéfact, nommés <id>.part.dwiz, <id>.assembly.dwiz, <id>.board.dwiz… (la référence des formats de DynamiteOrbit.ai), chacun complet, sa ligne « dwiz … » en tête.`,
    "- Si ton interface ne peut pas rendre de fichier, mets le même contenu dans un seul bloc de code : il est accepté aussi. Ne mets dans le .zip ni historique ni journal ; une note pour l'humain peut l'accompagner (NOTES.md)."];
}

