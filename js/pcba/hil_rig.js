/* DynamiteOrbit.ai — Électronique 7, the HIL RIG (JP, 29 novembre 2026 : « Comment je ferais pour tester le pack logiciel dans le bon microprocesseur
   choisi avec les entrées et sorties de la carte PCBA ? banc HIL matériel ? » ; par menu : « Électronique 7 : HIL rig », « Planche maintenant, bâtir
   après l'étape 2 » ; planche validée telle quelle ; « ok, passe à l'écran Électronique 7 HIL rig »).
   The real boards on a real bench, the software running on its own microcontroller : the rig is GENERATED from the Table du labo — each pin of a
   connector that goes to a field device, to the lab supply or to a cell block board the bench lacks becomes a CHANNEL of the rig, by nature :
   STIMULI (what the rig drives into the board : supplies, the shunt in millivolts, NTC resistances, cell block voltages, the 12 V lines), OUTPUTS
   (what the board drives and the rig loads and measures : the coils, the squib), BUSES (CAN FD to the vehicle and the station ; the RS-485 restbus
   that plays the nodes of the chain not on the bench ; the cable of the table is no instrument), DEBUG (one probe per microcontroller). Each channel says
   its instrument, its range — read from the blocks of the board, never typed twice —, the faults its fault insertion unit (FIU) can insert, and
   the input or output of the software it reaches, traced through the blocks of the board to the pin of the microcontroller.
   The ladder of the TARGETS : SIL (the virtual Banc HIL), EVK (the kit of the CPU), proto rev A (the boards of the table), the final PCBA (frozen
   revisions, the formal run) — the same missions climb it, judged by the same oracles (pcba/hil_runs.js). Kept in the project (`hilRig`) : the target,
   the channels set Off (not wired on the rig), a note per channel (the instrument of the lab), the value of the shunt of the busbar, the verdicts of
   the records brought back from the rig. Pure.
   The usage followed : a HIL test system — a real-time target running the plant model, signal conditioning per channel, a fault insertion unit in
   series, the test automation that plays the vectors ; the restbus simulation of the nodes a bench lacks. */

import { tableOf, tableLinks, portsOf, boardAt, baseOf, copyNo, throughOf, benchFeeds } from "./lab_table.js";
import { fieldDevices, fieldTaken } from "./lab_field.js";
import { systemOf, FRAME } from "./lab_system.js";
import { eSeries } from "./blocks_util.js";
import { cpuOf } from "../sw/sw_cpu.js";
import { loadChain } from "../sw/sw_load.js";
import { mcuNets, cpuBoardProblems } from "../sw/sw_blocks.js";
import { lastRelease } from "../core/plm.js";

export const NATURES = {
  stimulus: { fr: "Stimuli", en: "Stimuli", sub: "du rig vers la carte", color: "#946100" },
  output: { fr: "Sorties", en: "Outputs", sub: "de la carte vers le rig", color: "#077489" },
  bus: { fr: "Bus", en: "Buses", sub: "CAN FD, RS-485 restbus", color: "#a12c70" },
  debug: { fr: "Debug", en: "Debug", sub: "une probe par MCU", color: "#2c57cc" },
};
/** The faults a fault insertion unit puts in series with a channel : what it does, in words. */
export const FAULTS = {
  open: { en: "Open circuit", fr: "fil ouvert", does: "le fil est coupé entre le rig et la carte" },
  short_gnd: { en: "Short to ground", fr: "court-circuit à la masse", does: "le fil est mis à la masse de la carte" },
  short_bat: { en: "Short to 12 V", fr: "court-circuit au 12 V", does: "le fil est mis au 12 V" },
  loss: { en: "Supply loss", fr: "perte de l'alimentation", does: "l'alimentation est coupée" },
  brownout: { en: "Brown-out", fr: "chute de tension", does: "la tension chute sous le seuil du superviseur, puis revient" },
  over: { en: "Over-voltage", fr: "surtension", does: "la source monte au-dessus de sa plage" },
  under: { en: "Under-voltage", fr: "sous-tension", does: "la source descend sous sa plage" },
  stuck0: { en: "Stuck low", fr: "collée à 0", does: "la ligne reste à 0 V, quoi que dise le vecteur" },
  stuck1: { en: "Stuck high", fr: "collée à 1", does: "la ligne reste au niveau haut (12 V sur une ligne du véhicule), quoi que dise le vecteur" },
  welded: { en: "Welded contactor", fr: "contactor collé", does: "le contact auxiliaire reste fermé, bobine coupée" },
  open_coil: { en: "Open coil", fr: "bobine ouverte", does: "la charge de bobine est retirée : la sortie commande dans le vide" },
  bus_off: { en: "Bus off", fr: "bus off", does: "le bus est mis hors service" },
  short_hl: { en: "CAN_H to CAN_L short", fr: "court-circuit CAN_H – CAN_L", does: "les deux fils de la paire sont reliés" },
  cut: { en: "Chain cut", fr: "chaîne coupée", does: "la daisy chain est ouverte : les nœuds après la coupure se taisent" },
  silent: { en: "Silent node", fr: "un nœud se tait", does: "le restbus ne transmet plus la frame d'un nœud" },
  stuck_closed: { en: "Contact stuck closed", fr: "contact collé", does: "le contact reste fermé, quoi que dise le vecteur" },
  timeout: { en: "Command timeout", fr: "consignes absentes", does: "le rig cesse d'envoyer les consignes : la liaison est perdue" },
  bad_crc: { en: "Corrupted frames (CRC)", fr: "trames corrompues", does: "le rig envoie des trames dont le CRC est faux : la carte doit les refuser" },
  frozen: { en: "Frozen heartbeat", fr: "battement de cœur figé", does: "le rig envoie des trames dont le battement de cœur ne bouge plus : un ordinateur figé" },
};
/** The instruments of the rig : what each is (in English, as the trade names it), what it does, its nature and its faults. */
export const INSTRUMENTS = {
  psu12: { en: "Bench power supply 12 V", fr: "alimentation 12 V", nature: "stimulus", faults: ["loss", "brownout"], says: "Le 12 V du véhicule ou de la borne : il réveille la carte ; le rig le coupe ou le fait chuter." },
  module: { en: "Module power supply (1.5D model)", fr: "alimentation du module", nature: "stimulus", faults: ["open", "under"], says: "La tension B+ du module, que le modèle 1.5D calcule en temps réel sur la cible du rig." },
  shunt: { en: "Shunt emulator", fr: "émulateur de shunt", nature: "stimulus", faults: ["open"], says: "Une source de millivolts flottante : la tension que le courant du modèle donnerait sur le shunt hors carte (deux fils Kelvin)." },
  vout: { en: "Output voltage source", fr: "source de la tension de sortie", nature: "stimulus", faults: ["open"], says: "La tension après le contactor : celle du module quand le contactor est fermé, 0 sinon." },
  ntc: { en: "NTC emulator", fr: "émulateur de thermistance", nature: "stimulus", faults: ["open", "short_gnd"], says: "Une résistance programmable par canal : celle qu'aurait la NTC à la température du modèle." },
  cells: { en: "Cell simulator, isolated channel", fr: "simulateur de cell block", nature: "stimulus", faults: ["open", "over", "under"], says: "La tension d'un cell block ; chaque canal flotte à la hauteur de son cell block, comme dans le module." },
  dio: { en: "Digital I/O 12 V", fr: "lignes logiques 12 V", nature: "stimulus", faults: ["stuck0", "stuck1", "open"], says: "Les lignes de 12 V du véhicule ou de la borne : 0 V ou 12 V, chacune à son temps." },
  aux: { en: "AUX contact relay", fr: "relais du contact auxiliaire", nature: "stimulus", faults: ["welded", "open"], says: "Il suit le courant de la charge de bobine : fermé quand le contactor le serait ; collé ou ouvert par la fault insertion." },
  coil: { en: "Coil load", fr: "charge de bobine", nature: "output", faults: ["open_coil", "short_gnd"], says: "Une charge qui tire le courant de la bobine et mesure quand la carte la commande." },
  squib: { en: "Squib emulator", fr: "émulateur d'amorce", nature: "output", faults: ["open", "short_gnd"], says: "Une résistance d'amorce qui mesure l'impulsion de tir — rien ne brûle." },
  can: { en: "CAN FD interface + restbus", fr: "interface CAN FD", nature: "bus", faults: ["bus_off", "short_hl", "open"], says: "Le rig joue le véhicule et la borne sur le CAN FD : il envoie leurs commandes, il lit l'état du module." },
  chain: { en: "Table cable", fr: "câble de la Table", nature: "bus", faults: ["cut"], says: "La daisy chain entre la carte principale et le premier nœud, comme sur la Table du labo : un câble, pas un instrument.", cable: true },
  restbus: { en: "RS-485 restbus", fr: "restbus RS-485", nature: "bus", faults: ["silent", "cut"], says: "Le rig joue les nœuds de la chaîne qui ne sont pas sur le banc : la frame de chacun, dans son slot du round-robin." },
  /* the devices of a small vehicle (the Rover, v0.284.0 ; pcba/lab_field.js) */
  battery: { en: "Battery emulator", fr: "émulateur de batterie", nature: "stimulus", faults: ["loss", "brownout", "under", "over"], says: "Une alimentation programmable à la place de la batterie : la tension que le modèle du véhicule donne, sa chute sous la charge comprise ; le rig la coupe, la fait chuter, la pousse hors de sa plage." },
  pwm: { en: "PWM capture", fr: "lecture d'impulsions", nature: "output", faults: ["open", "short_gnd"], says: "Elle mesure la largeur de l'impulsion de commande que la carte envoie (1 à 2 ms, 50 Hz) : le modèle du véhicule en tire la poussée du moteur ou l'angle des roues." },
  bec: { en: "BEC supply", fr: "alimentation du BEC", nature: "stimulus", faults: ["loss", "brownout"], says: "Le 6 V que le BEC de l'ESC donnerait au servo par la carte : sur le rig, une alimentation à la place de l'ESC." },
  encoder: { en: "Encoder emulator", fr: "émulateur de codeur", nature: "stimulus", faults: ["open", "stuck0", "stuck1"], says: "Deux voies en quadrature et l'index, à la fréquence que la vitesse de roue du modèle donne." },
  analog: { en: "Analog voltage source", fr: "source de tension analogique", nature: "stimulus", faults: ["open", "short_gnd", "stuck1"], says: "Une tension programmable à la place du capteur : celle qu'il donnerait à la distance de l'obstacle du modèle." },
  contact: { en: "Contact relay", fr: "relais de contact", nature: "stimulus", faults: ["open", "stuck_closed"], says: "Un relais du rig à la place du contact : il l'ouvre ou le ferme au temps du vecteur — le choc du pare-chocs, l'arrêt d'urgence enfoncé." },
  uart: { en: "UART interface (host emulation)", fr: "liaison série du rig", nature: "bus", faults: ["timeout", "bad_crc", "frozen", "open"], says: "Le rig joue l'ordinateur de bord sur la liaison série : il envoie les consignes, il lit l'état — et cesse de les envoyer pour essayer la perte de liaison." },
  eload: { en: "Electronic load", fr: "charge électronique", nature: "output", faults: ["short_gnd"], says: "Elle tire sur le 5 V de la carte ce que l'ordinateur de bord tirerait." },
  probe: { en: "Debug probe", fr: "sonde de débogage", nature: "debug", faults: [], says: "Elle charge le programme, l'arrête, lit ses variables pendant qu'il tourne — aussi ce que la carte commande sans le sortir par un connecteur." },
};
/** The ladder of the targets : the same missions climb it. */
export const TARGETS = [
  { id: "sil", n: 1, short: "SIL", title: "Banc virtuel", what: "Le logiciel et le produit simulés ensemble (un module, un véhicule) : Logiciel › Banc HIL" },
  { id: "evk", n: 2, short: "EVK", title: "Le CPU seul", what: "Le kit du fabricant : les drivers, le temps d'exécution, le programme sur son vrai CPU (PIL)" },
  { id: "proto", n: 3, short: "Proto rev A", title: "La vraie carte", what: "Les cartes de la Table du labo, sur le rig : bring-up, puis les missions" },
  { id: "final", n: 4, short: "Finale", title: "Formal run", what: "Les PCBA gelées : la même suite, pour le crédit des essais" },
];
const TARGET_IDS = TARGETS.map((t) => t.id);

/* ---------- what is kept ---------- */
/** The settings of the rig, as kept : { target, off: Set, notes, shunt: { uohm, sure } | null, runs, real (the node boards of the table held for real on the rig ;
    null : all of them — the others are played by the RS-485 restbus) } */
export function rigState(project) {
  const h = (project && project.hilRig) || {};
  return { target: TARGET_IDS.includes(h.target) ? h.target : "proto", off: new Set(Array.isArray(h.off) ? h.off.filter((x) => typeof x === "string") : []),
    notes: h.notes && typeof h.notes === "object" ? { ...h.notes } : {}, shunt: h.shunt && Number.isFinite(+h.shunt.uohm) && +h.shunt.uohm > 0 ? { uohm: +h.shunt.uohm, sure: !!h.shunt.sure } : null,
    runs: h.runs && typeof h.runs === "object" ? h.runs : {}, real: Number.isFinite(+h.real) && +h.real >= 1 ? Math.round(+h.real) : null };
}
const keep = (project, S) => { const o = { target: S.target };
  if (S.off.size) o.off = [...S.off].sort(); const notes = Object.fromEntries(Object.entries(S.notes).filter(([, v]) => String(v || "").trim())); if (Object.keys(notes).length) o.notes = notes;
  if (S.shunt) o.shunt = S.shunt; if (S.real) o.real = S.real; if (Object.keys(S.runs).length) o.runs = S.runs; project.hilRig = o; return o; };
export const setTarget = (project, id) => { const S = rigState(project); if (TARGET_IDS.includes(id)) S.target = id; return keep(project, S); };
export function setChannelOn(project, keys, on) { const S = rigState(project); for (const k of keys) { if (on) S.off.delete(k); else S.off.add(k); } return keep(project, S); }
export const setNote = (project, key, text) => { const S = rigState(project); S.notes[key] = String(text || "").slice(0, 300); return keep(project, S); };
export const setShunt = (project, uohm, sure = true) => { const S = rigState(project); S.shunt = Number.isFinite(+uohm) && +uohm > 0 ? { uohm: +uohm, sure: !!sure } : null; return keep(project, S); };
export const putRuns = (project, runs) => { const S = rigState(project); S.runs = { ...S.runs, ...runs }; return keep(project, S); };
export const dropRuns = (project) => { const S = rigState(project); S.runs = {}; return keep(project, S); };
/** How many node boards of the table the rig holds for real (one node real and the others played by the restbus, as a rig is often built) ;
    null or more than the table holds : all of them. */
export const setReal = (project, n) => { const S = rigState(project); S.real = Number.isFinite(+n) && +n >= 1 ? Math.round(+n) : null; return keep(project, S); };

/* ---------- tracing a pin of a connector to the microcontroller ---------- */
const SUPPLY = /^(VDD\d?|VCC|VIO|VREF|AREF|VLOAD|VSQ|VISO|VIN|VOUT|GND\w*)$/;
const PASSIVE = /^(mcu|test|conn_\w+)$/;
const groundy = (n) => !n || n === "NC" || /^(GND|AGND|PGND|0V)/i.test(n);
/** The nets of the microcontroller a net of a connector reaches through the blocks of the board — signal pins only, never through a supply
    (a regulator, the coil supply of a switch), three blocks at most. → Set of nets */
export function mcuReach(board, start) {
  const mcu = new Set(mcuNets(board).map((x) => x.net)), live = ((board && board.blocks) || []).filter((bl) => !PASSIVE.test(bl.template || "")), uses = new Map();
  for (const bl of live) for (const n of new Set(Object.values(bl.connect || {}))) uses.set(n, (uses.get(n) || 0) + 1);
  const rail = (n) => (uses.get(n) || 0) >= 4;      // a supply rail (+12V, +3V3) feeds many blocks : the path does not go through it
  const seen = new Set(start), got = new Set(); let front = [...start].filter((n) => !groundy(n) && !rail(n));
  for (let depth = 0; depth < 3 && front.length; depth++) { const next = [];
    for (const bl of live) { const pins = Object.entries(bl.connect || {}).filter(([k, n]) => !SUPPLY.test(k) && !groundy(n));
      /* a net local to a block (« B12_RAW_A » : the wire of an encoder between its connector and its filter, inside its block) enters that block */
      if (!pins.some(([, n]) => front.includes(n)) && !front.some((n) => n.startsWith(`${bl.id}_`))) continue;
      for (const [, n] of pins) if (!seen.has(n)) { seen.add(n); if (mcu.has(n)) got.add(n); else if (!rail(n)) next.push(n); } }
    front = next; }
  for (const n of start) if (mcu.has(n) && !groundy(n) && !/^\+/.test(n)) got.add(n);
  return got;
}
const blockOn = (board, net, re) => ((board && board.blocks) || []).find((b) => re.test(b.template || "") && Object.values(b.connect || {}).includes(net)) || null;
const num = (v) => String(+(+v).toPrecision(3)).replace(".", ",");
const int = (v) => Math.round(+v || 0).toLocaleString("fr-CA");
/** The resistance of the shunt the block of the board was sized for (pcba/blocks_sense.js : the same formula), in µΩ — an example until entered. */
export function shuntExample(board) {
  const b = blockOn(board, "SHUNT_P", /^shunt$/) || ((board && board.blocks) || []).find((x) => x.template === "shunt"); if (!b) return null; const p = b.params || {};
  const bi = +p.bidir === 1 && +p.ext === 1, gain = +p.gain || 20, vdd = +p.vdd || 3.3, imax = +p.imax || 10;
  return { uohm: Math.round(eSeries((bi ? 0.45 : 0.9) * vdd / (gain * imax), "E24", "down") * 1e7) / 10, imax, gain, bidir: bi };
}

/* ---------- the rig ---------- */
const swOf = (project, design) => ((project && project.software) || []).find((d) => d.board === design) || null;
/** The rig, read from the Table du labo. → { ok, why, main, d, cpu, dut: [...], virtual, channels: [...], counts, all, kit, S (systemOf) } */
export function rigOf(project, o = {}) {
  const t = tableOf(project), empty = { ok: false, channels: [], dut: [], counts: count([]), all: count([]), virtual: 0 };
  if (!t.boards.length) return { ...empty, why: "Aucune carte sur la Table du labo : le rig se génère de la table. Posez-y les cartes du système." };
  const S = systemOf(project), d = ((project.software || []).find((x) => x.plant && x.board)) || null, main = (d && boardAt(project, d.board)) || (S && S.main) || boardAt(project, t.boards[0]);
  const cpu = d ? cpuOf(d) : null, st = rigState(project), ch = [], add = (c) => ch.push({ ...c, on: !st.off.has(c.key), note: st.notes[c.key] || "" });
  /* the node boards of the table held for real ; the copies after them are played by the restbus, like those the table lacks */
  const realN = S && S.nodes.length ? Math.max(1, Math.min(st.real || S.nodes.length, S.nodes.length)) : 0, held = new Set(S ? S.nodes.slice(realN) : []), onRig = (key) => !held.has(key);
  const objs = (design, nets) => { const sw = swOf(project, design), list = sw ? (sw.objects || []).filter((o) => !o.off && o.hw && nets.has(o.hw.net)) : []; return { sw: list.map((o) => ({ id: o.id, name: o.name })), fw: !!sw }; };
  const mk = (inst, b, design, ref, wires, extra = {}) => { const board = boardAt(project, b), nets = wires.map((w) => w.net), reach = mcuReach(board, nets), I = INSTRUMENTS[inst];
    add({ key: `${b}:${inst}@${ref}${extra.part ? `.${extra.part}` : ""}`, inst, nature: I.nature, board: b, design, ref, pins: wires.map((w) => w.pin), nets, n: 1, reach: [...reach].sort(), ...objs(design, reach), faults: I.faults, ...extra }); };
  /* the field devices of the table : one channel each — the contactor split in its coil (an output) and its auxiliary contact (a stimulus) */
  for (const f of fieldDevices(project).filter((x) => onRig(x.board))) { const board = boardAt(project, f.board), W = f.wires.map((w) => w.port), by = (re) => W.filter((p) => re.test(p.net)), v = (W.find((p) => p.volts) || {}).volts;
    if (f.id === "module") mk("module", f.board, f.design, f.ref, W, { range: `${num(v || 0)} V, suit le modèle 1.5D` });
    else if (f.id === "shunt") { const ex = shuntExample(board), r = st.shunt ? st.shunt.uohm : ex ? ex.uohm : null, imax = ex ? ex.imax : 0;
      mk("shunt", f.board, f.design, f.ref, W, { range: `± ${num(imax)} A${r ? ` · ${num(r)} µΩ · ± ${num(imax * r / 1000)} mV${st.shunt && st.shunt.sure ? "" : " (exemple, à confirmer)"}` : ""}`, example: !(st.shunt && st.shunt.sure), uohm: r, imax }); }
    else if (f.id === "vtap") mk("vout", f.board, f.design, f.ref, W, { range: `0 ou ${num(v || 0)} V, selon le contactor` });
    else if (f.id === "ntc") { const n = by(/^NTC\d+$/).length, bl = blockOn(board, (by(/^NTC\d+$/)[0] || {}).net, /^ntc$/), rp = bl && bl.params ? +bl.params.rp || 10 : 10;
      mk("ntc", f.board, f.design, f.ref, W, { n, range: `${n > 1 ? `${n} canaux · ` : ""}pull-up ${num(rp)} kΩ` }); }
    else if (f.id === "cells") mk("cells", f.board, f.design, f.ref, W, { range: `${num(v || 0)} V, canal isolé` });
    else if (f.id === "contactor") { const coil = by(/^CONTACTEUR_OUT$/), aux = by(/^(AUX_IN|\+12V)$/), bl = blockOn(board, "CONTACTEUR_OUT", /^load_switch$/), p = (bl && bl.params) || {}, din = blockOn(board, "AUX_IN", /^din$/);
      if (coil.length) mk("coil", f.board, f.design, f.ref, coil, { part: "coil", what: "Contactor", range: `${num(p.v || 12)} V · ${num(p.i || 1)} A` });
      if (aux.some((x) => x.net === "AUX_IN")) mk("aux", f.board, f.design, f.ref, aux, { part: "aux", what: "Contactor", range: `${num((din && din.params && din.params.vin) || 12)} V, seuil ${num((din && din.params && din.params.vmin) || 9)} V` }); }
    else if (f.id === "precharge") { const bl = blockOn(board, "PRECHARGE_OUT", /^load_switch$/), p = (bl && bl.params) || {}; mk("coil", f.board, f.design, f.ref, W, { what: "Precharge relay", range: `${num(p.v || 12)} V · ${num(p.i || 0.5)} A` }); }
    else if (f.id === "pyro") { const bl = blockOn(board, (by(/^PYRO_(OUT|P)$/)[0] || {}).net, /^squib$/), p = (bl && bl.params) || {}; mk("squib", f.board, f.design, f.ref, W, { range: `${num(p.r || 2)} Ω · tir ${num(p.ifire || 1.2)} A` }); }
    else if (f.id === "vehicle" || f.id === "orders") { const can = by(/^(CAN_H|CAN_L|GND_CISO)$/), lines = by(/^(WAKE|ENABLE|PRES|ACK)_IN$/), gnd = by(/^GND$/);
      if (can.length) mk("can", f.board, f.design, f.ref, can, { range: "CAN FD, véhicule et borne" });
      if (lines.length) { const din = blockOn(board, lines[0].net, /^din$/), p = (din && din.params) || {}; mk("dio", f.board, f.design, f.ref, [...lines, ...gnd], { n: lines.length, range: `${lines.length} lignes · 0 / ${num(p.vin || 12)} V, seuil ${num(p.vmin || 9)} V` }); } }
    else vehicleChannel(f, board, W, by, v, mk); }
  /* the lab supply : the 12 V the table feeds — the rig's own supply */
  for (const f of benchFeeds(project, fieldTaken(project)).filter((x) => onRig(x.board))) mk("psu12", f.board, baseOf(f.board), f.port.ref, [f.port, f.ground].filter(Boolean), { range: `${num(f.volts || 12)} V` });
  /* the chain : the cable of the table (no instrument), and the restbus that plays the nodes the bench lacks, on the out of the last one */
  let virtual = 0;
  if (S) { const cab = S.cables.filter((l) => /RS485|RS-485|_ISO$/i.test(l.A.net)), A = cab.map((l) => (l.A.board === S.nodes[0] ? l.B : l.A));
    const pl = (d && d.plant) || {}, relay = (d ? (d.objects || []).filter((o) => !o.off && [pl.vmax, pl.vmin, pl.temp, pl.lost, pl.bleed].includes(o.id)) : []).map((o) => ({ id: o.id, name: o.name }));
    if (A.length) { mk("chain", A[0].board, A[0].design, A[0].ref, A, { n: 0, range: `${int(FRAME.baud)} bd, round-robin`, to: S.nodes[0] }); Object.assign(ch[ch.length - 1], { sw: relay, fw: !!d }); }
    virtual = Math.max(0, S.n - S.nodes.length - S.out.length) + held.size;
    const last = S.nodes[(realN || S.nodes.length) - 1], thru = throughOf(S.node);
    if (virtual && last && thru) { const P = portsOf(S.node, last).filter((p) => p.ref === thru.out);
      const from = held.size ? realN + 1 : S.nodes.length + S.out.length + 1;
      mk("restbus", last, S.node.id, thru.out, P, { range: `frame 0x${FRAME.fn.toString(16)} · ${FRAME.bytes} octets · ${int(FRAME.baud)} bd · nœud #${from} à #${S.n}`, slots: [from, S.n] });
      Object.assign(ch[ch.length - 1], { sw: relay, fw: !!d }); } }
  /* one probe per board with a programming header : the link of the header, the CPU of its software */
  for (const id of t.boards.filter(onRig)) { const b = boardAt(project, id), P = portsOf(b, id).filter((p) => p.debug); if (!P.length) continue; const sw = swOf(project, b.id), c = sw ? cpuOf(sw) : null;
    const link = (b.parts || []).some((p) => /^J-SWD/i.test(p.comp || "")) ? "SWD" : (b.parts || []).some((p) => /^J-JTAG/i.test(p.comp || "")) ? "JTAG" : (c && c.debug) || "SWD";
    mk("probe", id, b.id, P[0].ref, P, { range: `${link}${c && c.tag ? ` · ${c.short || c.name}` : ""}`, link, cpu: c ? c.name : "" }); }
  if (o.missions) playsOf(ch, o.missions, d);
  const ok = ch.length > 0, dut = t.boards.filter(onRig).map((id) => { const b = boardAt(project, id); return { key: id, design: b.id, name: copyNo(id) > 1 ? `${b.name || b.id} #${copyNo(id)}` : b.name || b.id, rev: b.revision || "A", main: b.id === (main && main.id), fw: !!swOf(project, b.id) }; });
  const counts = count(ch.filter((c) => c.on)), node = S && S.node ? S.node.id : null, per = node && S.nodes[0] ? ch.filter((c) => c.board === S.nodes[0] && c.inst !== "restbus") : [];
  /* every node real : the channels of one node board, once per node ; no restbus */
  const rest = ch.filter((c) => c.on && !(node && baseOf(c.board) === node) && c.inst !== "restbus"), all = count([...rest, ...Array.from({ length: S ? S.n : 0 }, () => per.filter((c) => c.on)).flat()]);
  return { ok, why: ok ? "" : "La table n'a aucune broche vers un appareil, une alimentation ou une sonde.", main, d, cpu, kit: cpu ? loadChain(cpu).kit || "" : "", dut, virtual, S, channels: ch, counts, all, node,
    real: realN, onTable: S ? S.nodes.length : 0, virtualFrom: S ? (held.size ? realN + 1 : S.nodes.length + S.out.length + 1) : 0 };
}
/* the channels of the devices of a small vehicle (the Rover, v0.284.0) : the battery, the pulses to the ESC and the servo (and the BEC the ESC gives),
   the encoder, the distance sensor, the contacts, the link to the onboard computer and the current it draws — each range read from its block */
function vehicleChannel(f, board, W, by, v, mk) {
  const at = (re, net) => blockOn(board, net, re), P = (bl) => (bl && bl.params) || {};
  if (f.id === "battery2s") { const n = Math.max(1, Math.round((v || 7.4) / 3.7)); mk("battery", f.board, f.design, f.ref, W, { range: `${n}S · ${num(3 * n)} à ${num(4.2 * n)} V (3 à 4,2 V par élément, typique du Li-ion)` }); }
  else if (f.id === "esc" || f.id === "servo") { const sig = by(/_PWM$/), bec = by(/_BEC$/), gnd = by(/^GND$/), p = P(at(/^servo_out$/, (sig[0] || {}).net));
    mk("pwm", f.board, f.design, f.ref, f.id === "servo" ? [...sig, ...bec, ...gnd] : [...sig, ...gnd], { part: "pwm", what: f.id === "esc" ? "ESC" : "Steering servo", range: `1 à 2 ms · 50 Hz${f.id === "servo" && bec.length ? ` · le servo tire jusqu'à ${num(p.i || 1.5)} A du BEC` : ""}` });
    if (f.id === "esc" && bec.length) mk("bec", f.board, f.design, f.ref, bec, { part: "bec", what: "ESC", range: `${num((bec[0] && bec[0].volts) || p.vs || 6)} V · ${num(p.i || 1.5)} A` }); }
  else if (f.id === "encoder") { const ch = by(/_RAW_[ABZ]$/), raw = (by(/_RAW_A$/)[0] || {}).net || "", id = (/^(B\d+)_/.exec(raw) || [])[1];
    const p = P(at(/^encoder_in$/, raw) || ((board && board.blocks) || []).find((x) => x.id === id));      // its wires named on the board (« ENC_RAW_A », v0.286.0), or local to its block (« B13_RAW_A »)
    mk("encoder", f.board, f.design, f.ref, W, { n: ch.length, range: `A, B en quadrature${ch.some((x) => /_RAW_Z$/.test(x.net)) ? ", index Z" : ""} · collecteur ouvert, rappel à ${num(p.vdd || 3.3)} V` }); }
  else if (f.id === "distance") { const p = P(at(/^amp$/, "DIST_IN")); mk("analog", f.board, f.design, f.ref, W, { range: `0 à ${num(p.vdd || 3.3)} V · filtre ${num(p.fc || 100)} Hz` }); }
  else if (f.id === "estop_pwr") { const p = P(at(/^delay_off$/, (W.find((x) => /_IN$/.test(x.net)) || {}).net));
    mk("contact", f.board, f.design, f.ref, W, { what: "Emergency stop, power pole", range: `contact sec · NC · ${num(p.vin || 5)} V par la carte ; le rig l'ouvre avec le pôle lu` }); }
  else if (f.id === "esc_relay") { const p = P(at(/^delay_off$/, "ESC_RELAY"));
    mk("coil", f.board, f.design, f.ref, W, { what: "ESC power relay", range: `${num(p.vcoil || 5)} V · ${num((p.i || 0.08) * 1000)} mA · le rig mesure quand elle tombe : la temporisation de la carte (${num(p.delay || 400)} ms visés)` }); }
  else if (f.id === "bumper" || f.id === "estop") { const p = P(at(/^contact_in$/, (W.find((x) => /_IN$/.test(x.net)) || {}).net)); mk("contact", f.board, f.design, f.ref, W, { what: f.id === "estop" ? "Emergency stop" : "Bumper", range: `contact sec vers la masse · ${+p.nc === 0 ? "NO" : "NC"}` }); }
  else if (f.id === "computer") { const link = by(/^UART_(TX|RX)$/), pwr = by(/^\+5V$/), gnd = by(/^GND$/), p = P(at(/^buck$/, "+5V"));
    mk("uart", f.board, f.design, f.ref, [...link, ...gnd.slice(0, 1)], { part: "uart", range: "UART 3,3 V · une trame de 8 octets toutes les 50 ms (CRC-16) · l'ordinateur de bord, joué par le rig" });
    if (pwr.length) mk("eload", f.board, f.design, f.ref, [...pwr, ...gnd.slice(1)], { part: "load", what: "Onboard computer", n: 1, range: `5 V · ce que l'ordinateur de bord tire ; le rail en tient ${num(p.iout || 3)} A` }); }
}
/* THE FAULTS A MISSION ALREADY PLAYS (★ on the screen) : what the events of the missions of the Banc HIL put on the inputs the fault insertion unit
   reaches — the auxiliary contact left open or welded, the WAKE line at 0, the chain of the nodes silent, the cell emulator past a limit.
   missions : benchMissions (each its `p`) or the missions themselves. Sets `plays : { fault: [mission ids] }` on each channel. */
function playsOf(ch, missions, d) {
  const pl = (d && d.plant) || {}, M = missions.map((m) => m.p || m).filter((m) => !m.off), hit = (test) => M.filter((m) => (m.events || []).some(test)).map((m) => m.id);
  const set = (id, val) => (e) => e.set && Object.prototype.hasOwnProperty.call(e.set, id) && (val === undefined || e.set[id] === val), plant = (k) => (e) => e.plant && !!e.plant[k];
  const W = { aux: { open: hit(set("k_fb", "open")), welded: hit(set("k_fb", "closed")) }, restbus: { silent: hit(set(pl.lost, 1)), cut: hit(set(pl.lost, 1)) }, chain: { cut: hit(set(pl.lost, 1)) },
    cells: { over: hit(plant("cellHi")), under: hit(plant("cellLo")) }, dio: { stuck0: pl.wake ? hit(set(pl.wake, 0)) : [] },
    /* a vehicle's missions (sw/sw_vehicle_missions.js) : the link cut, a cell held low, a contact opened, the distance sensor and the encoder unplugged */
    uart: { timeout: hit((e) => e.plant && e.plant.link === 0), bad_crc: hit((e) => e.plant && e.plant.frame === "bad"), frozen: hit((e) => e.plant && e.plant.frame === "freeze") }, battery: { under: hit(plant("cellV")) }, contact: { open: hit((e) => e.plant && (!!e.plant.estop || !!e.plant.bump)) },
    analog: { open: hit((e) => e.plant && e.plant.dsens === 0) }, encoder: { open: hit((e) => e.plant && e.plant.enc === 0) } };
  for (const c of ch) { const w = W[c.inst] || {}; c.plays = Object.fromEntries(c.faults.map((f) => [f, c.inst === "dio" && !c.nets.includes("WAKE_IN") ? [] : w[f] || []])); }
}
function count(list) { const c = { stimulus: 0, output: 0, bus: 0, debug: 0 }; for (const x of list) c[x.nature] += x.n; return c; }
/** The channels by nature, in the order a rig is read. */
export const byNature = (channels) => Object.keys(NATURES).map((k) => ({ nature: k, ...NATURES[k], list: channels.filter((c) => c.nature === k) })).filter((g) => g.list.length);
/** How a channel is named : its instrument, its board and its pins. */
export const channelName = (c) => `${INSTRUMENTS[c.inst].en}${c.n > 1 ? ` ×${c.n}` : ""}${c.what ? ` · ${c.what}` : ""}`;
export const pinsText = (c) => { const by = new Map(); for (const p of c.pins) { const [r, n] = p.split("."); if (!by.has(r)) by.set(r, []); by.get(r).push(n); } return [...by].map(([r, n]) => `${r}.${n.sort((a, b) => a.localeCompare(b, "en", { numeric: true })).join(", ")}`).join(" · "); };
export const boardName = (key) => (copyNo(key) > 1 ? `${baseOf(key)} #${copyNo(key)}` : key);

/** Where each target stands. runs : the verdicts kept (pcba/hil_runs.js) ; C : the last campaign of the Banc HIL, if any. → [{ ...target, state, text }] */
export function targetStates(project, rig, C = null) {
  const runs = Object.values(rigState(project).runs), on = (id) => runs.filter((r) => r.target === id).length;
  const frozen = rig.dut.length && rig.dut.every((b) => { try { const r = lastRelease(project, `board:${b.design}`); return r && (r.state === "released" || r.state === "frozen" || !r.state); } catch (e) { return false; } });
  return TARGETS.map((t) => { const n = on(t.id);
    if (t.id === "sil") return { ...t, state: C ? "done" : rig.d ? "ready" : "none", text: C ? `${C.profiles.length} missions jouées` : rig.d ? "à jouer au Banc HIL" : "aucun logiciel avec son module" };
    if (t.id === "evk") return { ...t, state: n ? "done" : "todo", text: n ? `${n} relevé${n > 1 ? "s" : ""} lu${n > 1 ? "s" : ""}` : rig.kit ? `kit ${rig.kit}` : "le kit du CPU" };
    if (t.id === "proto") return { ...t, state: n ? "done" : "todo", text: n ? `${n} relevé${n > 1 ? "s" : ""} lu${n > 1 ? "s" : ""}` : `${rig.dut.length} carte${rig.dut.length > 1 ? "s" : ""}, rev ${[...new Set(rig.dut.map((b) => b.rev))].join(", ")}` };
    return { ...t, state: n ? "done" : frozen ? "todo" : "none", text: n ? `${n} relevé${n > 1 ? "s" : ""} lu${n > 1 ? "s" : ""}` : frozen ? "révisions gelées" : "aucune révision gelée" }; });
}

/** What the guide says of the rig : what is to enter, what to check, what the software does not do yet. → [{ level, text }] */
export function rigIssues(project, rig = rigOf(project)) {
  if (!rig.ok) return [{ level: "todo", text: rig.why }];
  const out = [], st = rigState(project), sh = rig.channels.find((c) => c.inst === "shunt");
  if (sh && sh.example) out.push({ level: "todo", text: `La valeur du shunt hors carte (${num(sh.uohm)} µΩ, calculée d'après le bloc de la carte) est un exemple : entrez celle du shunt réel, ou confirmez-la — le shunt emulator en tire ses millivolts.` });
  for (const c of rig.channels.filter((x) => (x.nature === "output" || x.inst === "can") && x.fw && !x.sw.length)) out.push({ level: "tip", text: `${c.what || INSTRUMENTS[c.inst].en} (${boardName(c.board)} ${pinsText(c)}) : la carte le commande par ${c.reach.join(", ") || "une broche"}, mais aucun bloc du logiciel ne le fait encore — ${c.inst === "can" ? "le rig jouera le véhicule et la borne, le logiciel n'écrira ni ne lira la trame" : "le rig le chargera, le logiciel ne le commandera pas"}.` });
  const d = rig.d, reached = new Set(rig.channels.flatMap((c) => c.reach)), hidden = d ? (d.objects || []).filter((o) => !o.off && o.hw && o.hw.net && o.hw.board === d.board && !reached.has(o.hw.net)) : [];
  if (hidden.length) out.push({ level: "warn", text: `${hidden.map((o) => o.name.split(/ [—–-] /)[0]).join(", ")} : le logiciel ${hidden.length > 1 ? "les" : "le"} commande, mais aucun fil ne sort de la carte — le rig ${hidden.length > 1 ? "les" : "le"} lit par la debug probe (variables en run-time) ou par un light sensor posé sur la carte.` });
  if (rig.main && rig.cpu) for (const p of cpuBoardProblems(rig.main, rig.cpu)) out.push({ level: "error", text: p.text });
  if (rig.virtual) out.push({ level: "tip", text: `${rig.virtual} nœud${rig.virtual > 1 ? "s" : ""} de la daisy chain ne ${rig.virtual > 1 ? "sont" : "est"} pas sur la table : le RS-485 restbus ${rig.virtual > 1 ? "les" : "le"} joue. Avec les ${rig.S.n} réels, le rig demande ${rig.all.stimulus} stimuli et ${rig.all.debug} probes, sans restbus.` });
  const bare = rig.channels.filter((c) => c.on && c.plays).flatMap((c) => c.faults.filter((f) => !c.plays[f].length).map((f) => `${channelName(c)} : ${FAULTS[f].en}`));
  if (bare.length) out.push({ level: "tip", text: `${bare.length} faute${bare.length > 1 ? "s" : ""} de la fault insertion qu'aucune mission ne joue encore (${bare.slice(0, 4).join(" ; ")}${bare.length > 4 ? "…" : ""}) : une mission « Malfunction » à écrire dans les exigences. ★ : celles qu'une mission joue déjà.` });
  const nofw = rig.dut.filter((b) => !b.fw); if (nofw.length) out.push({ level: "tip", text: `Le firmware de ${[...new Set(nofw.map((b) => b.design))].join(", ")} n'est pas encore dans l'outil : sa probe chargera le programme écrit ailleurs.` });
  const off = rig.channels.filter((c) => !c.on); if (off.length) out.push({ level: "warn", text: `${off.length} channel${off.length > 1 ? "s" : ""} à Off (${off.map((c) => channelName(c)).join(" ; ")}) : non câblé${off.length > 1 ? "s" : ""} sur le rig, le logiciel y lit un fil ouvert.` });
  if (st.target === "final" && targetStates(project, rig).find((t) => t.id === "final").state === "none") out.push({ level: "warn", text: "La cible est la PCBA finale, mais aucune carte de la table n'a de révision gelée : gelez-les (Produit › Révisions) avant le formal run." });
  return out;
}

/** What the report says of the rig. → null when the table holds nothing to wire */
export function rigSummary(project) {
  const R = rigOf(project); if (!R.ok) return null; const S = rigState(project), runs = Object.values(S.runs);
  return { counts: R.counts, all: R.all, virtual: R.virtual, n: R.S ? R.S.n : 0, dut: R.dut, target: TARGETS.find((t) => t.id === S.target), runs: runs.length, ok: runs.filter((r) => r.ok).length, off: R.channels.filter((c) => !c.on).length };
}

/* ---------- files ---------- */
const cell = (x) => { const s = String(x ?? ""); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (rows) => `${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
const swText = (c) => (c.sw.length ? c.sw.map((o) => o.id).join(" ") : c.fw ? (c.reach.length ? `${c.reach.join(" ")} (aucun bloc logiciel)` : "-") : "firmware pas dans l'outil");
/** The rig spec : one line per channel — what to buy or build. */
export function rigSpecCsv(rig) {
  return csv([["nature", "channel", "instrument", "instrument (fr)", "board", "pins", "nets", "range", "fault insertion", "software", "wired", "note"],
    ...rig.channels.map((c) => [NATURES[c.nature].en, c.key, channelName(c), INSTRUMENTS[c.inst].fr, boardName(c.board), pinsText(c), c.nets.join(" "), c.range || "", c.faults.map((f) => FAULTS[f].en).join(" ; "), swText(c), c.on ? "on" : "off", c.note])]);
}
/** The wiring list : one line per wire, harness by harness (a connector of a board). → [{ harness, board, ref, rows: [{ pin, net, to, fiu }] }] */
export function wiringOf(rig) {
  const by = new Map();
  for (const c of rig.channels.filter((x) => x.on)) c.pins.forEach((pin, i) => { const h = `${c.board}:${pin.split(".")[0]}`; if (!by.has(h)) by.set(h, { harness: h, board: c.board, ref: pin.split(".")[0], rows: [] });
    by.get(h).rows.push({ pin, net: c.nets[i], to: INSTRUMENTS[c.inst].cable ? `${boardName(c.to)} (câble de la Table)` : `${INSTRUMENTS[c.inst].en}${c.n > 1 ? `, canal ${i + 1}` : ""}`, fiu: c.faults.length > 0 && !/^GND/.test(c.nets[i]), channel: c.key }); });
  return [...by.values()].map((h) => ({ ...h, rows: h.rows.sort((a, b) => a.pin.localeCompare(b.pin, "en", { numeric: true })) })).sort((a, b) => a.harness.localeCompare(b.harness, "en", { numeric: true }));
}
export const wiringCsv = (rig) => csv([["harness", "board", "pin", "net", "goes to", "through the FIU", "channel"], ...wiringOf(rig).flatMap((h) => h.rows.map((r) => [h.harness, boardName(h.board), r.pin, r.net, r.to, r.fiu ? "yes" : "no", r.channel]))]);
/** The wiring list as a document (core/pdfdoc.js) : one section per harness. */
export function wiringDoc(rig, project, o = {}) {
  const H = wiringOf(rig), name = (project && project.name) || "projet";
  return { title: `Wiring list du HIL rig — ${name}`, subtitle: "HIL rig wiring list", subject: "Liste de câblage du HIL rig", kind: "Liste de câblage", date: o.date || new Date(0), reference: `HIL-${(rig.main && rig.main.id) || "RIG"}`,
    blocks: [{ type: "p", text: `Généré de la Table du labo : ${rig.dut.map((b) => `${b.name} (rev ${b.rev})`).join(", ")}${rig.virtual ? ` ; ${rig.virtual} nœud${rig.virtual > 1 ? "s" : ""} joué${rig.virtual > 1 ? "s" : ""} par le RS-485 restbus` : ""}. Chaque fil marqué « FIU » passe par un relais de la fault insertion unit, en série. Ce document décrit un rig de PRINCIPE : les instruments réels, leurs références et leurs bornes sont ceux du laboratoire.` },
      { type: "table", head: ["Nature", "Channels", "Avec tous les nœuds réels"], widths: [30, 35, 35], rows: Object.keys(NATURES).map((k) => [NATURES[k].fr, String(rig.counts[k]), String(rig.all[k])]) },
      ...H.flatMap((h) => [{ type: "h2", text: `${boardName(h.board)} · ${h.ref}` }, { type: "table", head: ["Broche", "Net", "Va à", "FIU"], widths: [14, 26, 48, 12], rows: h.rows.map((r) => [r.pin, r.net, r.to, r.fiu ? "oui" : "—"]) }])] };
}
