/* DynamiteOrbit.ai — the sample board « capteur » written as an ODB++ product model (tools/ecad_samples.mjs gives it the footprints), from the
   « ODB++Design Format Specification » 8.1 update 4 — FICTIONAL, written by this tool. The same board as the KiCad sample : read by the
   platform, both must give the same pads, nets, tracks, vias and planes (tests/node/pcba_import_odb.test.mjs).
   ODB++ conventions used : Y up ; the board placed at (10, 20) ; rotation CLOCKWISE ; a bottom component mirrored (M), rotated then mirrored in X ;
   features of the top layer in INCH (symbols in mils), everything else in MM (symbols in microns) ; nets of eda/data with their toeprint,
   trace, via and plane subnets pointing at the features (FID). */

const OX = 10, OY = 20;
const f6 = (v) => String(Math.round(v * 1e6) / 1e6);
/** A point of the KiCad file (mm, Y down, the outline from (100, 80) to (140, 110)) → this model (Y up, the board at (10, 20)). */
const at = (x, y) => [x - 100 + OX, 110 - y + OY];
const rot = (p, deg) => { const t = (deg * Math.PI) / 180; return [p[0] * Math.cos(t) + p[1] * Math.sin(t), -p[0] * Math.sin(t) + p[1] * Math.cos(t)]; };      // KiCad : counter-clockwise on the screen, Y down

/** The ODB++ files of the sample, by path under capteur/. */
export function capteurOdb(CAPTEUR) {
  const NETS = ["GND", "+3V3", "/SDA", "/SCL", "/LED_A", "/INT"], LAYERS = ["top", "in1", "in2", "bottom"], feats = { top: [], in1: [], in2: [], bottom: [], drill: [] };
  const syms = { top: [], in1: [], in2: [], bottom: [], drill: [] }, sym = (layer, name) => { const L = syms[layer]; let i = L.indexOf(name); if (i < 0) { L.push(name); i = L.length - 1; } return i; };
  const subnets = new Map(NETS.map((n) => [n, []])), add = (layer, rec, net, sub) => { feats[layer].push(rec); const i = feats[layer].length - 1; if (net) sub.fids.push([layer, i]); return i; };
  const sn = (net, head) => { if (!net) return { fids: [] }; const s = { head, fids: [] }; subnets.get(net).push(s); return s; };
  const inch = (v) => v / 25.4, num = (layer, v) => f6(layer === "top" ? inch(v) : v), size = (layer, v) => f6(layer === "top" ? v / 0.0254 : v * 1000);      // top : inches, mils ; the rest : mm, microns
  const padSym = (layer, p) => { const [w, h] = p.size, sh = p.shape; return sh === "circle" ? `r${size(layer, w)}` : sh === "oval" ? (Math.abs(w - h) < 1e-9 ? `r${size(layer, w)}` : `oval${size(layer, w)}x${size(layer, h)}`) : sh === "roundrect" ? `rect${size(layer, w)}x${size(layer, h)}xr${size(layer, 0.25 * Math.min(w, h))}` : `rect${size(layer, w)}x${size(layer, h)}`; };
  const orient = (cw) => { const a = ((cw % 360) + 360) % 360; return a % 90 === 0 ? String(a / 90) : `8 ${f6(a)}`; };
  const comps = { top: [], bot: [] }, pkgs = [], drills = [];
  /* components : one package per footprint, its pins in package coordinates ; toeprints at their absolute place */
  for (const F of CAPTEUR.filter((x) => x.pads.length)) {
    /* a package is the footprint as seen from the top ; a bottom component is that package rotated clockwise by its angle, then mirrored in X :
       its pins are the mirror of what KiCad stores for the flipped footprint, and its clockwise angle is KiCad's counter-clockwise one */
    const side = F.side === "B" ? "bot" : "top", layer = side === "top" ? "top" : "bottom", cw = side === "top" ? (360 - F.angle) % 360 : F.angle % 360, sx = side === "top" ? 1 : -1;
    let pk = pkgs.findIndex((q) => q.name === F.fp);
    if (pk < 0) { const b = F.crtBox || (F.crt ? [-F.crt[0], -F.crt[1], F.crt[0], F.crt[1]] : F.circ ? [-F.circ, -F.circ, F.circ, F.circ] : [-1, -1, 1, 1]), xs = [sx * b[0], sx * b[2]];
      pkgs.push({ name: F.fp, box: [Math.min(...xs), -b[3], Math.max(...xs), -b[1]], pins: F.pads.map((p, i) => ({ name: p.n || `MP${i + 1}`, at: [sx * p.at[0], -p.at[1]], w: p.size[0], h: p.size[1], tht: !!p.drill, round: p.shape === "circle" })) }); pk = pkgs.length - 1; }
    const c = { pkg: pk, at: at(F.at[0], F.at[1]), cw, mirror: side === "bot", ref: F.ref, value: F.value, props: F.props || {}, toes: [] };
    F.pads.forEach((p, i) => {
      const q = rot(p.at, F.angle), ab = at(F.at[0] + q[0], F.at[1] + q[1]), net = p.net && !/^unconnected/.test(p.net) ? p.net : null, tht = p.type === "thru_hole" || p.type === "np_thru_hole";
      const pad = { name: p.n || `MP${i + 1}`, at: ab, net, ci: comps[side].length, ti: i, fids: [] };
      if (p.type !== "np_thru_hole") for (const l of tht ? LAYERS : [layer]) { const S = sn(net, `TOP ${side === "top" ? "T" : "B"} ${pad.ci} ${i}`); add(l, `P ${num(l, ab[0])} ${num(l, ab[1])} ${sym(l, padSym(l, p))} P 0 ${orient((360 - (F.angle || 0)) % 360)};0=0`, net, S); pad.fids.push(...S.fids); }
      if (p.prop && /fiducial/.test(p.prop)) feats[layer][feats[layer].length - 1] = feats[layer][feats[layer].length - 1].replace(/;0=0$/, ";0=2");
      if (tht) drills.push({ at: ab, d: p.drill, kind: p.type === "np_thru_hole" ? "NON_PLATED" : "PLATED" });
      c.toes.push(pad);
    });
    comps[side].push(c);
  }
  /* tracks, the arc, vias, planes, the partial pour */
  const L = (n, l, a, b, w) => { const S = sn(n, "TRC"); add(l, `L ${num(l, a[0])} ${num(l, a[1])} ${num(l, b[0])} ${num(l, b[1])} ${sym(l, `r${size(l, w)}`)} P 0`, n, S); };
  L("+3V3", "top", at(103, 88.38), at(109.175, 88.38), 0.4); L("+3V3", "top", at(109.175, 88.38), at(109.175, 90), 0.4);
  L("/SDA", "top", at(103, 90.92), at(105, 90.92), 0.2); L("/SDA", "bottom", at(105, 90.92), at(118, 90.92), 0.2); L("/SDA", "bottom", at(118, 90.92), at(118, 91.365), 0.2); L("/SDA", "top", at(118, 91.365), at(122.525, 91.365), 0.2);
  L("/LED_A", "top", at(110.825, 90), at(110.825, 95), 0.2); L("/LED_A", "top", at(110.825, 95), at(130 + 0.7875 * Math.SQRT1_2, 102 - 0.7875 * Math.SQRT1_2), 0.2);
  { const S = sn("GND", "TRC"), s = at(103, 96), e = at(106, 99), c = at(106, 96); add("bottom", `A ${f6(s[0])} ${f6(s[1])} ${f6(e[0])} ${f6(e[1])} ${f6(c[0])} ${f6(c[1])} ${sym("bottom", "r300")} P 0 N`, "GND", S); }
  for (const [x, y, n] of [[105, 90.92, "/SDA"], [118, 91.365, "/SDA"], [106, 99, "GND"]]) { const S = sn(n, "VIA"), p = at(x, y); for (const l of LAYERS) add(l, `P ${num(l, p[0])} ${num(l, p[1])} ${sym(l, `r${size(l, 0.6)}`)} P 0 0;0=1`, n, S); drills.push({ at: p, d: 0.3, kind: "VIA" }); }
  const rect = (x0, y0, x1, y1, l) => [`OB ${num(l, x0)} ${num(l, y0)} I`, `OS ${num(l, x1)} ${num(l, y0)}`, `OS ${num(l, x1)} ${num(l, y1)}`, `OS ${num(l, x0)} ${num(l, y1)}`, `OS ${num(l, x0)} ${num(l, y0)}`, "OE"];
  for (const [n, l] of [["GND", "in1"], ["+3V3", "in2"]]) { const S = sn(n, "PLN S E 0"); add(l, ["S P 0", ...rect(OX, OY, OX + 40, OY + 30, l), "SE"].join("\n"), n, S); }
  { const S = sn("+3V3", "PLN S E 0"); add("top", ["S P 0", ...rect(OX + 30, OY + 22, OX + 39, OY + 28, "top"), "SE"].join("\n"), "+3V3", S); }
  add("in1", `P ${f6(OX + 3)} ${f6(OY + 14)} ${sym("in1", "r2000")} N 0 0`, null, { fids: [] });      // an anti-pad : a negative feature, said and left
  /* the drill layer and its tools */
  const tools = [];
  for (const d of drills) { let t = tools.findIndex((x) => x.d === d.d && x.kind === d.kind); if (t < 0) { tools.push({ d: d.d, kind: d.kind }); t = tools.length - 1; } feats.drill.push(`P ${f6(d.at[0])} ${f6(d.at[1])} ${sym("drill", `r${f6(d.d * 1000)}`)} P ${t + 1} 0`); }

  const featFile = (l) => [`UNITS=${l === "top" ? "INCH" : "MM"}`, "#", `F ${feats[l].length}`, "#", "#Feature symbol names", ...syms[l].map((s, i) => `$${i} ${s}`), "#", "#Feature attribute names", "@0 .pad_usage", "#", "#Layer features", ...feats[l], ""].join("\n");
  const files = {};
  files["misc/info"] = ["UNITS=MM", "PRODUCT_MODEL_NAME=capteur", "ODB_VERSION_MAJOR=8", "ODB_VERSION_MINOR=1", "ODB_SOURCE=dynamiteorbit-samples", "CREATION_DATE=20261205.120000", ""].join("\n");
  const layer = (row, type, name, x = {}) => [`LAYER {`, `    ROW=${row}`, `    CONTEXT=BOARD`, `    TYPE=${type}`, `    NAME=${name}`, `    POLARITY=POSITIVE`, `    START_NAME=${x.start || ""}`, `    END_NAME=${x.end || ""}`, `}`].join("\n");
  files["matrix/matrix"] = [["STEP {", "    COL=1", "    NAME=pcb", "}"].join("\n"), layer(1, "COMPONENT", "comp_+_top"), layer(2, "SILK_SCREEN", "sst"), layer(3, "SOLDER_MASK", "smt"), layer(4, "SIGNAL", "top"), layer(5, "POWER_GROUND", "in1"), layer(6, "POWER_GROUND", "in2"),
    layer(7, "SIGNAL", "bottom"), layer(8, "SOLDER_MASK", "smb"), layer(9, "COMPONENT", "comp_+_bot"), layer(10, "DRILL", "drill", { start: "top", end: "bottom" }), ""].join("\n");
  files["fonts/standard"] = "XSIZE 0.302000\nYSIZE 0.302000\nOFFSET 0.000000\n";
  files["steps/pcb/stephdr"] = "UNITS=MM\nX_DATUM=0\nY_DATUM=0\n";
  /* the profile : the rounded rectangle, its cut-out and its hole */
  const r = 1, x0 = OX, y0 = OY, x1 = OX + 40, y1 = OY + 30;
  files["steps/pcb/profile"] = ["UNITS=MM", "#", "S P 0", `OB ${x0 + r} ${y0} I`, `OS ${x1 - r} ${y0}`, `OC ${x1} ${y0 + r} ${x1 - r} ${y0 + r} N`, `OS ${x1} ${y1 - r}`, `OC ${x1 - r} ${y1} ${x1 - r} ${y1 - r} N`, `OS ${x0 + r} ${y1}`, `OC ${x0} ${y1 - r} ${x0 + r} ${y1 - r} N`, `OS ${x0} ${y0 + r}`, `OC ${x0 + r} ${y0} ${x0 + r} ${y0 + r} N`, "OE",
    `OB ${OX + 6} ${OY + 6} H`, `OS ${OX + 6} ${OY + 10}`, `OS ${OX + 12} ${OY + 10}`, `OS ${OX + 12} ${OY + 6}`, `OS ${OX + 6} ${OY + 6}`, "OE", `OB ${OX + 5.6} ${OY + 4} H`, `OC ${OX + 5.6} ${OY + 4} ${OX + 4} ${OY + 4} Y`, "OE", "SE", ""].join("\n");
  /* eda/data : the nets in order, their subnets and their features ; the packages */
  const lyrIdx = (l) => ["top", "in1", "in2", "bottom", "drill"].indexOf(l), eda = ["HDR dynamiteorbit-samples", "UNITS=MM", "LYR top in1 in2 bottom drill", "#"];
  NETS.forEach((n, i) => { eda.push(`# NET ${i}`, `NET ${n};;ID=${100 + i}`); for (const s of subnets.get(n)) { eda.push(`SNT ${s.head}`); for (const [l, k] of s.fids) eda.push(`FID C ${lyrIdx(l)} ${k}`); } });
  pkgs.forEach((p, i) => { eda.push(`# PKG ${i}`, `PKG ${p.name} 1.27 ${f6(p.box[0])} ${f6(p.box[1])} ${f6(p.box[2])} ${f6(p.box[3])};;ID=${200 + i}`, `RC ${f6(p.box[0])} ${f6(p.box[1])} ${f6(p.box[2] - p.box[0])} ${f6(p.box[3] - p.box[1])}`);
    for (const q of p.pins) eda.push(`PIN ${q.name} ${q.tht ? "T" : "S"} ${f6(q.at[0])} ${f6(q.at[1])} 0 E ${q.tht ? "T" : "S"}`, q.round ? `CR ${f6(q.at[0])} ${f6(q.at[1])} ${f6(q.w / 2)}` : `RC ${f6(q.at[0] - q.w / 2)} ${f6(q.at[1] - q.h / 2)} ${f6(q.w)} ${f6(q.h)}`); });
  files["steps/pcb/eda/data"] = [...eda, ""].join("\n");
  for (const side of ["top", "bot"]) files[`steps/pcb/layers/comp_+_${side}/components`] = ["UNITS=MM", "#", ...comps[side].flatMap((c, i) => [`# CMP ${i}`, `CMP ${c.pkg} ${f6(c.at[0])} ${f6(c.at[1])} ${f6(c.cw)} ${c.mirror ? "M" : "N"} ${c.ref} ${c.value.replace(/\s/g, "_")};;ID=${300 + i}`, `PRP VALUE '${c.value}'`,
    ...c.toes.map((t, k) => `TOP ${k} ${f6(t.at[0])} ${f6(t.at[1])} ${f6(c.cw)} ${c.mirror ? "M" : "N"} ${t.net ? NETS.indexOf(t.net) : -1} 0 ${t.name}`),
    ...(c.props.LCSC || c.props.Manufacturer ? ["#", "# BOM DATA", `VND ${c.props.Manufacturer || ""}`, `MPN 0 Y ${c.props.LCSC ? "EX-SENSOR-01" : ""}`] : [])]), ""].join("\n");
  for (const l of [...LAYERS, "drill"]) files[`steps/pcb/layers/${l}/features`] = featFile(l);
  files["steps/pcb/layers/drill/tools"] = ["UNITS=MM", "THICKNESS=0", ...tools.flatMap((t, i) => ["TOOLS {", `    NUM=${i + 1}`, `    TYPE=${t.kind}`, "    TYPE2=STANDARD", "    MIN_TOL=0", "    MAX_TOL=0", "    BIT=", `    FINISH_SIZE=${f6(t.d * 1000)}`, `    DRILL_SIZE=${f6(t.d * 1000)}`, "}"]), ""].join("\n");
  files["steps/pcb/layers/sst/features"] = "UNITS=MM\n#\n$0 r150\n#\nT 30 25 standard P 0 1 1 1.0 'CAPTEUR rev A' 0\n";
  return Object.fromEntries(Object.entries(files).map(([p, t]) => [`odb/capteur/${p}`, t]));
}

/** A long features file, the same every time (a seeded generator) : its .Z, written once by an INDEPENDENT compressor (the « compress » of
    ncompress), is in tests/fixtures/ecad/odb/long-features.Z — the test decodes it and compares, codes of 9 to 13 bits and their groups. */
export function longFeatures(n = 6000) {
  let s = 12345; const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  const out = ["UNITS=MM", "#", "$0 r250", "$1 rect600x950", "$2 r600", "#"];
  for (let i = 0; i < n; i++) out.push(rnd() < 0.5 ? `L ${(rnd() * 100).toFixed(3)} ${(rnd() * 80).toFixed(3)} ${(rnd() * 100).toFixed(3)} ${(rnd() * 80).toFixed(3)} 0 P 0` : `P ${(rnd() * 100).toFixed(3)} ${(rnd() * 80).toFixed(3)} ${1 + Math.floor(rnd() * 2)} P 0 ${Math.floor(rnd() * 4)};0=0`);
  return `${out.join("\n")}\n`;
}
