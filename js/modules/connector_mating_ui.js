/* DynamiteOrbit.ai — « Boîtier d'en face » : on the data sheet of a board connector of the Library, the housing that mates with it — the
   cable housing of a wire-to-board header, the socket strip of a pin strip (core/elec_mating.js) — made a part in one undoable step and,
   when the header is in an assembly, put there : it mates by itself with the header by their « Raccordement » interface. */

import { el, btn, toast, icon } from "../core/dom.js";
import { store } from "../core/store.js";
import { importPart } from "../core/importer.js";
import { CONNECTORS } from "../cad/elec_library.js";
import { canMate, matingPart } from "../core/elec_mating.js";
import { MATING_WORDS } from "../cad/connector_mating.js";
import { go } from "../core/app.js";

/** The housing of the other side already made for this header, if any. */
export const matingFor = (project, id) => (project.parts || []).find((p) => p.library && p.library.for === id && p.library.mating);
/** Makes the housing on the other side of the part `id`, and puts it in each assembly that holds the header (pending its automatic mate).
    → the new part's id, or null */
export function addMating(id) {
  const s = store.part(id), c = s && CONNECTORS.find((x) => x.id === s.library.ref); if (!c) return null;
  const r = importPart(matingPart(c, s, { id: store.nextPartId() }), { replace: false });
  if (r.errors && r.errors.length) { toast(r.errors.join(" "), "error", 7000); return null; }
  const asms = (store.project.assemblies || []).filter((a) => (a.instances || []).some((i) => i.part === id));
  for (const a of asms) store.updateAssembly(a.id, (x) => { let k = 1, iid; do { iid = `f${k++}`; } while (x.instances.some((i) => i.id === iid)); x.instances.push({ id: iid, part: r.id, placement: { t: [0, 0, 0], r: [0, 0, 0] } }); x.pendingAutoMate = true; }, `${r.id} posée sur ${id} dans ${a.id}`);
  toast(`${r.id} : boîtier d'en face de ${id}${asms.length ? `, posé dans ${asms.map((a) => a.id).join(", ")} — il se met sur l'embase par son interface « Raccordement »` : ""}.`, "success", 6000);
  return r.id;
}
/** The section of the data sheet : what the housing on the other side is, and the button that makes it — or the link to it. */
export function matingSection(s, id) {
  const kind = canMate(s); if (!kind) return null;
  const done = matingFor(store.project, id), W = MATING_WORDS[kind];
  return el("div", { class: "side-section", "data-mating": done ? done.id : "" }, el("h3", null, "Boîtier d'en face"),
    el("p", { class: "small" }, `${W.label} — ${W.say.toLowerCase()} : reconstruit d'après les cotes de la série, ses contacts autour des broches, ses verrous dans les fenêtres ou sous la rampe. Une forme d'usage, pas le boîtier du fabricant.`),
    done ? el("p", null, icon("check"), " ", el("a", { href: `#/parts/${encodeURIComponent(done.id)}` }, done.id), ` — ${done.name}`)
      : btn("Ajouter le boîtier d'en face", () => { const nid = addMating(id); if (nid) go(`#/parts/${encodeURIComponent(nid)}`); }, { small: true, icon: "plus", primary: true, tip: "Une pièce achetée de plus, qui se met d'elle-même sur cette embase dans les assemblages qui la tiennent (une étape annulable chacune)" }));
}
