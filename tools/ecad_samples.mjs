/* DynamiteOrbit.ai — the sample boards of the import (pcba/board_import.js) : small, FICTIONAL, written by this tool from the published
   formats — no board of a third party, no file under licence copied. Run it to (re)write them :
     node tools/ecad_samples.mjs            → tests/fixtures/ecad/…
   The tests import the same functions, and a test holds that the files on disk are what this tool writes.

   « capteur » : a 40 × 30 mm sensor board, 4 copper layers, rounded corners, a rectangular cut-out and a Ø 3.2 mm hole in the outline ; a
   header (J1, turned 180°), two resistors (0° and 90°), a capacitor on the BOTTOM (180°), an 8-lead sensor with its pin functions, a LED
   turned 45°, a mounting hole (unnumbered NPTH pad), a fiducial, a logo without pads ; tracks on F.Cu and B.Cu, one ARC, three vias, two
   full-layer zones (GND on In1.Cu, +3V3 on In2.Cu) and a partial pour on F.Cu. KiCad 8 syntax (file version 20240108), as KiCad writes it :
   Y down, the angle of a pad absolute (the footprint's rotation included). */

import { writeFileSync, mkdirSync } from "node:fs";
import { capteurOdb } from "./ecad_samples_odb.mjs";
import { capteurGerber } from "./ecad_samples_gerber.mjs";
import { SAMPLES_IPC2581 } from "./ecad_samples_ipc2581.mjs";

let uid = 0;
const U = () => `00000000-0000-4000-8000-${(++uid).toString(16).padStart(12, "0")}`;
const f = (v) => String(Math.round(v * 1e6) / 1e6);
const NETS = ["", "GND", "+3V3", "/SDA", "/SCL", "/LED_A", "/INT", "unconnected-(U1-NC-Pad5)"];
const net = (name) => (name ? `(net ${NETS.indexOf(name)} "${name}")` : "");

/** The footprints of the sample board : KiCad's own coordinates (mm, Y down), pads relative to the footprint, their angle absolute. */
export const CAPTEUR = [
  { ref: "R1", value: "4.7k", lib: "Resistor_SMD", fp: "R_0603_1608Metric", at: [110, 90], angle: 0, side: "F", crt: [1.48, 0.73], fab: [0.8, 0.4625],
    pads: [{ n: "1", type: "smd", shape: "roundrect", at: [-0.825, 0], size: [0.8, 0.95], net: "+3V3", pin: ["", "passive"] }, { n: "2", type: "smd", shape: "roundrect", at: [0.825, 0], size: [0.8, 0.95], net: "/LED_A", pin: ["", "passive"] }] },
  { ref: "R2", value: "10k", lib: "Resistor_SMD", fp: "R_0603_1608Metric", at: [115, 90], angle: 90, side: "F", crt: [1.48, 0.73], fab: [0.8, 0.4625],
    pads: [{ n: "1", type: "smd", shape: "roundrect", at: [-0.825, 0], size: [0.8, 0.95], net: "/SDA", pin: ["", "passive"] }, { n: "2", type: "smd", shape: "roundrect", at: [0.825, 0], size: [0.8, 0.95], net: "+3V3", pin: ["", "passive"] }] },
  { ref: "C1", value: "100n", lib: "Capacitor_SMD", fp: "C_0603_1608Metric", at: [120, 100], angle: 180, side: "B", crt: [1.48, 0.73], fab: [0.8, 0.4],
    pads: [{ n: "1", type: "smd", shape: "roundrect", at: [-0.775, 0], size: [0.9, 0.95], net: "+3V3", pin: ["", "passive"] }, { n: "2", type: "smd", shape: "roundrect", at: [0.775, 0], size: [0.9, 0.95], net: "GND", pin: ["", "passive"] }] },
  { ref: "U1", value: "EX-SENSOR", lib: "Package_SO", fp: "SOIC-8_3.9x4.9mm_P1.27mm", at: [125, 92], angle: 0, side: "F", crt: [3.7, 2.7], fab: [1.95, 2.45], props: { LCSC: "C999999", Manufacturer: "Exemple" },
    pads: [["1", -1.905, "+3V3", "VDD", "power_in"], ["2", -0.635, "/SDA", "SDA", "bidirectional"], ["3", 0.635, "/SCL", "SCL", "input"], ["4", 1.905, "GND", "GND", "power_in"]].map(([n, y, nt, nm, t]) => ({ n, type: "smd", shape: "roundrect", at: [-2.475, y], size: [1.95, 0.6], net: nt, pin: [nm, t] }))
      .concat([["5", 1.905, "unconnected-(U1-NC-Pad5)", "NC", "no_connect"], ["6", 0.635, "/INT", "INT", "output"], ["7", -0.635, "GND", "A0", "input"], ["8", -1.905, "GND", "A1", "input"]].map(([n, y, nt, nm, t]) => ({ n, type: "smd", shape: "roundrect", at: [2.475, y], size: [1.95, 0.6], net: nt, pin: [nm, t] }))) },
  { ref: "J1", value: "I2C", lib: "Connector_PinHeader_2.54mm", fp: "PinHeader_1x04_P2.54mm_Vertical", at: [103, 96], angle: 180, side: "F", crtBox: [-1.8, -1.8, 1.8, 9.4], fabBox: [-1.27, -1.27, 1.27, 8.89],
    pads: ["GND", "/SCL", "/SDA", "+3V3"].map((nt, i) => ({ n: String(i + 1), type: "thru_hole", shape: i ? "oval" : "rect", at: [0, i * 2.54], size: [1.7, 1.7], drill: 1, net: nt, pin: [`Pin_${i + 1}`, "passive"] })) },
  { ref: "D1", value: "red", lib: "LED_SMD", fp: "LED_0603_1608Metric", at: [130, 102], angle: 45, side: "F", crt: [1.48, 0.73], fab: [0.8, 0.4],
    pads: [{ n: "1", type: "smd", shape: "rect", at: [-0.7875, 0], size: [0.875, 0.95], net: "/INT", pin: ["K", "passive"] }, { n: "2", type: "smd", shape: "rect", at: [0.7875, 0], size: [0.875, 0.95], net: "/LED_A", pin: ["A", "passive"] }] },
  { ref: "H1", value: "MountingHole", lib: "MountingHole", fp: "MountingHole_3.2mm_M3", at: [135, 85], angle: 0, side: "F", circ: 3.45, attrs: "exclude_from_pos_files exclude_from_bom",
    pads: [{ n: "", type: "np_thru_hole", shape: "circle", at: [0, 0], size: [3.2, 3.2], drill: 3.2, layers: '"*.Cu" "*.Mask"' }] },
  { ref: "FID1", value: "Fiducial", lib: "Fiducial", fp: "Fiducial_1mm_Mask2mm", at: [137, 107], angle: 0, side: "F", circ: 1.25, attrs: "exclude_from_bom",
    pads: [{ n: "1", type: "smd", shape: "circle", at: [0, 0], size: [1, 1], prop: "pad_prop_fiducial_glob", layers: '"F.Cu" "F.Mask"' }] },
  { ref: "G1", value: "LOGO", lib: "Symbol", fp: "OSHW-Logo_5.7x6mm_SilkScreen", at: [134, 95], angle: 0, side: "F", pads: [] },
];

function footprint(F) {
  const side = F.side === "B" ? "B" : "F", ang = F.angle ? ` ${f(F.angle)}` : "", lines = [`\t(footprint "${F.lib}:${F.fp}"`, `\t\t(layer "${side}.Cu")`, `\t\t(uuid "${U()}")`, `\t\t(at ${f(F.at[0])} ${f(F.at[1])}${ang})`];
  const props = { Reference: F.ref, Value: F.value, Footprint: `${F.lib}:${F.fp}`, ...(F.props || {}) };
  for (const [k, v] of Object.entries(props)) lines.push(`\t\t(property "${k}" "${v}" (at 0 ${k === "Reference" ? -1.5 : 1.5} ${f(F.angle)}) (layer "${k === "Reference" ? `${side}.SilkS` : `${side}.Fab`}")${k === "Reference" || k === "Value" ? "" : " (hide yes)"} (uuid "${U()}") (effects (font (size 1 1) (thickness 0.15))))`);
  lines.push(`\t\t(attr ${F.pads.some((p) => p.type === "thru_hole") ? "through_hole" : "smd"}${F.attrs ? ` ${F.attrs}` : ""})`);
  const rect = (b, layer) => `\t\t(fp_rect (start ${f(b[0])} ${f(b[1])}) (end ${f(b[2])} ${f(b[3])}) (stroke (width 0.05) (type solid)) (fill none) (layer "${side}.${layer}") (uuid "${U()}"))`;
  if (F.crt) lines.push(rect([-F.crt[0], -F.crt[1], F.crt[0], F.crt[1]], "CrtYd")); if (F.crtBox) lines.push(rect(F.crtBox, "CrtYd"));
  if (F.circ) lines.push(`\t\t(fp_circle (center 0 0) (end ${f(F.circ)} 0) (stroke (width 0.05) (type solid)) (fill none) (layer "${side}.CrtYd") (uuid "${U()}"))`);
  if (F.fab) lines.push(rect([-F.fab[0], -F.fab[1], F.fab[0], F.fab[1]], "Fab")); if (F.fabBox) lines.push(rect(F.fabBox, "Fab"));
  lines.push(`\t\t(fp_line (start -0.2 -0.9) (end 0.2 -0.9) (stroke (width 0.12) (type solid)) (layer "${side}.SilkS") (uuid "${U()}"))`);
  for (const p of F.pads) {
    const lay = p.layers || (p.type === "thru_hole" ? '"*.Cu" "*.Mask"' : `"${side}.Cu" "${side}.Paste" "${side}.Mask"`), pa = (F.angle || 0) ? ` ${f(F.angle)}` : "";
    lines.push(`\t\t(pad "${p.n}" ${p.type} ${p.shape} (at ${f(p.at[0])} ${f(p.at[1])}${pa}) (size ${f(p.size[0])} ${f(p.size[1])})${p.drill ? ` (drill ${f(p.drill)})` : ""} (layers ${lay})${p.shape === "roundrect" ? " (roundrect_rratio 0.25)" : ""}${p.prop ? ` (property ${p.prop})` : ""}${p.net ? ` ${net(p.net)}` : ""}${p.pin && p.pin[0] ? ` (pinfunction "${p.pin[0]}")` : ""}${p.pin ? ` (pintype "${p.pin[1]}")` : ""} (uuid "${U()}"))`);
  }
  if (F.pads.length) lines.push(`\t\t(model "\${KICAD8_3DMODEL_DIR}/${F.lib}.3dshapes/${F.fp}.wrl" (offset (xyz 0 0 0)) (scale (xyz 1 1 1)) (rotate (xyz 0 0 0)))`);
  lines.push("\t)");
  return lines.join("\n");
}

/** The board of the sample : its .kicad_pcb text. */
export function capteurPcb() {
  uid = 0;
  const L = [`(kicad_pcb`, `\t(version 20240108)`, `\t(generator "dynamiteorbit-samples")`, `\t(generator_version "1")`, `\t(general (thickness 1.6) (legacy_teardrops no))`, `\t(paper "A4")`,
    `\t(layers`, `\t\t(0 "F.Cu" signal)`, `\t\t(1 "In1.Cu" power)`, `\t\t(2 "In2.Cu" power)`, `\t\t(31 "B.Cu" signal)`, `\t\t(36 "B.SilkS" user "B.Silkscreen")`, `\t\t(37 "F.SilkS" user "F.Silkscreen")`, `\t\t(44 "Edge.Cuts" user)`, `\t\t(46 "B.CrtYd" user "B.Courtyard")`, `\t\t(47 "F.CrtYd" user "F.Courtyard")`, `\t\t(48 "B.Fab" user)`, `\t\t(49 "F.Fab" user)`, `\t)`,
    `\t(setup`, `\t\t(stackup`, `\t\t\t(layer "F.SilkS" (type "Top Silk Screen"))`, `\t\t\t(layer "F.Mask" (type "Top Solder Mask") (color "Green") (thickness 0.01))`, `\t\t\t(layer "F.Cu" (type "copper") (thickness 0.035))`,
    `\t\t\t(layer "dielectric 1" (type "prepreg") (thickness 0.1) (material "FR4") (epsilon_r 4.5) (loss_tangent 0.02))`, `\t\t\t(layer "In1.Cu" (type "copper") (thickness 0.035))`, `\t\t\t(layer "dielectric 2" (type "core") (thickness 1.24) (material "FR4") (epsilon_r 4.5) (loss_tangent 0.02))`,
    `\t\t\t(layer "In2.Cu" (type "copper") (thickness 0.035))`, `\t\t\t(layer "dielectric 3" (type "prepreg") (thickness 0.1) (material "FR4") (epsilon_r 4.5) (loss_tangent 0.02))`, `\t\t\t(layer "B.Cu" (type "copper") (thickness 0.035))`,
    `\t\t\t(layer "B.Mask" (type "Bottom Solder Mask") (color "Green") (thickness 0.01))`, `\t\t\t(copper_finish "ENIG")`, `\t\t\t(dielectric_constraints no)`, `\t\t)`, `\t\t(pad_to_mask_clearance 0)`, `\t)`];
  NETS.forEach((n, i) => L.push(`\t(net ${i} "${n}")`));
  for (const F of CAPTEUR) L.push(footprint(F));
  /* the outline : 40 × 30 mm from (100, 80), corners rounded 1 mm ; a cut-out 6 × 4 mm ; a Ø 3.2 mm hole */
  const x0 = 100, y0 = 80, x1 = 140, y1 = 110, r = 1, s = 1 - Math.SQRT1_2;
  const gl = (a, b) => `\t(gr_line (start ${f(a[0])} ${f(a[1])}) (end ${f(b[0])} ${f(b[1])}) (stroke (width 0.05) (type default)) (layer "Edge.Cuts") (uuid "${U()}"))`;
  const ga = (a, m, b) => `\t(gr_arc (start ${f(a[0])} ${f(a[1])}) (mid ${f(m[0])} ${f(m[1])}) (end ${f(b[0])} ${f(b[1])}) (stroke (width 0.05) (type default)) (layer "Edge.Cuts") (uuid "${U()}"))`;
  L.push(gl([x0 + r, y0], [x1 - r, y0]), ga([x1 - r, y0], [x1 - r * s, y0 + r * s], [x1, y0 + r]), gl([x1, y0 + r], [x1, y1 - r]), ga([x1, y1 - r], [x1 - r * s, y1 - r * s], [x1 - r, y1]),
    gl([x1 - r, y1], [x0 + r, y1]), ga([x0 + r, y1], [x0 + r * s, y1 - r * s], [x0, y1 - r]), gl([x0, y1 - r], [x0, y0 + r]), ga([x0, y0 + r], [x0 + r * s, y0 + r * s], [x0 + r, y0]));
  L.push(`\t(gr_rect (start 106 100) (end 112 104) (stroke (width 0.05) (type default)) (fill none) (layer "Edge.Cuts") (uuid "${U()}"))`);
  L.push(`\t(gr_circle (center 104 106) (end 105.6 106) (stroke (width 0.05) (type default)) (fill none) (layer "Edge.Cuts") (uuid "${U()}"))`);
  L.push(`\t(gr_text "CAPTEUR rev A" (at 120 108 0) (layer "F.SilkS") (uuid "${U()}") (effects (font (size 1 1) (thickness 0.15))))`);
  /* copper */
  const seg = (a, b, w, layer, n) => `\t(segment (start ${f(a[0])} ${f(a[1])}) (end ${f(b[0])} ${f(b[1])}) (width ${f(w)}) (layer "${layer}") ${net(n)} (uuid "${U()}"))`;
  L.push(seg([103, 88.38], [109.175, 88.38], 0.4, "F.Cu", "+3V3"), seg([109.175, 88.38], [109.175, 90], 0.4, "F.Cu", "+3V3"));
  L.push(seg([103, 90.92], [105, 90.92], 0.2, "F.Cu", "/SDA"), seg([105, 90.92], [118, 90.92], 0.2, "B.Cu", "/SDA"), seg([118, 90.92], [118, 91.365], 0.2, "B.Cu", "/SDA"), seg([118, 91.365], [122.525, 91.365], 0.2, "F.Cu", "/SDA"));
  L.push(seg([110.825, 90], [110.825, 95], 0.2, "F.Cu", "/LED_A"), seg([110.825, 95], [130 + 0.7875 * Math.SQRT1_2, 102 - 0.7875 * Math.SQRT1_2], 0.2, "F.Cu", "/LED_A"));
  L.push(`\t(arc (start 103 96) (mid 103.87868 98.12132) (end 106 99) (width 0.3) (layer "B.Cu") ${net("GND")} (uuid "${U()}"))`);
  const via = (a, n) => `\t(via (at ${f(a[0])} ${f(a[1])}) (size 0.6) (drill 0.3) (layers "F.Cu" "B.Cu") ${net(n)} (uuid "${U()}"))`;
  L.push(via([105, 90.92], "/SDA"), via([118, 91.365], "/SDA"), via([106, 99], "GND"));
  const zone = (n, layer, pts) => [`\t(zone ${net(n)} (net_name "${n}") (layer "${layer}") (uuid "${U()}") (hatch edge 0.5)`, `\t\t(connect_pads (clearance 0.3))`, `\t\t(min_thickness 0.25) (filled_areas_thickness no)`,
    `\t\t(fill yes (thermal_gap 0.5) (thermal_bridge_width 0.5))`, `\t\t(polygon (pts ${pts.map((p) => `(xy ${f(p[0])} ${f(p[1])})`).join(" ")}))`, `\t)`].join("\n");
  L.push(zone("GND", "In1.Cu", [[100, 80], [140, 80], [140, 110], [100, 110]]), zone("+3V3", "In2.Cu", [[100, 80], [140, 80], [140, 110], [100, 110]]), zone("+3V3", "F.Cu", [[130, 82], [139, 82], [139, 88], [130, 88]]));
  L.push(")", "");
  return L.join("\n");
}

/** Its schematic : the values and fields the board does not carry (R1's MPN), the pins of each symbol. Wires are left out : the board's nets prevail. */
export function capteurSch() {
  uid = 1000;
  const pin = (t, n, name, y) => `\t\t\t\t(pin ${t} line (at 0 ${f(y)} 270) (length 1.27) (name "${name}" (effects (font (size 1.27 1.27)))) (number "${n}" (effects (font (size 1.27 1.27)))))`;
  const lib = (id, pins) => [`\t\t(symbol "${id}" (in_bom yes) (on_board yes)`, `\t\t\t(property "Reference" "X" (at 0 0 0) (effects (font (size 1.27 1.27))))`, `\t\t\t(symbol "${id.split(":")[1]}_1_1"`, ...pins.map((p, i) => pin(p[2], p[0], p[1], i * 2.54)), "\t\t\t)", "\t\t)"].join("\n");
  const L = ["(kicad_sch", "\t(version 20231120)", '\t(generator "dynamiteorbit-samples")', `\t(uuid "${U()}")`, '\t(paper "A4")', "\t(lib_symbols",
    lib("Device:R", [["1", "~", "passive"], ["2", "~", "passive"]]), lib("Device:C", [["1", "~", "passive"], ["2", "~", "passive"]]), lib("Device:LED", [["1", "K", "passive"], ["2", "A", "passive"]]),
    lib("Exemple:EX-SENSOR", [["1", "VDD", "power_in"], ["2", "SDA", "bidirectional"], ["3", "SCL", "input"], ["4", "GND", "power_in"], ["5", "NC", "no_connect"], ["6", "INT", "output"], ["7", "A0", "input"], ["8", "A1", "input"]]),
    lib("Connector:Conn_01x04", [["1", "Pin_1", "passive"], ["2", "Pin_2", "passive"], ["3", "Pin_3", "passive"], ["4", "Pin_4", "passive"]]), lib("power:GND", [["1", "GND", "power_in"]]), "\t)"];
  const sym = (libId, ref, value, fp, x, more = {}) => [`\t(symbol (lib_id "${libId}") (at ${x} 50 0) (unit 1) (in_bom yes) (on_board yes) (dnp no)`, `\t\t(uuid "${U()}")`,
    ...Object.entries({ Reference: ref, Value: value, Footprint: fp, ...more }).map(([k, v]) => `\t\t(property "${k}" "${v}" (at ${x} 45 0) (effects (font (size 1.27 1.27))))`),
    `\t\t(instances (project "capteur" (path "/${"0".repeat(8)}-0000-4000-8000-000000000999" (reference "${ref}") (unit 1))))`, "\t)"].join("\n");
  L.push(sym("Device:R", "R1", "4.7k", "Resistor_SMD:R_0603_1608Metric", 20, { MPN: "EX-RC0603-4K7", Manufacturer: "Exemple" }), sym("Device:R", "R2", "10k", "Resistor_SMD:R_0603_1608Metric", 30),
    sym("Device:C", "C1", "100n", "Capacitor_SMD:C_0603_1608Metric", 40), sym("Exemple:EX-SENSOR", "U1", "EX-SENSOR", "Package_SO:SOIC-8_3.9x4.9mm_P1.27mm", 50), sym("Connector:Conn_01x04", "J1", "I2C", "Connector_PinHeader_2.54mm:PinHeader_1x04_P2.54mm_Vertical", 60),
    sym("Device:LED", "D1", "red", "LED_SMD:LED_0603_1608Metric", 70), sym("power:GND", "#PWR01", "GND", "", 80));
  L.push("\t(sheet_instances (path \"/\" (page \"1\")))", ")", "");
  return L.join("\n");
}

/** Its project file : two net classes (the format of the .kicad_pro is not in KiCad's published documentation : written as KiCad 8 writes it). */
export const capteurPro = () => `${JSON.stringify({ meta: { filename: "capteur.kicad_pro", version: 1 }, net_settings: { classes: [
  { name: "Default", clearance: 0.2, track_width: 0.2, via_diameter: 0.6, via_drill: 0.3, priority: 2147483647 }, { name: "Power", clearance: 0.2, track_width: 0.4, via_diameter: 0.8, via_drill: 0.4, priority: 0 }],
  meta: { version: 3 }, netclass_patterns: [{ netclass: "Power", pattern: "+3V3" }] } }, null, 2)}\n`;

/** The sample files, by path. */
export const SAMPLES = () => ({ "kicad/capteur.kicad_pcb": capteurPcb(), "kicad/capteur.kicad_sch": capteurSch(), "kicad/capteur.kicad_pro": capteurPro(), ...capteurOdb(CAPTEUR), ...capteurGerber(CAPTEUR), ...capteurGerber(CAPTEUR, { bare: true }), ...SAMPLES_IPC2581(CAPTEUR) });

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = new URL("../tests/fixtures/ecad/", import.meta.url);
  for (const [p, text] of Object.entries(SAMPLES())) { const u = new URL(p, root); mkdirSync(new URL(".", u), { recursive: true }); writeFileSync(u, text); console.log(`écrit : tests/fixtures/ecad/${p}`); }
}
