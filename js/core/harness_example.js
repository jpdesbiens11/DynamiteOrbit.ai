/* DynamiteOrbit.ai — « Exemple : un harnais », branché (JP, 6 décembre 2026 : « vas-t'on voir des connecteurs au bout des harnais de type mâle
   et le même connecteur femelle en 3D sur la carte ou les sub-PCBA sous la carte principale ? »). A FICTITIOUS set, generic, the Rover's nothing :
   a small board (its twin draws its header J1 by its series), a sensor on its own board and a small gear motor bought as modules (each declares its
   header : core/board_mating.js), the housing on the other side of each header — a part of its own, mated on it —, and the harness between the
   three, its ends in the housings. Everything marked as the example (core/examples.js) : « Retirer l'exemple » takes it out. Pure. */

import { emptyBoard } from "../pcba/model.js";
import { twinPart } from "../pcba/twin.js";
import { LIBRARY } from "../pcba/library.js";
import { exampleHarness, harnessPart } from "./harness.js";
import { harnessInstance } from "./harness_attach.js";
import { boardHousing, housingFor, moduleTargets, syncModuleConnectors } from "./board_mating.js";
import { asExample } from "./examples.js";

const box = (id, name, size, at, o = {}) => ({ op: "box", id, name, size, at, ...o });
/* where the ends of the example are once attached (core/harness_attach.js, on the built assembly) : kept here so that the example opens routed —
   a test holds them equal to what the assembly gives */
export const EXAMPLE_ENDS = { P1: { at: [8, 20, 15.7], dir: [0, 0, 1] }, P2: { at: [165, 73.95, 15.7], dir: [0, 0, 1] }, P3: { at: [162.5, -50.55, 34.1], dir: [0, 0, 1] } };

/** The parts, the board and the assembly of the example. ids : the ids to use (a project that already has them gets others). → { board, parts, assembly, harness } */
export function exampleHarnessSet(ids = {}) {
  const I = { board: "EX-HRN-PCBA", asm: "EX-HRN-ASM", sensor: "EX-HRN-SNS", motor: "EX-HRN-MOT", h1: "EX-HRN-H1", h2: "EX-HRN-H2", h3: "EX-HRN-H3", harness: "EX-HRN-001", ...ids };
  const board = { ...emptyBoard(I.board, "Carte d'exemple du harnais (fictive)"), description: "Une petite carte fictive : son connecteur J1 (fil à carte, 6 contacts au pas de 2,0) reçoit le harnais d'exemple.",
    parts: [{ ref: "J1", comp: "J-WTB-6", value: "", at: [8, 20], rot: 90, side: "top" }],
    nets: [["+5V", 1, "power", 5], ["GND", 2, "ground", 0], ["SENSE", 3], ["MOT+", 5, "power", 6], ["MOT-", 6]].map(([name, k, cls, v]) => ({ name, class: cls || "signal", ...(v ? { voltage: v } : {}), pins: [`J1.${k}`] })) };
  board.board.holes = [[4, 4], [56, 4], [4, 36], [56, 36]].map((at) => ({ at, d: 3.2, plated: false, kind: "mount" }));
  board.part = `${I.board}-PCB`;
  const twin = twinPart(board, LIBRARY);
  const purchased = (id, name, fn, features, connectors, color) => ({ dw: "part/1", id, name, function: fn, family: "purchased", process: "purchased", material: "GENERIC-COMPONENT", elec: { kind: "insulator" }, look: { color },
    features: [...features, { op: "interfaces" }], interfaces: [], connectors, notes: ["Module du commerce FICTIF : enveloppe indicative. Son connecteur est déclaré (`connectors` : série, pôles, position, sens) : l'outil le dessine par sa série et lui donne son « Raccordement »."] });
  const sensor = purchased(I.sensor, "Module capteur sur sa carte (fictif)", "Un capteur sur sa petite carte : alimentation, masse, sortie analogique",
    [box("carte", "Carte", [30, 20, 1.6], [0, 0, 0]), box("capteur", "Capteur", [8, 8, 2.5], [18, 8, 1.6], { body: "capteur" })],
    [{ ref: "J1", series: "jst-ph", poles: 3, at: [15, 4.5, 1.6], face: "+Z", rot: 0, nets: ["+5V", "GND", "SENSE"] }], "#2f6f9f");
  sensor.bodies = { capteur: { material: "GENERIC-COMPONENT", kind: "insulator", color: "#22252a", label: "Capteur" } };
  const motor = purchased(I.motor, "Motoréducteur à connecteur (fictif)", "Un petit motoréducteur : deux fils, son embase sur le dessus",
    [box("corps", "Corps du moteur", [25, 20, 20], [0, 0, 0]), { op: "cylinder", id: "arbre", name: "Arbre de sortie", d: 6, h: 10, at: [-10, 10, 10], axis: "X", body: "arbre" }],
    [{ ref: "J1", series: "jst-ph", poles: 2, at: [12.5, 10, 20], face: "+Z", rot: 0, nets: ["MOT+", "MOT-"] }], "#8d9297");
  motor.bodies = { arbre: { material: "STEEL-1018", kind: "floating", label: "Arbre" } };
  syncModuleConnectors({ parts: [sensor, motor] });
  const [ts] = moduleTargets(sensor), [tm] = moduleTargets(motor);
  const h1 = boardHousing(board, "J1", LIBRARY, { id: I.h1 }), h2 = housingFor(ts, { id: I.h2 }), h3 = housingFor(tm, { id: I.h3 });
  const def = exampleHarness(); def.asm = I.asm;
  Object.assign(def.ends[0], { label: "J1 CTRL", inst: "h1", part: I.h1, board: I.board, ref: "J1", ...EXAMPLE_ENDS.P1 });
  Object.assign(def.ends[1], { label: "J2 SENSOR", inst: "h2", part: I.h2, ...EXAMPLE_ENDS.P2 });
  Object.assign(def.ends[2], { label: "J3 MOTOR", inst: "h3", part: I.h3, ...EXAMPLE_ENDS.P3 });
  def.nodes[0].at = [100, 20, 40];
  def.segments[0].via = [[40, 20, 40]]; def.segments[1].via = [[165, 73.95, 40]]; def.segments[2].via = [[162.5, -50.55, 55]];
  const harness = harnessPart(def, { id: I.harness, name: "Example harness" });
  const assembly = { dw: "assembly/1", id: I.asm, name: "Exemple : un harnais branché (fictif)", description: "La carte d'exemple, un capteur et un motoréducteur du commerce, le boîtier d'en face sur chaque connecteur et le harnais qui les relie.",
    instances: [{ id: "brd", part: twin.id, fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } }, { id: "sns", part: I.sensor, fixed: true, placement: { t: [150, 70, 0], r: [0, 0, 0] } },
      { id: "mot", part: I.motor, fixed: true, placement: { t: [150, -60, 0], r: [0, 0, 0] } }, { id: "h1", part: I.h1 }, { id: "h2", part: I.h2 }, { id: "h3", part: I.h3 }, harnessInstance("hr", I.harness)],
    mates: [["h1", "brd", "CN_J1"], ["h2", "sns", "CN_J1"], ["h3", "mot", "CN_J1"]].map(([a, b, f], k) => ({ id: `M${k + 1}`, a: { inst: a, iface: "IF1" }, b: { inst: b, iface: f }, linked: true, by: "key" })), mseq: 3 };
  const ex = (x) => asExample(x, "harness");
  return { board: ex(board), parts: [ex(twin), ex(sensor), ex(motor), ex(h1), ex(h2), ex(h3), ex(harness)], assembly: ex(assembly), harness: I.harness };
}
