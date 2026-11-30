/* DynamiteOrbit.ai — Logiciel : the blocks of a small VEHICLE (the Rover, the official mechatronic example, v0.285.0 — JP, 30 novembre 2026 :
   « montrer des exemples mécatroniques autre qu'une batterie »). Three kinds a robot or a small vehicle carries, whatever its maker :
     pin_qei     the quadrature encoder interface of a timer : the hardware counts the edges of A and B (and the index) ; the software reads the
                 counter, a 16-bit number that wraps, and makes a speed of it over a window — the way a timer in encoder mode is read ;
     servo_pwm   the command pulse of an RC servo or an ESC : 1 to 2 ms every 20 ms — a command in ‰ (−1000 to 1000) becomes the width of the
                 pulse ; inhibited, the pulse of a SAFE command (an ESC brakes, a servo centres) ;
     speed_ctrl  the speed of a vehicle held : the setpoint asked, under a ceiling, lower in a slow zone, nothing in a stop zone ; rising no
                 faster than an acceleration ; a PI on the measured speed whose integral is cleared and whose command is the BRAKE whenever
                 the allowed speed is 0 ; the command rises no faster than a slew rate (a broken encoder cannot make it jump) ;
     uart_frame  « Communiquer » (v0.286.0) : the frames of the onboard computer on a UART (sw/sw_frame.js) — the HAL counts them and gives the
                 last one ; the block checks its CRC, rejects it when the heartbeat did not move, and says the link lost when no good frame
                 came for a timeout ; then the setpoints it gives are 0 ;
     pin_gyro    the yaw rate of the gyrometer of an IMU (v0.286.0), read by the HAL over I2C, in m°/s ;
     avoid       going around an obstacle (v0.286.0, DEMO2-28 of the Rover) : the heading integrated from the gyrometer, a state machine of four
                 legs measured by the wheel — out at an angle, past it parallel, back at the angle, then the heading of before — steered by a
                 proportional heading controller. A single distance sensor ahead does not say on which side the obstacle overhangs : the side
                 is a parameter, said as such.
   Each is a step in whole numbers, written ONCE : the browser simulates it, sw/sw_c_robot.js writes its C, and the C must print what this
   file gives (back to back). The figures are EXAMPLES, typical of a small robot, said as such — none is that of a component or a project.
   What it follows : the encoder mode of a microcontroller timer, the 50 Hz pulse of RC servos and ESCs (1 to 2 ms, 1,5 ms neutral), a PI with
   reset and anti-windup. Pure : no page. */

import { QUANTITY_UNITS } from "./sw_kinds_more.js";
import { crc16 } from "./rs485_link.js";

const B = { unit: "0/1", min: 0, max: 1 }, MS = "ms", BIG = 10000000, div = (a, b) => Math.trunc(a / b);      // a division as C makes it : toward zero
const P = (key, label, value, unit, text, o = {}) => ({ key, label, value, unit, text, ...o });
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapM = (a) => { let x = a % 360000; if (x >= 180000) x -= 360000; else if (x < -180000) x += 360000; return x; };      // an angle in m°, into [−180°, 180°) — as C's % (toward zero) then corrected

export const ROBOT_KINDS = {
  pin_qei: { nature: "pin", label: "Quadrature encoder input (timer)", fr: "entrée de codeur en quadrature (minuterie)", icon: "refresh",
    text: "Une minuterie du microcontrôleur en mode codeur : elle compte les fronts des voies A et B. Le logiciel lit le compteur (16 bits, qui fait le tour) et en fait une vitesse, sur une fenêtre de temps.",
    ports: { in: [], out: [{ key: "speed", label: "speed", unit: "mm/s", min: -BIG, max: BIG }] },
    params: [P("channel", "Minuterie", 8, "", "Le numéro de la minuterie en mode codeur, lu sur la carte.", { min: 0, max: 15 }),
      P("mm_k", "Distance pour 1000 impulsions", 200, "mm", "Ce que la roue parcourt pendant 1000 impulsions comptées (quatre fronts par trait) : la roue, le codeur, le réducteur.", { min: 1, max: 1000000 }),
      P("window", "Fenêtre de mesure", 50, MS, "Sur combien de temps les impulsions sont comptées avant de donner une vitesse : plus long, plus précis, plus lent.", { min: 10, max: 2000 })],
    pin: "qei", init: () => ({ last: 0, primed: 0, acc: 0, t: 0, speed: 0 }),
    step(s, c, i, dt) { const n = (i.count || 0) & 0xffff; if (!s.primed) { s.last = n; s.primed = 1; } let d = n - s.last; if (d > 32767) d -= 65536; else if (d < -32768) d += 65536;
      s.last = n; s.acc += d; s.t += dt; if (s.t >= c.window) { s.speed = div(s.acc * c.mm_k, s.t); s.acc = 0; s.t = 0; } return { speed: s.speed }; } },
  servo_pwm: { nature: "pin", label: "Servo / ESC pulse output", fr: "sortie d'impulsion servo ou ESC", icon: "flow",
    text: "La broche d'une minuterie qui donne l'impulsion de commande d'un servo ou d'un ESC : 1 à 2 ms toutes les 20 ms, 1,5 ms au neutre. Une commande en ‰ devient la largeur de l'impulsion ; inhibée, c'est la commande sûre (un ESC freine, un servo se centre).",
    ports: { in: [{ key: "cmd", label: "command", unit: "‰", min: -1000, max: 1000 }, { key: "inhibit", label: "inhibit", ...B, free: 1 }], out: [{ key: "pulse", label: "pulse", unit: "µs", min: 500, max: 2500 }] },
    params: [P("channel", "Voie de la minuterie", 0, "", "La voie de comparaison de la minuterie qui sort l'impulsion, lue sur la carte.", { min: 0, max: 15 }),
      P("center", "Impulsion au neutre", 1500, "µs", "La largeur qui veut dire « rien » : moteur arrêté, roues droites.", { min: 500, max: 2500 }),
      P("span", "Demi-course", 500, "µs", "Ce que la largeur gagne à pleine commande (1000 ‰) : 500 µs donne 1 à 2 ms.", { min: 1, max: 1000 }),
      P("safe", "Commande sûre, inhibée", 0, "‰", "Ce que la sortie commande quand l'entrée « inhibit » est à 1 : −1000 ‰ fait freiner un ESC, 0 centre un servo.", { min: -1000, max: 1000 })],
    pin: "pwm", init: () => ({}),
    step(s, c, i) { const u = i.inhibit ? c.safe : clamp(i.cmd, -1000, 1000); return { pulse: c.center + div(u * c.span, 1000) }; } },
  speed_ctrl: { nature: "control", label: "Vehicle speed control", fr: "régulation de vitesse d'un véhicule", icon: "param",
    text: "Tient la vitesse d'un véhicule : la consigne demandée, sous un plafond, plus bas dans une zone lente, nulle dans une zone d'arrêt ; elle monte au plus à l'accélération donnée. Un régulateur PI la suit sur la vitesse mesurée ; quand la vitesse permise est nulle, l'intégrale est remise à zéro et la commande est le FREIN. La commande ne monte qu'à sa pente : un codeur qui lâche ne la fait pas sauter.",
    ports: { in: [{ key: "sp", label: "setpoint", unit: "*", min: -BIG, max: BIG }, { key: "pv", label: "measure", unit: "*", min: -BIG, max: BIG }, { key: "slow", label: "slow zone", ...B, free: 1 }, { key: "stop", label: "stop", ...B, free: 1 }],
      out: [{ key: "y", label: "allowed", unit: "*", min: 0, max: "vmax" }, { key: "u", label: "command", unit: "‰", min: "brake", max: "umax" }] },
    params: [P("unit", "Unité de la vitesse", "mm/s", "", "La même pour la consigne et la mesure.", { choices: QUANTITY_UNITS }),
      P("vmax", "Plafond", 900, "*", "La vitesse la plus haute permise, quoi que l'on demande.", { min: 0, max: BIG }),
      P("vslow", "Plafond en zone lente", 250, "*", "La vitesse permise tant que l'entrée « slow zone » est à 1.", { min: 0, max: BIG }),
      P("accel", "Accélération de la consigne", 1500, "unités/s", "De combien la vitesse permise monte en une seconde, au plus ; elle descend d'un coup.", { min: 1, max: BIG }),
      P("kp", "Gain proportionnel", 400, "‰ / 1000", "La commande (en ‰) que donne un écart de 1000 unités, à lui seul.", { min: 0, max: 100000 }),
      P("ki", "Gain intégral", 800, "‰ / 1000 / s", "Ce que la commande gagne chaque seconde pour un écart de 1000 unités qui dure.", { min: 0, max: 100000 }),
      P("umax", "Commande maximale", 1000, "‰", "La plus grande commande de traction.", { min: 1, max: 1000 }),
      P("slew", "Pente de la commande", 3000, "‰/s", "De combien la commande monte en une seconde, au plus ; elle descend d'un coup.", { min: 1, max: 1000000 }),
      P("brake", "Commande de frein", -1000, "‰", "La commande quand la vitesse permise est nulle : −1000 ‰ freine à fond.", { min: -1000, max: 0 })],
    init: () => ({ r: 0, acc: 0, u: 0 }),
    step(s, c, i, dt) { const top = i.slow ? c.vslow : c.vmax, want = i.stop ? 0 : clamp(i.sp, 0, top);
      s.r = want > s.r ? Math.min(want, s.r + div(c.accel * dt, 1000)) : want;
      if (!s.r) { s.acc = 0; s.u = c.brake; return { y: 0, u: c.brake }; }
      const e = s.r - i.pv; s.acc = clamp(s.acc + c.ki * e * dt, 0, c.umax * 1000000);
      const u = clamp(div(c.kp * e, 1000) + div(s.acc, 1000000), 0, c.umax);
      s.u = u > s.u ? Math.min(u, Math.max(s.u, 0) + div(c.slew * dt, 1000)) : u; return { y: s.r, u: s.u }; } },
  uart_frame: { nature: "pin", family: "comm", label: "Serial frame input (UART)", fr: "trame reçue sur une liaison série (UART)", icon: "link",
    text: "La liaison série de l'ordinateur de bord : la couche matérielle compte les trames et donne la dernière (huit octets : battement de cœur, consignes, drapeaux, CRC). Le bloc vérifie le CRC, refuse une trame dont le battement de cœur n'a pas bougé, et dit la liaison perdue quand aucune bonne trame n'est venue depuis le délai ; ses consignes sont alors à 0.",
    ports: { in: [], out: [{ key: "speed", label: "speed setpoint", unit: "mm/s", min: 0, max: 65535 }, { key: "steer", label: "steering setpoint", unit: "‰", min: -1000, max: 1000 },
      { key: "stop", label: "app stop", ...B }, { key: "ok", label: "link ok", ...B }, { key: "bad", label: "frames rejected", unit: "count", min: 0, max: 65535 }] },
    params: [P("channel", "UART", 0, "", "Le numéro de la liaison série du microcontrôleur, lu sur la carte.", { min: 0, max: 3 }),
      P("timeout", "Délai sans bonne trame", 200, MS, "Au-delà, la liaison est dite perdue : quatre trames de 50 ms manquées.", { min: 20, max: 5000 })],
    pin: "uart", init: () => ({ last: 0, primed: 0, any: 0, seq: 0, age: 0, speed: 0, steer: 0, stop: 0, bad: 0 }),
    step(s, c, i, dt) { const fr = i.frame || { rx: 0, f: [] }, rx = (fr.rx || 0) & 0xffff, f = fr.f || [], b = (k) => (f[k] || 0) & 0xff;
      if (!s.primed) { s.last = rx; s.primed = 1; } s.age = Math.min(s.age + dt, 1000000);
      if (rx !== s.last) { s.last = rx;
        if ((crc16([b(0), b(1), b(2), b(3), b(4), b(5)]) & 0xffff) !== (b(6) | (b(7) << 8))) s.bad = (s.bad + 1) & 0xffff;
        else if (!s.any || b(0) !== s.seq) { s.any = 1; s.seq = b(0); s.age = 0; s.speed = b(1) | (b(2) << 8); const st = b(3) | (b(4) << 8); s.steer = clamp(st > 32767 ? st - 65536 : st, -1000, 1000); s.stop = b(5) & 1; } }
      const ok = s.any && s.age < c.timeout ? 1 : 0;
      return { speed: ok ? s.speed : 0, steer: ok ? s.steer : 0, stop: ok ? s.stop : 0, ok, bad: s.bad }; } },
  pin_gyro: { nature: "pin", label: "Gyrometer yaw rate (IMU, I2C)", fr: "taux de lacet du gyromètre (centrale inertielle, I2C)", icon: "refresh",
    text: "Le gyromètre de la centrale inertielle de la carte : la couche matérielle le lit par l'I2C et donne le taux de lacet, en millidegrés par seconde (+ en tournant à gauche).",
    ports: { in: [], out: [{ key: "rate", label: "yaw rate", unit: "m°/s", min: -2000000, max: 2000000 }] },
    params: [P("channel", "Centrale inertielle", 0, "", "Le numéro de la centrale sur son bus, lu sur la carte.", { min: 0, max: 3 })], pin: "imu", init: () => ({}), step: () => ({}) },
  avoid: { nature: "control", label: "Obstacle avoidance (heading, four legs)", fr: "contournement d'un obstacle", icon: "flow",
    text: "Contourne un obstacle vu devant : le cap intégré du gyromètre, quatre étapes mesurées par la roue — sortir en biais, longer, revenir en biais, reprendre le cap d'avant — braquées par un régulateur de cap. Hors manœuvre, le braquage demandé passe tel quel ; arrêté, la manœuvre est abandonnée.",
    ports: { in: [{ key: "dist", label: "distance ahead", unit: "mm", min: 0, max: BIG }, { key: "rate", label: "yaw rate", unit: "m°/s", min: -BIG, max: BIG }, { key: "speed", label: "speed", unit: "mm/s", min: -BIG, max: BIG },
      { key: "steer", label: "steering asked", unit: "‰", min: -1000, max: 1000 }, { key: "go", label: "may move", ...B, free: 1 }],
      out: [{ key: "steer", label: "steering", unit: "‰", min: -1000, max: 1000 }, { key: "active", label: "avoiding", ...B }, { key: "head", label: "heading", unit: "m°", min: -180000, max: 180000 }] },
    params: [P("trig", "Distance de déclenchement", 1000, "mm", "Un obstacle vu plus près que cela, en roulant : la manœuvre commence.", { min: 100, max: 10000 }),
      P("angle", "Angle de sortie", 30000, "m°", "De combien le cap s'écarte pour sortir, puis pour revenir.", { min: 5000, max: 80000 }),
      P("leg", "Longueur de la sortie et du retour", 1000, "mm", "Ce que la roue parcourt en biais, à la sortie comme au retour.", { min: 100, max: 10000 }),
      P("pass", "Longueur du passage", 1000, "mm", "Ce que la roue parcourt, parallèle, à côté de l'obstacle.", { min: 100, max: 10000 }),
      P("kh", "Gain du régulateur de cap", 40, "‰/°", "Le braquage (en ‰) pour un degré d'écart au cap visé.", { min: 1, max: 1000 }),
      P("turn", "Braquage maximal", 1000, "‰", "Le plus grand braquage de la manœuvre.", { min: 1, max: 1000 }),
      P("side", "Côté", 1, "", "1 : contourner par la gauche, −1 : par la droite. Un seul capteur, de face, ne dit pas de quel côté l'obstacle déborde.", { min: -1, max: 1 })],
    init: () => ({ st: 0, hd: 0, racc: 0, ref: 0, s: 0, dacc: 0 }),
    step(s, c, i, dt) { s.racc += i.rate * dt; const q = div(s.racc, 1000); s.hd = wrapM(s.hd + q); s.racc -= q * 1000;
      if (s.st) { s.dacc += Math.max(0, i.speed) * dt; const m = div(s.dacc, 1000); s.s += m; s.dacc -= m * 1000; }
      if (!i.go) s.st = 0;
      else if (!s.st) { if (i.dist > 0 && i.dist < c.trig && i.speed > 30) { s.st = 1; s.ref = s.hd; s.s = 0; s.dacc = 0; } }
      else if (s.st === 1 && s.s >= c.leg) { s.st = 2; s.s = 0; } else if (s.st === 2 && s.s >= c.pass) { s.st = 3; s.s = 0; } else if (s.st === 3 && s.s >= c.leg) { s.st = 4; s.s = 0; }
      if (!s.st) return { steer: clamp(i.steer, -1000, 1000), active: 0, head: s.hd };
      const side = c.side < 0 ? -1 : 1, target = wrapM(s.ref + (s.st === 1 ? side * c.angle : s.st === 3 ? -side * c.angle : 0)), err = wrapM(target - s.hd);
      if (s.st === 4 && Math.abs(err) < 3000) { s.st = 0; return { steer: clamp(i.steer, -1000, 1000), active: 0, head: s.hd }; }
      return { steer: clamp(div(c.kh * err, 1000), -c.turn, c.turn), active: 1, head: s.hd }; } },
};
/** What a design of these kinds must check, for the guide. → [{ level, text, obj, field }] */
export function robotProblems(o, c) {
  const out = [], say = (level, text, field) => out.push({ level, text, obj: o.id, field });
  if (o.kind === "speed_ctrl" && c.vslow > c.vmax) say("error", `${o.name} : le plafond en zone lente (${c.vslow}) dépasse le plafond (${c.vmax}).`, "vslow");
  if (o.kind === "servo_pwm" && (c.center - c.span < 500 || c.center + c.span > 2500)) say("check", `${o.name} : l'impulsion va de ${c.center - c.span} à ${c.center + c.span} µs — hors de ce qu'un servo ou un ESC lit d'ordinaire (1000 à 2000 µs).`, "span");
  return out;
}
/** The sort of pin each pin kind is : what the board gives it. */
export const PIN_SORTS = { ain: "voie analogique", din: "entrée logique", dout: "sortie logique", pwm: "sortie d'impulsion (minuterie)", qei: "entrée de codeur (minuterie)", uart: "liaison série (UART)", imu: "centrale inertielle (I2C)" };
/** A pin the software COMMANDS (an output of the board) : a logic output or a pulse. */
export const outPin = (K) => !!K && (K.pin === "dout" || K.pin === "pwm");
