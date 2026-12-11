/* DynamiteOrbit.ai — the hardware a maker buys for wood (JP, 9 décembre 2026 : « la quincaillerie de base (clous, vis, inserts, pentures, etc.)
   pour aider les bricoleurs à se faire une liste d'achat ») : common and box nails, wood screws (metric and by gauge), threaded inserts for wood,
   butt hinges, corner braces, shelf support pins, fluted dowels. Made by the tool, like every commercial part (cad/mech_parts.js) : each family says
   where its dimensions come from and how they were read — the nails and the shank of a screw by gauge are READ in the Wood Handbook (FPL-GTR-282,
   Tables 8–1, 8–2 and 8–9) ; the rest is the usual size of such a part, said as such (no maker's page was read). No brand, no store. The threads,
   the flutes of a dowel and the countersink of a hinge hole are not drawn, and the part says it. Merged into MECH_FAMILIES by mech_parts.js :
   a family here carries its own `build` (the solids), `desig` (its designation) and `idPrefix` (its part number). */

const r3 = (x) => Math.round(x * 1000) / 1000;
const IN = 25.4, inch = (x) => r3(x * IN);
const tbl = (cols, rows) => Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, Object.fromEntries(cols.map((c, i) => [c, v[i]]))]));
const n = (x) => String(x).replace(".", ",");
const revolve = (id, poly) => ({ op: "revolve", id, plane: "XZ", axis: "Z", profile: { poly: poly.map(([r, z]) => [r3(r), r3(z)]) } });
const prism = (id, poly, z0, h, cut) => ({ op: "extrude", id, plane: "XY", at: r3(z0), length: r3(h), profile: { poly: poly.map(([x, y]) => [r3(x), r3(y)]) }, ...(cut ? { mode: "cut" } : {}) });
const hole = (id, d, at, h, axis = "Z") => ({ op: "cylinder", id, d: r3(d), h: r3(h), at: at.map(r3), axis, mode: "cut" });
const square = (s) => [[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]];
const star = (s) => Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, R = (i % 2 ? 0.36 : 0.5) * s * 1.15; return [R * Math.cos(a), R * Math.sin(a)]; });

/* where the read values are : the chapter 8 of the Wood Handbook, on Treesearch (the FPL site answered 502 when it was read) */
const WH8 = "Wood Handbook, FPL-GTR-282 (2021), chap. 8, https://research.fs.usda.gov/treesearch/62253";

/** Screw lengths sold by the inch (½ to 3 in), in mm — usage. */
const GAUGE_LENGTHS = [0.5, 0.625, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3].map(inch);
/** Wood screws by gauge : the shank read in Table 8–9 ; head and drive usage. */
const GAUGE = tbl(["d", "dk", "s"], { "#6": [3.51, 7.2, 2.2], "#8": [4.17, 8.6, 2.8], "#10": [4.83, 9.9, 2.8], "#12": [5.49, 11.3, 3.4], "#14": [6.15, 12.6, 3.4] });
/** Metric wood-screw lengths — usage. */
const METRIC_LENGTHS = [12, 16, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 100];

/* a nail : the head on z = 0 .. th, the shank down to −L, a point of 1,2 D */
function nailBuild(v) {
  const D = v.D, dh = r3(2.25 * D), th = r3(0.35 * D), L = v.L;
  return { features: [revolve("corps", [[0, -L], [D / 2, -L + 1.2 * D], [D / 2, 0], [dh / 2, 0], [dh / 2, th], [0, th]])],
    frame: "Le dessous de la tête est à z = 0, la tige descend vers −Z jusqu'à la pointe ; l'axe est Z." };
}
/* a countersunk wood screw : the head flush at z = 0, the length counted head included, a point of 1,5 d */
function screwBuild(v, L, angle, recess) {
  if (!(L > 0)) throw new Error("La longueur de la vis est demandée.");
  const d = v.d, dk = v.dk, kc = (dk - d) / 2 / Math.tan(angle / 2 * Math.PI / 180);
  return { features: [revolve("corps", [[0, -L], [d / 2, -L + 1.5 * d], [d / 2, -kc], [dk / 2, 0], [0, 0]]), prism("empreinte", recess === "square" ? square(v.s) : star(v.s), -0.6 * kc, 0.65 * kc, true)],
    frame: "Le dessus de la tête affleure à z = 0, la tête fraisée et la tige descendent vers −Z ; la longueur se compte tête comprise ; l'axe est Z." };
}

/** The families of wood hardware, in the same shape as MECH_FAMILIES (group « wood »). */
export const WOOD_HARDWARE = {
  nailCommon: { group: "wood", label: "Common wire nail", fr: "Clou commun", std: null, shape: "nail", material: "STEEL-1018", dims: "read", idPrefix: "NAIL-COMMON",
    sizes: tbl(["L", "D"], { "6d": [50.8, 2.87], "8d": [63.5, 3.33], "10d": [76.2, 3.76], "12d": [82.6, 3.76], "16d": [88.9, 4.11], "20d": [101.6, 4.88], "30d": [114.3, 5.26], "40d": [127, 5.72], "50d": [139.7, 6.2], "60d": [152.4, 6.65] }),
    basis: `Longueur et diamètre de la tige : Table 8–1 (clous communs en fil d'acier brillant), p. 8–2, ${WH8}, lue. La tête (2,25 × D, épaisse de 0,35 × D) et la pointe (1,2 × D) sont d'usage, non lues. La taille « d » (penny) se dit encore au magasin ; la Table 8–1 en donne les cotes.`,
    build: nailBuild, desig: (s, l, v) => `Common nail ${s} — ${n(v.L)} × Ø${n(v.D)}` },
  nailBox: { group: "wood", label: "Box nail", fr: "Clou à boîte (mince)", std: null, shape: "nail", material: "STEEL-1018", dims: "read", idPrefix: "NAIL-BOX",
    sizes: tbl(["L", "D"], { "3d": [31.8, 1.93], "4d": [38.1, 2.03], "5d": [44.5, 2.03], "6d": [50.8, 2.49], "7d": [57.2, 2.49], "8d": [63.5, 2.87], "10d": [76.2, 3.25], "16d": [88.9, 3.43], "20d": [101.6, 3.76] }),
    basis: `Longueur et diamètre : Table 8–2 (clous à boîte lisses), p. 8–2, ${WH8}, lue — plus minces qu'un clou commun de même taille, ils fendent moins le bois. Tête et pointe d'usage, non lues.`,
    build: nailBuild, desig: (s, l, v) => `Box nail ${s} — ${n(v.L)} × Ø${n(v.D)}` },
  woodScrewGauge: { group: "wood", label: "Wood screw, flat head, by gauge", fr: "Vis à bois à tête plate, au numéro", std: "ASME B18.6.1 (non lue)", shape: "woodscrew", material: "STEEL-1018", dims: "typical", idPrefix: "WOODSCREW-NO",
    sizes: GAUGE, lengths: (s) => GAUGE_LENGTHS.filter((l) => l >= 3 * GAUGE[s].d && l <= (s === "#6" ? 51 : 77)),
    basis: `Diamètre de la tige au numéro : Table 8–9, p. 8–12, ${WH8}, lue (n° 6 : 3,51 mm ; n° 8 : 4,17 ; n° 10 : 4,83 ; n° 12 : 5,49 ; n° 14 : 6,15). La tête plate à 82° (≈ 2,05 × d), l'empreinte carrée (Robertson, la plus vendue au Canada) et les longueurs de ½ à 3 po sont d'usage ; ASME B18.6.1 n'est pas lue. Le filet n'est pas dessiné.`,
    build: (v, s, L) => screwBuild(v, L, 82, "square"), desig: (s, l) => `Wood screw ${s} × ${n(l)} mm, flat head, square drive` },
  woodScrew: { group: "wood", label: "Wood screw, countersunk, metric", fr: "Vis à bois à tête fraisée, métrique", std: null, shape: "woodscrew", material: "STEEL-1018", dims: "typical", idPrefix: "WOODSCREW",
    sizes: tbl(["d", "dk", "s"], { "3": [3, 6, 1.8], "3.5": [3.5, 7, 2.1], "4": [4, 8, 2.4], "4.5": [4.5, 9, 2.6], "5": [5, 10, 3], "6": [6, 12, 3.6] }),
    lengths: (s) => METRIC_LENGTHS.filter((l) => l >= 3 * Number(s) && l <= 25 * Number(s)),
    basis: "Aucune norme lue : la vis à bois métrique « universelle » (tête fraisée à 90°, tête ≈ 2 × d, empreinte six lobes ou Pozidriv), cotes d'usage ; la fiche de la boîte achetée fait foi. Le numéro est celui que l'assemblage « vis à bois » de l'outil donne à sa quincaillerie (WOODSCREW-4x40). Le filet n'est pas dessiné.",
    build: (v, s, L) => screwBuild(v, L, 90, "lobe"), desig: (s, l) => `Wood screw Ø${n(s)} × ${n(l)}, countersunk` },
  woodInsert: { group: "wood", label: "Threaded insert for wood", fr: "Insert fileté pour le bois", std: null, shape: "winsert", material: "ZAMAK-3", dims: "typical", idPrefix: "WOODINSERT",
    sizes: tbl(["d", "D", "L", "hole"], { M4: [4, 8, 10, 6.5], M5: [5, 10, 13, 8], M6: [6, 12, 13, 10], M8: [8, 14, 15, 12] }),
    basis: "Aucune norme : un insert à visser dans le bois, filet extérieur à bois, taraudage métrique dedans ; diamètre, longueur et trou de pose d'usage (aucune page de fabricant lue) — le trou de pose du bois dur est souvent plus grand de 0,5 mm, la fiche de la boîte fait foi. Le filet extérieur est représenté par deux gorges.",
    build(v) { const R = v.D / 2, g = r3(v.L * 0.2);
      return { features: [revolve("corps", [[v.d / 2, 0], [R, 0], [R, -g], [R - 0.5, -1.5 * g], [R, -2 * g], [R, -3 * g], [R - 0.5, -3.5 * g], [R, -4 * g], [R, -v.L], [v.d / 2, -v.L]])],
        frame: "Le haut de l'insert affleure à z = 0, il descend vers −Z dans le bois ; l'axe est Z." }; },
    desig: (s, l, v) => `Threaded insert for wood ${s} — Ø${n(v.D)} × ${n(v.L)}, pilot Ø${n(v.hole)}` },
  buttHinge: { group: "wood", label: "Butt hinge", fr: "Penture (charnière à lames)", std: null, shape: "hinge", material: "STEEL-1018", dims: "typical", idPrefix: "HINGE",
    sizes: tbl(["H", "W", "t", "kd", "holes"], { "2in": [inch(2), 44, 1.2, 4.8, 2], "2.5in": [inch(2.5), 51, 1.5, 6, 3], "3in": [inch(3), 64, 1.8, 7.2, 3], "3.5in": [inch(3.5), 89, 2.2, 8.8, 3] }),
    basis: "Aucune norme lue : une penture à deux lames, ouverte à plat ; hauteur à la taille vendue (2 à 3 ½ po), largeur ouverte, épaisseur, nœud et nombre de trous d'usage. Les trous sont dessinés droits au Ø 4,5 (une vis n° 8) : la fraisure n'est pas dessinée. Elle ne transmet pas de mouvement mené : elle tourne à la main (WOOD-12).",
    build(v) { const H = v.H, W = v.W, f = [prism("lames", [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]], 0, v.t), { op: "cylinder", id: "noeud", d: v.kd, h: r3(H), at: [0, r3(-H / 2), r3(v.t / 2)], axis: "Y" }];
      for (const sx of [-1, 1]) for (let i = 0; i < v.holes; i++) f.push(hole(`trou${sx > 0 ? "B" : "A"}${i + 1}`, 4.5, [sx * W / 4 + sx * 2, (i - (v.holes - 1) / 2) * (H - 16) / Math.max(1, v.holes - 1), -0.1], v.t + 0.2));
      return { features: f, frame: "Ouverte à plat : les lames posées sur z = 0, épaisses de t ; l'axe du nœud est parallèle à Y, au centre." }; },
    desig: (s, l, v) => `Butt hinge ${s.replace("in", " in")} — ${n(v.H)} × ${n(v.W)} open` },
  cornerBrace: { group: "wood", label: "Corner brace (L bracket)", fr: "Équerre d'angle", std: null, shape: "bracket", material: "STEEL-1018", dims: "typical", idPrefix: "CORNERBRACE",
    sizes: tbl(["a", "w", "t", "holes"], { "1in": [inch(1), 13, 1.5, 1], "1.5in": [inch(1.5), 16, 2, 2], "2in": [inch(2), 16, 2, 2], "3in": [inch(3), 19, 2.5, 2] }),
    basis: "Aucune norme : une équerre pliée à 90°, ailes à la taille vendue (1 à 3 po), largeur, épaisseur et trous (Ø 4,5, une vis n° 8) d'usage. Pour tenir un angle d'un meuble, pas pour porter une charge sur une personne (WOOD-12).",
    build(v) { const a = v.a, t = v.t, f = [{ op: "box", id: "aile_h", size: [r3(a), v.w, t], at: [r3(-a / 2), r3(-v.w / 2), 0] }, { op: "box", id: "aile_v", size: [t, v.w, r3(a)], at: [r3(-a / 2), r3(-v.w / 2), 0] }];
      const at = (i) => t + (a - t) * (i + 1) / (v.holes + 1);
      for (let i = 0; i < v.holes; i++) { f.push(hole(`trou_h${i + 1}`, 4.5, [-a / 2 + at(i), 0, -0.1], t + 0.2)); f.push(hole(`trou_v${i + 1}`, 4.5, [-a / 2 - 0.1, 0, at(i)], t + 0.2, "X")); }
      return { features: f, frame: "L'aile horizontale posée sur z = 0, l'aile verticale à x = −a/2, montant vers +Z ; le pli le long de Y." }; },
    desig: (s, l, v) => `Corner brace ${s.replace("in", " in")} — ${n(v.a)} × ${n(v.a)} × ${n(v.w)}` },
  shelfPin: { group: "wood", label: "Shelf support pin", fr: "Taquet de tablette", std: null, shape: "shelfpin", material: "STEEL-1018", dims: "typical", idPrefix: "SHELFPIN",
    sizes: tbl(["d", "pin", "D", "body"], { "5mm": [5, 8, 7, 10], "0.25in": [6.35, 9.5, 8, 12] }),
    basis: "Aucune norme : un taquet à tige de 5 mm (la rangée de trous des meubles à panneaux, au pas de 32 mm, d'usage) ou de ¼ po ; tige, épaulement et corps d'usage. La tablette repose sur le corps.",
    build(v) { return { features: [revolve("corps", [[0, -v.pin], [v.d / 2, -v.pin], [v.d / 2, 0], [v.D / 2, 0], [v.D / 2, v.body], [0, v.body]])],
      frame: "La face du côté du meuble est à z = 0, la tige entre vers −Z ; le corps sort vers +Z, la tablette pose dessus ; l'axe est Z (horizontal dans le meuble)." }; },
    desig: (s, l, v) => `Shelf support pin Ø${n(v.d)}` },
  dowel: { group: "wood", label: "Fluted wooden dowel", fr: "Tourillon cannelé", std: null, shape: "dowel", material: "WOOD-BIRCH-Y", dims: "typical", idPrefix: "DOWEL",
    sizes: tbl(["d"], { "6": [6], "8": [8], "10": [10], "12": [12] }), lengths: (s) => ({ "6": [25, 30], "8": [30, 35, 40], "10": [40, 50], "12": [50, 60] }[s]),
    basis: "Aucune norme : le tourillon de bois dur cannelé et chanfreiné, diamètres et longueurs d'usage (ceux de l'assemblage « tourillons » de l'outil, même numéro : DOWEL-8x40). Les cannelures, qui laissent sortir la colle, ne sont pas dessinées. Bouleau pris pour le bois dur (le hêtre, courant, n'est pas dans la base).",
    build(v, s, L) { if (!(L > 0)) throw new Error("La longueur du tourillon est demandée."); const d = v.d, k = r3(0.1 * d);
      return { features: [revolve("corps", [[0, 0], [d / 2 - k, 0], [d / 2, k], [d / 2, L - k], [d / 2 - k, L], [0, L]])], frame: "De z = 0 à L ; l'axe est Z." }; },
    desig: (s, l) => `Fluted wooden dowel Ø${n(s)} × ${n(l)}` },
};
