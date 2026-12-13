/* DynamiteOrbit.ai — what an AI answer may not do, said once for every door (core/ai_answer.js, core/ai_door.js, modules/ai_loop.js) : a locked
   element — a person's or a tool's work (core/uid.js) — is kept as it is and the conflict said ; what the answer brings carries `origin: "ia"` ;
   the records of the project, what belongs to this copy, its history and the journal of the answers are never rewritten. Pure. */

import { EXCHANGE_KEYS } from "./exchange_kinds.js";
import { TRACKED, keepLocked, isLocked, lockState, designOf } from "./uid.js";
import { canonical } from "./sha256.js";

const LISTS = { part: "parts", assembly: "assemblies", board: "boards" };
/** Keys of a project an answer never rewrites : the records (review, MVP, revisions, the logbook of the software on its board — the analyses are
    recomputed from their inputs), what belongs to this copy, the history and the journal of the answers. */
export const KEPT_KEYS = [...new Set([...Object.entries(EXCHANGE_KEYS).filter(([k, K]) => (K.cls === "record" && k !== "physics") || K.cls === "local").map(([k]) => k), "history", "aiJournal"])];

/** An answer for one artefact, with every locked element of it kept as it is (core/uid.js : a person's or a tool's work, never overwritten by an
    answer), and the whole project kept from rewriting its records. kind : part · assembly · board · project. → { doc, conflicts: [{ key, why }] } */
export function guardAnswer(kind, before, after) {
  const doc = JSON.parse(JSON.stringify(after || {})), conflicts = [];
  if (!before) return { doc, conflicts };
  if (kind === "project") {
    for (const [k, list] of Object.entries(LISTS)) for (const x of doc[list] || []) { const was = (before[list] || []).find((y) => y.id === x.id); if (was) { const g = guardAnswer(k, was, x); Object.assign(x, g.doc); conflicts.push(...g.conflicts.map((c) => ({ ...c, why: `${x.id} : ${c.why}` }))); } }
    for (const k of KEPT_KEYS) { if (before[k] !== undefined) doc[k] = JSON.parse(JSON.stringify(before[k])); else delete doc[k]; }
    return { doc, conflicts };
  }
  if (isLocked(before) && canonical(designOf(before)) !== canonical(designOf(doc))) return { doc: JSON.parse(JSON.stringify(before)), conflicts: [{ key: before.id, why: `${before.id} est verrouillé (${lockState(before).why}) : la réponse ne le change pas` }] };
  for (const [field, keyFn] of Object.entries(TRACKED[kind] || {})) {
    if (!Array.isArray(before[field]) || !Array.isArray(doc[field])) continue;
    const g = keepLocked(before[field], doc[field], keyFn, { what: "la réponse de l'IA" });
    doc[field] = g.list; conflicts.push(...g.conflicts.map((c) => ({ key: c.key, why: c.why })));
  }
  return { doc, conflicts };
}

/** What the answer brings carries `origin: "ia"` : the artefact when it changed, every element of its followed lists that is new or changed (an
    origin the answer claims for them is not taken). Unchanged elements keep theirs. Mutates and returns `after`. */
export function stampIa(kind, before, after) {
  if (!after || typeof after !== "object") return after;
  if (kind === "project") { for (const [k, list] of Object.entries(LISTS)) for (const x of after[list] || []) stampIa(k, (before && before[list] || []).find((y) => y.id === x.id) || null, x); return after; }
  const same = (a, b) => canonical(designOf(a)) === canonical(designOf(b));
  if (!before || !same(before, after)) after.origin = "ia";
  for (const [field, keyFn] of Object.entries(TRACKED[kind] || {})) {
    if (!Array.isArray(after[field])) continue;
    const B = (before && Array.isArray(before[field]) ? before[field] : []);
    after[field].forEach((x, i) => { if (!x || typeof x !== "object") return; const k = keyFn(x), was = k !== null ? B.find((y) => keyFn(y) === k) : B[i];
      if (was && isLocked(was) && same(was, x)) return;
      if (!was || !same(was, x)) x.origin = "ia"; else if (was.origin !== undefined) x.origin = was.origin; else delete x.origin; });
  }
  return after;
}
