/* DynamiteOrbit.ai — the cut list and the shopping list of a wood project (JP, 9 décembre 2026 : « la quincaillerie de base… pour aider les
   bricoleurs à se faire une liste d'achat aussi avant de bricoler sur leur table et dans leur garage »).
   THE CUT LIST : each piece of wood to cut — its part, how many, its thickness, width and length, its grain, its stock (the lumber sold that holds
   it, or the panel and its thickness). THE SHOPPING LIST : the pieces packed into what the store sells — lengths of lumber (first fit decreasing,
   a saw kerf after every piece), sheets of plywood or MDF (shelves across the sheet, the grain along its length when the part declares one ; the
   last sheet a half or a quarter when it holds) — the offcut said ; the hardware of the joints and of the purchased parts, counted, in packs of
   usage (the pack the store sells decides) ; a price only when the person typed it, never a store price. N copies multiply everything.
   Packing is a usual heuristic, not an optimum : it is said. Pure : the screen gives the sizes of the parts (their bbox, built by the kernel). */

import { lumberFor, lengthsSold, LUMBER_SOLD, lumber, SHEET_SIZES, GLUE_BOTTLES } from "../cad/wood_stock.js";
import { WOOD_PANELS, SAW_KERF, LASER_KERF_WOOD } from "../cad/wood.js";
import { MECH_FAMILIES, mechPart } from "../cad/mech_parts.js";
import { aisleOf, AISLE_WORDS } from "../cad/mech_parts_store.js";
import { finishNeeds, finishLayers } from "../cad/wood_finish.js";
import { isHardwood, hardwoodStock, hardwoodLines, HW_BASIS } from "./wood_hardwood.js";
import { species } from "../cad/wood.js";

const r1 = (x) => Math.round(x * 10) / 10, AX = { x: 0, y: 1, z: 2 };
const panelOf = (id) => WOOD_PANELS.find((p) => p.id === id) || null;
/** Is it wood ? a material of the wood class (cad/wood.js). */
export const isWood = (spec, materialOf) => { const m = materialOf(spec.material); return !!(m && m.cls === "wood"); };

/** The size of a part (mm, three numbers) : its stock when it has one, else the bbox the screen built, else its first box or extrude. */
export function partSize(spec, bbox) {
  const s = spec.stock;
  if (s && s.form === "lumber") { const a = String(s.axis || "X").toUpperCase(); return a === "Z" ? [s.w, s.h, s.L] : a === "Y" ? [s.w, s.L, s.h] : [s.L, s.w, s.h]; }      // the stock runs along its axis (cad/stock.js)
  if (s && (s.form === "sheet" || s.form === "plate")) return [s.L, s.W, s.t ?? s.H];
  if (bbox) return [bbox[3] - bbox[0], bbox[4] - bbox[1], bbox[5] - bbox[2]].map(r1);
  for (const f of spec.features || []) {
    if (f.op === "box" && f.size) return f.size.slice(0, 3);
    if (f.op === "extrude" && f.profile && f.profile.rect && typeof f.length === "number") { const [, , a, b] = f.profile.rect, n = f.plane === "YZ" ? 0 : f.plane === "XZ" ? 1 : 2, d = [0, 0, 0], o = [0, 1, 2].filter((k) => k !== n); d[o[0]] = a; d[o[1]] = b; d[n] = f.length; return d; }
  }
  return null;
}

/** The cut list. parts : [{ spec, qty }] (qty for ONE product) ; o : { bboxes: { id: bbox }, materialOf, copies } →
    { rows: [{ id, name, qty, material, panel, t, w, L, grain, stock, kerf, laser, why? }], skipped: [{ id, why }] } */
export function cutList(parts, o = {}) {
  const rows = [], skipped = [], copies = Math.max(1, Math.round(o.copies || 1)), materialOf = o.materialOf || (() => null);
  for (const { spec, qty } of parts) {
    if (!isWood(spec, materialOf)) continue;
    const size = partSize(spec, (o.bboxes || {})[spec.id]);
    if (!size || size.some((v) => !(v > 0))) { skipped.push({ id: spec.id, why: "sa taille ne se lit pas : construisez la pièce, ou donnez-lui un brut" }); continue; }
    const panel = panelOf(spec.material), laser = spec.process === "laser_cut", n = qty * copies, g = spec.grain && AX[spec.grain] !== undefined ? AX[spec.grain] : null;
    const order = [0, 1, 2].sort((a, b) => size[a] - size[b]), t = size[order[0]];
    let L, w;
    if (g !== null && g !== order[0]) { L = size[g]; w = size[order.find((k) => k !== g && k !== order[0])]; }      // the length is along the grain
    else { L = size[order[2]]; w = size[order[1]]; }
    const row = { id: spec.id, name: spec.name || spec.id, qty: n, material: spec.material, panel: !!panel, t: r1(t), w: r1(w), L: r1(L), grain: g !== null && g !== order[0] ? "le long" : panel && panel.face && g === null ? "libre" : g === null ? "à dire" : "en travers",
      kerf: laser ? LASER_KERF_WOOD : SAW_KERF, laser, fixed: g !== null && g !== order[0] };
    if (panel) row.stock = `${panel.name.split(" (")[0]} ${r1(t)} mm${panel.thick.some((x) => Math.abs(x - t) < 0.3) ? "" : " (épaisseur non vendue)"}`;
    else if (isHardwood(spec)) { const H = hardwoodStock(species(spec.material).fr, t, w, L, { ...(o.hardwood || {}), layers: (spec.glueUp || {}).layers || null }); row.stock = H.text; row.hardwood = { species: spec.material, piece: H.piece }; }      // a hardwood : by quarters and board feet (core/wood_hardwood.js)
    else { const p = lumberFor(t, w); row.stock = p ? `${p.name.replace("x", " × ")} (${p.t} × ${p.w} mm)${p.exact ? "" : " à refendre ou raboter"}` : "plus gros que le bois vendu : à coller en lamellé"; row.lumber = p ? p.name : null; }
    rows.push(row);
  }
  return { rows, skipped, copies };
}

/* lumber : first fit decreasing into 8 ft (or the shortest length sold that holds the longest piece), then each board shortened to the shortest length that holds it */
function packLumber(name, pieces) {
  const sold = lengthsSold(name), longest = Math.max(0, ...pieces.map((p) => p.L + p.kerf)), boards = [], tooLong = [];
  const cap = sold.find((x) => x >= Math.max(longest, 2438.4) - 1e-6) || sold[sold.length - 1];      // 8 ft first, the length most sold ; longer only for a longer piece
  for (const p of pieces.slice().sort((a, b) => b.L - a.L)) {
    const need = p.L + p.kerf;
    if (need > cap + 1e-6) { tooLong.push(p); continue; }
    let b = boards.find((x) => x.used + need <= cap + 1e-6);
    if (!b) { b = { used: 0, cuts: [] }; boards.push(b); }
    b.cuts.push({ id: p.id, L: p.L, at: r1(b.used) }); b.used += need;
  }
  for (const b of boards) { b.length = sold.find((x) => x >= b.used - 1e-6); b.offcut = r1(b.length - b.used); b.used = r1(b.used); }
  return { name, actual: lumber(name), boards, tooLong };
}

/* sheets : shelves across the width (1 220), stacked along the length (2 440) ; a part with a grain keeps it along the length of the sheet */
function packSheets(key, pieces, kerf) {
  const [S] = SHEET_SIZES, sheets = [], tooBig = [];
  const orient = (p) => { if (p.fixed) return [p.L, p.w];      // [along the length, across] : the grain stays along the sheet
    const hi = Math.max(p.L, p.w), lo = Math.min(p.L, p.w); return hi + kerf <= S.W + 1e-6 ? [lo, hi] : [hi, lo]; };      // the long side across when it fits : shallower shelves
  const items = pieces.map((p) => ({ p, d: orient(p) })).sort((x, y) => y.d[0] - x.d[0] || y.d[1] - x.d[1]);
  for (const it of items) {
    const [dl, dw] = it.d.map((v) => v + kerf);
    if (dl > S.L + 1e-6 || dw > S.W + 1e-6) { tooBig.push(it.p); continue; }
    let put = false;
    for (const s of sheets) { for (const sh of s.shelves) if (dl <= sh.depth + 1e-6 && sh.x + dw <= S.W + 1e-6) { s.parts.push({ id: it.p.id, x: r1(sh.x), y: r1(sh.y), a: it.d[0], b: it.d[1] }); sh.x += dw; put = true; break; } if (put) break;
      if (s.top + dl <= S.L + 1e-6) { const sh = { y: s.top, depth: dl, x: dw }; s.shelves.push(sh); s.parts.push({ id: it.p.id, x: 0, y: r1(s.top), a: it.d[0], b: it.d[1] }); s.top += dl; put = true; break; } }
    if (!put) { const s = { shelves: [{ y: 0, depth: dl, x: dw }], parts: [{ id: it.p.id, x: 0, y: 0, a: it.d[0], b: it.d[1] }], top: dl }; sheets.push(s); }
  }
  for (const s of sheets) {
    const wide = Math.max(...s.shelves.map((h) => h.x)), fits = SHEET_SIZES.slice().reverse().find((z) => s.top <= z.L + 1e-6 && wide <= z.W + 1e-6) || S;
    const area = s.parts.reduce((m, q) => m + q.a * q.b, 0);
    Object.assign(s, { size: fits, used: r1(s.top), offcut: Math.round((1 - area / (fits.L * fits.W)) * 100) });
    delete s.shelves;
  }
  return { key, sheets, tooBig };
}

/** What a purchased part of the library asks to be mounted (`comes` of its family : the screws of a figure-8, of a hinge, of a caster — usage,
    bought apart ; when its box holds them, cross them out). → [{ id, name, qty, family }] — the ids of the Quincaillerie. */
export function comesOf(key, size) {
  const F = MECH_FAMILIES[key]; if (!F || !F.comes) return [];
  const v = (F.sizes || {})[size] || {}, list = typeof F.comes === "function" ? F.comes(size, v) : F.comes;
  return list.map((c) => { const p = mechPart({ family: c.family, size: c.size, length: c.length }); return { id: p.id, name: p.name, qty: c.qty, family: c.family }; });
}
/** Pack sizes of usage, by kind of hardware : the pack the store sells decides. */
export const PACKS = { screw: 100, nail: 100, dowel: 50, insert: 10, pin: 20, hinge: 2, brace: 4,
  nut: 10, bolt: 10, hook: 10, bracket: 4, magnet: 10, eye: 10, clip: 5, carabiner: 4, strap: 10,
  caster: 4, pair: 2, pad: 16, tie: 100, cableclip: 20, washer: 10, tabletop: 8 };      // the Magasins (cad/mech_parts_store.js `pack`) : a rod, a sheet, a profile, a bike hook, a guitar hanger are bought one by one (`unit`)
const packOf = (h) => (h.kind === "adhesive" ? null : PACKS[h.kind] || null);

/* glue in the bottles sold (usage) : the smallest that holds it, else as many of the largest as it takes */
const bottled = (r) => { const b = GLUE_BOTTLES.find((x) => x >= r.qty) || GLUE_BOTTLES[GLUE_BOTTLES.length - 1]; return { ...r, buy: Math.ceil(r.qty / b), pack: `bouteille de ${b} mL`, unitBuy: "bouteille" }; };
/** The hardware to buy : the hardware rows of the joints (core/assembly_logic.js `hardware`) and the purchased parts of the Quincaillerie
    (`library.mech` of a wood family) ; glue in bottles. hw : [{ id, name, qty, kind, unit? }] ; bought : [{ spec, qty }] ; copies. */
export function hardwareToBuy(hw, bought, copies = 1) {
  const rows = new Map(), add = (id, name, qty, kind, unit, aisle) => { const r = rows.get(id) || { id, name, qty: 0, kind, unit: unit || "pc", aisle: aisle || "wood" }; r.qty = Math.round((r.qty + qty) * 100) / 100; rows.set(id, r); };
  for (const h of hw || []) add(h.id, h.name, h.qty * copies, h.kind || "other", h.unit);
  for (const { spec, qty } of bought || []) { const k = spec.library && spec.library.mech, F = k && MECH_FAMILIES[k], aisle = aisleOf(k, F); if (!aisle) continue;      // the wood hardware and the two aisles of the Magasins
    const kind = F.pack || { nail: "nail", woodscrew: "screw", winsert: "insert", insert: "insert", hinge: "hinge", bracket: "brace", shelfpin: "pin", dowel: "dowel", nut: "nut", washer: "washer" }[F.shape] || "other"; add(spec.id, spec.name, qty * copies, kind, null, aisle);
    for (const c of comesOf(k, spec.library.size)) add(c.id, c.name, c.qty * qty * copies, "screw", null, "wood"); }      // what its mounting asks : the screws of a fastener plate (`comes`, usage)
  return [...rows.values()].map((r) => {
    if (r.unit === "mL") return bottled(r);
    const p = packOf(r); if (r.kind === "pair") return { ...r, buy: Math.ceil(r.qty / 2), pack: "par paire (une par côté du tiroir)", unitBuy: "paire" };
    return p ? { ...r, buy: Math.ceil(r.qty / p), pack: `paquet de ${p} (d'usage)`, unitBuy: "paquet" } : { ...r, buy: Math.ceil(r.qty), pack: "à l'unité", unitBuy: "pc" };
  }).map((r) => ({ ...r, aisleSay: AISLE_WORDS[r.aisle] })).sort((a, b) => AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle) || a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id));
}
/** The order of the aisles on a shopping list : the wood hardware, the hardware store, the online order. */
export const AISLE_ORDER = ["wood", "shop", "online"];

/** The shopping list. cut : cutList(...) ; hw : hardwareToBuy(...) ; prices : { key: number } typed by the person (a key per line : « lumber:2x4:2438 »,
    « sheet:PLY-BIRCH:12:4x8 », the id of a hardware row) → { lumber, sheets, hardware, lines, total, missing, notes } */
/** The aisle of the finishes on a shopping list. */
export const FINISH_AISLE = "Peinture et finition";
export function shoppingList(cut, hw = [], prices = {}, finish = null, hwo = {}, formats = {}) {
  const byName = new Map(), byPanel = new Map(), odd = [], HW = hardwoodLines(cut.rows.filter((r) => r.hardwood), hwo);
  for (const r of cut.rows) {
    if (r.hardwood) continue;
    const pieces = Array.from({ length: r.qty }, () => ({ id: r.id, L: r.L, w: r.w, t: r.t, kerf: r.kerf, fixed: r.fixed }));
    if (r.panel) { const k = `${r.material}:${r.t}`; byPanel.set(k, [...(byPanel.get(k) || []), ...pieces]); }
    else if (r.lumber) byName.set(r.lumber, [...(byName.get(r.lumber) || []), ...pieces]);
    else odd.push(r);
  }
  const lumberPacks = [...byName].map(([n, ps]) => packLumber(n, ps)), sheetPacks = [...byPanel].map(([k, ps]) => packSheets(k, ps, ps[0].kerf));
  const lines = [];
  for (const P of lumberPacks) { const by = new Map(); for (const b of P.boards) by.set(b.length, (by.get(b.length) || 0) + 1);
    for (const [len, n] of [...by].sort((a, b) => a[0] - b[0])) lines.push({ key: `lumber:${P.name}:${Math.round(len)}`, what: `${P.name.replace("x", " × ")} (${P.actual.t} × ${P.actual.w} mm), ${Math.round(len / 304.8)} pi (${Math.round(len)} mm)`, qty: n, kind: "lumber",
      offcut: P.boards.filter((b) => b.length === len).map((b) => b.offcut) }); }
  for (const P of sheetPacks) { const [mat, t] = P.key.split(":"), panel = panelOf(mat), by = new Map(); for (const s of P.sheets) by.set(s.size.id, [...(by.get(s.size.id) || []), s]);
    for (const [sid, ss] of by) lines.push({ key: `sheet:${mat}:${t}:${sid}`, what: `${panel.name.split(" (")[0]} ${String(t).replace(".", ",")} mm, ${ss[0].size.fr.toLowerCase()} (${ss[0].size.L} × ${ss[0].size.W} mm)`, qty: ss.length, kind: "sheet", offcut: ss.map((s) => s.offcut) }); }
  lines.push(...HW.lines);      // the hardwood, in board feet
  if (HW.glue > 0) { const prev = hw.find((h) => h.id === "ADH-PVA"); hw = [...hw.filter((h) => h !== prev), bottled({ id: "ADH-PVA", name: "Wood glue (PVA)", kind: "adhesive", unit: "mL", aisle: "wood", aisleSay: AISLE_WORDS.wood, qty: Math.round(HW.glue + (prev ? prev.qty : 0)) })]; }      // the glue of the glued panels
  for (const f of (finish && finish.lines) || []) lines.push({ key: f.key, what: f.what, qty: f.buy, kind: "finish", aisleSay: FINISH_AISLE, parts: f.parts, need: Math.round(f.litres * 1000), needUnit: "mL", label: f.label });      // the finishes (cad/wood_finish.js)
  for (const h of hw) lines.push({ key: h.id, what: `${h.name} — ${h.qty} ${h.unit === "mL" ? "mL" : "pc"}, ${h.pack}`, qty: h.buy, kind: "hardware", aisle: h.aisle || "wood", aisleSay: h.aisleSay || AISLE_WORDS.wood, need: h.qty, needUnit: h.unit === "mL" ? "mL" : "pc", label: h.name });
  for (const l of lines) { const F = formats[l.key]; if (!l.need || !F || !(F.per > 0)) continue;      // the pack or the container the person bought, typed with its price : counted in it
    l.qty = Math.ceil(l.need / F.per - 1e-9); l.format = { per: F.per, typed: true };
    l.what = `${l.label} — ${l.need} ${l.needUnit}, ${l.needUnit === "mL" ? `contenant de ${F.per >= 1000 ? `${String(Math.round(F.per / 10) / 100).replace(".", ",")} L` : `${F.per} mL`}` : `paquet de ${F.per}`} (tapé)`; }
  let total = 0; const missing = [];
  for (const l of lines) { const p = prices[l.key]; if (typeof p === "number" && p >= 0) { l.price = p; l.cost = Math.round(p * l.qty * 100) / 100; total += l.cost; } else missing.push(l.key); }
  const notes = ["Rangement d'usage (le plus long d'abord dans une longueur de 8 pi — ou la plus courte qui tient la plus longue pièce —, puis la planche raccourcie ; des bandes en travers d'une feuille) : une bonne liste, pas l'optimum.",
    `Trait de scie de ${String(SAW_KERF).replace(".", ",")} mm après chaque pièce ; ${String(LASER_KERF_WOOD).replace(".", ",")} mm au laser. Les bouts d'usine ne sont pas recoupés : prévoyez-le sur la chute.`,
    "Longueurs, feuilles et paquets d'usage : ce que le magasin vend fait foi. Aucun prix de magasin : un prix est celui que vous tapez.", ...(HW.lines.length ? [HW_BASIS, "Le bois franc : son prix se tape par pied-planche."] : []), ...((finish && finish.notes) || [])];
  return { lumber: lumberPacks, sheets: sheetPacks, hardware: hw, finish: (finish && finish.lines) || [], lines, total: Math.round(total * 100) / 100, missing, odd, notes };
}

/** All of it for a product. o : { parts: [{ spec, qty }], hw, bboxes, areas: { id: mm² of the part built }, materialOf, copies, prices, hardwood: { width, waste, thickest },
    formats: { key: { per } } — the pack (pieces) or the container (mL) the person bought, typed with its price } */
export function woodLists(o) {
  const made = o.parts.filter((x) => x.spec.process !== "purchased" && x.spec.family !== "purchased"), cut = cutList(made, o);
  const hw = hardwareToBuy(o.hw, o.parts.filter((x) => x.spec.process === "purchased" || x.spec.family === "purchased"), cut.copies);
  const fin = finishNeeds(made.filter((x) => finishLayers(x.spec).length).map((x) => ({ spec: x.spec, qty: x.qty * cut.copies, dims: partSize(x.spec, (o.bboxes || {})[x.spec.id]), area: (o.areas || {})[x.spec.id] || null })));
  return { cut, shop: shoppingList(cut, hw, o.prices || {}, fin, o.hardwood || {}, o.formats || {}), joints: o.joints || {} };
}
export { LUMBER_SOLD };
