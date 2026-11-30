/* DynamiteOrbit.ai — Logiciel, Banc HIL : A SMALL VEHICLE ON THE BENCH (the Rover, the official mechatronic example, v0.285.0 — JP, 30 novembre
   2026 : « des exemples mécatroniques autre qu'une batterie… le Rover dans chaque section »). The second KIND of plant (`design.plant.kind =
   "vehicle"`) ; the module of a battery stays the first, untouched (sw/sw_pack.js).
   What it is : a longitudinal model — the speed follows what the ESC is asked (a first order toward the speed the command gives at this battery
   voltage ; neutral : the ESC's drag brake ; a negative command : the brake, a deceleration ; the emergency stop's other pole cuts the ESC : it
   coasts) ; the steering follows the servo (a first order) and turns the heading (a bicycle model) ; an OBSTACLE placed ahead by the mission, its
   distance falling by what the vehicle covers, the bumper that opens when the front touches it ; the encoder's counter ; a 2S battery (the typical
   curve of a Li-ion cell, its resistance), drained by the electronics and the traction, or held at a voltage by a battery emulator ; the onboard
   computer, which boots, then sends the setpoints and its heartbeat on the UART — until the mission cuts the link.
   It runs WITH the software at each of its periods (10 ms) and is RECORDED ten times a second (REC_MS) : a requirement of 0,5 s is judged on lines
   of 0,1 s. What the software reads goes to its pins by the names `design.plant` gives them — the same keys the devices of the Table du labo give
   (pcba/lab_field.js : vbat, wheel, dist, bumper, estop, link) — and what it commands (the pulses of the ESC and of the servo) drives it.
   Every value is an EXAMPLE until the project enters or confirms it ; the model is recalibrated on no vehicle, and the screens say so. Pure. */

import { ocv } from "./sw_balance.js";

/** The groups of the panel, in the order one reads them. */
export const VEHICLE_GROUPS = [
  { key: "drive", fr: "Traction", icon: "power", color: "#dc2626", says: "Le moteur, l'ESC, le frein." },
  { key: "steer", fr: "Direction", icon: "flow", color: "#7c3aed", says: "Le servo et la géométrie." },
  { key: "battery", fr: "Batterie", icon: "bolt", color: "#b45309", says: "Ce qui nourrit tout : ses éléments, sa charge, ce que l'électronique tire." },
  { key: "sensors", fr: "Capteurs", icon: "sensor", color: "#0891b2", says: "Ce que le logiciel lit du monde." },
  { key: "computer", fr: "Ordinateur de bord", icon: "chip", color: "#2563eb", says: "Celui qui donne les consignes par la liaison série." },
];
const TYP = "valeur typique d'un petit robot de ce gabarit, à confirmer", EX = "exemple de l'outil, à confirmer";
/** Each parameter : its group, its words (fr ; en : the name of the trade), its unit, its typical value and where that value comes from. */
export const VEHICLE_PARAMS = [
  { key: "vFull", group: "drive", fr: "Vitesse à pleine commande, batterie à 3,7 V par élément", en: "Speed at full command (nominal voltage)", unit: "m/s", typical: 2.5, min: 0.2, max: 30, step: 0.1, basis: `${TYP} (proportionnelle à la tension de la batterie)` },
  { key: "tau", group: "drive", fr: "Constante de temps de la traction", en: "Drive time constant", unit: "s", typical: 0.3, min: 0.02, max: 5, step: 0.01, basis: `${TYP} (moteur, réducteur, masse)` },
  { key: "aBrake", group: "drive", fr: "Décélération au frein de l'ESC", en: "ESC brake deceleration", unit: "m/s²", typical: 5, min: 0.5, max: 15, step: 0.1, basis: `${TYP} (roues en caoutchouc sur un sol de labo)` },
  { key: "tauCoast", group: "drive", fr: "Roue libre, l'ESC coupé", en: "Coast-down time constant", unit: "s", typical: 1, min: 0.2, max: 30, step: 0.1, basis: TYP },
  { key: "pTrac", group: "drive", fr: "Puissance de traction à 1 m/s", en: "Traction power at 1 m/s", unit: "W", typical: 8, min: 0.5, max: 500, step: 0.5, basis: `${TYP} (roulement, réducteur, pertes)` },
  { key: "steerMax", group: "steer", fr: "Braquage à pleine course", en: "Steering angle at full travel", unit: "°", typical: 25, min: 5, max: 45, step: 1, basis: TYP },
  { key: "tauS", group: "steer", fr: "Temps de réponse du servo", en: "Servo time constant", unit: "s", typical: 0.1, min: 0.01, max: 2, step: 0.01, basis: TYP },
  { key: "wheelbase", group: "steer", fr: "Empattement", en: "Wheelbase", unit: "m", typical: 0.25, min: 0.05, max: 3, step: 0.01, basis: EX },
  { key: "cells", group: "battery", fr: "Éléments en série", en: "Cells in series", unit: "", typical: 2, min: 1, max: 6, step: 1, basis: `${EX} (une batterie 2S de modélisme)` },
  { key: "capAh", group: "battery", fr: "Capacité", en: "Battery capacity", unit: "Ah", typical: 2.2, min: 0.1, max: 100, step: 0.1, basis: EX },
  { key: "rCell", group: "battery", fr: "Résistance interne d'un élément", en: "Cell internal resistance", unit: "mΩ", typical: 30, min: 1, max: 500, step: 1, basis: TYP },
  { key: "soc0", group: "battery", fr: "Charge au départ", en: "Initial state of charge", unit: "%", typical: 95, min: 5, max: 100, step: 1, basis: EX },
  { key: "pBase", group: "battery", fr: "Ce que l'électronique tire (ordinateur, capteurs, servo au repos)", en: "Electronics load", unit: "W", typical: 6, min: 0, max: 200, step: 0.5, basis: TYP },
  { key: "dMax", group: "sensors", fr: "Portée du capteur de distance", en: "Distance sensor range", unit: "m", typical: 3, min: 0.5, max: 20, step: 0.1, basis: `${TYP} (au-delà, il lit sa portée : « rien devant »)` },
  { key: "cpm", group: "sensors", fr: "Impulsions du codeur par millimètre roulé", en: "Encoder counts per millimetre", unit: "/mm", typical: 5, min: 0.1, max: 100, step: 0.1, basis: `${EX} (le même rapport que le bloc du codeur du logiciel)` },
  { key: "boot", group: "computer", fr: "Démarrage de l'ordinateur de bord", en: "Onboard computer boot time", unit: "s", typical: 35, min: 0, max: 300, step: 1, basis: `${TYP} (un ordinateur monocarte sous Linux)` },
];
const P_OF = Object.fromEntries(VEHICLE_PARAMS.map((p) => [p.key, p]));
/** What the model does not do — said beside it. */
export const VEHICLE_GAPS = [
  "Une seule dimension pour l'obstacle : il est sur la trajectoire, sa distance baisse de ce que le véhicule avance ; le cap se calcule (modèle bicyclette) mais ne déplace pas l'obstacle.",
  "La traction est un premier ordre vers la vitesse que l'ESC demande (proportionnelle à la tension de la batterie) ; le frein, une décélération constante ; ni patinage, ni pente, ni marche arrière.",
  "La consommation : l'électronique, plus une puissance de traction proportionnelle à la vitesse ; ni pointe d'accélération, ni récupération au freinage.",
  "La batterie : la courbe typique d'un élément Li-ion (celle du module de batterie) et sa résistance interne ; aucune température.",
  "Le capteur de distance donne la distance vraie jusqu'à sa portée, linéarisé : un vrai capteur infrarouge est non linéaire et voit mal certaines matières.",
  "Le banc relève dix lignes par seconde : une réaction plus courte que 0,1 s n'est pas jugée.",
  "Les valeurs sont des exemples tant que le projet ne les entre pas : le modèle n'est recalé sur aucun véhicule.",
];
/** The states of the vehicle, as the band of the Mission shows them. */
export const VEH_STATES = ["ROULE", "À L'ARRÊT", "ARRÊT DE SÉCURITÉ", "PAS PRÊT"];
/** The pins the vehicle drives, by the names of `design.plant`. */
export const VEH_PINS = ["vbat", "current", "dist", "wheel", "bumper", "estop", "link", "speed", "steer", "appStop"];
/** One line of the record every REC_MS. */
export const REC_MS = 100;
/** The vehicle a software has on its bench (`design.plant` of kind "vehicle"), or nothing. */
export const vehicleOf = (d) => (d && d.plant && d.plant.kind === "vehicle" ? d.plant : null);

/** The model of a software's vehicle : the typical values, then what the project entered (`design.plant.model`). → { v, sure, set } */
export function vehModelOf(d) {
  const own = (d && d.plant && d.plant.model) || {}, v = {};
  for (const p of VEHICLE_PARAMS) v[p.key] = own.values && own.values[p.key] !== undefined ? own.values[p.key] : p.typical;
  return { v, sure: [...(own.sure || [])], set: Object.keys(own.values || {}) };
}
/** One value entered by a person (it is confirmed by being entered). → the new `plant.model` */
export function setVehParam(model, key, value) {
  const p = P_OF[key]; if (!p) return model; const m = JSON.parse(JSON.stringify(model || {})); m.values = m.values || {};
  m.values[key] = Math.min(p.max, Math.max(p.min, Number(value))); m.sure = [...new Set([...(m.sure || []), key])]; return m;
}
/** Every value confirmed as it is. */
export const confirmVehAll = (model) => ({ ...JSON.parse(JSON.stringify(model || {})), sure: VEHICLE_PARAMS.map((p) => p.key) });
/** What follows from the values : the energy, the voltages, the autonomy at a speed. */
export function vehSummary(v, speed = 0.8) {
  const vNom = 3.7 * v.cells, eWh = vNom * v.capAh, p = v.pBase + v.pTrac * speed;
  return { vNom, vFull: 4.2 * v.cells, eWh, pCruise: p, minutes: (eWh * 0.8 * 60) / Math.max(0.1, p) };
}

/* ---------- the run ---------- */
const NO = Infinity;
/** The vehicle at power-on, at rest, its battery at its charge of start. */
export function vehStart(d) {
  const M = vehModelOf(d).v;
  const P = { M, t: 0, v: 0, pos: 0, obs: NO, delta: 0, head: 0, soc: M.soc0 / 100, i: 0, cell: 0, vb: 0, cnt: 0, frac: 0, drv: 0, contact: 0, traction: 0, u: 0, link: 0, sp: 0, st: 0, app: 0,
    drive: { speed: 0, steer: 0, link: 1, estop: 0, appStop: 0, bump: 0, cellV: 0, boot: M.boot, dsens: 1, enc: 1 } };
  volts(P); return P;
}
/** Changes what drives the vehicle (an event of a mission) : `obstacle` (m ahead now ; 0 takes it away), `speed` (m/s the computer asks),
    `steer` (‰), `link` (0 : the computer falls silent), `estop`, `appStop`, `bump` (the bumper opened from the side), `cellV` (V per cell held
    by the battery emulator ; 0 : the battery itself), `soc` (%), `boot` (s), `dsens` / `enc` (0 : the distance sensor or the encoder unplugged). */
export function vehDrive(P, patch = {}) {
  const q = { ...patch }; if (q.obstacle !== undefined) { P.obs = q.obstacle > 0 ? P.pos + q.obstacle : NO; if (!(q.obstacle > 0)) P.contact = 0; delete q.obstacle; }
  if (q.soc !== undefined) { P.soc = Math.min(1, Math.max(0, q.soc / 100)); delete q.soc; }
  Object.assign(P.drive, q); volts(P); return P;
}
/* the battery : a cell's typical curve, its resistance under the current of the last step — or the voltage the emulator holds */
function volts(P) { const M = P.M, c = P.drive.cellV > 0 ? P.drive.cellV : ocv(P.soc) - P.i * M.rCell / 1000; P.cell = Math.max(0, c); P.vb = P.cell * M.cells; }
/** One period of the software (dt ms) : out = { esc, servo } — the widths of the pulses the software gives (µs). → P */
export function vehStep(P, out = {}, dt = 10) {
  const M = P.M, D = P.drive, h = dt / 1000; P.t += dt;
  /* the onboard computer : it boots, then its frames carry the setpoints and say it is there ; silent, the last setpoints stay in the software */
  P.link = P.t >= (D.boot ?? M.boot) * 1000 && D.link !== 0 ? 1 : 0;
  if (P.link) { P.sp = D.speed || 0; P.st = D.steer || 0; P.app = D.appStop ? 1 : 0; }
  /* the ESC : a pulse of 1,5 ms is neutral (± 25 µs), 2 ms full forward, 1 ms full brake ; the emergency stop's other pole cuts it */
  const pw = out.esc || 1500, u = Math.abs(pw - 1500) <= 25 ? 0 : Math.max(-1000, Math.min(1000, (pw - 1500) * 2)), powered = !D.estop && P.vb > 0.5 * M.cells;
  let a; if (!powered) a = -P.v / M.tauCoast; else if (u > 0) a = ((u / 1000) * M.vFull * (P.vb / (3.7 * M.cells)) - P.v) / M.tau; else if (u < 0) a = (-M.aBrake * -u) / 1000; else a = -P.v / M.tau;
  let v = Math.max(0, P.v + a * h), dx = ((P.v + v) / 2) * h;
  /* the obstacle : the front touches it — the vehicle stops against it, the bumper opens */
  if (P.obs !== NO && P.pos + dx >= P.obs) { dx = Math.max(0, P.obs - P.pos); v = 0; P.contact = 1; }
  P.pos += dx; P.v = v; P.u = u; P.traction = powered && u > 0 ? 1 : 0;
  /* the steering : the servo follows its pulse, the heading turns (bicycle model) */
  const target = (((out.servo || 1500) - 1500) / 500) * M.steerMax; P.delta += ((target - P.delta) * h) / M.tauS;
  P.head = (P.head + ((v / M.wheelbase) * Math.tan((P.delta * Math.PI) / 180) * h * 180) / Math.PI + 360) % 360;
  /* the encoder : counts by the millimetre, a 16-bit counter that wraps */
  P.frac += dx * 1000 * M.cpm; const whole = Math.floor(P.frac); P.frac -= whole; P.cnt = (P.cnt + whole) % 65536;
  /* the battery : the electronics, and the traction while the ESC drives */
  const pw2 = M.pBase + (P.traction ? M.pTrac * v : 0); P.i = P.vb > 0.1 ? pw2 / P.vb : 0; P.soc = Math.max(0, P.soc - (P.i * h) / 3600 / M.capAh); volts(P);
  if (v > 0.05) P.drv += dt;
  return P;
}
/** What the pins of the software read, in the units its blocks keep : mV of the battery, mA, mm the sensor sees (its range ; 0 unplugged), the
    encoder's counter (frozen unplugged), the bumper (1 open : touched or bumped), the emergency stop, the link, and what the frames carry. */
export function vehSense(P) {
  const D = P.drive, M = P.M, dist = P.obs === NO ? M.dMax : Math.max(0, Math.min(M.dMax, P.obs - P.pos));
  return { vbat: Math.round(P.vb * 1000), current: Math.round(P.i * 1000), dist: D.dsens === 0 ? 0 : Math.round(dist * 1000), wheel: D.enc === 0 ? 0 : P.cnt, bumper: P.contact || D.bump ? 1 : 0,
    estop: D.estop ? 1 : 0, link: P.link, speed: Math.round(P.sp * 1000), steer: Math.round(P.st), appStop: P.app };
}
/** One line of the record : the vehicle as it is (mm/s, mm, mV, 0,1°, ms), what the software says (ready, stop) and every output it commands.
    last : the ports of the software ; pl : `design.plant` ; refs : the outputs recorded. */
export function vehRecord(P, last, pl, refs) {
  const ready = pl.ready ? last[pl.ready] || 0 : 0, stop = pl.stop ? last[pl.stop] || 0 : 0, d = P.obs === NO ? 99999 : Math.max(0, Math.round((P.obs - P.pos) * 1000)); if (ready) P.ready = 1;
  return { t: P.t, v: Math.round(P.v * 1000), sp: Math.round(P.sp * 1000), dist: d, cell: Math.round(P.cell * 1000), vb: Math.round(P.vb * 1000), ia: Math.round(P.i * 1000), soc: Math.round(P.soc * 1000),
    steer: Math.round(P.delta * 10), head: Math.round(P.head * 10), contact: P.contact, bump: P.drive.bump ? 1 : 0, estop: P.drive.estop || P.app ? 1 : 0, link: P.link, traction: P.traction, ready, stop, drv: P.drv, powered: 1,
    state: stop ? (P.ready ? 2 : 3) : P.v > 0.02 ? 0 : 1, out: refs.map((r) => (last[r] ? 1 : 0)) };      // stopped before it was ever ready : not ready yet
}
/** The record of a mission as CSV : one line every 0,1 s — the columns a record of the rig brings back (pcba/hil_runs.js VEH_RECORD_FORMAT). */
export function vehRecordCsv(L, names = {}) {
  if (!L || !L.rec) return ""; const q = (h) => (/[",]/.test(h) ? `"${h.replace(/"/g, '""')}"` : h);
  const head = ["t (s)", "speed (m/s)", "setpoint (m/s)", "distance (m)", "cell (V)", "battery (V)", "current (A)", "contact", "bumper", "estop", "link", "traction", "ready", "stop", "driven (s)", "state", ...L.recRefs.map((r) => names[r] || r)];
  return `${[head.map(q).join(","), ...L.rec.map((x) => [x.t / 1000, x.v / 1000, x.sp / 1000, x.dist / 1000, x.cell / 1000, x.vb / 1000, x.ia / 1000, x.contact, x.bump, x.estop, x.link, x.traction, x.ready, x.stop, x.drv / 1000, x.state, ...x.out].join(","))].join("\r\n")}\r\n`;
}
/** Has a mission of the vehicle reached its goal ? `veh-ready` : the software says ready ; `veh-rest` : every event that acts played, the vehicle at
    rest for `hold` ms ; `veh-stopped` : after a minute of rolling at least, the vehicle stopped for `hold` ms (the low-voltage cut-off). → { why } | null */
export function vehGoalReached(G, L) {
  const P = L.plant, last = L.m.last, pl = L.pl || {};
  if (G.kind === "veh-ready") return pl.ready && last[pl.ready] ? { why: "le logiciel dit le véhicule prêt à rouler" } : null;
  if (G.kind === "veh-rest") { if (P.v > 0.02) { L.still = L.t; return null; } if (!L.still || L.still < G.last) L.still = Math.max(G.last, L.still || 0); return L.t - L.still >= (G.hold || 3000) ? { why: `tous ses événements sont joués et le véhicule est arrêté depuis ${(G.hold || 3000) / 1000} s` } : null; }
  if (G.kind === "veh-stopped") { if (P.v > 0.02 || P.drv < 60000) { L.still = L.t; return null; } return L.t - (L.still || 0) >= (G.hold || 10000) ? { why: `le véhicule est arrêté depuis ${(G.hold || 10000) / 1000} s, après ${Math.round(P.drv / 60000)} min de roulage` } : null; }
  return null;
}
