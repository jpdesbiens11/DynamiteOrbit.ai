/* DynamiteOrbit.ai — PCBA: what makes a part of a board BUYABLE (JP, 5 décembre 2026 : « nomenclature non achetable — des dizaines de composants
   sans LCSC, MPN absents »). The trade library stays generic (« Résistance 0603 », the value on the part) ; a CATALOGUE of real parts — maker,
   maker part number (MPN), LCSC number, JLCPCB « basic » or « extended » — each one read on its public page (pcba/library_buy_data.js, the page
   and the date it was read), is matched to a part by its class (the generic component), its package and its value. « Rendre achetable »
   writes the maker, the MPN, the LCSC number and the JLCPCB class on the parts that have none — never over the designer's choice — in one
   undoable step ; what no catalogue line matches is listed. buyCheck says, line by line of the bill of materials, what can be bought and how :
   a line without an MPN or an LCSC number is not buyable ; a JLCPCB « extended » line costs a loading fee per line (the shop's page). Pure. */

import { libraryOf } from "./model.js";
import { BUY_PARTS, BUY_SOURCES } from "./library_buy_data.js";

const UNIT = { resistor: "Ω", capacitor: "F", inductor: "H", crystal: "Hz", fuse: "A" };
const PREFIX = { p: 1e-12, n: 1e-9, u: 1e-6, "µ": 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
/** The quantities a value string says : « 4,7 kΩ » → { main: 4700 } ; « 100 nF 50 V » → { main: 1e-7, V: 50 } ; « 10 kΩ 1 % » → { main: 1e4, tol: 0.01 } ;
    « 8 MHz » → { main: 8e6 } ; « 4k7 », « 4R7 », « 100n » (the shop's way) too. kind : the class, for the unit of the main value. */
export function parseValue(text, kind = "resistor") {
  const s = String(text || "").replace(/,/g, ".").replace(/ /g, " "), out = {}, unit = UNIT[kind] || "";
  let m = (kind === "fuse" ? /(\d+(?:\.\d+)?)\s*([mµu]?)\s*(A)\b/.exec(s) : null) || /(\d+(?:\.\d+)?)\s*([pnuµmkKMG]?)\s*(Ω|ohm|R\b|F|H|Hz)/i.exec(s) || (kind === "resistor" && /^(\d+(?:\.\d+)?)\s*([kKM]?)\s*$/.exec(s.trim()));
  const rkm = /^(\d+)([RkKMpnuµ])(\d+)\b/.exec(s.trim());      // 4k7, 4R7, 4n7, 2u2
  if (rkm) out.main = +`${rkm[1]}.${rkm[3]}` * (rkm[2] === "R" ? 1 : PREFIX[rkm[2]] || 1);
  else if (m) out.main = +m[1] * (PREFIX[m[2]] || 1);
  else if ((m = /^(\d+(?:\.\d+)?)\s*([pnuµmkM])\s*$/.exec(s.trim()))) out.main = +m[1] * PREFIX[m[2]];
  const v = /(\d+(?:\.\d+)?)\s*V\b/.exec(s.replace(/(\d+(?:\.\d+)?)\s*[pnuµmkKMG]?\s*(Ω|F|H|Hz)/g, "")); if (v) out.V = +v[1];
  const t = /(\d+(?:\.\d+)?)\s*%/.exec(s); if (t) out.tol = +t[1] / 100;
  const d = /\b(C0G|NP0|X5R|X7R|X7S|X6S|Y5V)\b/i.exec(s); if (d) out.dielectric = d[1].toUpperCase().replace("NP0", "C0G");
  if (out.main !== undefined) out.main = +out.main.toPrecision(6);
  if (unit === "Hz" && out.main === undefined && (m = /(\d+(?:\.\d+)?)\s*MHz/i.exec(s))) out.main = +m[1] * 1e6;
  return out;
}
const COLOR = { rouge: "red", red: "red", verte: "green", vert: "green", green: "green", jaune: "yellow", yellow: "yellow", bleue: "blue", bleu: "blue", blue: "blue", blanche: "white", blanc: "white", white: "white", orange: "orange" };
const colorOf = (s) => { const w = String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z]+/); for (const x of w) if (COLOR[x]) return COLOR[x]; return null; };
const near = (a, b) => a > 0 && b > 0 && Math.abs(a / b - 1) < 0.005;

/** The catalogue lines that fit a part : same generic class (comp) or same kind and package ; the same value ; a voltage at least the one asked ;
    a tolerance at least as tight ; the same dielectric when one is asked ; the same colour for a LED. Basic first, then the higher voltage. */
export function buyMatches(part, def, catalogue = BUY_PARTS, need = {}) {
  if (!def) return [];
  const want = parseValue(part.value, def.kind), color = def.kind === "led" ? colorOf(part.value) : null, R = def.ratings || {};
  const vNeed = def.kind === "capacitor" ? want.V || need.V || 0 : 0;      // a capacitor : the voltage its value says, else the highest net it sits on
  return catalogue.filter((c) => {
    if (c.comp ? !(Array.isArray(c.comp) ? c.comp : [c.comp]).includes(part.comp) : !(c.kind === def.kind && c.pkg === def.package)) return false;
    if (c.value !== undefined && !(want.main !== undefined && near(want.main, c.value))) return false;
    if (c.value === undefined && want.main !== undefined && c.valueFree !== true) return false;
    if (want.V && def.kind !== "capacitor" && c.vrwm === undefined && !(c.V >= want.V)) return false;
    if (vNeed && !(c.V >= vNeed)) return false;
    if (c.vrwm !== undefined && !(want.V && near(want.V, c.vrwm))) return false;
    /* a class without a value (a diode, a transistor, a ferrite, a fuse) : the part must hold at least what the class promises */
    if (def.kind !== "capacitor") for (const k of ["V", "I", "P"]) if (R[k] > 0 && c[k] > 0 && c[k] + 1e-9 < R[k]) return false;
    if (want.tol && c.tol && c.tol > want.tol + 1e-9) return false;
    if (want.dielectric && c.dielectric && want.dielectric !== c.dielectric) return false;
    if (color && c.color && color !== c.color) return false;
    if (def.kind === "led" && !color && c.color) return false;
    return true;
  }).sort((a, b) => (a.jlc === "basic" ? 0 : 1) - (b.jlc === "basic" ? 0 : 1) || (b.V || 0) - (a.V || 0));
}
const NOT_BOUGHT = new Set(["testpoint", "fiducial", "mechanical", "heatsink"]);
/** A part the assembler buys and places : not a test point nor a fiducial, not « non monté », not lands only. */
export const bought = (p, def) => !!def && !p.dnp && !NOT_BOUGHT.has(def.kind) && def.buy !== false;
/** The maker, MPN, LCSC number and JLCPCB class of a part : its own, else its component's. */
export const buyOf = (p, def) => ({ mpn: p.mpn || (def && def.mpn) || "", maker: p.maker || (def && def.maker) || "", lcsc: p.lcsc || (def && def.lcsc) || "", jlc: p.jlc || (def && def.jlc) || "" });

/** The highest voltage of the nets a part sits on (a capacitor bought must hold it). */
function netVolts(board) {
  const m = new Map();
  for (const n of board.nets || []) for (const pin of n.pins || []) { const ref = String(pin).slice(0, String(pin).indexOf(".")); m.set(ref, Math.max(m.get(ref) || 0, Math.abs(+n.voltage || 0))); }
  return (ref) => m.get(ref) || 0;
}
/** What « Rendre achetable » would write : for each bought part without an MPN or an LCSC number, the first catalogue line that fits.
    → { set: [{ ref, line }], left: [{ ref, comp, value, why }] } */
export function buyPlan(board, lib = {}, catalogue = BUY_PARTS) {
  const L = libraryOf(board, lib), set = [], left = [], vOf = netVolts(board);
  for (const p of board.parts || []) {
    const def = L[p.comp]; if (!bought(p, def)) continue;
    const b = buyOf(p, def); if (b.mpn && b.lcsc) continue;
    const hit = buyMatches(p, def, catalogue, { V: vOf(p.ref) })[0];
    if (hit && (!b.lcsc || b.lcsc === hit.lcsc) && (!b.mpn || b.mpn === hit.mpn)) set.push({ ref: p.ref, line: hit });
    else left.push({ ref: p.ref, comp: p.comp, value: p.value || "", why: hit ? "une référence déjà choisie ne correspond à aucune ligne du catalogue" : catalogue.some((c) => (Array.isArray(c.comp) ? c.comp : [c.comp]).includes(p.comp)) ? "aucune pièce lue pour cette valeur, ou pas pour la tension de son net" : "aucune pièce lue pour cette classe" });
  }
  return { set, left };
}
/** Writes the plan on the board (mutates) : maker, MPN, LCSC number, JLCPCB class — where the part has none of its own. */
export function applyBuyPlan(board, plan) {
  for (const { ref, line } of plan.set) {
    const p = (board.parts || []).find((q) => q.ref === ref); if (!p) continue;
    if (!p.mpn) p.mpn = line.mpn; if (!p.maker) p.maker = line.maker; if (!p.lcsc) p.lcsc = line.lcsc; if (!p.jlc && line.jlc) p.jlc = line.jlc;
  }
  return board;
}
/** What the bill of materials says of buying, line by line and in total : buyable (MPN and LCSC), JLCPCB basic / extended / not said.
    → { lines: [{ refs, comp, value, mpn, maker, lcsc, jlc, ok }], counts: { lines, ok, missing, basic, extended, unknown }, missing: [refs] } */
export function buyCheck(board, lib = {}, catalogue = BUY_PARTS) {
  const L = libraryOf(board, lib), lines = new Map(), byLcsc = new Map(catalogue.map((c) => [c.lcsc, c]));
  for (const p of board.parts || []) {
    const def = L[p.comp]; if (!bought(p, def)) continue;
    const b = buyOf(p, def), jlc = b.jlc || (byLcsc.get(b.lcsc) || {}).jlc || "", key = `${p.comp}|${p.value || ""}|${b.mpn}|${b.lcsc}`;
    if (!lines.has(key)) lines.set(key, { refs: [], comp: p.comp, value: p.value || "", ...b, jlc, ok: !!(b.mpn && b.lcsc) });
    lines.get(key).refs.push(p.ref);
  }
  const all = [...lines.values()], c = (f) => all.filter(f).length;
  return { lines: all, counts: { lines: all.length, ok: c((l) => l.ok), missing: c((l) => !l.ok), basic: c((l) => l.jlc === "basic"), extended: c((l) => l.jlc === "extended"), unknown: c((l) => l.ok && !l.jlc) }, missing: all.filter((l) => !l.ok).flatMap((l) => l.refs) };
}
export { BUY_PARTS, BUY_SOURCES };
