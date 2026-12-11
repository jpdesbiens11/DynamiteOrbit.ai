/* DynamiteOrbit.ai — removing a project from the active ones, and saying what happened (JP, 29 novembre 2026 : « je n'arrive pas à effacer
   ce projet de Orbit pourquoi? » — the bin of the card did nothing, without a word : Google refused, and the refusal was lost).
   Used by Accueil (the bin of a project card) and by Sauvegarde (« Mettre le projet de côté »).
   In Google Drive, Orbit holds the permission drive.file : it has no right on a file another application put in the project folder —
   an iteration of Claude dropped by the Drive connector (a project that lives in someone's Drive), a teammate's file — and
   Google then refuses to bin the folder. The project still leaves Orbit ; its folder stays whole in Drive, renamed, and this dialog
   says where, with the link (google/drive_fs.js trashProject). Any other refusal is said, and the project stays. */

import { el, icon, btn, toast, modal } from "../core/dom.js";
import { store } from "../core/store.js";

/** The dialog after a project left Orbit while Drive kept its folder. r : { name, link } from store.remove. */
export function leftInDrive(title, r) {
  const m = modal("Retiré d'Orbit, gardé dans Drive", [
    el("p", null, `« ${title} » ne fait plus partie de vos projets. Google n'a pas laissé Orbit mettre son dossier à la corbeille : il contient des fichiers qu'une autre application y a déposés — une itération de Claude, le fichier d'un coéquipier —, et Orbit n'a aucun droit sur eux (permission drive.file).`),
    el("p", null, `Le dossier reste entier dans votre Google Drive, renommé « ${r.name} ». Pour l'effacer : ouvrez-le dans Drive et mettez-le à la corbeille (récupérable 30 jours).`),
    el("div", { class: "form-actions" },
      r.link ? el("a", { class: "btn btn-primary", href: r.link, target: "_blank", rel: "noopener noreferrer", "data-left-drive": "" }, icon("external"), "Ouvrir le dossier dans Drive") : null,
      btn("Fermer", () => m.close()))]);
  return m;
}

/** Removes the project `id` (named `title` on the screen). Says what happened ; returns false when nothing was removed. */
export async function removeProject(id, title) {
  let r;
  try { r = await store.remove(id); } catch (e) {
    toast(`« ${title} » n'a pas été retiré : ${(e && e.message) || e}. Il est toujours dans vos projets ; réessayez dans un moment, ou mettez son dossier à la corbeille dans Google Drive.`, "error", 10000);
    return false;
  }
  if (r && r.left) leftInDrive(title, r);
  return true;
}
