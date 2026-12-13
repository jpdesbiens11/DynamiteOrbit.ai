/* DynamiteOrbit.ai — the « Magasins » of the Bricoleur (JP, 10 décembre 2026 : « des composantes de quincailleries… et des compos pouvant être
   achetées [en ligne] dans une autre section du "magasins" de matériel qu'un citoyen bricoleur pourrait avoir besoin pour monter un projet chez lui » ;
   par menu : « Atelier et garage » d'abord). Two aisles, named by the kind of trade, never by a store : what a hardware and home-improvement store
   sells (threaded rod, coupling nut, tee nut, carriage bolt, pegboard and its hook), what one orders online (20 mm T-slot profile, its corner
   bracket and its slot nut, disc magnets — and the heat-set insert of the 3D printer, already in the library). Made by the tool like every
   commercial part (cad/mech_parts.js) : each family says where its dimensions come from — none is read on a maker's page ; a standard named but
   not read says so, the rest is the usual size of such a part, said as such. No brand, no store, no link, no price. Nothing that plugs into
   120 V, nothing that transmits a motion, nothing that holds a person. Merged into MECH_FAMILIES by mech_parts.js : a family here carries its
   own `build`, `desig`, `idPrefix` and the pack it is sold in (`pack`, core/wood_lists.js PACKS). */

const r3 = (x) => Math.round(x * 1000) / 1000;
const IN = 25.4, inch = (x) => r3(x * IN);
const tbl = (cols, rows) => Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, Object.fromEntries(cols.map((c, i) => [c, v[i]]))]));
const n = (x) => String(x).replace(".", ",");
const revolve = (id, poly) => ({ op: "revolve", id, plane: "XZ", axis: "Z", profile: { poly: poly.map(([r, z]) => [r3(r), r3(z)]) } });
const prism = (id, poly, z0, h, cut) => ({ op: "extrude", id, plane: "XY", at: r3(z0), length: r3(h), profile: { poly: poly.map(([x, y]) => [r3(x), r3(y)]) }, ...(cut ? { mode: "cut" } : {}) });
const bore = (id, d, z0, h, at = [0, 0]) => ({ op: "cylinder", id, d: r3(d), h: r3(h), at: [r3(at[0]), r3(at[1]), r3(z0)], axis: "Z", mode: "cut" });
const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const hexPoly = (s) => Array.from({ length: 6 }, (_, i) => { const a = (30 + i * 60) * Math.PI / 180, R = s / Math.sqrt(3); return [R * Math.cos(a), R * Math.sin(a)]; });
const dome = (R, h, z0 = 0, k = 8) => Array.from({ length: k + 1 }, (_, i) => { const t = (i / k) * Math.PI / 2; return [R * Math.cos(t), z0 + h * Math.sin(t)]; });
/* a stadium (a rounded rectangle whose ends are half circles), centred : L along X, W along Y */
function stadium(L, W, k = 10) { const r = W / 2, c = L / 2 - r, pts = [];
  for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + Math.PI * i / k; pts.push([r3(c + r * Math.cos(a)), r3(r * Math.sin(a))]); }
  for (let i = 0; i <= k; i++) { const a = Math.PI / 2 + Math.PI * i / k; pts.push([r3(-c + r * Math.cos(a)), r3(r * Math.sin(a))]); }
  return pts; }
const needLength = (L, what) => { if (!(L > 0)) throw new Error(`La longueur ${what} est demandée.`); };

/** The two aisles of the « Magasins » : a group of MECH_GROUPS each (a colour, a pictogram), named by the kind of trade. `also` : families of
    another group that this aisle shows too (the heat-set insert, bought online for a 3D printer, stays in « Inserts and standoffs »). */
export const STORE_AISLES = [
  { id: "shop", label: "Hardware and home-improvement store", fr: "Quincaillerie et rénovation", icon: "store", color: "#c2410c", also: ["iso4032", "iso7089"],      // the hex nut and the washer of a carriage bolt (JP, 10 décembre 2026, par menu : « Écrou et pièces vissées ») : ISO families, their reading as it is
    say: "Ce qu'on trouve en quincaillerie et dans un centre de rénovation : la visserie (avec l'écrou et la rondelle d'un boulon) et le rangement de l'atelier, les crochets du vélo, des outils de jardin et de la guitare ; et le rangement de la maison : roulettes, glissières de tiroir, patins, patères, serre-câbles." },
  { id: "online", label: "Online order", fr: "Commande en ligne", icon: "parcel", color: "#4f46e5", also: ["insert"],
    say: "Ce qu'on commande en ligne pour l'atelier et les loisirs : profilé d'aluminium à rainure, aimants, inserts pour l'impression 3D, mousquetons de rangement, attaches auto-agrippantes, clips à câble adhésifs." },
];
/** The aisle of a family of the library, or null when it is in no aisle of the Magasins. The wood hardware is the aisle « wood ». */
export function aisleOf(key, F) {
  if (!F) return null;
  if (F.group === "wood") return "wood";
  const A = STORE_AISLES.find((a) => a.id === F.group || (a.also || []).includes(key));
  return A ? A.id : null;
}
/** The words of an aisle, for a list : the wood, then the two aisles of the Magasins. */
export const AISLE_WORDS = { wood: "Quincaillerie du bois", shop: STORE_AISLES[0].fr, online: STORE_AISLES[1].fr };

const ROD_LENGTHS = [300, 500, 1000];
const BOLT_LENGTHS = [30, 40, 50, 60, 70, 80, 100, 120, 150];
const PROFILE_LENGTHS = [100, 200, 250, 300, 400, 500, 600, 1000];
/* the slot of a 20 mm T-slot profile, cut along Z on one side (side 0 : +X) : the opening, then the wider T under it */
function slotCut(id, side, L, o) {
  const a = side * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), turn = ([x, y]) => [x * c - y * s, x * s + y * c];
  const half = 10, open = [[half - o.lip, -o.open / 2], [half + 0.1, -o.open / 2], [half + 0.1, o.open / 2], [half - o.lip, o.open / 2]];
  const tee = [[half - o.lip - o.tee, -o.wide / 2], [half - o.lip + 0.05, -o.wide / 2], [half - o.lip + 0.05, o.wide / 2], [half - o.lip - o.tee, o.wide / 2]];
  return [prism(`${id}_ouverture`, open.map(turn), -0.1, L + 0.2, true), prism(`${id}_t`, tee.map(turn), -0.1, L + 0.2, true)];
}

/** The families of the Magasins, in the same shape as MECH_FAMILIES (groups « shop » and « online »). */
export const STORE_HARDWARE = {
  /* ---------------- Hardware and home-improvement store ---------------- */
  threadedRod: { group: "shop", label: "Threaded rod", fr: "Tige filetée", std: "DIN 976-1 (non lue)", shape: "rod", material: "STEEL-1018", dims: "typical", idPrefix: "THREADROD", pack: "rod",
    sizes: tbl(["d"], { M6: [6], M8: [8], M10: [10], M12: [12] }), lengths: () => ROD_LENGTHS,
    basis: "Une tige filetée en acier zingué, vendue en longueurs de 300 mm, 500 mm et 1 m (d'usage) ; dessinée au diamètre nominal, le filet n'est pas dessiné. DIN 976-1 n'est pas lue. Pour serrer un gabarit, suspendre une tablette d'atelier, faire un serre-joint : elle ne porte pas une personne (WOOD-12).",
    build(v, s, L) { needLength(L, "de la tige"); return { features: [{ op: "cylinder", id: "corps", d: v.d, h: r3(L), at: [0, 0, 0], axis: "Z" }], frame: "De z = 0 à L ; l'axe est Z." }; },
    desig: (s, l) => `Threaded rod ${s} × ${n(l)}` },
  couplingNut: { group: "shop", label: "Coupling nut (long hex nut)", fr: "Écrou de raccord (écrou long)", std: "DIN 6334 (non lue)", shape: "longnut", material: "STEEL-1018", dims: "typical", idPrefix: "COUPLINGNUT", pack: "nut",
    sizes: tbl(["d", "s", "m"], { M6: [6, 10, 18], M8: [8, 13, 24], M10: [10, 17, 30], M12: [12, 19, 36] }),
    basis: "Un écrou hexagonal long, trois fois le diamètre, pour raccorder deux tiges filetées ; surplats et longueur d'usage (DIN 6334 n'est pas lue). Le trou est au diamètre nominal : le filet n'est pas dessiné.",
    build(v) { return { features: [prism("corps", hexPoly(v.s), 0, v.m), bore("trou", v.d, -0.1, v.m + 0.2)], frame: "Posé sur z = 0, long de m ; l'axe est Z." }; },
    desig: (s, l, v) => `Coupling nut ${s} — ${n(v.s)} AF × ${n(v.m)}` },
  teeNut: { group: "shop", label: "Tee nut (4 prongs)", fr: "Écrou à griffes", std: null, shape: "teenut", material: "STEEL-1018", dims: "typical", idPrefix: "TEENUT", pack: "nut",
    sizes: tbl(["d", "D", "L", "F", "t", "hole"], { M5: [5, 7, 8, 17, 1.2, 7], M6: [6, 8, 9, 19, 1.5, 8], M8: [8, 10, 11, 24, 1.5, 10], M10: [10, 12.5, 13, 27, 1.8, 12.5] }),
    basis: "Aucune norme : un écrou à quatre griffes, enfoncé au marteau par l'arrière d'un panneau de bois ; Ø de la collerette, du fût et longueur d'usage, le trou de pose est le Ø du fût (d'usage, aucune page lue) ; la boîte achetée fait foi. Le taraudage est au diamètre nominal.",
    build(v) { const f = [revolve("corps", [[v.d / 2, -v.L], [v.D / 2, -v.L], [v.D / 2, 0], [v.F / 2, 0], [v.F / 2, v.t], [v.d / 2, v.t]])], R = v.F / 2 - 1.4, g = r3(Math.max(1, v.t));
      for (let i = 0; i < 4; i++) { const a = (45 + 90 * i) * Math.PI / 180; f.push(prism(`griffe${i + 1}`, rect(1.6, g).map(([x, y]) => [R * Math.cos(a) + x, R * Math.sin(a) + y]), r3(-v.L * 0.6), r3(v.L * 0.6))); }
      return { features: f, frame: "La face d'appui de la collerette est à z = 0 (contre le bois), la collerette au-dessus ; le fût et les griffes descendent vers −Z dans le bois ; l'axe est Z." }; },
    desig: (s, l, v) => `Tee nut ${s} — flange Ø${n(v.F)}, barrel Ø${n(v.D)} × ${n(v.L)}` },
  carriageBolt: { group: "shop", label: "Carriage bolt", fr: "Boulon à carrosserie (tête bombée, collet carré)", std: "DIN 603", shape: "carriage", material: "STEEL-1018", dims: "typed", idPrefix: "CARRIAGEBOLT", pack: "bolt",
    sizes: tbl(["d", "dk", "k", "v", "f"], { M6: [6, 16.5, 3.9, 6.3, 4.1], M8: [8, 20.6, 4.9, 8.4, 5.6], M10: [10, 24.6, 5.4, 10.4, 6.6], M12: [12, 30.6, 6.4, 12.4, 8.8] }),
    lengths: (s) => BOLT_LENGTHS.filter((l) => l >= 4 * parseFloat(s.slice(1)) && l <= 15 * parseFloat(s.slice(1))),
    basis: "Tête bombée dk et k, collet carré v et f : les cotes de DIN 603 saisies de mémoire, à comparer à la fiche du fournisseur ; la norme n'est pas lue. Le collet carré mord le bois : le boulon ne tourne pas quand on serre l'écrou. La longueur se compte sous la tête. Le filet n'est pas dessiné.",
    build(v, s, L) { needLength(L, "du boulon");
      return { features: [revolve("tete", [[0, 0], ...dome(v.dk / 2, v.k)]), prism("collet", rect(v.v, v.v), -v.f, v.f + 0.01), { op: "cylinder", id: "tige", d: v.d, h: r3(L - v.f + 0.01), at: [0, 0, r3(-L)], axis: "Z" }],
        frame: "Le dessous de la tête est à z = 0, le dôme au-dessus ; le collet carré puis la tige descendent vers −Z ; l'axe est Z." }; },
    desig: (s, l) => `DIN 603 ${s} × ${n(l)}, carriage bolt` },
  pegboard: { group: "shop", label: "Pegboard (perforated hardboard)", fr: "Panneau perforé", std: null, shape: "pegboard", material: "MDF", dims: "typical", idPrefix: "PEGBOARD", pack: "sheet",
    sizes: tbl(["W", "H", "t", "hole", "pitch"], { "2x2ft": [inch(24), inch(24), 4.8, 6.35, IN], "2x4ft": [inch(24), inch(48), 4.8, 6.35, IN], "2x2ft-1/8": [inch(24), inch(24), 3.2, 4.76, IN] }),
    basis: "Aucune norme lue : un panneau de fibres dures perforé au pas de 1 po (25,4 mm), trous de ¼ po (6,35 mm) dans le panneau de 3/16 à ¼ po, de 3/16 po (4,76 mm) dans le mince de ⅛ po ; feuilles de 2 × 2 et 2 × 4 pi : d'usage. Le MDF de la base tient lieu de panneau de fibres dures (masse un peu basse). Il se visse au mur sur des tasseaux, à environ 20 mm du mur, pour que les crochets passent.",
    build(v) { const nx = Math.round(v.W / v.pitch), ny = Math.round(v.H / v.pitch), holes = [];
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) holes.push({ circle: [r3(-v.W / 2 + v.pitch / 2 + i * v.pitch), r3(-v.H / 2 + v.pitch / 2 + j * v.pitch), v.hole] });
      return { features: [{ op: "extrude", id: "panneau", plane: "XY", at: 0, length: v.t, profile: { outer: { rect: [r3(-v.W / 2), r3(-v.H / 2), r3(v.W), r3(v.H)] }, holes } }],
        frame: "Posé sur z = 0 (face arrière, côté mur), épais de t ; trous au pas de 1 po, le premier à un demi-pas du bord ; X le long de la largeur, Y le long de la hauteur." }; },
    desig: (s, l, v) => `Pegboard ${s.split("-")[0].replace("x", " × ").replace("ft", " ft")} — ${n(v.t)} mm, holes Ø${n(v.hole)} at 1 in` },
  pegHook: { group: "shop", label: "Pegboard hook, straight", fr: "Crochet droit de panneau perforé", std: null, shape: "peghook", material: "STEEL-1018", dims: "typical", idPrefix: "PEGHOOK", pack: "hook",
    sizes: tbl(["L", "w", "drop"], { "2in": [inch(2), 4, IN], "4in": [inch(4), 4, IN], "6in": [inch(6), 4, IN] }),
    basis: "Aucune norme : un crochet en fil d'acier de 4 mm (d'usage, pour un panneau à trous de ¼ po), deux pattes au pas de 1 po derrière le panneau, la tige droite de 2, 4 ou 6 po devant ; cotes d'usage, aucune page lue. Pour un outil à main, pas pour une charge sur une personne.",
    build(v) { const d = v.w, b = 8;      // the back legs : 8 mm behind the front face of the board, then down
      return { features: [{ op: "cylinder", id: "tige", d, h: r3(v.L), at: [0, 0, 0], axis: "Z" }, { op: "cylinder", id: "patte_haut", d, h: b, at: [0, 0, -b], axis: "Z" },
        { op: "cylinder", id: "montant", d, h: r3(v.drop + d), at: [0, r3(-v.drop - d / 2), r3(-b - d / 2)], axis: "Y" }, { op: "cylinder", id: "patte_bas", d, h: r3(b * 0.6), at: [0, r3(-v.drop), r3(-b)], axis: "Z" }],
        frame: "La face avant du panneau est à z = 0 : la tige sort vers +Z ; les pattes traversent vers −Z, celle du bas un pas plus bas (−Y) ; l'axe de la tige est Z." }; },
    desig: (s, l, v) => `Pegboard hook, straight — ${n(v.L)} mm, wire Ø${n(v.w)}` },
  /* ---------------- Online order ---------------- */
  tslot2020: { group: "online", label: "T-slot aluminium profile 20 × 20, slot 6", fr: "Profilé d'aluminium à rainure en T, 20 × 20", std: null, shape: "tslot", material: "AL6063-T5", dims: "typical", idPrefix: "TSLOT2020", pack: "profile",
    sizes: tbl(["open", "lip", "wide", "tee", "core"], { "20-B6": [6.2, 1.8, 11, 4.2, 4.2] }), lengths: () => PROFILE_LENGTHS,
    basis: "Aucune norme : le profilé de 20 × 20 mm à rainure de 6 mm, le plus vendu pour les cadres d'imprimante 3D et d'établi ; ouverture, lèvre, largeur de la rainure en T et alésage du cœur (Ø 4,2, à tarauder M5 en bout) d'usage, aucune page lue. Les ailes intérieures d'une vraie rainure sont penchées : ici, droites. Coupé à la longueur commandée.",
    build(v, s, L) { needLength(L, "du profilé"); const f = [{ op: "box", id: "corps", size: [20, 20, r3(L)], at: [-10, -10, 0] }];
      for (let i = 0; i < 4; i++) f.push(...slotCut(`rainure${i + 1}`, i, L, v));
      f.push(bore("coeur", v.core, -0.1, L + 0.2));
      return { features: f, frame: "Le profilé court de z = 0 à L, centré sur l'axe Z ; une rainure sur chaque face (+X, +Y, −X, −Y)." }; },
    desig: (s, l) => `T-slot profile 20 × 20, slot 6 × ${n(l)}` },
  tslotBracket: { group: "online", label: "Corner bracket for 20 mm profile", fr: "Équerre pour profilé de 20 mm", std: null, shape: "tbracket", material: "AL-A380", dims: "typical", idPrefix: "TSLOTBRACKET", pack: "bracket",
    sizes: tbl(["a", "w", "t", "hole"], { "20": [20, 20, 3, 5.5], "20x40": [40, 20, 4, 5.5] }),
    basis: "Aucune norme : une équerre moulée qui tient deux profilés de 20 mm à angle droit, ailes de 20 ou 40 mm, trou de Ø 5,5 pour une vis M5 et un écrou de rainure ; cotes d'usage, aucune page lue. Le gousset n'est pas dessiné.",
    build(v) { const a = v.a, t = v.t, f = [{ op: "box", id: "aile_h", size: [a, v.w, t], at: [r3(-a / 2), r3(-v.w / 2), 0] }, { op: "box", id: "aile_v", size: [t, v.w, a], at: [r3(-a / 2), r3(-v.w / 2), 0] }];
      const at = (a + t) / 2;
      f.push(bore("trou_h", v.hole, -0.1, t + 0.2, [-a / 2 + at, 0]), { op: "cylinder", id: "trou_v", d: v.hole, h: r3(t + 0.2), at: [r3(-a / 2 - 0.1), 0, r3(at)], axis: "X", mode: "cut" });
      return { features: f, frame: "L'aile horizontale posée sur z = 0, l'aile verticale à x = −a/2, montant vers +Z ; le pli le long de Y." }; },
    desig: (s, l, v) => `Corner bracket for 20 mm profile — ${n(v.a)} × ${n(v.a)} × ${n(v.w)}` },
  tslotNut: { group: "online", label: "Drop-in T-nut, slot 6", fr: "Écrou de rainure (écrou marteau), rainure 6", std: null, shape: "tnut", material: "STEEL-1018", dims: "typical", idPrefix: "TNUT6", pack: "nut",
    sizes: tbl(["d", "L", "W", "h", "neck", "nh"], { M3: [3, 10, 10, 3.5, 5.8, 1.5], M4: [4, 10, 10, 3.5, 5.8, 1.5], M5: [5, 10, 10, 3.5, 5.8, 1.5] }),
    basis: "Aucune norme : un écrou qui se glisse dans la rainure de 6 mm et pivote pour s'y coincer ; corps, col et hauteur d'usage, aucune page lue. Représenté par deux blocs : le pivot et le ressort ne sont pas dessinés. Le taraudage est au diamètre nominal.",
    build(v) { return { features: [prism("corps", rect(v.L, v.W), -v.h, v.h), prism("col", rect(v.L, v.neck), 0, v.nh), bore("trou", v.d, -v.h - 0.1, v.h + v.nh + 0.2)],
      frame: "Le haut du corps est à z = 0, contre la lèvre de la rainure ; le col monte dans l'ouverture vers +Z, le corps est dessous ; l'axe du taraudage est Z." }; },
    desig: (s) => `Drop-in T-nut ${s}, slot 6` },
  magnetDisc: { group: "online", label: "Disc magnet (neodymium)", fr: "Aimant disque (néodyme)", std: null, shape: "magnet", material: "STEEL-1018", dims: "typical", idPrefix: "MAGNET", pack: "magnet",
    sizes: tbl(["D", "t"], { "6x2": [6, 2], "8x3": [8, 3], "10x3": [10, 3], "12x5": [12, 5], "20x5": [20, 5] }),
    basis: "Aucune norme : un aimant disque nickelé, diamètre × épaisseur d'usage, aimanté dans l'épaisseur ; aucune page lue, sa force ne se lit pas ici. La masse est celle de l'acier de la base (le néodyme est un peu plus léger : environ 7,5 g/cm³, d'usage). Il se colle ou se force dans un logement ; un trou imprimé se fait de 0,1 à 0,2 mm plus grand. Hors de portée des jeunes enfants : deux aimants avalés se collent à travers l'intestin.",
    build(v) { return { features: [{ op: "cylinder", id: "corps", d: v.D, h: v.t, at: [0, 0, 0], axis: "Z" }], frame: "Posé sur z = 0, épais de t ; l'axe (et l'aimantation) est Z." }; },
    desig: (s, l, v) => `Disc magnet Ø${n(v.D)} × ${n(v.t)}` },
  /* ---------------- Leisure : sport, garden, music (JP, 10 décembre 2026, par menu : « Loisirs ») ---------------- */
  bikeHook: { group: "shop", label: "Bike storage hook, screw-in", fr: "Crochet à vélo à visser", std: null, shape: "bikehook", material: "STEEL-1018", dims: "typical", idPrefix: "BIKEHOOK", pack: "unit",
    sizes: tbl(["d", "ls", "L", "u"], { S: [6, 45, 100, 40], L: [8, 60, 150, 50] }),
    basis: "Aucune norme : un crochet en J de fil d'acier enrobé de vinyle, la tige à visser dans un montant de bois (jamais dans le seul gypse), le bras et le bout relevé d'usage, aucune page lue ; l'enrobage est compris dans le diamètre. Pour suspendre un vélo par sa roue au mur ou au plafond du garage : la charge que la boîte annonce fait foi ; il ne tient jamais une personne.",
    build(v) { const d = v.d;
      return { features: [{ op: "cylinder", id: "tige", d: r3(d * 0.8), h: r3(v.ls + 0.5), at: [0, 0, r3(-v.ls)], axis: "Z" }, { op: "cylinder", id: "bras", d, h: v.L, at: [0, 0, 0], axis: "Z" },
        { op: "cylinder", id: "bout", d, h: v.u, at: [0, r3(-d / 2), r3(v.L - d / 2)], axis: "Y" }],
        frame: "La face du mur ou du plafond est à z = 0 : la tige à visser entre vers −Z, le bras sort vers +Z, le bout se relève vers +Y ; l'axe du bras est Z." }; },
    desig: (s, l, v) => `Bike storage hook ${s} — wire Ø${n(v.d)}, reach ${n(v.L)}` },
  screwEye: { group: "shop", label: "Screw eye", fr: "Piton à œil (à visser)", std: null, shape: "screweye", material: "STEEL-1018", dims: "typical", idPrefix: "SCREWEYE", pack: "eye",
    sizes: tbl(["d", "e", "ls"], { "3": [3, 9, 20], "4": [4, 12, 28], "5": [5, 15, 35], "6": [6, 18, 45] }),
    basis: "Aucune norme : un piton fermé en fil d'acier zingué, l'œil et la tige filetée à bois d'usage, aucune page lue. L'œil est dessiné en anneau de section carrée, le filet n'est pas dessiné. Pour tendre une corde à linge, un fil de jardin, suspendre un hamac de rangement : jamais pour lever une charge ni tenir une personne.",
    build(v) { const R = v.e / 2 + v.d, zc = r3(v.e / 2 + v.d);
      return { features: [{ op: "extrude", id: "oeil", plane: "XZ", at: r3(-v.d / 2), length: v.d, profile: { outer: { circle: [0, zc, r3(2 * R)] }, holes: [{ circle: [0, zc, v.e] }] } },
        { op: "cylinder", id: "tige", d: v.d, h: r3(v.ls + v.d / 2), at: [0, 0, r3(-v.ls)], axis: "Z" }],
        frame: "Le bas de l'œil touche z = 0, la tige entre dans le bois vers −Z ; l'œil est dans le plan XZ ; l'axe de la tige est Z." }; },
    desig: (s, l, v) => `Screw eye Ø${n(v.d)} — eye Ø${n(v.e)}, shank ${n(v.ls)}` },
  toolClip: { group: "shop", comes: [{ family: "woodScrew", size: "4", length: 20, qty: 1 }], label: "Spring clip for tool handles", fr: "Pince à ressort pour manche d'outil", std: null, shape: "toolclip", material: "STEEL-1018", dims: "typical", idPrefix: "TOOLCLIP", pack: "clip",
    sizes: tbl(["g", "a", "W", "H", "t"], { "19-25": [19, 22, 45, 15, 1.5], "25-32": [25, 28, 52, 18, 1.8] }),
    basis: "Aucune norme : une pince d'acier à ressort vissée au mur, qui tient le manche d'un balai, d'un râteau, d'une pelle ou d'un bâton de hockey ; l'écart au repos (ici, le plus petit manche de la taille) et les cotes d'usage, aucune page lue. Les bras droits représentent la pince : leur courbure n'est pas dessinée.",
    build(v) { const t = v.t, x = r3(v.g / 2 + t / 2);
      return { features: [{ op: "box", id: "semelle", size: [v.W, v.H, t], at: [r3(-v.W / 2), r3(-v.H / 2), 0] }, bore("trou", 4.5, -0.1, t + 0.2),
        { op: "box", id: "bras_g", size: [t, v.H, v.a], at: [r3(-x - t / 2), r3(-v.H / 2), r3(t)] }, { op: "box", id: "bras_d", size: [t, v.H, v.a], at: [r3(x - t / 2), r3(-v.H / 2), r3(t)] }],
        frame: "La semelle est posée sur z = 0 (contre le mur), percée au centre pour une vis ; les deux bras montent vers +Z, le manche passe entre eux, le long de Y." }; },
    desig: (s) => `Spring clip for tool handles Ø${s.replace("-", "–")} mm` },
  guitarHanger: { group: "shop", comes: [{ family: "woodScrew", size: "4", length: 40, qty: 2 }], label: "Guitar wall hanger", fr: "Support mural de guitare", std: null, shape: "guitarhanger", material: "STEEL-1018", dims: "typical", idPrefix: "GUITARHANGER", pack: "unit",
    sizes: tbl(["B", "bt", "da", "L", "Y", "p"], { standard: [60, 15, 12, 75, 70, 35], long: [60, 15, 12, 110, 80, 40] }),
    basis: "Aucune norme : un support mural à fourche qui tient une guitare par sa tête, une semelle vissée dans un montant, un bras, une fourche à deux doigts d'usage, aucune page lue. La mousse ou le caoutchouc qui protège le vernis n'est pas dessiné : un vernis nitrocellulosique réagit avec certains caoutchoucs, la fiche du support le dit ou non.",
    build(v) { const z0 = v.bt, ze = r3(v.bt + v.L);
      return { features: [{ op: "box", id: "semelle", size: [v.B, v.B, v.bt], at: [r3(-v.B / 2), r3(-v.B / 2), 0] }, bore("trou_h", 4.5, -0.1, v.bt + 0.2, [0, r3(v.B / 3)]), bore("trou_b", 4.5, -0.1, v.bt + 0.2, [0, r3(-v.B / 3)]),
        { op: "cylinder", id: "bras", d: v.da, h: r3(v.L + 0.5), at: [0, 0, r3(z0 - 0.5)], axis: "Z" },
        { op: "box", id: "traverse", size: [v.Y, v.da, v.da], at: [r3(-v.Y / 2), r3(-v.da / 2), r3(ze - v.da)] },
        { op: "box", id: "doigt_g", size: [v.da, v.p, v.da], at: [r3(-v.Y / 2), r3(v.da / 2 - 0.5), r3(ze - v.da)] }, { op: "box", id: "doigt_d", size: [v.da, v.p, v.da], at: [r3(v.Y / 2 - v.da), r3(v.da / 2 - 0.5), r3(ze - v.da)] }],
        frame: "La semelle est posée sur z = 0 (contre le mur), le bras sort vers +Z ; au bout, la fourche : ses deux doigts montent vers +Y, la tête de la guitare se pose entre eux." }; },
    desig: (s, l, v) => `Guitar wall hanger, ${s} — reach ${n(v.L)}, yoke ${n(v.Y)}` },
  /* ---------------- Home storage (JP, 10 décembre 2026, par menu : « Rangement maison ») ---------------- */
  caster: { group: "shop", comes: [{ family: "woodScrew", size: "4", length: 16, qty: 4 }], label: "Swivel plate caster", fr: "Roulette pivotante à platine", std: null, shape: "caster", material: "STEEL-1018", dims: "typical", idPrefix: "CASTER", pack: "caster",
    sizes: tbl(["D", "w", "P", "t", "H"], { "50mm": [50, 20, 60, 2.5, 70], "75mm": [75, 24, 70, 3, 100] }),
    basis: "Aucune norme : une roulette pivotante à platine vissée sous un bac, un meuble de rangement ou un chariot d'atelier ; diamètre et largeur de la roue, platine et hauteur hors tout d'usage, aucune page lue. Dessinée d'une seule matière (la roue est en caoutchouc ou en polyuréthane), la roue sous l'axe de pivot (le déport n'est pas dessiné). La charge par roulette est celle que dit l'emballage : jamais sous une chaise, un escabeau ni ce qui porte une personne.",
    build(v) { const zc = r3(-(v.H - v.D / 2)), fx = r3(v.w / 2 + 2), ft = 2.5, fy = r3(v.D * 0.6), c = r3(v.P / 2 - 8);
      const f = [{ op: "box", id: "platine", size: [v.P, v.P, v.t], at: [r3(-v.P / 2), r3(-v.P / 2), r3(-v.t)] }];
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b], i) => f.push(bore(`trou${i + 1}`, 6, r3(-v.t - 0.1), v.t + 0.2, [a * c, b * c])));
      f.push({ op: "cylinder", id: "pivot", d: r3(v.P * 0.5), h: 4, at: [0, 0, r3(-v.t - 4)], axis: "Z" },
        { op: "box", id: "chape_g", size: [ft, fy, r3(-v.t - 4 - zc)], at: [r3(-fx - ft), r3(-fy / 2), zc] }, { op: "box", id: "chape_d", size: [ft, fy, r3(-v.t - 4 - zc)], at: [fx, r3(-fy / 2), zc] },
        { op: "cylinder", id: "roue", d: v.D, h: v.w, at: [r3(-v.w / 2), 0, zc], axis: "X" }, { op: "cylinder", id: "axe", d: 6, h: r3(2 * fx + 2 * ft), at: [r3(-fx - ft), 0, zc], axis: "X" });
      return { features: f, frame: "La platine est sous z = 0 (contre le dessous du meuble), percée aux quatre coins ; la roue roule vers −Z, son axe le long de X ; le bas de la roue est à z = −H." }; },
    desig: (s, l, v) => `Swivel plate caster Ø${n(v.D)} — plate ${n(v.P)}, height ${n(v.H)}` },
  drawerSlide: { group: "shop", label: "Ball-bearing drawer slide (side mount)", fr: "Glissière de tiroir à billes (montage latéral)", std: null, shape: "slide", material: "STEEL-1018", dims: "typical", idPrefix: "DRAWERSLIDE", pack: "pair",
    sizes: tbl(["L", "H", "T"], { "10in": [inch(10), 45, 12.7], "12in": [inch(12), 45, 12.7], "14in": [inch(14), 45, 12.7], "16in": [inch(16), 45, 12.7], "18in": [inch(18), 45, 12.7], "20in": [inch(20), 45, 12.7], "22in": [inch(22), 45, 12.7] }),
    basis: "Aucune norme : une glissière à billes à montage latéral, vendue par paire (une par côté du tiroir) ; longueur en pouces, hauteur de 45 mm et épaisseur de 12,7 mm (½ po, l'espace à laisser de chaque côté du tiroir) d'usage, aucune page lue. Dessinée fermée, en un seul profilé en C : les trois membres, les billes et les trous de vis ne sont pas dessinés. La charge est celle que dit l'emballage.",
    build(v) { const T = v.T, H = v.H, e = 1.2;
      return { features: [prism("profile", rect(T, H), 0, v.L), prism("gorge", [[-T / 2 + e, -H / 2 + e], [T / 2 + 0.1, -H / 2 + e], [T / 2 + 0.1, H / 2 - e], [-T / 2 + e, H / 2 - e]], -0.1, v.L + 0.2, true)],
        frame: "Un profilé en C centré dans le plan XY, ouvert vers +X (vers le tiroir), le dos contre le caisson vers −X ; la longueur le long de Z, de z = 0 à z = L." }; },
    desig: (s, l, v) => `Ball-bearing drawer slide ${s.replace("in", " in")} (${n(r3(v.L))} mm), side mount` },
  furniturePad: { group: "shop", label: "Furniture pad (adhesive)", fr: "Patin de meuble adhésif", std: null, shape: "pad", material: "EPDM", dims: "typical", idPrefix: "FURNPAD", pack: "pad",
    sizes: tbl(["d", "t"], { "19mm": [19, 4], "25mm": [25, 4], "38mm": [38, 5] }),
    basis: "Aucune norme : un patin rond adhésif sous le pied d'un meuble, d'un bac ou d'une boîte, pour ne pas rayer le plancher ou la tablette ; diamètre et épaisseur d'usage, aucune page lue. En feutre ou en caoutchouc : la matière est l'EPDM de la base, le feutre n'y est pas ; l'adhésif n'est pas dessiné.",
    build(v) { return { features: [{ op: "cylinder", id: "patin", d: v.d, h: v.t, at: [0, 0, 0], axis: "Z" }], frame: "Collé sur z = 0 par sa face adhésive, épais vers +Z ; centré." }; },
    desig: (s, l, v) => `Adhesive furniture pad Ø${n(v.d)} × ${n(v.t)}` },
  coatHook: { group: "shop", comes: [{ family: "woodScrew", size: "4", length: 30, qty: 2 }], label: "Wall hook (coat hook)", fr: "Patère murale", std: null, shape: "coathook", material: "STEEL-1018", dims: "typical", idPrefix: "COATHOOK", pack: "unit",
    sizes: tbl(["B", "H", "bt", "d", "L", "k"], { "50mm": [22, 60, 3, 10, 50, 16], "80mm": [25, 70, 3, 12, 80, 18] }),
    basis: "Aucune norme : une patère vissée au mur ou dans une porte, pour un manteau, un sac, une laisse ou des clés ; semelle, bras et bouton d'usage, aucune page lue. Le bras est dessiné droit, son relevé n'est pas dessiné. Elle tient ce que dit l'emballage, vissée dans un montant ou avec la cheville du mur : jamais une personne.",
    build(v) { return { features: [{ op: "box", id: "semelle", size: [v.B, v.H, v.bt], at: [r3(-v.B / 2), r3(-v.H / 2), 0] },
      bore("trou_h", 4.5, -0.1, v.bt + 0.2, [0, r3(v.H / 2 - 9)]), bore("trou_b", 4.5, -0.1, v.bt + 0.2, [0, r3(-v.H / 2 + 9)]),
      { op: "cylinder", id: "bras", d: v.d, h: r3(v.L + 0.5), at: [0, 0, r3(v.bt - 0.5)], axis: "Z" }, { op: "cylinder", id: "bouton", d: v.k, h: 5, at: [0, 0, r3(v.bt + v.L)], axis: "Z" }],
      frame: "La semelle est posée sur z = 0 (contre le mur), percée en haut et en bas ; le bras sort vers +Z, son bouton au bout." }; },
    desig: (s, l, v) => `Wall hook, reach ${n(v.L)} — knob Ø${n(v.k)}` },
  cableTie: { group: "shop", label: "Nylon cable tie", fr: "Serre-câble en nylon", std: null, shape: "tie", material: "PA12", dims: "typical", idPrefix: "CABLETIE", pack: "tie",
    sizes: tbl(["L", "w", "t", "hl", "hh"], { "100x2.5": [100, 2.5, 1.1, 5, 3.5], "200x3.6": [200, 3.6, 1.3, 6, 4.5], "300x4.8": [300, 4.8, 1.5, 7.5, 5.5] }),
    basis: "Aucune norme : un serre-câble en nylon, pour ranger une rallonge, des câbles derrière un bureau ou attacher un tuteur au jardin ; longueur, largeur et tête d'usage, aucune page lue. Le nylon est en général du PA66, absent de la base : la matière est le PA12, la plus proche. Dessiné à plat, sans ses crans. Il ne se défait pas : on le coupe.",
    build(v) { const x0 = r3(-v.L / 2), xh = r3(v.L / 2 - v.hl);
      return { features: [{ op: "box", id: "bande", size: [r3(v.L - v.hl + 0.5), v.w, v.t], at: [x0, r3(-v.w / 2), 0] },
        { op: "box", id: "tete", size: [v.hl, r3(v.w + 1.6), v.hh], at: [xh, r3(-(v.w + 1.6) / 2), 0] }, { op: "box", id: "fente", size: [r3(v.hl * 0.5), v.w, r3(v.hh + 0.2)], at: [r3(xh + v.hl * 0.25), r3(-v.w / 2), -0.1], mode: "cut" }],
        frame: "À plat sur z = 0, la longueur le long de X, centré ; la tête au bout +X, sa fente verticale." }; },
    desig: (s, l, v) => `Nylon cable tie ${n(v.L)} × ${n(v.w)}` },
  storageCarabiner: { group: "online", label: "Storage carabiner (not for climbing)", fr: "Mousqueton de rangement (pas pour l'escalade)", std: null, shape: "carabiner", material: "AL6061-T6", dims: "typical", idPrefix: "CARABINER", pack: "carabiner",
    sizes: tbl(["L", "W", "d"], { "60mm": [60, 30, 5], "80mm": [80, 40, 6] }),
    basis: "Aucune norme : un mousqueton d'aluminium pour accrocher des clés, une gourde, un casque ou un sac au panneau perforé ; longueur, largeur et diamètre du fil d'usage, aucune page lue. Le doigt à ressort n'est pas dessiné : un anneau fermé le représente. N'est PAS un mousqueton d'escalade : il ne porte jamais une personne.",
    build(v) { return { features: [{ op: "extrude", id: "anneau", plane: "XY", at: r3(-v.d / 2), length: v.d, profile: { outer: { poly: stadium(v.L, v.W) }, holes: [{ poly: stadium(v.L - 2 * v.d, v.W - 2 * v.d) }] } }],
      frame: "À plat dans le plan XY, centré, épais de d ; la longueur le long de X." }; },
    desig: (s, l, v) => `Storage carabiner ${n(v.L)} × ${n(v.W)} (not for climbing)` },
  hookLoopStrap: { group: "online", label: "Hook-and-loop strap", fr: "Attache auto-agrippante (velcro)", std: null, shape: "strap", material: "PA12", dims: "typical", idPrefix: "HLSTRAP", pack: "strap",
    sizes: tbl(["W", "L", "t"], { "12x150": [12, 150, 1.5], "20x200": [20, 200, 2], "25x300": [25, 300, 2] }),
    basis: "Aucune norme : une sangle auto-agrippante en nylon, une face crochets, l'autre boucles, pour serrer une rallonge, des câbles de vélo, des bâtons ou une toile de tente roulée ; largeur, longueur et épaisseur d'usage, aucune page lue. Dessinée à plat, sans sa boucle ni ses crochets.",
    build(v) { return { features: [{ op: "box", id: "sangle", size: [v.L, v.W, v.t], at: [r3(-v.L / 2), r3(-v.W / 2), 0] }], frame: "À plat sur z = 0, centrée ; la longueur le long de X." }; },
    desig: (s, l, v) => `Hook-and-loop strap ${n(v.W)} × ${n(v.L)}` },
  cableClip: { group: "online", label: "Adhesive cable clip", fr: "Clip à câble adhésif", std: null, shape: "cableclip", material: "PA12", dims: "typical", idPrefix: "CABLECLIP", pack: "cableclip",
    sizes: tbl(["c", "a", "b", "e"], { "6mm": [6, 18, 1.5, 8], "10mm": [10, 22, 1.5, 10] }),
    basis: "Aucune norme : un clip collé sous un bureau, derrière un meuble ou au mur, qui tient un câble de recharge ou de lampe à sa place ; le câble qu'il reçoit, la semelle et la boucle d'usage, aucune page lue. Dessiné en anneau fermé (sa fente d'entrée n'est pas dessinée) ; l'adhésif n'est pas dessiné et tient selon la surface.",
    build(v) { const R = r3(v.c / 2 + 1.5), zc = r3(v.b + v.c / 2 + 0.5);
      return { features: [{ op: "box", id: "semelle", size: [v.a, v.a, v.b], at: [r3(-v.a / 2), r3(-v.a / 2), 0] },
        { op: "extrude", id: "boucle", plane: "XZ", at: r3(-v.e / 2), length: v.e, profile: { outer: { circle: [0, zc, r3(2 * R)] }, holes: [{ circle: [0, zc, v.c] }] } }],
        frame: "La semelle est collée sur z = 0 ; la boucle monte vers +Z, le câble passe dedans le long de Y." }; },
    desig: (s, l, v) => `Adhesive cable clip for Ø${n(v.c)} cable` },
};
