/* DynamiteOrbit.ai — DfE : what leaves the screen (JP, 28 novembre 2026 : « la possibilité de générer un rapport .docx / pdf, un pptx de l'analyse et
   des principaux findings / recommandations, la vue des golden nuggets ou highlights »). One READING of the analysis (lcaReport) feeds the screen,
   the report and the deck, so that the three say the same thing with the same numbers and the same citations : the synthesis table first, the
   key findings and the hotspots, the recommendations (now, in 2 to 3 years), the method, the inventory stage by stage, the alternatives, the
   quality of the data, the references. The report is the neutral document model of the platform (core/docx.js, core/pdfdoc.js : the title block,
   the title page, the approvals and the note are added there) ; the deck is a list of slides (core/pptx.js) ; the two figures are drawn once,
   on a sheet (vectors in the PDF, an image in Word and PowerPoint). Pure : no page. */

import { STAGES, TAGS, LIGHTS, round, lcaSynthesis, lcaTotals, studyOf, unitOf } from "./lca.js";
import { lcaFindings, lcaRecommendations, lcaAlternatives } from "./lca_findings.js";
import { refList, cite } from "./lca_refs.js";
import { METHOD_HOW } from "./methods.js";
import { figureOf } from "./lca_figures.js";
import { makeOrBuy } from "./lca_buy.js";

export const num = (v, d) => (Number.isFinite(v) ? round(v, d ?? (Math.abs(v) < 1 ? 3 : Math.abs(v) < 100 ? 2 : 1)).toLocaleString("fr-CA") : "—");
export const pct = (v) => (Number.isFinite(v) ? `${num(v * 100, 1)} %` : "—");
export const tagWords = (tags) => (tags || []).filter((t) => TAGS[t]).map((t) => TAGS[t].label).join(" · ");
export const HORIZON = { now: "Maintenant", "2-3y": "Dans 2 à 3 ans" };
/** A line in a few words : what it is and the part it belongs to (« Aluminium 6061-T6 — RVR-ARM »). */
export const shortOf = (l) => l.item.split(" — ").slice(0, 2).join(" — ").replace(/ \(× \d+\)$/, "");
export const howWord = (h) => (METHOD_HOW[h] ? METHOD_HOW[h].label : h || "—");

/** The reading of the analysis. o : { inv, masses, study } → { inv, tot, synth, findings, recos, alts, refs, study, ai: { findings, recos } } */
export function lcaReport(project, o) {
  const study = o.study || studyOf(project), inv = o.inv, tot = lcaTotals(inv), alts = o.alts || lcaAlternatives(project, { masses: o.masses, study, inv });
  const synth = lcaSynthesis(inv, tot), findings = lcaFindings(project, inv, tot, alts), recos = lcaRecommendations(inv, alts);
  const mob = makeOrBuy(project, inv, tot);
  const order = [...synth.flatMap((s) => s.srcs), ...inv.lines.map((l) => l.src), ...inv.lines.flatMap((l) => l.also || []), ...mob.rows.flatMap((r) => (r.lines || []).map((l) => l.src))], refs = refList(order, study.references);
  return { inv, tot, synth, findings, recos, alts, refs, study, mob, ai: { findings: study.findings || [], recos: study.recommendations || [] } };
}

/* the figures are drawn once (core/lca_figures.js) : the same on the screen, in the PDF (vectors), in Word and in PowerPoint (images) */
export { drawStages, drawHotspots, drawCycle, drawTags, drawAlternatives, drawBanner, FIGURES, figureOf } from "./lca_figures.js";

/* ---------- the rows the screen and the documents share ---------- */
export const synthHead = ["Étape (EN 15804)", "Ce qu'elle couvre", "kg CO2e", "Part", "kg CO2e / kWh", "Principaux contributeurs", "Tags", "Sources"];
/** The functional unit of a reading (core/lca.js unitOf). The column per kWh is kept only for a product that carries cells. */
export const unitIn = (R) => (R.inv && R.inv.unit) || unitOf(R.inv || {});
const dropKwh = (R, row) => (unitIn(R).kwh ? row : row.filter((c, i) => i !== 4));
export const synthHeadOf = (R) => dropKwh(R, synthHead);
export const synthRows = (R) => synthRowsAll(R).map((r) => dropKwh(R, r));
const synthRowsAll = (R) => [...R.synth.map((s) => [`${s.stage.code} — ${s.stage.label}`, s.stage.fr, num(s.kg), s.share === null ? "à part" : pct(s.share), num(s.perKwh), s.top.map((l) => `${shortOf(l)} (${num(l.kg)})`).join(" ; ") || "—", tagWords(s.tags) || "—", s.srcs.map((x) => cite(R.refs, x)).join(" ") || "—"]),
  ["Total A1 à C4", "Du berceau à la fin de vie, hors phase d'utilisation", num(R.tot.total), "100 %", num(R.tot.perKwh), "", "", cite(R.refs, "iso-14067")]];
/** GWP-biogenic, apart (EN 15804+A2) : what the wood took from the air and what the end of life gives back. → [] when the product holds no wood */
export const bioHead = ["Étape", "GWP-biogenic (kg CO2e)", "Ce que c'est"];
export const bioRows = (R) => (!R.tot.bio || !R.tot.bio.any ? [] : [
  ["A1 — matières", num(R.tot.bio.byStage.A1), "Le CO2 que le bois a pris à l'air en poussant, stocké dans les pièces (négatif)"],
  ["C1–C4 — fin de vie", num(R.tot.bio.byStage.C), "Ce que l'enfouissement ou l'incinération rend à l'air ; un réemploi le garde stocké hors du système"],
  ["Net A1 à C4", num(R.tot.bio.total), "Montré à part, jamais soustrait du total fossile"]]);
/** « Faire ou acheter » : one row per product. */
/** The price of a bought line, when the Cost screen ties « Acheter plutôt » to it (core/dfc.js woodBuy.buy.lca). */
export const priceWords = (r) => (r && r.price ? ` — prix ${num(r.price.price, 2)} (écran Coût${r.price.sure ? "" : ", exemple à confirmer"}${r.price.source ? ` ; ${r.price.source}` : ""})` : "");
export const mobHead = ["Produit", "A1 à C4 (kg CO2e)", "Durée (× le fait)", "Par service rendu", "Module D", "Biogénique", "À confirmer"];
export const mobRows = (R) => (R.mob && R.mob.rows.length > 1 ? R.mob.rows.map((r) => [`${r.made ? "★ " : ""}${r.name}${priceWords(r)}`, num(r.total), r.made ? "—" : num(r.life), num(r.perService), num(r.credits), num(r.bio), String(r.unsure)]) : []);
export const lineHead = ["Ligne", "Terme du métier", "Quantité", "Facteur", "kg CO2e", "Tags", "Source (lecture)"];
export const lineRow = (R, l) => [`${l.item}${l.sure === false ? " (exemple à confirmer)" : ""}${l.changed ? ` (changée : ${l.changed === "ai" ? "IA" : "personne"})` : ""}`, l.term || "", `${num(l.qty)} ${l.unit}`, `${num(l.factor)} ${l.fu}`, num(l.kg), tagWords(l.tags) || "—", `${cite(R.refs, l.src)} ${howWord(l.how)}`];

/** The report, as a neutral document model. o : { project name, date } → { title, subtitle, kind, blocks } */
export function lcaDocModel(project, R, o = {}) {
  const B = [], h1 = (t) => B.push({ type: "h1", text: t }), h2 = (t) => B.push({ type: "h2", text: t }), p = (t, style) => B.push({ type: "p", text: t, ...(style ? { style } : {}) }), list = (items) => B.push({ type: "list", items });
  const s = R.study.settings, asm = R.inv.scope.asm, c = (id) => cite(R.refs, id), U = unitIn(R);
  B.push({ type: "toc" });
  h1("1. Synthèse");
  p(`Unité fonctionnelle : ${U.one} ${asm ? `${asm.id} « ${asm.name || ""} »` : ""} — ${num(R.inv.kg, 2)} kg${U.kwh ? `, ${num(R.inv.kwh, 3)} kWh de capacité nominale` : ""}. Empreinte du berceau à la fin de vie (A1 à C4), hors phase d'utilisation : ${num(R.tot.total)} kg CO2e${U.kwh ? `, soit ${num(R.tot.perKwh)} kg CO2e par kWh` : ""} ${c("iso-14067")} ${c("en-15804")}. Les charges évitées ${U.kwh ? "par le second use et le recyclage" : "par le réemploi, la récupération d'énergie et le recyclage"} (module D) : ${num(R.tot.credits)} kg CO2e, déclarées à part.`);
  B.push(figureOf("cycle", R));
  B.push({ type: "table", head: synthHeadOf(R), rows: synthRows(R), widths: dropKwh(R, [14, 20, 8, 7, 8, 22, 9, 8]), caption: "Tableau 1 — Synthèse de l'analyse du cycle de vie, kg CO2e (GWP100, IPCC AR6)." });
  B.push(figureOf("stages", R));
  if (bioRows(R).length) { p(`Carbone biogénique (GWP-biogenic), déclaré à part comme le demande EN 15804+A2 ${c("en-15804")} : le bois a stocké ${num(R.tot.bio.stored)} kg de CO2 ; net sur le cycle, ${num(R.tot.bio.total)} kg CO2e. Il ne se soustrait pas du total fossile. EN 16485 (les règles du bois) n'a pas été lue ${c("en-16485")}.`);
    B.push({ type: "table", head: bioHead, rows: bioRows(R), widths: [22, 18, 60], caption: "Tableau 1 bis — Carbone biogénique, à part (kg CO2e)." }); }
  h1("2. Key findings & hotspots");
  B.push(figureOf("hotspots", R));
  list(R.findings.map((f) => `${f.title}${f.tags && f.tags.length ? ` [${tagWords(f.tags)}]` : ""} — ${f.text}`));
  B.push(figureOf("tags", R));
  B.push({ type: "table", head: ["#", "Hotspot", "kg CO2e", "Part", "Feu", "Tags", "Source"], rows: R.tot.hotspots.slice(0, 10).map((l, i) => [String(i + 1), l.item, num(l.kg), pct(l.share), LIGHTS[l.light].fr, tagWords(l.tags) || "—", cite(R.refs, l.src)]), widths: [4, 40, 9, 8, 15, 12, 8], caption: "Tableau 2 — Les dix lignes qui pèsent le plus." });
  if (R.ai.findings.length) { h2("Ce qu'une IA a ajouté (à valider)"); list(R.ai.findings.map((f) => `${f.title} — ${f.text}`)); }
  h1("3. Recommandations");
  B.push(figureOf("alternatives", R));
  B.push({ type: "table", head: ["Horizon", "Recommandation", `Gain ${U.per} (kg CO2e)`], rows: [...R.recos, ...R.ai.recos.map((r) => ({ ...r, title: `${r.title} (IA, à valider)` }))].map((r) => [HORIZON[r.horizon] || r.horizon, `${r.title} — ${r.text}`, r.kg ? num(r.kg) : "—"]), widths: [14, 68, 18], caption: "Tableau 3 — Recommandations, de ce qui est disponible maintenant à ce qui vient dans 2 à 3 ans." });
  h1("4. Méthode et périmètre");
  list([`Cadre : ISO 14040 ${c("iso-14040")} et ISO 14044 ${c("iso-14044")} ; empreinte carbone : ISO 14067 ${c("iso-14067")} ; étapes : modules d'information de EN 15804+A2 ${c("en-15804")} ; comptabilité de produit : GHG Protocol ${c("ghg-product")}.`,
    `Indicateur : GWP100 de l'IPCC AR6 ${c("ipcc-ar6")}, en kg CO2e. Les calculs sont en SI.`,
    `Périmètre : ${asm ? `l'assemblage ${asm.id}` : "les pièces du projet"} ; la phase d'utilisation est exclue ; une interface d'échange avec un autre produit n'est comptée que si elle est dans l'assemblage choisi.`,
    U.kwh ? `Électricité : cells « ${s.cellsGrid} », procédés des pièces « ${s.partsGrid} », assemblage « ${s.buildGrid} ». Fin de vie des cells : « ${s.eol} ». Second use : ${s.secondLife ? `${Math.round(s.slShare * 100)} % des batteries, ${Math.round(s.slSoh * 100)} % de SoH` : "non"}.` : `Électricité : procédés des pièces « ${s.partsGrid} », assemblage « ${s.buildGrid} ». Pas de batterie : ni lecture par kWh, ni seconde vie de batterie.`,
    R.inv.pack ? `Wirebonds et encapsulant : ${s.bonds ? `hypothèse — ils ne sont pas encore dans les pièces ; encapsulant « ${s.encapsulant} »` : "non comptés"}.` : U.kwh ? "Aucune cell assemblée par le produit : ni wirebonds, ni essai de fin de ligne ; une batterie achetée est une pièce." : "Le produit ne porte aucune cell.",
    "Masses lues du modèle 3D de chaque pièce ; une pièce usinée sans brut déclaré part de sa boîte englobante (exemple). Une valeur d'exemple reste marquée « à confirmer » jusqu'à ce qu'une personne l'entre ou la confirme.",
    ...(U.kwh ? [`Ce que l'Europe demandera aux batteries : l'empreinte par kWh sur la vie et un passeport ${c("eu-2023-1542")} — pour les batteries visées ; ${R.inv.kwh <= 2 ? "cette batterie est sous 2 kWh" : "au-dessus de 2 kWh, l'article 7 s'applique"}, à confirmer.`] : [])]);
  h1("5. Inventaire, étape par étape");
  for (const st of STAGES) { const ls = R.inv.lines.filter((l) => l.stage === st.id); if (!ls.length) continue;
    h2(`${st.code} — ${st.label} : ${num(R.tot.byStage[st.id])} kg CO2e`); B.push(figureOf(`stage:${st.id}`, R)); p(st.fr, "muted");
    B.push({ type: "table", head: lineHead, rows: ls.map((l) => lineRow(R, l)), widths: [30, 18, 11, 13, 8, 9, 11] }); }
  if (R.inv.notes.length) list(R.inv.notes);
  if (mobRows(R).length) { h1("6. Faire ou acheter");
    B.push(figureOf("makebuy", R));
    p(`Le produit fait, à côté de ce qu'on achèterait à sa place : les mêmes facteurs et les mêmes étapes. ${R.mob.best ? `Le plus bas par service rendu : ${R.mob.best.name} (${num(R.mob.best.perService)} kg CO2e).` : ""}`);
    B.push({ type: "table", head: mobHead, rows: mobRows(R), widths: [32, 12, 10, 12, 10, 12, 12], caption: "Tableau 4 bis — Faire ou acheter, kg CO2e (GWP100) ; module D et carbone biogénique à part." });
    list(R.mob.notCovered.map((t) => `Pas couvert : ${t}`)); }
  h1("6. Alternatives");
  B.push({ type: "table", head: ["Alternative", "Horizon", "Total (kg CO2e)", "Écart", "Écart en D", "Ce qu'elle change"], rows: R.alts.map((a) => [a.title, HORIZON[a.horizon], num(a.total), `${num(a.delta)} (${pct(a.share)})`, num(a.dCredits), a.says]), widths: [26, 11, 11, 13, 9, 30], caption: "Tableau 4 — Une chose changée à la fois, sur le même produit." });
  h1("7. Qualité des données et validation");
  const by = {}; for (const l of R.inv.lines) by[l.how || "none"] = (by[l.how || "none"] || 0) + 1;
  list([...Object.entries(by).map(([k, n]) => `${n} ligne${n > 1 ? "s" : ""} — lecture « ${howWord(k)} » : ${METHOD_HOW[k] ? METHOD_HOW[k].text : ""}`), `${R.tot.unsure} valeur${R.tot.unsure > 1 ? "s" : ""} d'exemple à confirmer.`,
    R.study.ai ? `Une réponse d'IA a été appliquée le ${String(R.study.ai.when).slice(0, 10)} (${R.study.ai.lines} ligne${R.study.ai.lines > 1 ? "s" : ""}) : ${R.study.ai.summary || ""}` : "Aucune réponse d'IA appliquée.",
    R.study.validated && R.study.validated.by ? `Validée par ${R.study.validated.by} le ${String(R.study.validated.when).slice(0, 10)}.` : "Pas encore validée par une personne."]);
  h1("8. Références");
  list(R.refs.map((r) => `[${r.n}] ${r.title} — ${r.publisher || ""}${r.year ? `, ${r.year}` : ""}${r.url ? ` — ${r.url}` : ""} (lecture : ${howWord(r.how)})`));
  return { title: `Analyse du cycle de vie — ${(project && project.name) || "projet"}`, subtitle: "DfE · bilan GES · ISO 14067 · modules EN 15804+A2 · GWP100 IPCC AR6", kind: "Rapport DfE (Design for Environment)", blocks: B, ...o };
}

/** The deck : the analysis and its main findings and recommendations, each slide with its figure. images : { cycle, stages, hotspots, tags, altNow, altLater } → { bytes, type, w, h } (made by the screen). */
export function lcaSlides(project, R, images = {}) {
  const s = (title, sub, bullets, image, box) => ({ title, sub, bullets, ...(image ? { image } : {}), ...(box ? { box } : {}) }), c = (id) => cite(R.refs, id), top = R.tot.hotspots.slice(0, 5), U = unitIn(R);
  const now = [...R.recos, ...R.ai.recos].filter((r) => r.horizon === "now"), later = [...R.recos, ...R.ai.recos].filter((r) => r.horizon === "2-3y");
  return [
    s(`Analyse du cycle de vie — ${(project && project.name) || "projet"}`, `DfE · Design for Environment — bilan GES ${U.battery ? "du module" : `pour ${U.one}`}`, [`${num(R.tot.total)} kg CO2e ${U.per} (A1 à C4)${U.kwh ? `, ${num(R.tot.perKwh)} kg CO2e par kWh` : ""}`, `Module D (${U.kwh ? "second use, recyclage" : "réemploi, recyclage"}) : ${num(R.tot.credits)} kg CO2e, à part`, ...(R.tot.bio && R.tot.bio.any ? [`Carbone biogénique stocké : ${num(R.tot.bio.stored)} kg CO2 ; net ${num(R.tot.bio.total)} kg CO2e, à part`] : []), `Méthode : ISO 14067 ${c("iso-14067")}, modules EN 15804+A2 ${c("en-15804")}, GWP100 IPCC AR6 ${c("ipcc-ar6")}`, R.study.validated && R.study.validated.by ? `Validée par ${R.study.validated.by}` : "Brouillon : pas encore validée par une personne"], images.cycle),
    s("Synthèse par étape", `kg CO2e ${U.per}`, R.synth.map((r) => `${r.stage.code} ${r.stage.label} : ${num(r.kg)}${r.share !== null ? ` (${pct(r.share)})` : " (à part)"}`), images.stages),
    s("Hotspots", "Les lignes qui pèsent le plus", top.map((l) => ({ text: `${shortOf(l)} : ${num(l.kg)} kg CO2e (${pct(l.share)})${l.tags.length ? ` — ${tagWords(l.tags)}` : ""}`, color: l.light === "red" ? "B91C1C" : undefined })), images.hotspots),
    s("Key findings", "Ce qu'on retient", R.findings.slice(0, 7).map((f) => `${f.title}${f.tags.length ? ` [${tagWords(f.tags)}]` : ""}`), images.tags),
    s("Recommandations — maintenant", "Disponibles sur le marché", now.slice(0, 7).map((r) => `${r.title}${r.kg ? ` — ${num(r.kg)} kg CO2e de moins ${U.per}` : ""}${r.by === "ai" ? " (IA, à valider)" : ""}`), images.altNow),
    s("Recommandations — dans 2 à 3 ans", "Annoncées, à suivre", later.slice(0, 7).map((r) => `${r.title}${r.kg ? ` — ${num(r.kg)} kg CO2e de moins ${U.per}` : ""}${r.by === "ai" ? " (IA, à valider)" : ""}`), images.altLater),
    ...(mobRows(R).length ? [s("Faire ou acheter", "Le produit fait et ce qu'on achèterait à sa place", R.mob.rows.map((r) => `${r.made ? "★ " : ""}${r.name} : ${num(r.perService)} kg CO2e${r.life !== 1 ? ` (durée × ${num(r.life)})` : ""}`), images.makebuy)] : []),
    s("Méthode et limites", "Ce que l'analyse couvre et ne couvre pas", [`Phase d'utilisation exclue ; ${U.one} comme unité fonctionnelle`, `${R.tot.unsure} valeurs d'exemple à confirmer : distances, énergies${U.battery ? ", wirebonds et encapsulant supposés" : " et quantités supposées"}`, "Facteurs publics typiques : l'EPD du fournisseur les remplace", "Module D déclaré à part, jamais soustrait du total"], images.cycle),
    s("Références", "Citées dans l'analyse", R.refs.slice(0, 10).map((r) => `[${r.n}] ${r.title.split(" — ")[0]} — ${r.publisher || ""} (${howWord(r.how)})`)),
  ];
}
