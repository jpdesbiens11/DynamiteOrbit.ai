/* DynamiteOrbit.ai — demonstrations of three processes poured by GRAVITY or filled from BELOW (JP, 5 décembre 2026 : « les règles DFM du sand casting
   et du low pressure die casting en moule permanent métallique aussi… tous séparés » ; « un projet pour chaque type, la pièce seulement et les
   analyses clés FEA / analytique pour commencer sa validation »). One project each, a part of a fictive mechatronic product, aluminium A356-T6 :
   - SAND CASTING : the pillow block of the drive shaft of a sorting conveyor — thick, regular walls (12 mm), a split pattern at the shaft axis,
     the bore made by a sand core, a riser on the ring, the bore, the seat and the fixing holes machined after casting ;
   - LOW PRESSURE DIE CASTING : the housing of the wheel gearbox of a delivery robot — a turned cup filled from below through the stalk, whose
     vestige falls on the bore machined afterwards, walls of 6 mm, a 3° draft ;
   - PERMANENT MOULD (gravity die) : the bracket of a conveyor motor — base and web of 8 mm, two gussets, the motor bore on one core, risers on
     the web, the motor face and the seat skimmed.
   The numbers are examples of usual practice (registry : « dfx-mold », « riser-modulus ») ; the foundry has the last word. Pure : data only. */

import { run, defaults } from "../analysis/physics/index.js";
import { blankCase } from "../analysis/fea/case_store.js";

const WHEN = "2026-12-06T12:00:00.000Z";
const kase = (id, name, o) => ({ id, name, ...blankCase(), fsTarget: 2, cells: 30000, ...o });
const calc = (key, k, name, model, partId, why, given) => { const r = run(model, { ...defaults(model), ...given });
  return { id: `phy-${key}-${k}`, name, model, part: partId, why, inputs: r.inputs, values: r.values, checks: r.checks, verdict: r.verdict, when: WHEN }; };
const english = (fr, en) => Object.fromEntries(fr.map((t, i) => [t, en[i]]));

/* ---------- 3. sand casting : a pillow block ---------- */
const P = { L: 170, W: 60, base: 18, axis: 62, od: 96, bore: 72, ring: 50, web: 12 };
const NOTES_SAND = ["SC-01 (CST-01) : parois de 12 mm, régulières (A356 en sable : 4 à 12 mm) ; la bague posée sur la semelle, sans masse entre les deux.", "SC-03 (CST-03) : congés de 6 mm (0,5 × la paroi) où la bague rejoint la semelle.",
  "SC-05 (CST-02) : dépouille au modèle, 2° dehors et 3° sur le noyau ; modèle en deux moitiés, joint au niveau de l'axe.",
  "SC-06 (CST-08) : l'alésage, travers au démoulage, est fait par un noyau en sable (pas de tiroir en sable) ; il reste 2,5 mm à usiner par côté.",
  "SC-12 (CST-05) : alésage Ø72 H7 (roulement 6207), dessous de la semelle surfacé de 2 mm, trous de fixation percés Ø14 après coulée.",
  "SC-08, SC-02 (CST-07) : une masselotte (riser) sur la bague, la masse la plus épaisse ; la fonderie dira si les bouts de la semelle demandent un refroidisseur (chill).",
  "Descente, chenal et attaque au joint, côté −X ; masselotte sciée puis meulée à fleur."];
export function sandPillow() {
  const { L, W, base, axis, od, bore, ring } = P;
  return { dw: "part/1", id: "EDU-SAND-PILLOW", name: "Corps de palier coulé au sable", family: "prismatic", process: "sand_casting", material: "AL-A356-T6", revision: "A",
    function: "Palier de l'arbre d'entraînement d'un convoyeur de tri robotisé (produit fictif) : il porte un roulement 6207 et se boulonne sur le bâti.",
    finish: "Brut de fonderie, sablé ; alésage, semelle et trous usinés", elec: { kind: "chassis" },
    mold: { pull: "+Z", parting: "au niveau de l'axe", parting_level: axis, wall: 12, draft: 2, modelled: false, gating: { kind: "gravity", side: "-X" }, cosmetic: [], machined: 2.5,
      risers: [{ at: [L / 2, W / 2], d: 56 }] },
    params: {}, interfaces: [],
    features: [
      { op: "box", id: "semelle", name: "Semelle", at: [0, 0, 0], size: [L, W, base] },
      { op: "cylinder", id: "bague", name: "Bague du roulement", at: [L / 2, (W - ring) / 2, axis], d: od, h: ring, axis: "Y" },
      { op: "fillet", id: "conges", name: "Congés de la bague sur la semelle (R6)", r: 6, edges: [{ box: [64, 4, 17.8, 68, 56, 18.2], smooth: true }, { box: [102, 4, 17.8, 106, 56, 18.2], smooth: true }] },
      { op: "hole", id: "noyau", name: "Alésage venu du noyau en sable", face: "-Y", at: [L / 2, axis], d: bore - 5, depth: "through" },
      { op: "ream", id: "alesage", name: "Alésage du roulement 6207", face: "-Y", at: [L / 2, axis], d: bore, fit: "H7", depth: "through" },
      { op: "face", id: "dessous", name: "Surfaçage de la semelle", face: "-Z", to: 2 },
      { op: "drill", id: "fixations", name: "Trous de fixation", face: "+Z", at: [[20, W / 2], [L - 20, W / 2]], d: 14, depth: "through" },
      { op: "tap", id: "graisseur", name: "Taraudage du graisseur", face: "+Z", at: [L / 2, W / 2], thread: "M8", depth: 12 },
    ],
    notes: NOTES_SAND };
}
const SAND_EN = english(NOTES_SAND, ["SC-01 (CST-01): walls of 12 mm, regular (A356 in sand: 4 to 12 mm); the ring set on the base, with no mass between them.", "SC-03 (CST-03): 6 mm fillets (0.5 × the wall) where the ring meets the base.",
  "SC-05 (CST-02): draft on the pattern, 2° outside and 3° on the core; pattern in two halves, joint at the level of the axis.",
  "SC-06 (CST-08): the bore, across the pull, is made by a sand core (no slide in sand); 2.5 mm left to machine per side.",
  "SC-12 (CST-05): Ø72 H7 bore (6207 bearing), base underside skimmed 2 mm, Ø14 fixing holes drilled after casting.",
  "SC-08, SC-02 (CST-07): one riser on the ring, the thickest mass; the foundry will say whether the ends of the base need a chill.",
  "Sprue, runner and ingate at the joint, −X side; riser sawn then ground flush."]);
export function sandProject() {
  return { dw: "project/1", id: "EDU-SAND", name: "Sable — corps de palier", description: "Exemple de la plateforme pour le moulage au sable : le corps de palier de l'arbre d'entraînement d'un convoyeur de tri robotisé (produit fictif), en A356-T6 — parois épaisses et régulières, modèle en deux moitiés au niveau de l'axe, alésage par noyau en sable, masselotte sur la bague, reprises d'usinage. La pièce seule, sa gamme jouée, son dessin, un cas de la Simulation et le calcul de ses vis.",
    parts: [sandPillow()], assemblies: [], boards: [], log: [],
    drawing: { words: { "Corps de palier coulé au sable": "Sand-cast pillow block", "Brut de fonderie, sablé ; alésage, semelle et trous usinés": "As cast, sand blasted; bore, base and holes machined", "Sable — corps de palier": "Sand casting — pillow block", ...SAND_EN } },
    cases: [kase("EDU-SAND-PILLOW", "Charge radiale du roulement, la semelle sur le bâti", { fixed: ["face:-Z"], loads: [{ region: "face:+Z", mode: "force", F: 4000, dir: "-Z", p: 0.1 }] })],
    physics: [calc("sand", 1, "Palier — deux vis M12 sur le bâti", "bolted_joint", "EDU-SAND-PILLOW",
      "Deux vis M12 classe 8.8 avec écrous serrent la semelle (16 mm après surfaçage) sur le bâti d'acier (10 mm). La courroie tire l'arbre de côté : 1 500 N d'effort tranchant au niveau de la semelle, un exemple à confirmer par la tension de la courroie. Serrage à 40 N·m.",
      { mat: "AL-A356-T6", size: "M12", cls: "8.8", T: 40, nb: 2, Fa: 0, Fs: 1500, lk: 26, tp: 10, mode: "nut", mu: 0.15 })] };
}

/* ---------- 4. low pressure die casting : a gearbox housing ---------- */
const NOTES_LPDC = ["LPDC-04 (CST-01) : paroi de 6 mm, fond de 6 mm, moyeu de 10 mm (basse pression : 3 à 10 mm).", "LPDC-06 (CST-03) : congés de 3 à 4 mm (au moins 0,5 × la paroi) au fond, au moyeu et sous la bride.", "LPDC-01 : rempli par un seul gate en bas, la masse du moyeu au plus près du gate.",
  "LPDC-05 (CST-02) : dépouille de 3° dessinée dans le profil tourné, dehors et dedans (l'outil ne la lit pas encore : il la redemande au moule).",
  "LPDC-09 (CST-05) : alésage Ø30 H7 du roulement et face de la bride usinés après coulée ; trous de la bride percés.",
  "Remplissage par le bas : le gate (stalk) est au centre du fond, là où l'alésage est usiné ensuite : sa trace disparaît.",
  "Bride de 8 mm ; deux risers sur la bride, sciés puis meulés à fleur, sur la face usinée."];
export function lpdcGearbox() {
  return { dw: "part/1", id: "EDU-LPDC-GEARBOX", name: "Carter de réducteur basse pression", family: "turned", process: "lp_die_casting", material: "AL-A356-T6", revision: "A",
    function: "Carter du réducteur de roue d'un robot de livraison (produit fictif) : il porte le roulement de sortie et se boulonne par sa bride sur le châssis.",
    finish: "Brut de fonderie, traité T6 ; alésage et bride usinés", elec: { kind: "chassis" },
    mold: { pull: "+Z", parting: "face de la bride", wall: 6, draft: 3, modelled: false, gating: { kind: "stalk", side: "-Z" }, cosmetic: [], machined: 1 },
    params: {},
    interfaces: [
      { id: "IF1", type: "bolt_pattern", name: "Fixation sur le châssis", key: "gearbox_mount", partner: "Châssis du robot", side: "A", face: "+Z", at: [0, 0], level: 69,
        params: { screw: "M6", pattern: { type: "circle", n: 6, pcd: 152, start: 0 } }, opts: { fit: "medium", head: "none", depth: "through" } },
    ],
    features: [
      { op: "revolve", id: "corps", name: "Cloche, fond et bride (tournés)", plane: "XZ", axis: "Z", profile: { poly: [[14, 0], [66, 0, 4], [69.7, 62, 3], [86, 62], [86, 70], [63.7, 70], [60, 6, 3], [24, 6, 3], [23, 20], [14, 20]] } },
      { op: "ream", id: "alesage", name: "Alésage du roulement de sortie", face: "-Z", at: [0, 0], d: 30, fit: "H7", depth: 20 },
      { op: "face", id: "bride", name: "Surfaçage de la bride", face: "+Z", to: 69 },
    ],
    notes: NOTES_LPDC };
}
export function lpdcProject() {
  return { dw: "project/1", id: "EDU-LPDC", name: "Basse pression — carter de réducteur", description: "Exemple de la plateforme pour la fonderie basse pression : le carter du réducteur de roue d'un robot de livraison (produit fictif), en A356-T6 — une cloche tournée remplie par le bas, parois de 6 mm, dépouille de 3°, le gate sous l'alésage usiné ensuite. La pièce seule, sa gamme jouée, son dessin, un cas de la Simulation et le calcul de sa bride.",
    parts: [lpdcGearbox()], assemblies: [], boards: [], log: [],
    drawing: { words: { "Carter de réducteur basse pression": "Low-pressure die-cast gearbox housing", "Brut de fonderie, traité T6 ; alésage et bride usinés": "As cast, T6 heat treated; bore and flange machined", "Fixation sur le châssis": "Mounting on the chassis", "Basse pression — carter de réducteur": "Low-pressure die casting — gearbox housing",
      ...english(NOTES_LPDC, ["LPDC-04 (CST-01): wall 6 mm, floor 6 mm, hub 10 mm (low pressure: 3 to 10 mm).", "LPDC-06 (CST-03): 3 to 4 mm fillets (at least 0.5 × the wall) at the floor, the hub and under the flange.", "LPDC-01: filled through one gate at the bottom, the mass of the hub nearest the gate.", "LPDC-05 (CST-02): 3° draft drawn in the turned profile, outside and inside (the tool does not read it yet: it asks it of the mould again).", "LPDC-09 (CST-05): Ø30 H7 bearing bore and flange face machined after casting; flange holes drilled.",
        "Filled from below: the gate (stalk) is at the centre of the floor, where the bore is machined afterwards: its mark disappears.", "8 mm flange; two risers on the flange, sawn then ground flush, on the machined face."]) } },
    cases: [kase("EDU-LPDC-GEARBOX", "Charge radiale de la roue sur le roulement de sortie", { fixed: ["iface:IF1"], loads: [{ region: "face:-Z", mode: "force", F: 600, dir: "+X", p: 0.1 }] })],
    physics: [calc("lpdc", 1, "Carter — six vis M6 de la bride, au couple de la roue", "bolted_joint", "EDU-LPDC-GEARBOX",
      "Six vis M6 classe 8.8 avec écrous serrent la bride (8 mm) sur le châssis (6 mm). Le couple de sortie du réducteur, 40 N·m (un exemple), donne environ 530 N d'effort tranchant sur le cercle de Ø 152 : le frottement doit le reprendre. Serrage à 5 N·m : sous la tête, l'A356 tient ; à 6 N·m il marquerait — une rondelle permettrait de serrer plus.",
      { mat: "AL-A356-T6", size: "M6", cls: "8.8", T: 5, nb: 6, Fa: 0, Fs: 530, lk: 14, tp: 6, mode: "nut", mu: 0.15 })] };
}

/* ---------- 5. permanent mould (gravity die) : a motor bracket ---------- */
const B = { L: 120, W: 80, t: 8, H: 110 };
const NOTES_PM = ["PMC-01 (CST-01) : semelle et âme de 8 mm (coquille par gravité : 4 mm et plus) ; deux goussets de 6 mm.",
  "PMC-05 (CST-02) : dépouille au moule de 3° (110 mm de profondeur), plus sur l'alésage du noyau.", "PMC-03 (CST-03) : congé de 4 mm (0,5 × la paroi) entre la semelle et l'âme.",
  "PMC-07 (CST-08) : l'alésage du moteur, travers au démoulage, est fait par un seul noyau métallique (tiroir).",
  "PMC-12 (CST-05) : face du moteur et dessous de la semelle surfacés de 1,2 mm ; quatre taraudages M6 et quatre trous de fixation après coulée.",
  "Deux masselottes sur le dessus de l'âme, sciées puis meulées ; coulée au joint, côté +Y."];
export function pmBracket() {
  const { L, W, t, H } = B, gus = (y) => ({ op: "extrude", id: `gousset_${y ? 2 : 1}`, name: "Gousset", plane: "XZ", at: y, length: 6, profile: { poly: [[t - 1, t - 1], [70, t - 1], [t - 1, 75]] } });
  return { dw: "part/1", id: "EDU-PM-BRACKET", name: "Console de moteur en coquille", family: "prismatic", process: "permanent_mold", material: "AL-A356-T6", revision: "A",
    function: "Console qui porte le motoréducteur d'un convoyeur à bande (produit fictif) au-dessus de son bâti.",
    finish: "Brut de fonderie ; face du moteur et semelle surfacées", elec: { kind: "chassis" },
    mold: { pull: "+Z", parting: "dessous de la semelle", parting_level: 0, wall: t, draft: 2, modelled: false, gating: { kind: "gravity", side: "+Y" }, cosmetic: [], machined: 1.2,
      risers: [{ at: [t / 2, 20], d: 18 }, { at: [t / 2, W - 20], d: 18 }] },
    params: {},
    interfaces: [
      { id: "IF1", type: "bolt_pattern", name: "Fixation du motoréducteur", key: "conveyor_motor", partner: "Motoréducteur", side: "B", face: "-X", at: [W / 2, 70], level: 1.2,
        params: { screw: "M6", pattern: { type: "rect", nx: 2, ny: 2, dx: 50, dy: 50 } }, opts: { thread: "tapped", depth: "through" } },
      { id: "IF2", type: "bolt_pattern", name: "Fixation sur le bâti", key: "conveyor_frame", partner: "Bâti du convoyeur", side: "A", face: "-Z", at: [75, W / 2], level: 1.2,
        params: { screw: "M8", pattern: { type: "rect", nx: 2, ny: 2, dx: 60, dy: 56 } }, opts: { fit: "medium", head: "none", depth: "through" } },
    ],
    features: [
      { op: "box", id: "semelle", name: "Semelle", at: [0, 0, 0], size: [L, W, t] },
      { op: "box", id: "ame", name: "Âme", at: [0, 0, 0], size: [t, W, H] },
      { op: "fillet", id: "conge_angle", name: "Congé entre la semelle et l'âme (R4)", r: 4, edges: { box: [t - 0.1, 5, t - 0.1, t + 0.1, W - 5, t + 0.1] } },
      gus(0), gus(W - 6),
      { op: "hole", id: "alesage_moteur", name: "Passage de l'arbre du moteur (un noyau)", face: "-X", at: [W / 2, 70], d: 40, depth: "through" },
      { op: "face", id: "face_moteur", name: "Surfaçage de la face du moteur", face: "-X", to: 1.2 },
      { op: "face", id: "dessous", name: "Surfaçage de la semelle", face: "-Z", to: 1.2 },
    ],
    notes: NOTES_PM };
}
export function pmProject() {
  return { dw: "project/1", id: "EDU-PM", name: "Coquille par gravité — console de moteur", description: "Exemple de la plateforme pour la coulée en coquille par gravité (moule permanent) : la console qui porte le motoréducteur d'un convoyeur à bande (produit fictif), en A356-T6 — semelle et âme de 8 mm, deux goussets, l'alésage du moteur sur un noyau, deux masselottes sur l'âme, la face du moteur et la semelle surfacées. La pièce seule, sa gamme jouée, son dessin, un cas de la Simulation et le calcul de son âme.",
    parts: [pmBracket()], assemblies: [], boards: [], log: [],
    drawing: { words: { "Console de moteur en coquille": "Permanent-mould motor bracket", "Brut de fonderie ; face du moteur et semelle surfacées": "As cast; motor face and base skimmed", "Fixation du motoréducteur": "Gearmotor mounting", "Fixation sur le bâti": "Mounting on the frame", "Coquille par gravité — console de moteur": "Permanent-mould casting — motor bracket",
      ...english(NOTES_PM, ["PMC-01 (CST-01): base and web of 8 mm (gravity die: 4 mm and more); two 6 mm gussets.", "PMC-05 (CST-02): 3° draft in the mould (110 mm deep), more on the cored bore.", "PMC-03 (CST-03): 4 mm fillet (0.5 × the wall) between the base and the web.", "PMC-07 (CST-08): the motor bore, across the pull, is made by a single metal core (slide).",
        "PMC-12 (CST-05): motor face and base underside skimmed 1.2 mm; four M6 threads and four fixing holes after casting.", "Two risers on the top of the web, sawn then ground; poured at the joint, +Y side."]) } },
    cases: [kase("EDU-PM-BRACKET", "Le motoréducteur pèse, secoué à 5 g", { fixed: ["iface:IF2"], loads: [{ region: "iface:IF1", mode: "force", F: 200, dir: "-Z", p: 0.1 }] })],
    physics: [calc("pm", 1, "Console — l'âme en porte-à-faux sous le moteur", "beam_cantilever_point", "EDU-PM-BRACKET",
      "L'âme (80 × 6,8 mm après surfaçage) vue comme une poutre encastrée dans la semelle, le poids du motoréducteur (4 kg, un exemple) secoué à 5 g — 200 N, charge statique équivalente — appliqué à 70 mm, le centre du motif de vis. Les goussets, qui la raidissent, ne sont pas comptés : prudent.",
      { mat: "AL-A356-T6", L: 70, section: "rect", b: 80, h: 6.8, F: 200, dlim: 0.2, sf: 2 })] };
}
