/* DynamiteOrbit.ai — an EXAMPLE of the wood for the Bricoleur : the organizer of a large kitchen drawer (JP, 10 décembre 2026 : « un format de
   boîte pour un grand tiroir à ustensiles d'une cuisine moderne avec des séparateurs faciles à faire (amovibles, déplaçables un peu en largeur)
   de gros ustensiles communs (spatules, cuillères en bois, etc.) »).
   A tray of birch plywood 12 mm on a bottom of 6 mm, made with a saw and a drill : the bottom screwed under the four walls, the sides screwed
   into the ends of the front and the back (wood screws, cad/interfaces_wood.js — no glue : it comes apart). The front and the back are the
   SAME part : fifteen grooves 7 mm wide, 4 mm deep, every 25 mm on their inner face, open at the top. A divider of 6 mm plywood stands on the
   bottom, its ends in a groove of each wall : it lifts out and drops into another groove — a lane is moved by 25 mm steps, and a fourth
   divider fits. Three dividers, four lanes of 110 to 119 mm, for spatulas, wooden spoons, ladles, whisks lying front to back.
   500 × 450 × 86 mm outside : the inside of a drawer of a 600 mm base cabinet is usually a little more — USAGE, to measure on one's drawer.
   FICTITIOUS ; no maker of kitchens or of drawer inserts is copied. Pure : data only. */

export const DRAWER = { W: 500, D: 450, H: 80, t: 12, b: 6, s: 6, sh: 60, gw: 7, gd: 4, pitch: 25, n: 7, used: [-5, 0, 5] };
const IN = DRAWER.W - 2 * DRAWER.t;                              // between the sides : the length of the front and of the back
const along = (k) => IN / 2 + k * DRAWER.pitch;                  // the centre of a groove, from the inner face of the left side
const SEP_L = DRAWER.D - 2 * DRAWER.t + 2 * DRAWER.gd - 1;       // a divider : between the walls, into both grooves, 1 mm to spare
const SCREW = "Vissé, sans colle : l'organisateur se démonte.";
const scr = (id, name, side, face, at, pattern, key) => ({ id, type: "wood_screw", name, side, face, at, key, params: { d: 4, pattern } });
const row3 = (dx) => ({ type: "rect", nx: 3, ny: 1, dx }), col = (n, dy) => ({ type: "rect", nx: 1, ny: n, dy });
const look = { color: "#e6cfa0" }, finish = "Poncé grain 180, huile pour contact alimentaire";
const intent = { loads: "De gros ustensiles de cuisine : environ 2 kg en tout", environment: "Intérieur, un tiroir de cuisine", quantity: 1, priority: "cost" };
const panel = (id, name, size, grain, interfaces, fn, notes, more = []) => ({ dw: "part/1", id, name, family: "plate", process: "woodworking", material: "PLY-BIRCH", grain, revision: "A",
  function: fn, finish, look, params: {}, interfaces, intent, features: [{ op: "box", id: "panneau", name: `Panneau de contreplaqué ${Math.min(...size)} mm`, size }, ...more], notes });

/** The parts of the organizer : the bottom first (the base of its assembly), the end wall (front and back), the side (left and right), the divider. */
export function drawerParts() {
  const { W, D, H, t, b, s, sh, gw, gd, n } = DRAWER;
  const grooves = []; for (let k = -n; k <= n; k++) grooves.push({ op: "pocket", id: `rainure${k + n + 1}`, name: "Rainure de séparateur", face: "+Y", rect: [along(k) - gw / 2, -1, gw, H + 2], depth: gd });
  return [
    panel("BRC-TIROIR-FOND", "Fond de l'organisateur", [W, D, b], "x", [
      scr("SF", "Vis du fond, avant", "A", "+Z", [W / 2, t / 2], row3(200), "brc_drawer_end"), scr("SR", "Vis du fond, arrière", "A", "+Z", [W / 2, D - t / 2], row3(200), "brc_drawer_end"),
      scr("SL", "Vis du fond, gauche", "A", "+Z", [t / 2, D / 2], col(3, 180), "brc_drawer_side"), scr("SD", "Vis du fond, droite", "A", "+Z", [W - t / 2, D / 2], col(3, 180), "brc_drawer_side"),
      ...DRAWER.used.map((k, i) => ({ id: `D${i + 1}`, type: "planar", name: "Appui d'un séparateur", side: "A", face: "+Z", at: [t + along(k), D / 2], key: "brc_drawer_divider", params: { w: s, h: 100 } }))],
      "Le fond de l'organisateur : vissé sous les quatre parois, les séparateurs posés dessus.",
      ["Contreplaqué de bouleau 6 mm, scié à 500 × 450 mm.", "Douze vis à tête fraisée Ø4 × 35 par-dessous, avant-trous et fraisures percés d'abord.", SCREW]),
    panel("BRC-TIROIR-BOUT", "Paroi avant et arrière", [IN, t, H], "x", [
      scr("SB", "Vis du fond", "B", "-Z", [IN / 2, t / 2], row3(200), "brc_drawer_end"),
      scr("C1", "Vis du côté", "B", "-X", [t / 2, H / 2], col(2, 40), "brc_drawer_corner"), scr("C2", "Vis du côté", "B", "+X", [t / 2, H / 2], col(2, 40), "brc_drawer_corner")],
      "La paroi avant (et la même à l'arrière, tournée) : quinze rainures tous les 25 mm sur sa face intérieure, où entrent les séparateurs.",
      [`Quinze rainures de ${gw} mm, profondes de ${gd} mm, tous les ${DRAWER.pitch} mm depuis le milieu, ouvertes en haut : deux traits de scie côte à côte et un ciseau, ou deux passes d'une fraise droite de 6 mm.`,
        "Rainurer les deux parois serrées ensemble, faces intérieures en dehors : les rainures tombent face à face.", SCREW], grooves),
    panel("BRC-TIROIR-COTE", "Côté", [t, D, H], "y", [
      scr("SB", "Vis du fond", "B", "-Z", [t / 2, D / 2], col(3, 180), "brc_drawer_side"),
      scr("CA", "Vis dans la paroi avant", "A", "+X", [t / 2, H / 2], col(2, 40), "brc_drawer_corner"), scr("CB", "Vis dans la paroi arrière", "A", "+X", [D - t / 2, H / 2], col(2, 40), "brc_drawer_corner")],
      "Un côté (le même à gauche et à droite, tourné) : vissé dans les bouts des parois avant et arrière.",
      ["Quatre vis à tête fraisée Ø4 × 45 dans les bouts des parois : avant-trous de 7 × d, comme le dit la fiche.", SCREW]),
    panel("BRC-TIROIR-SEP", "Séparateur", [s, SEP_L, sh], "y", [
      { id: "P1", type: "planar", name: "Appui sur le fond", side: "B", face: "-Z", at: [s / 2, SEP_L / 2], key: "brc_drawer_divider", params: { w: s, h: 100 } }],
      "Un séparateur amovible : posé sur le fond, ses bouts dans une rainure de chaque paroi ; on le soulève et on le pose dans une autre rainure.",
      ["Contreplaqué de bouleau 6 mm : 1 mm de jeu dans une rainure de 7 mm, il glisse sans forcer.", "Plus bas que les parois (60 mm) : les manches dépassent pour la main.", "Un quatrième séparateur trouve sa place : quinze rainures pour trois."]),
  ];
}

/** The assembly : the bottom fixed ; the walls screwed onto it, the sides screwed into the ends of the walls (each turned half a turn about its
    joint : the side is mirrored), three dividers standing on the bottom in the grooves. */
export function drawerAsm() {
  const inst = (id, part, fixed) => ({ id, part, ...(fixed ? { fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } } : {}) });
  const m = (id, a, ai, b, bi, angle) => ({ id, a: { inst: a, iface: ai }, b: { inst: b, iface: bi }, ...(angle ? { angle } : {}) });
  return { dw: "assembly/1", id: "BRC-TIROIR", name: "Organisateur de tiroir à ustensiles", revision: "A",
    function: "Ranger de gros ustensiles de cuisine dans un grand tiroir : 500 × 450 × 86 mm, contreplaqué de bouleau 12 mm vissé, trois séparateurs amovibles qui se déplacent de 25 mm en 25 mm.",
    instances: [inst("fond", "BRC-TIROIR-FOND", true), inst("avant", "BRC-TIROIR-BOUT"), inst("arriere", "BRC-TIROIR-BOUT"), inst("gauche", "BRC-TIROIR-COTE"), inst("droite", "BRC-TIROIR-COTE"),
      ...DRAWER.used.map((k, i) => inst(`sep${i + 1}`, "BRC-TIROIR-SEP"))],
    mates: [m("M1", "fond", "SF", "avant", "SB"), m("M2", "fond", "SR", "arriere", "SB", 180), m("M3", "fond", "SL", "gauche", "SB"), m("M4", "fond", "SD", "droite", "SB", 180),
      m("M5", "gauche", "CA", "avant", "C1", 180), m("M6", "gauche", "CB", "arriere", "C2", 180), m("M7", "droite", "CA", "arriere", "C1", 180), m("M8", "droite", "CB", "avant", "C2", 180),
      ...DRAWER.used.map((k, i) => m(`M${9 + i}`, "fond", `D${i + 1}`, `sep${i + 1}`, "P1"))] };
}

/** The English of its drawings (core/drawing_words.js). */
export const WORDS_DRAWER = {
  "Fond de l'organisateur": "Organizer bottom", "Paroi avant et arrière": "Front and back wall", "Côté": "Side", "Séparateur": "Divider",
  "Panneau de contreplaqué 12 mm": "12 mm plywood panel", "Rainure de séparateur": "Divider groove", [finish]: "Sanded 180 grit, food-safe oil",
  "Vis du fond, avant": "Bottom screws, front", "Vis du fond, arrière": "Bottom screws, back", "Vis du fond, gauche": "Bottom screws, left", "Vis du fond, droite": "Bottom screws, right",
  "Appui d'un séparateur": "Divider seat", "Vis du fond": "Bottom screws", "Vis du côté": "Side screws", "Vis dans la paroi avant": "Screws into the front wall", "Vis dans la paroi arrière": "Screws into the back wall",
  "Contreplaqué de bouleau 6 mm, scié à 500 × 450 mm.": "6 mm birch plywood, sawn to 500 × 450 mm.",
  "Douze vis à tête fraisée Ø4 × 35 par-dessous, avant-trous et fraisures percés d'abord.": "Twelve Ø4 × 35 countersunk screws from below, pilot holes and countersinks drilled first.",
  [SCREW]: "Screwed, no glue: the organizer comes apart.",
  [`Quinze rainures de ${DRAWER.gw} mm, profondes de ${DRAWER.gd} mm, tous les ${DRAWER.pitch} mm depuis le milieu, ouvertes en haut : deux traits de scie côte à côte et un ciseau, ou deux passes d'une fraise droite de 6 mm.`]:
    `Fifteen grooves ${DRAWER.gw} mm wide, ${DRAWER.gd} mm deep, every ${DRAWER.pitch} mm from the middle, open at the top: two saw cuts side by side and a chisel, or two passes of a 6 mm straight bit.`,
  "Rainurer les deux parois serrées ensemble, faces intérieures en dehors : les rainures tombent face à face.": "Groove both walls clamped together, inner faces out: the grooves line up face to face.",
  "Quatre vis à tête fraisée Ø4 × 45 dans les bouts des parois : avant-trous de 7 × d, comme le dit la fiche.": "Four Ø4 × 45 countersunk screws into the ends of the walls: pilot holes 7 × d deep, as the sheet says.",
  "Contreplaqué de bouleau 6 mm : 1 mm de jeu dans une rainure de 7 mm, il glisse sans forcer.": "6 mm birch plywood: 1 mm of play in a 7 mm groove, it slides without forcing.",
  "Plus bas que les parois (60 mm) : les manches dépassent pour la main.": "Lower than the walls (60 mm): the handles stand out for the hand.",
  "Un quatrième séparateur trouve sa place : quinze rainures pour trois.": "A fourth divider fits: fifteen grooves for three.",
};
