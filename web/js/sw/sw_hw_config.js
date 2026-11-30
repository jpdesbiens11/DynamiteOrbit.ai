/* DynamiteOrbit.ai — Logiciel, Banc HIL : WHAT THE BENCH SHOWS, RANGED, and THE HARDWARE OF THE SYSTEM (JP, 28 novembre 2026 : « le dessus des
   paramètres montré au-dessus des graphiques est un ramassis de trucs divers pas clair, pourquoi on ne garde pas les 3-4 trucs évidents et les
   autres vont dans la marge de gauche, dans le bas, bien ordonnés… on ne doit rien chercher à comprendre… on devrait pouvoir voir dans un pop-up
   la configuration matériel du système : cartes, sensors, actuators, basée sur la config physique montrée « sur la table » du Labo »).
   benchGroups : the inputs of the bench in five groups — the four that say the module at a glance (its highest and lowest cell block, its hottest
   probe, its current : the pins the module on the bench drives), then what the main board measures itself, what the frames of the cell block
   boards bring, the orders of the vehicle or the station, the service. hwConfig : the boards on the table of the Labo (the main board, the chain
   of cell block boards — sw/../pcba/lab_system.js systemOf), what each one senses, what the main board drives, what goes to the vehicle — read from the
   pins of the software (`hw.net`, `bench`, `device`) and from the blocks of the boards. Pure. */

import { plantOf } from "./sw_pack.js";
import { systemOf } from "../pcba/lab_system.js";
import { KINDS } from "./sw_objects.js";

/** The groups of the bench, in the order they are shown : the key four on top of the centre, the others at the bottom of the left pane. */
export const BENCH_GROUPS = [
  { key: "key", fr: "Le module, d'un coup d'œil", icon: "bolt", color: "#2563eb", says: "Ce que le module simulé mène : son cell block le plus haut et le plus bas, sa sonde la plus chaude, son courant." },
  { key: "measure", fr: "Mesures de la main board", icon: "sensor", color: "#0891b2", says: "Ce que la carte mesure elle-même ; mené par le module simulé." },
  { key: "blocks", fr: "Venant des cartes de cell block", icon: "link", color: "#7c3aed", says: "Ce que les frames du round-robin apportent ; à injecter à la main pour essayer le logiciel." },
  { key: "vehicle", fr: "Ordres du véhicule ou de la station", icon: "power", color: "#16a34a", says: "Le 12 V (WAKE), l'autorisation (ENABLE), la présence du module en place." },
  { key: "service", fr: "Service et contactor", icon: "settings", color: "#d97706", says: "Acquitter un défaut ; le contact auxiliaire du contactor : sain, coincé ouvert ou soudé." },
];
/** The group of each input of the bench. inputs : the live inputs (sw/sw_live.js L.inputs). → { key: [id], measure: [id], … } — or null when no
    module is on the bench (the rack then stays one row of instruments). */
export function benchGroups(design, inputs) {
  const pl = plantOf(design); if (!pl) return null;
  const O = Object.fromEntries(((design && design.objects) || []).map((o) => [o.id, o])), key = [pl.vmax, pl.vmin, pl.temp, pl.current].filter(Boolean), out = Object.fromEntries(BENCH_GROUPS.map((g) => [g.key, []]));
  for (const i of inputs || []) {
    const o = O[i.id] || {}, g = key.includes(i.id) ? "key" : i.kind === "analog" ? "measure" : i.kind === "contact" || i.id === pl.ack ? "service" : o.bench ? "blocks" : "vehicle";
    out[g].push(i.id);
  }
  out.key.sort((a, b) => key.indexOf(a) - key.indexOf(b));
  return out;
}

/* the kind of a pin, said for a person */
const DEVICE_FR = { led: "témoin (LED)", buzzer: "buzzer", pump: "pompe", fan: "ventilateur", heater: "chauffage", valve: "vanne", balancing: "balancing" };
const count = (b, t) => ((b && b.blocks) || []).filter((x) => x.template === t).length;
/** The hardware of the system, for the window « Matériel du système ». project : the project (its boards, its lab table) ; design : the software.
    → { main, node, n, onTable, virtual, chain, blockSenses, sensors, inputs, fromBlocks, actuators, vehicle, table } */
export function hwConfig(project, design) {
  const S = project ? systemOf(project) : null, objs = ((design && design.objects) || []).filter((o) => !o.off && KINDS[o.kind]), pl = plantOf(design) || {};
  const net = (o) => (o.hw && o.hw.net) || null;
  const pin = (o) => ({ id: o.id, name: o.name, net: net(o), device: o.device || null, what: o.device ? DEVICE_FR[o.device] || o.device : null });
  const main = S ? { id: S.main.id, name: S.main.name || S.main.id } : design && design.board ? { id: design.board, name: design.board } : null;
  const node = S ? { id: S.node.id, name: S.node.name || S.node.id } : null, n = S ? S.n : (design && design.plant && design.plant.n) || 0;
  /* what a cell block board senses and drives, read from its blocks : its thermistors, its cell block voltage, its bleed resistor */
  const ntc = count(S && S.node, "ntc"), blockSenses = S ? [{ icon: "thermal", name: `${ntc ? `${ntc} ` : ""}NTC sous les cells`, act: false }, { icon: "bolt", name: "Cell block voltage", act: false },
    ...(count(S.node, "balance") ? [{ icon: "power", name: "Bleed resistor (passive balancing)", act: true }] : [])] : [];
  const sensors = objs.filter((o) => o.kind === "pin_adc" && net(o)).map(pin), inputs = objs.filter((o) => o.kind === "pin_din" && net(o)).map(pin);
  const fromBlocks = objs.filter((o) => (o.kind === "pin_adc" || o.kind === "pin_din") && o.bench && o.id !== pl.ack).map(pin);
  const actuators = objs.filter((o) => o.kind === "pin_dout").map(pin);
  const vehicle = [...new Set(objs.filter((o) => o.vehicle).map((o) => o.vehicle))];
  return { main, node, n, onTable: S ? S.nodes.length : 0, virtual: S ? S.virtual : 0, chain: S ? "RS-485, daisy chain" : null, blockSenses, sensors, inputs, fromBlocks, actuators, vehicle, table: !!S };
}
