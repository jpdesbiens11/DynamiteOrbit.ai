/* DynamiteOrbit.ai — the Rover v2 put to the test (v0.287.0 : the audit of its mechanics, items 8 and 9). Four load cases kept for the
   Simulation (project.cases, analysis/fea/case_store.js) and four calculations kept for the report (project.physics), each computed here by
   the same run() as the screen : nothing written by hand is read as a result. The loads are EQUIVALENT STATIC loads, said as such in each
   case and each calculation : a drop of 0,5 m (the Rover requirement) is 3,1 m/s at the ground, stopped over 10 mm by the tyres and the
   suspension — 50 g ; the bumper at 3 m/s is stopped over 15 mm by the arc and its micro-switches — about 300 m/s². Those stopping
   distances are assumptions of the example, not measures. The masses are those the kernel computes for the parts of the Rover v2 (tray
   418 g, Rover 1,83 kg, enclosure group 197 g). A fictive example of the platform : no product of a user. */

import { run, defaults } from "../analysis/physics/index.js";
import { blankCase } from "../analysis/fea/case_store.js";

const WHEN = "2026-11-30T17:00:00.000Z", G50 = 490.5;                                  // 50 g, in m/s²
const N = (kg, a = G50) => Math.round(kg * a);                                         // an equivalent static force, in N

/* ---------- the load cases of the Simulation : one per part, each with its name ---------- */
const kase = (id, name, o) => ({ id, name, ...blankCase(), fsTarget: 2, ...o });
export const ROVER_CASES = [
  kase("RVR-2200-04", "Chute de 0,5 m — la plaque v2 et ce qu'elle porte", { cells: 20000,
    fixed: ["iface:IF1"],                                                              // on the four posts of the chassis
    loads: [{ region: "iface:IF2", mode: "force", F: N(0.197), dir: "-Z", p: 0.1 },       // the enclosure, its e-stop, its glands
      { region: "iface:IF14", mode: "force", F: N(0.052), dir: "-Z", p: 0.1 },           // RVR-PCBA on its four spacers
      { region: "iface:IF15", mode: "force", F: N(0.038), dir: "-Z", p: 0.1 },           // the Raspberry Pi
      { region: "iface:IF16", mode: "force", F: N(0.016), dir: "-Z", p: 0.1 },           // the infrared sensor, under the plate
      { region: "face:+Z", mode: "pressure", F: 100, dir: "-Z", p: Number((0.114 * G50 / (210 * 120)).toFixed(4)) }] }),   // the plate's own mass, spread
  kase("RVR-3160-01", "Choc frontal à 3 m/s contre un mur", { cells: 12000,
    fixed: ["iface:IF1"],                                                              // the bores of the two pivot rods
    loads: [{ region: "face:+X", mode: "force", F: N(1.833, 300), dir: "-X", p: 0.1 }] }),
  kase("RVR-2210-01", "Une main frappe le bouton d'arrêt d'urgence", { cells: 15000,
    fixed: ["iface:IF1"],                                                              // the four screws into the plate
    loads: [{ region: "iface:IF3", mode: "force", F: 100, dir: "-Z", p: 0.1 }] }),       // 100 N : an example of a slap, not a value read
  kase("RVR-PCBA-PCB", "Chute de 0,5 m — la carte sur ses quatre entretoises", { cells: 15000,
    fixed: ["iface:IF1"],                                                              // its four M3 holes (pcba/twin.js)
    loads: [{ region: "face:-Z", mode: "force", F: N(0.030), dir: "-Z", p: 0.1 }] }),
];

/* ---------- the calculations kept for the report ---------- */
const calc = (k, name, model, part, why, given) => { const r = run(model, { ...defaults(model), ...given });
  return { id: `phy-rvr-${k}`, name, model, part, why, inputs: r.inputs, values: r.values, checks: r.checks, verdict: r.verdict, when: WHEN }; };
export const ROVER_PHYSICS = [
  calc(1, "Châssis — flambage des colonnettes de la plaque", "column_buckling", "RVR-1010-01",
    `Les quatre colonnettes Ø8 × 50 mm du châssis (PA66-GF30) portent le plateau électronique (418 g). Chute de 0,5 m : 50 g, charge statique équivalente (arrêt sur 10 mm supposé) — ${N(0.418) / 4 | 0} N par colonnette, arrondis à 60 N. Section comptée comme un tube Ø8 × 2 (l'alésage de l'insert sur toute la hauteur : prudent), extrémités articulées (prudent).`,
    { mat: "PA66-GF30", L: 50, ends: "pp", section: "tube", d: 8, t: 2, F: 60, sf: 3 }),
  calc(2, "Boîtier v2 — vis M3 dans les inserts", "bolted_joint", "RVR-2210-01",
    `Quatre vis M3 A2-70 serrent la plaque (4 mm) sous les colonnes du boîtier, dans des inserts posés à chaud. Le Rover retombe à l'envers : le boîtier et ce qu'il porte (197 g) tirent sur les vis à 50 g — ${N(0.197)} N au total, charge statique équivalente. L'insert est compté comme un taraudage M3 dans l'ABS (prudent : l'insert porte sur un plus grand diamètre). Couple de 0,3 N·m : un exemple, à confirmer avec la fiche de l'insert. La tête porte sur la plaque en PMMA et le calcul compte l'ABS partout (prudent) : la pression sous la tête et la courte prise de filet qu'il signale disent une rondelle M3 sous la tête et un insert d'au moins 5 mm — à décider.`,
    { mat: "ABS", size: "M3", cls: "A2-70", T: 0.3, nb: 4, Fa: N(0.197), lk: 4, tp: 4, mode: "tapped", Le: 5 }),
  calc(3, "Pare-chocs — tiges de pivot sous le choc", "dowel_pin", "RVR-3160-01",
    `Le pare-chocs pivote sur deux tiges Ø3 engagées sur 10 mm. Choc frontal à 3 m/s : le Rover (1,83 kg) arrêté sur 15 mm (supposé) — environ 300 m/s², ${N(1.833, 300)} N, charge statique équivalente. Limite élastique de la tige : 235 MPa, un exemple d'acier de construction, à confirmer.`,
    { mat: "ABS", d: 3, np: 2, planes: "1", t: 10, F: N(1.833, 300), Re_pin: 235, sf: 2 }),
  calc(4, "Boîtier v2 fermé — échauffement", "lumped_mass", "RVR-2210-01",
    "Le boîtier fermé (IPX4) garde la chaleur du Raspberry Pi et de RVR-PCBA : 4,5 W au total, un exemple à confirmer par la mesure (le shunt de la carte lit le courant). Paroi d'ABS de 170 g, 420 cm² à l'air (le dessous est sur la plaque), h = 5 W/m²·K (convection naturelle, exemple), cour d'école à 35 °C, une heure de marche. C'est la paroi : l'air du dedans et le processeur sont plus chauds — non calculé ici.",
    { mat: "ABS", P: 4.5, Ta: 35, time: 3600, Tmax: 60, m: 170, A: 420, h: 5 }),
];
