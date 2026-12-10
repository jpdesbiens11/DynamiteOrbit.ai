/* DynamiteOrbit.ai — Assemblage : « Poser les vis » on the card of a bolted joint — the screw the joint asks for becomes a part of the project
   and one goes in each hole, held by its geometric mates ; « Retirer les vis » takes them away again. One undoable step each. The model is
   core/mech_place.js ; the parts, cad/mech_parts.js (a wood screw : cad/mech_parts_wood.js). */

import { btn, toast } from "../core/dom.js";
import { store } from "../core/store.js";
import { screwPlan, applyScrews, dropScrews } from "../core/mech_place.js";

/** The button of a joint : put its screws, or take them away. m : the joint as the document has it ; ctx() → buildAssembly's result ; id : the assembly. */
export function screwButton(id, m, ctx) {
  const c = ctx(); if (!c) return null;
  if (m.placed) return btn(`Retirer les ${/^clou/.test((m.placed.screws || [])[0] || "") ? "clous" : "vis"} (${(m.placed.screws || []).length})`, (e) => { e.stopPropagation(); store.updateAssembly(id, (x) => { dropScrews(x, m.id); }, `${m.id} : vis retirées`); },
    { small: true, icon: "bolt", cls: "screws-drop", tip: "Retirer les vis posées : leurs occurrences et leurs mates partent, le joint les compte de nouveau comme visserie de la nomenclature" });
  const plan = screwPlan(store.assembly(id), c.asm, c.sol, c.built, m.id, store.parts);
  if (plan.why && /motif de vis|ne demande pas/.test(plan.why)) return null;
  return btn(plan.nail ? "Poser les clous" : "Poser les vis", (e) => { e.stopPropagation(); if (plan.why) { toast(plan.why, "warn", 7000); return; }
    let r = null; store.commit(`${m.id} : ${plan.points.length} vis ${plan.id} posées`, (p) => { r = applyScrews(p, id, plan, m.id); }, { assembly: id });
    toast(plan.nail ? `${r.ids.length} × ${plan.id} posés, chacun tenu par sa tête sur la face (un Coincident ; sans trou, il peut y glisser) : des pièces achetées de la nomenclature et de la liste d'achat, comptées une fois. Ctrl + Z pour revenir.` : `${r.ids.length} × ${plan.id} posées, chacune tenue par deux mates (Concentric dans son trou, sa tête ${plan.csk ? "affleurante" : "sur sa face"}) : des pièces achetées de la nomenclature${plan.wood ? " et de la liste d'achat, comptées une fois" : ""}. Ctrl + Z pour revenir.`, "success", 7000); },
    { small: true, icon: "bolt", cls: "screws-put", tip: plan.why || (plan.nail ? `Poser ${plan.points.length} clous ${plan.id} (le plus court vendu qui fait 3 × l'épaisseur traversée, d'usage) : la tête sur la face, tenu par un Coincident — sans trou, il peut y glisser` : plan.wood ? `Poser ${plan.points.length} vis à bois ${plan.id} (longueur : l'épaisseur traversée plus 7 × d dans la pièce qui tient la pointe) : la vis de la Quincaillerie, une dans chaque avant-trou, sa tête fraisée affleurante`
      : `Poser ${plan.points.length} vis ${plan.id} (longueur tirée de l'empilage et de la prise de filet) : une pièce du commerce de la bibliothèque, une dans chaque trou`) });
}
