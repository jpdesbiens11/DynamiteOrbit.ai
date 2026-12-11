/* DynamiteOrbit.ai — the two first EXAMPLES of the Bricoleur (JP, 9 décembre 2026 : « des supports pour jouer » ; CLAUDE.md, « Le virage vers le
   bricolage » — « le support de manette et de casque, le crochet de vélo vérifié par la FEA »). Two FICTITIOUS parts printed in PETG on a home
   printer, each a profile extruded across its width and printed LYING ON ITS SIDE : every layer is the whole profile, so the effort that bends
   the part runs along its layers — never across them, where a print is weakest — and nothing overhangs. A game stand is named by what it holds,
   never by the brand of a console. The numbers are examples of usual practice ; nothing here is a product of anyone.
   The bike hook comes VERIFIED BY THE SIMULATION : its load case (the bike hung, doubled for the gesture of hanging it) and the result the
   solver of the platform gives on it, kept as the Simulation keeps a run (`HOOK_RUN`, tools/maker_demo_fea.mjs ; a test runs the solver again
   and finds it). What is not checked — the screws in the wall, the wall itself, the layers — is said with it.
   Put into a project and taken out by core/examples.js (`example`). Pure : data only. */

import { blankCase } from "../analysis/fea/case_store.js";
import { asExample } from "../core/examples.js";
import { partTexts } from "../core/drawing_words.js";
import { fretJig, wordsLuthier } from "./demo_maker_wood.js";
import { utensilBoxParts, utensilBoxAsm, phoneStand, WORDS_WOOD } from "./demo_wood_examples.js";
import { drawerParts, drawerAsm, WORDS_DRAWER } from "./demo_wood_drawer.js";

const WHEN = "2026-12-09T12:00:00.000Z";
const planar = (id, name, key, partner, face, at, level, w, h) => ({ id, type: "planar", name, key, partner, side: "A", face, at, level, params: { w, h }, external: true });

/** The stand of a game controller and of a headset : a foot, a post, an arm for the headset at the top, a cradle for the controller. */
export function gamepadStand() {
  const W = 40;
  return { dw: "part/1", id: "BRC-SUPPORT-01", name: "Support de manette et de casque", family: "bracket", process: "fdm", material: "PETG", revision: "A",
    function: "Tenir sur un bureau une manette de jeu sur son berceau et un casque d'écoute sur le bras du haut ; imprimé couché sur le côté, sans support.",
    finish: "Brut d'impression", elec: { kind: "insulator" }, look: { color: "#ea580c" },
    intent: { loads: "Le poids d'un casque (environ 0,4 kg) et d'une manette (environ 0,3 kg)", environment: "Intérieur, un bureau", quantity: 1, priority: "cost" },
    print: { dir: "+Y" },      // lying on its side : every layer is the whole profile
    interfaces: [planar("IF1", "Berceau de la manette", "brc_gamepad", "Manette de jeu", "+Z", [61.5, W / 2], 104, 37, W),
      planar("IF2", "Bras du casque", "brc_headset", "Casque d'écoute", "+Z", [65, W / 2], 200, 54, W)],
    params: {},
    features: [{ op: "extrude", id: "profil", name: "Profil — pied, montant, berceau et bras", plane: "XZ", at: 0, length: W,
      profile: { poly: [[0, 0], [110, 0], [110, 8], [92, 8, 3], [92, 200], [38, 200, 3], [38, 210], [30, 210], [30, 188], [80, 188, 3], [80, 104, 3], [43, 104, 3], [43, 116], [35, 116], [35, 92], [80, 92, 3], [80, 8, 3], [0, 8]] } }],
    notes: ["Imprimer couché sur une face de 40 mm : aucun porte-à-faux, aucun support.", "PETG, 4 parois, remplissage 30 %.", "Coins intérieurs arrondis R3 : la pointe d'effort reste basse."],
    example: "gamepadStand" };
}

/** The bike hook : a plate screwed to the wall, an arm that carries the wheel, a lip that keeps it. */
export const HOOK_W = 25, HOOK_LOAD = 200;      // N : a bike of 10 kg hung by its wheel, doubled for the gesture of hanging it
export function bikeHook() {
  return { dw: "part/1", id: "BRC-CROCHET-01", name: "Crochet de vélo", family: "bracket", process: "fdm", material: "PETG", revision: "A",
    function: "Tenir un vélo accroché au mur par sa roue avant ; vissé au mur par deux vis à bois Ø5, imprimé couché sur le côté pour que l'effort suive les couches.",
    finish: "Brut d'impression", elec: { kind: "insulator" }, look: { color: "#dc2626" },
    intent: { loads: "Un vélo de 10 kg accroché par sa roue, ×2 pour le geste de l'accrocher : 200 N", environment: "Intérieur, un garage", quantity: 2, priority: "cost" },
    print: { dir: "+Y" },      // lying on its side : the effort of the wheel runs along the layers
    interfaces: [planar("IF1", "Appui de la roue", "brc_wheel", "Roue du vélo", "+Z", [44, HOOK_W / 2], 58, 44, HOOK_W)],
    params: {},
    features: [
      { op: "extrude", id: "profil", name: "Profil — platine, bras et lèvre", plane: "XZ", at: 0, length: HOOK_W,
        profile: { poly: [[0, 0], [8, 0], [8, 22, 3], [36, 40], [78, 40], [78, 82], [68, 82], [68, 58, 3], [20, 58], [8, 70, 3], [8, 120], [0, 120]] } },
      ...[11, 106].map((z, k) => ({ op: "extrude", id: `vis_${k + 1}`, name: "Trou de vis au mur Ø5,5", plane: "YZ", at: 0, length: 8, mode: "cut", profile: { circle: [HOOK_W / 2, z, 5.5] } }))],
    notes: ["Imprimer couché sur une face de 25 mm : l'effort de la roue suit les couches.", "PETG, 5 parois, remplissage 40 % ; deux vis à bois Ø5 × 50 dans un montant ou une cheville adaptée au mur.", "La fixation au mur n'est pas vérifiée par l'outil."],
    example: "bikeHook" };
}

/** The load case of the hook, as the Simulation keeps it (project.cases) : held where it touches the wall, the bike on the arm. */
export const hookCase = () => ({ id: "BRC-CROCHET-01", name: "Vélo accroché — 10 kg, ×2 pour le geste (200 N)", ...blankCase(), fsTarget: 2, cells: 6000,
  fixed: ["face:-X"], loads: [{ region: "iface:IF1", mode: "force", F: HOOK_LOAD, dir: "-Z", p: 0.1 }], at: 0 });

/** The run of the Simulation on that case, kept as modules/fea.js keeps one (tools/maker_demo_fea.mjs wrote it ; a test finds it again) : 2,66 MPa at
    worst for the 50 MPa of PETG — a factor of 18,8 for the 2 aimed at ; the arm moves by 0,17 mm.
    The estimate by hand is not kept (`null` : « Non recoupé ») : the gusset under the arm is not a beam of one section. */
export const HOOK_RUN = { id: "S1", kind: "structure", target: "BRC-CROCHET-01", case: "Vélo accroché — 10 kg, ×2 pour le geste (200 N)", cells: 5657, h: 2.273,
  estimate: { sigma: null, delta: null }, result: { sigma: 2.66, nominal: null, delta: 0.1723, sf: 18.8 }, worst: null, verdict: "none", when: WHEN, example: "bikeHook" };

/** What a tile of the home page puts in a project : the part, and for the hook its case and its kept run. uses : the commercial
    families it asks to buy — each enters the Quincaillerie of the Bricoleur (core/modes.js makerHardware). */
export const MAKER_SEEDS = {
  gamepadStand: { part: gamepadStand, open: (id) => `#/check/${id}` },
  bikeHook: { part: bikeHook, uses: ["woodScrew"], cases: () => [hookCase()], simulations: () => [{ ...HOOK_RUN }], open: (id) => `#/check/${id}` },
  luthierJig: { part: () => fretJig(), open: (id) => `#/make/${id}` },      // a tool for luthiers, in wood (demo/demo_maker_wood.js) : nothing to load, its files to make
  utensilBox: { part: () => utensilBoxParts()[0], parts: () => utensilBoxParts().slice(1), assemblies: () => [utensilBoxAsm()], open: () => "#/buy/asm:BRC-BOITE" },      // five laser-cut panels, finger joints (demo/demo_wood_examples.js) : its shopping list first
  phoneStand: { part: phoneStand, open: (id) => `#/buy/part:${id}` },
  drawerOrganizer: { part: () => drawerParts()[0], parts: () => drawerParts().slice(1), assemblies: () => [drawerAsm()], uses: ["woodScrew"], open: () => "#/buy/asm:BRC-TIROIR" },      // a large kitchen drawer, removable dividers in grooves (demo/demo_wood_drawer.js)      // a block of 2 × 4, made fifty times : its cut list and its shopping list for fifty
};

/** The English of their drawings (core/drawing_words.js) : every text of the two parts. */
export const WORDS_MAKER = {
  ...wordsLuthier(), ...WORDS_WOOD, ...WORDS_DRAWER,
  "Support de manette et de casque": "Game controller and headset stand", "Brut d'impression": "As printed", "Berceau de la manette": "Controller cradle", "Bras du casque": "Headset arm",
  "Imprimer couché sur une face de 40 mm : aucun porte-à-faux, aucun support.": "Print lying on a 40 mm face: no overhang, no support.",
  "PETG, 4 parois, remplissage 30 %.": "PETG, 4 walls, 30 % infill.", "Coins intérieurs arrondis R3 : la pointe d'effort reste basse.": "Inside corners R3: the stress peak stays low.",
  "Crochet de vélo": "Bike hook", "Appui de la roue": "Wheel rest", "Imprimer couché sur une face de 25 mm : l'effort de la roue suit les couches.": "Print lying on a 25 mm face: the load of the wheel runs along the layers.",
  "PETG, 5 parois, remplissage 40 % ; deux vis à bois Ø5 × 50 dans un montant ou une cheville adaptée au mur.": "PETG, 5 walls, 40 % infill; two Ø5 × 50 wood screws into a stud, or an anchor suited to the wall.",
  "La fixation au mur n'est pas vérifiée par l'outil.": "The fixing to the wall is not checked by the tool.",
};

/** Puts an example in a project, marked (core/examples.js : « Retirer l'exemple » takes it out with its case and its run). Mutates.
    → the id of its part ; nothing is added twice. A kept run is numbered after those of the project. */
export function placeMakerExample(p, key) {
  const S = MAKER_SEEDS[key]; if (!S) return null;
  const part = asExample(S.part(), key); p.parts = p.parts || [];
  if (p.parts.some((x) => x.id === part.id)) return part.id;
  p.parts.push(part);
  const more = S.parts ? S.parts().map((x) => asExample(x, key)).filter((x) => !p.parts.some((y) => y.id === x.id)) : [];      // an example of several parts (the utensil box), and its assembly
  p.parts.push(...more);
  if (S.assemblies) { p.assemblies = p.assemblies || []; for (const a of S.assemblies()) if (!p.assemblies.some((x) => x.id === a.id)) p.assemblies.push(asExample(a, key)); }
  const mine = Object.fromEntries([part, ...more].flatMap((x) => partTexts(x, p)).filter((t) => WORDS_MAKER[t]).map((t) => [t, WORDS_MAKER[t]]));
  p.drawing = p.drawing || {}; p.drawing.words = { ...mine, ...(p.drawing.words || {}) };      // the English of its drawing ; what the project wrote stays
  if (S.cases) { p.cases = p.cases || []; for (const c of S.cases()) if (!p.cases.some((x) => x.id === c.id)) p.cases.push(c); }
  if (S.simulations) { p.simulations = p.simulations || []; for (const r of S.simulations()) p.simulations.push({ ...r, id: `S${p.simulations.length + 1}` }); }
  return part.id;
}
