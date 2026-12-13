/* DynamiteOrbit.ai — the three screens of the programme share one tile of Produit (core/app.js NAV, `also`) and pass the hand by their tabs :
   Cadre (the program charter, #/program), Sources (what the project has read, #/sources), Lots (the work packages, #/lots). The tabs sit at the
   head of the centre, as the tabs of the DFE. */

import { el, icon } from "../core/dom.js";
import { app } from "../core/app.js";

export const PROGRAM_TABS = [
  { key: "program", label: "Cadre", icon: "flag", tip: "Le cadre de programme : coût cible, volumes, procédés, normes, délai, budgets" },
  { key: "sources", label: "Sources", icon: "library", tip: "La bibliothèque de sources du projet : ce qu'il a lu, qui, quand, ce qui la cite" },
  { key: "lots", label: "Lots", icon: "branch", tip: "Les lots de travail : chacun ses artéfacts, ses skills, sa tranche, ses critères, son responsable" },
];
/** The row of tabs ; `on` : the key of the screen shown ; `only` : the keys shown (d'office, the screens registered). */
export function programTabs(on, only = PROGRAM_TABS.map((t) => t.key).filter((k) => app.modules.has(k))) {
  return el("nav", { class: "program-tabs", role: "tablist", "aria-label": "Programme" }, PROGRAM_TABS.filter((t) => only.includes(t.key)).map((t) =>
    el("a", { href: `#/${t.key}`, role: "tab", "aria-selected": t.key === on ? "true" : "false", class: t.key === on ? "on" : "", "data-tip": t.tip, "data-program-tab": t.key }, icon(t.icon), ` ${t.label}`)));
}
