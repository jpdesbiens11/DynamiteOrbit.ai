/* DynamiteOrbit.ai — Labo, THE TWO BOARDS AT WORK on the table (JP, 27 novembre 2026 : « 2 pcb types that speak to each other when powered with
   12 V and do all functions related to HW » ; choix par menu : « Les 2 cartes en marche » — une alimentation 12 V sur la carte principale, les
   cartes de cell block reliées par la daisy chain, les frames du round-robin simulées slot par slot, chaque fonction HW exercée).
   What runs together, and from where :
     the POWER PATH of each board is read from its blocks (input protection, diode-OR, buck, LDO, isolated DC-DC : railsOf) — the main lives on
       the module or on the 12 V, the bus side of the node boards on what the main gives them through the daisy chain cables (systemPower) ;
     the ROUND-ROBIN is timed from the frame each node board sends (blockFrame : RTU framing of sw/rs485_link.js, its CRC, its silences) — node 1
       opens the cycle, each node transmits after the frame before it and its silence (roundRobin) ;
     what each frame CARRIES comes from the module on the bench of the software (sw/sw_pack.js : each cell block voltage, the balancing of each
       block, ONE temperature for the module — said) ;
     what the main board DOES — contactor, lamps, current, voltages, energy counting, the commands of the vehicle — is the software of the
       main board run against that module (sw/sw_live.js), each output read on the net and the pin of the board it drives (hwFunctions).
   The frame layout, the baud rate and the period are EXAMPLES, to confirm ; the RS-485 electrical layer is tried block by block in the Labo of a
   board ; the firmware of the node board is not drawn (one software per project). Pure.
   SEVERAL NODE BOARDS (the node boards in a row, like the cell blocks of the module) : the nodes are the COPIES of the node board on the table
   (pcba/lab_table.js), in the order of the daisy chain from the main — slot 1 is the copy cabled to the main, slot 2 the one cabled to it, and
   so on. A copy the chain no longer reaches (a cable at Off) is silent, and the main misses its frame : timeout. When the bus counts more nodes
   than the table holds, the others run as VIRTUAL copies, said. */

import { rtuFrame, frameTime, silences } from "../sw/rs485_link.js";
import { tableOf, tableLinks, boardAt, baseOf, copyNo, copiesOf, throughOf, portsOf } from "./lab_table.js";
import { KINDS, cfgOf } from "../sw/sw_objects.js";
import { physText, shownUnit } from "../sw/sw_units.js";

/* the frame of a node (example) : slot address, a user-defined function code of the RTU framing, the cell block voltage (mV), the NTCs of the
   block (`ntc` of them, 0.1 °C), flags (bit 0 : balancing ON), CRC-16 — `bytes` bytes */
export const FRAME = { fn: 0x41, bytes: 23, ntc: 8, baud: 115200, period: 100, turn: 0.1, what: "adresse = slot · fonction 0x41 · cell block voltage (mV, 2 octets) · les NTC du bloc (0,1 °C, 2 octets chacune) · flags (bit 0 : balancing ON) · CRC-16" };
/* what feeds what in a power path : the input ports, the output ports of each power block */
const IO = { input_protection: [["IN"], ["OUT"]], tap_fuse: [["IN"], ["OUT"]], power_or: [["SRC_A", "SRC_B"], ["OUT"]], buck: [["VIN"], ["VOUT"]], ldo: [["VIN"], ["VOUT"]], boost: [["VIN"], ["VOUT"]], dcdc_iso: [["VIN"], ["VISO"]] };

/** The rails a board has, given the nets that are fed from outside. → { on: Set(net), steps: [{ block, template, from, to }] } */
export function railsOf(board, present) {
  const on = new Set(present), steps = [];
  for (let changed = true; changed;) { changed = false;
    for (const x of (board && board.blocks) || []) { const io = IO[x.template], c = x.connect || {}; if (!io || !io[0].some((k) => on.has(c[k]))) continue;
      for (const k of io[1]) if (c[k] && !on.has(c[k])) { on.add(c[k]); steps.push({ block: x.id, template: x.template, from: io[0].map((q) => c[q]).filter((n) => on.has(n)), to: c[k] }); changed = true; } } }
  return { on, steps };
}
const other = (l, id) => (l.A.board === id ? l.B : l.A), mine = (l, id) => (l.A.board === id ? l.A : l.B), key = (net) => String(net || "").replace(/^\+/, "").toUpperCase();

/** The two kinds of boards on the table : the MAIN (the one that feeds the bus side of the others through a cable) and the NODE it listens to,
    with how many nodes its bus counts, and the copies of the node in the order of the chain.
    → { main, node, n, nodes: [keys reached, slot 1 first], out: [keys on the table the chain does not reach], virtual (slots with no board),
        declared (nodes of the bus but the main), cables (main ↔ first node) } | null */
export function systemOf(project) {
  const t = tableOf(project), live = tableLinks(project).filter((l) => l.on !== false && l.ok && l.A && l.B), at = (k) => boardAt(project, k);
  const bus = live.filter((l) => /RS485|RS-485/i.test(l.A.net)); if (!bus.length) return null;
  const keys = [...new Set(bus.flatMap((l) => [l.A.board, l.B.board]))].filter((k) => t.boards.includes(k) && at(k));
  const feeds = (k) => (at(k).blocks || []).some((x) => x.template === "dcdc_iso" && live.some((l) => (l.A.board === k || l.B.board === k) && mine(l, k).net === (x.connect || {}).VISO));
  const mainKey = keys.find(feeds); if (!mainKey) return null;
  const near = (k) => [...new Set(bus.map((l) => (l.A.board === k ? l.B.board : l.B.board === k ? l.A.board : null)).filter((o) => o && t.boards.includes(o)))].sort((a, b) => copyNo(a) - copyNo(b));
  const first = near(mainKey).find((k) => baseOf(k) !== baseOf(mainKey)); if (!first) return null;
  const main = at(mainKey), node = at(first), thru = throughOf(node);
  /* a hop of the chain holds when EVERY wire of the node's bus connector is cabled and On — A and B, the supply of the bus side, its ground :
     one wire missing and the boards after it are silent */
  const want = thru ? portsOf(node).filter((p) => p.ref === thru.in).map((p) => key(p.net)) : ["RS485_A", "RS485_B"];
  const holds = (a, b) => { const got = new Set(live.filter((l) => (l.A.board === a && l.B.board === b) || (l.A.board === b && l.B.board === a)).map((l) => key(l.A.net))); return want.every((w) => got.has(w)); };
  /* the chain, from the main, one hop at a time */
  const order = [], seen = new Set([mainKey]); let front = [mainKey];
  while (front.length) { const next = []; for (const k of front) for (const o of near(k)) if (!seen.has(o) && baseOf(o) === node.id && holds(k, o)) { seen.add(o); order.push(o); next.push(o); } front = next; }
  const nodes = order, out = copiesOf(project, node.id).filter((k) => !nodes.includes(k));
  if (!nodes.length && !out.length) return null;
  const rs = (main.blocks || []).find((x) => x.template === "rs485"), declared = Math.max(1, Number((rs && rs.params && rs.params.nodes) || 2) - 1), n = Math.max(declared, nodes.length + out.length);
  return { main, node, n, nodes, out, virtual: n - nodes.length - out.length, declared, cables: live.filter((l) => [l.A.board, l.B.board].includes(mainKey) && [l.A.board, l.B.board].includes(first)) };
}
/** What each slot of the round-robin is : a board of the chain, a board the chain no longer reaches (silent), or a virtual copy (no board on the
    table : it runs as the bus counts it). → [{ slot, key, kind: "board" | "out" | "virtual" }] */
export function chainSlots(S) {
  if (!S) return []; const out = [];
  for (let k = 1; k <= S.n; k++) { const i = k - 1, j = i - S.nodes.length; out.push(i < S.nodes.length ? { slot: k, key: S.nodes[i], kind: "board" } : j < S.out.length ? { slot: k, key: S.out[j], kind: "out" } : { slot: k, key: "", kind: "virtual" }); }
  return out;
}
/** The guide of the system : the bus counts more nodes than the table holds — the others run as virtual copies. → [{ level, text, fix? }] */
export function systemIssues(project) {
  const S = systemOf(project); if (!S) return []; const real = S.nodes.length + S.out.length, list = [];
  if (S.virtual > 0) list.push({ level: "tip", text: `Le bus de ${S.main.id} compte ${S.n} ${S.node.id} ; la table en porte ${real} : ${S.virtual > 1 ? `les ${S.virtual} autres tournent` : "l'autre tourne"} en copie${S.virtual > 1 ? "s" : ""} virtuelle${S.virtual > 1 ? "s" : ""}. « Compléter la daisy chain » pose les cartes qui manquent, câblées en chaîne.`, chain: { board: S.node.id, n: S.n } });
  if (S.out.length) list.push({ level: "warn", text: `${S.out.map((k) => k.replace("#", " #")).join(", ")} : sur la table, hors de la daisy chain (un câble à Off ou retiré) — silent ; la carte principale manque ${S.out.length > 1 ? "leurs frames" : "sa frame"} : timeout.` });
  return list;
}
/** Where each board takes its power : the main from its power connectors (the one near 12 V when the 12 V is there, the other — the module —
    when the module is), the node from its own cell block and from what the main gives it on a cable. → { main, node, bus, v12, own, brought } */
export function systemPower(S, { v12 = true, module = true } = {}) {
  /* where power comes in : a power connector, or a protected tap on a bar of the module (tap_fuse, its fused series resistor : the voltage of
     the module may come in that way) */
  const entries = (S.main.blocks || []).filter((x) => x.template === "conn_power" || (x.template === "tap_fuse" && Number((x.params || {}).i) >= 0.01))
    .map((x) => ({ net: (x.connect || {})[x.template === "tap_fuse" ? "IN" : "VIN"], v: Number((x.params || {}).v) || 0 }));
  const M = railsOf(S.main, entries.filter((e) => (Math.abs(e.v - 12) <= 4 ? v12 : module)).map((e) => e.net));
  const brought = S.cables.filter((l) => l.kind === "power" && M.on.has(mine(l, S.main.id).net)).map((l) => other(l, S.main.id).net);
  const cabled = new Set(S.cables.map((l) => other(l, S.main.id).net));
  const own = [...new Set((S.node.parts || []).length ? portNets(S.node).filter((n) => !cabled.has(n.net) && n.kind === "power").map((n) => n.net) : [])];
  const N = railsOf(S.node, [...own, ...brought]);
  return { main: M, node: N, bus: brought.length > 0, v12, module, own, brought };
}
/* the power nets that come in by a connector that is not a programming header */
const portNets = (b) => { const conn = new Set((b.parts || []).filter((p) => /^J\d/.test(p.ref || "")).map((p) => p.ref)), dbg = new Set((b.nets || []).filter((n) => /^(SWDIO|SWCLK)$/i.test(n.name)).flatMap((n) => n.pins.map((x) => String(x).split(".")[0])));
  return (b.nets || []).filter((n) => n.pins.some((x) => { const r = String(x).split(".")[0]; return conn.has(r) && !dbg.has(r); })).map((n) => ({ net: n.name, kind: n.class === "power" ? "power" : n.class === "ground" ? "ground" : "signal" })); };

/** The frame node `slot` (1…n) sends : its readings, in the units it keeps. → bytes */
export function blockFrame(slot, { mv, ntc, bleed }) {
  const u16 = (v) => { const x = Math.max(0, Math.min(65535, Math.round(v))); return [(x >> 8) & 255, x & 255]; }, i16 = (v) => u16(Math.round(v) & 0xffff);
  return rtuFrame(slot, FRAME.fn, [...u16(mv), ...ntc.flatMap(i16), bleed ? 1 : 0]);
}
/** The cycle of the round-robin : node 1 opens it, each node transmits once the frame before it has ended and its silence (t3,5) has passed,
    plus the turnaround of its transceiver. Times in ms. → { slots: [{ slot, t0, t1 }], frame, gap, cycle, period, fits, baud } */
export function roundRobin(n, { baud = FRAME.baud, period = FRAME.period, turn = FRAME.turn, bytes = FRAME.bytes } = {}) {
  const frame = frameTime(bytes, baud) * 1000, gap = silences(baud).t35 * 1000 + turn, slots = []; let t = 0;
  for (let k = 1; k <= n; k++) { slots.push({ slot: k, t0: t, t1: t + frame }); t += frame + gap; }
  const cycle = t - turn; return { slots, frame, gap, cycle, period, fits: cycle <= period, baud };
}
/** What each node board reads now, from the module on the bench : its cell block voltage, its NTCs (FRAME.ntc ; the module has one thermal
    node per cell block — the 1.5D model of the bench, sw/sw_pack_model.js — : the probes of a node carry it ; a module with one temperature
    gives it to all), its balancing. → [{ slot, mv, ntc, bleed }] */
export function nodeReadings(plant, n) {
  const v = (plant && plant.v) || [], tk = (plant && plant.th && plant.th.tk) || [], t0 = (plant && plant.temp) ?? 25;
  return Array.from({ length: n }, (_, k) => ({ slot: k + 1, mv: Math.round((v[k] ?? 0) * 1000), ntc: new Array(FRAME.ntc).fill(Math.round((tk[k] ?? t0) * 10)), bleed: !!(plant && plant.bleed && plant.bleed[k]) }));
}
/** The two bench inputs the boards set by themselves : WAKE (the 12 V) and the silence of the round-robin (no bus side, or a chain cut — the
    button, or a node board the chain no longer reaches). */
export const benchFromBoards = (power, cut = false) => ({ wake: power.v12 ? 1 : 0, lost: !power.bus || cut ? 1 : 0 });

/** Every hardware function of the main board, exercised : each pin of its software on its net, under the function of the board that carries it,
    with its value now. design : the software of the main board ; last : the ports of its live run. → [{ fn, name, items: [{ id, name, net, pin, dir, on, text }] }] */
export function hwFunctions(main, design, last = {}) {
  const objs = ((design && design.objects) || []).filter((o) => !o.off && KINDS[o.kind]), W = (design && design.wires) || [], O = Object.fromEntries(objs.map((o) => [o.id, o]));
  const top = (f) => String(f || "").split(".")[0], fnName = Object.fromEntries(((main && main.functions) || []).filter((f) => !f.parent).map((f) => [f.id, f.name])), groups = new Map();
  const blockOf = (net) => ((main && main.blocks) || []).find((x) => Object.values(x.connect || {}).includes(net));
  for (const o of objs.filter((x) => KINDS[x.kind].pin && ((x.hw && x.hw.board === main.id) || x.bench))) {
    const K = KINDS[o.kind], fn = K.pin === "uart" ? "uart" : o.hw ? top((blockOf(o.hw.net) || {}).function) : o.station ? "station" : o.via === "uart" ? "uart" : "frames", dir = K.pin;      // via : the link a value of the bench comes by (the Rover's onboard computer)      // what the station drives itself : asked by the CAN FD
    let text = "", on = null;
    if (dir === "ain") { const w = W.find((x) => x.from === `${o.id}.counts`), m = w ? O[w.to.split(".")[0]] : null; const c = m ? cfgOf(m) : null, v = m ? last[`${m.id}.value`] : last[`${o.id}.counts`];
      text = m && Number.isFinite(v) ? `${physText(v, c.unit, false)} ${shownUnit(c.unit)}` : Number.isFinite(v) ? `${v} comptes` : "—"; }
    else if (dir === "uart") { const v = last[`${o.id}.ok`]; on = v ? 1 : 0; text = on ? `trames bonnes${last[`${o.id}.bad`] ? ` · ${last[`${o.id}.bad`]} refusée(s)` : ""}` : "liaison perdue"; }      // « Communiquer » (v0.286.0)
    else if (dir === "imu") { const v = last[`${o.id}.rate`]; text = Number.isFinite(v) ? `${(v / 1000).toFixed(1).replace(".", ",")} °/s` : "—"; }
    else if (dir === "pwm" || dir === "qei") { const v = last[`${o.id}.${dir === "pwm" ? "pulse" : "speed"}`]; text = Number.isFinite(v) ? physText(v, dir === "pwm" ? "µs" : "mm/s") : "—"; }
    else { const v = last[`${o.id}.level`]; on = v ? 1 : 0; text = on ? "1" : "0"; }
    if (!groups.has(fn)) groups.set(fn, { fn, name: fn === "frames" ? "Dit par les cartes de cell block, dans leurs frames" : fn === "uart" ? "Dit par l'ordinateur de bord, dans ses trames (UART : battement de cœur, consignes, CRC)" : fn === "station" ? "Demandé à la borne de recharge, par le CAN FD" : fnName[fn] || "Autre", items: [] });
    groups.get(fn).items.push({ id: o.id, name: o.name, net: o.hw ? [o.hw.net, ...(o.hw.also || [])].join(", ") : "", pin: o.hw ? o.hw.pin : "", dir, on, text, device: o.device || "" });      // an encoder's timer : its three nets
  }
  const rank = (g) => (g.fn === "frames" || g.fn === "uart" ? 2 : g.fn === "station" ? 1 : 0);
  return [...groups.values()].sort((a, b) => rank(a) - rank(b) || a.fn.localeCompare(b.fn, "en", { numeric: true }));
}
/** What this view does not simulate, said on the screen. */
export const SYSTEM_GAPS = [
  "Le firmware des cartes de cell block n'est pas dessiné (un logiciel par projet) : le round-robin et la règle de balancing tournent ici et dans le module simulé.",
  "Les NTC d'une carte de cell block portent la même température : le module simulé a un nœud thermique par cell block (modèle 1.5D du Banc HIL), pas un par cell.",
  "Les frames des cartes de cell block ne nourrissent pas encore le logiciel : la carte principale lit la plus haute et la plus basse tension et la plus haute température du module simulé ; un nœud hors de la daisy chain la met en timeout.",
  "La couche électrique RS-485 (niveaux, terminaison, polarisation) s'essaie bloc par bloc dans le Labo d'une carte ; ici, les frames et leur timing.",
  "La frame CAN FD vers le véhicule, la précharge et le pyrofusible : leurs blocs logiciels sont à venir.",
  "Frame, baud rate et période : des exemples, à confirmer avec le projet.",
  "La broadcast frame du balancing target, que la carte principale envoie après le round-robin, n'est pas encore dans le cycle chronométré ici : le module simulé applique la consigne, la vue montre le balancing que chaque nœud annonce dans sa frame.",
];
