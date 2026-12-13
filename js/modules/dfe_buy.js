/* DynamiteOrbit.ai — DFE : « Faire ou acheter », what one enters (the right panel) and what one looks at (a section of the analysis). The rules are in
   core/lca_buy.js : a bought product of a kind, its masses by material (of usage until a person enters them : dashed, blinking), its transport, its
   packaging, its lifetime as a ratio ; or a published footprint with its source. Each change is one undoable step of the study. */

import { el, btn, onOff, field, badge } from "../core/dom.js";
import { BUY_KINDS, BUY_MATERIALS, addBuy, setBuy, dropBuy, buysOf } from "../core/lca_buy.js";
import { mobHead, mobRows, num } from "../core/lca_doc.js";
import { figureImg } from "./dfe_view.js";

const HOWS = [["typed", "entrée d'une fiche"], ["read", "document lu"], ["page", "page lue"], ["excerpt", "vu en résumé"]];

/** The panel : add a bought product, set it. commit(label, fn) : one step of the store. madeKg : the mass of the product made. */
export function buyPanel(project, madeKg, commit) {
  const box = el("div", { class: "dfe-buy", "data-dfe-buy": "" });
  box.append(el("p", { class: "muted small" }, "Ce qu'on achèterait à la place du meuble fait : un genre de produit (aucune marque), ses masses par matière, son transport, son emballage — ou l'empreinte publiée d'un produit précis."),
    el("div", { class: "form-actions" }, Object.entries(BUY_KINDS).map(([k, K]) => btn(`+ ${k === "published" ? "Empreinte publiée" : K.fr.replace("Meuble ", "").replace(" du commerce", "")}`, () => commit(`faire ou acheter : ajout « ${K.fr} »`, (x) => addBuy(x, k, madeKg)), { small: true })).map((x, i) => { x.dataset.buyAdd = Object.keys(BUY_KINDS)[i]; return x; })));
  for (const b of buysOf(project)) box.append(card(b, commit, project));
  return box;
}
function card(b, commit, project) {
  const tie = (project && project.woodBuy && project.woodBuy.buy) || null, tied = !!(tie && tie.lca === b.id && typeof tie.price === "number");
  const set = (label, patch) => commit(`${b.id} ${label}`, (x) => setBuy(x, b.id, patch));
  const num0 = (v, key, onSet, sure = true, step = "any") => el("input", { type: "number", step, min: 0, value: String(v ?? 0), class: sure ? "" : "need", "data-buy-field": `${b.id}:${key}`, onChange: (e) => { const n = +e.target.value; if (Number.isFinite(n) && n >= 0) onSet(n); } });
  const name = el("input", { type: "text", value: b.name || "", "aria-label": "Nom du produit acheté", onChange: (e) => set("nommé", { name: e.target.value.trim() || b.name }) });
  const c = el("div", { class: "dfe-buy-card", "data-buy": b.id }, el("div", { class: "dfe-row" }, onOff(b.on !== false, (on) => set(on ? "On" : "Off", { on }), b.id), el("b", null, b.id), b.by === "ai" ? badge("IA · à confirmer", "warn") : null), field("Nom", name),
    field("Durée de vie : le meuble fait dure combien de fois celui-ci ? (1 : autant ; 2 : deux fois plus)", num0(b.life ?? 1, "life", (n) => set(`durée × ${n}`, { life: Math.max(0.01, n) }), b.lifeSure, 0.1)));
  if (b.kind === "published") {
    const P = b.published || {}, src = el("input", { type: "text", value: P.src || "", placeholder: "Titre, éditeur, année, URL", class: P.src ? "" : "need", "data-buy-field": `${b.id}:src`, onChange: (e) => set("source", { published: { ...P, src: e.target.value.trim() } }) });
    c.append(field("Empreinte publiée (kg CO2e par produit)", num0(P.kgco2e, "kgco2e", (n) => set(`empreinte ${n}`, { published: { ...P, kgco2e: n, sure: true } }), !!P.sure)), field("Sa source", src),
      field("Comment elle a été lue", el("select", { onChange: (e) => set("lecture", { published: { ...P, how: e.target.value } }) }, HOWS.map(([v, t]) => el("option", { value: v, selected: v === (P.how || "typed") }, t)))));
  } else {
    for (const [i, m] of (b.materials || []).entries()) c.append(field(`${(BUY_MATERIALS[m.mat] || { fr: m.mat }).fr} (kg)${m.sure ? "" : " — d'usage, à entrer"}`, num0(m.kg, `mat:${m.mat}`, (n) => set(`${m.mat} ${n} kg`, { materials: b.materials.map((x, j) => (j === i ? { ...x, kg: n, sure: true } : x)) }), !!m.sure)));
    const more = el("select", { "aria-label": "Ajouter une matière", onChange: (e) => { if (e.target.value) set(`+ ${e.target.value}`, { materials: [...(b.materials || []), { mat: e.target.value, kg: 0, sure: true }] }); } },
      el("option", { value: "" }, "+ une matière…"), Object.entries(BUY_MATERIALS).filter(([k]) => !(b.materials || []).some((m) => m.mat === k)).map(([k, M]) => el("option", { value: k }, M.fr)));
    c.append(more, el("div", { class: "form-row" }, field("Mer (km)", num0(b.sea, "sea", (n) => set(`mer ${n} km`, { sea: n }), false)), field("Route (km)", num0(b.road, "road", (n) => set(`route ${n} km`, { road: n }), false)), field("Emballage (kg)", num0(b.pack, "pack", (n) => set(`emballage ${n} kg`, { pack: n }), false))));
  }
  c.append(el("p", { class: "small" + (tied ? "" : " muted"), "data-buy-price": b.id }, tied ? `Prix lié de l'écran Coût (« Acheter plutôt ») : ${num(tie.price, 2)}${tie.sure === false ? ", un exemple à confirmer" : ""}${tie.source ? ` — ${tie.source}` : ""}. Il se change là-bas.` : "Aucun prix lié : l'écran Coût, « Acheter plutôt », peut nommer cette ligne."));
  c.append(el("div", { class: "form-actions" }, btn("Retirer", () => commit(`${b.id} retiré`, (x) => dropBuy(x, b.id)), { small: true, icon: "trash" })));
  return c;
}

/** The section of the analysis : the figure, the table, what it does not cover. */
export function buySection(R, n) {
  const rows = mobRows(R);
  const sec = el("section", { class: "card dfe-sec", "data-dfe-sec": "makebuy" }, el("h2", null, `${n}. Faire ou acheter`));
  if (!rows.length) { sec.append(el("p", { class: "muted small" }, "Ajoutez dans la marge de droite ce qu'on achèterait à la place (un meuble en kit, du bois massif venu de loin, ou l'empreinte publiée d'un produit précis) : il se compare ici au produit fait, avec les mêmes facteurs.")); return sec; }
  sec.append(figureImg("makebuy", R), el("p", { class: "small" }, R.mob.best ? `Le plus bas par service rendu : ${R.mob.best.name} — ${num(R.mob.best.perService)} kg CO2e.` : ""),
    el("div", { class: "table-wrap" }, el("table", { class: "data" }, el("thead", null, el("tr", null, mobHead.map((h) => el("th", null, h)))), el("tbody", null, rows.map((r, i) => el("tr", { "data-mob": R.mob.rows[i].id, class: R.mob.rows[i].made ? "dfe-total" : "" }, r.map((x) => el("td", null, x))))))),
    el("ul", { class: "muted small" }, R.mob.notCovered.map((t) => el("li", null, `Pas couvert : ${t}`))));
  return sec;
}
