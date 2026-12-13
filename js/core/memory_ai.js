/* DynamiteOrbit.ai — the round trip of the memory with an AI (the rule « Aller-retour IA partout ») : what the AI receives — where the project
   stands, what was decided and rejected, the open questions, the entries as they are, the names of what an entry can be linked to — and what it
   brings back : entries in the .dwiz notation (or JSON), read, not believed, merged by id (core/memory.js mergeMemory). An entry the AI keeps
   under an existing id without a date of its own is an EDIT of that entry ; any other comes in as new, signed by the AI. Pure. */

import { fromDwiz, toDwiz } from "./dwiz.js";
import { aiBlock, memoryOf, mergeMemory, entryProblems, MEMORY_FORMAT, tidyEntry } from "./memory.js";
import { unconfirmed, tidyLesson } from "./lesson_bits.js";

/** The text an AI receives : the ask, the memory read for it, the format, the entries as they are, the names one links to. */
export function memoryPrompt(project, ask = "") {
  const p = project || {}, list = memoryOf(p), names = (l, k) => (l || []).map((x) => `${k}:${x.id} (${x.name || ""})`).join(" · ");
  const reqs = ((p.reqs && p.reqs.rows) || []).map((r) => r.key || r.external_id).filter(Boolean);
  return [
    `Tu travailles avec moi sur le projet « ${p.name || "sans nom"} » dans DynamiteOrbit.ai. Tu tiens sa MÉMOIRE comme un stagiaire tiendrait son carnet : ce qui a été décidé (avec les options vues et pourquoi), écarté (et pourquoi : pour ne pas le reproposer), mis de côté (et quand le rouvrir), la file de travail (Next, Waiting) et les questions ouvertes.`,
    ask ? `Ce que je te demande : ${ask}` : "Ce que je te demande : relis la mémoire et propose ce qui manque — une décision sans pourquoi, une question sans lien, une prochaine action à écrire.",
    "Règles : ne change que ce qui est demandé ; garde le numéro (id) des entrées existantes ; une entrée nouvelle prend le numéro suivant ; ne réécris jamais une décision de la personne sans le dire dans « why ». Rends seulement les lignes « entry » (les entrées changées ou nouvelles suffisent).",
    "", aiBlock(p) || "La mémoire est vide.", "", MEMORY_FORMAT, "",
    "Ce à quoi une entrée peut être rattachée (links) :", names(p.parts, "part") || "—", names(p.assemblies, "assembly") || "—", names(p.boards, "board") || "—",
    (p.software || []).length ? "sw (le logiciel du projet)" : "", reqs.length ? `Exigences : ${reqs.map((k) => `req:${k}`).join(" · ")}` : "",
    "", "La mémoire telle qu'elle est (.dwiz) :", list.length ? toDwiz({ dw: "project/1", id: p.id || "projet", name: p.name || "projet", memory: list }).split("\n").filter((l) => !/^dwiz |^# DynamiteOrbit/.test(l)).join("\n").trim() : "memory (vide)",
  ].filter((l) => l !== "").join("\n");
}

/** The « entry » lines of a text (an answer in prose, in a code block) : each « entry » line and the indented lines that continue it, dedented. */
function entryLines(t) {
  const out = []; let pad = -1, inside = false;
  for (const line of t.split(/\r?\n/)) {
    const m = /^(\s*)entry\s/.exec(line);
    if (m && (pad < 0 || m[1].length === pad)) { pad = m[1].length; inside = true; out.push(line.slice(pad)); continue; }
    if (inside && /^\s+\S/.test(line) && line.search(/\S/) > pad) { out.push(line.slice(pad)); continue; }
    inside = false;
  }
  return out;
}
/** Read what an AI brought back : a .dwiz (whole, or only its « entry » lines), a JSON list, or { memory: [...] }. → { entries } | { error } */
export function readMemoryAnswer(text) {
  const t = String(text || "").trim(); if (!t) return { error: "La réponse est vide." };
  try { const v = JSON.parse(t); const list = Array.isArray(v) ? v : v && Array.isArray(v.memory) ? v.memory : null; if (list) return { entries: list }; } catch (e) { /* not JSON : the .dwiz notation */ }
  const at = t.search(/^dwiz\s/m), lines = at >= 0 ? null : entryLines(t);
  if (at < 0 && !lines.length) return { error: "Aucune ligne « entry » ni liste d'entrées dans la réponse." };
  const body = at >= 0 ? t.slice(at).replace(/^```[a-z]*\s*$/gm, "") : `dwiz project/1 reponse "réponse"\n${lines.join("\n")}`;
  try { const d = fromDwiz(body), doc = Array.isArray(d) ? d[0] : d; return Array.isArray(doc && doc.memory) ? { entries: doc.memory } : { error: "Le fichier lu n'a pas d'entrées de mémoire." }; } catch (e) { return { error: `Lecture : ${e.message}` }; }
}

/** What the answer would do to the memory : the edits of existing entries, the new ones, what is left out and why. o : { now, by } →
    { list, added, changed, renamed, left: [{ title, why }] } */
export function answerPlan(project, entries, o = {}) {
  const mine = memoryOf(project), now = o.now || new Date().toISOString(), by = o.by || "IA", left = [], ready = [];
  for (let t of entries || []) {
    const bad = entryProblems(t); if (bad.length) { left.push({ title: String((t && t.title) || (t && t.id) || "?"), why: bad.join(" ; ") }); continue; }
    const e = mine.find((x) => x.id === t.id), same = e && t.lesson !== undefined && JSON.stringify(tidyLesson(t.lesson)) === JSON.stringify(e.lesson);
    t = { ...t, ...(t.lesson === undefined ? {} : { lesson: same ? e.lesson : unconfirmed(t.lesson) }) };      // an answer of an AI never confirms a lesson : a person does
    if (e && (!t.at || t.at === e.at)) { const next = tidyEntry({ ...e, ...t, id: e.id, at: e.at, by: e.by, kind: t.kind || e.kind });
      if (JSON.stringify({ ...next, edited: undefined }) !== JSON.stringify({ ...e, edited: undefined })) ready.push({ ...next, edited: now }); }
    else ready.push({ ...t, at: t.at || now, by: t.by || by });
  }
  return { ...mergeMemory(mine, ready), left };
}
