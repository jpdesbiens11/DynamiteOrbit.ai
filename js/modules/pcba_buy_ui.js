/* DynamiteOrbit.ai — PCBA screen: buying the bill of materials (JP, 5 décembre 2026 : « nomenclature non achetable »). In the classic view
   « Nomenclature » : what can be bought and how — lines with an MPN and an LCSC number, JLCPCB « basic » or « extended » — and « Rendre
   achetable » : the catalogue of parts read on their public pages (pcba/library_buy.js) fills the maker, MPN, LCSC number and JLCPCB class of
   the parts that have none, after a preview, in one undoable step ; what it cannot match is listed with why. */

import { el, btn, badge, toast, modal, table } from "../core/dom.js";
import { buyPlan, applyBuyPlan, buyCheck, BUY_PARTS, BUY_SOURCES } from "../pcba/library_buy.js";
import { ui$ } from "./pcba_steps.js";

const { section, hint } = ui$;
const JLC = { basic: ["basic", "ok", "Pièce « basic » de JLCPCB : chargée d'office sur les machines, sans frais de chargement"], extended: ["extended", "warn", "Pièce « extended » de JLCPCB : des frais de chargement par ligne (page de l'atelier)"] };
/** The JLCPCB class of a line as a badge. */
export const jlcBadge = (jlc) => (JLC[jlc] ? Object.assign(badge(JLC[jlc][0], JLC[jlc][1]), { title: JLC[jlc][2] }) : el("span", { class: "muted small" }, "—"));
const byLcsc = new Map(BUY_PARTS.map((c) => [c.lcsc, c]));
/** The JLCPCB class of a BOM line : its parts' own, else the catalogue's for its LCSC number. */
export const jlcOf = (board, line) => { const p = (board.parts || []).find((q) => line.refs.includes(q.ref) && q.jlc); return (p && p.jlc) || (byLcsc.get(line.lcsc) || {}).jlc || ""; };

/** The section « Achat » of the left panel. */
export function buySection(ctx) {
  const { board } = ctx, c = buyCheck(board, ctx.lib), plan = buyPlan(board, ctx.lib);
  const open = () => {
    const m = modal("Rendre achetable", [
      el("p", { class: "small" }, `${plan.set.length} composant(s) reçoivent un fabricant, une référence (MPN), un numéro LCSC et leur classe JLCPCB, tirés du catalogue de ${BUY_PARTS.length} pièces lues sur leurs pages publiques (${BUY_SOURCES.jlc.read}). Rien de ce qui est déjà choisi ne change.`),
      plan.set.length ? table(["Repère", "Valeur", "Fabricant", "MPN", "LCSC", "JLCPCB"], plan.set.map(({ ref, line }) => { const p = board.parts.find((q) => q.ref === ref); return [ref, (p && p.value) || "—", line.maker, line.mpn, line.lcsc, jlcBadge(line.jlc)]; })) : null,
      ...[...new Set(plan.set.map((s) => s.line).filter((l) => l.note))].map((l) => hint(`${l.lcsc} ${l.mpn} : ${l.note}`, l.jlc === "extended" ? "warn" : "")),
      plan.left.length ? el("p", { class: "hist-merge-group" }, `Restent à choisir à la main (${plan.left.length})`) : null,
      plan.left.length ? table(["Repère", "Classe", "Valeur", "Pourquoi"], plan.left.map((x) => [x.ref, x.comp, x.value || "—", x.why])) : null,
      el("div", { class: "form-actions" }, btn("Annuler", () => m.close()), btn(`Écrire ${plan.set.length} référence(s)`, () => { m.close(); ctx.update((b) => { applyBuyPlan(b, plan); }, `Carte ${board.id} : ${plan.set.length} composant(s) rendus achetables`); toast(`${plan.set.length} composant(s) rendus achetables ; ${plan.left.length} restent à choisir.`, plan.left.length ? "info" : "success", 6000); }, { primary: true, icon: "check", disabled: !plan.set.length }))], { wide: true });
  };
  return el("div", { "data-buy": "" }, section("Achat",
    el("p", { class: "small" }, `${c.counts.ok} ligne(s) sur ${c.counts.lines} achetables (MPN et LCSC) · ${c.counts.basic} basic · ${c.counts.extended} extended${c.counts.unknown ? ` · ${c.counts.unknown} sans classe JLCPCB dite` : ""}.`),
    c.counts.missing ? hint(`${c.counts.missing} ligne(s) sans MPN ou sans numéro LCSC : ${c.missing.slice(0, 10).join(", ")}${c.missing.length > 10 ? "…" : ""}. L'assembleur ne peut pas les acheter.`, "warn") : el("p", { class: "small" }, "✓ Toute la nomenclature s'achète."),
    c.counts.extended ? el("p", { class: "muted small" }, `${c.counts.extended} ligne(s) « extended » : JLCPCB facture des frais de chargement par ligne ; une pièce « basic » équivalente les évite.`) : null,
    el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Rendre achetable", open, { primary: c.counts.missing > 0, small: true, icon: "sparkle", disabled: !plan.set.length && !plan.left.length, tip: "Le catalogue de pièces lues remplit fabricant, MPN, LCSC et classe JLCPCB là où rien n'est choisi — aperçu d'abord" })),
    el("p", { class: "muted small" }, `Catalogue : ${BUY_PARTS.length} pièces lues sur leurs pages publiques JLCPCB le ${BUY_SOURCES.jlc.read} (résistances, condensateurs, ferrites, DEL, diodes, MOSFET, fusible réarmable, quartz) — la page de la pièce fait foi ; prix et stock bougent, ils ne sont pas gardés.`)));
}
