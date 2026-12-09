/* DynamiteOrbit.ai — wood : the species, the panels and what wood does with moisture (JP, 9 décembre 2026 : « le bois d'abord » — the
   first process of the do-it-yourself front : boxes, racks, jigs, a luthier's template, a school project).
   Solid wood values are those of the USDA Forest Products Laboratory, Wood Handbook — Wood as an Engineering Material, FPL-GTR-282
   (2021), READ on its chapter PDFs (Treesearch) : each value says its table and its page. Clear, straight-grained wood at 12 % moisture
   content : a board with knots, cross grain or checks is weaker, and the handbook says so (chap. 5). Wood is ORTHOTROPIC : E and the
   strength below are ALONG the grain ; across the grain it is far weaker and far softer — what reads one number reads the grain too.
   The panels (plywood, MDF) are written from usage : the composite chapter read gives no figure. Pure : no page, no import. */

/** The chapters read, with where (Treesearch, the Forest Service research site ; the FPL site answered 502 on 9 December 2026). */
export const WOOD_SOURCES = {
  ch4: { title: "Wood Handbook (FPL-GTR-282, 2021), chap. 4 — Moisture relations and physical properties of wood (Glass, Zelinka)", url: "https://research.fs.usda.gov/download/treesearch/62243.pdf" },
  ch5: { title: "Wood Handbook (FPL-GTR-282, 2021), chap. 5 — Mechanical properties of wood (Senalik, Farber)", url: "https://research.fs.usda.gov/download/treesearch/62244.pdf" },
  ch6: { title: "Wood Handbook (FPL-GTR-282, 2021), chap. 6 — Commercial lumber, round timbers, and ties", url: "https://research.fs.usda.gov/download/treesearch/62245.pdf" },
  ch8: { title: "Wood Handbook (FPL-GTR-282, 2021), chap. 8 — Fastenings (Rammer)", url: "https://research.fs.usda.gov/download/treesearch/62253.pdf" },
  ch13: { title: "Wood Handbook (FPL-GTR-282, 2021), chap. 13 — Drying and control of moisture content and dimensional changes (Bergman)", url: "https://research.fs.usda.gov/download/treesearch/62261.pdf" },
};

/* One row per species. G : specific gravity at 12 % MC · MOR : modulus of rupture (static bending), MPa · E : modulus of elasticity
   (bending), GPa · comp : compression parallel to grain, MPa · shear : shear parallel to grain, MPa · hard : side hardness, N — Table 5–3a
   (12 % MC rows ; kPa read, written in MPa). S : shrinkage green → ovendry, % of the green dimension, radial / tangential / volumetric —
   Table 4–3, p. 4–9. C : dimensional change coefficients, radial / tangential, per 1 % of moisture content between 6 and 14 % — Table 13–5,
   p. 13–17. k : thermal conductivity at 12 % MC, W/m.K — Table 4–7. nu : Poisson's ratio µLR — Table 5–2, p. 5–3 (`nuOf` : the species
   whose value stands in when the table has none). */
const W = (id, name, fr, kind, color, page5, G, MOR, E, comp, shear, hard, S, C, k, page4k, nu, nuOf = null) =>
  ({ id, name, fr, kind, color, G, MOR, E, comp, shear, hard, S, C, k, nu, nuOf, at: { mech: `Table 5–3a, p. ${page5}`, shrink: "Table 4–3, p. 4–9", dcc: "Table 13–5, p. 13–17", k: `Table 4–7, p. ${page4k}`, nu: "Table 5–2, p. 5–3" } });
export const WOOD_SPECIES = [
  W("WOOD-PINE-EW", "Eastern white pine", "Pin blanc", "softwood", "#e8d3a6", "5–7", 0.35, 59, 8.5, 33.1, 6.2, 1700, { R: 2.1, T: 6.1, V: 8.2 }, { R: 0.00071, T: 0.00212 }, 0.11, "4–16", 0.329, "Pine, western white"),
  W("WOOD-SPRUCE-B", "Black spruce (SPF)", "Épinette noire (SPF)", "softwood", "#eedcb4", "5–8", 0.42, 74, 11.1, 41.1, 8.5, 2400, { R: 4.1, T: 6.8, V: 11.3 }, { R: 0.00141, T: 0.00237 }, 0.12, "4–16", 0.372, "Spruce, Sitka"),
  W("WOOD-DFIR", "Douglas-fir (coast)", "Douglas taxifolié (côte)", "softwood", "#d9a873", "5–7", 0.48, 85, 13.4, 49.9, 7.8, 3200, { R: 4.8, T: 7.6, V: 12.4 }, { R: 0.00165, T: 0.00267 }, 0.14, "4–16", 0.292),
  W("WOOD-BASSWOOD", "American basswood", "Tilleul d'Amérique", "hardwood", "#efe2c2", "5–4", 0.37, 60, 10.1, 32.6, 6.8, 1800, { R: 6.6, T: 9.3, V: 15.8 }, { R: 0.00230, T: 0.00330 }, 0.11, "4–15", 0.364),
  W("WOOD-CHERRY", "Black cherry", "Cerisier tardif", "hardwood", "#b0623e", "5–4", 0.50, 85, 10.3, 49.0, 11.7, 4200, { R: 3.7, T: 7.1, V: 11.5 }, { R: 0.00126, T: 0.00248 }, 0.15, "4–15", 0.392),
  W("WOOD-MAPLE-S", "Sugar maple (hard maple)", "Érable à sucre", "hardwood", "#e9d6b0", "5–5", 0.63, 109, 12.6, 54.0, 16.1, 6400, { R: 4.8, T: 9.9, V: 14.7 }, { R: 0.00165, T: 0.00353 }, 0.18, "4–15", 0.424),
  W("WOOD-OAK-NR", "Northern red oak", "Chêne rouge", "hardwood", "#c58f62", "5–5", 0.63, 99, 12.5, 46.6, 12.3, 5700, { R: 4.0, T: 8.6, V: 13.7 }, { R: 0.00137, T: 0.00304 }, 0.18, "4–15", 0.350, "Oak, red"),
  W("WOOD-BIRCH-Y", "Yellow birch", "Bouleau jaune (merisier)", "hardwood", "#e2c393", "5–4", 0.62, 114, 13.9, 56.3, 13.0, 5600, { R: 7.3, T: 9.5, V: 16.8 }, { R: 0.00256, T: 0.00338 }, 0.18, "4–15", 0.426),
  W("WOOD-ASH-W", "White ash", "Frêne blanc", "hardwood", "#ddc9a3", "5–4", 0.60, 106, 12.0, 51.1, 13.2, 5900, { R: 4.9, T: 7.8, V: 13.3 }, { R: 0.00169, T: 0.00274 }, 0.17, "4–15", 0.371),
];

/* The panels sold where one buys wood : values of USAGE (the chapter on composites read gives no number) — the maker's sheet prevails.
   thick : thicknesses usually sold, mm (usage ; to check where it is bought) · face : a plywood has a face grain, MDF none. */
export const WOOD_PANELS = [
  { id: "PLY-BIRCH", name: "Birch plywood (all-birch, many plies)", fr: "Contreplaqué de bouleau (multiplis)", color: "#e6cfa0", rho: 0.68, E: 8.0, MOR: 50, face: true, laser: true, thick: [3, 4, 6, 9, 12, 15, 18] },
  { id: "PLY-SOFTWOOD", name: "Softwood plywood (sheathing, Douglas-fir or SPF)", fr: "Contreplaqué de résineux (revêtement)", color: "#d9b880", rho: 0.50, E: 6.0, MOR: 30, face: true, laser: false, thick: [9.5, 12.5, 15.5, 18.5] },
  { id: "MDF", name: "MDF (medium-density fibreboard)", fr: "MDF (panneau de fibres à densité moyenne)", color: "#b89a74", rho: 0.75, E: 3.5, MOR: 30, face: false, laser: true, thick: [3, 6, 9, 12, 16, 19] },
];
const PANEL_BASIS = "Valeurs d'usage d'un panneau courant, non lues : le chapitre 11 du Wood Handbook (édition 2010, lu) ne donne aucun nombre pour le contreplaqué ni le MDF. La fiche du fabricant fait foi ; un panneau n'a ni le E ni la résistance d'un bois massif, et un MDF n'a pas de fil.";

/** Density at 12 % MC, g/cm³ : ρ12 = G12 · (1 + 12/100) · ρ water — the relation of chap. 4 (Table 4–6a, p. 4–13 : G 0.50 at 12 % → 560 kg/m³). */
export const rho12 = (G) => Math.round(G * 1.12 * 1000) / 1000;

/** The rows of cad/materials.js MATERIALS for the wood : the species, then the panels. cls « wood ». */
export const WOOD_MATERIALS = [
  ...WOOD_SPECIES.map((s) => ({ id: s.id, name: s.name, fr: s.fr, cls: "wood", rho: rho12(s.G), conductive: false, cti: 175, color: s.color, k: s.k, E: s.E, wood: { kind: s.kind, grain: true }, processes: ["woodworking"],
    basis: `Wood Handbook (FPL-GTR-282, 2021), lu : ${s.at.mech} (bois sans défaut à 12 % d'humidité), retrait ${s.at.shrink}, coefficients ${s.at.dcc}, conductivité ${s.at.k}. Masse volumique ρ12 = G12 × 1,12 (chap. 4). CTI : 175 (le groupe le plus bas), pris d'office par prudence, non lu. Un bois a ses valeurs le long du fil, bien moindres en travers.` })),
  ...WOOD_PANELS.map((p) => ({ id: p.id, name: p.name, fr: p.fr, cls: "wood", rho: p.rho, conductive: false, cti: 175, color: p.color, k: 0.13, E: p.E, wood: { kind: "panel", grain: p.face }, processes: p.laser ? ["woodworking", "laser_cut"] : ["woodworking"], basis: PANEL_BASIS })),
];
export const isWood = (m) => !!(m && m.cls === "wood");
export const species = (id) => WOOD_SPECIES.find((s) => s.id === id) || null;
export const panel = (id) => WOOD_PANELS.find((p) => p.id === id) || null;

/* ---------------------------------------------------------------- moisture : shrinkage and movement */
/** Fiber saturation point, % MC : 30 % when unknown (chap. 4, p. 4–10, Eq. 4–9). */
export const FSP = 30;
/** Moisture content recommended at installation, interior woodwork and furniture, most areas of the United States : average 8 %, single pieces
    6 to 10 % (Table 13–2, p. 13–5). The range a piece of furniture lives in, indoors. */
export const INDOOR_MC = { avg: 8, range: [6, 10], at: "Table 13–2, p. 13–5" };
/** Percent shrinkage from green to a moisture content x (Eq. 4–9, p. 4–10) : Sx = S0 · (1 − x / FSP), 0 above the fiber saturation point. */
export const shrinkTo = (S0, x, fsp = FSP) => (x >= fsp ? 0 : S0 * (1 - x / fsp));
/** Change of a dimension D between two moisture contents, within 6 to 14 % (Eq. 13–3, p. 13–16) : ΔD = D · C · (MF − MI) — C tangential for the
    width of a flat-sawn board (or a board of unknown sawing), radial for a quarter-sawn one ; negative when it dries. mm in, mm out. */
export const movement = (D, C, mcFrom, mcTo) => D * C * (mcTo - mcFrom);
/** How much a piece of this species moves across its grain over the indoor range (6 → 10 %) : { mm, C, range } — null for a panel or an unknown wood. */
export function seasonalMove(id, width, opts = {}) {
  const s = species(id); if (!s || !(width > 0)) return null;
  const C = opts.quarter ? s.C.R : s.C.T, [a, b] = opts.range || INDOOR_MC.range;
  return { mm: Math.round(movement(width, C, a, b) * 100) / 100, C, range: [a, b], how: opts.quarter ? "radial, débit sur quartier :" : "tangentiel, débit sur dosse ou inconnu :" };
}

/* ---------------------------------------------------------------- grain */
/** The axis along the fibres, in the frame of the part : "x" | "y" | "z" ; null when not declared. */
export const GRAIN_AXES = ["x", "y", "z"];
export const grainOf = (spec) => (spec && GRAIN_AXES.includes(spec.grain) ? spec.grain : null);
/** Across the grain, the width that moves : of the two dimensions other than the grain, the larger (the smaller is the thickness). */
export function acrossGrain(dims, grain) {
  const g = GRAIN_AXES.indexOf(grain); if (g < 0 || !dims) return null;
  const other = [0, 1, 2].filter((k) => k !== g).map((k) => dims[k]).sort((a, b) => b - a);
  return { width: other[0], thick: other[1], along: dims[g] };
}

/* ---------------------------------------------------------------- wood screws (chap. 8) */
/** The holes of a wood screw of shank diameter d (mm) : lead hole for the thread ≈ 70 % of the ROOT diameter in a softwood, ≈ 90 % in a hardwood
    (p. 8–11 : the withdrawal equation holds for such lead holes) ; in the part it holds, the shank part of the lead hole = the shank or slightly
    smaller (p. 8–12). The root diameter of a wood screw is not in the handbook : taken of USAGE at 0.65 × d unless given. Penetration of the
    threaded part in the part that holds the point ≥ 7 × d for the full lateral load (p. 8–11) ; end distance ≥ the thickness of the side member,
    edge distance ≥ half of it (p. 8–11). The clearance hole in the side member is d + 0.5 mm : usage, so that the joint pulls tight. */
export function screwHoles(d, kind = "softwood", root = null) {
  const r = root || 0.65 * d, k = kind === "hardwood" ? 0.9 : kind === "panel" ? 0.85 : 0.7, half = (v) => Math.round(v * 2) / 2;
  return { d, root: r, rootUsual: !root, pilot: Math.max(1, half(r * k)), pilotShare: k, clearance: half(d + 0.5), penetration: 7 * d,
    endMin: (side) => side, edgeMin: (side) => side / 2, at: "Wood Handbook chap. 8, p. 8–11 et 8–12" };
}
/** Withdrawal from end grain ≈ 75 % of side grain (p. 8–11) ; fibreboard edge against face : K 44.3 against 57.3 (Eq. 8–12, p. 8–11) — about 77 %. */
export const END_GRAIN_SHARE = 0.75, MDF_EDGE_SHARE = Math.round((44.3 / 57.3) * 100) / 100;

/* ---------------------------------------------------------------- the router and the saw (usage) */
/** Smallest inside radius a hand or table router leaves : a Ø 6 mm (1/4 in.) bit — usage, not read. The kerf of a saw blade : about 3 mm ; of a
    CO2 laser in plywood or MDF : about 0.2 mm — usage, not read ; the shop or the blade prevails. */
export const ROUTER_R = 3, SAW_KERF = 3.2, LASER_KERF_WOOD = 0.2;

/** The words of woodworking, as the trade says them in English, with their French : [English, French, what it is] — for the glossary. */
export const WOOD_TERMS = [
  ["Grain (grain direction)", "fil du bois", "le sens des fibres ; le bois est fort et stable le long du fil, faible et mobile en travers"], ["Short grain", "bois à fibres courtes", "une pièce plus longue en travers du fil que le long : elle casse"],
  ["End grain", "bois de bout", "la face où les fibres sont coupées en travers ; une vis y tient mal"], ["Flat-sawn (plain-sawn)", "débit sur dosse", "planche sciée tangentiellement aux cernes : elle bouge le plus en largeur"],
  ["Quarter-sawn", "débit sur quartier", "planche sciée selon les rayons : elle bouge moins en largeur"], ["Moisture content (MC)", "taux d'humidité du bois", "la masse d'eau sur la masse anhydre, en %"],
  ["Seasonal movement", "jeu du bois (mouvement saisonnier)", "le gonflement et le retrait en travers du fil quand l'humidité de l'air change"], ["Dimensional change coefficient", "coefficient de variation dimensionnelle", "la variation de cote par point d'humidité, entre 6 et 14 %"],
  ["Kerf", "trait de scie (ou de laser)", "la largeur de matière que la lame ou le faisceau enlève"], ["Panel saw", "scie à panneaux", "la scie qui débite les grands panneaux"],
  ["Router", "défonceuse", "l'outil qui creuse rainures, poches et feuillures avec une fraise tournante"], ["Router bit", "fraise de défonceuse", "son rayon reste dans les angles rentrants"],
  ["Pilot hole (lead hole)", "avant-trou", "le trou percé pour le filet d'une vis à bois"], ["Clearance hole", "trou de passage", "le trou de la pièce que la vis traverse, un peu plus grand qu'elle"],
  ["Plywood", "contreplaqué", "des plis de placage collés à fils croisés : stable dans son plan"], ["MDF (medium-density fibreboard)", "panneau de fibres à densité moyenne", "des fibres de bois pressées et collées, sans fil"],
  ["Finger joint (box joint)", "assemblage à doigts (à entailles droites)", "des doigts rectangulaires qui s'emboîtent au coin d'une boîte"], ["Dowel", "tourillon", "une cheville ronde collée dans deux trous"],
  ["Dado", "rainure (en travers du fil)", "une rainure à fond plat qui reçoit le bout d'une tablette"], ["Rabbet", "feuillure", "un épaulement le long d'un bord, qui reçoit un fond ou un panneau"],
  ["Cut list", "liste de débit", "chaque pièce de bois : quantité, épaisseur × largeur × longueur, fil, matière"], ["Clear wood", "bois sans défaut", "sans nœud, gerce ni fil tranché : les valeurs des tables"],
];
