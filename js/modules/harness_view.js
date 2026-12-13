/* DynamiteOrbit.ai — Harnais, the right panel and the sheet : what the harness is worth (the diameter, the bend radius asked and the length of
   each segment ; the cut length of each wire), the guide, and what comes out — the wire list (CSV, Word, PDF), the bill of materials of the
   harness (CSV), the formboard (the drawing of the harness, in Dessins). Every file through download(), with the mark. */

import { el, btn, toast, fmt, download, table, icon } from "../core/dom.js";
import { docMeta } from "../core/app.js";
import { store } from "../core/store.js";
import { guideBox } from "../core/guide.js";
import { docx } from "../core/docx.js";
import { pdfDoc } from "../core/pdfdoc.js";
import { SvgSheet } from "../draw/svg.js";
import { PAPER } from "../draw/part_drawing.js";
import { composeFormboard } from "../draw/formboard.js";
import { svgNode } from "./drawings.js";
import { tidyHarness, routeFacts, harnessChecks } from "../core/harness.js";
import { wireRows, bomRows, wireCsv, bomCsv, harnessDoc } from "../core/harness_doc.js";
import { tieSpacing, HARNESS_SOURCES } from "../core/harness_data.js";
import { matingChecks, UNPLUG } from "../core/harness_mating.js";
import { LIBRARY } from "../pcba/library.js";

const fr = (x, d = 1) => fmt(x, d), DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
/** The formboard of a harness, as the sheet Dessins draws (a preview : Dessins makes its PDF). */
export function flatSheet(spec, project) {
  const [W, H] = PAPER.TABLOID, s = new SvgSheet({ width: W, height: H, title: spec.id });
  try { composeFormboard(s, { spec, project, opts: { date: new Date().toISOString().slice(0, 10), units: undefined } }); return svgNode(s.toString(0)); }
  catch (e) { return el("p", { class: "form-error" }, `Plan à plat : ${e.message}`); }
}
/** The right panel of the studio. o : { follow () } */
export function harnessRight(id, o = {}) {
  const spec = store.part(id), d = tidyHarness(spec.harness), F = routeFacts(d), W = wireRows(d), B = bomRows(d, store.parts, { project: store.project, lib: LIBRARY }), base = `${spec.id}_${(spec.name || "harnais").replace(/[^\w-]+/g, "_")}`;
  const head = el("div", { class: "side-head" }, el("h2", null, "Ce qu'il vaut"), el("a", { class: "btn btn-small", href: `#/parts/${encodeURIComponent(id)}`, "data-tip": "Ouvrir dans le studio de pièce : DFx, variantes, révision" }, icon("part")));
  const body = el("div", { class: "side-scroll" });
  body.append(el("div", { class: "side-section", "data-fold-note": `${fr(F.total)} mm` }, el("h3", null, "Segments"),
    table(["", "Ø", "R mini", "Long.", "Colliers"], [...F.segs].map(([sid, f]) => [sid, fr(f.D, 1), `${fr(f.R)}${f.tight.length ? " ⚠" : ""}`, fr(f.length, 0), `/${fr(tieSpacing(f.D), 0)}`])),
    el("p", { class: "muted", style: { fontSize: ".76rem" } }, "En mm : diamètre du toron, rayon de courbure minimal, longueur le long du toron, un collier au moins tous les…"),
    el("p", { class: "muted", style: { fontSize: ".76rem" } }, `Rayon : ${F.bend.ratio} × le diamètre du toron au moins, ${F.bend.best} × de préférence ; colliers selon le diamètre — NASA-STD-8739.4A, tableaux 7-1 et 9-1 (lus). Diamètre : √(Σ d² / ${fr(d.fill, 2)}), d'usage.`)));
  body.append(el("div", { class: "side-section", "data-fold-note": String(W.length) }, el("h3", null, "Liste des fils"),
    table(["Fil", "De → à", "AWG", "Coul.", "Coupe"], W.map((r) => [r.id, `${r.from} → ${r.to}`, String(r.awg), r.color, r.length === null ? "—" : fr(r.length, 0)])),
    el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } },
      btn("Liste des fils (CSV)", () => download(`${base}_wire_list.csv`, wireCsv(W), "text/csv"), { small: true, icon: "download", tip: "La liste des fils (from-to) en CSV : un tableur, l'outil du fabricant de harnais" }),
      btn("Word", () => { try { download(`${base}_wire_list.docx`, docx({ ...harnessDoc(spec, store.project, { date: new Date() }), ...docMeta() }), DOCX); } catch (e) { toast(`Word : ${e.message}`, "error"); } }, { small: true, icon: "download", tip: "Liste des fils et nomenclature en Word (.docx), au gabarit des documents" }),
      btn("PDF", () => { try { download(`${base}_wire_list.pdf`, pdfDoc({ ...harnessDoc(spec, store.project, { date: new Date() }), ...docMeta() }), "application/pdf"); } catch (e) { toast(`PDF : ${e.message}`, "error"); } }, { small: true, icon: "pdf", tip: "Liste des fils et nomenclature en PDF, au gabarit des documents" }))));
  body.append(el("div", { class: "side-section", "data-fold-note": String(B.length) }, el("h3", null, "Nomenclature du harnais"),
    table(["Article", "Qté"], B.map((r) => [r.name, `${r.unit === "mm" ? fr(r.qty, 0) : r.qty} ${r.unit}`])),
    el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } }, btn("Nomenclature (CSV)", () => download(`${base}_bom.csv`, bomCsv(B), "text/csv"), { small: true, icon: "download", tip: "Boîtiers, contacts, fil par section et couleur, gaines, colliers, repères" }),
      el("a", { class: "btn btn-small", href: `#/drawings/${encodeURIComponent(id)}`, "data-tip": "Le plan à plat (formboard) dans Dessins : sa feuille, son PDF vectoriel" }, icon("drawing"), "Plan à plat (Dessins)"))));
  const G = [...harnessChecks(d, store.project, { attached: !!d.asm }), ...matingChecks(d, store.project, LIBRARY, { access: o.access || [] })];
  body.append(el("div", { class: "side-section" }, el("h3", null, "Guide"), guideBox(G, { title: "Ce harnais", quiet: "Dans les règles : broches, nets, boîtiers branchés, rayons, portées, courants.", max: 10 }) || el("span"),
    d.asm ? btn("Suivre l'assemblage", () => o.follow && o.follow(), { small: true, icon: "refresh" }) : null));
  body.append(el("div", { class: "side-section" }, el("h3", null, "D'où viennent les nombres"), el("ul", { class: "small" }, Object.values(HARNESS_SOURCES).map((s) => el("li", null, s.url ? el("a", { href: s.url, target: "_blank", rel: "noopener" }, s.title) : el("b", null, s.title), ` — ${s.says}`))),
    el("p", { class: "muted", style: { fontSize: ".76rem" } }, "IPC/WHMA-A-620, la norme du métier, n'est pas lue : rien ici n'en vient. La fiche du fil, du contact et du boîtier fait foi."),
    el("p", { class: "muted", style: { fontSize: ".76rem" } }, `Accès pour débrancher (HRN-15) : ${UNPLUG.basis}`)));
  return [head, body];
}
