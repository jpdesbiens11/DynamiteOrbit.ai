/* DynamiteOrbit.ai — the FILES OF A FROZEN REVISION, written at its freeze (JP, 29 novembre 2026 : « oui, fais le changement » — la sauvegarde
   ne garde que le .project.dwiz, les exports sont à part, et ceux d'une révision gelée sont écrits à son gel).
   Configuration management : what was frozen — and is then sent to a shop, a supplier, a reviewer — is kept as it was written, never made again.
   A later version of the platform, run on the same .dwiz, may write a STEP, a drawing or a Gerber a little differently ; the files of the freeze are
   the ones that count. At the freeze the screen (modules/plm_files.js) makes the exchange files of the artefact — a part : STEP, STL, DXF, PDF,
   FeatureScript, routing sheet ; an assembly : STEP, bill of materials ; a board : Gerber, drilling, pick-and-place, BOM, netlists — and files
   them with the frozen .dwiz and a LISEZ-MOI that lists each file with its SHA-256, in 06_Revisions/<numéro>_<révision> <nom>/ of the project
   folder in Drive (beside the .dwiz « Ranger les révisions dans Drive » already puts there), or in one .zip on the computer.
   The files are made from the artefact of the project, so they can be made only while it is the frozen one (canPack) : right after the freeze,
   or later as long as nothing changed it.
   Pure : the folder, the entries (each one stamped once, so a Drive copy keeps the same fingerprint), the LISEZ-MOI, the fingerprints. */

import { toDwiz } from "./dwiz.js";
import { stampText } from "./brand.js";
import { releaseName } from "./plm.js";
import { signature, artefactOf } from "./review.js";
import { stateOf, REV_STATES } from "./plm_review.js";
import { backupStamp } from "./backup.js";
import { TREE, safeName } from "../google/drive_fs.js";

export const PACK_README = "LISEZ-MOI.txt";
const KIND = { part: "Pièce", assembly: "Assemblage", board: "Carte" };

/** The SHA-256 of a file, in hexadecimal (Web Crypto : the browser and Node have it). bytes : a string (UTF-8) or bytes. */
export async function sha256Hex(bytes) {
  const b = typeof bytes === "string" ? new TextEncoder().encode(bytes) : bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const d = await globalThis.crypto.subtle.digest("SHA-256", b);
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const sizeOf = (b) => (typeof b === "string" ? new TextEncoder().encode(b).length : b ? b.byteLength || b.length || 0 : 0);

/** The folder of a revision : « <numéro>_<révision> <nom> », the name releaseFiles gives (core/plm.js). */
export const packFolder = (rec) => releaseName(rec.pn, rec.rev, rec.name);

/** Can the files of a revision still be made as they were at its freeze ? Only while the artefact of the project is the frozen one. → { ok, why } */
export function canPack(project, rec) {
  if (!rec || !rec.key) return { ok: false, why: "révision inconnue" };
  const d = artefactOf(project, rec.key);
  if (!d) return { ok: false, why: "l'artéfact n'est plus dans le projet" };
  if (signature(d) !== rec.sig) return { ok: false, why: "l'artéfact a changé depuis le gel : ses fichiers ne se refont plus à l'identique — ceux rangés au gel font foi" };
  return { ok: true, why: "" };
}

/** The folder of a revision. files : [{ name, bytes|text, mime }] made at the freeze ; o : { errors: [{ label, message }] (what could not be made),
    version (of the platform), when (the files were written) }.
    → Promise<{ folder, entries: [{ path: ["06_Revisions", folder], name, mime, bytes }], rows: [{ name, bytes, sha256 }] }> —
    the frozen .dwiz first, then the exchange files, the LISEZ-MOI last ; a name met twice keeps its first file. */
export async function releasePack(rec, files = [], o = {}) {
  const folder = packFolder(rec), path = [TREE.revisions, folder], seen = new Set(), entries = [], rows = [];
  const list = [{ name: `${folder}.dwiz`, mime: "text/plain", bytes: toDwiz(rec.doc) }, ...files.map((f) => ({ name: safeName(f.name), mime: f.mime || "application/octet-stream", bytes: f.bytes !== undefined ? f.bytes : f.text }))];
  for (const f of list) {
    if (seen.has(f.name) || f.bytes === undefined || f.bytes === null) continue; seen.add(f.name);
    const bytes = stampText(f.name, f.bytes);      // stamped here, once : Drive's put stamps a stamped text as it is, the fingerprint holds
    entries.push({ path, name: f.name, mime: f.mime, bytes }); rows.push({ name: f.name, bytes: sizeOf(bytes), sha256: await sha256Hex(bytes) });
  }
  entries.push({ path, name: PACK_README, mime: "text/plain", bytes: stampText(PACK_README, packReadme(rec, rows, o)) });
  return { folder, entries, rows };
}

/** The LISEZ-MOI of a revision's folder : what it is, whose, when, that these files count and are not made again, each file and its SHA-256. */
export function packReadme(rec, rows, o = {}) {
  const kind = String(rec.key || "").split(":")[0], id = String(rec.key || "").slice(kind.length + 1), S = REV_STATES[stateOf(rec)] || {}, when = o.when || new Date();
  const width = Math.max(4, ...rows.map((r) => String(r.bytes).length));
  return [`RÉVISION GELÉE — ${rec.pn} rév. ${rec.rev}${rec.name ? ` « ${rec.name} »` : ""}`,
    `${KIND[kind] || "Artéfact"} ${id} du projet. Gelée le ${backupStamp(new Date(rec.at))}${rec.by ? ` par ${rec.by}` : ""}${rec.from ? ` — dérive de ${rec.from.pn} rév. ${rec.from.rev}` : ""}.`,
    `État : ${S.label || "Gelée"}${S.en ? ` (${S.en})` : ""}. Fichiers écrits le ${backupStamp(when)}${o.version ? ` par DynamiteOrbit.ai v${o.version}` : ""}.`, "",
    "Ces fichiers sont ceux de la révision, écrits à son gel. Ils font foi : on ne les refait pas. Une autre version de DynamiteOrbit.ai,",
    "relancée sur le même .dwiz, pourrait écrire un STEP, un dessin ou un Gerber un peu différent.",
    `${packFolder(rec)}.dwiz est la révision figée ; elle se relit dans DynamiteOrbit.ai (Produit › Révisions).`, "",
    "Fichiers — empreinte SHA-256, taille en octets, nom",
    ...rows.map((r) => `  ${r.sha256}  ${String(r.bytes).padStart(width)}  ${r.name}`),
    ...((o.errors || []).length ? ["", "Non faits au gel", ...o.errors.map((e) => `  ${e.label || e.key || "Fichier"} : ${e.message}`)] : []), "",
    "Vérifier un fichier : sha256sum <fichier> (Linux) · shasum -a 256 <fichier> (macOS) · certutil -hashfile <fichier> SHA256 (Windows).", ""].join("\n");
}
