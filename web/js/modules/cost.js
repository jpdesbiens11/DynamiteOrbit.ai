/* DynamiteOrbit.ai — « Coût » (#/cost/<asm:ID | part:ID>), Design for Cost (JP, 12 décembre 2026 : « faire une analyse de prix dans la page DFX ») :
   the cost of the materials read from the shopping list, grouped by nature (wood, finish, hardware), each price typed or an example « à
   confirmer » with its source, what has no price ; the shop time estimated from usage, valued only at the rate typed ; « Acheter plutôt » against
   a product of the trade the person enters. CSV, Word and PDF (core/dfc_doc.js) ; the guide ; the round trip with an AI (« cost:all »).
   A studio : the product and what the person types on the left, the cost in the centre, what comes next on the right. */

import { el, icon, btn, toast, download, field } from "../core/dom.js";
import { registerModule, go, setGuide, docMeta } from "../core/app.js";
import { store } from "../core/store.js";
import { material } from "../cad/materials.js";
import { artefactPick } from "./artefact_pick.js";
import { partAsmGroups } from "../core/artefact_groups.js";
import { isWood } from "../core/wood_lists.js";
import { costTarget } from "../core/dfc_lines.js";
import { costOf, costChecks, lcaBuys, lcaBuyOf } from "../core/dfc.js";
import { costCsv, costReport, costSay, money, STATE_WORDS } from "../core/dfc_doc.js";
import { buildWoodLists, formatInput, putFormat } from "./wood_build.js";
import { partCounts } from "../core/asm_levels.js";
import { docx } from "../core/docx.js";
import { pdfDoc } from "../core/pdfdoc.js";

const enc = encodeURIComponent, fr = (x) => String(x).replace(".", ",");
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const W = () => store.project.woodBuy || { copies: 1, prices: {} };
const setW = (label, fn) => { store.commit(label, (p) => { const w = { copies: 1, prices: {}, ...(p.woodBuy || {}) }; fn(w); p.woodBuy = w; }); go(location.hash); };
const STATE_TONE = { typed: "ok", example: "warn", none: "neutral" };
const hm = (m) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
const num = (v, on, label, o = {}) => el("input", { type: "number", min: 0, step: "any", value: v ?? "", placeholder: o.placeholder || "", "aria-label": label, style: o.style || null, ...(o.data ? { [o.data]: "" } : {}),
  onChange: (e) => on(e.target.value === "" ? null : Number(e.target.value)) });

function render(main, args) {
  const left = el("aside", { class: "side" }), center = el("div", { class: "page cost-page" }), right = el("aside", { class: "side right" });
  main.append(el("div", { class: "studio cost-studio", "data-cost": "" }, left, center, right));
  left.append(el("div", { class: "side-head" }, el("h2", null, "Coût")));
  const T = costTarget(store.project, args[0]), find = (id) => (store.project.assemblies || []).find((a) => a.id === id);
  const parts = store.parts.filter((p) => isWood(p, material)), asms = (store.project.assemblies || []).filter((a) => [...partCounts(a, find).keys()].some((id) => { const p = store.part(id); return p && isWood(p, material); }));
  if (parts.length) left.append(artefactPick({ kind: "part", label: "Produit", value: T && `${T.kind}:${T.id}`, groups: partAsmGroups(parts, asms), onPick: (id) => go(`#/cost/${enc(id)}`), count: ["produit", "produits", "pièces de bois et assemblages"] }));
  if (!T) { center.append(el("div", { class: "empty" }, el("h2", null, "Rien à chiffrer"), el("p", null, "Le coût se lit de la liste d'achat d'un produit en bois : une pièce en bois massif, en contreplaqué ou en MDF."), el("a", { class: "btn btn-primary", href: "#/shop/n/wood" }, "Le bois à l'Atelier"))); return; }
  const S = W(), B = S.buy || {};
  const setBuy = (k, v, what) => setW(`Coût : acheter plutôt — ${what}`, (w) => { const b = { ...(w.buy || {}) }; if (v === null || v === "") delete b[k]; else b[k] = v; if (k === "price") b.sure = true; w.buy = Object.keys(b).length ? b : undefined; if (!w.buy) delete w.buy; });
  left.append(el("div", { class: "side-scroll" },
    el("div", { class: "side-section", "data-fold-note": "combien, à quel taux" }, el("h3", null, "Exemplaires et temps"),
      field("Exemplaires", num(S.copies || 1, (v) => setW(`Coût : ${Math.max(1, Math.round(v || 1))} exemplaire(s)`, (w) => { w.copies = Math.max(1, Math.round(v || 1)); }), "Exemplaires", { data: "data-cost-copies" }), "Le même nombre que la liste d'achat."),
      field("Taux horaire (le vôtre)", num(S.rate, (v) => setW("Coût : taux horaire", (w) => { if (v === null || !(v >= 0)) delete w.rate; else w.rate = v; }), "Taux horaire", { placeholder: "aucun", data: "data-cost-rate" }), "Vide : le temps d'atelier est dit, pas compté. Zéro : votre temps est gratuit.")),
    el("div", { class: "side-section", "data-fold-note": "le produit du commerce" }, el("h3", null, "Acheter plutôt"),
      el("p", { class: "muted small" }, "Le prix d'un produit semblable du commerce, pour un exemplaire, et d'où il vient. Aucun magasin n'est nommé par l'outil : la source est la vôtre."),
      field("Prix", num(B.price, (v) => setBuy("price", v === null || !(v >= 0) ? null : v, "prix"), "Prix du produit du commerce", { data: "data-cost-buy" })),
      field("Source", el("input", { type: "text", value: B.source || "", placeholder: "la page, le catalogue…", onChange: (e) => setBuy("source", e.target.value.trim(), "source") })),
      el("div", { class: "form-row tight" }, field("Date", el("input", { type: "text", value: B.at || "", placeholder: "AAAA-MM-JJ", onChange: (e) => setBuy("at", e.target.value.trim(), "date") })),
        field("Comment", el("input", { type: "text", value: B.how || "", placeholder: "lu sur la page", onChange: (e) => setBuy("how", e.target.value.trim(), "lecture") }))),
      lcaBuys(store.project).length ? field("Lié à la DFE", el("select", { "data-cost-lca": "", "aria-label": "La ligne « faire ou acheter » de la DFE que ce prix chiffre", onChange: (e) => setBuy("lca", e.target.value || null, "lien à la DFE") },
        el("option", { value: "" }, "— aucune —"), lcaBuys(store.project).map((b) => el("option", { value: b.id, selected: b.id === B.lca }, `${b.id} — ${b.name || b.kind}`))), "La ligne « faire ou acheter » de la DFE qui compare le même produit du commerce.") : null,
      B.sure === false ? btn("Confirmer ce prix", () => setW("Coût : prix du commerce confirmé", (w) => { w.buy = { ...w.buy, sure: true }; }), { small: true, icon: "check" }) : null)));
  right.append(el("div", { class: "side-head" }, el("h2", null, "Ensuite")), el("div", { class: "side-scroll" },
    el("p", { class: "small" }, "Les quantités et les prix se tapent aussi dans la liste d'achat :"), el("a", { class: "btn", href: `#/buy/${enc(`${T.kind}:${T.id}`)}` }, icon("saw"), "Liste d'achat"),
    el("p", { class: "small", style: { marginTop: ".8rem" } }, "Se fabrique-t-il ? Les points DFM / DFA :"), el("a", { class: "btn", href: "#/dfx" }, icon("dfx"), "DFx")));
  center.append(el("h1", null, T.kind === "asm" ? (find(T.id).name || T.id) : (store.part(T.id).name || T.id)), el("p", { class: "muted", "data-cost-state": "" }, "Les pièces se construisent pour lire leur taille…"));
  let alive = true;
  (async () => {
    let R; try { R = await buildWoodLists(T, S); } catch (e) { if (e && e.cancelled) return; throw e; }
    if (!alive) return;
    const C = costOf(R.L, S), name = T.id;
    center.querySelector("[data-cost-state]").textContent = R.error ? `La construction a échoué (${R.error}) : les tailles viennent des bruts.` : costSay(C);
    setGuide(costChecks(C).map((g) => ({ ...g, text: `Coût — ${g.text}`, hash: location.hash })));
    const kpi = (ico, big, label, tone, data) => el("div", { class: `kpi ${tone || ""}`, [data]: "" }, el("b", null, icon(ico), big), el("span", null, label));
    center.append(el("div", { class: "kpis" },
      kpi("saw", money(C.materials.perCopy), `Matières par exemplaire${C.copies > 1 ? ` (${money(C.materials.total)} pour ${C.copies})` : ""}`, C.materials.missing.length ? "warn" : "ok", "data-cost-kpi"),
      kpi("search", String(C.materials.missing.length), "Lignes sans prix", C.materials.missing.length ? "warn" : "ok", "data-cost-missing"),
      kpi("hourglass", hm(C.time.perCopy), C.labour ? `Atelier par exemplaire — ${money(C.labour.perCopy)}` : "Atelier par exemplaire (d'usage, non valorisé)", "info", "data-cost-time"),
      C.buy ? kpi("store", money(Math.abs(C.buy.diff)), C.buy.cheaper === "make" ? "de moins à le faire" : C.buy.cheaper === "buy" ? "de moins à l'acheter" : "pareil", C.buy.cheaper === "make" ? "ok" : "warn", "data-cost-buy-kpi") : null),
      el("div", { class: "form-actions", style: { justifyContent: "flex-start" } },
        btn("CSV", () => download(`${name}_cout.csv`, costCsv(C), "text/csv"), { small: true, icon: "download", tip: "Le coût en CSV, pour un tableur" }),
        btn("Word", () => { try { download(`${name}_cout.docx`, docx({ ...costReport(C, { date: new Date(), reference: name }), ...docMeta() }), DOCX); } catch (e) { toast(`Word : ${e.message}`, "error"); } }, { small: true, icon: "download", tip: "Le coût de revient en Word (.docx), au gabarit des documents" }),
        btn("PDF", () => { try { download(`${name}_cout.pdf`, pdfDoc({ ...costReport(C, { date: new Date(), reference: name }), ...docMeta() }), "application/pdf"); } catch (e) { toast(`PDF : ${e.message}`, "error"); } }, { small: true, icon: "pdf", tip: "Le coût de revient en PDF" })));
    const priceIn = (l) => num(l.price, (v) => setW("Coût : un prix tapé", (w) => { const p = { ...(w.prices || {}) }, n = { ...(w.notes || {}) }; if (v === null || !(v >= 0)) delete p[l.key]; else p[l.key] = v; delete n[l.key]; w.prices = p; w.notes = n; }), `Prix unitaire : ${l.key}`, { placeholder: /^hardwood:/.test(l.key) ? "prix / pmp" : "prix", style: { maxWidth: "7rem" } });
    const stateCell = (l) => el("td", null, el("span", { class: `badge ${STATE_TONE[l.state]}`, "data-price-state": l.state, style: l.state === "example" ? { borderStyle: "dashed" } : null, title: l.note ? [l.note.source, l.note.at, l.note.how].filter(Boolean).join(" — ") : "" }, STATE_WORDS[l.state]),
      l.state === "example" ? btn("Confirmer", () => setW("Coût : prix confirmé", (w) => { const n = { ...(w.notes || {}) }; n[l.key] = { ...n[l.key], sure: true }; w.notes = n; }), { small: true, icon: "check" }) : null);
    for (const g of C.groups) center.append(el("section", { class: "cost-group", "data-cost-group": g.key, style: { borderLeft: `4px solid ${g.color}`, paddingLeft: ".6rem", marginTop: "1rem" } },
      el("h2", null, icon(g.icon), ` ${g.label} `, el("small", { class: "muted" }, g.en), el("small", { style: { float: "right" } }, money(g.total))),
      el("table", { class: "data" }, el("thead", null, el("tr", null, ...["Article", "Qté", "Prix unitaire", "État", "Coût"].map((h) => el("th", null, h)))),
        el("tbody", null, g.lines.map((l) => el("tr", { "data-cost-line": l.key }, el("td", null, l.what), el("td", null, `${fr(l.qty)}${l.unit ? ` ${l.unit}` : ""}`), el("td", null, priceIn(l), formatInput(R.L.shop.lines.find((x) => x.key === l.key) || {}, S, (per) => setW("Coût : le format acheté", (w) => putFormat(w, l.key, per)))), stateCell(l), el("td", null, money(l.cost))))))));
    center.append(el("h2", null, icon("hourglass"), " Temps d'atelier ", el("small", { class: "muted" }, "estimé d'usage")),
      el("table", { class: "data", "data-cost-time-rows": "" }, el("tbody", null, C.time.rows.map(([w, m]) => el("tr", null, el("td", null, w), el("td", null, `${m} min`))))),
      el("p", null, `${hm(C.time.minutes)} pour la commande, ${hm(C.time.perCopy)} par exemplaire.${C.labour ? ` Au taux de ${money(C.labour.rate)} de l'heure : ${money(C.labour.total)}.` : ""}`));
    if (C.buy) center.append(el("section", { class: "card", "data-cost-make-buy": "", style: { marginTop: "1rem" } }, el("h2", null, icon("store"), " Faire ou acheter"),
      el("p", null, `Le faire : ${money(C.buy.make)} par exemplaire (matières${C.labour ? " et atelier" : " seulement"}) ; l'acheter : ${money(C.buy.price)}${C.buy.sure === false ? " (à confirmer)" : ""}${C.buy.source ? ` — ${C.buy.source}` : ""}.`),
      C.buy.lca ? el("p", { class: "small", "data-cost-lca-name": "" }, icon("leaf"), lcaBuyOf(store.project, C.buy.lca) ? ` Lié à la DFE : ${C.buy.lca} — ${lcaBuyOf(store.project, C.buy.lca).name || ""}. ` : ` Lié à la DFE : ${C.buy.lca}, une ligne qu'elle n'a plus. `, el("a", { href: "#/dfe" }, "Ouvrir la DFE")) : null,
      C.buy.partial ? el("p", { class: "small warn" }, "Comparaison partielle : une ligne sans prix ou un temps non valorisé n'y compte pas.") : null));
    center.append(el("h3", null, "Comment le coût est compté"), el("ul", { class: "small" }, C.notes.map((n) => el("li", null, n))));
  })();
  return () => { alive = false; };
}

registerModule({ key: "cost", label: "Coût", icon: "store", tip: "Design for Cost : le coût des matières lu de la liste d'achat, le temps d'atelier, faire ou acheter", render });
