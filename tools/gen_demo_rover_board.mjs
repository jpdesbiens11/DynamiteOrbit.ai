/* Builds the interface board of the Rover — the official mechatronic example of the Électronique sections (JP, 30 novembre 2026 : « montrer des
   exemples mécatroniques autre qu'une batterie… le marché visé de l'outil est la conception de produit mécatronique et les étudiants du bacc en
   conception ») — from its functions to its copper, and writes it as .dwiz text in web/js/demo/demo_rover_board_data.js (design) and
   demo_rover_board_copper.js (copper). A fictitious student design, from the block templates of the platform only : the 2S battery protected and
   brought down to 5 V (the onboard computer, the sensors) and 3,3 V ; a microcontroller (TI MSPM0G3507, its CPU sheet in sw/sw_cpu.js) that
   commands the ESC and the steering servo, reads the wheel encoder (TIMG8, QEI), the IMU, the front distance sensor, the bumper and the emergency
   stop, measures the voltage and the current of the battery, speaks UART to the onboard computer. Its nets are named for the software of v0.285.0 : the pins
   of the microcontroller keep the names the software reads (PWM_A, DIN0, AIN0…), the connectors carry the names of what they go to (ESC_PWM,
   BUMPER_IN…), which the Table du labo reads as the devices of the system (pcba/lab_field.js). Run : node tools/gen_demo_rover_board.mjs [--dry] */
import { writeFileSync } from "node:fs";
import { emptyBoard } from "../web/js/pcba/model.js";
import { addBlock, addFunction } from "../web/js/pcba/synth.js";
import { floorplan, placeParts, placementProblems, zoneProblems } from "../web/js/pcba/place.js";
import { autoroute, clearRoutes } from "../web/js/pcba/route.js";
import { erc } from "../web/js/pcba/erc.js";
import { checkBoard } from "../web/js/pcba/drc.js";
import { LIBRARY } from "../web/js/pcba/library.js";
import { toDwiz } from "../web/js/core/dwiz.js";

const SIZE = [100, 72];
const b = emptyBoard("RVR-PCBA", "Carte d'interface du Rover");
b.description = "Relie le Rover à son ordinateur de bord : elle protège la batterie 2S et en tire le 5 V de l'ordinateur et des capteurs, commande l'ESC et le servo de direction, lit le codeur de roue, la centrale inertielle, le capteur de distance avant, le pare-chocs et l'arrêt d'urgence, mesure la tension et le courant de la batterie — celui du moteur, pour l'essentiel —, et parle en UART à l'ordinateur de bord. Un exemple fictif, fait des blocs de la plateforme.";
const F = (name, criteria = [], kind = "principale") => addFunction(b, { name, kind, criteria });
const f1 = F("Alimenter la carte et l'ordinateur de bord à partir de la batterie 2S", [{ name: "Tension d'entrée", level: "6,0 à 8,4 V (Li-ion 2S, 7,4 V nominal)", flex: "F0" }, { name: "Rails", level: "5 V 3,5 A : 3 A pour l'ordinateur de bord (l'alimentation recommandée pour un Raspberry Pi 4, documentation de Raspberry Pi lue le 30 novembre 2026), 0,5 A pour la carte et ses capteurs — 70 % de la classe de 5 A du régulateur ; 3,3 V 0,3 A (logique)", flex: "F1" }, { name: "Courant d'entrée", level: "3 A : 2,6 A à 7,4 V, 2,9 A à 6,8 V (l'arrêt de batterie faible du logiciel), rendement de 90 % supposé", flex: "F1" }, { name: "Protection", level: "fusible, inversion de polarité, surtension", flex: "F0" }]);
const f2 = F("Calculer et commander le véhicule en temps réel", [{ name: "Microcontrôleur", level: "MSPM0G3507, LQFP48, SWD", flex: "F1" }, { name: "Commande", level: "deux impulsions de 50 Hz sur une même minuterie (TIMA1)", flex: "F1" }]);
const f3 = F("Dialoguer avec l'ordinateur de bord", [{ name: "Liaison", level: "UART 3,3 V, 115 200 bit/s (exemple)", flex: "F1" }, { name: "Alimentation de l'ordinateur", level: "5 V 3 A, sur le même connecteur : deux contacts de 2 A pour le +5 V, deux pour la masse", flex: "F1" }]);
const f4 = F("Commander la traction et la direction", [{ name: "Impulsion", level: "1 à 2 ms toutes les 20 ms, neutre à 1,5 ms", flex: "F0" }, { name: "Démarrage", level: "aucune impulsion tant que le microcontrôleur démarre", flex: "F0" }, { name: "Servo", level: "alimenté par le BEC de l'ESC (6 V), passé par la carte", flex: "F1" }]);
const f5 = F("Mesurer la tension et le courant de la batterie", [{ name: "Tension", level: "6 à 8,4 V, résistances à 1 %", flex: "F1" }, { name: "Courant", level: "jusqu'à 25 A, shunt dans le fil négatif de la batterie (hors carte) : tout le courant du Rover", flex: "F1" }]);
const f6 = F("Mesurer le mouvement du véhicule", [{ name: "Centrale inertielle", level: "6 axes, I²C 400 kHz", flex: "F1" }, { name: "Vitesse de roue", level: "codeur en quadrature A, B et index Z, sur TIMG8 (QEI)", flex: "F1" }]);
const f7 = F("Voir l'obstacle devant le véhicule", [{ name: "Capteur", level: "distance infrarouge à sortie analogique, alimenté en 5 V", flex: "F1" }, { name: "Fil coupé", level: "lu 0 V : le logiciel le reconnaît", flex: "F0" }]);
const f8 = F("Arrêter le véhicule en sécurité", [{ name: "Arrêt d'urgence", level: "deux pôles NC : l'un est lu par le logiciel, qui freine ; l'autre coupe l'ESC par son relais après une temporisation (freiner, puis couper — v0.286.0)", flex: "F0" }, { name: "Coupure", level: "matérielle, 0,41 s typique après l'appui (0,29 à 0,78 s selon le seuil du MOSFET), même si le logiciel ne fait rien — après le freinage, 0,2 s au plus depuis 0,9 m/s", flex: "F0" }, { name: "Pare-chocs", level: "deux microrupteurs NC en série", flex: "F0" }, { name: "Fil coupé", level: "lu comme un arrêt", flex: "F0" }]);
const f9 = F("Signaler l'état", [{ name: "Témoins", level: "vert : en marche ; rouge : défaut", flex: "F1" }, { name: "Avertisseur", level: "audible à 1 m", flex: "F2" }]);
const f10 = F("Être testable et programmable", [{ name: "Accès", level: "connecteur SWD, points de test sur les rails et les impulsions", flex: "F1" }]);
F("Tenir dans le boîtier électronique du Rover", [{ name: "Carte", level: `${SIZE[0]} × ${SIZE[1]} mm, quatre trous M3, quatre couches`, flex: "F1" }], "contrainte");

addBlock(b, "conn_power", { v: 7.4, i: 3 }, { parent: f1 }); addBlock(b, "input_protection", { v: 7.4, i: 3 }, { parent: f1 });
addBlock(b, "buck", { vin: 7.4, vout: 5, iout: 3.5 }, { parent: f1 }); addBlock(b, "ldo", { vin: 5, vout: 3.3, iout: 0.3 }, { parent: f1 });
addBlock(b, "mcu", { pins: 48, xtal: 0, vdd: 3.3, part: "mspm0g3507" }, { parent: f2 });
addBlock(b, "conn_wire", { signals: "+5V,+5V,GND,GND,UART_TX,UART_RX" }, { parent: f3 });
addBlock(b, "servo_out", { name: "ESC", pwm: 0, vs: 6, i: 1.5 }, { parent: f4 }); addBlock(b, "servo_out", { name: "SERVO", pwm: 1, vs: 6, i: 1.5 }, { parent: f4 });
addBlock(b, "vbus_sense", { vbus: 7.4 }, { parent: f5 }); addBlock(b, "shunt", { imax: 25, vbus: 0, ext: 1, gain: 50, fc: 100 }, { parent: f5 }); addBlock(b, "conn_wire", { signals: "SHUNT_P,SHUNT_N" }, { parent: f5 });
addBlock(b, "imu", {}, { parent: f6 }); addBlock(b, "encoder_in", { vsens: 5, vdd: 3.3, name: "ENC" }, { parent: f6, connect: { A: "DIN0", B: "DIN1", Z: "DIN4" } });      // ENC_RAW_A… : the wires of its connector named on the board (v0.286.0)
addBlock(b, "amp", { gain: 1, fc: 100, name: "DIST", pd: 1 }, { parent: f7 }); addBlock(b, "conn_wire", { signals: "+5V,GND,DIST_IN" }, { parent: f7 });
addBlock(b, "contact_in", { name: "BUMPER", nc: 1 }, { parent: f8 }); addBlock(b, "contact_in", { name: "ESTOP", nc: 1 }, { parent: f8 });
addBlock(b, "delay_off", { name: "ESC", pole: "ESTOP_PWR", delay: 400, vin: 5, vcoil: 5, i: 0.08 }, { parent: f8 });      // the second pole : brake, then cut (JP, 30 novembre 2026, par menu)
addBlock(b, "led", { color: "verte" }, { parent: f9 }); addBlock(b, "led", { color: "rouge" }, { parent: f9, connect: { IN: "LED_FAULT" } }); addBlock(b, "buzzer", { v: 5 }, { parent: f9 });
addBlock(b, "conn_swd", {}, { parent: f10 }); addBlock(b, "test", { nets: "+7V4,+5V,+3V3,GND,ESC_PWM,SERVO_PWM", fiducials: 3 }, { parent: f10 });
Object.assign(b.board, { size: SIZE, r: 3, layers: 4, holes: [[4, 4], [SIZE[0] - 4, 4], [4, SIZE[1] - 4], [SIZE[0] - 4, SIZE[1] - 4]].map((at) => ({ at, d: 3.2, land: 6 })) });
b.rules.fab = "jlc";
/* the planes : the ground on in1, under the top ; the 5 V of the onboard computer (3,5 A with the board) on in2 — the rail that carries the current gets the copper,
   the 3,3 V (0,3 A) is routed (defaultPlanes would give in2 to the rail with the most pins, the 3,3 V : its tracks could not carry the 5 V) */
b.planes = [{ net: "GND", layer: "in1" }, { net: "+5V", layer: "in2" }];
b.review = { author: "", decisions: [], open: [
  "Un exemple fictif : les valeurs sont typiques de chaque classe de composant ; choisir les références exactes (mpn, lcsc) avant de commander, la fiche de chacune fait foi.",
  "Vérifier sur la fiche de l'ESC et du servo choisis qu'ils lisent une impulsion de 3,3 V, et le courant que le BEC de l'ESC donne au servo.",
  "L'arrêt d'urgence a deux pôles : l'un est lu par le logiciel, qui freine par l'ESC ; l'autre, nourri par le 5 V de la carte à travers un fusible réarmable, arrive sur sa temporisation, qui lâche le relais d'alimentation de l'ESC 0,29 à 0,78 s plus tard (le seuil du MOSFET) — freiner, puis couper. Le relais est hors de la carte, dans le faisceau de la batterie : son calibre se choisit avec le courant de l'ESC ; à faire figurer au schéma de câblage du Rover. Mesurer la temporisation sur la carte montée.",
  "Les lignes UART vont droit au connecteur de l'ordinateur de bord : la carte l'alimente, les deux démarrent ensemble ; si l'ordinateur est un jour alimenté à part, ajouter 1 kΩ en série sur chaque ligne.",
  "Le microcontrôleur tourne sur son oscillateur interne : vérifier sa précision sur la fiche (SLASEX6C) pour l'UART choisie, ou monter un quartz (le bloc le prévoit).",
  "Le shunt est dans le fil négatif de la batterie, avant l'ESC et la carte : sa valeur et sa puissance se choisissent avec le courant de l'ESC ; ses deux fils Kelvin partent de l'intérieur de ses pastilles.",
  "La masse du câble de l'ESC et celle du bornier de la batterie rejoignent le même point du faisceau (le côté charge du shunt), au plus court : sinon une part du courant du moteur repasse par le câble de commande et par la carte.",
  "Les entrées qui sortent de la carte (codeur, capteur, contacts, UART) sont protégées par une résistance série et un filtre : une diode de protection par ligne au connecteur si les câbles dépassent quelques dizaines de centimètres."] };

const fp = floorplan(b, LIBRARY), pl = placeParts(b, LIBRARY);
/* the router is greedy : a try that leaves links open is done again with more passes and a finer grid, the best kept */
let rt = null, best = null;
for (const o of [{ maxMs: 120000, passes: 4 }, { maxMs: 180000, passes: 6, grid: 0.2 }, { maxMs: 240000, passes: 8, grid: 0.2, viaCost: 4 }]) {
  clearRoutes(b, { all: true }); rt = autoroute(b, LIBRARY, o);
  console.log(`  try ${JSON.stringify(o)} : routed ${rt.routed}/${rt.total}, open ${rt.open}, ${rt.ms} ms`);
  if (!best || rt.open < best.rt.open) best = { rt, tracks: b.tracks, vias: b.vias };
  if (rt.complete) break;
}
b.tracks = best.tracks; b.vias = best.vias; rt = best.rt;
const e = erc(b, LIBRARY), d = checkBoard(b, LIBRARY);
console.log(`blocks ${b.blocks.length}, parts ${b.parts.length}, nets ${b.nets.length} | fill ${fp.fill.toFixed(1)} | placed ${pl.placed}, failed ${pl.failed.length ?? pl.failed} | routed ${rt.routed}/${rt.total}, open ${rt.open}, ${Math.round(rt.length)} mm, ${rt.vias} vias`);
console.log("planes", JSON.stringify(b.planes), "| zones", zoneProblems(b, LIBRARY), "placement", placementProblems(b, LIBRARY).length, "| erc", e.summary, "| drc", d.summary);
for (const f of [...e.findings, ...d.findings].filter((x) => x.severity !== "info")) console.log("  ", f.severity, f.rule, f.message.slice(0, 170));
if (process.argv.includes("--dry")) process.exit(0);
for (const t of b.tracks) { t.pts = t.pts.map((p) => [+p[0].toFixed(3), +p[1].toFixed(3)]); delete t.auto; }
for (const v of b.vias) delete v.auto;
const text = toDwiz(b), lines = text.split("\n"), cut = lines.findIndex((l) => l.startsWith("# Le cuivre"));
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
const head = "/* DynamiteOrbit.ai — the interface board of the Rover, written by tools/gen_demo_rover_board.mjs : a fictitious mechatronic example, from its\n   functions to its copper, in the .dwiz format. Do not edit by hand : change the tool and run it again. */\n";
writeFileSync(new URL("../web/js/demo/demo_rover_board_data.js", import.meta.url), `${head}\nexport const DEMO_ROVER_BOARD = \`${esc(lines.slice(0, cut).join("\n"))}\`;\n`);
writeFileSync(new URL("../web/js/demo/demo_rover_board_copper.js", import.meta.url), `${head}\nexport const DEMO_ROVER_COPPER = \`${esc(lines.slice(cut).join("\n"))}\`;\n`);
console.log("lines:", cut, lines.length - cut, "bytes:", text.length);
