/* DynamiteOrbit.ai — the exchange package on the screen of the Écosystème (JP, 5 décembre 2026 : « l'exportation et l'importation de tous les
   artéfacts de conception à la source »). What the package holds, grouped by kind — a colour and a pictogram per kind, each file opened to be
   read —, what it leaves out and why, and the two ways it leaves : a .zip, or a dated folder in Google Drive › Backup. Before it leaves, the uids
   the project lacks are written in it (one step : « Identifiants stables posés ») so that a rename afterwards keeps the link. Every rule of the
   package is in core/exchange.js ; the reading back is modules/eco_import.js. */

import { el, btn, toast, download, modal, badge, icon } from "../core/dom.js";
import { store } from "../core/store.js";
import { APP_VERSION } from "../core/app.js";
import { pageVeil, underVeil } from "../core/busy.js";
import { session } from "../core/access.js";
import { zip } from "../core/zip.js";
import { stampText } from "../core/brand.js";
import { loadSkills } from "../skills/catalog.js";
import { exchangeFiles, exchangeWords, exchangeSkillIds, MANIFEST } from "../core/exchange.js";
import { EXCHANGE_KINDS, EXCHANGE_CLASSES } from "../core/exchange_kinds.js";
import { missingUids, ensureUids } from "../core/uid.js";
import { addPoint, contextOf } from "../core/history.js";

const kb = (n) => (n < 1024 ? `${n} o` : n < 1048576 ? `${Math.round(n / 1024)} ko` : `${(n / 1048576).toFixed(1).replace(".", ",")} Mo`);
const stamp = (when = new Date()) => { const t = (n) => String(n).padStart(2, "0"); return `${when.getFullYear()}-${t(when.getMonth() + 1)}-${t(when.getDate())} ${t(when.getHours())}h${t(when.getMinutes())}`; };
const fileName = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60) || "projet";
const textOf = (f) => (typeof f.text === "string" ? f.text : "");

/** The package of the open project, with the request of the screen. o : { ask, keep, done, questions, screen, target, rulebook, language, skills } */
export function buildPackage(o = {}) { return exchangeFiles(store.project, { ...o, version: APP_VERSION }); }
/** The skills of the project's trades, loaded. → Promise<[skill]> */
export const packageSkills = (project) => loadSkills(exchangeSkillIds(project)).catch(() => []);

/** The section « Ce que contient le paquet » : grouped by kind, then what stays out. pkg : the result of buildPackage. */
export function packageSection(pkg) {
  const M = pkg.manifest, byFile = new Map(pkg.files.map((f) => [f.name, f])), open = (name) => { const f = byFile.get(name); if (f) modal(name, el("pre", { class: "eco-pre" }, textOf(f)), { wide: true }); };
  const groups = new Map(); for (const l of M.artefacts) { if (!groups.has(l.kind)) groups.set(l.kind, []); groups.get(l.kind).push(l); }
  const head = ["manifest.json", "README.md", "consigne.md", "EXCLUDED.md"], ctx = pkg.files.filter((f) => /^(contexte|skills-metier)\//.test(f.name));
  return el("div", { class: "side-section", "data-exchange-pack": "", "data-fold-note": exchangeWords(M) }, el("h3", null, "Ce que contient le paquet"),
    el("p", { class: "muted small" }, `Format ${M.format} — ${exchangeWords(M)}. Un fichier .dwiz lisible par artéfact ; ce qui se refait n'y est pas.`),
    el("ul", { class: "eco-files" }, head.map((n) => el("li", null, el("button", { type: "button", class: "linklike", "data-eco-file": n, onClick: () => open(n) }, n), el("span", { class: "muted small" }, ` ${kb(textOf(byFile.get(n) || {}).length)}`)))),
    ...[...groups].map(([kind, lines]) => { const K = EXCHANGE_KINDS[kind], ro = lines[0].class === "record";
      return el("details", { class: "exchange-kind", style: { "--k": K.color }, "data-exchange-kind": kind },
        el("summary", null, icon(K.icon), el("b", null, ` ${K.fr}`), ` · ${lines.length}`, ro ? badge(EXCHANGE_CLASSES.record.fr, "warn") : null),
        el("ul", { class: "eco-files" }, lines.map((l) => el("li", null, el("button", { type: "button", class: "linklike", "data-eco-file": l.file, onClick: () => open(l.file) }, l.file.split("/").pop()),
          l.attached ? el("span", { class: "muted small" }, ` + ${l.attached.map((a) => a.path.split("/").pop()).join(", ")}`) : null, l.locked ? el("span", { class: "muted small", "data-tip": "Fait par une personne ou dans un autre outil : verrouillé" }, " · verrouillé") : null)))); }),
    ctx.length ? el("details", { class: "exchange-kind", style: { "--k": "#64748b" } }, el("summary", null, icon("info"), el("b", null, " Contexte et skills"), ` · ${ctx.length}`),
      el("ul", { class: "eco-files" }, ctx.map((f) => el("li", null, el("button", { type: "button", class: "linklike", "data-eco-file": f.name, onClick: () => open(f.name) }, f.name))))) : null,
    el("details", { class: "exchange-kind", style: { "--k": EXCHANGE_CLASSES.derived.color }, "data-exchange-out": "" }, el("summary", null, icon("refresh"), el("b", null, " Laissé dehors"), ` · ${M.left_out.length + M.regenerated.length}`),
      el("ul", { class: "small" }, [...M.left_out.map((x) => el("li", null, el("b", null, x.what), ` — ${x.how}`)), ...M.regenerated.map((r) => el("li", null, el("b", null, r.what), ` — ${r.how}`))])));
}

/** Write the missing uids in the project, as one step, before the package leaves ; then a restore point « Paquet d'échange » (when the product
    changed since « vous êtes ici ») : the base its return is merged against, element by element (core/exchange_merge.js). → how many uids */
function fixUids() {
  const n = missingUids(store.project); if (n) store.commit(`Identifiants stables posés (${n})`, (p) => { ensureUids(p); });
  store.writeHistory("Point automatique : paquet d'échange", (x) => addPoint(x, { kind: "export", label: "Paquet d'échange", context: contextOf(x) }));
  return n;
}
/** The package as a .zip, downloaded. o : as buildPackage */
export async function packZip(o = {}) {
  const p = store.project; if (!p) return;
  const n = fixUids(), skills = await packageSkills(p), pkg = buildPackage({ ...o, skills });
  const files = pkg.files.map((f) => ({ name: f.name, bytes: stampText(f.name, f.text) }));
  download(`${fileName(p.name || p.id)}_echange_${stamp().replace(/[ h]/g, "-")}.zip`, new Blob([zip(files)], { type: "application/zip" }), "application/zip");
  toast(`Paquet d'échange téléchargé : ${exchangeWords(pkg.manifest)}.${n ? ` ${n} identifiants stables posés dans le projet.` : ""} Rapportez-le par « Rapporter un paquet ».`, "success", 9000);
}
/** The package as a dated folder in Google Drive › Backup (signed in only). */
export async function packDrive(o = {}) {
  const p = store.project; if (!p || !session.fs) { toast("Google Drive : connectez-vous d'abord (menu du compte).", "warn"); return; }
  fixUids(); const skills = await packageSkills(p), pkg = buildPackage({ ...o, skills }), name = `${p.name || p.id} — paquet d'échange ${stamp()}`;
  const entries = pkg.files.map((f) => ({ path: f.name, mime: f.name.endsWith(".json") ? "application/json" : f.name.endsWith(".md") ? "text/markdown" : "text/plain", bytes: f.text }));
  try {
    const r = await underVeil(pageVeil(), "Google Drive : paquet d'échange…", () => session.fs.saveFolder(p, entries, name, () => {}));
    toast(`Paquet d'échange dans Google Drive › Backup › « ${name} » : ${exchangeWords(pkg.manifest)}.`, "success", 9000);
    if (r && r.folder && r.folder.webViewLink) window.open(r.folder.webViewLink, "_blank", "noopener");
  } catch (e) { toast(`Google Drive : ${e.message}`, "error", 9000); }
}
/** The buttons of the package, pinned at the head of the left pane. */
export function packageButtons(o) {
  return [btn("Paquet d'échange (.zip)", () => packZip(o()), { primary: true, icon: "download", cls: "exchange-zip", tip: "Tout le produit à la source, un fichier .dwiz par artéfact, le manifeste aux empreintes, la consigne et ce qui est laissé dehors" }),
    session.fs ? btn("Dans Drive", () => packDrive(o()), { icon: "upload", tip: "Le même paquet, en dossier daté dans Google Drive › Backup" }) : null].filter(Boolean);
}
export { MANIFEST };
