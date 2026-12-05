/* DynamiteOrbit.ai — the references of the Simulation, on the screens (demande de JP, 28 novembre 2026 : « a reference section to better
   understand where you have taken the mechanic of FEA (structural, thermal, fluid/CFD, etc.) »).
     feaRefsCard(focus) : the whole list, in the Help (#/help/fea, #/help/fea/<id>) — the chain of the solver step by step, each step its
                          colour and pictogram, what it does in a sentence, then its sources with how each was read ;
     feaRefsSection()   : the group « Références » at the foot of the right panel of the Simulation — the steps, their [n], a link.
   The list is analysis/fea/fea_refs.js ; the words of « how it was read » are those of the register (core/methods.js). */

import { el, icon, badge } from "../core/dom.js";
import { FEA_REF_TOPICS, FEA_REFS, FEA_REF_GAPS, feaRefNumber } from "../analysis/fea/fea_refs.js";
import { METHOD_HOW } from "../core/methods.js";

const TONE = { ok: "ok", info: "info", warn: "warn", neutral: "neutral" };
const howBadge = (how) => { const h = METHOD_HOW[how] || METHOD_HOW.none; const b = badge(h.label, TONE[h.tone] || "neutral"); b.dataset.tip = h.text; return b; };

/** The card of the Help. focus : "fea" (open everything) or the id of a reference (its group opens, the line is marked). */
export function feaRefsCard(focus = "") {
  const all = focus === "fea";
  const group = (t) => { const refs = FEA_REFS.filter((r) => r.topic === t.id), open = all || refs.some((r) => r.id === focus);
    return el("details", { class: "src-group", style: `--dom:${t.color}`, "data-fea-ref-topic": t.id, open: open ? "" : null },
      el("summary", { class: "src-group-head" }, icon(t.icon), el("div", { class: "grow" }, el("b", null, t.label), el("small", { class: "muted" }, ` — ${refs.length} source${refs.length > 1 ? "s" : ""}`))),
      el("p", { class: "small", style: { margin: ".3rem 0 .5rem" } }, t.what),
      el("ol", { class: "small", style: { paddingLeft: "1.2rem" } }, refs.map((r) => el("li", { value: feaRefNumber(r.id), id: `fea-ref-${r.id}`, "data-fea-ref": r.id, class: r.id === focus ? "lit" : null, style: { marginBottom: ".45rem" } },
        el("b", null, r.title), ` — ${r.by}${r.where ? `, ${r.where}` : ""}. `, howBadge(r.how), r.url ? [" ", el("a", { href: r.url, target: "_blank", rel: "noopener noreferrer" }, icon("external"), "ouvrir")] : null,
        el("ul", { style: { paddingLeft: "1rem", margin: ".2rem 0 0" } }, r.says.map((s) => el("li", null, s)))))));
  };
  const card = el("section", { class: "card", id: "fea", style: { marginBottom: "1rem" }, "data-fea-refs": "" }, el("h2", null, "Références de la Simulation — d'où vient sa mécanique"),
    el("p", { class: "muted" }, "Le solveur d'Orbit, étape par étape : les équations, l'élément, le maillage, le solveur, ce que l'on lit, contre quoi il est vérifié, les codes auxquels on le compare — et ce qu'il ne fait pas, à commencer par les fluides. Chaque source dit comment elle a été lue : « lu » pendant le développement, « testé » (des essais comparent l'outil à ses formules), « à vérifier », ou « non lu » — citée par sa désignation."),
    ...FEA_REF_TOPICS.map(group),
    el("div", { class: "atelier-hint warn", style: { display: "block" } }, el("b", null, "Ce que la Simulation ne fait pas, et ce qu'aucune source lue ne couvre"), el("ul", { class: "small", style: { paddingLeft: "1.1rem", margin: ".3rem 0 0" } }, FEA_REF_GAPS.map((g) => el("li", null, g)))));
  if (focus && focus !== "fea") setTimeout(() => { const n = document.getElementById(`fea-ref-${focus}`); if (n) n.scrollIntoView({ block: "center" }); }, 80);
  else if (all) setTimeout(() => card.scrollIntoView({ block: "start" }), 80);
  return card;
}

/** The group of the right panel of the Simulation : the chain in a few lines, each step with the numbers of its sources. */
export function feaRefsSection() {
  return el("div", { class: "side-section", "data-fea-refs-panel": "", "data-fold-note": `${FEA_REFS.length} sources` }, el("h3", null, "Références"),
    el("p", { class: "muted small" }, "D'où vient la mécanique de ce calcul — et ce qu'il ne fait pas (aucun écoulement, aucune CFD)."),
    ...FEA_REF_TOPICS.map((t) => el("p", { class: "small", style: { margin: ".15rem 0", borderLeft: `3px solid ${t.color}`, paddingLeft: ".4rem" } }, el("b", null, t.label), " ",
      FEA_REFS.filter((r) => r.topic === t.id).map((r) => el("a", { href: `#/help/fea/${r.id}`, "data-tip": `${r.title} — ${r.by} (${(METHOD_HOW[r.how] || METHOD_HOW.none).label})`, style: { marginRight: ".25rem" } }, `[${feaRefNumber(r.id)}]`)))),
    el("p", { class: "small" }, el("a", { href: "#/help/fea" }, icon("library"), " Toutes les références de la Simulation")));
}
