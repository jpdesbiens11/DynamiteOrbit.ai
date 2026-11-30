/* DynamiteOrbit.ai — a member who works OUTSIDE the browser (Claude) as a teammate of a project kept in Google Drive (JP, 29 novembre 2026 :
   « on doit pouvoir le sauvegarder et le travailler ensemble dans google drive (en code, texte, artéfacts) et regarder les résultats obtenus de
   nos itérations… dans l'interface visuelle d'Orbit tous les 2 » ; par menu : « Une branche par itération »).
   The iteration file is named « <Projet> — Claude — AAAA-MM-JJ itération n.dwiz ».
   From the person's project file, an ITERATION file : their history kept whole, the product changed by the iteration, and a point of its own on a
   branch named by it, whose parent is the point both files share. Read in Orbit by Historique › « Lire le travail d'un coéquipier » (from the
   computer or « Depuis Drive… »), it becomes a branch ; the person compares it with MAIN and merges what they keep. Nothing of the person's file
   is overwritten : the iteration is a file of its own, dropped next to theirs.
   Tools only : node.

   node tools/mate.mjs <their.project.dwiz> <out.dwiz> --script <iteration.mjs> [--from P13] [--label "…"] [--branch "…"] [--note "…"] [--by Claude] [--memory <entrées.mjs|.json>]
   The script exports `default (doc, ctx) => changes | void` : it may change `doc` (the product of the start point) in place, or return
   { set: { "board:ID": {…}, "part:ID": {…}, "key:software": … }, remove: ["part:ID", …] }.
   ctx.current is the person's product as their file holds it now — with what they changed since the point and have not yet kept as a point :
   a script that changes an artefact they also changed builds on theirs (`ctx.current.software`, …), or a merge of the branch would put the
   point's back. The tool says each such artefact (`overlaps`). */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { fromDwiz, toDwiz } from "../web/js/core/dwiz.js";
import { historyOf, pointOf, rebuild, addPoint, putDefinition, cut } from "../web/js/core/history.js";

const LIST = { part: "parts", assembly: "assemblies", board: "boards" };

/** Apply { set, remove } to a product : `part:ID`, `assembly:ID`, `board:ID` replace or add one artefact of a list ; `key:NAME` a whole key. */
export function applyChanges(doc, changes = {}) {
  for (const [k, v] of Object.entries(changes.set || {})) {
    const [kind, id] = [k.slice(0, k.indexOf(":")), k.slice(k.indexOf(":") + 1)];
    if (kind === "key") { doc[id] = v; continue; }
    const list = LIST[kind]; if (!list) throw new Error(`Artefact inconnu : ${k}`);
    doc[list] = doc[list] || []; const i = doc[list].findIndex((x) => x && x.id === id);
    if (i >= 0) doc[list][i] = v; else doc[list].push(v);
  }
  for (const k of changes.remove || []) {
    const [kind, id] = [k.slice(0, k.indexOf(":")), k.slice(k.indexOf(":") + 1)];
    if (kind === "key") delete doc[id]; else if (LIST[kind]) doc[LIST[kind]] = (doc[LIST[kind]] || []).filter((x) => !x || x.id !== id);
  }
  return doc;
}

/** The iteration : the person's project, its product replaced by `doc` (the product of `from`, changed), a point by the member on its branch.
    o : { from (a point id ; their « vous êtes ici » by default), label, note, branch, by, when } → { project, point } */
export function iteration(theirs, change, o = {}) {
  const project = JSON.parse(JSON.stringify(theirs)), h = historyOf(project), from = o.from || h.head;
  if (!pointOf(h, from)) throw new Error(`Le point ${from} n'est pas dans ce projet : l'itération part d'un point que les deux fichiers partagent.`);
  const current = JSON.parse(JSON.stringify(theirs)); delete current.history;
  const doc = rebuild(h, from), got = change(doc, { current }) || null;
  if (got) applyChanges(doc, got);
  putDefinition(project, doc); h.head = from;      // the iteration leaves the shared point — the person's work since it stays theirs
  const when = o.when || new Date().toISOString(), by = o.by || "Claude";
  project.log = [...(project.log || []), { when, text: `${by} : ${o.label || "itération"}` }];
  const { point, same } = addPoint(project, { kind: "manual", label: o.label || `Itération de ${by}`, note: o.note, by, branch: o.branch || `${by} — itération`, when });
  if (same) throw new Error("L'itération ne change rien au produit de ce point.");
  return { project, point };
}

/** What an iteration changes, artefact by artefact, from the product of its start point. → { added, removed, changed } (keys) */
export function iterationDiff(theirs, project, from) {
  const a = new Map(cut(rebuild(historyOf(JSON.parse(JSON.stringify(theirs))), from)).filter(([, t]) => t)), b = new Map(cut(project).filter(([, t]) => t));
  return { added: [...b.keys()].filter((k) => !a.has(k)), removed: [...a.keys()].filter((k) => !b.has(k)), changed: [...b.keys()].filter((k) => a.has(k) && a.get(k) !== b.get(k)) };
}

/** What the person changed since the point `from` and has not kept as a point (their « vous êtes ici » moved on). → keys */
export function sinceShared(theirs, from) {
  const a = new Map(cut(rebuild(historyOf(JSON.parse(JSON.stringify(theirs))), from)).filter(([, t]) => t)), b = new Map(cut(theirs).filter(([, t]) => t));
  return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k));
}
/** The artefacts both sides changed since the point : the person (unsaved), the iteration too. same : the iteration holds the person's
    version as it is ; otherwise the script must have started from theirs (ctx.current), or a merge of the branch replaces it — said, never
    decided here. → [{ key, same }] */
export function overlaps(theirs, project, from) {
  const changed = new Set(iterationDiff(theirs, project, from).changed), mine = new Map(cut(project).filter(([, t]) => t)), now = new Map(cut(theirs).filter(([, t]) => t));
  return sinceShared(theirs, from).filter((k) => changed.has(k)).map((k) => ({ key: k, same: mine.get(k) === now.get(k) }));
}

const arg = (name, argv) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
async function main(argv) {
  const [base, out] = argv; const script = arg("script", argv);
  if (!base || !out || !script) { console.error("usage : node tools/mate.mjs <their.project.dwiz> <out.dwiz> --script <iteration.mjs> [--from P13] [--label …] [--branch …] [--note …] [--by Claude] [--memory entrées.mjs]"); process.exit(2); }
  const theirs = fromDwiz(readFileSync(base, "utf8")), mod = await import(pathToFileURL(resolve(script)).href);
  const from = arg("from", argv) || historyOf(JSON.parse(JSON.stringify(theirs))).head;
  const { project, point } = iteration(theirs, (doc, more) => mod.default(doc, { from, ...more }), { from, label: arg("label", argv), note: arg("note", argv), branch: arg("branch", argv), by: arg("by", argv) });
  const mem = arg("memory", argv);      // entries for the memory of the project (tools/memory.mjs) : what the iteration decided, left open, put aside
  if (mem) { const { readEntries, withEntries } = await import("./memory.mjs"), r = withEntries(project, await readEntries(mem, project.memory || [], arg("by", argv) || "Claude")); project.memory = r.project.memory; console.log(`mémoire : ${r.added.length} entrée(s) ajoutée(s), ${r.changed.length} modifiée(s)`); }
  writeFileSync(out, toDwiz(project));
  const d = iterationDiff(theirs, project, from);
  console.log(`${point.id} « ${point.label} » sur la branche « ${point.branch} », depuis ${from} — ${d.changed.length} changé(s), ${d.added.length} ajouté(s), ${d.removed.length} retiré(s)`);
  for (const k of d.changed) console.log(`  ~ ${k}`); for (const k of d.added) console.log(`  + ${k}`); for (const k of d.removed) console.log(`  - ${k}`);
  for (const o of overlaps(theirs, project, from)) console.log(`  ! ${o.key} : changé aussi par la personne depuis ${from}, sans point — ${o.same ? "l'itération reprend sa version telle quelle" : "l'itération doit partir de sa version (ctx.current), sinon une fusion remplacerait la sienne"}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main(process.argv.slice(2));
