/* DynamiteOrbit.ai — Révisions : the files of a revision, written at its freeze (JP, 29 novembre 2026 : « oui, fais le changement » — la
   sauvegarde ne garde que le .project.dwiz ; les fichiers d'échange d'une révision gelée sont écrits à son gel, et ce sont eux qui font foi).
   Right after « Geler la révision », the exchange files of the artefact are made from the project — still the frozen artefact — and filed
   with the frozen .dwiz and a LISEZ-MOI of their SHA-256 (core/release_pack.js) : in Google Drive › <projet> › 06_Revisions › <numéro>_<révision>
   <nom> when an account is connected, else in one .zip downloaded. « Ranger ses fichiers », on a revision, does it again — only as long as the
   artefact has not changed since its freeze (canPack). Cancelling leaves the revision frozen and says so. */

import { store } from "../core/store.js";
import { toast, download } from "../core/dom.js";
import { APP_VERSION } from "../core/app.js";
import { pageVeil, underVeil } from "../core/busy.js";
import { session } from "../core/access.js";
import { partArtifacts, assemblyArtifacts } from "../core/artifacts.js";
import { fabPackage } from "../pcba/fabfiles.js";
import { LIBRARY } from "../pcba/library.js";
import { zip } from "../core/zip.js";
import { releasePack, canPack } from "../core/release_pack.js";

/** The exchange files of the artefact of a revision, made from the project as it stands (the frozen artefact : canPack). → { files, errors }
    The .part.dwiz and .assembly.dwiz of today are left out : the frozen .dwiz of the revision is the one that goes. */
async function makeFiles(rec, say) {
  const kind = rec.key.split(":")[0], id = rec.key.slice(kind.length + 1), who = `${rec.pn} rév. ${rec.rev}`;
  if (kind === "part") { const r = await partArtifacts(id, null, (label, i, n) => say(`${who} : ${label}`, i, n)); return { files: r.files.filter((f) => f.key !== "dwiz"), errors: r.errors }; }
  if (kind === "assembly") { say(`${who} : STEP et nomenclature…`); const r = await assemblyArtifacts(id); return { files: r.files.filter((f) => f.key !== "dwiz"), errors: r.errors }; }
  if (kind === "board") {
    const b = (store.project.boards || []).find((x) => x.id === id); say(`${who} : dossier de fabrication…`);
    try { return { files: b ? fabPackage(b, LIBRARY, { date: new Date(rec.at) }).files : [], errors: b ? [] : [{ label: "Carte", message: "introuvable" }] }; } catch (e) { return { files: [], errors: [{ label: "Dossier de fabrication", message: e.message }] }; }
  }
  return { files: [], errors: [] };
}

/** Make and file the files of a revision. o.atFreeze : called in the step that froze it — the artefact of the project is the frozen one by
    construction. → { where, count, errors } once filed, null when it could not be done or was cancelled. */
export async function fileRevision(rec, o = {}) {
  const p = store.project, can = o.atFreeze ? { ok: true } : canPack(p, rec), who = `${rec.pn} rév. ${rec.rev}`;
  if (!can.ok) { toast(`Fichiers de ${who} : ${can.why}.`, "warn", 9000); return null; }
  const veil = pageVeil();
  const r = await underVeil(veil, `Fichiers de ${who}…`, async (say) => {
    const { files, errors } = await makeFiles(rec, say), pack = await releasePack(rec, files, { errors, version: APP_VERSION });
    let where;
    if (session.account) {
      say("Google Drive : 06_Revisions…"); await session.fs.publish(p, pack.entries, (i, n, e) => say(`Google Drive : ${e.name}`, i, n));
      where = `Google Drive › ${p.name} › 06_Revisions › ${pack.folder}`;
    } else {
      say("Archive .zip…"); const bytes = zip(pack.entries.map((e) => ({ name: `${pack.folder}/${e.name}`, bytes: e.bytes })));
      download(`${pack.folder}.zip`, new Blob([bytes], { type: "application/zip" }), "application/zip"); where = `cet ordinateur (« ${pack.folder}.zip »)`;
    }
    return { where, count: pack.rows.length, errors };
  }, { cancelled: `Fichiers de ${who} non rangés : la révision reste gelée. « Ranger ses fichiers », sur sa ligne, les refait tant qu'elle n'a pas changé.` }).catch((e) => { veil.set(""); toast(`Fichiers de ${who} : ${e.message || e}`, "error", 9000); return null; });
  if (r) toast(`${who} : ${r.count} fichier(s) de la révision rangés, avec leur empreinte SHA-256 — ${r.where}${r.errors.length ? ` ; non faits : ${r.errors.map((e) => e.label || e.key).join(", ")}` : ""}.`, r.errors.length ? "warn" : "success", 9000);
  return r || null;
}
