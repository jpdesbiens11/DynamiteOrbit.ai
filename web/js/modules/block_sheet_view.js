/* DynamiteOrbit.ai — Help: the sheet of each block template of a board, written from its code (pcba/block_sheet.js) — its ports and their
   direction, the net each one joins by default, the pins of the microcontroller it offers, its parameters with their range and the values it
   offers, the parts it lays. The same lines go to an AI with a board (boardAiHelp). Grouped by what the block does, a colour per group. */

import { el, icon, badge } from "../core/dom.js";
import { BLOCK_CATEGORIES } from "../pcba/blocks.js";
import { allSheets } from "../pcba/block_sheet.js";

const CAT = { Raccorder: ["#64748b", "link"], "Protéger": ["#b45309", "lock"], Alimenter: ["#d6453d", "power"], Calculer: ["#7c3aed", "chip"], Mesurer: ["#2563eb", "sensor"], Commander: ["#ea580c", "bolt"], Communiquer: ["#0891b2", "cloud"], Signaler: ["#16a34a", "star"], Tester: ["#475569", "check"] };
const DIR = { power_in: "alimentation entrante", power_out: "alimentation sortante", gnd: "masse", in: "entrée", out: "sortie", bidir: "bidirectionnel", passive: "passif" };
const range = (p) => (p.text ? "texte" : p.options ? p.options.map((o, i) => (p.labels ? `${o} (${p.labels[i]})` : String(o))).join(" · ") : p.min !== null && p.max !== null ? `${p.min} à ${p.max}` : "—");

/** The card of the Help page (#/help/blocs). */
export function blockSheetsCard(open = false) {
  const sheets = allSheets();
  const one = (s) => el("details", { class: "src-group", "data-block-sheet": s.id, style: `--dom:${(CAT[s.category] || ["#64748b"])[0]}` },
    el("summary", { class: "src-group-head" }, icon((CAT[s.category] || [0, "chip"])[1]), el("b", null, ` ${s.id}`), ` — ${s.name} `, badge(`${s.ports.filter((p) => !p.lazy).length} ports`, "neutral")),
    el("p", { class: "small" }, s.desc),
    el("table", { class: "data" }, el("thead", null, el("tr", null, el("th", null, "Port"), el("th", null, "Sens"), el("th", null, "Net d'office"))),
      el("tbody", null, s.ports.filter((p) => !p.lazy).map((p) => el("tr", null, el("td", null, el("code", null, p.name)), el("td", null, DIR[p.dir] || p.dir), el("td", null, el("code", null, p.suggest), p.pool ? " (le suivant libre de la série)" : ""))))),
    s.ports.some((p) => p.lazy) ? el("p", { class: "small" }, "Broches offertes aux autres blocs (une broche ne rejoint un net que si un autre bloc l'amène) : ", ...s.ports.filter((p) => p.lazy).flatMap((p, i) => [i ? ", " : "", el("code", null, p.name), ` (${p.pin.replace(/^U\./, "")})`])) : null,
    s.params.length ? el("table", { class: "data" }, el("thead", null, el("tr", null, el("th", null, "Paramètre"), el("th", null, "Ce que c'est"), el("th", null, "D'office"), el("th", null, "Tenu"))),
      el("tbody", null, s.params.map((p) => el("tr", null, el("td", null, el("code", null, p.key)), el("td", null, p.label), el("td", null, `${p.default}${p.unit ? ` ${p.unit}` : ""}`), el("td", null, range(p)))))) : el("p", { class: "muted small" }, "Aucun paramètre."),
    el("p", { class: "muted small" }, `Composants posés (avec ses paramètres d'office) : ${s.parts.map((p) => `${p.id} ${p.comp}`).join(" · ")}`));
  return el("section", { class: "card", style: { marginBottom: "1rem" }, id: "blocs", "data-block-sheets": "" }, el("h2", null, "Blocs de carte — la fiche de chaque gabarit"),
    el("p", { class: "muted" }, `Les ${sheets.length} gabarits du PCBA, lus dans leur code : leurs ports (ce que « connect » peut nommer — un autre nom est refusé à l'import, avec le plus proche proposé), leurs paramètres (une valeur hors de la plage ou des choix n'est pas tenue telle quelle, et le guide le dit) et les composants qu'ils posent. Les mêmes lignes partent vers une IA avec une carte.`),
    ...BLOCK_CATEGORIES.map((c) => { const list = sheets.filter((s) => s.category === c); return list.length ? el("details", { class: "src-group", open: open ? "" : null, style: `--dom:${(CAT[c] || ["#64748b"])[0]}` }, el("summary", { class: "src-group-head" }, icon((CAT[c] || [0, "chip"])[1]), ` ${c} `, badge(String(list.length), "neutral")), ...list.map(one)) : null; }));
}
