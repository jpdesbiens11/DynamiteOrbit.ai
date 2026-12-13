/* DynamiteOrbit.ai — the interface board of the Rover (JP, 30 novembre 2026 : « montrer des exemples mécatroniques autre qu'une batterie… le marché
   visé de l'outil est la conception de produit mécatronique et les étudiants du bacc en conception ») : the official mechatronic example of the
   Électronique sections — PCBA, Labo, Table du labo, HIL rig. A fictitious student design, made of the block templates of the platform : the 2S battery
   protected and brought down to 5 V and 3,3 V, a microcontroller that commands the ESC and the steering servo, reads the wheel encoder, the IMU, the
   front distance sensor, the bumper and the emergency stop, measures the voltage and the current of the battery, speaks UART to the onboard computer.
   Its copper is written by tools/gen_demo_rover_board.mjs (demo_rover_board_data.js, demo_rover_board_copper.js). */
import { fromDwiz } from "../core/dwiz.js";
import { DEMO_ROVER_BOARD } from "./demo_rover_board_data.js";
import { DEMO_ROVER_COPPER } from "./demo_rover_board_copper.js";

export const ROVER_BOARD_ID = "RVR-PCBA";
/** A fresh copy of the board, as a new document : its tracks and vias marked as routed by the tool, so they can be routed again. */
export function roverBoard() {
  const d = fromDwiz(`${DEMO_ROVER_BOARD}\n${DEMO_ROVER_COPPER}`), b = Array.isArray(d) ? d[0] : d;
  for (const t of b.tracks || []) t.auto = true;
  for (const v of b.vias || []) v.auto = true;
  return b;
}
