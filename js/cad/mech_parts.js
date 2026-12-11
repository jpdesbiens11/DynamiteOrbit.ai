/* DynamiteOrbit.ai — commercial mechanical parts, made by the tool from the dimensions of their standards (JP, 5 décembre 2026 : « improve
   commercial part libraries mec… and all ») : socket and button head screws, countersunk and pan head screws, hex nuts, washers, heat-set
   inserts, hex standoffs, dowel pins, deep groove ball bearings, O-rings, retaining rings, cable glands, rubber feet, 4 mm banana jacks.
   Each family names its standard (or says it has none), the dimensions it is built from and HOW they were checked (`dims`, `basis`) : a
   table compared with a public page, a value typed from memory, a typical value of a kind of part. No maker's drawing nor model enters the
   repository ; the threads are not drawn (the hole of a nut, of an insert is at the nominal diameter, said on the part). Pure : a family and
   its size give the solids (an axisymmetric profile revolved about Z, prisms, cuts), core/mech_place.js and the screens make parts of them. */

import { WOOD_HARDWARE } from "./mech_parts_wood.js";
import { STORE_HARDWARE, STORE_AISLES } from "./mech_parts_store.js";

/** How the dimensions of a family were checked. */
export const MECH_DIMS = {
  read: { label: "cotes lues", tone: "ok", hint: "La table de la norme, comparée à une page publique ouverte et lue (dite dans « basis »)." },
  typed: { label: "cotes à vérifier", tone: "warn", hint: "Cotes de la norme saisies de mémoire : bonnes pour une conception, à comparer à la fiche du fournisseur avant de commander." },
  typical: { label: "valeurs typiques", tone: "info", hint: "Une pièce de ce genre, sans norme qui fixe ses cotes : l'ordre de grandeur courant ; la fiche de la pièce achetée fait foi." },
};
/** The groups, in the order a designer looks for them : a colour and a pictogram each (the visual rule of the platform). */
export const MECH_GROUPS = [
  { id: "screw", label: "Screws", fr: "Vis", icon: "bolt", color: "#3d86e6" }, { id: "nut", label: "Nuts", fr: "Écrous", icon: "bolt", color: "#25ad9f" },
  { id: "washer", label: "Washers", fr: "Rondelles", icon: "bolt", color: "#8a7df0" }, { id: "insert", label: "Inserts and standoffs", fr: "Inserts et entretoises", icon: "layers", color: "#ee8a32" },
  { id: "pin", label: "Pins and retaining rings", fr: "Goupilles et circlips", icon: "mate", color: "#e5484d" }, { id: "bearing", label: "Bearings and seals", fr: "Roulements et joints", icon: "refresh", color: "#46b97c" },
  { id: "panel", label: "Panel and feet", fr: "Passages, pieds, douilles", icon: "power", color: "#a0744c" },
  { id: "harness", label: "Harness clips", fr: "Attaches de harnais", icon: "link", color: "#0f766e" },
  { id: "wood", label: "Wood hardware", fr: "Quincaillerie du bois", icon: "saw", color: "#a16207" },
  ...STORE_AISLES,      // the two aisles of the Magasins of the Bricoleur : cad/mech_parts_store.js
];
const SIZES = ["M2", "M2.5", "M3", "M4", "M5", "M6", "M8", "M10", "M12"], P = { M2: 0.4, "M2.5": 0.45, M3: 0.5, M4: 0.7, M5: 0.8, M6: 1, M8: 1.25, M10: 1.5, M12: 1.75 };
const D = (s) => parseFloat(String(s).slice(1));
const LENGTHS = [3, 4, 5, 6, 8, 10, 12, 14, 16, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80];
const lengthsOf = (d, lo = 1.5, hi = 12) => LENGTHS.filter((l) => l >= lo * d - 1e-9 && l <= Math.max(hi * d, 20) + 1e-9);
const tbl = (cols, rows) => Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, Object.fromEntries(cols.map((c, i) => [c, v[i]]))]));

/** The families. sizes : size → its dimensions (mm) ; lengths(size) → the lengths it is sold in, when it has one. */
export const MECH_FAMILIES = {
  iso4762: { group: "screw", label: "Socket head cap screw", fr: "Vis à tête cylindrique à six pans creux", std: "ISO 4762", shape: "cap", material: "SS-304", dims: "read",
    sizes: tbl(["dk", "k", "s"], { M2: [3.8, 2, 1.5], "M2.5": [4.5, 2.5, 2], M3: [5.5, 3, 2.5], M4: [7, 4, 3], M5: [8.5, 5, 4], M6: [10, 6, 5], M8: [13, 8, 6], M10: [16, 10, 8], M12: [18, 12, 10] }), lengths: (s) => lengthsOf(D(s)),
    basis: "Tête dk et k maximales, six pans creux s nominal : la table de M2 à M12 comparée à https://fasten.it/norms/norm/din_en_iso_4762 (page d'un fournisseur, pas le texte de la norme), identique. Le filet n'est pas dessiné : la tige est au diamètre nominal." },
  iso7380: { group: "screw", label: "Button head socket screw", fr: "Vis à tête bombée à six pans creux", std: "ISO 7380-1", shape: "button", material: "SS-304", dims: "read",
    sizes: tbl(["dk", "k", "s"], { M3: [5.7, 1.65, 2], M4: [7.6, 2.2, 2.5], M5: [9.5, 2.75, 3], M6: [10.5, 3.3, 4], M8: [14, 4.4, 5], M10: [17.5, 5.5, 6], M12: [21, 6.6, 8] }), lengths: (s) => lengthsOf(D(s), 1.5, 10),
    basis: "Tête dk et k, six pans creux s : de M3 à M12, comparés à https://fasten.it/norms/norm/din_en_iso_7380-1 (colonnes sans titre, lues par leur position), identiques ; le dôme est un arc qui passe par dk et k." },
  iso10642: { group: "screw", label: "Countersunk socket screw", fr: "Vis à tête fraisée à six pans creux", std: "ISO 10642", shape: "csk", material: "SS-304", dims: "read",
    sizes: tbl(["dk", "k", "s"], { M3: [6.72, 1.86, 2], M4: [8.96, 2.48, 2.5], M5: [11.2, 3.1, 3], M6: [13.44, 3.72, 4], M8: [17.92, 4.96, 5], M10: [22.4, 6.2, 6], M12: [26.88, 7.44, 8] }), lengths: (s) => lengthsOf(D(s), 2, 12),
    basis: "Tête fraisée à 90°, dk théorique et k, six pans creux s : de M3 à M12, comparés à https://westfieldfasteners.co.uk/Standards/ScrewBolt-SHCsk-M.html, identiques. La longueur se compte tête comprise ; la tête affleure à z = 0." },
  iso14581: { group: "screw", label: "Countersunk hexalobular screw", fr: "Vis à tête fraisée à empreinte six lobes", std: "ISO 14581", shape: "csk", recess: "lobe", material: "SS-304", dims: "typed",
    sizes: tbl(["dk", "k", "s"], { M2: [3.8, 1.2, 1.4], "M2.5": [4.7, 1.5, 1.7], M3: [5.5, 1.65, 2], M4: [8.4, 2.7, 2.8], M5: [9.3, 2.7, 3.3], M6: [11.3, 3.3, 3.9], M8: [15.8, 4.65, 5.3], M10: [18.3, 5, 6.6] }), lengths: (s) => lengthsOf(D(s), 2, 12),
    basis: "Cotes de tête de mémoire, celles des vis fraisées à tête de la série ISO 7046 ; l'empreinte six lobes est représentée par une étoile à six branches, pas par son profil normalisé." },
  iso14583: { group: "screw", label: "Pan head hexalobular screw", fr: "Vis à tête cylindrique bombée à empreinte six lobes", std: "ISO 14583", shape: "pan", recess: "lobe", material: "SS-304", dims: "typed",
    sizes: tbl(["dk", "k", "s"], { M2: [4, 1.6, 1.4], "M2.5": [5, 1.75, 1.7], M3: [5.6, 2.1, 2], M4: [8, 2.4, 2.8], M5: [9.5, 3, 3.3], M6: [12, 3.6, 3.9], M8: [16, 4.8, 5.3], M10: [20, 6, 6.6] }), lengths: (s) => lengthsOf(D(s), 1.5, 12),
    basis: "Cotes de tête de mémoire, celles des vis à tête cylindrique bombée de la série ISO 7045 ; empreinte six lobes représentée par une étoile." },
  iso4032: { group: "nut", label: "Hex nut", fr: "Écrou hexagonal", std: "ISO 4032", shape: "nut", material: "SS-304", dims: "read",
    sizes: tbl(["s", "m"], { M2: [4, 1.6], "M2.5": [5, 2], M3: [5.5, 2.4], M4: [7, 3.2], M5: [8, 4.7], M6: [10, 5.2], M8: [13, 6.8], M10: [16, 8.4], M12: [18, 10.8] }),
    basis: "Surplats s et hauteur m maximale : de M2 à M12, comparés à https://wermac.org/bolts/dimensions_hex-nuts_across-flats-and-heights_din-iso.html, identiques. Le trou est au diamètre nominal : le filet n'est pas dessiné." },
  iso4035: { group: "nut", label: "Hex thin nut", fr: "Écrou hexagonal bas", std: "ISO 4035", shape: "nut", material: "SS-304", dims: "read",
    sizes: tbl(["s", "m"], { M3: [5.5, 1.8], M4: [7, 2.2], M5: [8, 2.7], M6: [10, 3.2], M8: [13, 4], M10: [16, 5], M12: [18, 6] }),
    basis: "Surplats s et hauteur m : de M3 à M12, comparés à https://fasten.it/Norms/Norm/DIN_EN_ISO_4035, identiques ; le trou au diamètre nominal." },
  iso7089: { group: "washer", label: "Plain washer", fr: "Rondelle plate", std: "ISO 7089", shape: "washer", material: "SS-304", dims: "read",
    sizes: tbl(["d1", "d2", "h"], { M2: [2.2, 5, 0.3], "M2.5": [2.7, 6, 0.5], M3: [3.2, 7, 0.5], M4: [4.3, 9, 0.8], M5: [5.3, 10, 1], M6: [6.4, 12, 1.6], M8: [8.4, 16, 1.6], M10: [10.5, 20, 2], M12: [13, 24, 2.5] }),
    basis: "Diamètres d1, d2 et épaisseur h : de M2 à M12, comparés à https://fasten.it/en/norms/norm/din_en_iso_7089, identiques (une autre page lue imprime 10,0 pour d1 de M10 ; fasten.it et l'usage disent 10,5)." },
  iso7090: { group: "washer", label: "Plain washer, chamfered", fr: "Rondelle plate chanfreinée", std: "ISO 7090", shape: "washer", chamfer: true, material: "SS-304", dims: "typed",
    sizes: tbl(["d1", "d2", "h"], { M5: [5.3, 10, 1], M6: [6.4, 12, 1.6], M8: [8.4, 16, 1.6], M10: [10.5, 20, 2], M12: [13, 24, 2.5] }),
    basis: "Les cotes de la rondelle ISO 7089 (M5 et plus), chanfrein extérieur de la moitié de l'épaisseur ; de mémoire." },
  iso7092: { group: "washer", label: "Plain washer, small series", fr: "Rondelle plate, série étroite", std: "ISO 7092", shape: "washer", material: "SS-304", dims: "read",
    sizes: tbl(["d1", "d2", "h"], { M3: [3.2, 6, 0.5], M4: [4.3, 8, 0.5], M5: [5.3, 9, 1], M6: [6.4, 11, 1.6], M8: [8.4, 15, 1.6], M10: [10.5, 18, 1.6], M12: [13, 20, 2] }),
    basis: "Diamètres et épaisseur de la série étroite : de M3 à M12, comparés à https://fasten.it/en/norms/norm/din_en_iso_7092, identiques." },
  insert: { group: "insert", label: "Heat-set insert", fr: "Insert posé à chaud", std: null, shape: "insert", material: "BRASS-360", dims: "typical",
    sizes: tbl(["hole", "L"], { M2: [3.2, 4], "M2.5": [4, 5], M3: [4, 5.8], M4: [5.6, 8.2], M5: [6.4, 9.5], M6: [8, 12.7], M8: [9.6, 12.7] }),
    basis: "Aucune norme : le trou de pose et la longueur de la table des inserts de l'outil (cad/standards.js), valeurs typiques ; le moletage est représenté par deux gorges. La fiche de l'insert acheté fait foi." },
  standoffMF: { group: "insert", label: "Hex standoff, male-female", fr: "Entretoise hexagonale mâle-femelle", std: null, shape: "standoff", male: true, material: "BRASS-360", dims: "typical",
    sizes: tbl(["s", "stud"], { "M2.5": [5, 6], M3: [5.5, 6] }), lengths: () => [5, 6, 8, 10, 12, 15, 20, 25, 30],
    basis: "Aucune norme : surplats et goujon courants de ce genre d'entretoise, valeurs typiques ; la longueur est celle du corps hexagonal." },
  standoffFF: { group: "insert", label: "Hex standoff, female-female", fr: "Entretoise hexagonale femelle-femelle", std: null, shape: "standoff", male: false, material: "BRASS-360", dims: "typical",
    sizes: tbl(["s", "stud"], { "M2.5": [5, 0], M3: [5.5, 0] }), lengths: () => [5, 6, 8, 10, 12, 15, 20, 25, 30],
    basis: "Aucune norme : surplats courants, valeurs typiques ; taraudage aux deux bouts, dessiné au diamètre nominal." },
  iso8734: { group: "pin", label: "Dowel pin, hardened", fr: "Goupille cylindrique trempée", std: "ISO 8734", shape: "pin", material: "SS-304", dims: "read",
    sizes: tbl(["d"], { "1.5": [1.5], "2": [2], "2.5": [2.5], "3": [3], "4": [4], "5": [5], "6": [6], "8": [8], "10": [10], "12": [12] }), lengths: (s) => LENGTHS.filter((l) => l >= 2 * Number(s) && l <= 10 * Number(s) + 10),
    basis: "Diamètres nominaux lus sur https://fasten.it/en/norms/norm/din_en_iso_8734 (goupilles trempées, 1 à 20 mm). La tolérance m6 n'y est pas écrite : non lue, et non dessinée. Chanfreins de 0,1 d aux deux bouts, de mémoire." },
  din471: { group: "pin", label: "External retaining ring (shaft)", fr: "Circlip extérieur (arbre)", std: "DIN 471", shape: "ring", outer: true, material: "SS-304", dims: "read",
    sizes: tbl(["d2", "s", "b"], { "10": [9.6, 1, 1.8], "12": [11.5, 1, 1.8], "15": [14.3, 1, 2.2], "20": [19, 1.2, 2.6], "25": [23.9, 1.2, 3] }),
    basis: "Diamètre de gorge d2 et épaisseur s (type normal) : comparés à https://fasten.it/en/Norms/Norm/DIN 471, identiques ; la largeur radiale b est approchée, non lue ; l'anneau est dessiné posé dans sa gorge, ouvert de 30°, sans ses oreilles." },
  din472: { group: "pin", label: "Internal retaining ring (bore)", fr: "Circlip intérieur (alésage)", std: "DIN 472", shape: "ring", outer: false, material: "SS-304", dims: "read",
    sizes: tbl(["d2", "s", "b"], { "20": [21, 1, 2.3], "25": [26.2, 1.2, 2.6], "30": [31.4, 1.2, 3], "35": [37, 1.5, 3.4] }),
    basis: "Diamètre de gorge d2 et épaisseur s (type normal ; la page donne aussi un type renforcé) : comparés à https://fasten.it/en/Norms/Norm/DIN 472, identiques ; la largeur radiale b est approchée, non lue ; posé dans sa gorge, ouvert de 30°, sans ses oreilles." },
  ball6: { group: "bearing", label: "Deep groove ball bearing", fr: "Roulement à billes à gorge profonde", std: "ISO 15", shape: "bearing", material: "SS-304", dims: "read",
    sizes: tbl(["d", "D", "B"], { "623": [3, 10, 4], "624": [4, 13, 5], "625": [5, 16, 5], "626": [6, 19, 6], "627": [7, 22, 7], "608": [8, 22, 7], "609": [9, 24, 7], "6000": [10, 26, 8], "6001": [12, 28, 8], "6002": [15, 32, 9], "6200": [10, 30, 9], "6201": [12, 32, 10] }),
    basis: "Dimensions d'encombrement d × D × B : les douze tailles comparées à https://www.igus.co.uk/ball-bearings/wiki/ball-bearing-dimension-table (table d'un fournisseur, pas le texte d'ISO 15), identiques. Dessiné d'un bloc — bague intérieure, bague extérieure, flasques en retrait —, sans billes ; acier à roulements absent de la base : la masse est celle de l'inox." },
  oring: { group: "bearing", label: "O-ring", fr: "Joint torique", std: "ISO 3601-1", shape: "oring", material: "SILICONE", dims: "typed",
    sizes: tbl(["d2"], { "1.78": [1.78], "2.62": [2.62], "3.53": [3.53], "5.33": [5.33], "6.99": [6.99] }), ids: (s) => ({ "1.78": [3.68, 4.47, 5.28, 6.07, 7.65, 9.25, 10.82, 12.42, 14, 15.6, 17.17, 18.77, 20.35], "2.62": [10.77, 12.37, 13.94, 15.54, 17.12, 18.72, 20.29, 21.89, 23.47, 25.07, 28.24, 31.42], "3.53": [18.64, 20.22, 21.82, 23.39, 24.99, 28.17, 31.34, 34.52, 37.69, 40.87, 44.04], "5.33": [37.47, 40.64, 43.82, 46.99, 50.17, 53.34, 56.52, 59.69], "6.99": [113.67, 116.84, 120.02, 123.19] })[s] || [],
    basis: "Sections d2 de la classe A d'ISO 3601-1 (les tailles d'origine en pouces) et diamètres intérieurs d1 de mémoire ; la gorge (ISO 3601-2) n'est pas tirée : à dimensionner. Le nitrile (NBR), le plus courant, est absent de la base : la matière est le silicone." },
  gland: { group: "panel", label: "Cable gland", fr: "Presse-étoupe", std: "IEC 62444 (filetage)", shape: "gland", material: "PA66-GF30", dims: "typical",
    sizes: tbl(["af", "lt", "H", "clamp"], { M12: [15, 8, 15, 6.5], M16: [19, 8, 19, 8], M20: [24, 9, 22, 12] }),
    basis: "Filetage M12, M16 ou M20 × 1,5 ; surplats, longueur de filet, hauteur et serrage de câble typiques d'un presse-étoupe en polyamide ; l'écrou de blocage n'est pas dessiné." },
  foot: { group: "panel", label: "Rubber foot", fr: "Pied en caoutchouc", std: null, shape: "foot", material: "SILICONE", dims: "typical",
    sizes: tbl(["D", "h"], { "8": [8, 2.2], "10": [10, 3], "12.7": [12.7, 3.5], "20": [20, 6], "25": [25, 8] }),
    basis: "Aucune norme : pied adhésif bombé, diamètre et hauteur courants." },
  jack4: { group: "panel", label: "4 mm banana jack, panel mount", fr: "Douille banane 4 mm, de panneau", std: null, shape: "jack", material: "BRASS-360", dims: "typical",
    sizes: tbl(["flange", "t", "thread", "lt"], { "4mm": [12, 4, 8, 12] }),
    basis: "Aucune norme de cotes : douille de 4 mm à collerette isolante, filetage de fixation et longueur typiques ; le contact est un alésage de 4 mm." },
  pclip: { group: "harness", label: "Cable clamp (P-clip)", fr: "Collier de fixation (P-clip)", std: null, shape: "pclip", material: "PA66-GF30", dims: "typical",
    sizes: tbl(["D", "w", "t", "screw"], { "4": [4, 9, 1, 4], "6": [6, 9, 1, 4], "8": [8, 9, 1.2, 4], "10": [10, 12, 1.2, 5], "12": [12, 12, 1.5, 5], "16": [16, 12, 1.5, 5] }),
    basis: "Aucune norme de cotes : un collier en P de polyamide, la taille est le diamètre du toron qu'il serre ; largeur, épaisseur et vis typiques (aucune page de fabricant n'a pu être lue). La boucle tient le toron sur un axe parallèle à X, à son centre « hold » ; la patte se visse sur la structure." },
  tiemount: { group: "harness", label: "Cable tie mount, screw", fr: "Embase de collier, à visser", std: null, shape: "tiemount", material: "PA66-GF30", dims: "typical",
    sizes: tbl(["a", "h", "screw"], { M3: [10, 4, 3], M4: [13, 5, 4] }),
    basis: "Aucune norme : embase carrée à vis, un pont où passe le collier ; cotes typiques (aucune page de fabricant n'a pu être lue). Le toron passe dessus, le long de X, son axe à « hold »." },
};
Object.assign(MECH_FAMILIES, WOOD_HARDWARE);      // nails, wood screws, inserts, hinges, braces, shelf pins, dowels : cad/mech_parts_wood.js
Object.assign(MECH_FAMILIES, STORE_HARDWARE);     // threaded rod, tee nuts, carriage bolts, pegboard, T-slot profile, magnets… : cad/mech_parts_store.js
/** The sizes of a family, in their usual order. */
export const sizesOf = (fam) => Object.keys((MECH_FAMILIES[fam] || {}).sizes || {});
/** The designation a part takes : « ISO 4762 M3 × 12 », « 608 (ISO 15) », « O-ring 10,82 × 1,78 »… */
export function designation(fam, size, length) {
  const F = MECH_FAMILIES[fam], n = (x) => String(x).replace(".", ","), v = F && F.sizes[size];
  if (!F) return "?";
  if (F.desig) return F.desig(size, length, v);
  switch (F.shape) {
    case "bearing": return `${size} — ${F.label} (${F.std})`;
    case "oring": return `${F.label} ${n(length)} × ${n(size)} (${F.std})`;
    case "nut": case "washer": return `${F.std} ${size}`;
    case "pin": return `${F.std} Ø ${n(size)} × ${n(length)}`;
    case "ring": return `${F.std} Ø ${n(size)}`;
    case "insert": return `${F.label} ${size}`;
    case "standoff": return `${F.label} ${size} × ${n(length)}`;
    case "gland": return `${F.label} ${size} × 1,5`;
    case "foot": return `${F.label} Ø ${n(v.D)} × ${n(v.h)}`;
    case "jack": return F.label;
    case "pclip": return `${F.label} Ø ${n(size)}`;
    case "tiemount": return `${F.label} ${size}`;
    default: return `${F.std} ${size} × ${n(length)}`;
  }
}
/** The part number the tool gives it : « ISO4762-M3x12 » — the same as the hardware of a bolt pattern, so that both are one line. */
export const mechId = (fam, size, length) => { const F = MECH_FAMILIES[fam]; return `${F.idPrefix ? F.idPrefix : F.std ? F.std.split(" ")[0] + F.std.split(" ")[1].replace(/\D.*$/, "") : fam.toUpperCase()}-${size}${length ? `x${length}` : ""}`.replace(/\s+/g, "").replace(/[^A-Za-z0-9.x-]/g, ""); };

/* ---------- the solids ---------- */
const r3 = (x) => Math.round(x * 1000) / 1000;
const hexPoly = (s, a0 = 0) => Array.from({ length: 6 }, (_, i) => { const a = (a0 + 30 + i * 60) * Math.PI / 180, R = s / Math.sqrt(3); return [r3(R * Math.cos(a)), r3(R * Math.sin(a))]; });      // across flats s
const starPoly = (s) => Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180, R = (i % 2 ? 0.36 : 0.5) * s * 1.15; return [r3(R * Math.cos(a)), r3(R * Math.sin(a))]; });
const revolve = (id, poly, angle = 360) => ({ op: "revolve", id, plane: "XZ", axis: "Z", profile: { poly: poly.map(([r, z]) => [r3(r), r3(z)]) }, ...(angle !== 360 ? { angle } : {}) });
const prism = (id, poly, z0, h, cut) => ({ op: "extrude", id, plane: "XY", at: r3(z0), length: r3(h), profile: { poly }, ...(cut ? { mode: "cut" } : {}) });
const bore = (id, d, z0, h) => ({ op: "cylinder", id, d: r3(d), h: r3(h), at: [0, 0, r3(z0)], axis: "Z", mode: "cut" });
/* a dome from (R, 0) up to the axis at height k : a quarter of an ellipse */
const dome = (R, k, z0 = 0, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [R * Math.cos(a), z0 + k * Math.sin(a)]; });

/** The features of a commercial part : the frame of each family is said in `frame`. → { features, frame, mass?: null } */
export function mechFeatures(fam, size, length) {
  const F = MECH_FAMILIES[fam]; if (!F) throw new Error(`Famille inconnue « ${fam} ».`);
  const v = F.sizes[size]; if (!v) throw new Error(`${F.label} : taille « ${size} » inconnue (${sizesOf(fam).join(", ")}).`);
  if (F.build) return F.build(v, size, Number(length) || 0);
  const d = /^M/.test(size) ? D(size) : Number(size), L = Number(length) || 0, p = P[size] || 0.1 * d, c = r3(Math.min(p, 0.15 * d));
  switch (F.shape) {
    case "cap": case "button": case "pan": {      // the head on z = 0 .. k, the shank down to z = -L
      if (!(L > 0)) throw new Error("La longueur de la vis est demandée.");
      const head = F.shape === "cap" ? [[v.dk / 2, 0], [v.dk / 2, v.k]] : F.shape === "pan" ? [[v.dk / 2, 0], [v.dk / 2, v.k * 0.55], ...dome(v.dk / 2, v.k * 0.45, v.k * 0.55).slice(1)] : dome(v.dk / 2, v.k);
      const prof = [[0, -L], [d / 2 - c, -L], [d / 2, -L + c], [d / 2, 0], ...head, [0, v.k]].filter((q, i, a) => i === 0 || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]);
      return { features: [revolve("corps", prof), prism("empreinte", F.recess === "lobe" ? starPoly(v.s) : hexPoly(v.s), r3(v.k * 0.45), r3(v.k * 0.6), true)], frame: "La face d'appui sous la tête est à z = 0, la tige descend vers −Z ; l'axe est Z." };
    }
    case "csk": {      // the head flush at z = 0, the cone down at 90°, the length counted head included
      if (!(L > 0)) throw new Error("La longueur de la vis est demandée.");
      const kc = (v.dk - d) / 2, prof = [[0, -L], [d / 2 - c, -L], [d / 2, -L + c], [d / 2, -kc], [v.dk / 2, 0], [0, 0]];
      return { features: [revolve("corps", prof), prism("empreinte", F.recess === "lobe" ? starPoly(v.s) : hexPoly(v.s), r3(-v.k * 0.6), r3(v.k * 0.65), true)], frame: "Le dessus de la tête affleure à z = 0, la tête fraisée à 90° et la tige descendent vers −Z ; l'axe est Z." };
    }
    case "nut": return { features: [prism("corps", hexPoly(v.s), 0, v.m), bore("trou", d, -0.1, v.m + 0.2)], frame: "Posé sur z = 0, haut de m ; l'axe est Z." };
    case "washer": { const prof = F.chamfer ? [[v.d1 / 2, 0], [v.d2 / 2, 0], [v.d2 / 2, v.h / 2], [v.d2 / 2 - v.h / 2, v.h], [v.d1 / 2, v.h]] : [[v.d1 / 2, 0], [v.d2 / 2, 0], [v.d2 / 2, v.h], [v.d1 / 2, v.h]];
      return { features: [revolve("corps", prof)], frame: "Posée sur z = 0, épaisse de h ; l'axe est Z." }; }
    case "insert": { const R = v.hole / 2 + 0.25, g = r3(v.L * 0.18), prof = [[d / 2, 0], [R, 0], [R, -g], [R - 0.3, -g * 1.6], [R, -g * 2.2], [R, -g * 3], [R - 0.3, -g * 3.6], [R, -g * 4.2], [R, -v.L], [d / 2, -v.L]];
      return { features: [revolve("corps", prof)], frame: "Le haut de l'insert affleure à z = 0, il descend vers −Z ; l'axe est Z." }; }
    case "standoff": { if (!(L > 0)) throw new Error("La longueur de l'entretoise est demandée.");
      const f = [prism("corps", hexPoly(v.s), 0, L), bore("taraudage", d, L - Math.min(L, 2.5 * d) + 0.001, Math.min(L, 2.5 * d) + 0.1)];
      if (F.male) f.push({ op: "cylinder", id: "goujon", d, h: v.stud, at: [0, 0, -v.stud], axis: "Z" }); else f.push(bore("taraudage_bas", d, -0.1, Math.min(L, 2.5 * d) + 0.1));
      return { features: f, frame: "Le corps de z = 0 à L, taraudé en haut ; le goujon (mâle) ou le second taraudage en bas ; l'axe est Z." }; }
    case "pin": { if (!(L > 0)) throw new Error("La longueur de la goupille est demandée."); const k = r3(0.1 * d);
      return { features: [revolve("corps", [[0, 0], [d / 2 - k, 0], [d / 2, k], [d / 2, L - k], [d / 2 - k, L], [0, L]])], frame: "De z = 0 à L ; l'axe est Z." }; }
    case "ring": { const r0 = F.outer ? v.d2 / 2 : v.d2 / 2 - v.b, r1 = r0 + v.b;
      return { features: [revolve("corps", [[r0, 0], [r1, 0], [r1, v.s], [r0, v.s]], 330)], frame: "Posé dans sa gorge, sur z = 0, épais de s ; l'axe est Z ; l'ouverture est sur +X." }; }
    case "bearing": { const w = r3((v.D - v.d) / 2 * 0.28), e = 0.3, a = v.d / 2, b = v.D / 2;
      return { features: [revolve("corps", [[a, 0], [a + w, 0], [a + w, e], [b - w, e], [b - w, 0], [b, 0], [b, v.B], [b - w, v.B], [b - w, v.B - e], [a + w, v.B - e], [a + w, v.B], [a, v.B]])], frame: "Posé sur z = 0, large de B ; l'axe est Z." }; }
    case "oring": { const id = Number(length); if (!(id > 0)) throw new Error("Le diamètre intérieur du joint est demandé."); const R = id / 2 + v.d2 / 2;
      return { features: [{ op: "revolve", id: "corps", plane: "XZ", axis: "Z", profile: { circle: [r3(R), r3(v.d2 / 2), v.d2] } }], frame: "Posé sur z = 0 ; l'axe est Z." }; }
    case "gland": { const t = d / 2, f = [[0, -v.lt], [t, -v.lt], [t, 0], [0, 0]];
      return { features: [revolve("filetage", f), prism("ecrou", hexPoly(v.af), 0, r3(v.H * 0.3)), revolve("dome", [[0, r3(v.H * 0.3)], [v.af * 0.48, r3(v.H * 0.3)], ...dome(v.af * 0.48, v.H * 0.7, v.H * 0.3).slice(1)]), bore("passage", v.clamp, -v.lt - 0.1, v.lt + v.H + 0.2)],
        frame: "La face d'appui sur la paroi est à z = 0, le filetage traverse vers −Z, le dôme au-dessus ; l'axe est Z." }; }
    case "foot": return { features: [revolve("corps", [[0, 0], [v.D / 2, 0], ...dome(v.D / 2, v.h).slice(1)])], frame: "La face collée est sur z = 0, le pied vers +Z ; l'axe est Z." };
    case "jack": return { features: [revolve("corps", [[0, -v.lt], [v.thread / 2, -v.lt], [v.thread / 2, 0], [v.flange / 2, 0], [v.flange / 2, v.t], [v.flange * 0.35, v.t * 2.5], [0, v.t * 2.5]]), bore("contact", 4, -v.lt + 2, v.lt + v.t * 2.5)],
      frame: "La face d'appui sur le panneau est à z = 0, le filetage de fixation traverse vers −Z ; l'axe est Z." };
    case "pclip": { const R = v.D / 2, H = v.t + R, Lt = R + v.screw * 1.6;      // the loop round the bundle, axis along X at height H ; the tab on z = 0 toward +Y, its hole at (0, Lt)
      return { features: [{ op: "extrude", id: "boucle", plane: "YZ", at: r3(-v.w / 2), length: v.w, profile: { outer: { circle: [0, r3(H), r3(v.D + 2 * v.t)] }, holes: [{ circle: [0, r3(H), v.D] }] } },
        { op: "box", id: "patte", size: [v.w, r3(Lt + v.screw * 1.4), v.t], at: [r3(-v.w / 2), 0, 0] }, { op: "cylinder", id: "trou", d: r3(v.screw + 0.4), h: r3(v.t + 0.2), at: [0, r3(Lt), -0.1], axis: "Z", mode: "cut" }],
        frame: "La patte est posée sur z = 0, son trou en (0, Lt) ; la boucle serre le toron sur un axe parallèle à X, son centre en (0, 0, t + D/2).", hold: [0, 0, r3(H)] }; }
    case "tiemount": { const h = v.h;
      return { features: [prism("socle", [[-v.a / 2, -v.a / 2], [v.a / 2, -v.a / 2], [v.a / 2, v.a / 2], [-v.a / 2, v.a / 2]], 0, h), bore("trou", v.screw + 0.4, -0.1, h + 0.2), { op: "box", id: "pont", size: [v.a + 1, 4, 1.6], at: [r3(-v.a / 2 - 0.5), -2, r3(h * 0.35)], mode: "cut" }],
        frame: "Posée sur z = 0 ; le collier passe dans le pont, le long de Y ; le toron court sur le dessus, le long de X, son axe à environ 3 mm au-dessus.", hold: [0, 0, r3(h + 3)] }; }
    default: throw new Error(`Forme inconnue « ${F.shape} ».`);
  }
}
/** A commercial part as a part of the project (part language) : purchased, its designation, its standard and how its dimensions were checked.
    o : { family, size, length, id, material } */
export function mechPart(o) {
  const F = MECH_FAMILIES[o.family]; if (!F) throw new Error(`Famille inconnue « ${o.family} ».`);
  const { features, frame, hold } = mechFeatures(o.family, o.size, o.length), name = designation(o.family, o.size, o.length);
  return { dw: "part/1", id: o.id || mechId(o.family, o.size, o.length), name, function: `${F.fr} — pièce du commerce`, family: "purchased", process: "purchased", material: o.material || F.material,
    library: { mech: o.family, size: o.size, ...(o.length ? { length: Number(o.length) } : {}), std: F.std || null, dims: F.dims, label: F.label, ...(hold ? { hold } : {}) },
    features, notes: [`${name} : pièce du commerce${F.std ? `, ${F.std}` : ", sans norme de cotes"}. ${MECH_DIMS[F.dims].label} — ${F.basis}`, `Repère : ${frame}`, "Géométrie de la plateforme, faite d'après les cotes ; la fiche du fournisseur fait foi. Matière par défaut : à changer pour celle achetée (classe de qualité, revêtement)."] };
}
