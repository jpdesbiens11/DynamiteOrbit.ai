/* DynamiteOrbit.ai — the documents of a wire harness, as its makers write them : the wire list (from-to : each wire, its two ends, its gauge,
   its colour, its net, its length), the bill of materials of the harness (connectors, contacts, wire by gauge and colour, coverings,
   ties, markers), and the layout of the formboard — the harness laid flat on the board it is built on, each branch at its true length.
   The same rows feed the screen, the CSV, the Word and PDF documents and the drawing (draw/formboard.js). Pure. */

import { tidyHarness, routeFacts, segmentDiameters, wirePath, pinOf, tieCount } from "./harness.js";
import { colorOf, COVERINGS, SUNDRIES, AMPACITY_60C, awgArea, wireOD, SERVICE, FERRULE } from "./harness_data.js";
import { pluggedState } from "./harness_mating.js";
import { LIBRARY } from "../pcba/library.js";

const live = (xs) => (xs || []).filter((x) => x && !x.off), r0 = (x) => Math.round(x), fr = (x, d = 1) => String(Math.round(x * 10 ** d) / 10 ** d).replace(".", ",");
const endName = (def, id) => { const e = def.ends.find((x) => x.id === id); return e ? e.label || e.id : id; };
/** The wire list : one row per live wire. → [{ id, from, fromEnd, to, toEnd, awg, area, color, colorName, net, length, segs, od, amps }] */
export function wireRows(rawDef) {
  const def = tidyHarness(rawDef), F = routeFacts(def);
  return live(def.wires).map((w) => { const a = pinOf(w.from), b = pinOf(w.to), c = colorOf(w.color), f = F.wires.get(w.id) || {};
    return { id: w.id, from: w.from, fromEnd: `${endName(def, a.end)} · ${a.pin}`, to: w.to, toEnd: `${endName(def, b.end)} · ${b.pin}`, awg: w.awg, area: Math.round(awgArea(w.awg) * 1000) / 1000,
      color: String(w.color || "").toUpperCase(), colorName: c.main ? `${c.main.fr}${c.stripe ? ` / ${c.stripe.fr.toLowerCase()}` : ""}` : "—", net: w.net || "", length: f.length ?? null, segs: (f.segs || []).join(" › "), od: wireOD(w), amps: Number(w.amps) || null, ampacity: AMPACITY_60C[w.awg] ?? null }; });
}
/** The bill of materials of the harness, in the order its maker buys : connectors, contacts, wire by gauge and colour (cut lengths summed,
    rounded up to the 10 mm), coverings by length, ties, markers. parts : the project's parts (the housings named by the ends) ; o : { project, lib } —
    with the project, an end that lands on a screw terminal of a board (no housing : pluggedState « ferrule ») takes no housing and no contact,
    but one insulated ferrule per wire (HRN-12). */
export function bomRows(rawDef, parts = [], o = {}) {
  const def = tidyHarness(rawDef), F = routeFacts(def), rows = [], wires = live(def.wires), fer = ferruleEnds(def, o.project, o.lib), ends = live(def.ends).filter((e) => !fer.has(e.id));
  const conn = new Map();
  for (const e of ends) { const p = e.part && parts.find((x) => x.id === e.part), k = e.part || `${e.label || e.id}`; const r = conn.get(k) || { item: "connector", ref: e.part || "—", name: p ? p.name : `Boîtier ${e.label || e.id} (${e.poles} pôles) — à choisir`, en: p ? p.name : `Housing ${e.label || e.id}, ${e.poles} way — to be chosen`, qty: 0, unit: "pc", where: [] }; r.qty++; r.where.push(e.label || e.id); conn.set(k, r); }
  rows.push(...[...conn.values()].map((r) => ({ ...r, where: r.where.join(", ") })));
  /* the crimp contacts : those of the series of each housing the tool made (one per wire end landing in it, core/board_mating.js), the rest of the series to choose ; a ferrule on a screw terminal */
  const byEnd = new Map(), ser = new Map(); let rest = 0;
  for (const w of wires) for (const side of [w.from, w.to]) { const id = pinOf(side).end; byEnd.set(id, (byEnd.get(id) || 0) + 1); }
  for (const e of ends) { const n = byEnd.get(e.id) || 0, p = e.part && parts.find((x) => x.id === e.part), L = p && p.library && p.library.mating ? p.library : null;
    if (!n) continue; if (!L) { rest += n; continue; } const k = L.ref, r = ser.get(k) || { item: "contact", ref: `${k}-contact`, name: `${SUNDRIES.contact.label} (${SUNDRIES.contact.fr.toLowerCase()}) ${L.maker} ${L.series} — la référence et la section de fil sur la fiche de la série`, en: `${SUNDRIES.contact.label}, ${L.maker} ${L.series}`, qty: 0, unit: "pc", where: [] }; r.qty += n; r.where.push(e.label || e.id); ser.set(k, r); }
  rows.push(...[...ser.values()].map((r) => ({ ...r, where: r.where.join(", ") })));
  /* the ferrules : one per wire end on a screw terminal, by gauge */
  const byGauge = new Map();
  for (const w of wires) for (const side of [w.from, w.to]) { const id = pinOf(side).end; if (!fer.has(id)) continue; const A = awgArea(w.awg), mm = fr(A, 2), st = FERRULE.strip(A);
    const r = byGauge.get(w.awg) || { item: "ferrule", ref: `FERRULE-AWG${w.awg}`, name: `${SUNDRIES.ferrule.fr} (${SUNDRIES.ferrule.label.toLowerCase()}) pour fil AWG ${w.awg} (${mm} mm²) — longueur dénudée ${st} mm, d'usage ; la fiche du bornier fait foi`, en: `${SUNDRIES.ferrule.label}, AWG ${w.awg} (${Math.round(A * 100) / 100} mm²) — strip ${st} mm (typical)`, qty: 0, unit: "pc", where: [] };
    r.qty++; const lab = endName(def, id); if (!r.where.includes(lab)) r.where.push(lab); byGauge.set(w.awg, r); }
  rows.push(...[...byGauge.values()].map((r) => ({ ...r, where: `${r.where.join(", ")} — un par fil, sur bornier à vis` })));
  if (rest) rows.push({ item: "contact", ref: "—", name: `${SUNDRIES.contact.label} (${SUNDRIES.contact.fr.toLowerCase()}) — celui de la série de chaque boîtier`, en: `${SUNDRIES.contact.label}, of the series of each housing`, qty: rest, unit: "pc", where: "un par bout de fil" });
  const byWire = new Map();
  for (const w of wires) { const k = `${w.awg}|${String(w.color || "").toUpperCase()}`, L = (F.wires.get(w.id) || {}).length || 0, r = byWire.get(k) || { item: "wire", ref: `AWG${w.awg}-${String(w.color || "").toUpperCase()}`, name: `Fil AWG ${w.awg} (${fr(awgArea(w.awg), 3)} mm²), ${colorOf(w.color).main ? colorOf(w.color).main.label.toLowerCase() : "couleur à choisir"}${colorOf(w.color).stripe ? ` / ${colorOf(w.color).stripe.label.toLowerCase()}` : ""}`, en: `Wire AWG ${w.awg} (${Math.round(awgArea(w.awg) * 1000) / 1000} mm²), ${colorOf(w.color).main ? colorOf(w.color).main.label.toLowerCase() : "colour TBD"}${colorOf(w.color).stripe ? ` / ${colorOf(w.color).stripe.label.toLowerCase()}` : ""}`, qty: 0, unit: "mm", where: [] }; r.qty += L; r.where.push(w.id); byWire.set(k, r); }
  rows.push(...[...byWire.values()].map((r) => ({ ...r, qty: Math.ceil(r.qty / 10) * 10, where: r.where.join(", ") })));
  const dia = segmentDiameters(def);
  for (const c of live(def.coverings)) { const K = COVERINGS[c.kind] || COVERINGS.sleeve, L = c.segs.reduce((a, s) => a + ((F.segs.get(s) || {}).length || 0), 0), D = Math.max(...c.segs.map((s) => (dia.get(s) || { core: 0 }).core), 0);
    rows.push({ item: "covering", ref: c.id, name: `${K.label} (${K.fr.toLowerCase()}) pour un toron de ${fr(D)} mm`, en: `${K.label}, for a ${Math.round(D * 10) / 10} mm bundle`, qty: Math.ceil(L / 10) * 10, unit: "mm", where: c.segs.join(", ") }); }
  rows.push({ item: "tie", ref: "—", name: `${SUNDRIES.tie.label} (${SUNDRIES.tie.fr.toLowerCase()}) — espacés selon le diamètre du toron, NASA-STD-8739.4A tableau 9-1`, en: `${SUNDRIES.tie.label}, spaced per NASA-STD-8739.4A Table 9-1`, qty: tieCount(def), unit: "pc", where: "le long des segments, un de chaque côté d'un embranchement" });
  rows.push({ item: "marker", ref: "—", name: `${SUNDRIES.marker.label} (${SUNDRIES.marker.fr.toLowerCase()}) — le repère du fil à chaque bout`, en: `${SUNDRIES.marker.label}, wire number at each end`, qty: wires.length * 2, unit: "pc", where: "à 20 mm du contact (d'usage)" });
  return rows;
}
/** The ends of a harness that land on a screw terminal of a board : no housing, a ferrule on each wire (pluggedState « ferrule »). → Set(end id) */
export function ferruleEnds(rawDef, project, lib = LIBRARY) {
  if (!project) return new Set();
  return new Set(pluggedState(rawDef, project, lib || LIBRARY).filter((s) => s.state === "ferrule").map((s) => s.end));
}
const q = (v) => (/[;"\n]/.test(String(v ?? "")) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? ""));
/** The wire list as a CSV (« ; », UTF-8 with its mark, as the other tables of the tool). */
export const wireCsv = (rows) => `﻿${[["Fil", "De", "Bout", "À", "Bout", "AWG", "Section (mm²)", "Couleur", "Net", "Longueur coupée (mm)", "Segments", "Ø isolé (mm)", "Courant (A)"], ...rows.map((r) => [r.id, r.from, r.fromEnd, r.to, r.toEnd, r.awg, fr(r.area, 3), r.color, r.net, r.length === null ? "" : fr(r.length), r.segs, fr(r.od, 2), r.amps ?? ""])].map((l) => l.map(q).join(";")).join("\r\n")}\r\n`;
/** The bill of materials as a CSV. */
export const bomCsv = (rows) => `﻿${[["Article", "Réf.", "Désignation", "Qté", "Unité", "Où"], ...rows.map((r) => [r.item, r.ref, r.name, r.qty, r.unit, r.where])].map((l) => l.map(q).join(";")).join("\r\n")}\r\n`;

/** The document of a harness (Word and PDF, at the template of the documents) : what it is, the wire list, the bill of materials, what the numbers come from. */
export function harnessDoc(spec, project, o = {}) {
  const def = tidyHarness(spec.harness), W = wireRows(def), B = bomRows(def, (project && project.parts) || [], { project }), F = routeFacts(def);
  return { title: `Harnais ${spec.id} — ${spec.name || ""}`.trim(), subtitle: "Wire list and harness bill of materials", subject: "Liste des fils et nomenclature du harnais", kind: "Liste des fils", date: o.date || new Date(0), reference: spec.id,
    blocks: [{ type: "p", text: `${spec.function || ""}. ${W.length} fil${W.length > 1 ? "s" : ""}, ${live(def.segments).length} segment${live(def.segments).length > 1 ? "s" : ""}, ${fr(F.total)} mm de toron. Longueur coupée d'un fil : son chemin le long du toron, plus ${fr(def.service ?? SERVICE, 0)} mm de réserve à chaque bout.` },
      { type: "h2", text: "Liste des fils (from-to)" },
      { type: "table", head: ["Fil", "De", "À", "AWG", "Couleur", "Net", "Longueur (mm)"], widths: [8, 22, 22, 8, 12, 16, 12], rows: W.map((r) => [r.id, r.fromEnd, r.toEnd, String(r.awg), r.color, r.net || "—", r.length === null ? "—" : String(r.length)]) },
      { type: "h2", text: "Nomenclature du harnais" },
      { type: "table", head: ["Article", "Désignation", "Qté", "Unité", "Où"], widths: [12, 46, 10, 8, 24], rows: B.map((r) => [r.item, r.name, String(r.qty), r.unit, r.where]) },
      { type: "h2", text: "D'où viennent les nombres" },
      { type: "list", items: ["Diamètre du conducteur et section : formule de l'AWG ; intensité admissible : colonne 60 °C du tableau de la page « American wire gauge » (Wikipedia, lue) — un fil seul, à l'air ; un toron chauffe davantage, aucun déclassement n'est compté.",
        `Rayon de courbure : ${F.bend.ratio} × le diamètre du toron au moins, ${F.bend.best} × de préférence ; espacement des colliers : NASA-STD-8739.4A, tableaux 7-1 et 9-1 (lus).`,
        "Épaisseur d'isolant, remplissage du toron, réserve aux bouts, portée entre supports : valeurs d'usage. IPC/WHMA-A-620 n'est pas lue. La fiche du fil, du contact et du boîtier fait foi.",
        ...(B.some((r) => r.item === "ferrule") ? [`Embouts sur bornier à vis : ${FERRULE.basis}`] : [])] }] };
}

/** The formboard : the harness laid flat. The longest branch from the first end is the trunk, along X ; every other branch leaves where it
    joins, at ±45° by turns, each segment at its true length (its centre line). → { nodes: Map(id → { x, y, end }), segs: [{ id, a, b, length, D }], box } */
export function formboardLayout(rawDef) {
  const def = tidyHarness(rawDef), F = routeFacts(def), segs = live(def.segments), adj = new Map();
  for (const s of segs) for (const [x, y] of [[s.from, s.to], [s.to, s.from]]) adj.set(x, [...(adj.get(x) || []), { s, to: y }]);
  const root = (live(def.ends)[0] || {}).id || (segs[0] || {}).from, nodes = new Map(), out = [];
  if (!root) return { nodes, segs: out, box: [0, 0, 1, 1] };
  /* the depth of each subtree : the trunk follows the longest */
  const reach = (x, from) => Math.max(0, ...(adj.get(x) || []).filter((e) => e.to !== from).map((e) => ((F.segs.get(e.s.id) || {}).length || 0) + reach(e.to, x)));
  const isEnd = (id) => def.ends.some((e) => e.id === id);
  const walk = (x, from, ang, side) => {
    const kids = (adj.get(x) || []).filter((e) => e.to !== from).sort((a, b) => (((F.segs.get(b.s.id) || {}).length || 0) + reach(b.to, x)) - (((F.segs.get(a.s.id) || {}).length || 0) + reach(a.to, x)));
    kids.forEach((e, k) => { const L = (F.segs.get(e.s.id) || {}).length || 0, a = k === 0 ? ang : ang + side * (k % 2 ? 1 : -1) * (45 + 15 * Math.floor((k - 1) / 2)) * Math.PI / 180, p = nodes.get(x);
      const q2 = { x: p.x + L * Math.cos(a), y: p.y + L * Math.sin(a), end: isEnd(e.to) }; nodes.set(e.to, q2);
      out.push({ id: e.s.id, a: x, b: e.to, length: L, D: (F.segs.get(e.s.id) || {}).D || 1, angle: a });
      walk(e.to, x, a, -side); });
  };
  nodes.set(root, { x: 0, y: 0, end: isEnd(root) }); walk(root, null, 0, 1);
  const xs = [...nodes.values()].map((p) => p.x), ys = [...nodes.values()].map((p) => p.y);
  return { nodes, segs: out, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], total: F.total, wires: wireRows(def), ends: def.ends, r0 };
}
