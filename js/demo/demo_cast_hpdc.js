/* DynamiteOrbit.ai — demonstration of a process : HIGH PRESSURE DIE CASTING (JP, 5 décembre 2026 : « refaire l'exemple demo des pièces… high
   pressure die cast métalliques… dimensionner comme tu veux le tout selon l'application visée. L'important est que le feature respecte le DFM »).
   A board of aluminium die castings, each the part of a fictive mechatronic product, each made to show the rules of the process by their
   principles — inspired by the die castings of the trade, no model, drawing or brand copied :
   - the volute casing of a small circulator pump (the liquid loop of a drive) : a volute of rectangular section — the plan of the channel is a
     spiral, its section a rectangle : what a pump of that size often has — a thin flange stiffened by bosses, the inlet spigot along the pull,
     the discharge nozzle across it on ONE slide, the cover face skimmed and tapped after casting ;
   - the finned housing of a brushless motor : the fins run ALONG the pull (no slide), the bearing seat reamed after casting ;
   - the electronics housing of a drive : one wall, bosses tied to the walls, the board standoffs tapped after casting ;
   - a flanged hub and a capped sleeve, turned shapes whose every face draws along the pull.
   The numbers are examples of usual practice (registry : « dfx-mold ») ; the foundry has the last word. Pure : data only. */

import { run, defaults } from "../analysis/physics/index.js";
import { blankCase } from "../analysis/fea/case_store.js";

const TAU = 2 * Math.PI, r2 = (v) => Math.round(v * 100) / 100;
/* a spiral r(θ) = a + (b − a) θ / 2π, θ from 0 to 2π, n points — the plan of the volute */
const spiral = (a, b, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * TAU, r = a + (b - a) * (i / n); return [r2(r * Math.cos(t)), r2(r * Math.sin(t))]; });

/* the notes of the drawings : each one says the rule it follows — the id of the DFx check of the tool (dfx_rules_casting.js) */
const NOTES = {
  volute: ["HPDC-01 (CST-01) : paroi de 3,5 mm (A380 sous pression : 1,5 à 4,5 mm) ; bride mince de 4 mm raidie par six bossages.", "HPDC-03 (CST-03) : congés de 3,5 mm (1 × la paroi) au fond du canal et de la chambre.", "HPDC-04 (CST-02) : dépouille au moule, 1° dehors et 2° sur les noyaux ; pull +Z, plan de joint à la face du couvercle.", "HPDC-09 (CST-08) : un seul tiroir, pour l'orifice de refoulement (+Y) ; l'embout d'aspiration est dans le sens du démoulage.", "HPDC-07 (CST-06) : orifice de refoulement Ø11 formé par le tiroir, 24,5 mm de profondeur (au plus 3 × Ø).", "HPDC-10 (CST-05) : face du couvercle surfacée de 0,5 mm ; six taraudages M5 sur 10 mm (2 × d) après coulée.", "Volute à section rectangulaire : le plan du canal est une spirale (Ø 81 à 109 mm) ; une section ronde demanderait un balayage que le noyau de l'outil ne fait pas.", "Ingate au plan de joint côté −Y, overflows en face ; détourés à la presse."],
  motor: ["HPDC-01 (CST-01) : fût de 4 mm ; ailettes de 2,6 mm au pied, 2 mm au bout.", "HPDC-03 (CST-03) : congés de 4 mm (1 × la paroi) au fond du logement et au pied du moyeu.", "HPDC-09 (CST-08) : ailettes axiales, parallèles au démoulage : aucun tiroir.", "HPDC-04 (CST-02) : dépouille au moule, 1° sur les ailettes et le fût, 2° dans le logement du stator.", "HPDC-10 (CST-05) : portée du roulement 608 alésée Ø22 H7 après coulée ; trous de la bride Ø5,5 venus de fonderie.", "HPDC-07 (CST-06) : passage de l'arbre Ø12 venu de fonderie, à travers un fond de 4 mm.", "Ingate au plan de joint côté −X, overflows en face."],
  housing: ["HPDC-01 (CST-01), HPDC-04 (CST-02) : paroi unique de 2,5 mm, dépouille de 2° modélisée (une seule paroi : l'angle des noyaux partout).", "HPDC-03 (CST-03) : rayon intérieur du fond 2,5 mm (1 × la paroi), extérieur 5 mm.", "HPDC-06 (CST-04) : bossages du couvercle Ø10, liés aux parois dans les coins ; colonnettes de la carte Ø8 pour M3.", "HPDC-09 (CST-08) : l'encoche du connecteur est ouverte au plan de joint : aucun tiroir.", "HPDC-10 (CST-05) : plan de joint surfacé de 0,5 mm ; taraudages M3 après coulée.", "Nervures du fond de 2,5 mm, dépouillées à 2°, dans le sens du démoulage.", "Ingate au plan de joint côté −Y, overflows en face."],
  hub: ["HPDC-01 (CST-01), HPDC-02 (CST-07) : bride de 4 mm et fût de 4,5 mm, six nervures radiales de 3 mm au lieu d'une bride épaisse.", "HPDC-04 (CST-02) : dépouille au moule 1° sur le fût et les nervures.", "HPDC-03 (CST-03) : congé de 4 mm (1 × la paroi) au pied du fût.", "HPDC-10 (CST-05) : alésage Ø20,5 H7 et face d'appui de la jante usinés après coulée.", "HPDC-07 (CST-06) : six trous Ø5,5 de la jante venus de fonderie, 4 mm de profondeur.", "Ingate au plan de joint côté +X, overflows en face."],
  cap: ["HPDC-01 (CST-01) : paroi de 2 mm en Zamak 3.", "HPDC-04 (CST-02) : dépouille de 1° dessinée dans le profil tourné de la cloche, dedans et dehors.", "HPDC-03 (CST-03) : rayon intérieur du fond 2 mm (1 × la paroi), extérieur 4 mm.", "HPDC-10 (CST-05) : aucune reprise — la cote vient du moule ; poli vibré.", "Ingate au plan de joint côté +X, overflows en face."],
};

/* ---------- 1. the volute casing of a circulator pump ---------- */
const V = { wall: 3.5, H: 18.5, ri0: 40.5, ri1: 54.5, flange: { d: 140, t: 4 }, pcd: 124, duct: 50, noz: { d: 17, bore: 11, L: 20, z: 8.5 } };
export function hpdcVolute() {
  const { wall, H } = V, ro0 = V.ri0 + wall, ro1 = V.ri1 + wall, zf = H - V.flange.t, zc = V.noz.z;
  return { dw: "part/1", id: "EDU-HPDC-VOLUTE", name: "Corps de pompe à volute", family: "prismatic", process: "die_casting", material: "AL-A380", revision: "A",
    function: "Corps de la pompe de circulation du circuit de refroidissement liquide d'un variateur (produit fictif) : la roue tourne dans la chambre, la volute recueille le liquide et le conduit au refoulement.",
    finish: "Brut de fonderie ; face du couvercle surfacée", elec: { kind: "chassis" },
    mold: { pull: "+Z", parting: "face du couvercle", wall, draft: 1, modelled: false, gating: { kind: "ingate", side: "-Y" }, cosmetic: [], machined: 0.5 },
    params: {},
    interfaces: [
      { id: "IF1", type: "bolt_pattern", name: "Fixation du moteur et du couvercle", key: "pump_cover", partner: "Moteur de la pompe", side: "B", face: "+Z", at: [0, 0], level: H - 0.5,
        params: { screw: "M5", pattern: { type: "circle", n: 6, pcd: V.pcd, start: 30 } }, opts: { thread: "tapped", depth: 10 } },
    ],
    features: [
      { op: "extrude", id: "volute", name: "Volute (plan en spirale, section rectangulaire)", plane: "XY", profile: { poly: spiral(ro0, ro1) }, at: 0, length: H },
      { op: "box", id: "canal", name: "Canal de refoulement", at: [V.ri0, 0, 0], size: [ro1 - V.ri0, V.duct, H] },
      { op: "cylinder", id: "bride", name: "Bride mince du couvercle", at: [0, 0, zf], d: V.flange.d, h: V.flange.t },
      ...Array.from({ length: 6 }, (_, k) => { const a = (30 + 60 * k) * Math.PI / 180; return { op: "cylinder", id: `bossage_${k + 1}`, name: "Bossage de vis sous la bride", at: [r2(V.pcd / 2 * Math.cos(a)), r2(V.pcd / 2 * Math.sin(a)), zf - 6], d: 13, h: 6.5 }; }),
      { op: "cylinder", id: "embout", name: "Embout d'aspiration (dans le sens du démoulage)", at: [0, 0, -14], d: 22, h: 14 },
      { op: "cylinder", id: "tubulure", name: "Tubulure de refoulement", at: [(V.ri0 + wall + V.ri1) / 2, V.duct - 2, zc], d: V.noz.d, h: V.noz.L + 2, axis: "Y" },
      { op: "pocket", id: "chambre", name: "Chambre de la roue et canal de la volute", face: "+Z", profile: { poly: spiral(V.ri0, V.ri1) }, depth: H - wall },
      { op: "pocket", id: "refoulement", name: "Canal de refoulement", face: "+Z", rect: [ro0, 0, V.ri1 - ro0, V.duct - wall], depth: H - wall },
      { op: "fillet", id: "conges_canal", name: "Congés du fond du canal (R3)", r: 3, edges: { box: [-60, -60, 3.4, 60, 60, 3.6] } },
      { op: "hole", id: "oeil", name: "Œil d'aspiration", face: "-Z", at: [0, 0], d: 15, depth: "through" },
      { op: "hole", id: "alesage_refoulement", name: "Orifice de refoulement (un tiroir)", face: "+Y", at: [(V.ri0 + wall + V.ri1) / 2, zc], d: V.noz.bore, depth: V.noz.L + wall + 1 },
      { op: "face", id: "surfacage", name: "Surfaçage de la face du couvercle", face: "+Z", to: H - 0.5 },
    ],
    plan: { paths: JSON.parse(JSON.stringify(VOLUTE_PATHS)) },
    notes: NOTES.volute };
}

/* The tool paths of the rework of the volute casing, as an AI wrote them for the shop (core/fab_path.js reads and checks them) : an intention,
   not a machine program. The frame is the part's, in mm ; the cover face is cast at Z 18,5 and skimmed to Z 18. */
const BY = "Claude (IA) — exemple de démonstration", g = (...l) => l.join("\n");
export const VOLUTE_PATHS = {
  "setup:+Z": [
    { tool: "facemill", d: 50, by: BY, note: "Surfaçage de la face du couvercle en une passe de 0,5 mm, quatre allers à 35 mm d'écart (recouvrement de 15 mm) : il emporte aussi la ligne du plan de joint et sa bavure. La pièce posée sur l'embout et tenue par la bride, loin des traces d'éjection.",
      gcode: g("(EDU-HPDC-VOLUTE, phase setup:+Z — repère de la pièce, mm)", "G21 G90", "G0 X-100 Y-52.5 Z30", "G0 Z18", "G1 X100", "G0 Z30", "G0 X-100 Y-17.5", "G0 Z18", "G1 X100", "G0 Z30", "G0 X-100 Y17.5", "G0 Z18", "G1 X100", "G0 Z30", "G0 X-100 Y52.5", "G0 Z18", "G1 X100", "G0 Z30") },
    { tool: "drill", d: 4.2, by: BY, note: "Avant-trous des six M5 dans les bossages, 11 mm sous la face surfacée : la pointe reste dans le bossage.",
      gcode: g("G21 G90", "G0 X53.69 Y31.0 Z30", "G83 X53.69 Y31.0 Z7 R20 Q3", "X0.0 Y62.0", "X-53.69 Y31.0", "X-53.69 Y-31.0", "X-0.0 Y-62.0", "X53.69 Y-31.0", "G80", "G0 Z30") },
    { tool: "tap", d: 5, by: BY, note: "Taraudage M5 sur 10 mm utiles (2 × d dans l'aluminium coulé) : la porosité sous les bossages est la question à poser au fondeur.",
      gcode: g("G21 G90", "G0 X53.69 Y31.0 Z30", "G84 X53.69 Y31.0 Z8 R20", "X0.0 Y62.0", "X-53.69 Y31.0", "X-53.69 Y-31.0", "X-0.0 Y-62.0", "X53.69 Y-31.0", "G80", "G0 Z30") }],
};

/* ---------- 2. the finned housing of a brushless motor ---------- */
/* the section of a finned ring : a circle of radius R carrying n fins h high, tr thick at the root, tt at the tip */
function finRing(R, n, h, tr, tt) {
  const pts = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, ar = tr / 2 / R, at = tt / 2 / (R + h), next = ((k + 1) / n) * TAU;
    pts.push([R * Math.cos(a - ar), R * Math.sin(a - ar)], [(R + h) * Math.cos(a - at), (R + h) * Math.sin(a - at)], [(R + h) * Math.cos(a + at), (R + h) * Math.sin(a + at)], [R * Math.cos(a + ar), R * Math.sin(a + ar)]);
    for (let j = 1; j < 4; j++) { const b = a + ar + (next - ar - a - ar) * (j / 4); pts.push([R * Math.cos(b), R * Math.sin(b)]); }
  }
  return pts.map(([x, y]) => [r2(x), r2(y)]);
}
const M = { R: 35, wall: 4, L: 80, fins: { n: 24, h: 8, tr: 2.6, tt: 2 }, flange: { d: 100, t: 5 }, pcd: 86 };
export function hpdcMotor() {
  const { R, wall, L } = M, zf = L - M.flange.t;
  return { dw: "part/1", id: "EDU-HPDC-MOTOR", name: "Carter de moteur à ailettes", family: "turned", process: "die_casting", material: "AL-A380", revision: "A",
    function: "Carter du moteur sans balais d'une articulation de bras robotisé (produit fictif) : il tient le stator, porte le roulement arrière et évacue les pertes par ses ailettes vers l'air.",
    finish: "Brut de fonderie ; portée de roulement alésée", elec: { kind: "chassis" },
    mold: { pull: "+Z", parting: "face de la bride", wall, draft: 1, modelled: false, gating: { kind: "ingate", side: "-X" }, cosmetic: [], machined: 0.5 },
    params: {},
    interfaces: [
      { id: "IF1", type: "bolt_pattern", name: "Fixation sur le bras", key: "motor_mount", partner: "Bras du robot", side: "A", face: "+Z", at: [0, 0], level: L,
        params: { screw: "M5", pattern: { type: "circle", n: 4, pcd: M.pcd, start: 45 } }, opts: { fit: "medium", head: "none", depth: "through" } },
    ],
    features: [
      { op: "extrude", id: "ailettes", name: "Fût à ailettes axiales (dans le sens du démoulage)", plane: "XY", profile: { poly: finRing(R, M.fins.n, M.fins.h, M.fins.tr, M.fins.tt) }, at: 0, length: zf },
      { op: "cylinder", id: "fut", name: "Fût", at: [0, 0, 0], d: 2 * R, h: L },
      { op: "cylinder", id: "bride", name: "Bride de fixation", at: [0, 0, zf], d: M.flange.d, h: M.flange.t },
      { op: "cylinder", id: "alesage_stator", name: "Logement du stator", at: [0, 0, wall], d: 2 * (R - wall), h: L, mode: "cut" },
      { op: "cylinder", id: "moyeu", name: "Moyeu du roulement arrière", at: [0, 0, wall - 0.5], d: 34, h: 12.5 },
      { op: "fillet", id: "conges_fond", name: "Congés du fond (R4, 1 × la paroi)", r: 4, edges: { box: [-32, -32, 3.9, 32, 32, 4.1] } },
      { op: "hole", id: "passage_arbre", name: "Passage de l'arbre", face: "-Z", at: [0, 0], d: 12, depth: "through" },
      { op: "ream", id: "portee_roulement", name: "Portée du roulement arrière (608)", face: "+Z", at: [0, 0], d: 22, fit: "H7", depth: 7, start: wall + 12 },
    ],
    notes: NOTES.motor };
}

/* ---------- 3. the electronics housing of a drive ---------- */
const E = { L: 140, W: 90, H: 32, wall: 2.5 };
export function hpdcHousing() {
  const { L, W, H, wall } = E, c = 7.5, pts = [[c, c], [L - c, c], [c, W - c], [L - c, W - c]];
  return { dw: "part/1", id: "EDU-HPDC-HOUSING", name: "Boîtier d'électronique à bossages", family: "enclosure", process: "die_casting", material: "AL-A380", revision: "A",
    function: "Boîtier de la carte de commande d'un variateur de moteur (produit fictif) : il porte la carte sur ses colonnettes, la protège, et rend sa chaleur par les nervures du fond.",
    finish: "Brut de fonderie ; plan de joint du couvercle surfacé", elec: { kind: "chassis" },
    mold: { pull: "+Z", parting: "bord supérieur", wall, draft: 2, modelled: true, gating: { kind: "ingate", side: "-Y" }, cosmetic: [], machined: 0.5 },
    params: {},
    interfaces: [
      { id: "IF1", type: "bolt_pattern", name: "Fixation de la carte", key: "drive_board", partner: "Carte de commande", side: "B", face: "+Z", at: [L / 2 + 6, W / 2], level: wall + 10,
        params: { screw: "M3", pattern: { type: "rect", nx: 2, ny: 2, dx: 90, dy: 60 } }, opts: { thread: "tapped", depth: 6, standoff: { h: 10, d: 8 } } },
      { id: "IF2", type: "bolt_pattern", name: "Fixation du couvercle", key: "drive_cover", partner: "Couvercle", side: "B", face: "+Z", at: [L / 2, W / 2], level: H,
        params: { screw: "M3", pattern: { type: "rect", nx: 2, ny: 2, dx: L - 2 * c, dy: W - 2 * c } }, opts: { thread: "tapped", depth: 8 } },
    ],
    features: [
      { op: "tub", id: "coque", name: "Coque à paroi unique", size: [L, W, H], wall, rc: 8, rf: 5, draft: 2 },
      { op: "boss", id: "bossages_couvercle", name: "Bossages du couvercle, liés aux parois", face: "+Z", at: pts, d: 10, h: H - wall, start: wall, draft: 2 },
      ...[22, 45, 68].map((y, k) => ({ op: "pad", id: `nervure_${k + 1}`, name: "Nervure de refroidissement du fond", face: "-Z", rect: [10, y - 1.25, L - 20, 2.5], h: 6, start: 0, draft: 2 })),
      { op: "pocket", id: "encoche_connecteur", name: "Encoche du connecteur (ouverte au plan de joint)", face: "+Z", rect: [-1, 25, 6, 40], r: 2, depth: 14 },
      { op: "face", id: "surfacage", name: "Surfaçage du plan de joint", face: "+Z", to: H - 0.5 },
    ],
    notes: NOTES.housing };
}

/* ---------- 4. a flanged hub, 5. a capped sleeve : turned shapes ---------- */
export function hpdcHub() {
  return { dw: "part/1", id: "EDU-HPDC-HUB", name: "Moyeu à bride", family: "turned", process: "die_casting", material: "AL-A380", revision: "A",
    function: "Moyeu de la roue motrice d'un petit robot de livraison (produit fictif) : la bride porte la jante, l'alésage reçoit l'arbre du réducteur.",
    finish: "Brut de fonderie ; alésage et face d'appui usinés", elec: { kind: "chassis" },
    mold: { pull: "+Z", parting: "face de la bride", wall: 4, draft: 1, modelled: false, gating: { kind: "ingate", side: "+X" }, cosmetic: [], machined: 0.5 },
    params: {},
    interfaces: [
      { id: "IF1", type: "bolt_pattern", name: "Fixation de la jante", key: "wheel_rim", partner: "Jante", side: "A", face: "-Z", at: [0, 0], level: 0,
        params: { screw: "M5", pattern: { type: "circle", n: 6, pcd: 64, start: 0 } }, opts: { fit: "medium", head: "none", depth: "through" } },
    ],
    features: [
      { op: "revolve", id: "corps", name: "Bride et fût (tourné)", plane: "XZ", axis: "Z", profile: { poly: [[10, 0], [41, 0], [41, 4], [15, 4, 4], [14.5, 26], [10, 26]] } },
      ...Array.from({ length: 6 }, (_, k) => { const a = (30 + 60 * k) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), q = (r, s) => [r2(r * ca - s * sa), r2(r * sa + s * ca)];
        return { op: "extrude", id: `nervure_${k + 1}`, name: "Nervure radiale", plane: "XY", at: 4, length: 10, profile: { poly: [q(14, -1.5), q(34, -1.5), q(34, 1.5), q(14, 1.5)] } }; }),
      { op: "ream", id: "alesage", name: "Alésage de l'arbre", face: "+Z", at: [0, 0], d: 20.5, fit: "H7", depth: "through" },
      { op: "face", id: "appui", name: "Face d'appui de la jante", face: "-Z", to: 0.5 },
    ],
    notes: NOTES.hub };
}
export function hpdcCap() {
  return { dw: "part/1", id: "EDU-HPDC-CAP", name: "Capuchon à collerette", family: "turned", process: "die_casting", material: "ZAMAK-3", revision: "A",
    function: "Capuchon du bout d'axe d'une articulation (produit fictif) : il ferme le logement du roulement et porte la collerette de son joint.",
    finish: "Brut de fonderie, poli vibré", elec: { kind: "chassis" },
    mold: { pull: "+Z", parting: "face de la collerette", wall: 2, draft: 1, modelled: false, gating: { kind: "ingate", side: "+X" }, cosmetic: [], machined: 0 },
    params: {}, interfaces: [],
    features: [
      { op: "revolve", id: "corps", name: "Cloche et collerette (tournées, dépouillées)", plane: "XZ", axis: "Z",
        profile: { poly: [[0, 0], [14.7, 0, 4], [15, 18], [20, 18], [20, 20], [13, 20], [12.7, 2, 2], [0, 2]] } },
    ],
    notes: NOTES.cap };
}

/* ---------- the analyses that start their validation ---------- */
const WHEN = "2026-12-06T12:00:00.000Z";
const kase = (id, name, o) => ({ id, name, ...blankCase(), fsTarget: 2, ...o });
const thermal = (o) => ({ kind: "thermal", cells: 30000, ...o });
const HPDC_CASES = [
  kase("EDU-HPDC-VOLUTE", "Le flexible d'aspiration tire sur l'embout", { cells: 30000, fixed: ["iface:IF1"],               // the six screws into the motor
    loads: [{ region: "face:-Z", mode: "force", F: 150, dir: "+X", p: 0.1 }],                                                 // 150 N across the spigot : an example of a hose pulled aside
    others: [{ name: "Le tuyau de refoulement pèse sur la tubulure", ...blankCase(), fsTarget: 2, cells: 30000, fixed: ["iface:IF1"], loads: [{ region: "face:+Y", mode: "force", F: 150, dir: "-Z", p: 0.1 }] }], at: 0 }),
  kase("EDU-HPDC-MOTOR", "Pertes de 15 W, air calme à 40 °C", thermal({ fsTarget: 1.5, power: [{ region: "face:-Z", P: 15 }], fixedT: [], conv: { on: true, h: 6, Tamb: 40 } })),
  kase("EDU-HPDC-HOUSING", "La carte chauffe ses colonnettes, le fond sur une plaque froide", thermal({ fsTarget: 1.5, power: [{ region: "iface:IF1", P: 8 }], fixedT: [{ region: "face:-Z", T: 45 }], conv: { on: true, h: 5, Tamb: 45 } })),
  kase("EDU-HPDC-HUB", "Charge radiale de la roue au bout du fût", { cells: 30000, fixed: ["iface:IF1"], loads: [{ region: "face:+Z", mode: "force", F: 400, dir: "+X", p: 0.1 }] }),
];
const calc = (k, name, model, partId, why, given) => { const r = run(model, { ...defaults(model), ...given });
  return { id: `phy-hpdc-${k}`, name, model, part: partId, why, inputs: r.inputs, values: r.values, checks: r.checks, verdict: r.verdict, when: WHEN }; };
const HPDC_PHYSICS = [
  calc(1, "Corps de pompe — fond du canal sous la pression", "plate_pressure", "EDU-HPDC-VOLUTE",
    "Le fond du canal de la volute (3,5 mm) vu comme une bande de 14 mm de large encastrée sur ses deux bords, sous 3 bar — un exemple de pression de refoulement avec sa marge, à confirmer par la courbe de la pompe. La bande longue est prudente : la courbure de la spirale la raidit.",
    { mat: "AL-A380", a: 200, b: 14, t: 3.5, edges: "fixed", p: 0.3, dlim: 0.1, sf: 2 }),
  calc(2, "Corps de pompe — six vis M5 du couvercle", "bolted_joint", "EDU-HPDC-VOLUTE",
    "Six vis M5 classe 8.8 dans les taraudages de la bride (10 mm de filet en prise, 2 × d dans l'aluminium coulé). Les 3 bar sur la surface du couvercle (Ø 116 mm) tirent environ 3 200 N au total. Serrage modéré à 3 N·m : sous la tête, l'A380 brut tient ; une vis à embase permettrait de serrer plus.",
    { mat: "AL-A380", size: "M5", cls: "8.8", T: 3, nb: 6, Fa: 3200, Fs: 0, lk: 12, tp: 4, mode: "tapped", Le: 10 }),
  calc(3, "Carter de moteur — les ailettes à l'air calme", "heatsink_natural", "EDU-HPDC-MOTOR",
    "Le fût à ailettes déroulé en une plaque de 220 mm (le tour du fût) portant 24 ailettes de 8 mm sur 75 mm, dans l'air calme à 40 °C. 15 W de pertes : un exemple pour un moteur de cette taille. Émissivité 0,2 pour l'aluminium brut de fonderie, un exemple prudent. Le modèle de la plaque est approché pour un fût : la Simulation (cas gardé) le recoupe.",
    { mat: "AL-A380", P: 15, Ta: 40, eps: 0.2, Tmax: 90, W: 220, Lf: 75, H: 8, tf: 2.3, N: 24 }),
  calc(4, "Moyeu — six vis M5 de la jante, au couple de la roue", "bolted_joint", "EDU-HPDC-HUB",
    "Six vis M5 classe 8.8 avec écrous serrent la jante sur la bride (4 + 4 mm). Le couple de la roue, 20 N·m (un exemple), donne 625 N d'effort tranchant sur le cercle de Ø 64 : le frottement des pièces serrées doit le reprendre. Serrage à 3 N·m.",
    { mat: "AL-A380", size: "M5", cls: "8.8", T: 3, nb: 6, Fa: 0, Fs: 625, lk: 8, tp: 4, mode: "nut", mu: 0.15 }),
];

/* the English of the drawings */
const EN = {
  "Corps de pompe à volute": "Volute pump casing", "Carter de moteur à ailettes": "Finned motor housing", "Boîtier d'électronique à bossages": "Bossed electronics housing", "Moyeu à bride": "Flanged hub", "Capuchon à collerette": "Collared cap",
  "Brut de fonderie ; face du couvercle surfacée": "As cast; cover face skimmed", "Brut de fonderie ; portée de roulement alésée": "As cast; bearing seat reamed", "Brut de fonderie ; plan de joint du couvercle surfacé": "As cast; cover joint face skimmed",
  "Brut de fonderie ; alésage et face d'appui usinés": "As cast; bore and seating face machined", "Brut de fonderie, poli vibré": "As cast, vibratory finished",
  "Fixation du moteur et du couvercle": "Motor and cover mounting", "Fixation sur le bras": "Mounting on the arm", "Fixation de la carte": "Board mounting", "Fixation du couvercle": "Cover mounting", "Fixation de la jante": "Rim mounting",
  "Haute pression — la planche": "High-pressure die casting — the board",
};
const NOTES_EN = {
  volute: ["HPDC-01 (CST-01): wall 3.5 mm (A380 die cast: 1.5 to 4.5 mm); thin 4 mm flange stiffened by six bosses.", "HPDC-03 (CST-03): 3.5 mm fillets (1 × the wall) at the floor of the channel and of the chamber.", "HPDC-04 (CST-02): draft in the die, 1° outside and 2° on the cores; pull +Z, parting line at the cover face.", "HPDC-09 (CST-08): one slide only, for the discharge port (+Y); the suction spigot runs along the pull.", "HPDC-07 (CST-06): Ø11 discharge port formed by the slide, 24.5 mm deep (at most 3 × Ø).", "HPDC-10 (CST-05): cover face skimmed 0.5 mm; six M5 threads over 10 mm (2 × d) after casting.", "Volute of rectangular section: the plan of the channel is a spiral (Ø 81 to 109 mm); a round section would need a sweep the kernel of the tool does not make.", "Ingate at the parting line on the −Y side, overflows opposite; trimmed in the press."],
  motor: ["HPDC-01 (CST-01): barrel 4 mm; fins 2.6 mm at the root, 2 mm at the tip.", "HPDC-03 (CST-03): 4 mm fillets (1 × the wall) at the floor of the bore and the foot of the hub.", "HPDC-09 (CST-08): axial fins, parallel to the pull: no slide.", "HPDC-04 (CST-02): draft in the die, 1° on the fins and the barrel, 2° in the stator bore.", "HPDC-10 (CST-05): 608 bearing seat reamed Ø22 H7 after casting; Ø5.5 flange holes cored by the die.", "HPDC-07 (CST-06): Ø12 shaft hole cored by the die, through a 4 mm floor.", "Ingate at the parting line on the −X side, overflows opposite."],
  housing: ["HPDC-01 (CST-01), HPDC-04 (CST-02): single wall 2.5 mm, 2° draft modelled (one wall: the angle of the cores everywhere).", "HPDC-03 (CST-03): inside floor radius 2.5 mm (1 × the wall), outside 5 mm.", "HPDC-06 (CST-04): Ø10 cover bosses tied to the walls in the corners; Ø8 board standoffs for M3.", "HPDC-09 (CST-08): the connector notch is open to the parting line: no slide.", "HPDC-10 (CST-05): joint face skimmed 0.5 mm; M3 threads after casting.", "Floor ribs 2.5 mm, drafted 2°, along the pull.", "Ingate at the parting line on the −Y side, overflows opposite."],
  hub: ["HPDC-01 (CST-01), HPDC-02 (CST-07): 4 mm flange and 4.5 mm barrel, six 3 mm radial ribs instead of a thick flange.", "HPDC-04 (CST-02): 1° draft in the die on the barrel and the ribs.", "HPDC-03 (CST-03): 4 mm fillet (1 × the wall) at the foot of the barrel.", "HPDC-10 (CST-05): Ø20.5 H7 bore and rim seating face machined after casting.", "HPDC-07 (CST-06): six Ø5.5 rim holes cored by the die, 4 mm deep.", "Ingate at the parting line on the +X side, overflows opposite."],
  cap: ["HPDC-01 (CST-01): wall 2 mm in Zamak 3.", "HPDC-04 (CST-02): 1° draft drawn in the turned profile of the bell, inside and outside.", "HPDC-03 (CST-03): inside floor radius 2 mm (1 × the wall), outside 4 mm.", "HPDC-10 (CST-05): no rework — the size comes from the die; vibratory finished.", "Ingate at the parting line on the +X side, overflows opposite."],
};
for (const k of Object.keys(NOTES)) NOTES[k].forEach((fr, i) => { EN[fr] = NOTES_EN[k][i]; });
/** The project : the board of die castings, their load cases, their calculations, the English of their drawings. */
export function hpdcProject() {
  return { dw: "project/1", id: "EDU-HPDC", name: "Haute pression — la planche", description: "Exemple de la plateforme pour la fonderie sous haute pression : une planche de cinq pièces en aluminium A380 et en Zamak 3, chacune d'un produit mécatronique fictif — le corps à volute d'une pompe de circulation, le carter à ailettes d'un moteur, le boîtier d'électronique d'un variateur, le moyeu d'une roue, un capuchon. Parois dans la plage de l'alliage, dépouilles, bossages et nervures, un seul tiroir là où il le faut, reprises d'usinage. Les pièces seules, leurs gammes jouées, leurs dessins et les analyses qui commencent leur validation.",
    parts: [hpdcVolute(), hpdcMotor(), hpdcHousing(), hpdcHub(), hpdcCap()], assemblies: [], boards: [], drawing: { words: EN }, cases: HPDC_CASES, physics: HPDC_PHYSICS, log: [] };
}
