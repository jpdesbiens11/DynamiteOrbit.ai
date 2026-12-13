/* DynamiteOrbit.ai — PCBA: land patterns generated from the dimensions of a package (JP, 5 décembre 2026 : « improve commercial part libraries…
   passive electronics, and all »). One generator per family, the way the land-pattern calculators of the trade work : from the nominal
   dimensions of the part — the span of its leads, the length and width of a lead or a terminal — and the solder-joint goals of its family (toe,
   heel, side, courtyard excess), the outer span Z, the inner gap G and the pad width X :
       Z = E + 2·toe     G = E − 2·Lf − 2·heel     X = b + 2·side      pad length = (Z − G) / 2, centred at ±(Z + G) / 4
   The goals are the « nominal calculation » tables of the density level « Nominal » published by PCB Libraries (Footprint Expert guideline,
   tables 7.01, 7.02, 7.06, 7.10, 7.11 ; courtyard excess, topic 3680) — read on their public pages on 5 décembre 2026 ; they say the goals
   derive from IPC J-STD-001G and IPC-7352. IPC-7351 and IPC-7352 themselves were NOT read. The dimensions of the presets are TYPICAL
   (JEDEC usage, written from memory) except the chip resistors, read in the Vishay D/CRCW e3 datasheet (document 20035, revision
   14-Apr-2026, p. 11) — whose recommended reflow pads are offered too. The data sheet of the part mounted prevails.
   Conventions of pcba/footprints.js : mm, centred on the part, Y up ; pin 1 at the top of the left row, numbering counter-clockwise ; pad 1 of
   a through-hole part square. Every result says how it was made (`gen` : family and parameters) so that it can be made again. Pure. */

import { courtyardOf } from "./project_library.js";

const r2 = (v) => Math.round(v * 100) / 100, f2 = (v) => (+v).toFixed(2);
const r3 = (v) => Math.round(v * 1000) / 1000, pad = (n, x, y, w, h, shape = "rect", drill = 0) => ({ n: String(n), x: r3(x), y: r3(y), w: r2(w), h: r2(h), shape, ...(drill ? { drill: r2(drill) } : {}) });

/* ---------- the solder-joint goals : PCB Libraries, « Solder Joint Goal Tables for Nominal Calculation », density level Nominal ---------- */
export const GOAL_SOURCE = { title: "PCB Libraries — Footprint Expert guideline, Solder Joint Goal Tables for Nominal Calculation (tables 7.01, 7.02, 7.06, 7.10, 7.11) and Courtyard Excess", url: "https://www.pcblibraries.com/forum/solder-joint-goal-tables-for-nominal-calculation_topic3677.html", read: "page", at: "2026-12-05", note: "Tableaux lus en image sur la page publique du fournisseur ; dérivés, selon lui, d'IPC J-STD-001G et d'IPC-7352. IPC-7351 et IPC-7352 n'ont pas été lus." };
/* [upper bound of the band, toe, heel, side, courtyard] — the band is the nominal package length (chips), the pitch (gull-wing), the height (molded) */
const CHIP = [[0.5, 0.05, 0.02, 0.01, 0.15], [0.75, 0.15, 0.05, 0.025, 0.15], [1.3, 0.25, 0.05, 0.025, 0.15], [2.85, 0.30, 0.10, 0.05, 0.20], [3.85, 0.40, 0.10, 0.10, 0.20], [4.75, 0.50, 0.10, 0.10, 0.20], [Infinity, 0.60, 0.10, 0.10, 0.20]];
const SOP = [[0.40, 0.15, 0.30, 0.02, 0.20], [0.50, 0.15, 0.30, 0.02, 0.20], [0.65, 0.20, 0.35, 0.04, 0.20], [0.80, 0.25, 0.40, 0.06, 0.20], [1.00, 0.30, 0.45, 0.08, 0.20], [Infinity, 0.35, 0.50, 0.10, 0.20]];
const SOT = [[0.40, 0.15, 0.20, 0.02, 0.20], [0.50, 0.15, 0.20, 0.02, 0.20], [0.65, 0.15, 0.20, 0.03, 0.20], [0.95, 0.20, 0.25, 0.05, 0.20], [1.92, 0.20, 0.25, 0.08, 0.20], [Infinity, 0.25, 0.35, 0.10, 0.20]];
const SON = [[Infinity, 0.25, 0.05, 0.025, 0.20]];
const MOLDED = [[1.2, 0.10, 0.50, 0.05, 0.20], [2.2, 0.15, 0.55, 0.05, 0.20], [3.2, 0.20, 0.60, 0.05, 0.20], [4.2, 0.25, 0.65, 0.05, 0.20], [Infinity, 0.25, 0.65, 0.05, 0.20]];
const UNDER = [[10, 0.60, 0.10, 0.50, 0.20], [Infinity, 0.80, 0.15, 0.60, 0.40]];
const THT_COURTYARD = 0.25;      // « The typical through-hole courtyard excess is 0.25 mm » (PCB Libraries, Courtyard Excess)
const goal = (table, v) => { const [, toe, heel, side, court] = table.find(([top]) => v <= top + 1e-9); return { toe, heel, side, court }; };
export const GOALS = { chip: CHIP, sop: SOP, sot: SOT, son: SON, molded: MOLDED, under: UNDER };
/** The lands of a two-ended lead row : Z, G, X from the span E, the foot (or terminal) length Lf, the width b, the goals g. */
export function lands(E, Lf, b, g) { const Z = E + 2 * g.toe, G = Math.max(0, E - 2 * Lf - 2 * g.heel), X = b + 2 * g.side; return { Z: r2(Z), G: r2(G), X: r2(X), len: r2((Z - G) / 2), c: r2((Z + G) / 4) }; }

/* ---------- presets ---------- */
/* chip resistors : Vishay D/CRCW e3, document 20035, rev. 14-Apr-2026, p. 11 « Dimensions and mass » and « Recommended solder pad dimensions »
   (reflow : G, Y = pad length, X = pad width, Z) — read ; 0201 and 1812 are not in it : typical values, to confirm on the data sheet */
export const CHIP_SIZES = {
  "0201": { L: 0.6, W: 0.3, T: 0.15, H: 0.23, sure: false },
  "0402": { L: 1.0, W: 0.5, T: 0.25, H: 0.35, vishay: { G: 0.45, Y: 0.6, X: 0.6, Z: 1.65 } },
  "0603": { L: 1.55, W: 0.85, T: 0.3, H: 0.45, vishay: { G: 0.75, Y: 0.75, X: 1.0, Z: 2.25 } },
  "0805": { L: 2.0, W: 1.25, T: 0.3, H: 0.5, vishay: { G: 1.0, Y: 0.95, X: 1.45, Z: 2.9 } },
  "1206": { L: 3.2, W: 1.6, T: 0.45, H: 0.55, vishay: { G: 1.5, Y: 1.05, X: 1.8, Z: 3.6 } },
  "1210": { L: 3.2, W: 2.5, T: 0.45, H: 0.55, vishay: { G: 1.7, Y: 1.1, X: 2.8, Z: 3.9 } },
  "1218": { L: 3.2, W: 4.6, T: 0.45, H: 0.55, vishay: { G: 1.9, Y: 1.1, X: 4.9, Z: 4.1 } },
  "1812": { L: 4.5, W: 3.2, T: 0.5, H: 0.6, sure: false },
  "2010": { L: 5.0, W: 2.5, T: 0.6, H: 0.6, vishay: { G: 3.5, Y: 1.45, X: 2.8, Z: 6.4 } },
  "2512": { L: 6.3, W: 3.15, T: 0.6, H: 0.6, vishay: { G: 4.75, Y: 1.45, X: 3.5, Z: 7.65 } },
};
export const VISHAY = { title: "Vishay D/CRCW e3 — Standard Thick Film Chip Resistors, document 20035, revision 14-Apr-2026, p. 11", url: "https://www.vishay.com/docs/20035/dcrcwe3.pdf", read: "read", at: "2026-12-05" };
/* gull-wing and no-lead packages : typical dimensions (JEDEC usage, written from memory — the data sheet of the part prevails) */
export const SOP_PRESETS = {
  "SOIC-8": { n: 8, pitch: 1.27, E: 6.0, Lf: 0.84, b: 0.42, A: 4.9, B: 3.9, H: 1.75 }, "SOIC-14": { n: 14, pitch: 1.27, E: 6.0, Lf: 0.84, b: 0.42, A: 8.65, B: 3.9, H: 1.75 },
  "SOIC-16": { n: 16, pitch: 1.27, E: 6.0, Lf: 0.84, b: 0.42, A: 9.9, B: 3.9, H: 1.75 }, "SOIC-16W": { n: 16, pitch: 1.27, E: 10.3, Lf: 0.84, b: 0.42, A: 10.3, B: 7.5, H: 2.65 },
  "SOIC-20W": { n: 20, pitch: 1.27, E: 10.3, Lf: 0.84, b: 0.42, A: 12.8, B: 7.5, H: 2.65 }, "SSOP-20": { n: 20, pitch: 0.65, E: 7.8, Lf: 0.75, b: 0.3, A: 7.2, B: 5.3, H: 2.0 },
  "SSOP-28": { n: 28, pitch: 0.65, E: 7.8, Lf: 0.75, b: 0.3, A: 10.2, B: 5.3, H: 2.0 }, "TSSOP-8": { n: 8, pitch: 0.65, E: 6.4, Lf: 0.6, b: 0.25, A: 3.0, B: 4.4, H: 1.2 },
  "TSSOP-14": { n: 14, pitch: 0.65, E: 6.4, Lf: 0.6, b: 0.25, A: 5.0, B: 4.4, H: 1.2 }, "TSSOP-20": { n: 20, pitch: 0.65, E: 6.4, Lf: 0.6, b: 0.25, A: 6.5, B: 4.4, H: 1.2 },
  "MSOP-8": { n: 8, pitch: 0.65, E: 4.9, Lf: 0.55, b: 0.3, A: 3.0, B: 3.0, H: 1.1 }, "MSOP-10": { n: 10, pitch: 0.5, E: 4.9, Lf: 0.55, b: 0.23, A: 3.0, B: 3.0, H: 1.1 },
};
export const QFP_PRESETS = { "LQFP-32": { n: 32, pitch: 0.8, E: 9.0, Lf: 0.6, b: 0.37, A: 7.0, H: 1.6 }, "LQFP-48": { n: 48, pitch: 0.5, E: 9.0, Lf: 0.6, b: 0.22, A: 7.0, H: 1.6 },
  "LQFP-64": { n: 64, pitch: 0.5, E: 12.0, Lf: 0.6, b: 0.22, A: 10.0, H: 1.6 }, "LQFP-100": { n: 100, pitch: 0.5, E: 16.0, Lf: 0.6, b: 0.22, A: 14.0, H: 1.6 } };
export const QFN_PRESETS = { "QFN-16": { n: 16, sides: 4, pitch: 0.5, D: 3, E: 3, Lt: 0.4, b: 0.25, ep: [1.7, 1.7], H: 0.9 }, "QFN-20": { n: 20, sides: 4, pitch: 0.5, D: 4, E: 4, Lt: 0.4, b: 0.25, ep: [2.6, 2.6], H: 0.9 },
  "QFN-24": { n: 24, sides: 4, pitch: 0.5, D: 4, E: 4, Lt: 0.4, b: 0.25, ep: [2.6, 2.6], H: 0.9 }, "QFN-32": { n: 32, sides: 4, pitch: 0.5, D: 5, E: 5, Lt: 0.4, b: 0.25, ep: [3.45, 3.45], H: 0.9 },
  "QFN-48": { n: 48, sides: 4, pitch: 0.5, D: 7, E: 7, Lt: 0.4, b: 0.25, ep: [5.6, 5.6], H: 0.9 }, "DFN-8": { n: 8, sides: 2, pitch: 0.65, D: 3, E: 3, Lt: 0.4, b: 0.3, ep: [1.65, 2.4], H: 0.9 },
  "DFN-6": { n: 6, sides: 2, pitch: 0.65, D: 2, E: 2, Lt: 0.3, b: 0.3, ep: [0.9, 1.6], H: 0.8 } };
/* SOT : lead layout (left, right), span E, foot Lf, width b, body — typical ; SOT-223 has a wide tab on its right side */
export const SOT_PRESETS = { "SOT-23-3": { left: 2, right: 1, pitch: 0.95, E: 2.4, Lf: 0.4, b: 0.4, A: 2.9, B: 1.3, H: 1.1 }, "SOT-23-5": { left: 3, right: 2, pitch: 0.95, E: 2.8, Lf: 0.45, b: 0.4, A: 2.9, B: 1.6, H: 1.1 },
  "SOT-23-6": { left: 3, right: 3, pitch: 0.95, E: 2.8, Lf: 0.45, b: 0.4, A: 2.9, B: 1.6, H: 1.1 }, "SOT-223": { left: 3, right: 1, pitch: 2.3, E: 7.0, Lf: 0.9, b: 0.7, tab: 3.0, A: 6.5, B: 3.5, H: 1.6 } };
/* molded body, inward flat ribbon L (DO-214) : overall length E, terminal length T, width b, body — typical */
export const MOLDED_PRESETS = { SMA: { E: 5.2, T: 1.15, b: 1.45, A: 4.3, B: 2.6, H: 2.2 }, SMB: { E: 5.4, T: 1.15, b: 2.05, A: 4.3, B: 3.6, H: 2.3 }, SMC: { E: 7.95, T: 1.15, b: 3.0, A: 6.9, B: 5.9, H: 2.3 } };
/* aluminium electrolytic V-chip, under-body outward L : diameter D, base A, lead span E, lead length Lt, width b — typical */
export const ELCO_PRESETS = { "D4": { D: 4, H: 5.4, A: 4.3, E: 5.1, Lt: 1.8, b: 0.65 }, "D5": { D: 5, H: 5.4, A: 5.3, E: 6.1, Lt: 2.1, b: 0.65 }, "D6.3": { D: 6.3, H: 5.4, A: 6.6, E: 7.4, Lt: 2.4, b: 0.65 },
  "D8": { D: 8, H: 10.2, A: 8.3, E: 9.4, Lt: 2.9, b: 0.9 }, "D10": { D: 10, H: 10.2, A: 10.3, E: 11.4, Lt: 3.2, b: 0.9 } };
/* SMD crystals, four terminals under the body : body, terminal size, terminal centres — typical (bottom-only : the land is the terminal plus a periphery) */
export const XTAL_PRESETS = { "3225": { A: 3.2, B: 2.5, tw: 1.0, th: 0.8, cx: 1.1, cy: 0.8, H: 0.8 }, "2520": { A: 2.5, B: 2.0, tw: 0.8, th: 0.7, cx: 0.85, cy: 0.6, H: 0.6 },
  "2016": { A: 2.0, B: 1.6, tw: 0.6, th: 0.5, cx: 0.65, cy: 0.5, H: 0.5 }, "5032": { A: 5.0, B: 3.2, tw: 1.4, th: 1.2, cx: 1.85, cy: 1.1, H: 1.0 } };

/* ---------- generators ---------- */
const done = (name, pads, body, court, gen, notes = [], extra = {}) => ({ name, mount: pads.some((p) => p.drill > 0) ? "tht" : "smd", pads, body: body.map(r2), courtyard: courtyardOf(pads, body, court), gen, notes, ...extra });
/** A header (pin header, box header, socket) : rows 1 or 2, n per row, any pitch and row pitch, through-hole or surface-mount, straight or right angle. */
function header(p) {
  const rows = +p.rows === 1 ? 1 : 2, n = Math.max(1, Math.round(+p.n || 1)), pitch = +p.pitch || 2.54, smd = p.mount === "smd", ra = p.angle === "right", notes = [];
  const rp = +p.rowPitch > 0 ? +p.rowPitch : smd ? (rows === 2 ? 2 * pitch : 0) : pitch, pads = [];
  if (!smd) {
    const drill = +p.drill > 0 ? +p.drill : Math.round(Math.min(1.0, Math.max(0.6, pitch * 0.39)) * 20) / 20, d = +p.padW > 0 ? +p.padW : r2(Math.min(pitch - 0.27, drill + 0.7));
    for (let c = 0; c < n; c++) for (let r = 0; r < rows; r++) { const k = c * rows + r + 1; pads.push(pad(k, (c - (n - 1) / 2) * pitch, rows === 1 ? 0 : (r === 0 ? rp / 2 : -rp / 2), d, d, k === 1 ? "rect" : "round", drill)); }
    notes.push(`Perçage ${f2(drill)} mm, pastille ${f2(d)} mm (règle d'usage : perçage ≈ 0,39 × pas arrondi à 0,05 mm, pastille = perçage + 0,7 mm sans dépasser le pas − 0,27 mm). La fiche du connecteur fait foi.`);
  } else {
    const w = +p.padW > 0 ? +p.padW : r2(pitch * 0.5), h = +p.padH > 0 ? +p.padH : r2(rows === 2 ? Math.min(1.24 * pitch, rp - 1.0) : pitch);
    if (rows === 2 && rp - h < 0.3) notes.push(`Les deux rangées ne sont qu'à ${f2(rp - h)} mm l'une de l'autre : élargissez l'entraxe ou raccourcissez les pastilles.`);
    for (let c = 0; c < n; c++) for (let r = 0; r < rows; r++) { const k = c * rows + r + 1, y = rows === 2 ? (r === 0 ? rp / 2 : -rp / 2) : (c % 2 === 0 ? 1 : -1) * r2(0.65 * pitch); pads.push(pad(k, (c - (n - 1) / 2) * pitch, y, w, h)); }
    notes.push(`Pastilles ${f2(w)} × ${f2(h)} mm (usage : largeur = ½ pas, longueur ≈ 1,24 × pas) — la fiche du connecteur fait foi.`);
  }
  if (pitch - (pads[0] ? pads[0].w : 0) < 0.2) notes.push(`Il reste moins de 0,2 mm de cuivre à cuivre entre deux pastilles voisines (pas ${f2(pitch)} mm).`);
  const height = +p.H > 0 ? +p.H : r2(pitch * 3.35), body = ra ? [n * pitch, (rows - 1) * Math.max(rp, pitch) + pitch + 6, pitch] : [n * pitch, rows === 2 ? Math.max(rp, pitch) + pitch * (smd ? 0 : 1) : pitch, height];
  if (ra) notes.push("Coudée : le corps est dessiné en avant des broches (côté −Y), à 6 mm environ — à régler sur la fiche.");
  const name = `HDR-${rows}x${String(n).padStart(2, "0")}-P${f2(pitch)}${(rows === 2 && rp !== (smd ? 2 * pitch : pitch)) || (smd && rows === 2) ? `-R${f2(rp)}` : ""}-${smd ? "SMD" : "THT"}${ra ? "-RA" : ""}`;
  return done(name, pads, body, smd ? 0.2 : THT_COURTYARD, { family: "header", ...p, rows, n, pitch, rowPitch: rp }, notes);
}
/** A two-terminal chip (R, C, L, ferrite) : a size code, or its dimensions ; pads by the nominal calculation, or the maker's (Vishay). */
function chip(p) {
  const s = CHIP_SIZES[p.size] || {}, L = +p.L || s.L, W = +p.W || s.W, T = +p.T || s.T, H = +p.H || s.H || 0.5, notes = [];
  if (!(L > 0 && W > 0 && T > 0)) throw new Error("Chip : longueur L, largeur W et longueur de terminaison T sont nécessaires.");
  const g = goal(CHIP, L), maker = p.pads === "maker" && s.vishay;
  let len, c, X;
  if (maker) { const v = s.vishay; len = v.Y; X = v.X; c = (v.G + v.Y) / 2; notes.push(`Pastilles recommandées par Vishay pour la refusion (D/CRCW e3, p. 11) : G ${f2(v.G)}, Y ${f2(v.Y)}, X ${f2(v.X)}, Z ${f2(v.Z)} mm.`); }
  else { const l = lands(L, T, W, g); len = l.len; c = l.c; X = l.X; notes.push(`Calcul nominal : Z = L + 2 × ${f2(g.toe)} = ${f2(l.Z)} mm, G = L − 2T − 2 × ${f2(g.heel)} = ${f2(l.G)} mm, X = W + 2 × ${f2(g.side)} = ${f2(l.X)} mm.`); }
  if (s.sure === false && !(+p.L)) notes.push(`Cotes du ${p.size} : valeurs typiques, à confirmer sur la fiche du composant.`);
  const name = p.size && CHIP_SIZES[p.size] && !(+p.L) ? `CHIP-${p.size}${maker ? "-VISHAY" : ""}` : `CHIP-L${f2(L)}-W${f2(W)}`;
  return done(name, [pad(1, -c, 0, len, X), pad(2, c, 0, len, X)], [L, W, H], g.court, { family: "chip", ...p }, notes);
}
/** Two rows of gull-wing leads (SOIC, SSOP, TSSOP, MSOP), optionally an exposed pad. */
function sop(p) {
  const s = SOP_PRESETS[p.preset] || {}, q = { ...s, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined)) }, n = Math.round(+q.n), pitch = +q.pitch, notes = [];
  if (!(n >= 4 && n % 2 === 0) || !(pitch > 0) || !(+q.E > 0)) throw new Error("SOP : un nombre pair de broches, un pas et une envergure E sont nécessaires.");
  const g = goal(SOP, pitch), l = lands(+q.E, +q.Lf, +q.b, g), X = r2(Math.min(l.X, pitch - 0.2)), k = n / 2, pads = [];
  if (X < l.X) notes.push(`Largeur ramenée de ${f2(l.X)} à ${f2(X)} mm pour garder 0,2 mm entre deux pastilles.`);
  for (let i = 0; i < k; i++) pads.push(pad(i + 1, -l.c, ((k - 1) / 2 - i) * pitch, l.len, X));
  for (let i = 0; i < k; i++) pads.push(pad(k + i + 1, l.c, (i - (k - 1) / 2) * pitch, l.len, X));
  const ep = Array.isArray(q.ep) && q.ep[0] > 0 ? q.ep : null;
  if (ep) pads.push(pad("EP", 0, 0, ep[0], ep[1]));
  notes.push(`Calcul nominal, pas ${f2(pitch)} mm : orteil ${f2(g.toe)}, talon ${f2(g.heel)}, côté ${f2(g.side)} mm → pastilles ${f2(l.len)} × ${f2(X)} mm, centres à ±${f2(l.c)} mm.`);
  return done(`SOP-${n}-P${f2(pitch)}-E${f2(+q.E)}${ep ? `-EP${f2(ep[0])}x${f2(ep[1])}` : ""}`, pads, [+q.B || +q.E - 2 * (+q.Lf || 0.8), +q.A || k * pitch, +q.H || 1.5], g.court, { family: "sop", ...q }, notes);
}
/** Four rows of gull-wing leads (LQFP, TQFP). */
function qfp(p) {
  const s = QFP_PRESETS[p.preset] || {}, q = { ...s, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined)) }, n = Math.round(+q.n), pitch = +q.pitch, notes = [];
  if (!(n >= 8 && n % 4 === 0)) throw new Error("QFP : un nombre de broches multiple de 4 est nécessaire.");
  const g = goal(SOP, pitch), l = lands(+q.E, +q.Lf, +q.b, g), X = r2(Math.min(l.X, pitch - 0.2)), k = n / 4, off = (i) => ((k - 1) / 2 - i) * pitch, pads = [];
  for (let i = 0; i < k; i++) pads.push(pad(1 + i, -l.c, off(i), l.len, X));
  for (let i = 0; i < k; i++) pads.push(pad(k + 1 + i, -off(i), -l.c, X, l.len));
  for (let i = 0; i < k; i++) pads.push(pad(2 * k + 1 + i, l.c, -off(i), l.len, X));
  for (let i = 0; i < k; i++) pads.push(pad(3 * k + 1 + i, off(i), l.c, X, l.len));
  notes.push(`Calcul nominal, pas ${f2(pitch)} mm : pastilles ${f2(l.len)} × ${f2(X)} mm, centres à ±${f2(l.c)} mm.`);
  return done(`QFP-${n}-P${f2(pitch)}-${f2(+q.A)}`, pads, [+q.A, +q.A, +q.H || 1.6], g.court, { family: "qfp", ...q }, notes);
}
/** No-lead packages with side terminations (QFN on four sides, SON / DFN on two), an exposed pad. */
function qfn(p) {
  const s = QFN_PRESETS[p.preset] || {}, q = { ...s, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined)) }, n = Math.round(+q.n), sides = +q.sides === 2 ? 2 : 4, pitch = +q.pitch, notes = [];
  if (!(n >= 4 && n % sides === 0)) throw new Error(`${sides === 4 ? "QFN" : "DFN"} : un nombre de broches multiple de ${sides} est nécessaire.`);
  const g = goal(SON, 0), lx = lands(+q.D, +q.Lt, +q.b, g), ly = lands(+q.E, +q.Lt, +q.b, g), X = r2(Math.min(lx.X, pitch - 0.2)), k = n / sides, off = (i) => ((k - 1) / 2 - i) * pitch, pads = [];
  for (let i = 0; i < k; i++) pads.push(pad(1 + i, -lx.c, off(i), lx.len, X));
  if (sides === 4) for (let i = 0; i < k; i++) pads.push(pad(k + 1 + i, -off(i), -ly.c, X, ly.len));
  for (let i = 0; i < k; i++) pads.push(pad((sides === 4 ? 2 * k : k) + 1 + i, lx.c, -off(i), lx.len, X));
  if (sides === 4) for (let i = 0; i < k; i++) pads.push(pad(3 * k + 1 + i, off(i), ly.c, X, ly.len));
  const ep = Array.isArray(q.ep) && q.ep[0] > 0 ? q.ep : null;
  if (ep) { pads.push(pad("EP", 0, 0, ep[0], ep[1])); notes.push("Pastille exposée : sa pâte se dépose en fenêtres (50 à 80 % de la surface, usage) — à régler avec l'atelier ; ses vias thermiques vont sous elle, bouchés."); }
  notes.push(`Calcul nominal (SON et QFN) : orteil ${f2(g.toe)}, talon ${f2(g.heel)}, côté ${f2(g.side)} mm → pastilles ${f2(lx.len)} × ${f2(X)} mm.`);
  return done(`${sides === 4 ? "QFN" : "DFN"}-${n}-P${f2(pitch)}-${f2(+q.D)}x${f2(+q.E)}${ep ? `-EP${f2(ep[0])}x${f2(ep[1])}` : ""}`, pads, [+q.D, +q.E, +q.H || 0.9], g.court, { family: "qfn", ...q, sides }, notes);
}
/** SOT-23 (3, 5 or 6 leads) and SOT-223 (three leads and a tab). */
function sot(p) {
  const s = SOT_PRESETS[p.preset] || SOT_PRESETS["SOT-23-3"], q = { ...s, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined && v !== null)) }, g = goal(SOT, +q.pitch), l = lands(+q.E, +q.Lf, +q.b, g), pads = [], notes = [];
  const X = r2(Math.min(l.X, +q.pitch - 0.2)), left = +q.left, right = +q.right;
  for (let i = 0; i < left; i++) pads.push(pad(i + 1, -l.c, left === 2 ? (i ? -1 : 1) * +q.pitch : ((left - 1) / 2 - i) * +q.pitch, l.len, X));      // SOT-23-3 : its two leads 2 × e apart (e1 = 1.9 mm)
  if (q.tab) { const lt = lands(+q.E, +q.Lf, +q.tab, g); pads.push(pad(left + 1, l.c, 0, lt.len, lt.X)); }
  else { const ys = right === 1 ? [0] : right === 2 ? [-+q.pitch, +q.pitch] : [-+q.pitch, 0, +q.pitch]; ys.forEach((y, i) => pads.push(pad(left + i + 1, l.c, y, l.len, X))); }
  notes.push(`Calcul nominal (SOT), pas ${f2(+q.pitch)} mm : pastilles ${f2(l.len)} × ${f2(X)} mm.`);
  return done(`${String(p.preset || "SOT-23-3").replace("-", "")}-P${f2(+q.pitch)}`, pads, [+q.B, +q.A, +q.H], g.court, { family: "sot", ...q }, notes);
}
/** A molded body with inward flat ribbon L terminals (DO-214 : SMA, SMB, SMC). Pin 1 = the cathode, on the left. */
function molded(p) {
  const s = MOLDED_PRESETS[p.preset] || MOLDED_PRESETS.SMA, q = { ...s, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined)) }, g = goal(MOLDED, +q.H), l = lands(+q.E, +q.T, +q.b, g);
  return done(`DO214-${p.preset || "SMA"}`, [pad(1, -l.c, 0, l.len, l.X), pad(2, l.c, 0, l.len, l.X)], [+q.A, +q.B, +q.H], g.court, { family: "molded", ...q }, [`Calcul nominal (corps moulé, hauteur ${f2(+q.H)} mm) : pastilles ${f2(l.len)} × ${f2(l.X)} mm. Broche 1 = cathode.`]);
}
/** An aluminium electrolytic capacitor (V-chip) : under-body outward L leads. Pin 1 = « + ». */
function elco(p) {
  const s = ELCO_PRESETS[p.preset] || ELCO_PRESETS["D6.3"], q = { ...s, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined)) }, g = goal(UNDER, +q.H), l = lands(+q.E, +q.Lt, +q.b, g);
  return done(`CAPAE-D${q.D}-H${f2(+q.H)}`, [pad(1, -l.c, 0, l.len, l.X), pad(2, l.c, 0, l.len, l.X)], [+q.A, +q.A, +q.H], g.court, { family: "elco", ...q }, [`Calcul nominal (sous le corps, sortie en L) : pastilles ${f2(l.len)} × ${f2(l.X)} mm. Broche 1 = « + ».`]);
}
/** A four-terminal SMD crystal : the land is the terminal plus 0.05 mm all round (bottom-only terminations, length ≥ 1.6 mm). */
function xtal(p) {
  const s = XTAL_PRESETS[p.preset] || XTAL_PRESETS["3225"], q = { ...s, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v !== "" && v !== undefined)) }, per = +q.A >= 1.6 ? 0.05 : 0.025, w = +q.tw + 2 * per, h = +q.th + 2 * per;
  const pads = [pad(1, -q.cx, -q.cy, w, h), pad(2, q.cx, -q.cy, w, h), pad(3, q.cx, q.cy, w, h), pad(4, -q.cx, q.cy, w, h)];
  return done(`XTAL-${p.preset || "3225"}-4P`, pads, [+q.A, +q.B, +q.H], 0.2, { family: "xtal", ...q }, [`Terminaison sous le corps : la pastille déborde de ${f2(per)} mm tout autour (PCB Libraries, « Flat No-lead Bottom Only »). Broche 1 et 3 : le quartz ; 2 et 4 : le boîtier (souvent à la masse) — à lire sur la fiche.`]);
}

export const FAMILIES = {
  header: { fr: "Barrette (header)", icon: "connector", color: "#475569", make: header, presets: null },
  chip: { fr: "Chip 0201 à 2512 (R, C, L)", icon: "chip", color: "#b45309", make: chip, presets: CHIP_SIZES },
  sop: { fr: "SOIC · SSOP · TSSOP · MSOP", icon: "chip", color: "#16a34a", make: sop, presets: SOP_PRESETS },
  qfp: { fr: "QFP (LQFP, TQFP)", icon: "chip", color: "#15803d", make: qfp, presets: QFP_PRESETS },
  qfn: { fr: "QFN · DFN, pastille exposée", icon: "chip", color: "#0d9488", make: qfn, presets: QFN_PRESETS },
  sot: { fr: "SOT-23 · SOT-223", icon: "chip", color: "#0891b2", make: sot, presets: SOT_PRESETS },
  molded: { fr: "Corps moulé SMA · SMB · SMC", icon: "chip", color: "#dc2626", make: molded, presets: MOLDED_PRESETS },
  elco: { fr: "Électrolytique CMS", icon: "chip", color: "#2563eb", make: elco, presets: ELCO_PRESETS },
  xtal: { fr: "Quartz CMS à 4 plots", icon: "chip", color: "#ca8a04", make: xtal, presets: XTAL_PRESETS },
};
/** A land pattern from a family and its parameters → { name, mount, pads, body, courtyard, gen, notes } ; throws with a French message. */
export function generate(family, params = {}) {
  const F = FAMILIES[family]; if (!F) throw new Error(`Famille d'empreinte inconnue « ${family} ».`);
  const fp = F.make(params);
  return { ...fp, desc: `${F.fr} — générée`, source: { how: "generated", note: "Calcul nominal des cibles de soudure de PCB Libraries ; la fiche du composant fait foi." } };
}
/** The parameters a generated name stands for, so that a board naming a land pattern nobody knows can have it made : « HDR-2x04-P2.00-R5.00-SMD ». */
export function parseName(name) {
  const s = String(name || "").trim();
  let m = /^HDR-([12])x0*(\d+)-P(\d+(?:\.\d+)?)(?:-R(\d+(?:\.\d+)?))?-(SMD|THT)(-RA)?$/i.exec(s);
  if (m) return { family: "header", params: { rows: +m[1], n: +m[2], pitch: +m[3], ...(m[4] ? { rowPitch: +m[4] } : {}), mount: m[5].toLowerCase(), angle: m[6] ? "right" : "straight" } };
  m = /^(?:HDR|PINHEADER|PIN_?HEADER)[-_]?([12])[xX]0*(\d+)[-_]P?(\d+(?:\.\d+)?)(?:mm)?(?:[-_](SMD))?/i.exec(s);
  if (m) return { family: "header", params: { rows: +m[1], n: +m[2], pitch: +m[3], mount: m[4] ? "smd" : "tht", angle: "straight" } };
  m = /^CHIP-(\d{4})(-VISHAY)?$/i.exec(s) || /^(?:R|C|L)?_?(\d{4})(?:_\d{4}Metric)?$/i.exec(s);
  if (m && CHIP_SIZES[m[1]]) return { family: "chip", params: { size: m[1], pads: m[2] ? "maker" : "calc" } };
  m = /^(SOIC|SSOP|TSSOP|MSOP)-(\d+)(W?)$/i.exec(s);
  if (m && SOP_PRESETS[`${m[1].toUpperCase()}-${m[2]}${m[3].toUpperCase()}`]) return { family: "sop", params: { preset: `${m[1].toUpperCase()}-${m[2]}${m[3].toUpperCase()}` } };
  m = /^(LQFP)-(\d+)$/i.exec(s); if (m && QFP_PRESETS[`LQFP-${m[2]}`]) return { family: "qfp", params: { preset: `LQFP-${m[2]}` } };
  m = /^(QFN|DFN)-(\d+)$/i.exec(s); if (m && QFN_PRESETS[`${m[1].toUpperCase()}-${m[2]}`]) return { family: "qfn", params: { preset: `${m[1].toUpperCase()}-${m[2]}` } };
  return null;
}
