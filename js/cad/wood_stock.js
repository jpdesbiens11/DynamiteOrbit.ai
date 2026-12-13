/* DynamiteOrbit.ai — what a hardware store sells in wood (JP, 9 décembre 2026 : « des matériaux de base disponibles en quincaillerie ») : dimension
   lumber and boards by their nominal size and their ACTUAL size, the lengths they are sold in, the sheets of plywood and MDF, the dowel rods, the
   glue. The actual sizes of softwood lumber are READ in the Wood Handbook (FPL-GTR-282, 2021), Table 6–6, p. 6–11 : the American Softwood Lumber
   Standard PS 20, dry (≤ 19 % moisture) ; the surfaced thicknesses of hardwood, Table 6–4, p. 6–6. Canadian lumber (NLGA, CSA O141) is sold in the
   same sizes in the stores of Québec — usage : neither CSA O141 nor the NLGA rules were read, and the tool says it. Lengths, sheets, rods and glue
   bottles are usage. No store, no brand, no price : a price is typed by the person (step 4, the shopping list). */

const r1 = (x) => Math.round(x * 10) / 10, FT = 304.8, IN = 25.4;

export const STOCK_SOURCES = {
  lumber: { how: "page", ref: "Wood Handbook, FPL-GTR-282 (2021), Table 6–6, p. 6–11 — dimensions nominales et réelles du bois de résineux (PS 20), sec ; https://research.fs.usda.gov/treesearch/62245" },
  hardwood: { how: "page", ref: "Wood Handbook, FPL-GTR-282 (2021), Table 6–4, p. 6–6 — épaisseurs brutes et rabotées deux faces du bois franc ; https://research.fs.usda.gov/treesearch/62245" },
  canada: { how: "usual", ref: "Bois d'œuvre canadien (règles de la NLGA, CSA O141) vendu aux mêmes dimensions réelles : d'usage, ni CSA O141 ni les règles de la NLGA n'ont été lues." },
  usage: { how: "usual", ref: "Longueurs vendues, feuilles de 4 × 8 pi, goujons, colle : d'usage dans les quincailleries ; à vérifier là où on achète." },
};

/** Nominal (in) → actual dry size (mm), Table 6–6 : thickness of boards (1, 1¼, 1½) and of dimension lumber (2 to 4½), face widths 2 to 16. */
export const LUMBER_THICK = { 1: 19, 1.25: 25, 1.5: 32, 2: 38, 2.5: 51, 3: 64, 3.5: 76, 4: 89, 4.5: 102 };
export const LUMBER_WIDTH = { 2: 38, 3: 64, 4: 89, 5: 114, 6: 140, 7: 165, 8: 184, 9: 210, 10: 235, 11: 260, 12: 286, 14: 337, 16: 387 };
/** The pieces a store usually holds (usage), each by its nominal name ; their actual sizes come from the tables above. */
export const LUMBER_SOLD = ["1x2", "1x3", "1x4", "1x6", "1x8", "1x10", "1x12", "2x2", "2x3", "2x4", "2x6", "2x8", "2x10", "2x12", "4x4"];
/** Lengths sold, ft (usage) : boards from 6 ft, dimension lumber from 8 ft ; the 92⅝ in precut stud (2 353 mm) is sold too. */
export const LUMBER_LENGTHS_FT = { board: [6, 8, 10, 12], dimension: [8, 10, 12, 14, 16] };
export const STUD_PRECUT = r1(92.625 * IN);
/** Hardwood, Table 6–4 : rough thickness (mm) → surfaced two sides (mm), by quarters (4/4 = 25 mm rough). */
export const HARDWOOD_S2S = { "3/8": [10, 5], "1/2": [13, 8], "5/8": [16, 9], "3/4": [19, 14], "4/4": [25, 21], "5/4": [32, 27], "6/4": [38, 33], "7/4": [44, 38], "8/4": [51, 44], "10/4": [63, 57], "12/4": [76, 70], "14/4": [89, 83], "16/4": [102, 95] };
/** Sheets (usage) : 4 × 8 ft (1 220 × 2 440 mm as sold in Canada ; 1 219 × 2 438 exact), and the smaller panels cut by the store. */
export const SHEET_SIZES = [{ id: "4x8", fr: "Feuille 4 × 8 pi", L: 2440, W: 1220 }, { id: "4x4", fr: "Demi-feuille 4 × 4 pi", L: 1220, W: 1220 }, { id: "2x4", fr: "Quart de feuille 2 × 4 pi", L: 1220, W: 610 }];
/** Dowel rods, 36 in long (usage), by their diameter in inches. */
export const DOWEL_RODS = { L: r1(36 * IN), d: [0.25, 0.3125, 0.375, 0.5, 0.625, 0.75, 1].map((x) => ({ in: x, mm: r1(x * IN) })) };
/** Wood glue (PVA) sold in bottles, mL (usage). */
export const GLUE_BOTTLES = [118, 237, 473, 946];

/** A nominal name « 2x4 », « 2 × 4 », « 1x6 » → { nominal, t, w } (mm, actual dry), or null when the table has no such size. */
export function lumber(name) {
  const m = String(name).replace(/\s+/g, "").replace("×", "x").match(/^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const a = Number(m[1]), b = Number(m[2]), lo = Math.min(a, b), hi = Math.max(a, b);
  const t = LUMBER_THICK[lo], w = lo === hi ? LUMBER_THICK[hi] : LUMBER_WIDTH[hi];
  if (!t || !w) return null;
  return { nominal: `${lo} × ${hi}`, t, w, kind: lo < 2 ? "board" : "dimension", basis: STOCK_SOURCES.lumber.ref };
}
/** The lengths a piece is sold in, mm. */
export const lengthsSold = (name) => { const l = lumber(name); return l ? LUMBER_LENGTHS_FT[l.kind].map((f) => r1(f * FT)) : []; };

/** The smallest piece sold that holds a section t × w (mm, any order) : the nominal name, its actual size, and what has to be planed or ripped.
    → { name, t, w, exact, advice } or null when nothing sold is big enough. */
export function lumberFor(t, w) {
  const lo = Math.min(t, w), hi = Math.max(t, w), all = LUMBER_SOLD.map((n) => ({ name: n, ...lumber(n) })).filter((x) => x.t >= lo - 1e-6 && x.w >= hi - 1e-6);
  if (!all.length) return null;
  const best = all.sort((a, b) => a.t * a.w - b.t * b.w)[0], exact = Math.abs(best.t - lo) < 0.5 && Math.abs(best.w - hi) < 0.5, advice = [];
  if (!exact) advice.push(`Section ${r1(lo)} × ${r1(hi)} mm : un ${best.name.replace("x", " × ")} (${best.t} × ${best.w} mm réels) à refendre ou à raboter. Correctif : prendre ${best.t} × ${best.w} mm garde les faces du magasin.`);
  return { name: best.name, t: best.t, w: best.w, exact, advice };
}
/** The shortest length sold that holds L (mm), for a piece of that name — null when none does. */
export const lengthFor = (name, L) => lengthsSold(name).find((x) => x >= L - 1e-6) ?? null;

/** Glossary lines (core/terms.js) : the words of the lumber yard. */
export const STOCK_TERMS = [
  ["Nominal size", "Dimension nominale", "Le nom vendu (« 2 × 4 ») : en pouces, d'avant le séchage et le rabotage."],
  ["Actual size (dressed, dry)", "Dimension réelle (rabotée, sèche)", "Ce que mesure la pièce : un 2 × 4 fait 38 × 89 mm (Wood Handbook, Table 6–6)."],
  ["Dimension lumber", "Bois de charpente (2 po et plus)", "Pièces de 2 à 4 po nominaux d'épaisseur : 2 × 4, 2 × 6, 4 × 4…"],
  ["Board", "Planche (1 po nominal)", "Pièce de moins de 2 po nominaux d'épaisseur : 1 × 4 (19 × 89 mm)…"],
  ["S2S (surfaced two sides)", "Raboté deux faces", "Bois franc vendu par quarts de pouce (4/4, 8/4) ; un 4/4 raboté fait environ 21 mm (Table 6–4)."],
  ["Rip", "Refendre", "Scier dans le sens du fil, pour réduire la largeur."],
  ["Crosscut", "Tronçonner", "Scier en travers du fil, pour mettre à longueur."],
];
