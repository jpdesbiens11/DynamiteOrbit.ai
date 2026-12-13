/* DynamiteOrbit.ai — an example of the Bricoleur for LUTHIERS : practical tooling in wood (JP, 10 décembre 2026 : « un exemple pour les luthiers
   directement d'outillage pratique en bois »). The FRET-SLOTTING TEMPLATE : a strip of birch plywood whose edge notches sit at the place of each
   fret of a scale length ; on the sled of a slotting miter box, the notch rides on the index pin and the saw cuts the fret slot in the
   fingerboard blank screwed on the template. Fictitious ; no maker of tools or guitars is copied.
   THE CALCULATION : equal temperament — the distance of fret n from the nut is d = L · (1 − 2^(−n/12)) (the twelfth fret at half the scale) —
   the rule every fret calculator uses ; `fretPositions` writes it, a test holds the twelfth at L / 2 and the 22 values. The scale length, 648 mm
   (25,5 po), is an example the person changes ; the notches follow (`fretJig(L)`). Pure : data only. */

/** The distance of each fret from the nut, mm, frets 0 (the nut) to n ; rounded to 0,01 mm. */
export const fretPositions = (L, n = 22) => Array.from({ length: n + 1 }, (_, k) => Math.round(L * (1 - 2 ** (-k / 12)) * 100) / 100);
export const JIG = { L: 648, frets: 22, X0: 20, W: 40, t: 6, notch: 1, depth: 6 };      // the nut notch 20 mm from the end ; a notch 1 mm wide, 6 deep, for an index pin of 1 mm
const n2 = (v) => v.toFixed(2).replace(".", ",");

/** The template for a scale length L (mm). */
export function fretJig(L = JIG.L) {
  const P = fretPositions(L, JIG.frets), len = Math.ceil(JIG.X0 + P[JIG.frets] + 44);
  return { dw: "part/1", id: "BRC-GABARIT-FRETTES", name: "Gabarit de fentes de frettes", family: "plate", process: "woodworking", material: "PLY-BIRCH", grain: "x", revision: "A",
    function: `Placer chaque fente de frette d'une touche de diapason ${n2(L)} mm sur une boîte à onglets : l'entaille du gabarit vient sur la goupille d'indexage, la scie à frettes coupe la touche vissée dessus.`,
    finish: "Poncé grain 180, vernis gomme-laque", look: { color: "#d9b77e" },
    intent: { loads: "Aucun effort : un outil de traçage", environment: "Intérieur, un atelier de lutherie", quantity: 1, priority: "cost" },
    params: {},
    interfaces: [],
    features: [
      { op: "extrude", id: "lame", name: "Lame du gabarit", plane: "XY", length: JIG.t, profile: { rect: [0, 0, len, JIG.W] } },
      ...P.map((d, k) => ({ op: "pocket", id: k ? `frette_${k}` : "sillet", name: k ? `Entaille de la frette ${k}` : "Entaille du sillet (zéro)", face: "+Z",
        rect: [Math.round((JIG.X0 + d - JIG.notch / 2) * 100) / 100, JIG.W - JIG.depth, JIG.notch, JIG.depth + 1], depth: "through" })),
      { op: "pocket", id: "accroche", name: "Trou d'accroche", face: "+Z", profile: { circle: [len - 15, JIG.W / 2, 8] }, depth: "through" }],
    notes: [`Diapason ${n2(L)} mm, tempérament égal : d = L · (1 − 2^(−n/12)) depuis le sillet ; la 12e frette à ${n2(P[12])} mm, la moitié du diapason.`,
      `Frettes 1 à 11 : ${P.slice(1, 12).map(n2).join(" · ")} mm.`, `Frettes 12 à 22 : ${P.slice(12).map(n2).join(" · ")} mm.`,
      "Contreplaqué de bouleau 6 mm, fil des faces le long du gabarit ; entailles de 1 mm sciées à la scie fine, sur un tracé collé à l'échelle 1:1.",
      "La position de chaque fente dépend du traçage et du sciage : contrôler au pied à coulisse la 12e frette avant de couper une touche."],
    example: "luthierJig" };
}

/** The English of its drawing. */
export function wordsLuthier(L = JIG.L) {
  const P = fretPositions(L, JIG.frets), s = fretJig(L), e = (v) => v.toFixed(2);
  return { [s.name]: "Fret slotting template", [s.finish]: "Sanded 180 grit, shellac", "Lame du gabarit": "Template blade", "Trou d'accroche": "Hanging hole",
    [s.notes[0]]: `Scale length ${e(L)} mm, equal temperament: d = L · (1 − 2^(−n/12)) from the nut; fret 12 at ${e(P[12])} mm, half the scale.`,
    [s.notes[1]]: `Frets 1 to 11: ${P.slice(1, 12).map(e).join(" · ")} mm.`, [s.notes[2]]: `Frets 12 to 22: ${P.slice(12).map(e).join(" · ")} mm.`,
    [s.notes[3]]: "6 mm birch plywood, face grain along the template; 1 mm notches cut with a fine saw on a 1:1 layout glued on.",
    [s.notes[4]]: "Each slot position depends on the layout and the sawing: check fret 12 with a caliper before cutting a fingerboard." };
}
