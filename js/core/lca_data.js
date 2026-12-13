/* DynamiteOrbit.ai — DfE : the factors of the life cycle assessment (core/lca.js), each with its source (src, a line of lca_refs.js — the table or
   the page where the number was seen is there) and how it was read (how : the words of core/methods.js). Greenhouse gases only, GWP100 (IPCC AR6),
   kg CO2e ; SI throughout (kg, kWh, m², t·km). Read on 28 November 2026.
   A value of this table is a TYPICAL public value of its family, never the data of the grade or of the supplier actually bought : an EPD, a
   declaration of the maker or a better source replaces it — on the screen (a person), or through the round trip with an AI (lca_ai.js), and the
   line then says who changed it. A value no source we read gives is an EXAMPLE (sure: false, src « dfe-example ») until a person confirms it.
   Pure : data, and one function that finds the factor of a material. */

/** Electricity, kg CO2e per kWh — life cycle, per kWh generated (Ember) ; Québec : the life cycle of the electricity distributed (Hydro-Québec). */
export const GRID = {
  qc: { v: 0.0345, fr: "Hydro-Québec, cycle de vie", src: "hq-lca", how: "read" },
  ca: { v: 0.191, fr: "réseau canadien moyen", src: "ember", how: "read" },
  world: { v: 0.458, fr: "mix mondial moyen", src: "ember", how: "read" },
  asia: { v: 0.525, fr: "réseau chinois (Asie de l'Est)", src: "ember", how: "read" },
};
/** Li-ion cells, cradle-to-gate, kg CO2e per kWh of rated capacity. The base is the NCA battery of the global supply chain (82, read) ; the share of
    electricity in its manufacture (≈ 40 %, read) follows the grid of the cell plant, the rest does not — a combination made by the tool, said. */
const CELL_BASE = 82, CELL_ELEC = 0.4, cellAt = (g) => Math.round(CELL_BASE * (1 - CELL_ELEC + CELL_ELEC * GRID[g].v / GRID.asia.v) * 10) / 10;
export const CELL = Object.fromEntries(["asia", "world", "ca", "qc"].map((g) => [g, { v: cellAt(g), src: "llamas-2023", how: "read", note: g === "asia" ? "Batterie NCA, chaîne d'approvisionnement mondiale (82 kg CO2e/kWh)." : `82 kg CO2e/kWh, la part de l'électricité (≈ 40 %) ramenée au mix « ${GRID[g].fr} » : un calcul de l'outil. Pour comparaison, cells NMC : 75,5 (Mohr et al. 2020) ; plage publiée 39 à 196.` }]));
/** Materials, cradle-to-gate, kg CO2e per kg. eol : its end of life (EOL.materials) ; recycle : its credit in D (EOL.credits) ; fossil : the share of
    the mass that is polymer (a filled grade burns only its polymer). */
export const MAT = {
  "CU-C110": { v: 3.92, term: "Copper flat-rolled (sheet, strip, plate)", src: "ica-semis", how: "read", eol: "metal", recycle: "cu", tags: ["eco"], why: "Cuivre laminé, moyenne mondiale ; il se recycle sans perte de qualité." },
  "CUBE-C17200": { v: 3.92, term: "Copper alloy (beryllium copper)", src: "ica-semis", how: "read", eol: "metal", recycle: "cu", tags: ["toxic"], sure: false, why: "Le facteur du cuivre laminé, faute de mieux ; les poussières de béryllium à l'usinage sont à surveiller (à vérifier sur la fiche de sécurité)." },
  "BRASS-360": { v: 3.92, term: "Copper alloy (leaded brass)", src: "ica-semis", how: "read", eol: "metal", recycle: "cu", tags: ["toxic"], sure: false, why: "Le facteur du cuivre laminé, faute de mieux ; le laiton de décolletage contient du plomb (Repr. 1A, H360FD)." },
  "AL6061-T6": { v: 15.21, term: "Aluminium, primary, rolled plate", src: "iai", how: "read", eol: "metal", recycle: "al", tags: ["eco"], why: "Aluminium primaire mondial (14,8, IAI) + laminage (0,41, European Aluminium) : une somme de l'outil ; aucune valeur propre au 6061 n'a été trouvée." },
  "AL6063-T5": { v: 15.18, term: "Aluminium, primary, extruded", src: "iai", how: "read", eol: "metal", recycle: "al", tags: ["eco"], why: "Aluminium primaire mondial (14,8) + extrusion (0,38, European Aluminium)." },
  "AL5052-H32": { v: 15.21, term: "Aluminium, primary, rolled sheet", src: "iai", how: "read", eol: "metal", recycle: "al", tags: ["eco"], why: "Aluminium primaire mondial (14,8) + laminage (0,41)." },
  "AL-A380": { v: 14.8, term: "Aluminium casting alloy", src: "iai", how: "read", eol: "metal", recycle: "al", tags: ["eco"], sure: false, why: "Le primaire mondial, par prudence : un alliage de fonderie est souvent secondaire — à demander au fondeur." },
  "AL-A356-T6": { v: 14.8, term: "Aluminium casting alloy (primary)", src: "iai", how: "read", eol: "metal", recycle: "al", tags: ["eco"] },
  "STEEL-1018": { v: 2.34, term: "Carbon steel (hot-rolled, global)", src: "worldsteel", how: "read", eol: "metal", recycle: "steel", tags: ["eco"], why: "La bobine laminée à chaud mondiale, pour une barre d'acier au carbone." },
  "SS-304": { v: 7.0, term: "Stainless steel 304", src: "dfe-example", how: "usual", eol: "metal", recycle: "steel", tags: ["eco"], sure: false, why: "Aucune moyenne publique lue (les données de worldstainless sont réservées aux membres) ; un fabricant annonce 1,5 contre une moyenne mondiale de 7, vu en extrait." },
  "SS-316L": { v: 7.0, term: "Stainless steel 316L", src: "dfe-example", how: "usual", eol: "metal", recycle: "steel", tags: ["eco"], sure: false },
  "SS-17-4PH": { v: 7.0, term: "Stainless steel 17-4 PH", src: "dfe-example", how: "usual", eol: "metal", recycle: "steel", tags: ["eco"], sure: false },
  "ABS": { v: 2.69, term: "ABS", src: "pe-abs", how: "read", eol: "abs", tags: ["waste"] },
  "PC-ABS": { v: 2.69, term: "PC/ABS blend (ABS value)", src: "pe-abs", how: "read", eol: "abs", tags: ["waste"], sure: false, why: "La valeur de l'ABS lue ; celle du PC n'a pas pu l'être. Un mélange de deux polymères se recycle rarement." },
  "PMMA": { v: 6.0, term: "PMMA (acrylic), cast sheet", src: "dfe-example", how: "usual", eol: "mixed", tags: ["waste"], sure: false, why: "Aucune valeur lue : l'eco-profile du PMMA (PlasticsEurope, Methacrylates Sector Group) n'a pas été ouvert ; un exemple à remplacer — jusqu'ici la plaque du Rover prenait celui de l'ABS (v0.287.0)." },
  "PC": { v: 3.4, term: "Polycarbonate", src: "pe-unread", how: "usual", eol: "pc", tags: ["waste"], sure: false, why: "Valeur d'usage : l'eco-profile du PC n'a pas pu être ouvert. Brûlé, il rend son carbone fossile ; il contient du bisphénol A résiduel (Repr. 1B, H360F)." },
  "PA66-GF30": { v: 6.4, term: "Polyamide 66, glass filled 30 %", src: "pe-unread", how: "usual", eol: "pa66", fossil: 0.7, tags: ["waste"], sure: false, why: "Valeur d'usage : les eco-profiles du PA66 n'ont pas pu être ouverts. Chargé de verre, il se recycle mal." },
  "PBT-GF30": { v: 4.5, term: "PBT, glass filled", src: "dfe-example", how: "usual", eol: "pet", fossil: 0.7, tags: ["waste"], sure: false },
  "POM": { v: 2.5, term: "POM (acetal)", src: "dfe-example", how: "usual", eol: "mixed", tags: ["waste"], sure: false },
  "PEEK": { v: 20, term: "PEEK", src: "dfe-example", how: "usual", eol: "mixed", tags: ["waste"], sure: false },
  "SILICONE": { v: 5.79, term: "Silicone (PDMS) elastomer", src: "kunz-2026", how: "excerpt", eol: "silicone", tags: [], sure: false, why: "Valeur d'un mastic silicone, vue en résumé ; aucune valeur d'un gel silicone n'a été lue." },
  "PI-FILM": { v: 20, term: "Polyimide film", src: "chakraborty-2026", how: "page", eol: "pi", tags: ["waste"], sure: false, why: "Environ 20 kg CO2e/kg pour un substrat polyimide (modèle du berceau à la tombe, vu en résumé)." },
  "PET-FILM": { v: 2.2, term: "PET film", src: "dfe-example", how: "usual", eol: "pet", tags: ["waste"], sure: false },
  "NOMEX-410": { v: 20, term: "Aramid paper", src: "dfe-example", how: "usual", eol: "aramid", tags: ["waste"], sure: false },
  "EPOXY": { v: 6.7, term: "Epoxy resin (BPA)", src: "pe-unread", how: "usual", eol: "epoxy", tags: ["toxic", "waste"], sure: false, why: "Valeur d'usage : l'eco-profile de la résine époxy n'a pas pu être ouvert. Résine BPA non durcie : Skin Sens. 1 (H317), Aquatic Chronic 2 (H411) ; durcie, elle ne se refond pas." },
  "PU": { v: 2.85, term: "Polyurethane (MDI + polyol)", src: "isopa", how: "read", eol: "pu", tags: ["toxic", "waste"], sure: false, why: "Moyenne du MDI (2,76) et du polyol (2,93), un calcul de l'outil. MDI : Carc. 2 (H351), Resp. Sens. 1 (H334)." },
  "THERMAL-PAD": { v: 5.79, term: "Filled silicone pad", src: "kunz-2026", how: "excerpt", eol: "silicone", fossil: 0.3, tags: [], sure: false },
  "GAP-FILLER": { v: 5.79, term: "Thermal gap filler", src: "kunz-2026", how: "excerpt", eol: "silicone", fossil: 0.3, tags: [], sure: false },
  "GENERIC-COMPONENT": { v: 5.0, term: "Electronic component (plastic body)", src: "dfe-example", how: "own", eol: "mixed", tags: [], sure: false },
};
/** A material the table does not hold : by its family, said « to verify ». */
export function matFactor(id, mat) {
  if (MAT[id]) return MAT[id];
  const c = mat && mat.cls, near = c === "metal" ? MAT["STEEL-1018"] : c === "plastic" ? MAT.ABS : c === "elastomer" ? MAT.SILICONE : MAT["GENERIC-COMPONENT"];
  return { ...near, sure: false, why: `Aucun facteur pour « ${id} » : celui d'une matière voisine (${near.term}), à remplacer.` };
}
/** The recycled grades of the alternatives, kg CO2e per kg. Aluminium : remelting + rolling, both read ; copper : no number read. */
export const RECYCLED = { al: { v: 0.67, src: "european-aluminium", how: "read" }, cu: { v: 1.0, src: "dfe-example", how: "usual", example: true } };

/** Processes : kWh per kg (per : "input" — what goes in, or "removed" — what is taken off), scrap (the share lost on the way, counted in A1). */
export const PROC = {
  injection_molding: { label: "Injection molding", fr: "moulage par injection", kwh: 2.63, per: "input", scrap: 0.05, src: "doe-2017", how: "read", tags: [], why: "Énergie sur site de l'injection (PP, moyenne des États-Unis), tous vecteurs comptés comme de l'électricité : prudent. Carottes et canaux : 5 % d'exemple, rebroyés." },
  extrusion_plastic: { label: "Plastic profile extrusion", fr: "extrusion plastique", kwh: 1.51, per: "input", scrap: 0.03, src: "doe-2017", how: "read", tags: ["eco"], why: "Énergie sur site de l'extrusion de profilés (PVC) ; procédé continu, peu de chutes (3 %, exemple)." },
  cnc_milling: { label: "CNC milling", fr: "usinage CNC", kwh: 1.3, per: "removed", scrap: 0, src: "gutowski-2006", how: "read", tags: [], why: "Électricité par kg d'aluminium enlevé : milieu de la plage publiée (0,36 à 2,2 kWh/kg) ; elle monte quand le débit de copeaux baisse." },
  cnc_turning: { label: "CNC turning", fr: "tournage CNC", kwh: 1.3, per: "removed", scrap: 0, src: "gutowski-2006", how: "read", tags: [], why: "Électricité par kg enlevé, milieu de la plage publiée pour l'usinage." },
  sheet_metal: { label: "Sheet metal (laser cutting + bending)", fr: "tôlerie", kwh: 1.0, per: "input", scrap: 0.15, src: "dfe-example", how: "usual", sure: false, tags: [], why: "Aucune source lue : énergie et squelette de tôle d'exemple." },
  laser_cut: { label: "Precision laser cutting", fr: "découpe laser", kwh: 1.0, per: "input", scrap: 0.2, src: "dfe-example", how: "usual", sure: false, tags: [], why: "Aucune source lue : énergie et squelette d'exemple." },
  extrusion_al: { label: "Aluminium extrusion", fr: "extrusion aluminium", kwh: 0, per: "input", scrap: 0.1, src: "european-aluminium", how: "read", tags: ["eco"], why: "L'extrusion est déjà dans le facteur de la matière (0,38) ; chutes de bout recyclées (10 %, exemple)." },
  die_casting: { label: "High pressure die casting", fr: "fonderie sous pression", kwh: 3.0, per: "input", scrap: 0.1, src: "dfe-example", how: "usual", sure: false, tags: [], why: "Aucune source lue : fusion et maintien du métal, valeur d'exemple." },
  purchased: { label: "Forming at the supplier (stamping, bending, laser welding)", fr: "mise en forme chez le fournisseur", kwh: 0.5, per: "input", scrap: 0.1, src: "dfe-example", how: "usual", sure: false, tags: [], why: "Pièce achetée : découpe, pliage et soudage chez le fournisseur ; aucune source lue pour le soudage laser — énergie et chute d'exemple." },
};
/** Printed boards, populated : kg CO2e per kg of board, by layers (the published 100 to 250, rising with the layers — the steps between are the
    tool's). The finish and the reflow are inside ; their lines carry only what they say of substances. */
export const PCBA = {
  board: { 2: 100, 4: 175, 6: 250 }, src: "furushima-2017", how: "read",
  why: "Carte peuplée de composants actifs, de 100 à 250 kg CO2e/kg selon les couches (Furushima et al. 2017) ; une autre étude donne 29 kg CO2e/kg pour un BMS entier (Llamas-Orozco et al. 2023) : l'électronique est la plus grande incertitude du bilan. Stratifié FR4 bromé (TBBPA : Carc. 1B, H350) : il ne se recycle pas, il se broie pour en tirer les métaux.",
  enig: { src: "clp-annex-vi", how: "read", why: "Nickel chimique et or, compris dans le facteur de la carte : le bain dépose du nickel à partir de sulfate de nickel (Carc. 1A H350i, Repr. 1B H360D, Resp. Sens. 1 H334)." },
  smt: { src: "clp-annex-vi", how: "read", why: "Refusion sans plomb (SAC : étain, argent, cuivre, aucun classement harmonisé), comprise dans le facteur de la carte ; le plomb d'une brasure SnPb est Repr. 1A (H360FD)." },
};
/** End of life. C : up to the end of waste (collection, dismantling, shredding — or burning) ; D : the recovery beyond, net of its own burdens (EN 15804). */
export const EOL = {
  cells: {
    hydro: { v: 0.2, fr: "Mise en décharge électrique, démontage, broyage pour hydrométallurgie", term: "Discharge, dismantling, shredding (hydrometallurgy)", src: "dfe-example", how: "usual", sure: false, tags: ["toxic"], why: "Jusqu'à la black mass, valeur d'exemple. L'électrolyte LiPF6 se décompose en HF (H330, H310, H300, H314) si les cells sont mal traitées." },
    pyro: { v: 0.2, fr: "Mise en décharge électrique, démontage pour pyrométallurgie", term: "Discharge, dismantling (pyrometallurgy)", src: "dfe-example", how: "usual", sure: false, tags: ["toxic", "waste"], why: "Valeur d'exemple. Au four, le graphite, les plastiques et l'électrolyte brûlent, l'aluminium et le lithium partent en scorie (EverBatt)." },
  },
  materials: {
    metal: { v: 0.05, fr: "Tri et broyage pour recyclage", term: "Sorting and shredding", src: "dfe-example", how: "usual", sure: false, tags: ["eco"], why: "Démontage, tri, broyage : peu d'énergie, valeur d'exemple." },
    pc: { carbon: 0.756, fr: "Incinération avec récupération d'énergie", term: "Incineration (fossil carbon)", src: "dfe-own", how: "own", tags: ["waste"], why: "Polycarbonate C16H14O3." },
    abs: { carbon: 0.85, fr: "Incinération", term: "Incineration (fossil carbon)", src: "dfe-own", how: "own", tags: ["waste"], why: "ABS, carbone selon sa composition moyenne." },
    pa66: { carbon: 0.637, fr: "Incinération", term: "Incineration (fossil carbon)", src: "dfe-own", how: "own", tags: ["waste"], why: "Polyamide 66 C12H22N2O2." },
    pet: { carbon: 0.625, fr: "Incinération", term: "Incineration (fossil carbon)", src: "dfe-own", how: "own", tags: ["waste"], why: "PET C10H8O4." },
    pi: { carbon: 0.691, fr: "Incinération", term: "Incineration (fossil carbon)", src: "dfe-own", how: "own", tags: ["waste"], why: "Polyimide C22H10N2O5." },
    aramid: { carbon: 0.706, fr: "Incinération", term: "Incineration (fossil carbon)", src: "dfe-own", how: "own", tags: ["waste"], why: "Aramide C14H10N2O2." },
    silicone: { carbon: 0.324, fr: "Incinération", term: "Incineration (fossil carbon)", src: "dfe-own", how: "own", tags: [], why: "PDMS (C2H6OSi)n : son silicium reste en silice." },
    epoxy: { carbon: 0.72, fr: "Incinération (ne se refond pas)", term: "Incineration (thermoset)", src: "dfe-own", how: "own", tags: ["waste"], why: "Résine époxy de bisphénol A durcie, carbone selon sa formule moyenne." },
    pu: { carbon: 0.6, fr: "Incinération", term: "Incineration (thermoset)", src: "dfe-own", how: "own", tags: ["waste", "toxic"], why: "Polyuréthane, carbone selon sa composition moyenne ; sa combustion dégage des gaz azotés toxiques." },
    mixed: { v: 2.0, fr: "Élimination (incinération)", term: "Disposal", src: "dfe-example", how: "usual", sure: false, tags: ["waste"], why: "Matière mal identifiée : brûlée, valeur d'exemple." },
  },
  weee: { v: 0.3, fr: "Filière DEEE : broyage, récupération des métaux", term: "WEEE treatment", src: "dfe-example", how: "usual", sure: false, tags: ["waste", "toxic"], why: "Valeur d'exemple. Le stratifié bromé (TBBPA : Carc. 1B, H350) brûle en four de cuivre : les fumées se traitent." },
  credits: {
    cu: { v: 2.92, rate: 0.9, fr: "cuivre refondu", term: "Copper recycling credit", src: "dfe-example", how: "usual", sure: false, why: "Aucun crédit publié lu : le cuivre laminé (3,92) moins un cuivre recyclé d'exemple (1,0). Taux de récupération de 90 %, exemple." },
    al: { v: 14.54, rate: 0.9, fr: "aluminium refondu", term: "Aluminium recycling credit", src: "european-aluminium", how: "read", why: "Charge évitée : le primaire mondial (14,8) moins la refonte (0,26). Taux de récupération de 90 %, exemple." },
    steel: { v: 1.42, rate: 1, fr: "acier refondu", term: "Steel recycling credit", src: "worldsteel", how: "read", why: "Le module D publié pour l'acier (−1,42 par kg, recyclage en fin de vie de 95 % compris)." },
    cells: { by: { hydro: 21.05, pyro: 13.81 }, fr: "nickel, cobalt, lithium et cuivre récupérés", term: "Battery materials recycling credit", src: "mohr-2020", how: "read", why: "Par kWh de cells, net du procédé : 75,5 à la production, 54,45 à 61,69 après recyclage ; la pyrométallurgie prend le bas de la plage, l'hydrométallurgie le haut — une lecture de l'outil." },
    pcba: { v: 2.0, fr: "cuivre, or, argent et étain des cartes", term: "PCB metals recovery credit", src: "dfe-example", how: "usual", sure: false, why: "Valeur d'exemple : métaux récupérés au four de cuivre." },
  },
  secondLife: { v: 56, src: "llamas-2023", how: "read", why: "Second use en stockage stationnaire : une batterie LFP neuve évitée (≈ 56 kg CO2e/kWh), par kWh restant ; 70 à 80 % de capacité restante (JRC SASLAB) ; toute la charge reste sur la première vie (α = β = 0, un des cas du JRC). Déclaré en D." },
};
/** Transport, kg CO2e per t·km ; km : the example distance. No source read. */
export const MOVE = { sea: { v: 0.016, km: 20000, fr: "porte-conteneurs, Asie → Québec", src: "dfe-example", how: "usual" }, truck: { v: 0.1, km: 1000, fr: "camion", src: "dfe-example", how: "usual" } };
/** The module put together. No source read : examples. */
export const BUILD = {
  energy: { kwh: 2.0, fr: "soudage laser, vissage, contrôle", why: "Énergie d'exemple par module : soudage laser des languettes, vissage, mesures." },
  product: { kwh: 2.0, fr: "vissage, câblage, contrôle", why: "Énergie d'exemple pour assembler le produit : vissage, câblage, contrôle." },
  wood: { kwh: 0.3, fr: "vissage, collage, ponçage à la main", why: "Énergie d'exemple pour assembler un meuble de bois : visseuse, ponceuse, quelques heures d'outils à main électriques (0,3 kWh), d'usage, aucune source lue." },
  test: { loss: 0.1, why: "Un cycle de charge et de décharge au banc : environ 10 % de l'énergie du module perdue (rendement aller-retour), valeur d'exemple." },
};
/** What a line says beyond its numbers : the cells, the electromechanical parts, the finishes found in a material, the wire bonds and their encapsulant. */
export const HOOKS = {
  cell: { why: "Cathode riche en nickel : l'oxyde de lithium-nickel-cobalt est Carc. 1A (H350i), H330, H372, H317, H410 (CLP annexe VI) ; électrolyte LiPF6 (H314, H372, H301 notifiés), qui libère du HF en cas d'incident." },
  component: { v: 29.39, src: "llamas-2023", how: "read", why: "Composant électromécanique (contacteur, connecteur) : contacts argentés, bobine, électronique. Le facteur d'un BMS d'une batterie (29,39 kg CO2e/kg) faute de mieux — à remplacer par la déclaration du fabricant (EPD)." },
  finishes: [
    { id: "zinc", label: "Zinc plating", test: (p, mat) => /zinc plated/i.test((mat && mat.name) || ""), v: 0.6, src: "dfe-example", how: "usual", tags: ["toxic"], why: "Bain de zingage et passivation, valeur d'exemple : une passivation au chrome hexavalent (Cr VI) est cancérogène et restreinte ; la trivalente (Cr III) ne l'est pas — à spécifier (non relu dans les textes)." },
  ],
  bonds: { perCell: 2, gEach: 0.005, kwhEach: 0.0005, src: "dfe-example", how: "usual", why: "Hypothèse d'exemple : 2 wirebonds aluminium par cell (+ et −), 5 mg chacun ; pas encore dans les pièces.", bondWhy: "Soudage ultrasonique à froid : ni flux, ni soudure, ni fumée. Énergie d'exemple." },
  encapsulants: {
    silicone: { label: "silicone gel", mat: "SILICONE", gEach: 0.1, kwhKg: 0.5, eol: "silicone", cure: "Silicone dispensing (RT or low-temperature cure)", src: "reach-2024-1328", how: "read", tags: ["eco"], why: "Gel silicone sur chaque pied de wirebond, 0,1 g d'exemple : il se décolle au démontage — réparation, second use et recyclage restent possibles. Résidus de siloxanes D4 / D5 / D6 : interdits à 0,1 % et plus depuis le 6 juin 2026 (REACH) — le demander au fournisseur.", cureWhy: "Polymérisation à température ambiante ou en four doux, énergie d'exemple." },
    epoxy: { label: "epoxy glob-top", mat: "EPOXY", gEach: 0.1, kwhKg: 3.0, eol: "epoxy", cure: "Epoxy glob-top dispensing and thermal cure", src: "clp-annex-vi", how: "read", tags: ["toxic", "waste"], why: "Glob-top epoxy, 0,1 g d'exemple par wirebond : la résine BPA non durcie est Skin Sens. 1 (H317) et Aquatic Chronic 2 (H411), le bisphénol A Repr. 1B (H360F) ; durci, il ne se retire pas et bloque le démontage.", cureWhy: "Cuisson typique d'une heure vers 150 °C, énergie d'exemple." },
    pu: { label: "polyurethane", mat: "PU", gEach: 0.1, kwhKg: 1.0, eol: "pu", cure: "Polyurethane dispensing", src: "clp-annex-vi", how: "read", tags: ["toxic", "waste"], why: "Polyuréthane souple, 0,1 g d'exemple : MDI à la mise en œuvre (Carc. 2 H351, Resp. Sens. 1 H334, Skin Sens. 1 H317) ; difficile à retirer.", cureWhy: "Polymérisation à température ambiante ou en four doux, énergie d'exemple." },
  },
};
