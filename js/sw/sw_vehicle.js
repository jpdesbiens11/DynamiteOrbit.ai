/* DynamiteOrbit.ai — Logiciel, Banc HIL : A SMALL VEHICLE ON THE BENCH (the Rover, the official mechatronic example, v0.285.0 — JP, 30 novembre
   2026 : « des exemples mécatroniques autre qu'une batterie… le Rover dans chaque section »). The second KIND of plant (`design.plant.kind =
   "vehicle"`) ; the module of a battery stays the first, untouched (sw/sw_pack.js).
   What it is : a longitudinal model — the speed follows what the ESC is asked (a first order toward the speed the command gives at this battery
   voltage ; neutral : the ESC's drag brake ; a negative command : the brake, a deceleration ; the emergency stop's other pole cuts the power
   of the ESC once the delay of the board has run — the software brakes in the meantime, then the vehicle coasts : « freiner, puis couper »,
   v0.286.0) ; the steering follows the servo (a first order) and turns the heading (a kinematic bicycle model), and the vehicle moves IN THE
   PLANE (v0.286.0 : x, y, its heading — a gyrometer reads its rate) ; an OBSTACLE placed by the mission — a post of a given width, ahead or
   offset to a side —, the distance sensor a narrow beam along the heading (three rays), the body a rectangle that touches it or not, the bumper
   that opens on a contact ; the encoder's counter ; a 2S battery (the typical
   curve of a Li-ion cell, its resistance), drained by the electronics and the traction, or held at a voltage by a battery emulator ; the onboard
   computer, which boots, then sends the setpoints and its heartbeat on the UART — until the mission cuts the link.
   It runs WITH the software at each of its periods (10 ms) and is RECORDED ten times a second (REC_MS) : a requirement of 0,5 s is judged on lines
   of 0,1 s. What the software reads goes to its pins by the names `design.plant` gives them — the same keys the devices of the Table du labo give
   (pcba/lab_field.js : vbat, wheel, dist, bumper, estop, link) — and what it commands (the pulses of the ESC and of the servo) drives it.
   Every value is an EXAMPLE until the project enters or confirms it ; the model is recalibrated on no vehicle, and the screens say so. Pure. */

import { ocv } from "./sw_balance.js";
import { FRAME, FRAME_GAPS, encodeFrame } from "./sw_frame.js";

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
  { key: "cutDelay", group: "drive", fr: "Coupure de l'ESC après l'arrêt d'urgence (temporisation de la carte)", en: "ESC power cut delay (emergency stop, stop category 1)", unit: "s", typical: 0.29, min: 0, max: 5, step: 0.01, basis: "la temporisation de la carte RVR-PCBA (bloc « Coupure retardée ») : 0,29 s au plus court, 0,41 s typique, 0,78 s au plus long selon le seuil de son MOSFET — la plus courte, le cas le plus dur pour le freinage ; 0 : une coupure à l'instant" },
  { key: "pTrac", group: "drive", fr: "Puissance de traction à 1 m/s", en: "Traction power at 1 m/s", unit: "W", typical: 8, min: 0.5, max: 500, step: 0.5, basis: `${TYP} (roulement, réducteur, pertes)` },
  { key: "steerMax", group: "steer", fr: "Braquage à pleine course", en: "Steering angle at full travel", unit: "°", typical: 25, min: 5, max: 45, step: 1, basis: TYP },
  { key: "tauS", group: "steer", fr: "Temps de réponse du servo", en: "Servo time constant", unit: "s", typical: 0.1, min: 0.01, max: 2, step: 0.01, basis: TYP },
  { key: "wheelbase", group: "steer", fr: "Empattement", en: "Wheelbase", unit: "m", typical: 0.25, min: 0.05, max: 3, step: 0.01, basis: EX },
  { key: "cells", group: "battery", fr: "Éléments en série", en: "Cells in series", unit: "", typical: 2, min: 1, max: 6, step: 1, basis: `${EX} (une batterie 2S de modélisme)` },
  { key: "capAh", group: "battery", fr: "Capacité", en: "Battery capacity", unit: "Ah", typical: 2.2, min: 0.1, max: 100, step: 0.1, basis: EX },
  { key: "rCell", group: "battery", fr: "Résistance interne d'un élément", en: "Cell internal resistance", unit: "mΩ", typical: 30, min: 1, max: 500, step: 1, basis: TYP },
  { key: "soc0", group: "battery", fr: "Charge au départ", en: "Initial state of charge", unit: "%", typical: 95, min: 5, max: 100, step: 1, basis: EX },
  { key: "pBase", group: "battery", fr: "Ce que l'électronique tire (ordinateur, capteurs, servo au repos)", en: "Electronics load", unit: "W", typical: 6, min: 0, max: 200, step: 0.5, basis: TYP },
  { key: "beam", group: "sensors", fr: "Demi-angle du faisceau du capteur de distance", en: "Distance sensor half beam angle", unit: "°", typical: 5, min: 0, max: 30, step: 0.5, basis: `${TYP} (un capteur infrarouge à triangulation voit un faisceau étroit ; trois rayons, au centre et aux deux bords)` },
  { key: "length", group: "steer", fr: "Longueur de la caisse, depuis l'avant", en: "Body length", unit: "m", typical: 0.35, min: 0.05, max: 5, step: 0.01, basis: EX },
  { key: "width", group: "steer", fr: "Largeur de la caisse", en: "Body width", unit: "m", typical: 0.25, min: 0.05, max: 3, step: 0.01, basis: EX },
  { key: "gyroNoise", group: "sensors", fr: "Biais du gyromètre", en: "Gyro bias", unit: "°/s", typical: 0, min: -5, max: 5, step: 0.1, basis: "0 d'office : le gyromètre lit le vrai taux de lacet ; une valeur non nulle essaie la dérive du cap" },
  { key: "dMax", group: "sensors", fr: "Portée du capteur de distance", en: "Distance sensor range", unit: "m", typical: 3, min: 0.5, max: 20, step: 0.1, basis: `${TYP} (au-delà, il lit sa portée : « rien devant »)` },
  { key: "cpm", group: "sensors", fr: "Impulsions du codeur par millimètre roulé", en: "Encoder counts per millimetre", unit: "/mm", typical: 5, min: 0.1, max: 100, step: 0.1, basis: `${EX} (le même rapport que le bloc du codeur du logiciel)` },
  { key: "boot", group: "computer", fr: "Démarrage de l'ordinateur de bord", en: "Onboard computer boot time", unit: "s", typical: 35, min: 0, max: 300, step: 1, basis: `${TYP} (un ordinateur monocarte sous Linux)` },
];
const P_OF = Object.fromEntries(VEHICLE_PARAMS.map((p) => [p.key, p]));
/** What the model does not do — said beside it. */
export const VEHICLE_GAPS = [
  "Le véhicule se déplace dans le plan (modèle bicyclette cinématique, sans glissement ni dérive des pneus) ; l'obstacle est un poteau rond de la largeur que la mission donne, posé devant ou décalé sur un côté ; il ne bouge pas.",
  "Le capteur de distance est un faisceau étroit le long du cap (trois rayons : au centre et aux deux bords du demi-angle) : un obstacle hors du faisceau n'est pas vu, même tout près sur le côté.",
  "Le gyromètre de la centrale inertielle lit le vrai taux de lacet (son biais est 0 d'office) ; la liaison I2C, son filtre et son bruit ne sont pas simulés.",
  "La traction est un premier ordre vers la vitesse que l'ESC demande (proportionnelle à la tension de la batterie) ; le frein, une décélération constante ; ni patinage, ni pente, ni marche arrière.",
  "L'arrêt d'urgence du robot ouvre ses deux pôles ensemble : le logiciel lit l'un et freine ; l'autre coupe l'alimentation de l'ESC après la temporisation de la carte (la plus courte, 0,29 s, d'office), puis le véhicule roule en roue libre. Le relais, le rebond du bouton et le temps de réaction de l'ESC ne sont pas simulés.",
  "La consommation : l'électronique, plus une puissance de traction proportionnelle à la vitesse ; ni pointe d'accélération, ni récupération au freinage.",
  "La batterie : la courbe typique d'un élément Li-ion (celle du module de batterie) et sa résistance interne ; aucune température.",
  "Le capteur de distance donne la distance vraie jusqu'à sa portée, linéarisé : un vrai capteur infrarouge est non linéaire et voit mal certaines matières.",
  ...FRAME_GAPS,
  "Le banc relève dix lignes par seconde : une réaction plus courte que 0,1 s n'est pas jugée.",
  "Les valeurs sont des exemples tant que le projet ne les entre pas : le modèle n'est recalé sur aucun véhicule.",
];
/** The states of the vehicle, as the band of the Mission shows them. */
export const VEH_STATES = ["ROULE", "À L'ARRÊT", "ARRÊT DE SÉCURITÉ", "PAS PRÊT"];
/** The pins the vehicle drives, by the names of `design.plant`. */
export const VEH_PINS = ["vbat", "current", "dist", "wheel", "bumper", "estop", "link", "speed", "steer", "appStop", "frame", "gyro"];      // gyro : the yaw rate of the IMU (v0.286.0)      // frame : the UART of the onboard computer, read whole (sw/sw_frame.js, v0.286.0)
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
/** The vehicle at power-on, at rest, its battery at its charge of start. */
export function vehStart(d) {
  const M = vehModelOf(d).v;
  const P = { M, t: 0, v: 0, pos: 0, x: 0, y: 0, obs: null, h0: 0, rate: 0, delta: 0, head: 0, soc: M.soc0 / 100, i: 0, cell: 0, vb: 0, cnt: 0, frac: 0, drv: 0, contact: 0, traction: 0, u: 0, link: 0, sp: 0, st: 0, app: 0, est: 0, esc: 1, rx: 0, seq: 0, f: [0, 0, 0, 0, 0, 0, 0, 0], fnext: 0, good: 0,
    drive: { speed: 0, steer: 0, link: 1, estop: 0, appStop: 0, bump: 0, cellV: 0, boot: M.boot, dsens: 1, enc: 1, frame: "ok" } };
  volts(P); return P;
}
/** Changes what drives the vehicle (an event of a mission) : `obstacle` (m ahead now, from the front ; 0 takes it away) with `obsLat` (m to the
    left of the heading, − to the right ; 0 d'office) and `obsW` (its width, m ; 0,3 d'office), `speed` (m/s the computer asks),
    `steer` (‰), `link` (0 : the computer falls silent), `estop`, `appStop`, `bump` (the bumper opened from the side), `cellV` (V per cell held
    by the battery emulator ; 0 : the battery itself), `soc` (%), `boot` (s), `dsens` / `enc` (0 : the distance sensor or the encoder unplugged),
    `frame` ("bad" : every frame with a wrong CRC ; "freeze" : the heartbeat no longer moves ; "ok" : good frames). */
export function vehDrive(P, patch = {}) {
  const q = { ...patch };
  if (q.obstacle !== undefined) { const d = +q.obstacle, r = (q.obsW > 0 ? +q.obsW : 0.3) / 2, lat = +q.obsLat || 0, h = (P.head * Math.PI) / 180;      // a post : its centre r beyond its near face
    P.obs = d > 0 ? { x: P.x + (d + r) * Math.cos(h) - lat * Math.sin(h), y: P.y + (d + r) * Math.sin(h) + lat * Math.cos(h), r } : null; P.h0 = P.head; if (!(d > 0)) P.contact = 0; }
  delete q.obstacle; delete q.obsLat; delete q.obsW;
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
  /* its frames, every 50 ms (sw/sw_frame.js) — or the faults the bench injects : a wrong CRC, a heartbeat that no longer moves ; good : what a
     requirement on the link reads (a frame rejected is no link) */
  if (P.link && P.t >= P.fnext) { P.fnext = P.t + FRAME.period; if (D.frame !== "freeze") P.seq = (P.seq + 1) & 0xff; P.f = encodeFrame({ seq: P.seq, speed: P.sp * 1000, steer: P.st, stop: P.app }, { bad: D.frame === "bad" }); P.rx = (P.rx + 1) & 0xffff; }
  P.good = P.link && D.frame !== "bad" && D.frame !== "freeze" ? 1 : 0;
  /* the ESC : a pulse of 1,5 ms is neutral (± 25 µs), 2 ms full forward, 1 ms full brake ; the emergency stop's other pole cuts its power once the
     delay of the board has run (« freiner, puis couper ») — until then it obeys the pulse, the brake the software gives included */
  P.est = D.estop ? P.est + dt : 0; P.esc = D.estop && P.est > (M.cutDelay ?? 0) * 1000 ? 0 : 1;
  const pw = out.esc || 1500, u = Math.abs(pw - 1500) <= 25 ? 0 : Math.max(-1000, Math.min(1000, (pw - 1500) * 2)), powered = P.esc === 1 && P.vb > 0.5 * M.cells;
  let a; if (!powered) a = -P.v / M.tauCoast; else if (u > 0) a = ((u / 1000) * M.vFull * (P.vb / (3.7 * M.cells)) - P.v) / M.tau; else if (u < 0) a = (-M.aBrake * -u) / 1000; else a = -P.v / M.tau;
  let v = Math.max(0, P.v + a * h), dx = ((P.v + v) / 2) * h;
  /* the steering : the servo follows its pulse, the heading turns (bicycle model) ; the front moves along the heading, in the plane */
  const target = (((out.servo || 1500) - 1500) / 500) * M.steerMax; P.delta += ((target - P.delta) * h) / M.tauS;
  const dpsi = (((P.v + v) / 2 / M.wheelbase) * Math.tan((P.delta * Math.PI) / 180) * h * 180) / Math.PI, mid = ((P.head + dpsi / 2) * Math.PI) / 180;
  const nx = P.x + dx * Math.cos(mid), ny = P.y + dx * Math.sin(mid), nh = P.head + dpsi;
  /* the obstacle : the body touches it — the vehicle stops against it, the bumper opens */
  if (P.obs && bodyGap(P.obs, nx, ny, nh, M) <= 0) { dx = 0; v = 0; P.contact = 1; P.rate = 0; }
  else { P.x = nx; P.y = ny; P.rate = dpsi / h; P.head = nh; }
  P.pos += dx; P.v = v; P.u = u; P.traction = powered && u > 0 ? 1 : 0;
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
  const D = P.drive, M = P.M, dist = Math.min(M.dMax, beamDist(P));
  return { vbat: Math.round(P.vb * 1000), current: Math.round(P.i * 1000), dist: D.dsens === 0 ? 0 : Math.round(dist * 1000), wheel: D.enc === 0 ? 0 : P.cnt, bumper: P.contact || D.bump ? 1 : 0,
    estop: D.estop ? 1 : 0, link: P.link, speed: Math.round(P.sp * 1000), steer: Math.round(P.st), appStop: P.app, frame: { rx: P.rx, f: P.f }, gyro: Math.round((P.rate + (M.gyroNoise || 0)) * 1000) };      // gyro : m°/s, + turning left
}
/** One line of the record : the vehicle as it is (mm/s, mm, mV, 0,1°, ms), what the software says (ready, stop) and every output it commands.
    last : the ports of the software ; pl : `design.plant` ; refs : the outputs recorded. */
export function vehRecord(P, last, pl, refs) {
  const ready = pl.ready ? last[pl.ready] || 0 : 0, stop = pl.stop ? last[pl.stop] || 0 : 0, d = Math.round(Math.min(99.999, ahead(P)) * 1000); if (ready) P.ready = 1;
  return { t: P.t, v: Math.round(P.v * 1000), sp: Math.round(P.sp * 1000), dist: d, cell: Math.round(P.cell * 1000), vb: Math.round(P.vb * 1000), ia: Math.round(P.i * 1000), soc: Math.round(P.soc * 1000),
    steer: Math.round(P.delta * 10), head: Math.round(P.head * 10), x: Math.round(P.x * 1000), y: Math.round(P.y * 1000), herr: Math.round(Math.abs(wrap(P.head - P.h0)) * 10),
    ox: P.obs ? Math.round(P.obs.x * 1000) : 0, oy: P.obs ? Math.round(P.obs.y * 1000) : 0, or: P.obs ? Math.round(P.obs.r * 1000) : 0, contact: P.contact, bump: P.drive.bump ? 1 : 0, estop: P.drive.estop || P.app ? 1 : 0, link: P.good, traction: P.traction, esc: P.esc, ready, stop, drv: P.drv, powered: 1,
    state: stop ? (P.ready ? 2 : 3) : P.v > 0.02 ? 0 : 1, out: refs.map((r) => (last[r] ? 1 : 0)) };      // stopped before it was ever ready : not ready yet
}
/* ---------- the plane : the body, the beam, the corridor ahead ---------- */
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
/* the body : a rectangle from the front (x, y) back by its length, its width across ; the gap between it and a post (≤ 0 : they touch) */
function bodyGap(o, x, y, head, M) {
  const h = (head * Math.PI) / 180, ux = Math.cos(h), uy = Math.sin(h), dx = o.x - x, dy = o.y - y, a = dx * ux + dy * uy, b = -dx * uy + dy * ux;
  const ca = Math.max(-M.length, Math.min(0, a)), cb = Math.max(-M.width / 2, Math.min(M.width / 2, b)); return Math.hypot(a - ca, b - cb) - o.r;
}
/* the distance sensor : three rays from the front, at the heading and at the two edges of its beam ; the nearest hit (Infinity : nothing) */
function beamDist(P) {
  if (!P.obs) return Infinity; const o = P.obs, M = P.M; let best = Infinity;
  for (const k of [-1, 0, 1]) { const h = ((P.head + k * (M.beam || 0)) * Math.PI) / 180, ux = Math.cos(h), uy = Math.sin(h), dx = o.x - P.x, dy = o.y - P.y, p = dx * ux + dy * uy, q2 = dx * dx + dy * dy - p * p;
    if (p > 0 && q2 <= o.r * o.r) best = Math.min(best, Math.max(0, p - Math.sqrt(o.r * o.r - q2))); }
  return best;
}
/* what lies AHEAD, in the corridor the body sweeps : the distance to the near face of a post the vehicle would hit going straight (Infinity :
   nothing ahead) — the « distance de l'obstacle » a requirement means, judged on the record */
function ahead(P) {
  if (!P.obs) return Infinity; const o = P.obs, M = P.M, h = (P.head * Math.PI) / 180, ux = Math.cos(h), uy = Math.sin(h), dx = o.x - P.x, dy = o.y - P.y, a = dx * ux + dy * uy, b = -dx * uy + dy * ux;
  if (Math.abs(b) >= M.width / 2 + o.r || a + o.r <= 0) return Infinity; const e = Math.max(0, Math.abs(b) - M.width / 2); return Math.max(0, a - Math.sqrt(Math.max(0, o.r * o.r - e * e)));
}
/** The record of a mission as CSV : one line every 0,1 s — the columns a record of the rig brings back (pcba/hil_runs.js VEH_RECORD_FORMAT). */
export function vehRecordCsv(L, names = {}) {
  if (!L || !L.rec) return ""; const q = (h) => (/[",]/.test(h) ? `"${h.replace(/"/g, '""')}"` : h);
  const head = ["t (s)", "speed (m/s)", "setpoint (m/s)", "distance (m)", "cell (V)", "battery (V)", "current (A)", "contact", "bumper", "estop", "link", "traction", "esc powered", "ready", "stop", "driven (s)", "state", ...L.recRefs.map((r) => names[r] || r)];
  return `${[head.map(q).join(","), ...L.rec.map((x) => [x.t / 1000, x.v / 1000, x.sp / 1000, x.dist / 1000, x.cell / 1000, x.vb / 1000, x.ia / 1000, x.contact, x.bump, x.estop, x.link, x.traction, x.esc ?? 1, x.ready, x.stop, x.drv / 1000, x.state, ...x.out].join(","))].join("\r\n")}\r\n`;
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
