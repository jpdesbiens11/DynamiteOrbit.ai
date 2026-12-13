/* DynamiteOrbit.ai — Bibliothèque › « Bois du magasin » : the lumber a maker buys, by its nominal name and its actual size (Wood Handbook,
   Table 6–6, read), the lengths sold, the sheets of plywood and MDF and their thicknesses, the dowel rods, the glue — so that a design starts from
   what the store holds. Usage values say so ; no store, no brand, no price. Pure data from cad/wood_stock.js and cad/wood.js. */
import { el, badge, icon, fmtLen } from "../core/dom.js";
import { lumber, lengthsSold, LUMBER_SOLD, SHEET_SIZES, DOWEL_RODS, GLUE_BOTTLES, HARDWOOD_S2S, STOCK_SOURCES } from "../cad/wood_stock.js";
import { WOOD_PANELS } from "../cad/wood.js";

const nom = (n) => n.replace("x", " × ");
const FRAC = { 0.25: "¼", 0.3125: "5/16", 0.375: "⅜", 0.5: "½", 0.625: "⅝", 0.75: "¾", 1: "1" };
const ft = (mm) => `${Math.round(mm / 304.8)} pi`;
const how = (k) => el("span", { "data-tip": STOCK_SOURCES[k].ref }, STOCK_SOURCES[k].how === "usual" ? badge("d'usage", "info") : badge("lu", "ok"));

/** The section of the Library. */
export function woodStoreSection() {
  const rows = LUMBER_SOLD.map((n) => { const l = lumber(n); return el("tr", { "data-lumber": n }, el("td", null, el("b", null, nom(n))), el("td", null, `${l.t} × ${l.w} mm`), el("td", null, l.kind === "board" ? "Planche" : "Bois de charpente"), el("td", null, lengthsSold(n).map(ft).join(", "))); });
  return el("section", { class: "card", "data-wood-store": "" }, el("h2", null, icon("saw"), " Bois du magasin ", el("small", { class: "muted" }, "bois d'œuvre, panneaux, goujons, colle — ce qu'une quincaillerie vend")),
    el("p", { class: "muted small" }, "Un 2 × 4 ne fait pas 2 po sur 4 : c'est son nom d'avant le séchage et le rabotage. La pièce vendue fait 38 × 89 mm. Dessinez avec la dimension réelle, la liste d'achat partira du nom."),
    el("h3", null, "Bois d'œuvre de résineux ", how("lumber"), " ", how("canada")),
    el("table", { class: "data" }, el("thead", null, el("tr", null, el("th", null, "Nom vendu"), el("th", null, "Dimension réelle (sèche)"), el("th", null, "Genre"), el("th", null, "Longueurs vendues"))), el("tbody", null, rows)),
    el("h3", null, "Panneaux ", how("usage")),
    el("table", { class: "data" }, el("thead", null, el("tr", null, el("th", null, "Panneau"), el("th", null, "Épaisseurs vendues"), el("th", null, "Découpe laser"))),
      el("tbody", null, WOOD_PANELS.map((p) => el("tr", { "data-panel": p.id }, el("td", null, el("b", null, p.name), el("small", { class: "muted", style: { display: "block" } }, p.fr)), el("td", null, p.thick.map((t) => fmtLen(t)).join(", ")), el("td", null, p.laser ? "oui (jusqu'à 6 mm)" : "non"))))),
    el("p", { class: "small" }, "Formats : ", SHEET_SIZES.map((s) => `${s.fr} (${s.L} × ${s.W} mm)`).join(" · "), "."),
    el("h3", null, "Bois franc raboté ", how("hardwood")),
    el("p", { class: "small" }, "Vendu par quarts de pouce, brut puis raboté deux faces : ", Object.entries(HARDWOOD_S2S).filter(([k]) => /\/4$/.test(k)).map(([k, [r, s]]) => `${k} : ${r} → ${s} mm`).join(" · "), "."),
    el("h3", null, "Goujons et colle ", how("usage")),
    el("p", { class: "small" }, `Goujons de ${fmtLen(DOWEL_RODS.L)} de long : Ø ${DOWEL_RODS.d.map((d) => `${FRAC[d.in] || d.in} po (${String(d.mm).replace(".", ",")} mm)`).join(", ")}. Colle à bois (PVA) en bouteilles de ${GLUE_BOTTLES.join(", ")} mL.`),
    el("p", null, el("a", { class: "btn btn-primary", href: "#/buy", "data-wood-buy-link": "" }, icon("saw"), "Liste d'achat de votre projet"), " — chaque pièce coupée dans ce qui est vendu, la chute dite, la quincaillerie comptée."),
    el("p", { class: "muted small" }, "Aucun magasin ni aucune marque ; aucun prix — un prix se tape soi-même dans la liste d'achat. La quincaillerie (clous, vis, inserts, pentures, équerres, taquets, tourillons) est plus bas, dans « Mécanique du commerce › Wood hardware »."));
}
