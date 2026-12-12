/* DynamiteOrbit.ai — the cost of a product on paper (core/dfc.js) : a CSV (« ; », UTF-8 with its mark, as the other tables) and one document at
   the template of the documents (Word and PDF : core/docx.js, core/pdfdoc.js) — the summary first, the materials by nature, the shop time, « Acheter
   plutôt », how it was counted. Pure. */

const fr = (x) => String(x ?? "").replace(".", ",");
const q = (v) => (/[;"\n]/.test(String(v ?? "")) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ""));
const csv = (rows) => `﻿${rows.map((l) => l.map(q).join(";")).join("\r\n")}\r\n`;
export const money = (v) => (typeof v === "number" ? v.toFixed(2).replace(".", ",") : "—");
export const STATE_WORDS = { typed: "tapé", example: "à confirmer", none: "sans prix" };
const hm = (m) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;

/** The cost as a CSV : one row per line, then the totals. */
export function costCsv(C) {
  return csv([["Nature", "Article", "Quantité", "Prix unitaire", "État du prix", "Source", "Coût"],
    ...C.groups.flatMap((g) => g.lines.map((l) => [g.label, l.what, `${fr(l.qty)}${l.unit ? ` ${l.unit}` : ""}`, money(l.price), STATE_WORDS[l.state], l.note ? [l.note.source, l.note.at].filter(Boolean).join(", ") : "", money(l.cost)])),
    ["Matières, total", "", "", "", "", "", money(C.materials.total)], ["Matières, par exemplaire", "", "", "", "", "", money(C.materials.perCopy)],
    ["Temps d'atelier (d'usage)", hm(C.time.minutes), "", "", "", "", C.labour ? money(C.labour.total) : ""],
    ...(C.buy ? [["Acheter plutôt", C.buy.source || "", "", money(C.buy.price), C.buy.sure === false ? "à confirmer" : "tapé", C.buy.at || "", money(C.buy.diff)]] : [])]);
}
/** The summary in one sentence. */
export function costSay(C) {
  const parts = [`Matières : ${money(C.materials.total)}${C.copies > 1 ? ` pour ${C.copies} exemplaires, ${money(C.materials.perCopy)} chacun` : ""}`];
  if (C.materials.missing.length) parts.push(`${C.materials.missing.length} ligne(s) sans prix`);
  parts.push(`temps d'atelier estimé ${hm(C.time.perCopy)} par exemplaire${C.labour ? `, ${money(C.labour.perCopy)} au taux tapé` : ""}`);
  if (C.buy) parts.push(C.buy.cheaper === "make" ? `le faire coûte ${money(-C.buy.diff)} de moins que l'acheter` : C.buy.cheaper === "buy" ? `l'acheter coûte ${money(C.buy.diff)} de moins que le faire` : "le faire et l'acheter coûtent pareil");
  return `${parts.join(" ; ")}.`;
}
/** The document (Word and PDF). */
export function costReport(C, o = {}) {
  const blocks = [
    { type: "p", text: costSay(C) },
    ...(C.buy && C.buy.partial ? [{ type: "p", style: "warn", text: "La comparaison est partielle : une ligne sans prix ou un temps non valorisé n'y compte pas." }] : []),
    ...C.groups.flatMap((g) => [{ type: "h2", text: `${g.label} (${g.en})` },
      { type: "table", head: ["Article", "Qté", "Prix unitaire", "État", "Coût"], widths: [46, 12, 14, 14, 14], rows: g.lines.map((l) => [l.what, `${fr(l.qty)}${l.unit ? ` ${l.unit}` : ""}`, money(l.price), STATE_WORDS[l.state], money(l.cost)]) },
      { type: "p", text: `Sous-total : ${money(g.total)}.` }]),
    { type: "h2", text: "Temps d'atelier (estimé d'usage)" },
    { type: "table", head: ["Ce qui se fait", "Minutes"], widths: [80, 20], rows: C.time.rows.map(([w, m]) => [w, String(m)]) },
    { type: "p", text: `${hm(C.time.minutes)} pour la commande, ${hm(C.time.perCopy)} par exemplaire${C.labour ? ` — ${money(C.labour.total)} au taux de ${money(C.labour.rate)} de l'heure` : " — non valorisé (aucun taux tapé)"}.` },
    ...(C.buy ? [{ type: "h2", text: "Acheter plutôt (make or buy)" }, { type: "kv", rows: [["Le produit du commerce", `${money(C.buy.price)}${C.buy.sure === false ? " (à confirmer)" : ""}`], ["Sa source", [C.buy.source, C.buy.at, C.buy.how].filter(Boolean).join(" — ") || "—"], ["Le faire, par exemplaire", money(C.buy.make)], ["Écart (faire − acheter)", money(C.buy.diff)]] }] : []),
    { type: "h2", text: "Comment le coût est compté" }, { type: "list", items: C.notes },
  ];
  return { title: o.title || "Coût de revient", subtitle: "Design for Cost", subject: "Coût des matières, temps d'atelier, faire ou acheter", kind: "Coût de revient", date: o.date || new Date(0), reference: o.reference || "", blocks };
}
