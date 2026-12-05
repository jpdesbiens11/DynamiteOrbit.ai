/* DynamiteOrbit.ai — Simulation : how fine the mesh is, in the group « Modèle » of the left panel (demande de JP, 28 novembre 2026).
   The usage it follows : the mesh controls of the mechanical FEA tools — a density slider from coarse to fine, and a global element
   size typed in mm that wins over it. The slider goes by ratios (500 → 100 000 cubes) ; a size typed builds the same mesh in another
   code (the decks written from this case take it). Under them, what the mesh is and what it costs (analysis/fea/mesh_plan.js).
   The slider is never locked (JP, 29 novembre 2026 : « la finesse du maillage est bloquée ici et je ne sais pourquoi ») : with a size typed,
   it says the size wins, and moving it gives the hand back to it — the size typed is dropped, as the density slider of those tools does. */

import { el, btn, field } from "../core/dom.js";
import { MESH, SLIDER, cellsAt, posOf, nice, typedH, meshWords } from "../analysis/fea/mesh_plan.js";

const int = (n) => Math.round(n).toLocaleString("fr-CA");
/** The mesh fields. o : { st (cells, h), model (the mesh as it is solved, or null), kind, heated, zones (fine cubes), apply() (the setting changed : mesh again) } */
export function meshFields(o) {
  const { st } = o, typed = typedH(st), hTyped = String(st.h).replace(".", ",");
  const slider = el("input", { type: "range", ...SLIDER, value: posOf(st.cells), "aria-label": "Finesse du maillage", "data-field": "mesh", "data-typed": typed ? "" : null,
    onInput: (e) => { out.textContent = `Environ ${int(nice(cellsAt(+e.target.value)))} cubes${typed ? ` — relâché, il remplace la taille tapée (${hTyped} mm)` : ""}`; }, onChange: (e) => { st.cells = cellsAt(+e.target.value); st.h = 0; o.apply(); } });
  const out = el("span", null, typed ? `La taille tapée (h = ${hTyped} mm) l'emporte : le curseur ne compte pas tant qu'elle est là. Glissez-le pour revenir à un maillage automatique, ou « Auto ».` : `Environ ${int(nice(st.cells))} cubes — de ${int(MESH.min)} (grossier, une seconde) à ${int(MESH.max)} (fin : une minute, plus pour une pièce mince).`);
  const size = el("input", { type: "number", min: 0, step: "any", value: typed ? st.h : "", placeholder: o.model ? `auto · ${String(Math.round(o.model.grid.h * 100) / 100).replace(".", ",")}` : "auto", "aria-label": "Taille des cubes h (mm)", "data-field": "mesh-h", style: { flex: "1 1 auto", minWidth: 0 },
    onChange: (e) => { const v = parseFloat(e.target.value); st.h = Number.isFinite(v) && v > 0 ? v : 0; o.apply(); } });
  const auto = typed ? btn("Auto", () => { st.h = 0; o.apply(); }, { small: true, tip: "Revenir au curseur : la taille des cubes suit le nombre de cubes visé" }) : null;
  return [
    field("Finesse du maillage", slider, out),
    field("Taille des cubes h (mm)", el("div", { class: "bc-row" }, size, auto), typed ? "Tapée : le même maillage se refait dans un autre code (Ansys, CalculiX, Nastran)." : "Vide : elle suit le curseur. Tapez-la pour fixer le maillage — par exemple pour comparer avec un autre code au même maillage."),
    o.model ? el("p", { class: "small", "data-mesh-words": "" }, meshWords(o.model, o.kind, { heated: o.heated, zones: o.zones })) : null,
    el("p", { class: "muted small" }, "Les détails plus petits qu'un cube sont ignorés ; une zone de raffinement les regarde de plus près. Le temps est un ordre de grandeur mesuré sur ce solveur : la machine et la forme le changent."),
  ].filter(Boolean);
}
