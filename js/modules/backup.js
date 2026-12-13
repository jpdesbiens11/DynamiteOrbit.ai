/* DynamiteOrbit.ai — Sauvegarde : the backup of the project, its complete folder, putting it aside, reopening one (JP, 29 novembre 2026 : « dans
   le drop down menu "Produit" un item dans le bas du menu pour faire la sauvegarde complète d'un projet avec tous ses artéfacts, soit dans un espace
   google drive "Backup" ou localement sur le disque du PC. Aussi sur la page d'accueil… une touche pour reloader un projet qui a été sauvegardé et
   effacé de la partie active des projets » ; le même soir : la sauvegarde ne garde que ce qui ne se refait pas — « oui, fais le changement »).
   Route : #/backup — the last tile of the Produit group.
   The same three places as every studio. Left, what one does : where it goes (Google Drive › Backup, or this computer), whether the project is
   then put aside, « Sauvegarder » — the project file alone, dated (core/backup.js backupFileName) — and, apart, « Exporter le dossier complet »,
   the project file and every exchange file of the day (a dated folder, or one .zip). Centre, what one looks at : what the project file weighs
   and what of it is history, what the complete folder holds, the last one made. Right, what one gets : the backups kept in Drive — files and
   complete folders — each reopened in one click. Putting aside takes the project out of the active projects only once its backup has been READ
   BACK and found the same (checkBackup) ; it comes back by Accueil › « Rouvrir un projet mis de côté… » (reopenDialog, also here). The exact files
   of a frozen revision are written at its freeze (modules/plm_files.js), not here. */

import { el, clear, btn, toast, modal, download, confirmBox, fmt } from "../core/dom.js";
import { store } from "../core/store.js";
import { registerModule, setGuide, go, APP_VERSION } from "../core/app.js";
import { pageVeil, underVeil } from "../core/busy.js";
import { session } from "../core/access.js";
import { connect } from "./account.js";
import { removeProject } from "./remove_project.js";
import { projectArtifacts } from "../core/artifacts.js";
import { releaseFiles } from "../core/plm.js";
import { toDwiz } from "../core/dwiz.js";
import { stampText } from "../core/brand.js";
import { zip } from "../core/zip.js";
import { unzip } from "../core/unzip.js";
import { TREE, safeName } from "../google/drive_fs.js";
import { fabPackage } from "../pcba/fabfiles.js";
import { LIBRARY } from "../pcba/library.js";
import { vPackage } from "../sw/sw_docs.js";
import { cpuOf } from "../sw/sw_cpu.js";
import { toAgileCsv } from "../core/reqs.js";
import { folderEntries, folderName, folderSummary, backupFileName, backupFacts, readBackup, checkBackup, FOLDER_TREE } from "../core/backup.js";
import { rigOf, rigSpecCsv, wiringCsv } from "../pcba/hil_rig.js";
import { vectorRows, vectorsCsv } from "../pcba/hil_runs.js";
import { benchMissions } from "../pcba/lab_mission.js";

const DEST = "dw.backup.dest";
const dest = () => { try { return localStorage.getItem(DEST) || "drive"; } catch (e) { return "drive"; } };
const kb = (n) => (n < 1024 * 1024 ? `${fmt(n / 1024, 0)} ko` : `${fmt(n / 1024 / 1024, 1)} Mo`);
const sayDrive = (e) => toast(e && e.status ? `Google Drive : ${e.message}` : String((e && e.message) || e), "error", 8000);
const DRIVE_WHERE = "Google Drive › DynamiteOrbit.ai › Backup", HERE = "cet ordinateur (téléchargements)";
const tag = (node, key) => { node.dataset[key] = ""; return node; };      // data-backup-run, data-backup-folder : what the « Nouveau » marks and the tests find
let last = null;      // the last one made in this visit : { kind ("file" | "folder"), name, where, link, bytes | entries, errors, check }

/** Everything the complete folder holds, made from the open project. say(text) while it builds. → { entries, errors } */
async function makeEntries(say) {
  const p = store.project, { items, errors } = await projectArtifacts((t) => say(t));
  items.push(...releaseFiles(p, toDwiz, TREE.revisions));
  const boards = (p.boards || []).map((b) => { say(`${b.id} : dossier de fabrication…`); try { return { id: b.id, files: fabPackage(b, LIBRARY, { date: new Date() }).files }; } catch (e) { errors.push({ of: b.id, label: "Carte", message: e.message }); return { id: b.id, files: [] }; } });
  /* the HIL rig (Électronique 7) : what it asks, its wires, the vectors it plays — beside the boards it is generated from */
  try { const R = rigOf(p); if (R.ok) { say("HIL rig…"); boards.push({ id: "HIL rig", files: [{ name: "rig_spec.csv", text: rigSpecCsv(R), mime: "text/csv" }, { name: "wiring_list.csv", text: wiringCsv(R), mime: "text/csv" }, { name: "test_vectors.csv", text: vectorsCsv(vectorRows(p, R, benchMissions(p, R.d))), mime: "text/csv" }] }); } } catch (e) { errors.push({ of: "HIL rig", label: "HIL rig", message: e.message }); }
  const software = (p.software || []).map((d, i) => { say(`${d.id || "logiciel"} : paquet C…`); try { return { id: d.id || `logiciel-${i + 1}`, files: vPackage(d, cpuOf(d)) }; } catch (e) { errors.push({ of: d.id || "logiciel", label: "Logiciel", message: e.message }); return { id: d.id || `logiciel-${i + 1}`, files: [] }; } });
  const reqs = p.reqs && (p.reqs.rows || []).length ? { name: `${safeName(p.name || p.id)} — exigences.csv`, text: toAgileCsv(p.reqs) } : null;
  return { entries: folderEntries(p, items, { boards, software, reqs }, new Date(), APP_VERSION), errors };
}

/** The backup : the project file alone, dated, where the person chose ; the project put aside after, if asked and once it reads back the same. */
async function runBackup(where, aside, redraw) {
  const p = store.project; if (!p) return;
  if (where === "drive" && !(session.account || (await connect()))) return;
  if (aside && !(await confirmBox("Mettre le projet de côté", `Après la sauvegarde, « ${p.name} » quitte les projets actifs${store.mode === "drive" ? " (son dossier va dans la corbeille de Google Drive, récupérable 30 jours)" : ""}. La sauvegarde reste ; il revient par Accueil › « Rouvrir un projet mis de côté… ».`, "Sauvegarder et mettre de côté"))) return;
  const name = backupFileName(p, new Date()), text = toDwiz(p), veil = pageVeil();
  const done = await underVeil(veil, "Sauvegarde…", async (say) => {
    if (where === "drive") {
      say(`Google Drive : ${name}`, undefined, undefined, { kind: "drive" }); const r = await session.fs.saveBackupFile(p, name, text);
      say("Relecture de la sauvegarde…", undefined, undefined, { kind: "drive" }); last = { kind: "file", name, where: DRIVE_WHERE, link: r.file.webViewLink || null, bytes: new TextEncoder().encode(text).length, errors: [], check: checkBackup(p, await session.drive.text(r.file.id)) };
    } else {
      const out = stampText(name, text);      // what download() writes : the note of the platform is a comment, the file reads back the same
      last = { kind: "file", name, where: HERE, link: null, bytes: new TextEncoder().encode(out).length, errors: [], check: checkBackup(p, out) };
      download(name, text, "text/plain;charset=utf-8");
    }
    return true;
  }, { kernel: false, cancelled: "Sauvegarde annulée : rien n'a été mis de côté." }).catch((e) => { veil.set(""); sayDrive(e); return false; });
  if (!done) return;
  const why = last.check.same ? "" : ` — mais ${last.check.why}`;
  toast(`Sauvegarde « ${name} » (${kb(last.bytes)}) : ${last.where}${why}.`, last.check.same ? "success" : "error", 9000);
  if (aside && last.check.same) {
    if (where !== "drive" && !(await confirmBox("La sauvegarde est sur votre disque ?", `Le fichier « ${name} » est-il bien enregistré sur votre ordinateur ? Le projet quitte ensuite les projets actifs.`, "Oui, mettre de côté"))) { redraw(); return; }
    if (!(await removeProject(p.id, p.name))) { redraw(); return; }
    toast(`« ${p.name} » est mis de côté. Il revient par Accueil › « Rouvrir un projet mis de côté… ».`, "success", 8000); go("#/home"); return;
  }
  if (aside) toast("Le projet reste actif : sa sauvegarde ne se relit pas pareille.", "warn", 8000);
  redraw();
}

/** The complete folder, on demand : the project file and every exchange file of the day — a dated folder under Backup, or one .zip. */
async function runFolder(where, redraw) {
  const p = store.project; if (!p) return;
  if (where === "drive" && !(session.account || (await connect()))) return;
  const when = new Date(), name = folderName(p, when), veil = pageVeil();
  const done = await underVeil(veil, "Dossier complet…", async (say) => {
    const { entries, errors } = await makeEntries((t) => say(t));
    if (where === "drive") {
      const r = await session.fs.saveFolder(p, entries, name, (i, n, e) => say(`Google Drive : ${e.path}`, i, n));
      say("Relecture du fichier du projet…"); last = { kind: "folder", name, where: DRIVE_WHERE, link: r.folder.webViewLink || null, entries, errors, check: checkBackup(p, await session.drive.text(r.file.id)) };
    } else {
      say("Archive .zip…"); const bytes = zip(entries.map((e) => ({ name: `${name}/${e.path}`, bytes: e.bytes })), when);
      const back = readBackup((await unzip(bytes, { maxFiles: 20000, maxBytes: 512 * 1024 * 1024 })).files.filter((f) => /\.dwiz$/i.test(f.name)));
      download(`${name}.zip`, new Blob([bytes], { type: "application/zip" }), "application/zip");
      last = { kind: "folder", name, where: HERE, link: null, entries, errors, check: checkBackup(p, toDwiz(back.project)) };
    }
    return true;
  }, { kernel: true, cancelled: "Dossier complet annulé." }).catch((e) => { veil.set(""); sayDrive(e); return false; });
  if (!done) return;
  toast(`Dossier complet « ${name} » : ${last.entries.length} fichiers, ${last.where}${last.errors.length ? ` ; ${last.errors.length} artéfact(s) non faits (listés)` : ""}${last.check.same ? "" : ` — mais ${last.check.why}`}.`, last.check.same && !last.errors.length ? "success" : "warn", 9000);
  redraw();
}

/** Reopen a project from a backup : it comes back among the active projects, with its history. */
async function reopen(project, from) {
  const taken = (await store.list()).some((x) => x.id === project.id), name = project.name || "Projet sauvegardé";
  await store.create(name, project, { keepId: !taken });
  toast(`« ${name} » est de retour parmi vos projets${taken ? " (une copie : le projet d'origine est encore actif)" : ""} — depuis ${from}.`, "success", 8000); go("#/history");
}
async function fromFile() {
  const i = el("input", { type: "file", accept: ".dwiz,.zip" });
  i.addEventListener("change", async () => {
    const f = i.files[0]; if (!f) return;
    try { const files = /\.zip$/i.test(f.name) ? (await unzip(new Uint8Array(await f.arrayBuffer()), { maxFiles: 20000, maxBytes: 512 * 1024 * 1024 })).files.filter((x) => /\.dwiz$/i.test(x.name)) : [{ name: f.name, text: await f.text() }];
      await reopen(readBackup(files).project, `« ${f.name} »`); } catch (e) { toast(e.message || String(e), "error", 8000); }
  });
  i.click();
}
async function fromDrive(b) {
  const veil = pageVeil(); veil.set(`Lecture de « ${b.name} » dans Google Drive…`, { kind: "drive" });
  try { const text = await session.fs.backupText(b.id, b.kind); veil.set(""); await reopen(readBackup([{ name: "projet.project.dwiz", text }]).project, `Google Drive › Backup › ${b.name}`); } catch (e) { veil.set(""); sayDrive(e); }
}
const KIND_TAG = { file: ["sauvegarde", "Le fichier du projet seul, daté"], folder: ["dossier complet", "Le fichier du projet et les fichiers d'échange du jour (ou une sauvegarde d'avant v0.276.0)"] };
/** The backups of Drive, as a list one reopens from. host : where to draw. */
async function driveList(host) {
  clear(host);
  if (!session.configured) { host.append(el("p", { class: "muted small" }, "Google Drive n'est pas configuré sur ce site : rouvrez depuis un fichier.")); return; }
  if (!session.account) { host.append(btn("Se connecter à Google Drive", async () => { if (await connect()) driveList(host); }, { small: true, icon: "user" })); return; }
  host.append(el("p", { class: "muted small" }, "Lecture de DynamiteOrbit.ai › Backup…"));
  try { const list = await session.fs.listBackups(); clear(host);
    if (!list.length) { host.append(el("p", { class: "muted small" }, "Aucune sauvegarde dans Google Drive pour l'instant.")); return; }
    host.append(el("ul", { class: "backup-list", "data-backup-list": "" }, list.map((b) => el("li", { "data-backup-kind": b.kind }, el("div", null, el("span", { class: `backup-tag ${b.kind}`, "data-tip": KIND_TAG[b.kind][1] }, KIND_TAG[b.kind][0]), " ", el("b", null, b.name.replace(/\.project\.dwiz$/i, "")),
      el("small", { class: "muted" }, `${b.size ? ` · ${kb(b.size)}` : ""}${b.modified ? ` · ${new Date(b.modified).toLocaleString("fr-CA")}` : ""}`)),
      el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Rouvrir", () => fromDrive(b), { small: true, primary: true, icon: "upload", tip: "Le projet revient parmi les projets actifs, avec son historique ; la sauvegarde reste" }),
        b.link ? el("a", { class: "btn btn-small", href: b.link, target: "_blank", rel: "noopener" }, "Voir dans Drive") : null)))));
  } catch (e) { clear(host); host.append(el("p", { class: "muted small" }, `Google Drive : ${e.message || e}`)); }
}
/** Accueil › « Rouvrir un projet mis de côté… » : from Drive's Backup folder, or from a file on this computer. */
export function reopenDialog() {
  const list = el("div", { "data-backup-drive": "" });
  const m = modal("Rouvrir un projet mis de côté", [el("p", { class: "small" }, "Une sauvegarde — le fichier .project.dwiz daté, ou un dossier complet — remet le projet parmi les projets actifs, tel qu'il était, avec son historique. La sauvegarde, elle, reste."),
    el("h3", null, "Dans Google Drive"), list, el("h3", null, "Sur cet ordinateur"),
    el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Depuis un fichier (.dwiz ou .zip)…", () => { m.close(); fromFile(); }, { icon: "upload", tip: "Le fichier .project.dwiz d'une sauvegarde, ou le .zip d'un dossier complet" }))], { wide: true });
  driveList(list);
}

/** What the project file weighs : the product and its memory, then its history — one bar, two colours. */
let facts = { key: "", f: null };      // toDwiz twice on a project of 1,8 Mo is ~0,1 s : once per change of the project, not at every redraw
function weight(p) {
  const key = `${p.id}:${(p.log || []).length}:${((p.history && p.history.points) || []).length}`; if (facts.key !== key) facts = { key, f: backupFacts(p) };
  const f = facts.f, share = f.bytes ? Math.round((f.history / f.bytes) * 100) : 0;
  return el("div", { class: "card", "data-backup-weight": "" }, el("h3", null, `Le fichier du projet : ${kb(f.bytes)}`),
    el("div", { class: "backup-bar", role: "img", "aria-label": `Produit et mémoire ${kb(f.design)}, historique ${kb(f.history)}` },
      el("span", { class: "backup-bar-design", style: { width: `${100 - share}%` } }), el("span", { class: "backup-bar-history", style: { width: `${share}%` } })),
    el("p", { class: "small" }, el("span", { class: "backup-dot backup-bar-design" }), ` Le produit, ses registres et sa mémoire — ${kb(f.design)}   `, el("span", { class: "backup-dot backup-bar-history" }), ` L'historique, ${f.points} point${f.points > 1 ? "s" : ""} de restauration — ${kb(f.history)} (${share} %)`),
    el("p", { class: "muted small" }, "Chaque point garde tout le produit, chaque artéfact une seule fois : c'est ce qui pèse. Les STEP, STL, DXF, PDF et Gerber ne sont pas dedans — ils se refont à partir du fichier."));
}

function render(main) {
  clear(main);
  const left = el("aside", { class: "side" }), view = el("div", { class: "viewport backup-view" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio" }, left, view, right));
  const st = { where: dest(), aside: false };
  const redraw = () => draw();
  function draw() {
    const p = store.project; clear(left); clear(view); clear(right);
    left.append(el("div", { class: "side-head" }, el("h2", null, "Sauvegarde")),
      el("div", { class: "side-actions" }, el("div", { class: "side-actions-row" }, tag(btn(st.aside ? "Sauvegarder et mettre de côté" : "Sauvegarder", () => runBackup(st.where, st.aside, redraw), { primary: true, icon: "save", disabled: !p, tip: "Le fichier du projet seul, daté : tout le projet, son historique et sa mémoire" }), "backupRun"))));
    const body = el("div", { class: "side-scroll" }); left.append(body);
    const radio = (v, label, sub) => el("label", { class: "check" }, el("input", { type: "radio", name: "backup-dest", value: v, checked: st.where === v, [`data-backup-${v}`]: "", onChange: () => { st.where = v; try { localStorage.setItem(DEST, v); } catch (e) { /* private window */ } draw(); } }), " ", el("span", null, el("b", null, label), el("small", { class: "muted", style: { display: "block" } }, sub)));
    body.append(el("div", { class: "side-section", "data-fold-note": st.where === "drive" ? "Google Drive" : "cet ordinateur" }, el("h3", null, "Où"),
      radio("drive", "Google Drive › Backup", "un fichier .project.dwiz daté par sauvegarde"), radio("local", "Cet ordinateur", "le même fichier, téléchargé")));
    body.append(el("div", { class: "side-section", "data-fold-note": st.aside ? "mis de côté" : "reste actif" }, el("h3", null, "Ensuite"),
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: st.aside, "data-backup-aside": "", onChange: (e) => { st.aside = e.target.checked; draw(); } }), " Mettre le projet de côté"),
      el("p", { class: "muted small" }, "Il quitte les projets actifs seulement si sa sauvegarde se relit pareille. Il revient par Accueil › « Rouvrir un projet mis de côté… ».")));
    body.append(el("div", { class: "side-section", "data-fold-note": "à la demande" }, el("h3", null, "Dossier complet"),
      el("p", { class: "muted small" }, `Pour quelqu'un qui lit sans l'application : le fichier du projet et tous ses fichiers d'échange du jour, rangés comme son dossier — ${st.where === "drive" ? "un dossier daté dans Google Drive › Backup" : "un .zip sur cet ordinateur"}.`),
      tag(btn("Exporter le dossier complet", () => runFolder(st.where, redraw), { small: true, icon: "export", disabled: !p, tip: "STEP, STL, DXF, PDF, Gerber, paquet C, exigences… faits aujourd'hui, à côté du fichier du projet" }), "backupFolder")));
    view.append(el("div", { class: "page" }, el("h1", null, p ? `Sauvegarde — « ${p.name} »` : "Sauvegarde"),
      el("p", { class: "muted" }, "Une sauvegarde est le fichier du projet seul, la date dans son nom — tout le projet, son historique et sa mémoire : ce que l'on rouvre. Tout le reste se refait à partir de lui."),
      p ? weight(p) : el("p", { class: "muted" }, "Aucun projet ouvert : rouvrez-en un à droite."),
      el("h2", null, "Le dossier complet, à la demande"),
      el("p", { class: "muted small" }, "Le fichier du projet et, à côté, ce que le projet fabrique ce jour-là pour l'industrie, rangé comme son dossier dans Drive :"),
      el("ul", null, [[FOLDER_TREE.parts, "un dossier par pièce : STEP, STL, DXF, PDF, FeatureScript, gamme"], [FOLDER_TREE.assemblies, "STEP et nomenclature de chaque assemblage"], [FOLDER_TREE.analyses, "les calculs vérifiés"], [FOLDER_TREE.revisions, "le .dwiz figé de chaque révision gelée"],
        [FOLDER_TREE.boards, "chaque carte : Gerber, perçages, placement, nomenclature, netlists"], [FOLDER_TREE.software, "chaque logiciel : le paquet C, ses exigences, sa vérification"], [FOLDER_TREE.reqs, "les exigences, au format de DynamiteAgile"]].map(([f, t]) => el("li", null, el("b", null, f), ` — ${t}`))),
      el("p", { class: "atelier-hint small", "data-backup-frozen": "" }, "Les fichiers qui font foi d'une révision gelée ne sont ni dans la sauvegarde ni dans ce dossier : ils sont écrits à son gel, avec leur empreinte SHA-256, dans 06_Revisions du dossier du projet (Produit › Révisions)."),
      p ? el("p", { class: "small" }, `Ce projet : ${p.parts.length} pièce(s), ${p.assemblies.length} assemblage(s), ${(p.boards || []).length} carte(s), ${(p.software || []).length} logiciel(s), ${((p.reqs && p.reqs.rows) || []).length} exigence(s).`) : null,
      last ? lastCard() : null));
    const list = el("div");
    right.append(el("div", { class: "side-head" }, el("h2", null, "Sauvegardes")), el("div", { class: "side-scroll" },
      el("div", { class: "side-section", "data-fold-note": "Google Drive" }, el("h3", null, "Dans Google Drive"), list),
      el("div", { class: "side-section", "data-fold-note": "fichier" }, el("h3", null, "Sur cet ordinateur"), btn("Rouvrir depuis un fichier…", fromFile, { small: true, icon: "upload", tip: "Le fichier .project.dwiz d'une sauvegarde, ou le .zip d'un dossier complet" }))));
    driveList(list);
    setGuide(p ? [] : [{ level: "tip", text: "Aucun projet ouvert : rouvrez-en un depuis une sauvegarde, à droite." }]);
  }
  function lastCard() {
    const read = last.check.same ? "Relue : le projet est le même." : `Relue : ${last.check.why}.`, link = last.link ? el("a", { href: last.link, target: "_blank", rel: "noopener" }, " Voir dans Drive") : null;
    if (last.kind === "file") return el("div", { class: "card", "data-backup-last": "" }, el("h3", null, `Dernière sauvegarde : ${last.name}`), el("p", { class: "small" }, `${kb(last.bytes)} — ${last.where}. `, read, link));
    return el("div", { class: "card", "data-backup-last": "" }, el("h3", null, `Dernier dossier complet : ${last.name}`), el("p", { class: "small" }, `${last.entries.length} fichiers — ${last.where}. `, read, link),
      el("table", { class: "table" }, el("tbody", null, folderSummary(last.entries).map((s) => el("tr", null, el("td", null, s.folder), el("td", null, `${s.files}`), el("td", null, kb(s.bytes)))))),
      last.errors.length ? el("p", { class: "small" }, `Non faits : ${last.errors.map((e) => `${e.of} (${e.label || e.key || ""} : ${e.message})`).join(" ; ")}`) : null);
  }
  draw();
}

registerModule({ key: "backup", label: "Sauvegarde", icon: "save", tip: "Sauvegarde : le fichier du projet, daté, dans Google Drive › Backup ou sur cet ordinateur ; le dossier complet à la demande ; mettre de côté, rouvrir", render });
