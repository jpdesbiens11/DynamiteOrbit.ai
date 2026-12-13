/* DynamiteOrbit.ai — DFE : the centre of the screen. Two views of the same reading (core/lca_doc.js lcaReport) :
   « Analyse du cycle de vie » — the synthesis table FIRST (JP : « un tableau synthèse en commençant qui résume tes résultats »), then each stage
   of EN 15804 with its lines, their tags and their sources cited [n], the alternatives, and the references in a last section ;
   « Key findings & hotspots » — what one remembers : the numbers, the hotspots, the findings, the recommendations now and in 2 to 3 years.
   The figures are the ones the documents carry (drawn once on a sheet, shown here as an image). Every number is read, none is typed here. */

import { el, icon, badge } from "../core/dom.js";
import { SvgSheet } from "../draw/svg.js";
import { STAGES, TAGS, LIGHTS } from "../core/lca.js";
import { figureOf, synthHeadOf, num, pct, howWord, HORIZON, shortOf, unitIn, bioHead, bioRows } from "../core/lca_doc.js";
import { STAGE_ICON, spriteOf } from "../core/lca_icons.js";
import { cite } from "../core/lca_refs.js";
import { buySection } from "./dfe_buy.js";

/** The tags of a line : their pictograms (eco : the leaf ; waste : the bin ; toxic : the biohazard). */
export function tagChips(tags) {
  return el("span", { class: "dfe-tags" }, (tags || []).filter((t) => TAGS[t]).map((t) => el("span", { class: `dfe-tag ${t}`, "data-tag": t, "data-tip": `${TAGS[t].label} — ${TAGS[t].fr}`, "aria-label": TAGS[t].label }, icon(TAGS[t].icon))));
}
/** A figure of the documents, as an image (the same drawing as the PDF). key : a figure of core/lca_figures.js ; o.horizon for the alternatives. */
export function figureImg(key, R, o = {}) {
  const F = figureOf(key, R, o), sh = new SvgSheet({ width: F.width, height: F.height, background: "#ffffff" }); F.draw(sh, 0, 0, F.width, F.height);
  return el("figure", { class: "dfe-fig", "data-dfe-fig": key }, el("img", { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sh.toString())}`, alt: F.caption || key }), F.caption ? el("figcaption", { class: "muted small" }, F.caption) : null);
}
/** The pictogram of a stage of the life cycle, in its colour. */
export const stageIcon = (st) => el("span", { class: "dfe-stage-ico", style: { "--g": st.color }, "data-stage-icon": st.id, "aria-hidden": "true" }, icon(spriteOf(STAGE_ICON[st.id])));
/** A citation [n] : a click goes to the reference, in the last section. */
function citeBtn(R, src, page) {
  const c = cite(R.refs, src); if (!c) return null;
  const r = R.refs.find((x) => x.id === src);
  return el("button", { type: "button", class: "linklike dfe-cite", "data-cite": src, "data-tip": r ? `${r.title} — lecture : ${howWord(r.how)}` : String(src), onClick: () => { const at = page.querySelector(`[data-ref="${r ? r.n : ""}"]`); if (at) { at.scrollIntoView({ behavior: "smooth", block: "center" }); at.classList.add("nudge"); setTimeout(() => at.classList.remove("nudge"), 2600); } } }, c);
}
const light = (l) => el("i", { class: `dfe-light ${l}`, "data-tip": LIGHTS[l].fr });
const ex = (txt, l) => el("span", { class: l.sure === false ? "dfe-ex" : "", "data-tip": l.sure === false ? "Valeur d'exemple : à entrer ou à confirmer dans la marge de droite" : null }, txt);

function synthTable(R, page) {
  const kwh = unitIn(R).kwh, cut = (cells) => (kwh ? cells : cells.filter((c, i) => i !== 3));
  const rows = [...R.synth.map((s) => ({ attrs: { "data-stage": s.stage.id, class: s.stage.id === "D" ? "dfe-d" : "" }, cells: [el("span", { class: "dfe-stage-cell" }, stageIcon(s.stage), el("span", null, el("b", null, s.stage.code), ` ${s.stage.label}`, el("div", { class: "muted small" }, s.stage.fr))), el("b", null, num(s.kg)),
    s.share === null ? badge("à part", "ok") : el("span", null, light(s.share >= 0.2 ? "red" : s.share >= 0.05 ? "orange" : "green"), ` ${pct(s.share)}`), num(s.perKwh), s.top.map((l) => `${shortOf(l)} (${num(l.kg)})`).join(" ; ") || "—", tagChips(s.tags), el("span", null, s.srcs.map((x) => citeBtn(R, x, page)))] })),
    { attrs: { class: "dfe-total" }, cells: [el("span", null, el("b", null, "Total A1 à C4"), el("div", { class: "muted small" }, "Du berceau à la fin de vie, hors phase d'utilisation")), el("b", null, num(R.tot.total)), "100 %", el("b", null, num(R.tot.perKwh)), "", "", citeBtn(R, "iso-14067", page)] }];
  return el("div", { class: "table-wrap dfe-synth" }, el("table", { class: "data" }, el("thead", null, el("tr", null, synthHeadOf(R).filter((h, i) => i !== 1).map((h) => el("th", null, h)))), el("tbody", null, rows.map((r) => el("tr", r.attrs, cut(r.cells).map((c) => el("td", null, c)))))));
}
function kpis(R) {
  const t = R.tot, U = unitIn(R), n = (k) => R.inv.lines.filter((l) => (l.tags || []).includes(k) && l.stage !== "D").length;
  return el("div", { class: "kpis dfe-kpis" }, el("div", { class: "kpi", "data-dfe-kpi": "total" }, el("b", null, num(t.total)), el("span", null, `kg CO2e ${U.per} (A1–C4)`)), U.kwh ? el("div", { class: "kpi", "data-dfe-kpi": "kwh" }, el("b", null, num(t.perKwh)), el("span", null, `kg CO2e par kWh (${num(R.inv.kwh, 3)} kWh)`)) : null,
    el("div", { class: "kpi" }, el("b", null, num(t.perKg)), el("span", null, `kg CO2e par kg (${num(R.inv.kg, 2)} kg)`)), el("div", { class: "kpi dfe-kpi-d" }, el("b", null, num(t.credits)), el("span", null, "module D, à part")),
    t.bio && t.bio.any ? el("div", { class: "kpi dfe-kpi-d", "data-dfe-kpi": "bio" }, el("b", null, num(-t.bio.stored)), el("span", null, `kg CO2 biogénique stocké, à part (net ${num(t.bio.total)})`)) : null,
    el("div", { class: "kpi" }, el("b", null, ...["eco", "waste", "toxic"].map((k) => el("span", { class: "dfe-kpi-tag" }, tagChips([k]), ` ${n(k)}`))), el("span", null, "postes tagués")), el("div", { class: "kpi" + (t.unsure ? " dfe-kpi-ex" : "") }, el("b", null, String(t.unsure)), el("span", null, "valeurs d'exemple à confirmer")));
}
/** The analysis : the synthesis first, the stages, the alternatives, the references. */
export function drawAnalysis(page, R, o = {}) {
  page.append(el("section", { class: "card dfe-sec", "data-dfe-sec": "synthese" }, el("h2", null, "1. Synthèse"), kpis(R),
    el("p", { class: "small", "data-dfe-unit": "" }, `Unité fonctionnelle : ${unitIn(R).one} ${R.inv.scope.asm ? `${R.inv.scope.asm.id}` : ""} — ${num(R.inv.kg, 2)} kg${unitIn(R).kwh ? `, ${num(R.inv.kwh, 3)} kWh` : ""}. Le module D (${unitIn(R).kwh ? "second use, recyclage" : "réemploi, recyclage"}) est déclaré à part et ne se soustrait pas du total `, citeBtn(R, "en-15804", page), "."), figureImg("cycle", R), synthTable(R, page), bioRows(R).length ? el("div", { class: "table-wrap dfe-bio", "data-dfe-bio": "" }, el("p", { class: "small" }, "Carbone biogénique (GWP-biogenic) — à part, jamais soustrait du total fossile ", citeBtn(R, "en-15804", page), ". EN 16485 (les règles du bois) n'a pas été lue ", citeBtn(R, "en-16485", page), "."), el("table", { class: "data" }, el("thead", null, el("tr", null, bioHead.map((h) => el("th", null, h)))), el("tbody", null, bioRows(R).map((r) => el("tr", null, r.map((c) => el("td", null, c))))))) : null, figureImg("stages", R)));
  STAGES.forEach((s, i) => { const ls = R.inv.lines.filter((l) => l.stage === s.id); if (!ls.length) return;
    page.append(el("section", { class: "card dfe-sec", "data-dfe-sec": s.id }, el("h2", null, stageIcon(s), `${i + 2}. ${s.code} — ${s.label} `, badge(`${num(R.tot.byStage[s.id])} kg CO2e`, s.id === "D" ? "ok" : "neutral")), el("p", { class: "muted small" }, s.fr),
      el("div", { class: "table-wrap" }, el("table", { class: "data dfe-lines" }, el("thead", null, el("tr", null, ["Ligne", "Tags", "Quantité", "Facteur", "kg CO2e", "Part", "Source"].map((h) => el("th", null, h)))),
        el("tbody", null, ls.map((l) => { const share = s.id === "D" || R.tot.total <= 0 ? null : l.kg / R.tot.total;
          return el("tr", { "data-line": l.key, class: (o.sel === l.key ? "on " : "") + (l.sure === false ? "is-ex" : ""), tabindex: "0", onClick: () => o.choose && o.choose(l.key), onKeydown: (e) => { if (e.key === "Enter" && o.choose) o.choose(l.key); } },
            el("td", null, el("b", null, l.item.split(" — ")[0]), l.item.includes(" — ") ? el("small", { class: "muted" }, ` — ${l.item.split(" — ").slice(1).join(" — ")}`) : null, l.term ? el("div", { class: "muted small" }, l.term) : null, l.changed ? badge(l.changed === "ai" ? "IA" : "modifiée", l.changed === "ai" ? "warn" : "info") : null, l.added ? badge(l.added === "ai" ? "ajoutée par l'IA" : "ajoutée", "warn") : null),
            el("td", null, tagChips(l.tags)), el("td", null, ex(`${num(l.qty)} ${l.unit}`, l)), el("td", null, ex(`${num(l.factor)} ${l.fu}`, l)), el("td", null, el("b", null, num(l.kg))),
            el("td", null, share === null ? "" : el("span", null, light(share >= 0.2 ? "red" : share >= 0.05 ? "orange" : "green"), ` ${pct(share)}`)), el("td", null, citeBtn(R, l.src, page), el("small", { class: "muted" }, ` ${howWord(l.how)}`))); }))))));
  });
  if (R.inv.notes.length) page.append(el("ul", { class: "muted small" }, R.inv.notes.map((n) => el("li", null, n))));
  page.append(buySection(R, STAGES.length + 2));
  page.append(el("section", { class: "card dfe-sec", "data-dfe-sec": "alternatives" }, el("h2", null, `${STAGES.length + 3}. Alternatives`), el("p", { class: "muted small" }, "Une chose changée à la fois, sur le même produit, recalculée ; disponible maintenant ou dans 2 à 3 ans."),
    el("div", { class: "table-wrap" }, el("table", { class: "data" }, el("thead", null, el("tr", null, ["Alternative", "Horizon", "Total", "Écart", "Écart en D", "Ce qu'elle change"].map((h) => el("th", null, h)))),
      el("tbody", null, R.alts.map((a) => el("tr", { "data-alt": a.id }, el("td", null, el("b", null, a.title)), el("td", null, badge(HORIZON[a.horizon], a.horizon === "now" ? "ok" : "info")), el("td", null, num(a.total)), el("td", { class: a.delta < -0.005 ? "dfe-better" : a.delta > 0.005 ? "dfe-worse" : "" }, `${a.delta > 0 ? "+" : ""}${num(a.delta)} (${pct(a.share)})`), el("td", null, num(a.dCredits)), el("td", { class: "small" }, a.says))))))));
  page.append(el("section", { class: "card dfe-sec", "data-dfe-sec": "references" }, el("h2", null, `${STAGES.length + 4}. Références`), el("p", { class: "muted small" }, "Citées [n] dans les tableaux et les sections. La lecture dit comment chaque source a été vue : « page lue » n'est pas « lu »."),
    el("ol", { class: "dfe-refs" }, R.refs.map((r) => el("li", { "data-ref": String(r.n) }, el("b", null, r.title), ` — ${r.publisher || ""}${r.year ? `, ${r.year}` : ""}. `, r.url ? el("a", { href: r.url, target: "_blank", rel: "noopener noreferrer" }, r.url) : null, " ", badge(howWord(r.how), r.how === "read" ? "ok" : r.how === "page" ? "info" : "neutral"), el("div", { class: "muted small" }, r.uses || ""))))));
}
/** Key findings & hotspots : what one remembers. */
export function drawFindings(page, R, o = {}) {
  page.append(el("section", { class: "card dfe-sec dfe-hi", "data-dfe-sec": "findings" }, el("h2", null, icon("star"), " Key findings & hotspots"), kpis(R),
    el("div", { class: "dfe-hot" }, figureImg("hotspots", R), el("ol", { class: "dfe-hot-list" }, R.tot.hotspots.slice(0, 6).map((l) => el("li", { "data-hot": l.key, onClick: () => o.choose && o.choose(l.key) }, light(l.light), el("b", null, ` ${shortOf(l)}`), ` — ${num(l.kg)} kg CO2e, ${pct(l.share)} `, tagChips(l.tags))))),
    el("div", { class: "dfe-cards" }, R.findings.map((f) => el("article", { class: "dfe-card", "data-finding": f.id }, el("header", null, f.light ? light(f.light) : null, el("b", null, f.title), tagChips(f.tags)), el("p", null, f.text))),
      R.ai.findings.map((f) => el("article", { class: "dfe-card ai", "data-finding": "ai" }, el("header", null, badge("IA · à valider", "warn"), el("b", null, f.title), tagChips(f.tags)), el("p", null, f.text))))));
  page.append(el("section", { class: "card dfe-sec", "data-dfe-sec": "visuals" }, el("div", { class: "dfe-two" }, figureImg("tags", R), figureImg("alternatives", R))));
  const all = [...R.recos, ...R.ai.recos.map((r) => ({ ...r, ai: true }))], col = (h) => el("div", { class: "dfe-reco-col", "data-horizon": h }, el("h3", null, HORIZON[h]),
    all.filter((r) => r.horizon === h).map((r) => el("article", { class: "dfe-card" + (r.ai ? " ai" : ""), "data-reco": r.id || "ai" }, el("header", null, r.ai ? badge("IA · à valider", "warn") : null, el("b", null, r.title), r.kg ? badge(`− ${num(r.kg)} kg CO2e`, "ok") : null), el("p", null, r.text))));
  page.append(el("section", { class: "card dfe-sec", "data-dfe-sec": "recos" }, el("h2", null, "Recommandations"), el("div", { class: "dfe-recos" }, col("now"), col("2-3y"))));
  const tagged = (t) => [...new Map(R.inv.lines.filter((l) => (l.tags || []).includes(t) && l.stage !== "D").map((l) => [l.item.split(" — ")[0], l])).values()];
  page.append(el("section", { class: "card dfe-sec", "data-dfe-sec": "tags" }, el("h2", null, "eco · waste · toxic"), el("div", { class: "dfe-tagcols" }, ["eco", "waste", "toxic"].map((t) => el("div", { class: `dfe-tagcol ${t}` }, el("h3", null, tagChips([t]), ` ${TAGS[t].label} — ${TAGS[t].fr}`), el("ul", null, tagged(t).map((l) => el("li", null, el("button", { type: "button", class: "linklike", onClick: () => o.choose && o.choose(l.key) }, l.item.split(" — ")[0]), l.why ? el("div", { class: "muted small" }, l.why.split(". ")[0]) : null))))))));
}
