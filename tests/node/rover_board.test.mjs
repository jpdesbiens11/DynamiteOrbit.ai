/* The Rover, the official mechatronic example of the Électronique sections (JP, 30 novembre 2026 : « montrer des exemples mécatroniques autre
   qu'une batterie… les étudiants du bacc en conception » ; « on doit pouvoir montrer chaque exemple de section et aussi supprimer ces exemples ») :
   its interface board built of the block templates only, routed and clean ; every device it serves reaches a pin of its microcontroller ; the
   devices of its system read on the Table du labo ; the HIL rig generated from it ; the Labo plan ; offered and taken out in each section.
     node --test tests/node/rover_board.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { roverBoard, ROVER_BOARD_ID } from "../../web/js/demo/demo_rover_board.js";
import { BLOCKS, buildBlock } from "../../web/js/pcba/blocks.js";
import { erc } from "../../web/js/pcba/erc.js";
import { checkBoard } from "../../web/js/pcba/drc.js";
import { routeStats } from "../../web/js/pcba/route.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { mcuNets } from "../../web/js/sw/sw_blocks.js";
import { cpuOf } from "../../web/js/sw/sw_cpu.js";
import { cpuBoardProblems } from "../../web/js/sw/sw_blocks.js";
import { tableOf, putBoard, benchFeeds } from "../../web/js/pcba/lab_table.js";
import { FIELD, FIELD_KINDS, fieldDevices, fieldLoose, fieldIssues, fieldForce, fieldTaken, setFieldOn } from "../../web/js/pcba/lab_field.js";
import { rigOf, rigIssues, mcuReach, INSTRUMENTS, FAULTS, NATURES, channelName, wiringOf } from "../../web/js/pcba/hil_rig.js";
import { powerTree, boardTests, runBoardTest } from "../../web/js/pcba/lab_board.js";
import { blockTests, runTest } from "../../web/js/pcba/lab_bench.js";
import { boardSheets } from "../../web/js/pcba/lab_plan.js";
import { EXAMPLES, asExample, examplesIn, dropExample, exampleName } from "../../web/js/core/examples.js";
import { FIELD_ICONS } from "../../web/js/modules/elab_field.js";
import { NEWS } from "../../web/js/core/whats_new.js";
import { methodById } from "../../web/js/core/methods.js";
import { syncTwins } from "../../web/js/pcba/twin.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const board = roverBoard();
const project = () => { const b = asExample(roverBoard(), "roverBoard"), p = { id: "p", name: "Essai", parts: [], assemblies: [], boards: [b] }; const t = (p.labTable = tableOf(p)); t.boards.push(b.id); return p; };
const netOf = (b, pin) => ((b.nets || []).find((n) => n.pins.includes(pin)) || {}).name;

test("the board : built from its functions with the block templates of the platform only, written by its tool, under 500 lines a file", () => {
  assert.equal(board.id, ROVER_BOARD_ID); assert.equal(board.name, "Carte d'interface du Rover");
  assert.ok(board.blocks.every((x) => BLOCKS[x.template]), "every block is a template of the catalogue");
  const T = board.blocks.map((x) => x.template);
  for (const t of ["conn_power", "input_protection", "buck", "ldo", "mcu", "vbus_sense", "shunt", "imu", "encoder_in", "amp", "contact_in", "servo_out", "delay_off", "led", "buzzer", "conn_swd", "test"]) assert.ok(T.includes(t), t);
  assert.equal(T.filter((t) => t === "servo_out").length, 2); assert.equal(T.filter((t) => t === "contact_in").length, 2);
  assert.equal(board.parts.length, 107); assert.deepEqual(board.board.size, [100, 72]); assert.equal(board.board.layers, 4); assert.equal(board.rules.fab, "jlc"); assert.equal(board.board.holes.length, 4);
  assert.deepEqual(board.planes, [{ net: "GND", layer: "in1" }, { net: "+5V", layer: "in2" }], "the 5 V of the onboard computer (3 A, the supply recommended for it ; 3,5 A with the board) is the plane, the 3,3 V is routed");
  const bk = board.blocks.find((x) => x.template === "buck"); assert.equal(bk.params.iout, 3.5); assert.equal(board.parts.find((p) => p.block === bk.id && p.local === "U").comp, "U-BUCK-SOIC8-EP", "above 3 A : the 5 A class");
  assert.ok(!board.parts.some((p) => /CAN/.test(p.role || "")), "the board talks UART to its computer : no CAN in its words");
  assert.ok(board.functions.filter((f) => f.kind === "principale").length >= 10 && board.functions.every((f) => f.kind === "contrainte" || f.block || board.functions.some((c) => c.parent === f.id)));
  assert.ok(board.review.open.length >= 4 && board.review.open.some((t) => /exemple fictif/.test(t)), "what stays open is said in its review");
  const mcu = board.parts.find((p) => p.comp === "U-MCU-MSPM0-LQFP48"); assert.ok(mcu, "the MSPM0G3507 of the CPU sheet"); assert.deepEqual(cpuBoardProblems(board, cpuOf({ cpu: "mspm0g3507_pt" })), [], "package and debug link agree with the CPU sheet");
  for (const f of ["web/js/demo/demo_rover_board_data.js", "web/js/demo/demo_rover_board_copper.js", "tools/gen_demo_rover_board.mjs", "web/js/demo/demo_rover_board.js"]) assert.ok(read(f).split("\n").length < 500, f);
  assert.match(read("tools/gen_demo_rover_board.mjs"), /addBlock\(b, "servo_out", \{ name: "ESC", pwm: 0/);
});

test("routed and clean : every link laid, no ERC or DRC error, no warning", () => {
  const e = erc(board, LIBRARY), d = checkBoard(board, LIBRARY);
  assert.deepEqual([e.summary.error, e.summary.warn], [0, 0], e.findings.filter((f) => f.severity !== "info").map((f) => f.message).join("\n"));
  assert.deepEqual([d.summary.error, d.summary.warn], [0, 0], d.findings.filter((f) => f.severity !== "info").map((f) => f.message).join("\n"));
  assert.equal(routeStats(board, LIBRARY).open, 0); assert.ok(board.tracks.length > 100 && board.vias.length > 50);
});

test("every sensor and actuator reaches a pin of the microcontroller — the pins the datasheet gives the function, the names the software reads", () => {
  const pin = Object.fromEntries(mcuNets(board).map((x) => [x.net, x.pin.split(".")[1]]));
  assert.deepEqual([pin.PWM_A, pin.PWM_B, pin.IMU_INT], ["PA15", "PA16", "PA17"], "TIMA1_C0, TIMA1_C1 (SLASEX6C table 6-2), the interrupt of the IMU");
  assert.deepEqual([pin.DIN0, pin.DIN1, pin.DIN4], ["PB6", "PB7", "PB14"], "the encoder on TIMG8_C0, TIMG8_C1, TIMG8_IDX : the QEI");
  assert.deepEqual([pin.UART_TX, pin.UART_RX, pin.I2C_SCL, pin.I2C_SDA], ["PA10", "PA11", "PA1", "PA0"]);
  const reach = (net) => [...mcuReach(board, [net])].sort();
  const want = { ESC_PWM: ["PWM_A"], SERVO_PWM: ["PWM_B"], DIST_IN: ["AIN2"], BUMPER_IN: ["DIN2"], ESTOP_IN: ["DIN3"], SHUNT_P: ["AIN1"], "+7V4_IN": ["AIN0"] };
  for (const [net, w] of Object.entries(want)) assert.deepEqual(reach(net), w, net);
  const raw = netOf(board, `${board.parts.find((p) => p.comp === "J-WTB-5").ref}.3`); assert.equal(raw, "ENC_RAW_A", "the wires of its connector named on the board (v0.286.0), not after a block");
  assert.deepEqual([...mcuReach(board, [raw])], ["DIN0", "DIN1", "DIN4"], "a net inside a block enters it : the encoder's raw wire reaches its three inputs");
  assert.ok(netOf(board, `${board.parts.find((p) => p.comp === "U-IMU-LGA14").ref}.INT1`) === "IMU_INT" && netOf(board, `${board.parts.find((p) => p.comp === "U-IMU-LGA14").ref}.SDA`) === "I2C_SDA");
  for (const n of ["LED_STATUS", "LED_FAULT", "DOUT0"]) assert.ok(pin[n], `${n} : a status LED, the fault LED, the buzzer`);
});

test("the two blocks born for it, and the pull-down of the amplifier : built, sized, their Labo tests run", () => {
  const s = buildBlock("servo_out", { name: "ESC", pwm: 1 }); assert.equal(s.ports.IN.suggest, "PWM_B"); assert.equal(s.ports.SIG.suggest, "ESC_PWM"); assert.equal(s.ports.VLOAD.suggest, "+6V_BEC"); assert.equal(s.parts[0].comp, "J-HDR-1x03");
  assert.ok(s.nets.find((n) => n.name === "IN").pins.includes("RPD.1"), "the pull-down holds the line at 0 while the microcontroller starts");
  const c = buildBlock("contact_in", { name: "ESTOP" }); assert.equal(c.ports.KEY.suggest, "ESTOP_IN"); assert.equal(c.ports.OUT.pool, true); assert.match(c.calc.find((x) => x.label === "État sûr").text, /fil coupé, elle lit 1/);
  const a = buildBlock("amp", { gain: 1, pd: 1, name: "DIST" }); assert.ok(a.nets.find((n) => n.name === "IN").pins.includes("RPD.1")); assert.ok(!buildBlock("amp", {}).parts.some((p) => p.id === "RPD"), "the others are unchanged");
  const r = runTest("servo_out", "pulse"), v = Object.fromEntries(r.measures.map((m) => [m.label, m.value])); assert.ok(r.ok);
  assert.ok(Math.abs(v["Largeur de l'impulsion au connecteur"] - 1.5e-3) < 2e-5 && Math.abs(v["Période des impulsions"] - 0.02) < 2e-4 && v["Niveau haut au connecteur"] > 2.9);
  const k = runTest("contact_in", "open"), w = Object.fromEntries(k.measures.map((m) => [m.label, m.value])); assert.ok(k.ok);
  assert.ok(w["Sortie, contact fermé"] < 0.1 && Math.abs(w["Sortie, contact ouvert"] - 3.3) < 0.05 && Math.abs(w["Courant dans le contact fermé"] - 1.5e-3) < 1e-4);
  assert.deepEqual(blockTests("contact_in").map((t) => t.id), ["power", "open"]); assert.deepEqual(blockTests("servo_out").map((t) => t.id), ["pulse"]);
});

test("the Labo : every block's tests in the plan, and the whole board on its battery — the protection, the 5 V, the 3,3 V", () => {
  const T = powerTree(board); assert.deepEqual(T.inputs, [{ net: "+7V4_IN", volts: 7.4 }], "a connector that brings the power in is an input"); assert.deepEqual(T.rails.map((x) => x.net), ["+7V4", "+5V", "+3V3"]);
  assert.deepEqual(boardTests(board).map((t) => t.id), ["powerup", "thresholds"]);
  const up = runBoardTest(board, "powerup"), m = Object.fromEntries(up.measures.map((x) => [x.label, x.value])); assert.ok(up.ok);
  assert.ok(Math.abs(m["Tension du rail +5V"] - 5) < 0.1 && Math.abs(m["Tension du rail +3V3"] - 3.3) < 0.05);
  const S = boardSheets(board); assert.ok(S.length > 30); assert.deepEqual(S.filter((s) => !s.ok).map((s) => `${s.block}/${s.test}`), [], "every test of the plan runs");
  assert.ok(S.some((s) => s.test === "pulse") && S.some((s) => s.test === "open"));
});

test("the Table du labo : the devices of a vehicle read from its connectors, each wire to its pin, nothing left loose ; an unplugged wire says what it gives", () => {
  const p = project(), D = fieldDevices(p), by = Object.fromEntries(D.map((d) => [d.id, d]));
  assert.deepEqual(D.map((d) => d.id).sort(), ["battery2s", "bumper", "computer", "distance", "encoder", "esc", "esc_relay", "estop", "estop_pwr", "servo", "shunt"]);
  assert.deepEqual(by.estop_pwr.wires.map((w) => w.port.net).sort(), ["ESTOP_PWR_FEED", "ESTOP_PWR_IN"], "the second pole of the emergency stop : fed by the board, read by its delay-off"); assert.deepEqual(by.esc_relay.wires.map((w) => w.port.net).sort(), ["+5V", "ESC_RELAY"]);
  for (const d of D) for (const w of d.wires) assert.doesNotMatch(w.port.net, /^B\d+_/, `${d.id} : a wire named after a block`);
  assert.deepEqual(by.esc.wires.map((w) => w.port.net), ["ESC_PWM", "+6V_BEC", "GND"]); assert.deepEqual(by.servo.wires.map((w) => w.port.net), ["SERVO_PWM", "+6V_BEC", "GND"]);
  assert.equal(by.encoder.wires.length, 5); assert.deepEqual(by.computer.wires.map((w) => w.port.net).sort(), ["+5V", "+5V", "GND", "GND", "UART_RX", "UART_TX"]);
  assert.deepEqual(fieldLoose(p), [], "every pin of a connector goes to a device"); assert.deepEqual(benchFeeds(p, fieldTaken(p)), [], "the battery feeds the board : no lab supply");
  for (const f of FIELD) { assert.ok(f.name && f.en && f.fr && f.says && FIELD_KINDS[f.kind], f.id); assert.match(read("web/img/icons.svg"), new RegExp(`id="i-${FIELD_ICONS[f.icon]}"`), `${f.id} : its pictogram is in the sprite`); }
  for (const id of ["battery2s", "esc", "servo", "encoder", "distance", "bumper", "estop", "estop_pwr", "esc_relay", "computer"]) assert.ok(FIELD.find((f) => f.id === id).open.says, `${id} says what an open wire gives`);
  setFieldOn(p, [...by.estop.wires, ...by.distance.wires, ...by.encoder.wires].map((w) => w.key), false);
  const plant = { estop: "estop", dist: "dist", wheel: "wheel" }, F = fieldForce(p, plant, [{ id: "estop", min: 0 }, { id: "dist", min: 0 }, { id: "wheel", min: 0 }]);
  assert.deepEqual(F.set, { estop: 1, dist: 0, wheel: 0 }, "the emergency stop unplugged reads pressed — the safe state ; the distance 0 V ; no pulse from the encoder");
  assert.ok(F.words.some((w) => /état sûr/.test(w))); assert.ok(fieldIssues(p).some((x) => x.level === "check"), "the guide says what is unplugged");
  const q = project(); q.boards.push({ id: "OTHER", nets: [{ name: "PWM_A", pins: ["J1.1"] }], parts: [{ ref: "J1", comp: "J-HDR-1x02" }] }); q.labTable.boards.push("OTHER");
  assert.ok(!fieldDevices(q).some((d) => d.board === "OTHER"), "a bare timer output on a connector is no ESC : the devices go by the names of what they serve");
});

const at0 = (R, what) => R.channels.find((c) => channelName(c).includes(what));
test("the HIL rig, generated from the table of the Rover alone : every channel an instrument with its faults, reaching its pin — nothing of a traction battery assumed", () => {
  const p = project(), R = rigOf(p); assert.ok(R.ok, R.why);
  const inst = R.channels.map((c) => c.inst).sort(); assert.deepEqual(inst, ["analog", "battery", "bec", "coil", "contact", "contact", "contact", "eload", "encoder", "probe", "pwm", "pwm", "shunt", "uart"]);
  assert.deepEqual(R.counts, { stimulus: 10, output: 4, bus: 1, debug: 1 }); assert.match(at0(R, "ESC power relay").range, /400 ms/, "the coil load times the delay of the board"); assert.equal(R.virtual, 0); assert.ok(!R.channels.some((c) => ["psu12", "chain", "restbus", "module", "cells"].includes(c.inst)));
  for (const c of R.channels) { const I = INSTRUMENTS[c.inst]; assert.ok(I && I.en && I.says && NATURES[I.nature], c.key); for (const f of c.faults) assert.ok(FAULTS[f] && FAULTS[f].does, `${c.key} : ${f}`); assert.ok(c.range, c.key); }
  const at = (what) => at0(R, what);
  assert.deepEqual(at("PWM capture · ESC").reach, ["PWM_A"]); assert.deepEqual(at("Steering servo").reach, ["PWM_B"]); assert.deepEqual(at("Encoder emulator").reach, ["DIN0", "DIN1", "DIN4"]);
  assert.deepEqual(at("Analog voltage source").reach, ["AIN2"]); assert.deepEqual(at("Emergency stop").reach, ["DIN3"]); assert.deepEqual(at("UART interface").reach, ["UART_RX", "UART_TX"]); assert.deepEqual(at("Battery emulator").reach, ["AIN0"]);
  assert.equal(at("Debug probe").link, "SWD"); assert.match(at("Battery emulator").range, /2S · 6 à 8,4 V/);
  const I = rigIssues(p, R); assert.ok(I.some((x) => x.level === "todo" && /shunt hors carte/.test(x.text)), "the shunt is an example to confirm"); assert.ok(!I.some((x) => x.level === "error"));
  assert.ok(wiringOf(R).reduce((s, h) => s + h.rows.length, 0) >= 27, "every wire of every harness listed");
});

test("offered in every section of the Électronique, marked, and taken out with what hangs on it", () => {
  assert.ok(EXAMPLES.roverBoard && EXAMPLES.rover, "the board has its own key ; « rover » stays the requirements"); assert.equal(exampleName("roverBoard"), "la carte d'interface du Rover");
  const p = project(); p.parts.push({ id: "RVR-PCB", family: "pcb", pcb: {} }); p.boards[0].part = "RVR-PCB";
  assert.deepEqual(examplesIn(p).map((x) => `${x.kind}:${x.id}:${x.example}`), [`board:${ROVER_BOARD_ID}:roverBoard`]);
  const went = dropExample(p, "board", ROVER_BOARD_ID); assert.equal(p.boards.length, 0); assert.ok(!p.parts.length && !p.labTable.boards.length); assert.match(went.join(" "), /jumeau.*table/);
  const pcba = read("web/js/modules/pcba.js"), lab = read("web/js/modules/elab.js"), table = read("web/js/modules/elab_table.js");
  for (const s of [pcba, lab, table]) { assert.match(s, /asExample\(roverBoard\(\), "roverBoard"\)/); assert.match(s, /data-rover-example/); }
  assert.match(pcba, /roverButton\(true\), firstButton\(true\)/, "the PCBA offers it in its head, beside the others"); assert.match(table, /t\.boards\.includes\(ROVER_BOARD_ID\)\) t\.boards\.push\(ROVER_BOARD_ID\)/, "on the table, alone : no cable to the boards already there");
  assert.match(lab, /board\(\)\.example \?/, "the Labo of an example board offers « Retirer l'exemple »");
  for (const id of ["rover-board", "rover-lab", "rover-table", "rover-rig"]) assert.ok(NEWS.some((n) => n.id === id && n.v === "0.284.0"), id);
  assert.match(read("docs/PCBA.md"), /## Le Rover : la carte d'interface/); assert.match(read("docs/LABO.md"), /## 1 nonies\. Le Rover/);
  assert.equal(methodById("rover-board").how, "own"); assert.equal(methodById("rc-servo-pulse").how, "usual", "the pulse of a servo is a usage of the trade, said as such");
});

test("v0.286.0 : brake, then cut — the delay-off on the board, its Labo test, the devices of its two connectors ; the twin born on every path", () => {
  const board = roverBoard(), b = board.blocks.find((x) => x.template === "delay_off"); assert.ok(b, "the second pole of the emergency stop goes through the board");
  const B = buildBlock("delay_off", b.params), calc = (re) => B.calc.find((c) => re.test(c.label)).value;
  assert.ok(calc(/la plus courte/) > 200, "the shortest delay outlasts the braking of the vehicle from its ceiling (0,2 s at 0,9 m/s)"); assert.ok(calc(/la plus longue/) < 1000, "the cut comes within a second, whatever the MOSFET");
  assert.ok(B.parts.some((p) => p.comp === "D-SIG-SOD123"), "a signal diode : a Schottky would leak the capacitor away"); assert.ok(B.parts.some((p) => p.comp === "F-PTC-1210"), "the pole is fed through a resettable fuse");
  const r = runTest("delay_off", "brake-then-cut"); assert.ok(r.ok, r.error); const m = r.measures.find((x) => /Temporisation/.test(x.label)); assert.ok(Math.abs(m.value - m.design) / m.design < 0.1, `${m.value} s for ${m.design} s`);
  assert.equal(methodById("iec-60204-1-stop1").how, "unread", "the standard is named, not read"); assert.equal(methodById("rpi-power").how, "page");
  /* the twin : the board put by the Logiciel or by the Table du labo names itself in the step, so main.js gives it its mechanical twin there too */
  for (const f of ["web/js/modules/sw_rover.js", "web/js/modules/elab_table.js"]) { const s = read(f), at = s.indexOf("asExample(roverBoard(), \"roverBoard\")"), from = s.lastIndexOf("store.commit(", at), next = s.indexOf("store.commit(", at);
    assert.ok(at > 0 && from >= 0, f); assert.ok(s.slice(at, next < 0 ? s.length : next).includes("{ board: ROVER_BOARD_ID }"), `${f} : the commit names the board`); }
  assert.match(read("web/js/main.js"), /if \(extra && extra\.board\) syncTwins\(p, LIBRARY, extra\.board\)/);
  const p = { parts: [], boards: [asExample(roverBoard(), "roverBoard")] }; const made = syncTwins(p, LIBRARY, ROVER_BOARD_ID);
  assert.ok(made.some((x) => x.made) && p.parts.some((x) => x.family === "pcb" && p.boards[0].part === x.id), "the hook makes the twin of the board it is named");
});
