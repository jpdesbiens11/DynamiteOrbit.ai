/* DynamiteOrbit.ai — hardwood as it is bought (JP, 12 décembre 2026 : « faire le décompte des matériaux » — step 2) : a hardwood (cad/wood.js,
   kind « hardwood ») is not dimension lumber. It is sold ROUGH by QUARTERS of an inch (4/4, 5/4, 8/4…), in random widths and lengths, and
   counted in BOARD FEET (« pied-planche », pmp) on its rough size : 1 board foot = 1 in × 12 in × 1 ft = 144 in³ (the unit, by definition).
   Surfaced two sides it loses thickness : HARDWOOD_S2S of cad/wood_stock.js (Wood Handbook Table 6–4, read). A part thicker than the thickest
   quarter is glued up in layers ; a part wider than the boards one finds is a GLUED PANEL of strips (its joints and its glue). The width of the
   boards, the allowances, the waste and the glue spread are USAGE, said as such ; a price is per board foot and typed by the person. Pure. */

import { HARDWOOD_S2S } from "../cad/wood_stock.js";
import { species } from "../cad/wood.js";

const IN = 25.4, r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;
/** Usage : the width of the boards one usually finds (net, once jointed), the allowances, the waste for defects, the glue of an edge joint. */
export const HW_USAGE = { width: 140, jointing: 5, trim: 50, waste: 0.25, glue: 200, thickest: "8/4" };
export const HW_BASIS = "Le pied-planche (pmp) : 1 po × 12 po × 1 pi = 144 po³, compté sur le brut — la définition de l'unité. Épaisseurs brutes et rabotées : Wood Handbook, Table 6–4 (lue). D'usage, non lus : la largeur des planches que l'on trouve (140 mm nets d'office : vous la changez), le quart le plus épais que l'on trouve (8/4 d'office : au-delà, des épaisseurs collées), 5 mm de dressage par lame de panneau, 50 mm de longueur pour les bouts, 25 % de perte pour les défauts, 200 mL de colle par m² de joint. Le bois que vous trouvez fait foi.";
/** The quarters, thinnest first : [{ q, rough, s2s }] (mm). */
export const QUARTERS = Object.entries(HARDWOOD_S2S).map(([q, [rough, s2s]]) => ({ q, rough, s2s })).sort((a, b) => a.s2s - b.s2s);
/** The hardwood settings the person typed (project.woodBuy) : the width of the boards and the thickest quarter found. */
export const hwOf = (W = {}) => ({ ...(W.hwWidth ? { width: W.hwWidth } : {}), ...(W.hwThick ? { thickest: W.hwThick } : {}) });
/** Is it a hardwood of the species table ? */
export const isHardwood = (spec) => { const s = species(spec && spec.material); return !!(s && s.kind === "hardwood"); };

/** The quarter that gives a finished thickness t (mm) : the thinnest surfaced to t or more, among those one finds (up to `thickest`, 8/4 by usage :
    14/4 and 16/4 are seldom found) ; thicker : glued in layers, each of the thinnest quarter that gives its share. layers : forced by the part (glueUp).
    → { q, rough, s2s, layers, plane } — plane : what is planed off the S2S thickness to reach t. */
export function quarterFor(t, thickest = HW_USAGE.thickest, layers = null) {
  const top = QUARTERS.find((x) => x.q === thickest) || QUARTERS.find((x) => x.q === HW_USAGE.thickest), found = QUARTERS.filter((x) => x.s2s <= top.s2s + 1e-9);
  const n = layers >= 1 ? Math.round(layers) : found.some((x) => x.s2s >= t - 1e-6) ? 1 : Math.ceil(t / top.s2s - 1e-9);
  const each = found.find((x) => x.s2s >= t / n - 1e-6) || QUARTERS.find((x) => x.s2s >= t / n - 1e-6) || QUARTERS[QUARTERS.length - 1];
  return { ...each, layers: n, plane: r1(each.s2s * n - t) };
}
/** The rough pieces of one finished part t × w × L (mm) : the strips of a glued panel, the layers, their rough size and their board feet.
    o : { width, jointing, trim } → { quarter, strips, layers, stripW, roughW, roughL, joints, jointArea (m²), bf } (bf for ONE part, without waste) */
export function hardwoodPiece(t, w, L, o = {}) {
  const U = { ...HW_USAGE, ...o }, Q = quarterFor(t, U.thickest, o.layers), strips = Math.max(1, Math.ceil(w / U.width - 1e-9));
  const stripW = r1(w / strips), roughW = r1(stripW + U.jointing), roughL = r1(L + U.trim);
  const joints = (strips - 1) * Q.layers, faces = Q.layers - 1, jointArea = r2((joints * t / Q.layers * L + faces * w * L) / 1e6);
  const bf = (Q.rough / IN) * (roughW / IN) * (roughL / IN / 12) / 12 * strips * Q.layers;
  return { quarter: Q, strips, layers: Q.layers, stripW, roughW, roughL, joints: joints + faces, edgeJoints: joints, faceJoints: faces, jointArea, bf: Math.round(bf * 1000) / 1000 };
}
/** What a cut-list row says of its hardwood. */
export function hardwoodStock(name, t, w, L, o = {}) {
  const P = hardwoodPiece(t, w, L, o), Q = P.quarter;
  const panel = P.strips > 1 ? ` — panneau collé de ${P.strips} lames de ${String(P.stripW).replace(".", ",")} mm` : "";
  const layers = P.layers > 1 ? ` — ${P.layers} épaisseurs collées` : "";
  return { text: `${name} ${Q.q} (brut ${Q.rough} mm, raboté ${Q.s2s} mm)${panel}${layers}`, piece: P };
}

/** The shopping lines of the hardwood. rows : the cut-list rows that carry `hardwood` ({ species, piece }) and their qty ; o.waste → one line per
    species and quarter : { key, what, qty (board feet, a tenth up), bf, net, kind: "hardwood", parts } ; glue : the mL of the glued joints. */
export function hardwoodLines(rows, o = {}) {
  const U = { ...HW_USAGE, ...o }, by = new Map(); let glue = 0;
  for (const r of rows) {
    if (!r.hardwood) continue;
    const { species: sid, piece: P } = r.hardwood, k = `hardwood:${sid}:${P.quarter.q}`, g = by.get(k) || { key: k, sid, q: P.quarter, net: 0, parts: [] };
    g.net += P.bf * r.qty; if (!g.parts.includes(r.id)) g.parts.push(r.id); by.set(k, g);
    glue += P.jointArea * r.qty * U.glue;
  }
  const lines = [...by.values()].map((g) => {
    const s = species(g.sid), bf = Math.ceil(g.net * (1 + U.waste) * 10) / 10;
    return { key: g.key, kind: "hardwood", qty: bf, unit: "pmp", net: r2(g.net), parts: g.parts,
      what: `${s ? s.fr : g.sid} ${g.q.q} (brut ${g.q.rough} mm, raboté ${g.q.s2s} mm) — ${String(bf).replace(".", ",")} pmp, dont ${Math.round(U.waste * 100)} % de perte (d'usage) ; ${String(r2(g.net)).replace(".", ",")} pmp nets` };
  });
  return { lines, glue: Math.round(glue) };
}

/** Glossary lines : [English, French, what it is]. */
export const HARDWOOD_TERMS = [
  ["Board foot (BF)", "pied-planche (pmp)", "1 po × 12 po × 1 pi de bois brut, soit 144 po³ : l'unité où se vend le bois franc"],
  ["Quarter (4/4, 8/4)", "épaisseur en quarts de pouce", "l'épaisseur brute du bois franc : un 4/4 fait 1 po brut, environ 21 mm raboté deux faces"],
  ["Glued-up panel (edge-glued)", "panneau collé (lamellé)", "des lames collées par leurs chants pour faire une pièce plus large qu'une planche"],
  ["Random widths and lengths (RWL)", "largeurs et longueurs variables", "le bois franc se vend en planches de la largeur et de la longueur que l'arbre a données"],
];
