/* DynamiteOrbit.ai — THE ROVER'S SOFTWARE (the official mechatronic example, fictitious — v0.285.0 ; JP, 30 novembre 2026 : « le Rover, exemple
   mécatronique officiel dans chaque section »). The software of the interface board RVR-PCBA (web/js/demo/demo_rover_board*.js), drawn with the
   blocks of the library and aligned on the nets of its microcontroller : the battery on AIN0, the current on AIN1, the distance sensor on AIN2,
   the wheel encoder on the timer of DIN0 · DIN1 · DIN4, the bumper on DIN2, the emergency stop on DIN3, the ESC on PWM_A, the steering servo on
   PWM_B, the two LEDs and the buzzer ; the frames of the onboard computer on UART0 (UART_RX, PA11) read by the « Communiquer » block
   (v0.286.0, sw/sw_frame.js) : its heartbeat, the speed and the steering it asks, the emergency stop of the phone application, a CRC.
   What it does : the speed asked, held under 0,9 m/s, under 0,25 m/s when an obstacle is nearer than 2 m, the brake under 0,3 m ; stopped by
   a fault — the emergency stop of the robot or of the application, the bumper, no good frame for 0,2 s, the battery under 6,82 V (held until
   the next power-on), the encoder that no longer counts while the traction pulls (held), the distance sensor unplugged — and until it has been
   ready once : the sensors valid and the link up for 2 s. Every value is an EXAMPLE, typical of such a robot, to confirm. Pure data. */

import { flowLayout } from "../sw/sw_blocks.js";

const BOARD = "RVR-PCBA";
const OBJ = (id, kind, name, params = {}, more = {}) => ({ id, kind, name, params, sure: [], x: 0, y: 0, ...more });
const HW = (net, pin, also) => ({ hw: { board: BOARD, net, pin, ...(also ? { also } : {}) } });
const OR = (id, name, a, b) => [OBJ(id, "logic", name, { op: "OR" }), [a, `${id}.a`], [b, `${id}.b`]];

/** The scenario of the example (the C test replays it) : powered at 7,4 V, nothing ahead, the frames from 0,3 s ; the computer asks 1 m/s at
    2,5 s ; the wheel turns ; two frames with a wrong CRC at 4 s, two with a frozen heartbeat at 4,5 s (rejected, the link holds) ; an obstacle
    seen at 0,9 m at 4,4 s — the avoidance starts, the gyrometer turns —, then nearer than 0,3 m at 5,3 s ; the emergency stop is pressed at
    5,5 s ; the computer falls silent at 6,2 s. Points [ms, counts]. */
function scenario() {
  const wheel = [[0, 0]]; let c = 0, v = 0;
  for (let t = 50; t <= 7000; t += 50) { v = t < 2600 || t > 5600 ? Math.max(0, v - 150) : Math.min(900, v + 60); c = (c + Math.round((v * 50 * 5) / 1000)) % 65536; wheel.push([t, c]); }
  return { steps: 700, pins: {
    ain_vbat: { points: [[0, 2915]] }, ain_i: { points: [[0, 180], [2600, 260]] }, ain_dist: { points: [[0, 3723], [4000, 1489], [4400, 900], [4700, 3100], [5300, 310]] }, qei: { points: wheel },
    din_bump: { points: [[0, 0]] }, din_estop: { points: [[0, 0], [5500, 1]] },
    gyro: { points: [[0, 0], [3000, 8000], [4000, 0], [4500, 25000], [4900, -5000], [5200, 0]] },
    uart: { frames: { start: 300, every: 50, speed: [[0, 0], [2500, 1000]], steer: [[0, 0], [3000, 300]], stop: [[0, 0]], bad: [[4000, 4100]], freeze: [[4500, 4600]], silent: [[6200, 7100]] } } } };
}

/** The Rover's software, laid out from left to right. */
export function roverSoftware() {
  const items = [
    /* ---------- the board's inputs ---------- */
    OBJ("ain_vbat", "pin_adc", "Voie : tension de la batterie", { channel: 0 }, HW("AIN0", "U3.PA27")),
    OBJ("ain_i", "pin_adc", "Voie : courant de la batterie", { channel: 1 }, HW("AIN1", "U3.PA26")),
    OBJ("ain_dist", "pin_adc", "Voie : capteur de distance", { channel: 2 }, HW("AIN2", "U3.PA25")),
    OBJ("qei", "pin_qei", "Entrée : codeur de roue", { channel: 8, mm_k: 200, window: 50 }, HW("DIN0", "U3.PB6", ["DIN1", "DIN4"])),
    OBJ("din_bump", "pin_din", "Entrée : pare-chocs", { pin: 2 }, HW("DIN2", "U3.PB8")),
    OBJ("din_estop", "pin_din", "Entrée : arrêt d'urgence", { pin: 3 }, HW("DIN3", "U3.PB9")),
    OBJ("uart", "uart_frame", "Entrée : trame de l'ordinateur de bord", { channel: 0, timeout: 200 }, HW("UART_RX", "U3.PA11")),      // « Communiquer » (v0.286.0)
    OBJ("gyro", "pin_gyro", "Entrée : gyromètre de la centrale inertielle", { channel: 0 }, HW("I2C_SDA", "U3.PA0", ["I2C_SCL", "IMU_INT"])),      // the IMU of the board, read over I2C (v0.286.0)
    /* ---------- acquire ---------- */
    [OBJ("vbat", "analog_in", "Battery voltage", { unit: "mV", num: 63, den: 20, offset: 0, lo: 5000, hi: 9000, n: 8 }), ["ain_vbat.counts", "vbat.counts"]],
    [OBJ("ibat", "analog_in", "Battery current", { unit: "mA", num: 100, den: 11, offset: 0, lo: -500, hi: 30000, n: 4 }), ["ain_i.counts", "ibat.counts"]],
    [OBJ("dist", "analog_in", "Obstacle distance", { unit: "mm", num: 1, den: 1, offset: 0, lo: 80, hi: 3100, n: 4 }), ["ain_dist.counts", "dist.counts"]],
    [OBJ("bump", "debounce", "Bumper", { t: 20 }), ["din_bump.level", "bump.in"]],
    [OBJ("estop", "debounce", "Emergency stop", { t: 20 }), ["din_estop.level", "estop.in"]],
    /* ---------- decide ---------- */
    [OBJ("lost", "logic", "Link lost", { op: "NOT" }), ["uart.ok", "lost.a"]],      // no good frame for 0,2 s : the timeout of the frame block
    [OBJ("near", "limit", "Slow zone", { unit: "mm", above: 0, trip: 2000, clear: 2100, delay: 0 }), ["dist.value", "near.value"]],
    [OBJ("close", "limit", "Stop zone", { unit: "mm", above: 0, trip: 300, clear: 400, delay: 0 }), ["dist.value", "close.value"]],
    [OBJ("dist_bad", "logic", "Distance sensor lost", { op: "NOT" }), ["dist.valid", "dist_bad.a"]],
    [OBJ("low", "limit", "Low battery", { unit: "mV", above: 0, trip: 6820, clear: 7400, delay: 1000 }), ["vbat.value", "low.value"]],
    [OBJ("low_latch", "fault_latch", "Low battery, held"), ["low.trip", "low_latch.a"]],
    [OBJ("ok_sens", "logic", "Sensors valid", { op: "AND" }), ["vbat.valid", "ok_sens.a"], ["dist.valid", "ok_sens.b"]],
    [OBJ("ok_all", "logic", "Sensors and link", { op: "AND" }), ["ok_sens.y", "ok_all.a"], ["uart.ok", "ok_all.b"]],
    [OBJ("rdy", "on_delay", "Ready", { pt: 2000 }), ["ok_all.y", "rdy.in"]],
    [OBJ("boot_done", "fault_latch", "Ready once"), ["rdy.q", "boot_done.a"]],
    [OBJ("not_boot", "logic", "Not ready yet", { op: "NOT" }), ["boot_done.fault", "not_boot.a"]],
    /* a broken encoder : the traction pulls, the wheel says nothing — the command of the step before, so that no loop closes */
    [OBJ("u_on", "limit", "Traction pulls", { unit: "‰", above: 1, trip: 150, clear: 100, delay: 0 }), ["ctl.u", "u_on.value", 1]],
    [OBJ("v_zero", "limit", "Wheel still", { unit: "mm/s", above: 0, trip: 20, clear: 40, delay: 0 }), ["qei.speed", "v_zero.value"]],
    [OBJ("stall_and", "logic", "Pulls, does not turn", { op: "AND" }), ["u_on.trip", "stall_and.a"], ["v_zero.trip", "stall_and.b"]],
    [OBJ("stall_t", "on_delay", "Encoder silent", { pt: 50 }), ["stall_and.y", "stall_t.in"]],
    [OBJ("stall_latch", "fault_latch", "Encoder fault, held"), ["stall_t.q", "stall_latch.a"]],
    OR("f1", "Emergency stops", "estop.out", "uart.stop"), OR("f2", "Fault : + bumper", "f1.y", "bump.out"), OR("f3", "Fault : + link", "f2.y", "lost.y"),
    OR("f4", "Fault : + battery", "f3.y", "low_latch.fault"), OR("f5", "Fault : + encoder", "f4.y", "stall_latch.fault"), OR("fault", "Fault", "f5.y", "dist_bad.y"),
    OR("s1", "Stop : + stop zone", "fault.y", "close.trip"), OR("stop", "Stop", "s1.y", "not_boot.y"),
    /* going around an obstacle (DEMO2-28, v0.286.0) : the heading of the gyrometer, four legs measured by the wheel ; slow while it lasts */
    [OBJ("go", "logic", "May move", { op: "NOT" }), ["stop.y", "go.a"]],
    [OBJ("avoid", "avoid", "Obstacle avoidance", { trig: 1000, angle: 40000, leg: 1000, pass: 1000, kh: 40, turn: 1000, side: 1 }), ["dist.value", "avoid.dist"], ["gyro.rate", "avoid.rate"], ["qei.speed", "avoid.speed"], ["uart.steer", "avoid.steer"], ["go.y", "avoid.go"]],
    OR("slow", "Slow : zone or avoiding", "near.trip", "avoid.active"),
    /* ---------- control ---------- */
    [OBJ("ctl", "speed_ctrl", "Speed control", { unit: "mm/s", vmax: 900, vslow: 250, accel: 1500, kp: 400, ki: 800, umax: 1000, slew: 3000, brake: -1000 }),
      ["uart.speed", "ctl.sp"], ["qei.speed", "ctl.pv"], ["slow.y", "ctl.slow"], ["stop.y", "ctl.stop"]],
    /* ---------- the board's outputs ---------- */
    [OBJ("esc", "servo_pwm", "Sortie : ESC", { channel: 0, center: 1500, span: 500, safe: -1000 }, HW("PWM_A", "U3.PA15")), ["ctl.u", "esc.cmd"], ["stop.y", "esc.inhibit"]],
    [OBJ("servo", "servo_pwm", "Sortie : servo de direction", { channel: 1, center: 1500, span: 500, safe: 0 }, HW("PWM_B", "U3.PA16")), ["avoid.steer", "servo.cmd"], ["lost.y", "servo.inhibit"]],
    [OBJ("led_ok", "pin_dout", "LED verte : prêt", { pin: 7 }, { device: "led", ...HW("LED_STATUS", "U3.PA7") }), ["rdy.q", "led_ok.level"]],
    [OBJ("led_fault", "pin_dout", "LED rouge : défaut", { pin: 9 }, { device: "led", ...HW("LED_FAULT", "U3.PA9") }), ["fault.y", "led_fault.level"]],
    [OBJ("buzzer", "pin_dout", "Buzzer : batterie faible", { pin: 13 }, { device: "buzzer", ...HW("DOUT0", "U3.PB3") }), ["low_latch.fault", "buzzer.level"]],
  ];
  const objects = [], wires = [];
  for (const it of items) { if (!Array.isArray(it)) { objects.push(it); continue; } const [o, ...W] = it; objects.push(o); for (const [from, to, delay] of W) wires.push({ from, to, ...(delay ? { delay: true } : {}) }); }
  const d = { id: "RVR-SW", name: "Logiciel du Rover — exemple", cpu: "mspm0g3507_pt", period: 10, board: BOARD, objects, wires, scenario: scenario(),
    /* the vehicle on the bench (sw/sw_vehicle.js) : the pins it drives — the keys the devices of the Table du labo give (pcba/lab_field.js) — and the outputs it obeys */
    plant: { kind: "vehicle", vbat: "ain_vbat", current: "ain_i", dist: "ain_dist", wheel: "qei", bumper: "din_bump", estop: "din_estop", frame: "uart", gyro: "gyro",
      esc: "esc", servo: "servo", ready: "rdy.q", stop: "stop.y", fault: "fault.y" } };
  const at = flowLayout(d); for (const o of d.objects) if (at[o.id]) Object.assign(o, at[o.id]);
  return d;
}
export const ROVER_SW_ID = "RVR-SW";
