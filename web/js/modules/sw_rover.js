/* DynamiteOrbit.ai — Logiciel : « Exemple : le Rover » (JP, 30 novembre 2026 : « le Rover, exemple mécatronique officiel dans chaque section » ;
   « on doit pouvoir montrer chaque exemple de section et aussi supprimer ces exemples quand le vrai produit arrive »). One click puts the Rover's
   software in the project (web/js/demo/demo_rover_sw.js), marked `roverSoftware` — and what it needs to run end to end, each marked as its own
   example so each leaves on its own : the interface board RVR-PCBA it is aligned on, its place on the Table du labo (the HIL rig is generated from
   it), and the Rover's requirements when the project has none. One undoable step. « Retirer l'exemple » (modules/sw_lean_ui.js swDropExample)
   takes the software out ; the board and the requirements leave from their own pages. */

import { btn, toast } from "../core/dom.js";
import { store } from "../core/store.js";
import { asExample } from "../core/examples.js";
import { readAgile, makeReqs } from "../core/reqs.js";
import { tableOf } from "../pcba/lab_table.js";
import { roverSoftware, ROVER_SW_ID } from "../demo/demo_rover_sw.js";
import { roverBoard, ROVER_BOARD_ID } from "../demo/demo_rover_board.js";

const CSV = "examples/exemple_exigences_rover.csv";

/** Puts the Rover's software in the open project, with its board, its place on the table and its requirements when they are missing. */
export async function loadRoverSoftware() {
  if (!store.project) { toast("Ouvrez d'abord un projet.", "info"); return; }
  let list = null;
  if (!store.project.reqs) { try { const r = readAgile(await (await fetch(CSV)).text()); if (r.ok) list = r.list; } catch (e) { /* the requirements stay to load from their page */ } }
  const added = [];
  store.commit("Logiciel : exemple du Rover", (p) => {
    p.software = [asExample(roverSoftware(), "roverSoftware"), ...(p.software || []).filter((d) => d.id !== ROVER_SW_ID)];
    p.boards = p.boards || []; if (!p.boards.some((b) => b.id === ROVER_BOARD_ID)) { p.boards.push(asExample(roverBoard(), "roverBoard")); added.push("sa carte RVR-PCBA"); }
    const t = (p.labTable = tableOf(p)); if (!t.boards.includes(ROVER_BOARD_ID)) { t.boards.push(ROVER_BOARD_ID); added.push("sa place sur la table du labo"); }
    if (!p.reqs && list) { p.reqs = makeReqs(list, "exemple_exigences_rover.csv", new Date().toISOString()); p.reqs.example = "rover"; added.push("ses exigences"); }
  }, { board: ROVER_BOARD_ID });      // the board named : its mechanical twin is born in the same step (main.js → syncTwins), as from the PCBA
  toast(`Le logiciel du Rover est posé${added.length ? `, avec ${added.join(", ")}` : ""} — chacun marqué « exemple », chacun se retire seul. Ctrl + Z pour revenir.`, "success", 7000);
}
/** The button of an empty Logiciel screen. */
export function roverButton() {
  const b = btn("Exemple : le Rover", () => loadRoverSoftware(), { primary: true, icon: "cloud", tip: "L'exemple mécatronique : le logiciel du Rover sur sa carte d'interface, le véhicule simulé sur le banc HIL, ses missions tirées de ses exigences" });
  b.dataset.swRover = ""; return b;
}
