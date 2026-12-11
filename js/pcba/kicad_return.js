/* DynamiteOrbit.ai — PCBA: the return from KiCad, taken INTO the project, and kept in its history (JP, 29 novembre 2026 : « une fois des tune
   up faits, on le réinjecte comme un nouveau point d'historique » ; programme du 5 décembre, session C). The board is merged three ways
   (pcba/kicad_merge.js) in ONE step of the store, with the memory entry signed « Orbit » (core/memory_auto.js, moment « kicad ») ; around that
   step, two points of the Historique (core/history.js) : « Avant le retour de KiCad » when the product has changed since the last point (the rule
   of « Avant la fusion »), then « Retour de KiCad », whose note says the file, what was taken, what was kept, the conflicts and the choice made.
   A return is not an answer of an AI : it does not go to the journal of the AI answers. Pure : no DOM, no store. */

import { addPoint, pointOf, sinceThen, changeCount, contextOf } from "../core/history.js";
import { autoNote } from "../core/memory_auto.js";
import { WAYS } from "../core/uid.js";
import { kicadMergePlan, applyKicadMerge, rowLabel } from "./kicad_merge.js";

const KINDS = ["parts", "tracks", "vias", "planes"];
const takeOf = (row, choices) => { const t = WAYS[row.state].take; return t === "ask" ? (choices && choices[row.uid] === "theirs" ? "theirs" : "mine") : t; };
const list = (L, n = 8) => (L.length ? ` (${[...new Set(L)].slice(0, n).join(", ")}${new Set(L).size > n ? "…" : ""})` : "");
const pl = (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

/** What a return did, in plain words : the label and the note of its point, the body of its memory entry.
    o : { board, file, at (date of the base), plan, out, choices } → { label, note, conflicts: [{ label, take }] } */
export function returnSummary(o) {
  const { plan, out, choices = {} } = o, rows = (k) => plan[k].rows;
  const taken = KINDS.flatMap((k) => rows(k).filter((r) => r.state !== "same" && takeOf(r, choices) === "theirs").map((r) => rowLabel(k, r)));
  const kept = KINDS.flatMap((k) => rows(k).filter((r) => ["mine", "added-mine", "removed-mine"].includes(r.state)).map((r) => rowLabel(k, r)));
  const conflicts = KINDS.flatMap((k) => rows(k).filter((r) => WAYS[r.state].take === "ask").map((r) => ({ label: rowLabel(k, r), take: takeOf(r, choices) })));
  const parts = rows("parts").filter((r) => r.state !== "same" && takeOf(r, choices) === "theirs").map((r) => rowLabel("parts", r));
  const lines = [
    `Fichier : ${o.file || "le .kicad_pcb rapporté"}${o.at ? ` — base de l'aller-retour du ${String(o.at).slice(0, 10)}` : ""}.`,
    taken.length ? `Repris de KiCad, marqué « externe:KiCad » et verrouillé : ${[pl(out.moved, "composant déplacé", "composants déplacés"), pl(out.added, "ajouté"), pl(out.removed, "retiré"), pl(out.tracks, "segment"), pl(out.vias, "via"), pl(out.planes, "plan")].join(", ")}${list(parts)}.` : "Rien n'est repris de KiCad : la carte rapportée est celle qui est partie, ou chaque conflit garde la version d'Orbit.",
    kept.length ? `Gardé d'Orbit (changé depuis l'export) : ${kept.length}${list(kept)}.` : "Orbit n'avait rien changé depuis l'export.",
    conflicts.length ? `${pl(conflicts.length, "conflit")} : ${conflicts.slice(0, 8).map((c) => `${c.label} → version ${c.take === "theirs" ? "de KiCad" : "d'Orbit"}`).join(" ; ")}${conflicts.length > 8 ? "…" : ""}.` : "Aucun conflit.",
    ...(plan.notes || []),
  ];
  return { label: `Retour de KiCad : ${o.board}`, note: lines.join(" "), conflicts };
}

/** Take the return INTO the project — to be called inside ONE step of the store : the board merged three ways, and Orbit's memory entry.
    result : what importFiles gave (board, base) ; choices : { uid: "theirs" | "mine" } ; o : { file, now } → { out, plan, summary } */
export function takeKicadReturn(project, result, choices = {}, o = {}) {
  const id = result.base.board, b = (project.boards || []).find((x) => x.id === id);
  if (!b) throw new Error(`La carte ${id} n'est plus dans le projet : le retour de KiCad ne peut pas être repris (importez-la comme une nouvelle carte).`);
  const plan = kicadMergePlan(b, result.board, result.base.base), out = applyKicadMerge(b, plan, result.board, choices);
  const summary = returnSummary({ board: id, file: o.file, at: result.base.at, plan, out, choices });
  autoNote(project, { type: "kicad", board: id, file: o.file || "", note: summary.note }, { now: o.now });
  return { out, plan, summary };
}

/** Does the product have something that no point keeps — no point yet, or a change since « vous êtes ici » ? (reads only) */
export function beforeNeeded(project) {
  const h = project && project.history, head = h && pointOf(h, h.head);
  return !head || changeCount(sinceThen(project, head.id)) > 0;
}
/** The point before the return : what no point keeps is kept first. → point | null (nothing to keep) */
export function pointBeforeReturn(project, board, o = {}) {
  if (!beforeNeeded(project)) return null;
  return addPoint(project, { kind: "before", label: `Avant le retour de KiCad : ${board}`, ...(o.now ? { when: o.now } : {}), context: contextOf(project) }).point;
}
/** The point « Retour de KiCad », after the step that took it. → { point, same } — same : the return changed nothing, no new point */
export function returnPoint(project, summary, o = {}) {
  return addPoint(project, { kind: "ecad", label: summary.label, note: summary.note, ...(o.by ? { by: o.by } : {}), ...(o.now ? { when: o.now } : {}), context: contextOf(project) });
}
