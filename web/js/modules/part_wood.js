/* DynamiteOrbit.ai — the wood of a part, in the data sheet of the part studio (JP, 9 décembre 2026 : « le bois d'abord ») : the grain it
   carries, how much it moves with the seasons, the holes of a wood screw. What is read here comes from cad/wood.js (the Wood Handbook, read)
   and is said with its table ; the DFx (WD-) and the guide judge the part. Usage : the grain of a part in the modelers is a direction set on
   the material or on the body ; here, an axis of the part, chosen in a menu. */

import { el, field, fmt, fmtLen, btn } from "../core/dom.js";
import { interfaceDialog, nextIfaceId } from "../core/part_edit.js";
import { INTERFACE_TYPES } from "../cad/interfaces.js";
import { store } from "../core/store.js";
import { GRAIN_AXES, grainOf, acrossGrain, seasonalMove, species, panel, screwHoles, INDOOR_MC } from "../cad/wood.js";

const AX = { x: "X", y: "Y", z: "Z" };
/** The joints of the wood, as a woodworking book lists them, each with its pictogram (cad/interfaces_wood.js). */
const JOINTS = [["wood_screw", "drill", "Vis à bois"], ["nail", "bolt", "Clous"], ["dowel", "bar", "Tourillons"], ["finger_joint", "brick", "Doigts"], ["dado", "mill", "Rainure"]];
/** The joints of a part and the buttons that add one (the dialog of an interface, the type chosen). */
function jointsBlock(s, id, b) {
  const mine = (s.interfaces || []).filter((i) => JOINTS.some(([k]) => k === i.type)), at = b && b.bbox ? [(b.bbox[0] + b.bbox[3]) / 2, (b.bbox[1] + b.bbox[4]) / 2].map((x) => Math.round(x * 10) / 10) : [0, 0];
  const add = (type) => interfaceDialog({ id: nextIfaceId(s), type, side: "A", face: "+Z", at, params: JSON.parse(JSON.stringify(INTERFACE_TYPES[type].params)) },
    (ni) => store.updatePart(id, (x) => { x.interfaces = x.interfaces || []; x.interfaces.push(ni); }, `${s.id} : ${INTERFACE_TYPES[type].label} ${ni.id} ajouté`), true);
  return el("div", { "data-wood-joints": "1" }, el("p", { class: "field-label" }, "Assemblages du bois"),
    el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } }, JOINTS.map(([k, ic, l]) => btn(l, () => add(k), { small: true, icon: ic, tip: `${INTERFACE_TYPES[k].label} — ${INTERFACE_TYPES[k].doc}` }))),
    mine.length ? el("ul", { class: "small" }, mine.map((i) => el("li", null, `${i.id} · ${INTERFACE_TYPES[i.type].label} · côté ${i.side === "B" ? "B" : "A"}, face ${i.face || "+Z"}`))) : el("p", { class: "muted small" }, "Aucun assemblage du bois sur cette pièce : un bouton en pose un, comme toute interface — l'autre pièce reçoit le côté B."));
}
/** The wood section of a part : null when its material is not a wood. s : the part, id, b : its build (bbox). */
export function woodSection(s, id, mat, b) {
  if (!mat || mat.cls !== "wood") return null;
  const sp = species(mat.id), P = panel(mat.id), g = grainOf(s), dims = b && b.bbox ? [b.bbox[3] - b.bbox[0], b.bbox[4] - b.bbox[1], b.bbox[5] - b.bbox[2]] : null;
  const pick = el("select", { "data-wood-grain": "1", onChange: (e) => store.updatePart(id, (x) => { if (e.target.value) x.grain = e.target.value; else delete x.grain; }, `${s.id} : fil du bois`) },
    el("option", { value: "" }, P && !P.face ? "— sans fil (MDF) —" : "— à entrer —"), GRAIN_AXES.map((a) => el("option", { value: a, selected: a === g }, `Le long de ${AX[a]}${dims ? ` (${fmtLen(dims[GRAIN_AXES.indexOf(a)], 0)})` : ""}`)));
  const rows = [];
  const a = dims && g ? acrossGrain(dims, g) : null, mv = a && sp ? seasonalMove(sp.id, a.width) : null;
  if (mv) rows.push(["Mouvement en travers du fil", `${fmtLen(Math.abs(mv.mm), 2)} sur ${fmtLen(a.width, 0)}, de ${INDOOR_MC.range[0]} à ${INDOOR_MC.range[1]} % d'humidité`]);
  if (sp) rows.push(["Retrait vert → anhydre", `${fmt(sp.S.T, 1)} % tangentiel · ${fmt(sp.S.R, 1)} % radial (Table 4–3)`], ["Le long du fil, à 12 %", `E ${fmt(sp.E, 1)} GPa · MOR ${fmt(sp.MOR, 0)} MPa (${sp.at.mech})`]);
  const kind = sp ? sp.kind : "panel", screws = [3, 3.5, 4, 5].map((d) => screwHoles(d, kind));
  return el("div", { class: "side-section", "data-wood": mat.id, "data-fold-note": "fil, mouvement, vis" }, el("h3", null, "Bois"),
    field("Fil (grain)", pick, P && !P.face ? "Un MDF n'a pas de fil : il bouge peu et partout pareil." : "L'axe des fibres dans le repère de la pièce. Le bois est fort et stable le long du fil, faible et mobile en travers."),
    rows.length ? el("table", { class: "data" }, el("tbody", null, rows.map(([k, v]) => el("tr", null, el("td", null, k), el("td", null, v))))) : null,
    jointsBlock(s, id, b),
    el("table", { class: "data", "data-wood-screws": "1" }, el("thead", null, el("tr", null, el("th", null, "Vis Ø"), el("th", null, "Avant-trou"), el("th", null, "Passage"), el("th", null, "Pénétration"))),
      el("tbody", null, screws.map((h) => el("tr", null, el("td", { style: { whiteSpace: "nowrap" } }, fmtLen(h.d, 1)), el("td", null, fmtLen(h.pilot, 1)), el("td", null, fmtLen(h.clearance, 1)), el("td", null, `≥ ${fmtLen(h.penetration, 0)}`))))),
    el("p", { class: "muted small" }, `${sp ? `${sp.kind === "hardwood" ? "Feuillu" : "Résineux"} : avant-trou ≈ ${sp.kind === "hardwood" ? 90 : 70} % du fond de filet` : "Panneau : avant-trou ≈ 85 % du fond de filet (d'usage)"} — Wood Handbook, chap. 8, p. 8–11 (lu). Fond de filet pris à 0,65 × d (d'usage) ; la notice de la vis fait foi.`));
}
