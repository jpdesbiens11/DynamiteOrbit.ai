/* The Rover's software, its vehicle on the Banc HIL, its oracles, its missions, its campaign and its rig records (v0.285.0 — JP, 30 novembre 2026 :
   « le Rover, exemple mécatronique officiel dans chaque section »).   node --test tests/node/rover_software.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { roverSoftware } from "../../web/js/demo/demo_rover_sw.js";
import { roverBoard } from "../../web/js/demo/demo_rover_board.js";
import { KINDS } from "../../web/js/sw/sw_objects.js";
import { problems, simulate } from "../../web/js/sw/sw_design.js";
import { cpuOf } from "../../web/js/sw/sw_cpu.js";
import { cFiles, cExpected, requirement } from "../../web/js/sw/sw_c.js";
import { hwProblems, LIBRARY, familyOf } from "../../web/js/sw/sw_blocks.js";
import { interfacesOf } from "../../web/js/sw/sw_lean.js";
import { liveStart, liveStep, liveDrive, liveForce, recordCsv } from "../../web/js/sw/sw_live.js";
import { vehicleOf, vehStart, vehStep, vehSense, vehDrive, VEHICLE_PARAMS, REC_MS } from "../../web/js/sw/sw_vehicle.js";
import { readAgile, makeReqs, keyOf } from "../../web/js/core/reqs.js";
import { proposeOracles, oraclesFor, oracleText, judge, seriesOf, benchKind } from "../../web/js/core/req_oracle.js";
import { campaignMissions, missionGaps, missionOutcome, gapsOf, GAPS } from "../../web/js/sw/sw_req_missions.js";
import { runCampaign, playMission } from "../../web/js/sw/sw_campaign.js";
import { fieldForce, fieldDevices, FIELD } from "../../web/js/pcba/lab_field.js";
import { rigOf } from "../../web/js/pcba/hil_rig.js";
import { benchMissions } from "../../web/js/pcba/lab_mission.js";
import { readRecord, judgeRecords, recordFormatOf, RECORD_FORMAT, VEH_RECORD_FORMAT, vectorRows } from "../../web/js/pcba/hil_runs.js";
import { hilDoc } from "../../web/js/pcba/hil_ai.js";
import { EXAMPLES, dropExample, examplesIn } from "../../web/js/core/examples.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const R = () => makeReqs(readAgile(read("web/examples/exemple_exigences_rover.csv")).list, "exemple_exigences_rover.csv", "2026-11-30T12:00:00Z");
const project = () => { const d = roverSoftware(), b = roverBoard(); return { name: "Rover", reqs: R(), software: [d], boards: [b], labTable: { boards: [b.id], links: [] } }; };
const run = (kind, cfg, inputs, dt = 10) => { const K = KINDS[kind], s = K.init(), c = { ...Object.fromEntries(K.params.map((p) => [p.key, p.value])), ...cfg }; return inputs.map((i) => ({ ...K.step(s, c, i, dt) })); };

test("three blocks of a vehicle : the encoder's counter made a speed, the pulse of a servo or an ESC, the speed held by zones with its brake", () => {
  /* the counter wraps at 65 536 : a step over the wrap is still + 50 counts */
  const q = run("pin_qei", { mm_k: 200, window: 50 }, [65500, 65520, 65540, 54, 74].map((count) => ({ count }))); assert.equal(q[4].speed, 440, "110 counts in 50 ms, at 0,2 mm a count — over the wrap");
  assert.deepEqual(run("servo_pwm", { center: 1500, span: 500, safe: -1000 }, [{ cmd: 0 }, { cmd: 1000 }, { cmd: 2000 }, { cmd: 500, inhibit: 1 }]).map((x) => x.pulse), [1500, 2000, 2000, 1000], "neutral, full, clamped, the safe command");
  const v = run("speed_ctrl", { vmax: 900, vslow: 250, accel: 1500, kp: 400, ki: 800, umax: 1000, slew: 3000, brake: -1000 }, [{ sp: 2000, pv: 0 }, { sp: 2000, pv: 0 }, { sp: 2000, pv: 0, slow: 1 }, { sp: 2000, pv: 0, stop: 1 }]);
  assert.deepEqual(v.map((x) => x.y), [15, 30, 45, 0], "the setpoint rises at its acceleration ; 0 on stop"); assert.equal(v[3].u, -1000, "stopped : the brake"); assert.ok(v[1].u <= v[0].u + 30, "the command rises no faster than its slew");
  for (const k of ["pin_qei", "servo_pwm", "speed_ctrl"]) { assert.ok(LIBRARY.some((x) => x.kind === k && x.pack === "robot"), `${k} in the robot pack`); assert.ok(requirement({ objects: [] }, { id: k, kind: k, name: k, params: {} }).includes("shall"), `${k} has its sentence`); }
  assert.equal(familyOf("servo_pwm").id, "hw_out"); assert.equal(familyOf("pin_qei").id, "hw_in"); assert.equal(familyOf("speed_ctrl").id, "control");
});

test("the Rover's software : no error, aligned on every function net of RVR-PCBA, and its C prints what the model gives — back to back", (t) => {
  const p = project(), d = p.software[0];
  assert.deepEqual(problems(d, cpuOf(d)).filter((x) => x.level === "error"), []); assert.deepEqual(hwProblems(p, d), [], "no tip, no check : every net of a function of the board is read or driven");
  const I = interfacesOf(p, d); assert.deepEqual(I.problems, []); assert.ok(I.groups.some((g) => g.fn === "uart" && /ordinateur de bord/.test(g.name)), "what the onboard computer says : its own group");
  for (const k of ["vbat", "wheel", "dist", "bumper", "estop", "frame"]) assert.ok(d.plant[k] && d.objects.some((o) => o.id === d.plant[k]), `the plant names the pin of « ${k} » (pcba/lab_field.js)`);
  assert.ok(FIELD.filter((f) => f.open && f.open.set).every((f) => Object.keys(f.open.set).every((k) => d.plant[k])), "every key an unplugged device gives has its pin");
  const R0 = simulate(d); assert.ok(R0.ports["rdy.q"].includes(1), "the scenario makes it ready"); assert.ok(R0.ports["esc.pulse"].some((x) => x > 1550), "the ESC is driven"); assert.equal(R0.ports["esc.pulse"].at(-1), 1000, "the emergency stop brakes");
  const files = cFiles(d, { cpu: cpuOf(d) }); for (const m of ["dw_qei", "dw_pulse", "dw_speed", "dw_frame"]) assert.ok(files.some((f) => f.name === `bms/lib/${m}.c`), m);
  assert.match(files.find((f) => f.name === "bms/hal/hal.h").text, /hal_pwm_write/); assert.match(files.find((f) => f.name === "bms/hal/hal.h").text, /hal_uart_frame/); assert.match(files.find((f) => f.name === "bms/app/bms_app.c").text, /hal_qei_read\(BMS_QEI_QEI\)/);
  const cc = spawnSync("cc", ["--version"]); if (cc.error || cc.status !== 0) { t.diagnostic("no C compiler here : the back-to-back run is skipped"); return; }
  const dir = mkdtempSync(join(tmpdir(), "dwrvr-")); for (const f of files) { const q = join(dir, f.name); mkdirSync(dirname(q), { recursive: true }); writeFileSync(q, f.text); }
  const B = join(dir, "bms"), src = files.filter((f) => /\.c$/.test(f.name) && !/hal\/(?!host)/.test(f.name)).map((f) => join(dir, f.name)), inc = ["lib", "cfg", "io", "app", "hal"].map((x) => `-I${join(B, x)}`);
  const made = spawnSync("cc", ["-std=c99", "-Wall", "-Wextra", "-pedantic", "-Werror", ...inc, ...src, "-o", join(dir, "t")], { encoding: "utf8" }); assert.equal(made.status, 0, `the C compiles without a warning : ${made.stderr}`);
  const ran = spawnSync(join(dir, "t"), [], { encoding: "utf8" }); assert.equal(ran.status, 0); assert.equal(ran.stdout, cExpected(d), "back to back");
});

test("the vehicle on the bench : a first order toward the ESC's speed, the brake, the obstacle it touches, its encoder, its battery — every value an example", () => {
  const d = roverSoftware(); assert.ok(vehicleOf(d)); assert.ok(VEHICLE_PARAMS.every((p) => p.fr && p.en && p.unit !== undefined && p.basis && p.typical !== undefined));
  const P = vehStart(d); vehDrive(P, { boot: 0, obstacle: 1 }); for (let k = 0; k < 300; k++) vehStep(P, { esc: 2000, servo: 1500 }, 10);
  assert.equal(P.contact, 1, "full throttle into the obstacle : it touches"); assert.equal(vehSense(P).bumper, 1, "the bumper opens"); assert.ok(vehSense(P).wheel > 4000, "the encoder counted the metre");
  const Q = vehStart(d); vehDrive(Q, { boot: 0 }); for (let k = 0; k < 300; k++) vehStep(Q, { esc: 1800 }, 10); const v0 = Q.v; for (let k = 0; k < 20; k++) vehStep(Q, { esc: 1000 }, 10);
  assert.ok(v0 > 1 && Q.v < v0 - 0.9, "the brake : 5 m/s² typical"); assert.ok(Q.soc < 0.95, "the battery drains");
  vehDrive(Q, { cellV: 3.35 }); assert.equal(vehSense(Q).vbat, 6700, "the battery emulator holds each cell"); vehDrive(Q, { dsens: 0, enc: 0 }); assert.deepEqual([vehSense(Q).dist, vehSense(Q).wheel], [0, 0], "unplugged");
  const L = liveStart(d, 0); liveStep(L, 3000); assert.equal(L.kind, "vehicle"); assert.equal(L.rec[1].t - L.rec[0].t, REC_MS, "ten lines a second");
  const tb = { boards: [roverBoard()], software: [d], labTable: { boards: ["RVR-PCBA"], links: [] } }; tb.labTable.fieldOff = fieldDevices(tb).find((x) => x.id === "estop").wires.map((w) => w.key);
  assert.equal(fieldForce(tb, d.plant, L.inputs).set[d.plant.estop], 1, "the emergency stop unplugged on the table : its pin of the software reads pressed");
  liveForce(L, { [d.plant.estop]: 1 }); liveStep(L, 10); assert.equal(L.set[d.plant.estop], 1, "an unplugged emergency stop reads pressed");
});

test("the requirements of a vehicle read by the machine — its own reader, chosen by the kind of plant ; a module's reader untouched", () => {
  const L = R(), by = (k) => L.rows.find((r) => keyOf(r) === k), V = (k) => proposeOracles(by(k), "vehicle").list;
  assert.deepEqual(V("DEMO2-26"), [{ kind: "bound", signal: "contact", max: 0, strict: true }]);
  assert.deepEqual(V("DEMO2-27").map((o) => [o.max, o.if[0].op, o.if[0].value]), [[1, ">", 1.2], [0.3, "<", 1.2]]);
  assert.deepEqual([V("DEMO2-30")[0].then, V("DEMO2-30")[0].within], [{ signal: "stopped", is: 1 }, 500]); assert.deepEqual([V("DEMO2-31")[0].then, V("DEMO2-31")[0].within], [{ signal: "traction", is: 0 }, 200], "the delay read in the acceptance criteria");
  assert.deepEqual([V("DEMO2-43")[0].if[0].value, V("DEMO2-43")[0].within, V("DEMO2-43")[0].proposed], [3.4, 2000, "within"], "no delay said : the tool proposes 2 s, to confirm");
  assert.equal(V("DEMO2-46")[0].within, 60000); assert.deepEqual(V("DEMO2-32"), [{ kind: "envelope", signal: "driven", max: 30 }]);
  assert.equal(proposeOracles(by("DEMO2-25"), "vehicle").why, "unread", "DEMO2-25 : the height of an obstacle is not in the planar model — said, never guessed");
  const av = proposeOracles(by("DEMO2-28"), "vehicle").list; assert.equal(av.length, 1); assert.deepEqual(av[0].then.all.map((x) => [x.signal, x.atLeast ?? x.atMost]), [["dist", 1.5], ["herr", 15]], "around the obstacle : the way clear, the heading back within ± 15°");
  for (const k of ["DEMO2-26", "DEMO2-27", "DEMO2-30", "DEMO2-31", "DEMO2-46"]) assert.equal(proposeOracles(by(k)).list.length, 0, `${k} : the reader of a module does not read a vehicle`);
  assert.match(oracleText(V("DEMO2-27")[1]), /V ≤ 0,3 m\/s si distance < 1,2 m/); assert.match(oracleText(V("DEMO2-30")[0]), /liaison perdue ⇒ véhicule arrêté ≤ 500 ms/);
  assert.equal(benchKind(project()), "vehicle"); assert.equal(benchKind({ software: [{ plant: { vmax: "v" } }] }), "battery");
  assert.equal(oraclesFor(L, by("DEMO2-30"), "vehicle").list.length, 1);
  /* ten lines a second : a 0,5 s requirement is judged on lines of 0,1 s ; a strict bound fails on one line */
  const line = (t, x) => ({ t, v: 0, sp: 0, dist: 99999, cell: 3700, contact: 0, traction: 0, link: 1, estop: 0, ready: 1, stop: 0, drv: 0, powered: 1, ...x });
  const S = seriesOf([line(0), line(100, { link: 0, v: 900 }), line(200, { link: 0, v: 600 }), line(300, { link: 0, v: 300 }), line(400, { link: 0, v: 0 }), line(500, { link: 0 })], [], { kind: "vehicle" });
  assert.equal(S.res, 100); assert.equal(judge(V("DEMO2-30")[0], S).verdict, "pass"); assert.equal(judge({ ...V("DEMO2-30")[0], within: 100 }, S).verdict, "fail", "stopped 300 ms after : late for 100 ms");
  assert.equal(judge(V("DEMO2-26")[0], seriesOf([line(0), line(100, { contact: 1 }), line(200)], [], { kind: "vehicle" })).verdict, "fail", "one line of contact is a contact");
});

test("the missions of the Rover come from its requirements ; its campaign holds every requirement it can read ; a record of the rig gives back its verdict", () => {
  const p = project(), d = p.software[0], M = campaignMissions(p, d);
  assert.ok(M.every((m) => m.veh && m.events[0].t === 0 && m.events[0].plant && m.events[0].plant.link === 1), "every mission starts at power-on");
  for (const id of ["veh-nominal", "veh-ready", "veh-approach-0_3", "veh-approach-1_5", "veh-avoid-centre", "veh-avoid-left", "veh-avoid-right", "veh-link", "veh-frames", "veh-estop-estop", "veh-estop-app", "veh-estop-obstacle", "veh-cell-DEMO2-43-0", "veh-auto-DEMO2-32", "veh-corner-cell", "veh-corner-link", "veh-faults", "reserve-1"]) assert.ok(M.some((m) => m.id === id), id);
  assert.deepEqual([...new Set(M.map((m) => m.cls))], ["functional", "performance", "safety", "corner", "malfunction", "reserve"], "the classes, in their order");
  assert.ok(M.filter((m) => m.origin === "reserve").every((m) => m.events.every((e) => !(e.plant && e.plant.obstacle) || e.plant.obstacle >= 2.5)), "an obstacle 2,5 m ahead at least");
  assert.deepEqual(missionGaps(p), []); assert.notEqual(gapsOf(d), GAPS); assert.ok(gapsOf(d).some((t) => /dix lignes par seconde/.test(t)));
  const C = runCampaign(p, d); assert.equal(C.kind, "vehicle"); assert.equal(C.counts.fail, 0, JSON.stringify(C.rows.filter((r) => r.overall === "fail").map((r) => [r.key, r.text])));
  for (const k of ["DEMO2-26", "DEMO2-27", "DEMO2-28", "DEMO2-30", "DEMO2-31", "DEMO2-43", "DEMO2-46"]) assert.ok(C.rows.filter((r) => r.key === k).every((r) => r.overall === "pass"), `${k} held`);
  const row = (k, text) => C.rows.find((r) => r.key === k && (!text || text.test(r.text)));
  for (const id of ["veh-avoid-centre", "veh-avoid-left", "veh-avoid-right"]) { assert.equal(row("DEMO2-28").by[id], "pass", `${id} : around the post, the heading back`); assert.equal(row("DEMO2-26").by[id], "pass", `${id} : no contact`); }
  assert.equal(row("DEMO2-30").by["veh-frames"], "pass", "a wrong CRC, a frozen heartbeat : the link lost, the vehicle stopped in time");
  assert.deepEqual([row("DEMO2-26").by["veh-estop-obstacle"], row("DEMO2-31").by["veh-estop-obstacle"], row("DEMO2-27", /0,3/).by["veh-estop-obstacle"]], ["pass", "pass", "pass"], "the emergency stop, at speed, before an obstacle : no contact, the traction cut");
  assert.equal(C.rows.find((r) => r.key === "DEMO2-32").overall, "covered", "the autonomy reached"); assert.equal(C.rows.find((r) => r.rule).by["veh-nominal"], "pass", "the nominal rule of a vehicle");
  assert.ok(C.profiles.find((x) => x.id === "veh-auto-DEMO2-32").seconds > 30 * 60); assert.deepEqual(C.unread.map((u) => u.key).sort(), ["DEMO2-25", "DEMO2-29", "DEMO2-33", "DEMO2-48"]);
  /* brake, then cut : the same mission with the ESC cut at once — the vehicle coasts past the zone of 1,2 m too fast (the design the board avoids) */
  const d0 = roverSoftware(); d0.plant.model = { values: { cutDelay: 0 } }; const C0 = runCampaign({ ...p, software: [d0] }, d0);
  assert.equal(C0.rows.find((r) => r.key === "DEMO2-27" && /0,3/.test(r.text)).by["veh-estop-obstacle"], "fail", "cut at once, no brake : too fast near the obstacle");
  /* the rig : its vectors, its records in the columns of a vehicle, read back and judged by the same oracles */
  const B = benchMissions(p, d), rig = rigOf(p, { missions: B }), m = B.find((x) => x.id === "veh-link");
  assert.ok(rig.ok); assert.ok(rig.channels.find((c) => c.inst === "uart").plays.timeout.length, "the link cut : a fault the missions play ★");
  assert.ok(vectorRows(p, rig, [m]).some((r) => /UART/.test(r.channel) && /plus aucune trame/.test(r.does)));
  assert.equal(recordFormatOf(d), VEH_RECORD_FORMAT); assert.equal(recordFormatOf({ plant: { vmax: "v" } }), RECORD_FORMAT, "a module keeps its columns"); assert.equal(hilDoc(p, rig).record_format, VEH_RECORD_FORMAT);
  const L = playMission(d, m.p), back = readRecord(recordCsv(L, {})); assert.equal(back.error, ""); assert.equal(back.groups[0].L.rec.length, L.rec.length);
  const J = judgeRecords(p, d, B, back, { file: "rover_veh-link.csv" }), O = missionOutcome(m.p, p.reqs, L, d.plant);
  assert.deepEqual([J.runs["veh-link"].ok, J.runs["veh-link"].held, J.runs["veh-link"].judged], [O.ok, O.held, O.judged], "a record of the virtual bench, read back, gives its own verdict");
});

test("« Exemple : le Rover » in the Logiciel : marked, removable, and the screens of a vehicle", () => {
  assert.ok(EXAMPLES.roverSoftware); const p = project(); p.software[0].example = "roverSoftware";
  assert.ok(examplesIn(p).some((x) => x.kind === "software" && x.example === "roverSoftware")); dropExample(p, "software", "RVR-SW"); assert.equal(p.software.length, 0);
  for (const f of ["web/js/modules/sw.js", "web/js/modules/sw_req.js", "web/js/modules/sw_verify.js", "web/js/modules/sw_io.js", "web/js/modules/sw_missions.js", "web/js/modules/sw_findings.js"]) assert.match(read(f), /roverButton\(\)/, f);
  const r = read("web/js/modules/sw_rover.js"); assert.match(r, /asExample\(roverSoftware\(\), "roverSoftware"\)/); assert.match(r, /asExample\(roverBoard\(\), "roverBoard"\)/); assert.match(r, /p\.reqs\.example = "rover"/);
  assert.match(read("web/js/modules/sw_plant_ui.js"), /if \(vehicleOf\(d\)\) return vehicleSections\(d, change\)/); assert.match(read("web/js/modules/sw_mission.js"), /drawVehicleMission\(/);
});
