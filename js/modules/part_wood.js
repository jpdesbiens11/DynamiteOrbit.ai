/* DynamiteOrbit.ai — the wood of a part, in the data sheet of the part studio (JP, 9 décembre 2026 : « le bois d'abord ») : the grain it
   carries, how much it moves with the seasons, the holes of a wood screw. What is read here comes from cad/wood.js (the Wood Handbook, read)
   and is said with its table ; the DFx (WD-) and the guide judge the part. Usage : the grain of a part in the modelers is a direction set on
   the material or on the body ; here, an axis of the part, chosen in a menu. */

import { el, field, fmt, fmtLen, btn, icon } from "../core/dom.js";
import { interfaceDialog, nextIfaceId } from "../core/part_edit.js";
import { INTERFACE_TYPES } from "../cad/interfaces.js";
import { store } from "../core/store.js";
import { WOOD_FINISHES, FINISH_KINDS, FINISH_FACES, finishLayers, finishValue, blankFinish, finishChecks } from "../cad/wood_finish.js";
import { GRAIN_AXES, grainOf, acrossGrain, seasonalMove, species, panel, screwHoles, INDOOR_MC } from "../cad/wood.js";

const AX = { x: "X", y: "Y", z: "Z" };
/** The joints of the wood, as a woodworking book lists them, each with its pictogram (cad/interfaces_wood.js). */
const JOINTS = [["wood_screw", "drill", "Vis à bois"], ["nail", "bolt", "Clous"], ["dowel", "bar", "Tourillons"], ["finger_joint", "brick", "Doigts"], ["dado", "mill", "Rainure"], ["mortise_tenon", "block", "Tenon et mortaise"]];
/** The joints of a part and the buttons that add one (the dialog of an interface, the type chosen). */
function jointsBlock(s, id, b) {
  const mine = (s.interfaces || []).filter((i) => JOINTS.some(([k]) => k === i.type)), at = b && b.bbox ? [(b.bbox[0] + b.bbox[3]) / 2, (b.bbox[1] + b.bbox[4]) / 2].map((x) => Math.round(x * 10) / 10) : [0, 0];
  const add = (type) => interfaceDialog({ id: nextIfaceId(s), type, side: "A", face: "+Z", at, params: JSON.parse(JSON.stringify(INTERFACE_TYPES[type].params)) },
    (ni) => store.updatePart(id, (x) => { x.interfaces = x.interfaces || []; x.interfaces.push(ni); }, `${s.id} : ${INTERFACE_TYPES[type].label} ${ni.id} ajouté`), true);
  return el("div", { "data-wood-joints": "1" }, el("p", { class: "field-label" }, "Assemblages du bois"),
    el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } }, JOINTS.map(([k, ic, l]) => btn(l, () => add(k), { small: true, icon: ic, tip: `${INTERFACE_TYPES[k].label} — ${INTERFACE_TYPES[k].doc}` }))),
    mine.length ? el("ul", { class: "small" }, mine.map((i) => el("li", null, `${i.id} · ${INTERFACE_TYPES[i.type].label} · côté ${i.side === "B" ? "B" : "A"}, face ${i.face || "+Z"}`))) : el("p", { class: "muted small" }, "Aucun assemblage du bois sur cette pièce : un bouton en pose un, comme toute interface — l'autre pièce reçoit le côté B."));
}
/** The finish of a wood part (cad/wood_finish.js) : its first layer chosen in tiles, each with its pictogram and colour ; then each layer — its
    kind, colour, coats and faces — and « + Une couche par-dessus » (a clear coat over a paint or a stain). */
function finishBlock(s, id) {
  const L = finishLayers(s), put = (layers, what) => store.updatePart(id, (x) => { const v = finishValue(layers); if (v) x.woodFinish = v; else delete x.woodFinish; }, `${s.id} : finition — ${what}`);
  const f = L[0], tile = (k) => { const K = WOOD_FINISHES[k], on = f && f.kind === k;
    return el("button", { type: "button", class: `btn btn-small${on ? " btn-primary" : ""}`, style: { borderLeft: `4px solid ${K.color}` }, "aria-pressed": on ? "true" : "false", "data-finish-kind": k, title: `${K.label} — ${K.say}`,
      onClick: () => put(on ? L.slice(1) : [{ ...blankFinish(k), ...(f && f.color && k !== "clear" && k !== "oil" ? { color: f.color } : {}) }, ...L.slice(1)], on ? "première couche retirée" : K.fr) }, icon(K.icon), K.fr); };
  const body = [el("p", { class: "field-label" }, "Finition (finish)"), el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } }, FINISH_KINDS.map(tile))];
  if (!f) body.push(el("p", { class: "muted small" }, s.finish ? `Finition en texte : « ${s.finish} » — une tuile en fait une finition que la liste d'achat compte.` : "Aucune finition : le bois reste brut. Une tuile la choisit ; elle va sur le dessin, dans la gamme, la liste d'achat et la notice."));
  L.forEach((g, i) => {
    const set = (k, v, what) => put(L.map((x, j) => (j === i ? { ...x, [k]: v } : x)), what), K = WOOD_FINISHES[g.kind];
    body.push(el("div", { class: "side-subsection", "data-finish-layer": String(i + 1), style: { borderLeft: `3px solid ${K.color}`, paddingLeft: ".5rem", marginTop: ".4rem" } },
      el("p", { class: "small" }, icon(K.icon), el("b", null, ` Couche ${i + 1} — ${K.fr}`), i ? btn("Retirer", () => put(L.filter((_, j) => j !== i), `couche ${i + 1} retirée`), { small: true, icon: "trash" }) : null),
      i ? el("label", { class: "field" }, el("span", { class: "field-label" }, "Genre"), el("select", { onChange: (e) => set("kind", e.target.value, "genre") }, FINISH_KINDS.map((k) => el("option", { value: k, selected: k === g.kind }, WOOD_FINISHES[k].fr)))) : null,
      el("div", { class: "form-row tight" },
        field("Couleur", el("input", { type: "text", value: g.color, placeholder: "noir, crème…", "data-finish-color": String(i + 1), onChange: (e) => set("color", e.target.value.trim(), "couleur") }), i ? null : "Un nom de couleur, jamais une marque."),
        field("Couches", el("input", { type: "number", min: 1, max: 6, step: 1, value: g.coats, "data-finish-coats": String(i + 1), onChange: (e) => set("coats", Math.max(1, Math.min(6, Math.round(Number(e.target.value) || 1))), "couches") }))),
      field("Faces", el("select", { "data-finish-faces": String(i + 1), onChange: (e) => set("faces", e.target.value, "faces") }, Object.entries(FINISH_FACES).map(([k, F]) => el("option", { value: k, selected: k === g.faces }, F.fr)))),
      el("p", { class: "muted small" }, `${K.say} Rendement d'usage : ${K.coverage} m²/L par couche — l'étiquette du contenant fait foi.`)));
  });
  if (f) body.push(btn("+ Une couche par-dessus", () => put([...L, { ...blankFinish("clear"), faces: L[L.length - 1].faces }], "couche de vernis ajoutée"), { small: true, icon: "layers", tip: "Un vernis sur une peinture ou une teinture : il est compté à part (litres, liste d'achat, DFE)" }));
  body.push(...finishChecks(s).map((g) => el("p", { class: `small ${g.level === "todo" ? "warn" : "muted"}` }, g.text)));
  return el("div", { "data-wood-finish": f ? L.map((x) => x.kind).join("+") : "" }, ...body);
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
  return el("div", { class: "side-section", "data-wood": mat.id, "data-fold-note": "fil, mouvement, vis, finition" }, el("h3", null, "Bois"),
    field("Fil (grain)", pick, P && !P.face ? "Un MDF n'a pas de fil : il bouge peu et partout pareil." : "L'axe des fibres dans le repère de la pièce. Le bois est fort et stable le long du fil, faible et mobile en travers."),
    rows.length ? el("table", { class: "data" }, el("tbody", null, rows.map(([k, v]) => el("tr", null, el("td", null, k), el("td", null, v))))) : null,
    jointsBlock(s, id, b),
    finishBlock(s, id),
    el("table", { class: "data", "data-wood-screws": "1" }, el("thead", null, el("tr", null, el("th", null, "Vis Ø"), el("th", null, "Avant-trou"), el("th", null, "Passage"), el("th", null, "Pénétration"))),
      el("tbody", null, screws.map((h) => el("tr", null, el("td", { style: { whiteSpace: "nowrap" } }, fmtLen(h.d, 1)), el("td", null, fmtLen(h.pilot, 1)), el("td", null, fmtLen(h.clearance, 1)), el("td", null, `≥ ${fmtLen(h.penetration, 0)}`))))),
    el("p", { class: "muted small" }, `${sp ? `${sp.kind === "hardwood" ? "Feuillu" : "Résineux"} : avant-trou ≈ ${sp.kind === "hardwood" ? 90 : 70} % du fond de filet` : "Panneau : avant-trou ≈ 85 % du fond de filet (d'usage)"} — Wood Handbook, chap. 8, p. 8–11 (lu). Fond de filet pris à 0,65 × d (d'usage) ; la notice de la vis fait foi.`));
}
