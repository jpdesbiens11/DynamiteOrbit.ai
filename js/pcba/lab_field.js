/* DynamiteOrbit.ai — the table of the lab, step 2 of the bench of the pack (JP, 28 novembre 2026 : « brancher les sensors et actuateurs et rouler
   les profiles de mission » ; par menu : « En étapes, maquette d'abord », ordre 1 → 2 → 3). The FIELD DEVICES of the system — what a connector
   of a board goes to when it does not go to another board :
   the shunt of the return busbar, the voltage tap after the contactor, an NTC, the contactor (its coil and its auxiliary contact), the precharge
   relay, the squib of the pyrofuse, the module itself (B+), the harness of the vehicle or the charging station (CAN FD and its 12 V lines), the
   cell block of a node board and its NTC on a flex. They are READ from the connectors of the boards on the table : a device is a family of nets
   on one connector (SHUNT_P and SHUNT_N, CONTACTEUR_OUT and AUX_IN…) ; each of its wires goes to its pin — wired at once, as the system is built.
   A wire is On or Off : Off, it is UNPLUGGED, and « En marche » feeds the software what an unplugged wire gives (fieldForce) — the fault
   insertion of the bench, done by hand. Kept in the project : only the wires that are Off (`labTable.fieldOff`). Pure.
   The usage followed : the wiring of a system test bench — the device, its connector, its wires to the pins of the board. */

import { tableOf, portsOf, boardAt, baseOf, copyNo, throughOf, benchFeeds } from "./lab_table.js";

/* a device : the nets it needs on ONE connector (all of `need`), the ones it may take with them (`may` : one pin each), what it is and what it does */
export const FIELD = [
  { id: "shunt", name: "Shunt", en: "Current shunt", fr: "shunt de mesure du courant", kind: "sensor", icon: "shunt", need: [/^SHUNT_P$/, /^SHUNT_N$/], may: [], says: "Un courant de puissance lu sur deux fils Kelvin — celui d'un module, celui du moteur d'un véhicule." },
  /* the second pole of the Rover's emergency stop and the coil of the relay that feeds its ESC (v0.286.0 : « freiner, puis couper ») */
  { id: "estop_pwr", name: "Emergency stop, power pole", en: "Emergency stop button, power pole (NC)", fr: "arrêt d'urgence, pôle de coupure", kind: "sensor", icon: "estop", need: [/^ESTOP_PWR_IN$/], may: [/^ESTOP_PWR_FEED$/],
    says: "Le second pôle normalement fermé de l'arrêt d'urgence : la carte le nourrit (son 5 V, par un fusible réarmable) et en tient la temporisation de la coupure de l'ESC.", open: { says: "Pôle de coupure débranché : il est ouvert — la temporisation de la carte lâche le relais de l'ESC quelques dixièmes de seconde plus tard, comme un arrêt d'urgence. Le logiciel ne le lit pas : il ne freine pas, l'ESC s'arrête en roue libre." } },
  { id: "esc_relay", name: "ESC power relay", en: "ESC power relay (coil)", fr: "relais d'alimentation de l'ESC", kind: "actuator", icon: "relay", need: [/^ESC_RELAY$/], may: [/^\+\dV\d?$/],
    says: "Le relais qui alimente l'ESC depuis la batterie, dans le faisceau : la carte en tient la bobine tant que le pôle de coupure est fermé.", open: { says: "Bobine du relais débranchée : le relais tombe — l'ESC n'est plus alimenté, le véhicule s'arrête en roue libre ; le logiciel ne le voit pas." } },
  { id: "vtap", name: "Output voltage tap", en: "Output voltage tap", fr: "prise de tension de sortie", kind: "sensor", icon: "probe", need: [/^VOUT_(TAP|RAW)$/], may: [], says: "La tension après le contactor." },
  { id: "cells", name: "Cell block", en: "Cell block", fr: "bloc de cellules en parallèle", kind: "source", icon: "battery", need: [/^\+\dV\d(_TAP)?$/], may: [/^GND$/, /^VCELL(_TAP)?$/], says: "Les cells en parallèle sous la carte : elle en vit et en mesure la tension." },
  { id: "ntc", name: "NTC", en: "NTC thermistor", fr: "thermistance CTN", kind: "sensor", icon: "thermal", need: [/^NTC\d+$/], may: [/^GND$/], says: "Une température, lue par une résistance qui baisse quand elle chauffe." },
  { id: "contactor", name: "Contactor", en: "Contactor", fr: "contacteur de puissance", kind: "actuator", icon: "contactor", need: [/^CONTACTEUR_OUT$/], may: [/^AUX_IN$/, /^\+12V$/], says: "Sa bobine ferme le circuit de puissance ; son contact auxiliaire dit s'il est fermé." },
  { id: "precharge", name: "Precharge relay", en: "Precharge relay", fr: "relais de précharge", kind: "actuator", icon: "relay", need: [/^PRECHARGE_OUT$/], may: [/^\+12V$/], says: "Charge la capacité du véhicule à travers une résistance, avant le contactor." },
  { id: "pyro", name: "Pyrofuse", en: "Pyrofuse squib", fr: "amorce du pyrofusible", kind: "actuator", icon: "pyro", need: [/^PYRO_(OUT|P)$/], may: [/^PYRO_N$/, /^GND$/, /^\+12V$/], says: "Son amorce coupe le circuit de puissance pour de bon." },
  { id: "module", name: "Battery module (B+)", en: "Battery module", fr: "module de batterie", kind: "source", icon: "battery", need: [/^\+\d+V_(IN|TAP)$/], may: [/^GND$/], says: "Les cell blocks en série : la carte en tire sa tension et la mesure.", only: (port) => (port.volts || 0) > 20 },
  { id: "vehicle", name: "Vehicle / station harness", en: "Vehicle or charging station harness", fr: "faisceau du véhicule ou de la borne de recharge", kind: "harness", icon: "car", need: [/^CAN_H$/, /^CAN_L$/], may: [/^GND_CISO$/, /^WAKE_IN$/, /^ENABLE_IN$/, /^PRES_IN$/, /^ACK_IN$/, /^GND$/], says: "Le CAN FD et les lignes de 12 V : réveil, autorisation, présence, acquittement." },
  { id: "orders", name: "Vehicle / station wired orders", en: "Vehicle or charging station harness", fr: "faisceau du véhicule ou de la borne de recharge", kind: "harness", icon: "car", need: [/^WAKE_IN$/], may: [/^ENABLE_IN$/, /^PRES_IN$/, /^ACK_IN$/, /^GND$/], says: "Les lignes de 12 V du même faisceau, sur leur connecteur à elles (un connecteur de la carte principale, quand un autre garde le CAN seul) : réveil, autorisation, présence, acquittement." },
  /* the devices of a small vehicle (the Rover, the official mechatronic example, v0.284.0) : each with what an unplugged wire gives (`open` : the words,
     and what the software reads — `set`, by the names the plant of the software gives those inputs) and the instrument of the HIL rig that stands for it */
  { id: "battery2s", name: "2S battery", en: "Lithium battery pack, 2S", fr: "batterie lithium de deux éléments en série", kind: "source", icon: "battery", need: [/^\+[6-8]V\d?_IN$/], may: [/^GND$/], only: (port) => (port.volts || 0) >= 6 && (port.volts || 0) <= 8.5,
    says: "La batterie de traction (deux éléments en série, 6 à 8,4 V) : la carte en tire son alimentation, protégée, et en mesure la tension.", open: { says: "Batterie débranchée : la carte n'a plus d'alimentation — le logiciel s'arrête ; l'ESC, sans impulsion, arrête le moteur (son failsafe, typique d'un ESC de modélisme).", set: { vbat: 0 } } },
  { id: "esc", name: "ESC", en: "Electronic speed controller (ESC)", fr: "variateur de vitesse du moteur de traction", kind: "actuator", icon: "esc", need: [/^ESC_PWM$/], may: [/^\+\d+V\d?_BEC$/, /^GND$/],
    says: "Il règle le moteur de traction d'après la largeur de l'impulsion (1 à 2 ms, 50 Hz) ; son BEC rend 6 V au servo, par la carte.", open: { says: "ESC débranché : sans impulsion, il arrête le moteur (son failsafe, typique) ; son BEC débranché, le servo n'est plus alimenté." } },
  { id: "servo", name: "Steering servo", en: "Steering servo", fr: "servo de direction", kind: "actuator", icon: "servo", need: [/^SERVO_PWM$/], may: [/^\+\d+V\d?_BEC$/, /^GND$/],
    says: "Il braque les roues avant d'après la largeur de l'impulsion (1 à 2 ms, 50 Hz), alimenté par le BEC de l'ESC.", open: { says: "Servo débranché : les roues ne braquent plus — le logiciel ne le voit pas, il n'a aucun retour de position." } },
  { id: "encoder", name: "Encoder", en: "Rotary encoder (A, B, index)", fr: "codeur de rotation", kind: "sensor", icon: "encoder", need: [/_RAW_A$/, /_RAW_B$/], may: [/_RAW_Z$/, /^\+\d+V\d?$/, /^GND$/],
    says: "Deux voies en quadrature et un index : la vitesse et le sens de ce qui tourne — sur le Rover, une roue.", open: { says: "Codeur débranché : les rappels de la carte tiennent ses voies à 1, aucune impulsion — la vitesse lue est 0.", set: { wheel: 0 } } },
  { id: "distance", name: "Distance sensor", en: "Distance sensor, analog IR", fr: "capteur de distance infrarouge à sortie analogique", kind: "sensor", icon: "distance", need: [/^DIST_IN$/], may: [/^\+\d+V\d?$/, /^GND$/],
    says: "La distance de l'obstacle devant le véhicule, en une tension.", open: { says: "Capteur de distance débranché : le rappel de l'entrée la tient à 0 V, sous ce que le capteur donne en marche — le logiciel doit le lire comme un capteur absent, pas comme « aucun obstacle ».", set: { dist: 0 } } },
  { id: "bumper", name: "Bumper switches", en: "Bumper microswitches (NC)", fr: "microrupteurs du pare-chocs", kind: "sensor", icon: "bumper", need: [/^BUMPER_IN$/], may: [/^GND$/],
    says: "Deux microrupteurs normalement fermés, en série : un choc ouvre la boucle.", open: { says: "Pare-chocs débranché : la boucle NC est ouverte, l'entrée lit 1 — comme un choc : le véhicule s'arrête, l'état sûr.", set: { bumper: 1 } } },
  { id: "estop", name: "Emergency stop", en: "Emergency stop button, monitored pole (NC)", fr: "arrêt d'urgence, pôle lu par la carte", kind: "sensor", icon: "estop", need: [/^ESTOP_IN$/], may: [/^GND$/],
    says: "Le pôle normalement fermé que la carte lit : le logiciel freine ; l'autre pôle passe par la carte, qui coupe l'alimentation de l'ESC après sa temporisation.", open: { says: "Arrêt d'urgence débranché : son pôle NC est ouvert, l'entrée lit 1 — comme un arrêt d'urgence enfoncé : l'état sûr.", set: { estop: 1 } } },
  { id: "computer", name: "Onboard computer", en: "Onboard computer (UART host)", fr: "ordinateur de bord", kind: "harness", icon: "computer", need: [/^UART_TX$/, /^UART_RX$/, /^\+5V$/, /^GND$/], may: [],
    says: "Il donne les consignes de vitesse et de braquage par la liaison série et lit l'état du véhicule ; la carte le nourrit en 5 V.", open: { says: "Ordinateur de bord débranché : plus aucune trame sur la liaison série — le logiciel doit arrêter le véhicule (perte de liaison).", set: { frame: { rx: 0, f: [0, 0, 0, 0, 0, 0, 0, 0] } } } },      // no new frame : the block of the software times out (sw/sw_frame.js)
];
const FIELD_BY = Object.fromEntries(FIELD.map((f) => [f.id, f]));
/* an NTC alone on a connector is one NTC ; several on one connector are a flex (the NTCs under the cells of a cell block board) : « NTC flex (n) » */
const ntcName = (n) => (n > 1 ? `NTC flex (${n})` : "NTC");

/** The keys of the wires that are Off (unplugged), kept in the project. */
export const fieldOff = (project) => { const t = (project && project.labTable) || {}; return new Set(Array.isArray(t.fieldOff) ? t.fieldOff.filter((x) => typeof x === "string") : []); };

/** The field devices of the boards on the table : read from their connectors, minus the pins a cable of the table already takes and the
    programming headers. → [{ key ("MAIN:shunt@J4"), id, board (the copy), ref, name, en, kind, icon, says, wires: [{ key, port, on }], on, some }] */
export function fieldDevices(project) {
  const t = tableOf(project), taken = new Set(t.links.flatMap((l) => [l.a, l.b])), off = fieldOff(project), out = [];
  for (const id of t.boards) {
    const b = boardAt(project, id); if (!b) continue;
    const byRef = new Map(); for (const p of portsOf(b, id).filter((q) => !q.debug && !taken.has(q.key))) { if (!byRef.has(p.ref)) byRef.set(p.ref, []); byRef.get(p.ref).push(p); }
    for (const [ref, P] of byRef) {
      const used = new Set();
      for (const f of FIELD) {
        const hits = P.filter((p) => !used.has(p.key) && f.need.some((re) => re.test(p.net)) && (!f.only || f.only(p)));
        if (!hits.length || !f.need.every((re) => hits.some((p) => re.test(p.net)))) continue;
        const more = f.may.map((re) => P.find((p) => !used.has(p.key) && !hits.includes(p) && re.test(p.net))).filter(Boolean);
        const wires = [...hits, ...more].map((p) => { used.add(p.key); return { key: p.key, port: p, on: !off.has(p.key) }; });
        const name = f.id === "ntc" ? ntcName(hits.length) : f.name;
        out.push({ key: `${id}:${f.id}@${ref}`, id: f.id, board: id, design: b.id, ref, name, en: f.en, kind: f.kind, icon: f.icon, says: f.says, wires, on: wires.every((w) => w.on), some: wires.some((w) => !w.on) });
      }
    }
  }
  return out;
}
/** The pins of a connector that leave the board and that no device and no cable takes : said by the guide. The out connector of a board that
    passes its bus through is the end of its daisy chain when nothing follows it : not a loose pin. → [{ board, port }] */
export function fieldLoose(project) {
  const t = tableOf(project), wired = fieldTaken(project), taken = new Set([...t.links.flatMap((l) => [l.a, l.b]), ...wired, ...benchFeeds(project, wired).flatMap((f) => [f.port.key, f.ground && f.ground.key])]), out = [];
  for (const id of t.boards) { const b = boardAt(project, id); if (!b) continue; const thru = throughOf(b);
    for (const p of portsOf(b, id)) if (!p.debug && !taken.has(p.key) && p.kind !== "ground" && !(thru && p.ref === thru.out)) out.push({ board: id, port: p }); }
  return out;
}
/** The pins the field devices take : the lab supply goes to none of them (pcba/lab_table.js benchFeeds). */
export const fieldTaken = (project) => new Set(fieldDevices(project).flatMap((d) => d.wires.map((w) => w.key)));
/** Plugs or unplugs wires : keys of wires, on → plugged. (project) → the table, with its fieldOff */
export function setFieldOn(project, keys, on) {
  const s = fieldOff(project), t = (project.labTable = tableOf(project));
  for (const k of keys) { if (on) s.delete(k); else s.add(k); }
  t.fieldOff = [...s].sort(); if (!t.fieldOff.length) delete t.fieldOff; return t;
}
/** The devices of the table by kind, in the order a bench is read : the sources, the sensors, the actuators, the harness. */
export const FIELD_KINDS = { source: { fr: "Sources", color: "#b45309" }, sensor: { fr: "Sensors", color: "#0e7490" }, actuator: { fr: "Actuators", color: "#be185d" }, harness: { fr: "Faisceau", color: "#6d28d9" } };
export const sortField = (list) => [...list].sort((a, b) => Object.keys(FIELD_KINDS).indexOf(a.kind) - Object.keys(FIELD_KINDS).indexOf(b.kind) || a.board.localeCompare(b.board, "en", { numeric: true }));

/** What « En marche » gives the software when a wire is unplugged — the value an open wire reads, never a guess of the tool :
    a shunt or a voltage tap whose wire is open reads 0 ; an open NTC under its pull-up reads the coldest the input takes ; the auxiliary contact
    open reads open ; the coil unplugged never closes the contactor ; a line of the vehicle open reads 0 ; a cell block unplugged leaves its node
    board unpowered — silent, its slot missing. plant : the names of the pins the module drives (d.plant) ; inputs : the inputs of the live bench.
    → { set: { inputId: value }, coil (the coil is unplugged), silent (a node board has no cell block), words: [what each unplugged device does] } */
export function fieldForce(project, plant = {}, inputs = []) {
  const out = { set: {}, coil: false, silent: false, words: [] }, inp = Object.fromEntries((inputs || []).map((i) => [i.id, i]));
  const low = (id) => (inp[id] ? inp[id].min : 0), put = (id, v) => { if (id && inp[id]) out.set[id] = v; };
  for (const d of fieldDevices(project).filter((x) => x.some)) {
    const offNets = new Set(d.wires.filter((w) => !w.on).map((w) => w.port.net)), all = d.wires.every((w) => !w.on);
    if (d.id === "shunt") { put(plant.current, 0); out.words.push(`${d.name} débranché : le courant lu est 0 A.`); }
    else if (d.id === "vtap") { put(plant.vout, 0); out.words.push(`${d.name} débranchée : la tension de sortie lue est 0 V.`); }
    else if (d.id === "module") { put(plant.vmod, 0); out.words.push(`${d.name} débranché : la tension du module lue est 0 V.`); }
    else if (d.id === "ntc" && d.design === boardOfMain(project, plant)) { put("adc_to", low("adc_to")); out.words.push(`${d.name} de ${d.board} débranchée : circuit ouvert, l'entrée lit le plus froid qu'elle prend.`); }
    else if (d.id === "contactor") { const coil = offNets.has("CONTACTEUR_OUT") || offNets.has("+12V");
      if (coil) { out.coil = true; put("k_fb", "open"); out.words.push("Bobine du contactor débranchée : il ne se ferme pas, même commandé ; son contact auxiliaire, qui suit le contact, se lit ouvert."); }
      else if (offNets.has("AUX_IN")) { put("k_fb", "open"); out.words.push("Contact auxiliaire débranché : il se lit ouvert, même contactor fermé."); } }
    else if (d.id === "vehicle" || d.id === "orders") { for (const [net, id] of [["WAKE_IN", plant.wake], ["ENABLE_IN", "veh_en"], ["PRES_IN", "pres"], ["ACK_IN", plant.ack]]) if (offNets.has(net) || all) put(id, 0);
      out.words.push(`${d.name} : ${[...offNets].join(", ")} débranché${offNets.size > 1 ? "s" : ""} — ${offNets.has("CAN_H") || offNets.has("CAN_L") ? "le CAN FD ne passe plus ; " : ""}chaque ligne ouverte se lit 0.`); }
    else if (d.id === "cells") { out.silent = true; out.words.push(`Cell block de ${named(d.board)} débranché : la carte n'a plus d'alimentation, elle se tait — son slot manque à la carte principale.`); }
    else if (FIELD_BY[d.id] && FIELD_BY[d.id].open) { const o = FIELD_BY[d.id].open; for (const [k, v] of Object.entries(o.set || {})) put(plant[k], v); out.words.push(`${o.says}${all ? "" : " (en partie)"}`); }
    else out.words.push(`${d.name} de ${named(d.board)} : débranché${all ? "" : " en partie"} — ${d.id === "ntc" ? "les NTC de la frame se lisent ouvertes" : "son bloc logiciel est à venir"}.`);
  }
  return out;
}
const named = (key) => (copyNo(key) > 1 ? `${baseOf(key)} #${copyNo(key)}` : key);
/* the main board : the one whose software drives the module (its plant names the pins) — the first board of the table that carries the shunt otherwise */
function boardOfMain(project, plant) { const d = ((project && project.software) || []).find((x) => x.plant && x.board); return d ? d.board : (fieldDevices(project).find((x) => x.id === "shunt") || {}).design; }
/** What the guide says of the field : an unplugged wire (a fault inserted by hand : said, not an error), a pin that leaves its board to nowhere. */
export function fieldIssues(project) {
  const out = [], off = fieldDevices(project).filter((d) => d.some);
  if (off.length) out.push({ level: "check", text: `${off.length} appareil${off.length > 1 ? "s" : ""} de la table débranché${off.length > 1 ? "s" : ""} en partie ou en entier (${off.map((d) => `${d.name}, ${named(d.board)}`).join(" ; ")}) : « En marche » le simule. Rebranchez-${off.length > 1 ? "les" : "le"} pour revenir au montage normal.` });
  const loose = fieldLoose(project);
  if (loose.length) out.push({ level: "tip", text: `${loose.length} broche${loose.length > 1 ? "s" : ""} de connecteur ne va${loose.length > 1 ? "nt" : ""} à aucun appareil ni à aucune carte : ${loose.slice(0, 6).map((x) => `${named(x.board)} ${x.port.pin} (${x.port.net})`).join(", ")}${loose.length > 6 ? "…" : ""}.` });
  return out;
}
export { FIELD_BY };
