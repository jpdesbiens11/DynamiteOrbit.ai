/* DynamiteOrbit.ai — a member who works OUTSIDE the browser (Claude) as a teammate of a project kept in Google Drive (JP, 29 novembre 2026 :
   « on doit pouvoir le sauvegarder et le travailler ensemble dans google drive (en code, texte, artéfacts) et regarder les résultats obtenus de
   nos itérations… dans l'interface visuelle d'Orbit tous les 2 » ; par menu : « Une branche par itération »).
   The iteration file is named « <Projet> — Claude — AAAA-MM-JJ itération n.dwiz ».
   From the person's project file, an ITERATION file : their history kept whole, the product changed by the iteration, and a point of its own on a
   branch named by it, whose parent is the point both files share. Read in Orbit by Historique › « Lire le travail d'un coéquipier » (from the
   computer or « Depuis Drive… »), it becomes a branch ; the person compares it with MAIN and merges what they keep. Nothing of the person's file
   is overwritten : the iteration is a file of its own, dropped next to theirs.
   Tools only : node.

   node tools/mate.mjs <their.project.dwiz> <out.dwiz> --script <iteration.mjs> [--from P13] [--label "…"] [--branch "…"] [--note "…"] [--by Claude] [--memory <entrées.mjs|.json>] [--when ISO]
   --when : the time of the point the iteration poses (this run by default) — and of its memory entries that do not say theirs, unless their
   file says its own `when` (tools/memory.mjs readEntriesWith). A REPLAY of the iteration (the 🔀 MIX replaying what a 📐 DSG session played)
   gives the same time, so its entries are the same entries : a closure by id in the next iteration closes them in both files (v0.346.0).
   The script exports `default (doc, ctx) => changes | void` : it may change `doc` (the product of the start point) in place, or return
   { set: { "board:ID": {…}, "part:ID": {…}, "key:software": … }, remove: ["part:ID", …] }.
   ctx.experience : the lessons the iteration starts from — the base memory of the platform, the team's (--team), the project's confirmed (core/experience.js).
   ctx.current is the person's product as their file holds it now — with what they changed since the point and have not yet kept as a point :
   a script that changes an artefact they also changed builds on theirs (`ctx.current.software`, …), or a merge of the branch would put the
   point's back. The tool says each such artefact (`overlaps`).
   NOTHING THE PERSON HAS NOT KEPT AS A POINT IS TAKEN OUT (v0.327.0, the dry run of lot WP-01 : an iteration made from « vous êtes ici » left out
   the requirements, the ICD, the frame, the sources and the lots loaded since, and a merge took them out of the product). The usage followed : a
   version-control client commits the work in progress before a branch leaves it. When the person's file holds changes that no point keeps,
   the tool first poses a point of theirs, « Avant l'itération » (kind `keep`, on their branch), holding the product as their file has it ;
   the iteration leaves THAT point — so it starts from their work, and `overlaps` is empty by construction. With --from an older point, the
   point is posed all the same (their work stays in the file) and the tool says what the iteration does not carry.
   Artefacts are compared by their CONTENT (core/history.js, `printOf`) : the order of their keys is never a change. */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { fromDwiz, toDwiz } from "../web/js/core/dwiz.js";
import { historyOf, pointOf, rebuild, addPoint, putDefinition, cut, printOf, sinceThen, changeCount } from "../web/js/core/history.js";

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
    When their file holds changes no point keeps, a point of theirs keeps them first (« Avant l'itération », kind `keep`) and the iteration
    leaves it, unless `from` names another point. o : { from (a point id ; their « vous êtes ici » by default), label, note, branch, by, when, owner }
    → { project, point, kept (the point posed first, or null), from (the point the iteration left) } */
export function iteration(theirs, change, o = {}) {
  const project = JSON.parse(JSON.stringify(theirs)), h = historyOf(project), when = o.when || new Date().toISOString(), by = o.by || "Claude";
  if (o.from && !pointOf(h, o.from)) throw new Error(`Le point ${o.from} n'est pas dans ce projet : l'itération part d'un point que les deux fichiers partagent.`);
  const pending = h.head ? changeCount(sinceThen(project, h.head)) : 0;
  let kept = null;
  if (pending || !h.head) {      // their work in progress, kept first : an iteration never takes out what no point keeps
    const was = h.head;
    kept = addPoint(project, { kind: "keep", label: `Avant l'itération de ${by}`, by: o.owner || "", when: new Date(Date.parse(when) - 1000).toISOString(),
      note: was ? `${pending} artéfact${pending > 1 ? "s" : ""} changé${pending > 1 ? "s" : ""} depuis ${was} sans point, gardé${pending > 1 ? "s" : ""} par tools/mate.mjs avant l'itération : elle en part, rien n'est retiré.` : "Le produit tel que le fichier l'a, gardé par tools/mate.mjs : le fichier n'avait aucun point." }).point;
  }
  const from = o.from || h.head;
  const current = JSON.parse(JSON.stringify(theirs)); delete current.history;
  const doc = rebuild(h, from), got = change(doc, { current }) || null;
  if (got) applyChanges(doc, got);
  putDefinition(project, doc); h.head = from;      // the iteration leaves a point their file holds — their work in progress kept first by `kept`
  project.log = [...(project.log || []), { when, text: `${by} : ${o.label || "itération"}` }];
  const { point, same } = addPoint(project, { kind: "manual", label: o.label || `Itération de ${by}`, note: o.note, by, branch: o.branch || `${by} — itération`, when });
  if (same) throw new Error("L'itération ne change rien au produit de ce point.");
  return { project, point, kept, from };
}

/* The texts of a product, by key, their content fingerprints : the order of the keys is never a change. */
const prints = (doc) => new Map(cut(doc).filter(([, t]) => t).map(([k, t]) => [k, printOf(t)]));
/* The product of a point : read from the iteration file when it has it (a point « Avant l'itération » is there only), else from theirs. */
const productAt = (theirs, project, from) => { const h = project && project.history && pointOf(project.history, from) ? project.history : historyOf(JSON.parse(JSON.stringify(theirs))); return rebuild(h, from) || {}; };
const diffMaps = (a, b) => ({ added: [...b.keys()].filter((k) => !a.has(k)), removed: [...a.keys()].filter((k) => !b.has(k)), changed: [...b.keys()].filter((k) => a.has(k) && a.get(k) !== b.get(k)) });

/** What an iteration changes, artefact by artefact, from the product of its start point. → { added, removed, changed } (keys) */
export function iterationDiff(theirs, project, from) { return diffMaps(prints(productAt(theirs, project, from)), prints(project)); }

/** What the person changed since the point `from` and has not kept as a point (their « vous êtes ici » moved on). project : the iteration file,
    when `from` is a point it posed. → keys */
export function sinceShared(theirs, from, project = null) {
  const a = prints(productAt(theirs, project, from)), b = prints(theirs);
  return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k));
}
/** The artefacts both sides changed since the point : the person (unsaved), the iteration too. same : the iteration holds the person's
    version as it is ; otherwise the script must have started from theirs (ctx.current), or a merge of the branch replaces it — said, never
    decided here. Empty when the iteration left the point « Avant l'itération » : it starts from their work. → [{ key, same }] */
export function overlaps(theirs, project, from) {
  const changed = new Set(iterationDiff(theirs, project, from).changed), mine = prints(project), now = prints(theirs);
  return sinceShared(theirs, from, project).filter((k) => changed.has(k)).map((k) => ({ key: k, same: mine.get(k) === now.get(k) }));
}
/** What the person's product has that the iteration does not carry (an iteration from an older point, --from). → keys */
export function leftOut(theirs, project) { const b = prints(project); return [...prints(theirs).keys()].filter((k) => !b.has(k)); }

/** The memory entries of an iteration (--memory), merged into its file : an entry without its time takes the file's `when`, else o.when (--when),
    else the time of the point the iteration posed (o.point) — said, a replay would date it otherwise. Changes project.memory in place.
    o : { by, when, point } → { added, changed, renamed, unmatched, notes, lines } */
export async function withMemory(project, file, o = {}) {
  const { readEntriesWith, withEntries, entriesReport } = await import("./memory.mjs");
  const got = await readEntriesWith(file, project.memory || [], o.by || "Claude", { when: o.when, now: o.point && o.point.at }), r = withEntries(project, got.entries);
  project.memory = r.project.memory;
  return { added: r.added, changed: r.changed, renamed: r.renamed, unmatched: r.unmatched, notes: got.notes, lines: entriesReport(r, got.notes) };
}

const arg = (name, argv) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
async function main(argv) {
  const [base, out] = argv; const script = arg("script", argv);
  if (!base || !out || !script) { console.error("usage : node tools/mate.mjs <their.project.dwiz> <out.dwiz> --script <iteration.mjs> [--from P13] [--label …] [--branch …] [--note …] [--by Claude] [--memory entrées.mjs] [--when ISO] [--team <Expérience d'équipe.dwiz>]"); process.exit(2); }
  const theirs = fromDwiz(readFileSync(base, "utf8")), mod = await import(pathToFileURL(resolve(script)).href);
  const asked = arg("from", argv), team = arg("team", argv) ? (await import("./memory.mjs")).readTeam(arg("team", argv)) : null;      // the experience of the team (core/team_experience.js) : the iteration reads its lessons
  const { allLessons } = await import("../web/js/core/experience.js"), experience = (p) => allLessons(p, { team });
  const when = arg("when", argv); if (when !== undefined && !Number.isFinite(Date.parse(when))) { console.error(`--when : une date ISO (2026-12-06T14:00:00Z), pas « ${when} »`); process.exit(2); }
  const { project, point, kept, from } = iteration(theirs, (doc, more) => mod.default(doc, { from: asked || historyOf(JSON.parse(JSON.stringify(theirs))).head, experience: experience(theirs), ...more }), { from: asked, label: arg("label", argv), note: arg("note", argv), branch: arg("branch", argv), by: arg("by", argv), when });
  if (kept) console.log(`${kept.id} « ${kept.label} » : ce que le fichier avait changé sans point est gardé d'abord — ${kept.note}`);
  const mem = arg("memory", argv);      // entries for the memory of the project (tools/memory.mjs) : what the iteration decided, left open, put aside
  if (mem) { const r = await withMemory(project, mem, { by: arg("by", argv) || "Claude", when, point }); console.log(r.lines.map((l, i) => (i ? l : `mémoire : ${l}`)).join("\n")); }
  writeFileSync(out, toDwiz(project));
  const d = iterationDiff(theirs, project, from);
  console.log(`${point.id} « ${point.label} » sur la branche « ${point.branch} », depuis ${from} — ${d.changed.length} changé(s), ${d.added.length} ajouté(s), ${d.removed.length} retiré(s)`);
  for (const k of d.changed) console.log(`  ~ ${k}`); for (const k of d.added) console.log(`  + ${k}`); for (const k of d.removed) console.log(`  - ${k}`);
  for (const k of leftOut(theirs, project)) console.log(`  ? ${k} : dans le produit de la personne, pas dans l'itération (partie de ${from}) — gardé par ${kept ? kept.id : "son dernier point"}, une fusion de la branche le retirerait`);
  for (const o of overlaps(theirs, project, from)) console.log(`  ! ${o.key} : changé aussi par la personne depuis ${from}, sans point — ${o.same ? "l'itération reprend sa version telle quelle" : "l'itération doit partir de sa version (ctx.current), sinon une fusion remplacerait la sienne"}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) await main(process.argv.slice(2));
