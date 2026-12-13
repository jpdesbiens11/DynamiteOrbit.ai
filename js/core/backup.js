/* DynamiteOrbit.ai — the BACKUP of a project, its COMPLETE FOLDER, and putting a project aside (JP, 29 novembre 2026 : « dans le drop down menu
   "Produit" un item dans le bas du menu pour faire la sauvegarde complète d'un projet avec tous ses artéfacts, soit dans un espace google drive
   "Backup" ou localement sur le disque du PC. Aussi sur la page d'accueil… une touche pour reloader un projet qui a été sauvegardé et effacé de la
   partie active des projets dans google drive » ; puis, le même soir, devant un .zip de 10 Mo pour un .dwiz de 1,8 Mo : « est-ce qu'on doit
   mettre à jour le contenu de la sauvegarde pour éviter de mettre dans l'archive des trucs qui pourraient être facilement générés si on réouvre
   le .wiz ? » — « oui, fais le changement »).
   A BACKUP is the project file alone — the whole project, its history and its memory : what one reopens — with its date in its name and still
   the extension of a project file, « <Projet> — sauvegarde 2026-11-29 19h42.project.dwiz », in « DynamiteOrbit.ai › Backup » or downloaded.
   Every exchange file (STEP, STL, DXF, PDF, Gerber, C package…) is made again from it : a backup does not carry them.
   The COMPLETE FOLDER, on demand, is that file and, beside it, every file the project makes for the rest of the industry, in the tree a colleague
   reads without the application — parts and assemblies, frozen revisions, boards, software, requirements, the memory, and a LISEZ-MOI : a dated
   folder under Backup, or one .zip. It reopens too. The exact files of a FROZEN revision are not these : they are written at its freeze
   (core/release_pack.js) and kept in 06_Revisions — a later version of the platform could write them a little differently.
   Putting aside a project takes it out of the active projects only once its backup has been READ BACK and found the same.
   Pure : names, what goes where, the LISEZ-MOI, what the project file weighs, reading a backup back and checking it. The files themselves are
   made by core/artifacts.js and pcba/fabfiles.js ; the screen is modules/backup.js. */

import { toDwiz, fromDwiz } from "./dwiz.js";
import { TREE, safeName, itemFolderName, projectFileName } from "../google/drive_fs.js";
import { memoryOf, memoryMd, scrumOf } from "./memory.js";
import { FOOT_NOTE } from "./brand.js";
import { scrumSvg } from "./memory_card.js";
import { withoutHistory } from "./history.js";

/** The folders the complete folder adds to the project tree of Drive (TREE). */
export const FOLDER_TREE = { ...TREE, boards: "07_Cartes", software: "08_Logiciel", reqs: "09_Exigences" };
export const BACKUP_ROOT = "Backup";
export const README_NAME = "LISEZ-MOI.txt";

const two = (n) => String(n).padStart(2, "0");
/** « 2026-11-29 13h12 » : local time, the way a person reads a list of backups. */
export const backupStamp = (when = new Date()) => `${when.getFullYear()}-${two(when.getMonth() + 1)}-${two(when.getDate())} ${two(when.getHours())}h${two(when.getMinutes())}`;
/** The name of a backup : the project, then its date — they sort in time under the project's name. */
export const backupName = (project, when = new Date()) => safeName(`${project.name || project.id} — sauvegarde ${backupStamp(when)}`);
/** The file of a backup : a project file, the date in its name — « Projet A — sauvegarde 2026-11-29 13h07.project.dwiz ». It opens like any .dwiz. */
export const backupFileName = (project, when = new Date()) => `${backupName(project, when)}.project.dwiz`;
/** The complete folder (or its .zip) : « Projet A — dossier complet 2026-11-29 13h07 ». */
export const folderName = (project, when = new Date()) => safeName(`${project.name || project.id} — dossier complet ${backupStamp(when)}`);

const sizeOf = (b) => (typeof b === "string" ? new TextEncoder().encode(b).length : b ? b.byteLength || b.length || b.size || 0 : 0);
/** What the project file weighs, and what of it is the history (core/history.js : every point keeps the whole product, each artefact once).
    → { bytes, history, design, points } in bytes of UTF-8 ; design is everything but the history : the product, its registers, its memory. */
export function backupFacts(project) {
  const bytes = sizeOf(toDwiz(project)), design = sizeOf(toDwiz(withoutHistory(project)));
  return { bytes, design, history: Math.max(0, bytes - design), points: ((project.history && project.history.points) || []).length };
}

/** Where each file of the complete folder goes. items : what core/artifacts.js gives ({ of: { kind, id, name } | path: [..], name, mime, bytes }) ;
    extras : { boards: [{ id, files: [{ name, text|bytes, mime }] }], software: [{ id, files: [{ name, text }] }], reqs: { name, text } | null }
    → [{ path: "01_Pieces/A-001 — Base/A-001.step", mime, bytes }] — the project file and the LISEZ-MOI first, at the root. */
export function folderEntries(project, items = [], extras = {}, when = new Date(), version = "") {
  const out = [{ path: projectFileName(project), mime: "text/plain", bytes: toDwiz(project) }];
  if (memoryOf(project).length) out.push({ path: "Mémoire du projet.md", mime: "text/markdown", bytes: memoryMd(project, { now: when.toISOString(), foot: FOOT_NOTE }) },
    { path: "Mémoire — mini-scrum.svg", mime: "image/svg+xml", bytes: scrumSvg(scrumOf(project, { now: when.toISOString() })) });      // the memory to read without Orbit (core/memory.js) ; its source stays the .dwiz
  for (const it of items) {
    const dir = it.of ? [it.of.kind === "assembly" ? FOLDER_TREE.assemblies : FOLDER_TREE.parts, itemFolderName(it.of.id, it.of.name)] : (it.path || []);
    out.push({ path: [...dir.map(safeName), safeName(it.name)].join("/"), mime: it.mime || "application/octet-stream", bytes: it.bytes });
  }
  for (const b of extras.boards || []) for (const f of b.files || []) out.push({ path: [FOLDER_TREE.boards, safeName(b.id), safeName(f.name)].join("/"), mime: f.mime || "text/plain", bytes: f.bytes || f.text });
  for (const s of extras.software || []) for (const f of s.files || []) out.push({ path: [FOLDER_TREE.software, safeName(s.id), ...String(f.name).split("/").map(safeName)].join("/"), mime: "text/plain", bytes: f.text });
  if (extras.reqs) out.push({ path: [FOLDER_TREE.reqs, safeName(extras.reqs.name)].join("/"), mime: "text/csv", bytes: extras.reqs.text });
  const seen = new Set(), unique = out.filter((e) => (seen.has(e.path) ? false : seen.add(e.path)));      // a name met twice keeps its first file
  unique.splice(1, 0, { path: README_NAME, mime: "text/plain", bytes: folderReadme(project, unique, when, version) });
  return unique;
}

/** How many files and how heavy, by folder of the tree. → [{ folder, files, bytes }] */
export function folderSummary(entries) {
  const m = new Map();
  for (const e of entries) { const k = e.path.includes("/") ? e.path.split("/")[0] : "(racine)"; const r = m.get(k) || { folder: k, files: 0, bytes: 0 }; r.files++; r.bytes += sizeOf(e.bytes); m.set(k, r); }
  return [...m.values()];
}

/** The LISEZ-MOI of a complete folder : what it is, what is where, how to reopen it, and what it is not (a backup, the files of a frozen revision). */
export function folderReadme(project, entries, when = new Date(), version = "") {
  const h = project.history || {}, pts = (h.points || []).length, sum = folderSummary(entries);
  return [`DOSSIER COMPLET — « ${project.name || project.id} »`, `Fait le ${backupStamp(when)}${version ? ` par DynamiteOrbit.ai v${version}` : ""}.`, "",
    "Ce qui est ici",
    `  ${projectFileName(project)}   le projet entier : toutes ses pièces, assemblages, cartes, logiciel, exigences et registres, sa mémoire et son historique (${pts} point${pts > 1 ? "s" : ""}). C'est ce fichier que l'on rouvre.`,
    ...sum.filter((s) => s.folder !== "(racine)").map((s) => `  ${s.folder.padEnd(18)} ${s.files} fichier${s.files > 1 ? "s" : ""}`),
    "", "Les dossiers",
    `  ${FOLDER_TREE.parts} · ${FOLDER_TREE.assemblies}   un dossier par pièce ou assemblage, « numéro — nom » : STEP, STL, DXF, PDF, FeatureScript, gamme, nomenclature.`,
    `  ${FOLDER_TREE.analyses} · ${FOLDER_TREE.revisions}   les calculs vérifiés ; chaque révision gelée, son fichier .dwiz figé.`,
    `  ${FOLDER_TREE.boards}   chaque carte : Gerber, perçages, placement, nomenclature, netlists, notes de fabrication ; HIL rig : rig spec, wiring list, test vectors.`,
    `  ${FOLDER_TREE.software}   chaque logiciel : le paquet C, ses exigences et son rapport de vérification.`,
    `  ${FOLDER_TREE.reqs}   les exigences du produit, au format de DynamiteAgile, l'allocation remplie.`,
    "", "Rouvrir ce projet",
    "  Dans DynamiteOrbit.ai : Accueil › « Rouvrir un projet mis de côté… » — depuis Google Drive (ce dossier), ou depuis le .zip ou le .dwiz sur votre ordinateur.",
    "  Le projet revient parmi les projets actifs, tel qu'il était, avec son historique. Rien n'est effacé du dossier.",
    "", "Ce que ce dossier n'est pas",
    `  Une sauvegarde : pour garder le projet, le fichier ${projectFileName(project)} seul suffit — tout le reste se refait à partir de lui.`,
    `  Les fichiers d'une révision gelée : ceux d'ici sont écrits aujourd'hui, ceux qui font foi ont été écrits à son gel, dans ${FOLDER_TREE.revisions} du dossier du projet.`,
    "", `Les fichiers d'échange sont faits pour être lus sans l'application, tels que DynamiteOrbit.ai${version ? ` v${version}` : ""} les écrit ce jour-là ; seul le fichier .project.dwiz se rouvre. La version électronique fait foi.`, ""].join("\n");
}

/** The project of a backup : from its files (a lone .dwiz, a .zip read back, a Drive folder). files : [{ name, text|bytes }] → { project, name } ;
    throws a French message when there is none. The project file is the one at the root, else the first .project.dwiz found. */
export function readBackup(files) {
  const dec = new TextDecoder("utf-8"), text = (f) => (typeof f.text === "string" ? f.text : dec.decode(f.bytes));
  const cands = (files || []).filter((f) => /\.project\.dwiz$/i.test(f.name) || /\.dwiz$/i.test(f.name)).sort((a, b) => (a.name.split("/").length - b.name.split("/").length) || (/\.project\.dwiz$/i.test(b.name) - /\.project\.dwiz$/i.test(a.name)));
  for (const f of cands) {
    let p = null; try { p = fromDwiz(text(f)); } catch (e) { p = null; }
    if (p && !Array.isArray(p) && Array.isArray(p.parts)) return { project: p, name: f.name };
  }
  throw new Error("Aucun projet dans cette sauvegarde : il faut un fichier « … .project.dwiz » — la sauvegarde elle-même, ou celui qu'un dossier complet porte à sa racine.");
}

/** Is the backup the project ? Its project file, read back, against the project as it stands. → { same, why } */
export function checkBackup(project, text) {
  let back = null; try { back = fromDwiz(text); } catch (e) { return { same: false, why: "le fichier relu n'est pas un projet lisible" }; }
  const a = toDwiz(project), b = toDwiz(back);
  if (a === b) return { same: true, why: "" };
  const n = Math.min(a.length, b.length); let i = 0; while (i < n && a[i] === b[i]) i++;
  return { same: false, why: `le fichier relu diffère du projet à partir du caractère ${i} (${a.length} contre ${b.length})` };
}
