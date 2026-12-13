/* DynamiteOrbit.ai — demonstration of a process : INJECTION MOULDING (JP, 5 décembre 2026 : « refaire l'exemple demo des pièces moulées injectées
   plastiques… dimensionner comme tu veux le tout selon l'application visée. L'important est que le feature respecte le DFM » ; « un projet pour
   chaque type, la pièce seulement et les analyses clés FEA / analytique pour commencer sa validation »).
   The part : the inner load-bearing chassis of a handheld data logger — a fictive product of the platform. An open frame moulded in PC-ABS
   that carries two 18650 cells in a cradle and the electronics board, which it holds by two snap hooks. Each feature shows a rule of the
   process, by its principle — inspired by the inner chassis of portable products, no model, drawing or brand copied :
   - one wall everywhere (2 mm), real draft on the walls (1°), the partition a little thinner than the wall (1,6 mm), the ribs at 60 % ;
   - the cable exits are U notches OPEN TO THE PARTING LINE : formed by the core, no slide ;
   - the snap hooks point inward over the board, each with a SHUT-OFF WINDOW through the floor under its lip : the lip is formed by a pin of
     the cavity that passes through the floor — no lifter, no slide ; the hook is sized to the strain of the material (MLD-11) ;
   - the board bosses stand off the walls and carry heat-set inserts ; the cradle of the cells is a pair of saddle ribs.
   The numbers are examples of usual practice (registry : « dfx-mold », « im-guide-read ») ; the mould maker has the last word. Pure : data only. */

import { run, defaults } from "../analysis/physics/index.js";
import { blankCase } from "../analysis/fea/case_store.js";

const L = 150, W = 90, H = 26, wall = 2, rib = 1.2, part = 1.6;
const pad = (id, name, rect, h, start, draft, face = "+Z") => ({ op: "pad", id, name, face, rect, h, start, ...(draft ? { draft } : {}) });
/* the snap hooks : an arm t thick rising from the floor, its lip over the edge of the board, a window in the floor under the lip */
const HOOK = { t: 1.4, w: 10, y: 1.2, root: wall, lipAt: 16.2, lipT: 1.4 }, HOOK_X = 100;
HOOK.lb = HOOK.lipAt - HOOK.root;                                  // the free length of the arm, from the floor to the lip
const hooks = () => [[4.5, "+Y", "sud"], [W - 4.5 - HOOK.t, "-Y", "nord"]].flatMap(([y, dir, k]) => {
  const x0 = HOOK_X - HOOK.w / 2, inner = dir === "+Y" ? y + HOOK.t : y, lipY = dir === "+Y" ? inner : inner - HOOK.y;
  return [pad(`crochet_${k}`, "Crochet élastique — bras", [x0, y, HOOK.w, HOOK.t], HOOK.lipAt + HOOK.lipT - HOOK.root, HOOK.root),
    pad(`levre_${k}`, "Crochet élastique — lèvre", [x0, HOOK.lipAt, HOOK.w, HOOK.lipT], HOOK.y, inner, 0, dir),
    { op: "pocket", id: `fenetre_${k}`, name: "Fenêtre de démoulage sous la lèvre (shut-off)", face: "+Z", rect: [x0, lipY, HOOK.w, HOOK.y], depth: "through" }];
});

export function imChassis() {
  return { dw: "part/1", id: "EDU-IM-CHASSIS", name: "Châssis porteur injecté", family: "enclosure", process: "injection_molding", material: "PC-ABS", revision: "A",
    function: "Porter les deux cellules 18650 et la carte électronique d'un enregistreur de données portatif (produit fictif), et tenir la carte par deux crochets élastiques, sans vis.",
    finish: "Poli SPI B-2 (mat), pièce intérieure : aucune face d'aspect", elec: { kind: "insulator" },
    mold: { pull: "+Z", parting: "bord supérieur", wall, draft: 1, modelled: true, gating: { kind: "edge", side: "-X" }, cosmetic: [], lifters: 0,
      clips: { t: HOOK.t, y: HOOK.y, lb: HOOK.lb } },
    params: {},
    interfaces: [
      { id: "IF1", type: "bolt_pattern", name: "Fixation de la carte", key: "logger_board", partner: "Carte électronique", side: "B", face: "+Z", at: [100, W / 2], level: wall + 12,
        params: { screw: "M2.5", pattern: { type: "rect", nx: 2, ny: 2, dx: 84, dy: 66 } }, opts: { thread: "insert", standoff: { h: 12, d: 8 } } },
      { id: "IF2", type: "bolt_pattern", name: "Fixation du châssis dans le boîtier", key: "logger_housing", partner: "Boîtier du produit", side: "B", face: "+Z", at: [26, W / 2], level: wall + 6,
        params: { screw: "M2.5", pattern: { type: "rect", nx: 2, ny: 2, dx: 36, dy: 76 } }, opts: { thread: "insert", standoff: { h: 6, d: 8 } } },
    ],
    features: [
      { op: "tub", id: "cadre", name: "Cadre à paroi unique", size: [L, W, H], wall, rc: 6, rf: 3, draft: 1 },
      pad("cloison", "Cloison piles / carte", [50, 1, part, W - 2], 20, wall, 0.5),
      ...[20, 70].map((y, k) => pad(`berceau_${k + 1}`, "Berceau des cellules (nervure)", [1, y - rib / 2, 50, rib], 8, wall, 0.5)),
      { op: "extrude", id: "selles", name: "Selles des cellules", plane: "XZ", profile: { circle: [17, 12.2, 19] }, at: 15, length: 60, mode: "cut" },
      { op: "extrude", id: "selles_2", name: "Selles des cellules", plane: "XZ", profile: { circle: [37, 12.2, 19] }, at: 15, length: 60, mode: "cut" },
      ...[30, 60].map((y, k) => pad(`nervure_${k + 1}`, "Nervure du fond", [60, y - rib / 2, 80, rib], 4, wall, 0.5)),
      ...[70, 110].map((x, k) => ({ op: "pocket", id: `ajour_${k + 1}`, name: "Ajour du fond", face: "+Z", rect: [x, 36, 20, 18], r: 3, depth: "through" })),
      { op: "pocket", id: "encoche_cable", name: "Encoche de câble (ouverte au plan de joint)", face: "+Z", rect: [-1, 37, 4, 16], r: 2, depth: 10 },
      { op: "pocket", id: "encoche_usb", name: "Encoche du connecteur (ouverte au plan de joint)", face: "+Z", rect: [L - 3, 38, 4, 14], r: 2, depth: 9 },
      { op: "pocket", id: "passage_cloison", name: "Passage des fils dans la cloison", face: "+Z", rect: [49, 40, 4, 10], r: 2, depth: 10 },
      ...hooks(),
    ],
    notes: NOTES_IM };
}

/* the notes of the drawing : each one says the rule it follows — the id of the DFx check of the tool (dfx_rules_plastic.js) */
const NOTES_IM = [
  "IM-01 (MLD-01), IM-02 (MLD-08) : paroi 2 mm partout ; cloison 1,6 mm (80 % de la paroi) ; nervures 1,2 mm (60 %), dépouille 0,5° par face.",
  "IM-04 (MLD-02) : dépouille 1° sur les parois, plan de joint au bord supérieur ; pull +Z, moule à deux plaques.",
  "IM-14 (MLD-07) : aucune ouverture sur une face latérale — les sorties de câble sont des encoches ouvertes au plan de joint : aucun tiroir (slide).",
  "IM-11 (MLD-11) : crochets élastiques, bras de 1,4 × 10 mm libre sur 14,2 mm, lèvre de 1,2 mm → 1,25 % de déformation (2 % admis pour le PC-ABS).",
  "IM-14 (MLD-07) : lèvre de chaque crochet formée par un noyau qui traverse une fenêtre du fond (pass-through core) : aucun lifter.",
  "IM-04 (MLD-02) : les faces de fermeture (shut-off) de ces fenêtres prennent 3° de dépouille au moule — non modélisés.",
  "IM-08 (MLD-03) : bossages Ø8 pour inserts M2,5 posés à chaud (trou Ø4), détachés des parois.",
  "IM-03 (MLD-04) : rayon intérieur du fond 1 mm (la moitié de la paroi).",
  "Point d'injection en bord (edge gate) au plan de joint, côté −X ; vestige coupé et ébavuré ≤ 1 mm.",
];

/* ---------- the analyses that start its validation ---------- */
const WHEN = "2026-12-06T12:00:00.000Z", DROP = 5880;                              // 1,2 m de chute arrêtés sur 2 mm : v² / 2s ≈ 5 880 m/s² (600 g)
const N = (kg, a = DROP) => Math.round(kg * a);
const kase = (id, name, o) => ({ id, name, ...blankCase(), fsTarget: 2, ...o });
const IM_CASES = [kase("EDU-IM-CHASSIS", "Chute de 1,2 m — la carte sur ses quatre bossages", { cells: 30000,
  fixed: ["iface:IF2"],                                                              // the four bosses screwed into the housing of the product
  loads: [{ region: "iface:IF1", mode: "force", F: N(0.06), dir: "-Z", p: 0.1 }],     // the board and its parts, 60 g (an example)
  others: [{ name: "Chute sur le bout — les cellules poussent la paroi −X", ...blankCase(), fsTarget: 2, cells: 30000, fixed: ["iface:IF2"],
    loads: [{ region: "face:-X", mode: "force", F: N(0.094), dir: "-X", p: 0.1 }] }], at: 0 })];
const calc = (k, name, model, partId, why, given) => { const r = run(model, { ...defaults(model), ...given });
  return { id: `phy-im-${k}`, name, model, part: partId, why, inputs: r.inputs, values: r.values, checks: r.checks, verdict: r.verdict, when: WHEN }; };
const hookF = Math.round(10 * 3 * 2500 * (HOOK.w * HOOK.t ** 3 / 12) * HOOK.y / HOOK.lb ** 3) / 10;      // the force that bends the arm by the depth of the lip (E of PC-ABS : 2,5 GPa)
const IM_PHYSICS = [
  calc(1, "Crochet élastique — la pose de la carte", "beam_cantilever_point", "EDU-IM-CHASSIS",
    `À la pose, le bord de la carte écarte le bras de la profondeur de la lèvre (${HOOK.y} mm). Le bras (${HOOK.w} × ${HOOK.t} mm, libre sur ${HOOK.lb} mm) est une poutre encastrée dans le fond : l'effort qui donne cette flèche, ${hookF} N, est calculé ici d'après E du PC-ABS. La règle de l'outil (IM-11 (MLD-11)) donne la déformation : 1,25 % pour 2 % admis. Le modèle linéaire suffit à cette déformation ; la relaxation du plastique dans le temps n'est pas comptée.`,
    { mat: "PC-ABS", L: HOOK.lb, section: "rect", b: HOOK.w, h: HOOK.t, F: hookF, dlim: 1.5, sf: 1.5 }),
];

/* the English of the drawing */
const WORDS_IM = {
  "Châssis porteur injecté": "Injection-moulded load-bearing chassis", "Poli SPI B-2 (mat), pièce intérieure : aucune face d'aspect": "SPI B-2 polish (matt), inner part: no cosmetic face",
  "Fixation de la carte": "Board mounting", "Fixation du châssis dans le boîtier": "Chassis mounting in the housing",
  "Injection plastique — châssis porteur": "Plastic injection moulding — load-bearing chassis",
};
const NOTES_IM_EN = ["IM-01 (MLD-01), IM-02 (MLD-08): wall 2 mm throughout; partition 1.6 mm (80 % of the wall); ribs 1.2 mm (60 %), 0.5° draft per side.", "IM-04 (MLD-02): 1° draft on the walls, parting line at the top rim; pull +Z, two-plate mould.", "IM-14 (MLD-07): no opening on a side face — the cable exits are notches open to the parting line: no slide.", "IM-11 (MLD-11): snap hooks, arm 1.4 × 10 mm free over 14.2 mm, 1.2 mm lip → 1.25 % strain (2 % allowed for PC-ABS).", "IM-14 (MLD-07): lip of each hook formed by a core passing through a window in the floor (pass-through core): no lifter.", "IM-04 (MLD-02): the shut-off faces of these windows take 3° of draft in the mould — not modelled.", "IM-08 (MLD-03): Ø8 bosses for M2.5 heat-set inserts (Ø4 hole), standing off the walls.", "IM-03 (MLD-04): inside floor radius 1 mm (half the wall).", "Edge gate at the parting line, −X side; vestige cut and deburred ≤ 1 mm."];
NOTES_IM.forEach((fr, i) => { WORDS_IM[fr] = NOTES_IM_EN[i]; });
/** The project : the part alone, its load cases, its calculation, the English of its drawing. */
export function imProject() {
  return { dw: "project/1", id: "EDU-IM", name: "Injection plastique — châssis porteur", description: "Exemple de la plateforme pour l'injection plastique : le châssis porteur intérieur d'un enregistreur de données portatif (produit fictif), en PC-ABS — paroi unique, dépouilles, nervures, bossages à inserts, encoches ouvertes au plan de joint, crochets élastiques démoulés par des fenêtres du fond. La pièce seule, sa gamme jouée, son dessin, et les analyses qui commencent sa validation : deux cas de chute dans la Simulation, le calcul du crochet.",
    parts: [imChassis()], assemblies: [], boards: [], drawing: { words: WORDS_IM }, cases: IM_CASES, physics: IM_PHYSICS, log: [] };
}
