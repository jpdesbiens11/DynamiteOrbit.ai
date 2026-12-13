/* DynamiteOrbit.ai — Aide › « Les formats » (#/help/format) : the one reference of the formats, read from core/format_ref.js — every kind of
   document, grouped and coloured, with its file, what it holds and its words ; the conventions (units, axes, rot, holes, blocks, identifiers) ;
   what an import accepts, refuses and migrates ; the names reserved for the modules to come. docs/FORMAT.md says the same. */

import { el, icon } from "../core/dom.js";
import { FORMAT_GROUPS, PACKAGE_KINDS, CONVENTIONS, IMPORT_RULES, RESERVED, kindWords } from "../core/format_ref.js";

/** A text whose `words` are code : the backticks of the reference become <code>. */
const rich = (t) => String(t || "").split("`").map((x, i) => (i % 2 ? el("code", null, x) : x));
export function formatCard(open = false) {
  const kindRow = (k) => { const w = kindWords(k.dw.split("/")[0]); return el("tr", { "data-format-kind": k.dw }, el("td", null, el("code", null, k.dw)), el("td", null, el("code", null, k.file)), el("td", null, rich(k.what), w.length ? el("div", { class: "small muted" }, `Mots d'une ligne : ${w.join(", ")}`) : null), el("td", { class: "small" }, k.where)); };
  const group = (g) => el("details", { class: "src-group term-group", style: `--dom:${g.color}`, "data-format-group": g.id, open: open ? "" : null },
    el("summary", { class: "src-group-head" }, icon(g.icon), el("div", { class: "grow" }, el("b", null, g.label), el("small", null, ` · ${g.kinds.length}`))),
    el("table", { class: "data term-table" }, el("thead", null, el("tr", null, el("th", null, "Genre"), el("th", null, "Fichier"), el("th", null, "Ce qu'il porte"), el("th", null, "Où on le lit"))), el("tbody", null, g.kinds.map(kindRow))));
  const list = (title, items, id, color, ic) => el("details", { class: "src-group term-group", style: `--dom:${color}`, "data-format-group": id, open: open ? "" : null },
    el("summary", { class: "src-group-head" }, icon(ic), el("div", { class: "grow" }, el("b", null, title), el("small", null, ` · ${items.length}`))), el("ul", { class: "small" }, items.map((t) => el("li", null, rich(t)))));
  return el("section", { class: "card format-card", style: { marginBottom: "1rem" }, id: "format" }, el("h2", null, "Les formats — une seule référence"),
    el("p", { class: "muted" }, "Ce que chaque fichier de la plateforme porte, les conventions qu'ils suivent tous, et ce qu'un import fait de ce qu'on lui donne. Le .dwiz est une notation du modèle de données, sans perte : son jumeau JSON est accepté partout. Le même texte est dans docs/FORMAT.md."),
    ...FORMAT_GROUPS.map(group),
    el("details", { class: "src-group term-group", style: "--dom:#0f766e", "data-format-group": "package", open: open ? "" : null }, el("summary", { class: "src-group-head" }, icon("folder"), el("div", { class: "grow" }, el("b", null, "Les autres fichiers du paquet d'échange"), el("small", null, ` · ${PACKAGE_KINDS.length}`))),
      el("table", { class: "data term-table" }, el("tbody", null, PACKAGE_KINDS.map((k) => el("tr", null, el("td", null, el("code", null, k.dw)), el("td", null, el("code", null, k.file)), el("td", null, k.fr)))))),
    el("details", { class: "src-group term-group", style: "--dom:#475569", "data-format-group": "conventions", open: open ? "" : null }, el("summary", { class: "src-group-head" }, icon("ruler"), el("div", { class: "grow" }, el("b", null, "Les conventions"), el("small", null, ` · ${CONVENTIONS.length}`))),
      el("table", { class: "data term-table" }, el("tbody", null, CONVENTIONS.map((c) => el("tr", { "data-format-rule": c.id }, el("td", null, el("b", null, c.title)), el("td", null, rich(c.text))))))),
    list("Ce que l'import accepte", IMPORT_RULES.accepts, "accepts", "#16a34a", "check"), list("Ce que l'import refuse — et dit", IMPORT_RULES.refuses, "refuses", "#dc2626", "ban"), list("Ce que l'import met à jour", IMPORT_RULES.migrates, "migrates", "#2563eb", "refresh"),
    list("Les noms réservés aux modules à venir", RESERVED.map((r) => `${r.kind} — ${r.fr} : ${r.text}`), "reserved", "#94a3b8", "info"));
}
