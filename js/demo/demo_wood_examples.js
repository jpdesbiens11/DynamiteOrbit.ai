/* DynamiteOrbit.ai — two EXAMPLES of the wood for the Bricoleur (JP, 9 décembre 2026 : « des racks ou des boîtes de rangement pour des
   ustensiles » ; « le support de téléphone vendu en 50 exemplaires » ; step 7 of the wood, by menu : « Étape 7 : les exemples »).
   THE UTENSIL BOX : birch plywood 6 mm cut by a laser, four walls joined at the corners by FINGER JOINTS (cad/interfaces_wood.js, the fingers
   of the long walls in the notches of the short ones), standing on a bottom glued under them (a planar contact) — 240 × 160 × 60 mm, a tray
   for a drawer. Glue only : no screw, no nail. THE PHONE STAND : a block of pine cut from a 2 × 4 (38 × 89 mm, Wood Handbook Table 6–6),
   crosscut at 100 mm, a slot 12 mm wide sawn across it — fifty of them, the quantity of the part (`intent.quantity`), which the shopping list
   multiplies. Both FICTITIOUS ; no maker of furniture, of boxes or of phones is copied ; the numbers are examples of usual practice, said so.
   Pure : data only. */

const BOX = { L: 240, W: 160, H: 54, t: 6, fw: 10 };      // outside length and width, the height of the walls above the bottom, the plywood, the aimed finger
const fj = (id, side, face, at, key) => ({ id, type: "finger_joint", name: "Coin à doigts", side, face, at, key, params: { w: BOX.H, t: BOX.t, T: BOX.t, fw: BOX.fw, clear: 0 } });
const plate = (id, name, size, grain, interfaces, fn) => ({ dw: "part/1", id, name, family: "plate", process: "laser_cut", material: "PLY-BIRCH", grain, revision: "A",
  function: fn, finish: "Poncé grain 180, huile dure", look: { color: "#e6cfa0" }, params: {}, interfaces,
  intent: { loads: "Des ustensiles de cuisine : quelques centaines de grammes", environment: "Intérieur, un tiroir de cuisine", quantity: 1, priority: "cost" },
  features: [{ op: "box", id: "panneau", name: "Panneau de contreplaqué 6 mm", size }],
  notes: ["Contreplaqué de bouleau 6 mm, découpé au laser ; le trait du laser (environ 0,2 mm) laisse les doigts un peu justes : poncer avant de coller.", "Coller à la colle à bois (PVA) ; serrer au ruban le temps du séchage."] });

/** The parts of the utensil box : the bottom first (the base of its assembly), then the four walls. */
export function utensilBoxParts() {
  const { L, W, H, t } = BOX;
  return [
    plate("BRC-BOITE-FOND", "Fond de la boîte", [L, W, t], "x", [{ id: "P1", type: "planar", name: "Appui de la paroi avant", side: "A", face: "+Z", at: [L / 2, t / 2], key: "brc_box_floor", params: { w: L, h: t } }],
      "Le fond de la boîte à ustensiles : les quatre parois sont collées dessus."),
    plate("BRC-BOITE-AVANT", "Paroi avant", [L, H, t], "x", [fj("F1", "A", "+X", [H / 2, t / 2], "brc_box_c1"), fj("F2", "A", "-X", [H / 2, t / 2], "brc_box_c2"),
      { id: "P1", type: "planar", name: "Appui sur le fond", side: "B", face: "-Y", at: [L / 2, t / 2], key: "brc_box_floor", params: { w: L, h: t } }],
      "La paroi avant : ses doigts aux deux bouts entrent dans les côtés."),
    plate("BRC-BOITE-COTE-D", "Côté droit", [t, H, W], "z", [fj("F1", "B", "-X", [H / 2, t / 2], "brc_box_c1"), fj("F3", "B", "-X", [H / 2, W - t / 2], "brc_box_c3")],
      "Le côté droit : il reçoit les doigts des parois avant et arrière."),
    plate("BRC-BOITE-COTE-G", "Côté gauche", [t, H, W], "z", [fj("F2", "B", "+X", [H / 2, t / 2], "brc_box_c2"), fj("F4", "B", "+X", [H / 2, W - t / 2], "brc_box_c4")],
      "Le côté gauche : il reçoit les doigts des parois avant et arrière."),
    plate("BRC-BOITE-ARRIERE", "Paroi arrière", [L, H, t], "x", [fj("F3", "A", "+X", [H / 2, t / 2], "brc_box_c3"), fj("F4", "A", "-X", [H / 2, t / 2], "brc_box_c4")],
      "La paroi arrière : ses doigts aux deux bouts entrent dans les côtés."),
  ];
}
/** The assembly of the box : the bottom fixed, each wall placed by its joints (the solver finds them by their keys). */
export function utensilBoxAsm() {
  const inst = (id, part, fixed) => ({ id, part, ...(fixed ? { fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } } : {}) });
  const m = (id, a, ai, b, bi) => ({ id, a: { inst: a, iface: ai }, b: { inst: b, iface: bi } });
  return { dw: "assembly/1", id: "BRC-BOITE", name: "Boîte à ustensiles", revision: "A", function: "Ranger des ustensiles de cuisine dans un tiroir : 240 × 160 × 60 mm, contreplaqué de bouleau 6 mm, coins à doigts collés.",
    instances: [inst("fond", "BRC-BOITE-FOND", true), inst("avant", "BRC-BOITE-AVANT"), inst("droit", "BRC-BOITE-COTE-D"), inst("gauche", "BRC-BOITE-COTE-G"), inst("arriere", "BRC-BOITE-ARRIERE")],
    mates: [m("M1", "fond", "P1", "avant", "P1"), m("M2", "avant", "F1", "droit", "F1"), m("M3", "avant", "F2", "gauche", "F2"), m("M4", "arriere", "F3", "droit", "F3"), m("M5", "arriere", "F4", "gauche", "F4")] };
}

/** The phone stand : a block of a 2 × 4, a slot sawn across it ; made fifty times. */
export const PHONE = { L: 100, slot: 12, depth: 14, at: 28, n: 50 };
export function phoneStand() {
  const { L, slot, depth, at, n } = PHONE;
  return { dw: "part/1", id: "BRC-SUPPORT-TEL", name: "Support de téléphone", family: "block", process: "woodworking", material: "WOOD-PINE-EW", grain: "x", revision: "A",
    function: "Tenir un téléphone presque droit sur un bureau : un bloc de 2 × 4 tronçonné, une fente sciée en travers ; fait en 50 exemplaires pour une vente de fin d'année.",
    finish: "Poncé grain 120, huile", look: { color: "#e8d3a8" },
    intent: { loads: "Le poids d'un téléphone : environ 0,2 kg", environment: "Intérieur, un bureau", quantity: n, priority: "cost" },
    stock: { form: "lumber", w: 89, h: 38, L, axis: "X" }, params: {}, interfaces: [],
    features: [{ op: "pocket", id: "fente", name: "Fente du téléphone", face: "+Z", rect: [at, -1, slot, 91], depth }],
    notes: [`Un 2 × 4 de pin (38 × 89 mm réels), tronçonné à ${L} mm : 23 blocs dans une longueur de 8 pi, trait de scie compris.`,
      `Fente de ${slot} mm, profonde de ${depth} mm, sciée en deux traits et vidée au ciseau : elle prend un téléphone dans un étui mince ; mesurez le vôtre.`,
      "Le fil va le long du bloc : la fente est en travers du fil, ses joues ne fendent pas."],
    example: "phoneStand" };
}

/** The English of their drawings (core/drawing_words.js). */
export const WORDS_WOOD = {
  "Fond de la boîte": "Box bottom", "Paroi avant": "Front wall", "Côté droit": "Right side", "Côté gauche": "Left side", "Paroi arrière": "Back wall", "Panneau de contreplaqué 6 mm": "6 mm plywood panel",
  "Poncé grain 180, huile dure": "Sanded 180 grit, hard oil", "Coin à doigts": "Finger joint corner", "Appui de la paroi avant": "Front wall seat", "Appui sur le fond": "Seat on the bottom",
  "Contreplaqué de bouleau 6 mm, découpé au laser ; le trait du laser (environ 0,2 mm) laisse les doigts un peu justes : poncer avant de coller.": "6 mm birch plywood, laser cut; the laser kerf (about 0.2 mm) leaves the fingers slightly tight: sand before gluing.",
  "Coller à la colle à bois (PVA) ; serrer au ruban le temps du séchage.": "Glue with wood glue (PVA); clamp with tape while it dries.",
  "Support de téléphone": "Phone stand", "Poncé grain 120, huile": "Sanded 120 grit, oil", "Fente du téléphone": "Phone slot",
  [`Un 2 × 4 de pin (38 × 89 mm réels), tronçonné à ${PHONE.L} mm : 23 blocs dans une longueur de 8 pi, trait de scie compris.`]: `A pine 2 × 4 (38 × 89 mm actual), crosscut at ${PHONE.L} mm: 23 blocks from an 8 ft length, saw kerf included.`,
  [`Fente de ${PHONE.slot} mm, profonde de ${PHONE.depth} mm, sciée en deux traits et vidée au ciseau : elle prend un téléphone dans un étui mince ; mesurez le vôtre.`]: `Slot ${PHONE.slot} mm wide, ${PHONE.depth} mm deep, two saw cuts cleared with a chisel: it takes a phone in a thin case; measure yours.`,
  "Le fil va le long du bloc : la fente est en travers du fil, ses joues ne fendent pas.": "The grain runs along the block: the slot is across the grain, its cheeks do not split.",
};
