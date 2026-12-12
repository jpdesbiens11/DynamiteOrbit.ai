/* DynamiteOrbit.ai — the cut list and the shopping list on paper : two CSV (« ; », UTF-8 with its mark, as the other tables of the tool) and
   one document at the template of the documents (Word and PDF : core/docx.js, core/pdfdoc.js) — the cut list, then what to buy, the offcut
   said, the hardware in packs, the prices the person typed, and how the list was made. Pure : the rows of core/wood_lists.js. */

const fr = (x) => String(x ?? "").replace(".", ",");
const q = (v) => (/[;"\n]/.test(String(v ?? "")) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ""));
const csv = (rows) => `﻿${rows.map((l) => l.map(q).join(";")).join("\r\n")}\r\n`;
const money = (v) => (typeof v === "number" ? v.toFixed(2).replace(".", ",") : "");

/** The cut list as a CSV. */
export const cutCsv = (cut) => csv([["Pièce", "Nom", "Qté", "Épaisseur (mm)", "Largeur (mm)", "Longueur (mm)", "Fil", "Matière", "Dans", "Trait (mm)"],
  ...cut.rows.map((r) => [r.id, r.name, r.qty, fr(r.t), fr(r.w), fr(r.L), r.grain, r.material, r.stock, fr(r.kerf)])]);
/** The shopping list as a CSV. */
export const shopCsv = (shop) => csv([["Rayon", "Article", "Quantité", "Chute", "Prix unitaire (tapé)", "Coût"],
  ...shop.lines.map((l) => [aisleSay(l), l.what, `${fr(l.qty)}${l.unit ? ` ${l.unit}` : ""}`, l.offcut ? l.offcut.map((o) => (l.kind === "sheet" ? `${o} %` : `${fr(o)} mm`)).join(" · ") : "", money(l.price), money(l.cost)]),
  ["Total des prix tapés", "", "", "", "", money(shop.total)]]);
/** The aisle of a line of the shopping list : the lumber and the sheets are the wood of the store ; the hardware says its aisle (core/wood_lists.js). */
export const aisleSay = (l) => (l.kind === "hardware" ? l.aisleSay || "Quincaillerie du bois" : l.kind === "finish" ? l.aisleSay || "Peinture et finition" : "Bois du magasin");

/** The document (Word and PDF). o : { title, copies, date } */
export function woodListsDoc(L, o = {}) {
  const { cut, shop } = L, n = cut.copies;
  const blocks = [
    { type: "p", text: `${cut.rows.length} pièce${cut.rows.length > 1 ? "s" : ""} de bois à couper${n > 1 ? `, pour ${n} exemplaires` : ""} ; ${shop.lines.filter((l) => l.kind === "lumber" || l.kind === "sheet" || l.kind === "hardwood").length} ligne${shop.lines.length > 1 ? "s" : ""} de bois, ${(shop.finish || []).length} de finition et ${shop.hardware.length} de quincaillerie à acheter.` },
    { type: "h2", text: "Liste de débit (cut list)" },
    { type: "table", head: ["Pièce", "Qté", "Ép. × larg. × long. (mm)", "Fil", "Dans"], widths: [24, 8, 24, 12, 32], rows: cut.rows.map((r) => [`${r.id} — ${r.name}`, String(r.qty), `${fr(r.t)} × ${fr(r.w)} × ${fr(r.L)}`, r.grain, r.stock]) },
    ...(cut.skipped.length ? [{ type: "p", style: "warn", text: `Pas dans la liste : ${cut.skipped.map((s) => `${s.id} (${s.why})`).join(" ; ")}.` }] : []),
    { type: "h2", text: "Liste d'achat (shopping list)" },
    { type: "table", head: ["Rayon", "Article", "Qté", "Chute", "Prix tapé", "Coût"], widths: [16, 36, 7, 17, 12, 12], rows: shop.lines.map((l) => [aisleSay(l), l.what, `${fr(l.qty)}${l.unit ? ` ${l.unit}` : ""}`, l.offcut ? l.offcut.map((x) => (l.kind === "sheet" ? `${x} %` : `${fr(x)} mm`)).join(" · ") : "—", money(l.price) || "—", money(l.cost) || "—"]) },
    { type: "p", text: shop.missing.length ? `Total des prix tapés : ${money(shop.total)} — ${shop.missing.length} ligne${shop.missing.length > 1 ? "s" : ""} sans prix.` : `Total : ${money(shop.total)}.` },
    ...(shop.odd.length ? [{ type: "p", style: "warn", text: `À trouver autrement : ${shop.odd.map((r) => `${r.id} (${r.stock})`).join(" ; ")}.` }] : []),
    ...[...shop.lumber.flatMap((P) => P.tooLong.map((p) => `${p.id} : ${fr(p.L)} mm, plus long que le ${P.name.replace("x", " × ")} vendu`)), ...shop.sheets.flatMap((P) => P.tooBig.map((p) => `${p.id} : plus grand qu'une feuille de 4 × 8 pi`))]
      .map((t) => ({ type: "p", style: "warn", text: t })),
    { type: "h2", text: "Comment la liste est faite" },
    { type: "list", items: shop.notes },
  ];
  return { title: o.title || "Liste de débit et liste d'achat", subtitle: "Cut list and shopping list", subject: "Bois et quincaillerie à acheter", kind: "Liste d'achat", date: o.date || new Date(0), reference: o.reference || "", blocks };
}
