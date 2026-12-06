/* DynamiteOrbit.ai — the sample board « capteur » written as a fabrication package in the style of an ECAD tool : Gerber X2 with its
   attributes (.FileFunction, .AperFunction, .N, .P) and an X3 component layer, aperture macros (rounded and turned rectangles), arcs
   (G75 / G02 / G03), regions, an XNC drill file — and the same copper BARE (no attribute, old names, an Excellon with implied decimals).
   FICTIONAL, written by this tool from « The Gerber Layer Format Specification » 2026.05 and « XNC Format Specification » 2021.11 (Ucamco).
   Read back, it must give the board of the KiCad sample (tests/node/pcba_import_gerber.test.mjs). The board sits at (5, 5) here. */

const OX = 5, OY = 5, f6 = (v) => String(Math.round(v * 1e6));
const at = (x, y) => [x - 100 + OX, 110 - y + OY], rot = (p, deg) => { const t = (deg * Math.PI) / 180; return [p[0] * Math.cos(t) + p[1] * Math.sin(t), -p[0] * Math.sin(t) + p[1] * Math.cos(t)]; };
const xy = (p) => `X${f6(p[0])}Y${f6(p[1])}`, dec = (v) => (Math.round(v * 1e6) / 1e6).toFixed(6);

/** The files, by name. o : { bare } — no attribute at all, older names and drill format. */
export function capteurGerber(CAPTEUR, o = {}) {
  const bare = !!o.bare, LAYERS = ["top", "in1", "in2", "bottom"], files = {};
  const L = Object.fromEntries([...LAYERS, "profile", "comp_top", "comp_bot"].map((l) => [l, { aps: [], body: [] }]));
  const ap = (l, def, fn) => { const A = L[l].aps; let i = A.findIndex((a) => a.def === def && a.fn === fn); if (i < 0) { A.push({ def, fn }); i = A.length - 1; } return 10 + i; };
  const put = (l, lines) => L[l].body.push(...lines);
  const obj = (attrs) => (bare ? [] : Object.entries(attrs).filter(([, v]) => v !== null).map(([k, v]) => `%TO.${k},${v}*%`)), td = bare ? [] : ["%TD*%"];
  /* pads : a flash per pad, on its layer (smd) or on every layer (through-hole) ; drills */
  const drills = [];
  for (const F of CAPTEUR.filter((x) => x.pads.length)) {
    const side = F.side === "B" ? "bottom" : "top";
    F.pads.forEach((p, i) => {
      const q = rot(p.at, F.angle), c = at(F.at[0] + q[0], F.at[1] + q[1]), net = !p.net ? "" : /^unconnected/.test(p.net) ? "N/C" : p.net, tht = p.type === "thru_hole" || p.type === "np_thru_hole";
      if (tht) drills.push({ at: c, d: p.drill, plated: p.type === "thru_hole" });
      if (p.type === "np_thru_hole") return;
      const a = ((F.angle % 360) + 360) % 360, [w, h] = a % 180 === 90 ? [p.size[1], p.size[0]] : p.size;
      let def;
      if (a % 90 !== 0 && p.shape !== "circle") { const cs = [[-p.size[0] / 2, -p.size[1] / 2], [p.size[0] / 2, -p.size[1] / 2], [p.size[0] / 2, p.size[1] / 2], [-p.size[0] / 2, p.size[1] / 2]].map((v) => { const r = rot(v, F.angle); return [r[0], -r[1]]; }); def = `RotRect,${cs.flat().map(dec).join("X")}`; }
      else if (p.shape === "circle") def = `C,${dec(p.size[0])}`;
      else if (p.shape === "oval") def = Math.abs(w - h) < 1e-9 ? `C,${dec(w)}` : `O,${dec(w)}X${dec(h)}`;
      else if (p.shape === "roundrect") { const r = 0.25 * Math.min(w, h), x = w / 2 - r, y = h / 2 - r; def = `RoundRect,${[r, -x, -y, x, -y, x, y, -x, y].map(dec).join("X")}`; }
      else def = `R,${dec(w)}X${dec(h)}`;
      const fn = /fiducial/.test(p.prop || "") ? "FiducialPad,Global" : tht ? "ComponentPad" : "SMDPad,CuDef";
      for (const l of tht ? LAYERS : [side]) put(l, [...obj({ P: `${F.ref},${p.n}${p.pin && p.pin[0] ? `,${p.pin[0]}` : ""}`, N: net }), `D${ap(l, def, fn)}*`, `${xy(c)}D03*`, ...td]);
    });
    /* the component layer (X3) : the centre of the part, its rotation, its footprint, its value */
    if (!bare) { const l = side === "top" ? "comp_top" : "comp_bot"; put(l, [`%TO.C,${F.ref}*%`, `%TO.CRot,${dec(F.angle)}*%`, `%TO.CFtp,${F.fp}*%`, `%TO.CVal,${F.value}*%`, ...(F.props && F.props.LCSC ? ["%TO.CMPN,EX-SENSOR-01*%", "%TO.CMfr,Exemple*%"] : []), `D${ap(l, "C,0.300000", "ComponentMain")}*`, `${xy(at(F.at[0], F.at[1]))}D03*`, "%TD*%"]); }
  }
  /* tracks, the arc, vias, planes */
  const tr = (n, l, pts, w) => put(l, [...obj({ N: n }), `D${ap(l, `C,${dec(w)}`, "Conductor")}*`, `${xy(pts[0])}D02*`, ...pts.slice(1).map((p) => `${xy(p)}D01*`), ...td]);
  tr("+3V3", "top", [at(103, 88.38), at(109.175, 88.38), at(109.175, 90)], 0.4);
  tr("/SDA", "top", [at(103, 90.92), at(105, 90.92)], 0.2); tr("/SDA", "bottom", [at(105, 90.92), at(118, 90.92), at(118, 91.365)], 0.2); tr("/SDA", "top", [at(118, 91.365), at(122.525, 91.365)], 0.2);
  tr("/LED_A", "top", [at(110.825, 90), at(110.825, 95), at(130 + 0.7875 * Math.SQRT1_2, 102 - 0.7875 * Math.SQRT1_2)], 0.2);
  { const s = at(103, 96), e = at(106, 99), c = at(106, 96); put("bottom", [...obj({ N: "GND" }), `D${ap("bottom", "C,0.300000", "Conductor")}*`, "G75*", `${xy(s)}D02*`, `G03${xy(e)}I${f6(c[0] - s[0])}J${f6(c[1] - s[1])}D01*`, "G01*", ...td]); }
  for (const [x, y, n] of [[105, 90.92, "/SDA"], [118, 91.365, "/SDA"], [106, 99, "GND"]]) { const p = at(x, y); drills.push({ at: p, d: 0.3, plated: true, via: true }); for (const l of LAYERS) put(l, [...obj({ N: n }), `D${ap(l, "C,0.600000", "ViaPad")}*`, `${xy(p)}D03*`, ...td]); }
  /* the inner planes, drawn FIRST on their layer : the pour, then a clearance (anti-pad, clear polarity) around every drilled land of another
     net, then the lands flashed over them — as a fill is written ; without it, a plane would short every through-hole pin */
  const drilled = [...CAPTEUR.flatMap((F) => F.pads.filter((p) => p.type === "thru_hole").map((p) => { const q = rot(p.at, F.angle); return { at: at(F.at[0] + q[0], F.at[1] + q[1]), d: p.size[0], net: p.net }; })),
    ...[[105, 90.92, "/SDA"], [118, 91.365, "/SDA"], [106, 99, "GND"]].map(([x, y, n]) => ({ at: at(x, y), d: 0.6, net: n }))];
  for (const [n, l] of [["GND", "in1"], ["+3V3", "in2"]]) L[l].body.unshift(...obj({ N: n }), "G36*", `${xy([OX, OY])}D02*`, `${xy([OX + 40, OY])}D01*`, `${xy([OX + 40, OY + 30])}D01*`, `${xy([OX, OY + 30])}D01*`, `${xy([OX, OY])}D01*`, "G37*", ...td,
    "%LPC*%", ...drilled.filter((h) => h.net !== n).flatMap((h) => [`D${ap(l, `C,${dec(h.d + 0.6)}`, "AntiPad")}*`, `${xy(h.at)}D03*`]), "%LPD*%");
  /* the profile : straight sides, rounded corners in arcs, the cut-out and the hole */
  { const r = 1, x0 = OX, y0 = OY, x1 = OX + 40, y1 = OY + 30, a = ap("profile", "C,0.100000", "Profile");
    put("profile", [`D${a}*`, "G75*", `${xy([x0 + r, y0])}D02*`, `G01${xy([x1 - r, y0])}D01*`, `G03${xy([x1, y0 + r])}I0J${f6(r)}D01*`, `G01${xy([x1, y1 - r])}D01*`, `G03${xy([x1 - r, y1])}I${f6(-r)}J0D01*`, `G01${xy([x0 + r, y1])}D01*`, `G03${xy([x0, y1 - r])}I0J${f6(-r)}D01*`, `G01${xy([x0, y0 + r])}D01*`, `G03${xy([x0 + r, y0])}I${f6(r)}J0D01*`,
      `G01${xy([OX + 6, OY + 6])}D02*`, `${xy([OX + 12, OY + 6])}D01*`, `${xy([OX + 12, OY + 10])}D01*`, `${xy([OX + 6, OY + 10])}D01*`, `${xy([OX + 6, OY + 6])}D01*`, `${xy([OX + 5.6, OY + 4])}D02*`, `G02${xy([OX + 5.6, OY + 4])}I${f6(-1.6)}J0D01*`, "G01*"]); }
  const FF = { top: "Copper,L1,Top,Signal", in1: "Copper,L2,Inr,Plane", in2: "Copper,L3,Inr,Plane", bottom: "Copper,L4,Bot,Signal", profile: "Profile,NP", comp_top: "Component,L1,Top", comp_bot: "Component,L4,Bot" };
  const macros = bare ? ["%AMRoundRect*0 Rectangle with rounded corners*0 $1 Rounding radius*21,1,$4-$2+2x$1,$7-$3,0,0,0*21,1,$4-$2,$7-$3+2x$1,0,0,0*1,1,$1+$1,$2,$3*1,1,$1+$1,$4,$5*1,1,$1+$1,$6,$7*1,1,$1+$1,$8,$9*%"] : [
    "%AMRoundRect*", "0 Rectangle with rounded corners*", "0 $1 Rounding radius*", "0 $2 $3 $4 $5 $6 $7 $8 $9 X,Y pos of 4 corners*", "4,1,4,$2,$3,$4,$5,$6,$7,$8,$9,$2,$3,0*", "1,1,$1+$1,$2,$3*", "1,1,$1+$1,$4,$5*", "1,1,$1+$1,$6,$7*", "1,1,$1+$1,$8,$9*", "20,1,$1+$1,$2,$3,$4,$5,0*", "20,1,$1+$1,$4,$5,$6,$7,0*", "20,1,$1+$1,$6,$7,$8,$9,0*", "20,1,$1+$1,$8,$9,$2,$3,0*%"];
  const rotRect = ["%AMRotRect*", "0 Rectangle, turned*", "4,1,4,$1,$2,$3,$4,$5,$6,$7,$8,$1,$2,0*%"];
  const file = (l) => [...(bare ? [] : ["%TF.GenerationSoftware,dynamiteorbit-samples,ecad,1*%", "%TF.CreationDate,2026-12-05T12:00:00+00:00*%", "%TF.SameCoordinates,Original*%", `%TF.FileFunction,${FF[l]}*%`, `%TF.FilePolarity,Positive*%`]), "%FSLAX46Y46*%", "G04 Gerber Fmt 4.6, Leading zero omitted, Abs format (unit mm)*", "%MOMM*%", "%LPD*%", "G01*",
    ...(L[l].aps.some((a) => a.def.startsWith("RoundRect")) ? macros : []), ...(L[l].aps.some((a) => a.def.startsWith("RotRect")) ? rotRect : []),
    ...L[l].aps.flatMap((a, i) => [...(bare ? [] : [`%TA.AperFunction,${a.fn}*%`]), `%ADD${10 + i}${a.def}*%`, ...(bare ? [] : ["%TD*%"])]), ...L[l].body, "M02*", ""].join("\n");
  const names = bare ? { top: "capteur.GTL", in1: "capteur.G2", in2: "capteur.G3", bottom: "capteur.GBL", profile: "capteur.GKO" } : { top: "capteur-F_Cu.gbr", in1: "capteur-In1_Cu.gbr", in2: "capteur-In2_Cu.gbr", bottom: "capteur-B_Cu.gbr", profile: "capteur-Edge_Cuts.gbr", comp_top: "capteur-top-pos.gbr", comp_bot: "capteur-bottom-pos.gbr" };
  for (const [l, n] of Object.entries(names)) files[n] = file(l);
  /* the drill files : XNC with its attributes, or an old Excellon with implied decimals (3.3, leading zeros kept) */
  const tools = (list) => { const T = []; for (const d of list) if (!T.includes(d.d)) T.push(d.d); return T; };
  for (const plated of [true, false]) {
    const list = drills.filter((d) => d.plated === plated), T = tools(list);
    if (!list.length) continue;
    const name = bare ? `capteur-${plated ? "PTH" : "NPTH"}.TXT` : `capteur-${plated ? "PTH" : "NPTH"}.drl`;
    files[name] = bare
      ? ["M48", "METRIC,LZ", ...T.map((d, i) => `T${i + 1}C${d.toFixed(3)}`), "%", "G05", ...T.flatMap((d, i) => [`T${i + 1}`, ...list.filter((h) => h.d === d).map((h) => `X${String(Math.round(h.at[0] * 1000)).padStart(6, "0")}Y${String(Math.round(h.at[1] * 1000)).padStart(6, "0")}`.replace(/0+(?=Y)|0+$/g, (z) => (z.length > 0 ? "" : z)))]), "M30", ""].join("\n")
      : ["M48", "; DRILL file {dynamiteorbit-samples} date 2026-12-05", "; FORMAT={-:-/ absolute / metric / decimal}", `; #@! TF.FileFunction,${plated ? "Plated,1,4,PTH" : "NonPlated,1,4,NPTH"}`, "FMAT,2", "METRIC", ...T.flatMap((d, i) => [`; #@! TA.AperFunction,${plated ? "Plated,PTH" : "NonPlated,NPTH"},${list.find((h) => h.d === d).via ? "ViaDrill" : "ComponentDrill"}`, `T${i + 1}C${d.toFixed(3)}`]), "%", "G90", "G05", ...T.flatMap((d, i) => [`T${i + 1}`, ...list.filter((h) => h.d === d).map((h) => `X${h.at[0].toFixed(3)}Y${h.at[1].toFixed(3)}`)]), "M30", ""].join("\n");
  }
  return Object.fromEntries(Object.entries(files).map(([n, t]) => [`gerber/${bare ? "bare" : "x2"}/${n}`, t]));
}
